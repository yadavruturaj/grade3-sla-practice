// app.js: saves the day's practice, draws the grown-up view and the chalkboard,
// and checks the answers. The questions come from math.js, passages.js and prompts.js.

// ---------- Saved data ----------

// Everything is saved in this browser only (localStorage), under one key.
const STORAGE_KEY = 'grade3-sla-practice-v1';

const SECTIONS = ['math', 'reading', 'writing'];
const SECTION_NAMES = { math: 'Math', reading: 'Reading', writing: 'Writing' };

// The grown-up's choices, which passages and prompts were used, and today's practice ("day").
let state = loadState();

// Things that only matter while the page is open (not saved).
const view = {
  section: 'math',    // which part the child is on
  index: 0,           // which question is showing
  cell: 0,            // which answer box is picked, for typed numbers (0 = the box on the left)
  showAnswers: false, // grown-up view: show every answer
  timerId: null,      // the clock that counts the seconds while the chalkboard is open
};

// Today's date as text like "2026-12-08", using the device's own clock.
function todayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function loadState() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (e) {
    saved = {}; // saved data was broken (or can't be read), so start fresh
  }
  const settings = saved.settings || {};
  return {
    settings: {
      math: settings.math !== false,      // on unless switched off
      reading: settings.reading !== false,
      writing: settings.writing === true, // off unless switched on (it takes the longest)
      timer: settings.timer === true,
    },
    passagesUsed: Array.isArray(saved.passagesUsed) ? saved.passagesUsed : [],
    promptsUsed: Array.isArray(saved.promptsUsed) ? saved.promptsUsed : [],
    // A new day brings a fresh set: yesterday's practice is simply dropped.
    day: saved.day && saved.day.date === todayString() ? saved.day : null,
  };
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // Saving can fail (for example in private browsing). The practice still works; it just isn't kept.
  }
}

// ---------- Making the day's practice ----------

// Picks something not used yet (a passage or a prompt). When all have been used,
// they all become available again.
function pickFresh(list, usedKey) {
  let fresh = list.filter(item => !state[usedKey].includes(item.id));
  if (fresh.length === 0) {
    state[usedKey] = state[usedKey].filter(id => !list.some(item => item.id === id));
    fresh = list;
  }
  const item = pick(fresh);
  state[usedKey].push(item.id);
  return item.id;
}

// Mixes up the options of one question (or one part), and moves the answer with them,
// so the right answer isn't always in the same spot.
function mixOptions(part) {
  const order = shuffle(part.options.map((_, i) => i));
  const mixed = { ...part, options: order.map(i => part.options[i]) };
  if (part.answer !== undefined) mixed.answer = order.indexOf(part.answer);
  if (part.answers) mixed.answers = part.answers.map(a => order.indexOf(a)).sort((x, y) => x - y);
  return mixed;
}

function mixQuestions(questions) {
  return questions.map(q => {
    if (q.type === 'choice' || q.type === 'multi') return mixOptions(q);
    if (q.type === 'twopart') return { ...q, a: mixOptions(q.a), b: mixOptions(q.b) };
    return { ...q }; // ordering and sentence questions keep their order
  });
}

// Makes sure today's practice exists, with every part that is switched on.
// Parts already made today stay as they are, so switching one on never changes another.
function ensureDay() {
  if (!state.day || state.day.date !== todayString()) {
    state.day = { date: todayString(), marks: {}, first: {}, seconds: 0 };
  }
  const day = state.day;
  if (state.settings.math && mathNeedsRemaking(day.math)) {
    day.math = newMath();
    delete day.marks.math;
    delete day.first.math;
  }
  if (state.settings.reading) ensureReading(day);
  if (state.settings.writing && !(day.writing && promptById(day.writing.promptId))) {
    day.writing = { promptId: pickFresh(PROMPTS, 'promptsUsed'), text: '' };
  }
}

// Math from an older version of the app is remade if its layout changed, or if it is a shorter
// set that the child has not started. A set with answers in it is kept until tomorrow.
function mathNeedsRemaking(math) {
  if (!math || math.layout !== MATH_LAYOUT) return true;
  const started = math.questions.some((q, i) => markOne(q, math.answers[i]) !== 'blank');
  return math.questions.length < MATH_PER_DAY && !started;
}

// Reading has one passage of each kind a day. Each question remembers which passage it is about.
const READING_KINDS = ['Story', 'True passage'];

function ensureReading(day) {
  if (!day.reading) day.reading = { passageIds: [], questions: [], answers: [] };
  const reading = day.reading;
  // Up to v0.2 there was one passage a day. Keep it, with its answers, and add the other kind.
  if (!reading.passageIds) {
    reading.passageIds = [reading.passageId];
    reading.questions.forEach(q => { q.passageId = reading.passageId; });
    delete reading.passageId;
  }
  READING_KINDS.forEach(kind => {
    if (reading.passageIds.some(id => passageById(id).kind === kind)) return;
    const id = pickFresh(PASSAGES.filter(p => p.kind === kind), 'passagesUsed');
    reading.passageIds.push(id);
    reading.questions.push(...mixQuestions(passageById(id).questions).map(q => ({ ...q, passageId: id })));
    delete day.first.reading; // the set changed, so the next check counts as the first one
  });
}

function newMath() {
  return { layout: MATH_LAYOUT, questions: makeMathSet(), answers: [] };
}

// The parts that are switched on today, in order: math, reading, writing.
function activeSections() {
  return SECTIONS.filter(s => state.settings[s] && state.day && state.day[s]);
}

function questionsOf(section) {
  return state.day[section].questions;
}

function answersOf(section) {
  return state.day[section].answers;
}

// ---------- Small helpers ----------

const $ = selector => document.querySelector(selector);

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

// Makes typed text safe to put inside the page (so "<" can't break anything).
function escapeText(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function wordCount(text) {
  const words = text.trim().match(/\S+/g);
  return words ? words.length : 0;
}

function minutesText(seconds) {
  const m = Math.floor(seconds / 60);
  return `${m}:${String(seconds % 60).padStart(2, '0')}`;
}

// ---------- Checking answers ----------

function sameSet(a, b) {
  return a.length === b.length && a.every(x => b.includes(x));
}

// 'right', 'wrong' or 'blank' for one answer. A two-part question gets a mark for each part.
function markOne(q, a) {
  if (q.type === 'number') {
    // Empty boxes at either end don't matter, but a gap in the middle (like "3 5") is wrong.
    const typed = (a || '').trim();
    if (typed === '') return 'blank';
    return typed === String(q.answer) ? 'right' : 'wrong';
  }
  if (q.type === 'choice' || q.type === 'sentence') {
    if (a === undefined || a === null) return 'blank';
    return a === q.answer ? 'right' : 'wrong';
  }
  if (q.type === 'multi') {
    if (!a || a.length === 0) return 'blank';
    return sameSet(a, q.answers) ? 'right' : 'wrong';
  }
  if (q.type === 'order') {
    if (!a || a.some(n => !n)) return 'blank';
    return q.items.every((item, k) => a[k] === item.n) ? 'right' : 'wrong';
  }
  if (q.type === 'twopart') {
    return {
      a: markOne({ type: 'choice', answer: q.a.answer }, a && a.a),
      b: markOne({ type: 'choice', answer: q.b.answer }, a && a.b),
    };
  }
  return 'blank';
}

// Each part of a two-part question is worth a point, like on the real test.
function pointsOf(mark) {
  return typeof mark === 'object' ? [mark.a, mark.b] : [mark];
}

// One mark for a whole question (used for the dots and the results list).
function overallMark(mark) {
  const points = pointsOf(mark);
  if (points.includes('wrong')) return 'wrong';
  if (points.includes('blank')) return 'blank';
  return 'right';
}

function scoreOf(marks) {
  const points = marks.flatMap(pointsOf);
  return {
    right: points.filter(p => p === 'right').length,
    blank: points.filter(p => p === 'blank').length,
    total: points.length,
  };
}

function checkSection() {
  const day = state.day;
  const section = view.section;
  if (section === 'writing') {
    const words = wordCount(day.writing.text);
    $('#board-message').textContent = words === 0
      ? 'Your page is empty. Start writing when you are ready!'
      : `You wrote ${words} words. Great work! A grown-up will read it.`;
    if (words >= WORD_GOAL) celebrate();
    return;
  }
  const marks = questionsOf(section).map((q, i) => markOne(q, answersOf(section)[i]));
  day.marks[section] = marks;
  const { right, blank, total } = scoreOf(marks);
  // The first check is kept, so the grown-up sees how it went before any fixing.
  if (!day.first[section]) day.first[section] = { right, total };

  let message;
  if (right === total) {
    message = `Amazing! All ${total} right! You're a superstar!`;
    celebrate();
  } else {
    message = `You got ${right} out of ${total} right.`;
    if (total - right - blank) message += ' Fix the pink ones and check again.';
    if (blank) message += ` ${blank} still to answer.`;
  }
  $('#board-message').textContent = message;
  saveState();
  renderBoard();
}

// Changing an answer takes away its old mark, until the next check.
function clearMark(section, i) {
  const marks = state.day.marks[section];
  if (marks) marks[i] = undefined;
}

// A shower of chalk stars when everything is right.
function celebrate() {
  for (let n = 0; n < 24; n++) {
    const star = document.createElement('div');
    star.className = 'falling-star';
    star.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6 L61.8 33.8 L91.8 36.4 L69 56.2 L75.9 85.6 L50 70 L24.1 85.6 L31 56.2 L8.2 36.4 L38.2 33.8 Z"/></svg>';
    star.style.left = `${Math.random() * 95}vw`;
    star.style.animationDelay = `${Math.random() * 0.8}s`;
    document.body.appendChild(star);
    setTimeout(() => star.remove(), 3500);
  }
}

// ---------- One question on the chalkboard ----------

function choiceButtons(options, picked, part = '') {
  const partAttr = part ? ` data-part="${part}"` : '';
  return `<div class="choices">${options.map((o, k) => `
    <button class="choice-btn ${picked(k) ? 'chosen' : ''}" data-opt="${k}"${partAttr}>
      <span class="bubble">${LETTERS[k]}</span><span class="opt-text">${o}</span>
    </button>`).join('')}</div>`;
}

// ---------- Typed numbers: one box per digit ----------
// The answer is saved as one character per box, with ' ' for an empty box, e.g. " 35".
// A digit stays in the box it was typed in: nothing slides along as the child types.

function digitsOf(q, a) {
  const width = answerWidth(q);
  return (a || '').padEnd(width, ' ').slice(0, width).split('');
}

// Stacked problems are filled ones first (right to left), like on paper.
// Other answers are filled left to right, like normal writing.
function fillStep(q) {
  return q.stack ? -1 : 1;
}

function firstBox(q) {
  return q.stack ? answerWidth(q) - 1 : 0;
}

const PLACE_NAMES = ['ones', 'tens', 'hundreds', 'thousands'];

function digitBoxesHTML(q, a) {
  const digits = digitsOf(q, a);
  const width = digits.length;
  return `<div class="row digit-boxes">${digits.map((d, c) => {
    const label = q.stack ? `${PLACE_NAMES[width - 1 - c]} box` : `Answer box ${c + 1} of ${width}`;
    return `<button class="digit-box ${c === view.cell ? 'selected' : ''}" data-c="${c}" aria-label="${label}">${d.trim()}</button>`;
  }).join('')}</div>`;
}

// Puts each digit in its own fixed-width column, lined up on the right,
// so ones sit under ones and tens under tens.
function cellsHTML(number, width) {
  return String(number).padStart(width, ' ').split('')
    .map(ch => `<span class="cell">${ch === ' ' ? '' : ch}</span>`).join('');
}

function stackHTML(q, a) {
  const width = answerWidth(q);
  return `<div class="stack">
    <div class="row">${cellsHTML(q.stack.top, width)}</div>
    <div class="row"><span class="cell op">${q.stack.op}</span>${cellsHTML(q.stack.bottom, width - 1)}</div>
    <div class="bar"></div>
    ${digitBoxesHTML(q, a)}
  </div>`;
}

function answerAreaHTML(q, a) {
  if (q.type === 'number') {
    if (q.stack) {
      return `${stackHTML(q, a)}<p class="hint">Start with the ones box on the right. Tap any box to change it.</p>`;
    }
    return `${digitBoxesHTML(q, a)}<p class="hint">One digit in each box. Tap any box to change it.</p>`;
  }
  if (q.type === 'choice') return choiceButtons(q.options, k => a === k);
  if (q.type === 'multi') {
    return `<p class="hint">Tap every answer you think is right. Tap again to take it back.</p>
      ${choiceButtons(q.options, k => Array.isArray(a) && a.includes(k)).replace(/class="choice-btn/g, 'class="choice-btn multi')}`;
  }
  if (q.type === 'order') {
    const picked = a || [];
    return `<p class="hint">Tap them in the order they happened. Tap a number again to undo it.</p>
      <div class="order-list">${q.items.map((item, k) => `
        <button class="order-btn" data-item="${k}"><span class="order-num">${picked[k] || ''}</span>${item.text}</button>`).join('')}</div>`;
  }
  if (q.type === 'sentence') {
    return `<div class="sentence-list">${q.sentences.map((s, k) => `
      <button class="sentence-btn ${a === k ? 'chosen' : ''}" data-opt="${k}">${s}</button>`).join('')}</div>`;
  }
  return '';
}

// The whole card for one question: its number, the question, any picture, and where to answer.
function questionHTML(section, i) {
  const questions = questionsOf(section);
  const q = questions[i];
  const a = answersOf(section)[i];
  const marks = state.day.marks[section] || [];
  const mark = marks[i];
  const head = `<p class="q-head">Question ${i + 1} of ${questions.length}</p>`;

  if (q.type === 'twopart') {
    const part = (name, p) => {
      const m = mark ? mark[name] : '';
      return `<div class="part ${m ? `is-${m}` : ''}">
        <p class="part-label">Part ${name.toUpperCase()}</p>
        <p class="q-text">${p.q}</p>
        ${choiceButtons(p.options, k => a && a[name] === k, name)}
      </div>`;
    };
    return `<div class="q-card">${head}${part('a', q.a)}${part('b', q.b)}</div>`;
  }

  return `<div class="q-card ${section}-card ${mark ? `is-${mark}` : ''}">
    ${head}
    <p class="q-text">${q.stack ? 'Solve.' : q.prompt || q.q}</p>
    ${q.visual ? `<div class="visual-box">${drawVisual(q.visual)}</div>` : ''}
    ${answerAreaHTML(q, a)}
  </div>`;
}

// The passage, with numbered paragraphs like on the real test.
function passageHTML(passage, number, count) {
  return `<article class="passage" tabindex="0" aria-label="Passage">
    <h2>${passage.title}</h2>
    <p class="passage-kind">Passage ${number} of ${count} &middot; ${passage.kind}</p>
    ${passage.text.map((p, k) => `<p><span class="para-num">${k + 1}</span>${p}</p>`).join('')}
  </article>`;
}

function writingHTML() {
  const w = state.day.writing;
  const prompt = promptById(w.promptId);
  return `<div class="writing">
    <p class="kind-tag">${KIND_NAMES[prompt.kind]}</p>
    <p class="prompt">${prompt.prompt}</p>
    <ul class="tips">${prompt.tips.map(t => `<li>${t}</li>`).join('')}</ul>
    <textarea id="essay" rows="12" placeholder="Type your writing here" aria-label="Your writing">${escapeText(w.text)}</textarea>
    <p class="word-count"><span id="word-count">${wordCount(w.text)}</span> words &middot; Goal: ${WORD_GOAL} words or more</p>
  </div>`;
}

// ---------- The chalkboard ----------

function openBoard() {
  ensureDay();
  saveState();
  const sections = activeSections();
  if (!sections.includes(view.section)) view.section = sections[0];
  selectQuestion(0);
  $('#setup-view').hidden = true;
  $('#board-view').hidden = false;
  $('#board-message').textContent = '';
  $('#board-body').innerHTML = '';
  window.scrollTo(0, 0);
  startTimer();
  renderBoard();
}

function closeBoard() {
  stopTimer();
  saveState();
  $('#board-view').hidden = true;
  $('#setup-view').hidden = false;
  renderSetup();
}

function renderBoard() {
  const section = view.section;
  const day = state.day;

  $('#tabs').innerHTML = activeSections().map(s =>
    `<button class="chalk-btn tab ${s === section ? 'active' : ''}" data-section="${s}">${SECTION_NAMES[s]}</button>`).join('');

  const body = $('#board-body');
  if (section === 'writing') {
    if (!body.querySelector('#essay')) body.innerHTML = writingHTML();
  } else if (section === 'reading') {
    // A passage is only drawn when it changes, so it keeps its scroll place while the child answers.
    const id = questionsOf('reading')[view.index].passageId;
    const ids = day.reading.passageIds;
    const layout = body.querySelector('.reading-layout');
    if (!layout || layout.dataset.passage !== id) {
      body.innerHTML = `<div class="reading-layout" data-passage="${id}">
        ${passageHTML(passageById(id), ids.indexOf(id) + 1, ids.length)}<div id="question-col"></div></div>`;
    }
    $('#question-col').innerHTML = questionHTML('reading', view.index);
  } else {
    body.innerHTML = questionHTML('math', view.index);
  }

  // Back / dots / Next, for math and reading.
  const hasQuestions = section !== 'writing';
  $('#q-nav').hidden = !hasQuestions;
  if (hasQuestions) {
    const questions = questionsOf(section);
    const answers = answersOf(section);
    const marks = day.marks[section] || [];
    $('#dots').className = `dots ${section}`;
    $('#dots').innerHTML = questions.map((q, i) => {
      // Answered = at least something picked or typed (for two parts, either part).
      const isAnswered = pointsOf(markOne(q, answers[i])).some(p => p !== 'blank');
      const mark = marks[i] ? overallMark(marks[i]) : '';
      // On reading, a gap in the dots shows where the next passage starts.
      const gap = i > 0 && q.passageId !== questions[i - 1].passageId ? '<span class="dot-gap"></span>' : '';
      return `${gap}<button class="dot ${i === view.index ? 'current' : ''} ${isAnswered ? 'answered' : ''} ${mark ? `is-${mark}` : ''}"
        data-i="${i}" aria-label="Question ${i + 1}${isAnswered ? ', answered' : ''}">${i + 1}</button>`;
    }).join('');
    $('#prev-btn').disabled = view.index === 0;
    $('#next-btn').disabled = view.index === questions.length - 1;
  }

  // The number buttons only show for questions with a typed number.
  const q = hasQuestions ? questionsOf(section)[view.index] : null;
  $('#keypad').hidden = !(q && q.type === 'number');
  $('#board-view').classList.toggle('with-keypad', Boolean(q && q.type === 'number'));
  showTimer();
}

// Shows question i. For a typed number, the first box to fill is picked:
// the ones box for stacked problems, the box on the left for the others.
function selectQuestion(i) {
  view.index = i;
  const q = view.section === 'writing' ? null : questionsOf(view.section)[i];
  view.cell = q && q.type === 'number' ? firstBox(q) : 0;
}

function goTo(i) {
  const passageBefore = questionsOf(view.section)[view.index].passageId;
  selectQuestion(i);
  renderBoard();
  // On math, or when a new passage starts, go to the top. Otherwise the passage keeps its place.
  const newPassage = questionsOf(view.section)[i].passageId !== passageBefore;
  if (view.section === 'math' || newPassage) window.scrollTo(0, 0);
  else $('#question-col').scrollIntoView({ block: 'nearest' });
}

// Handles a tap on an answer: a choice, a "pick all" option, an ordering item or a sentence.
function answerTap(target) {
  if (view.section === 'writing') return; // the essay is typed, not tapped
  const section = view.section;
  const i = view.index;
  const q = questionsOf(section)[i];
  const answers = answersOf(section);

  // Tapping a digit box picks it, so the next number button writes there.
  const box = target.closest('.digit-box');
  if (box) {
    view.cell = Number(box.dataset.c);
    renderBoard();
    return;
  }

  const choice = target.closest('.choice-btn, .sentence-btn');
  const orderBtn = target.closest('.order-btn');
  if (!choice && !orderBtn) return;

  if (choice) {
    const k = Number(choice.dataset.opt);
    if (q.type === 'twopart') {
      answers[i] = { ...(answers[i] || {}), [choice.dataset.part]: k };
    } else if (q.type === 'multi') {
      const picked = Array.isArray(answers[i]) ? answers[i] : [];
      answers[i] = picked.includes(k) ? picked.filter(x => x !== k) : [...picked, k].sort((x, y) => x - y);
    } else {
      answers[i] = k;
    }
  }

  // Ordering: each tap gives the next number. Tapping a numbered item takes its number away,
  // along with any higher numbers, so the child can redo from there.
  if (orderBtn) {
    const k = Number(orderBtn.dataset.item);
    const picked = answers[i] || q.items.map(() => null);
    if (picked[k]) {
      const removed = picked[k];
      for (let j = 0; j < picked.length; j++) if (picked[j] >= removed) picked[j] = null;
    } else {
      picked[k] = Math.max(0, ...picked.filter(Boolean)) + 1;
    }
    answers[i] = picked;
  }

  clearMark(section, i);
  saveState();
  renderBoard();
}

// Handles one number key: a digit or "back" (delete).
function pressKey(key) {
  if (view.section !== 'math') return;
  const i = view.index;
  const q = questionsOf('math')[i];
  if (q.type !== 'number') return;
  const answers = answersOf('math');
  const digits = digitsOf(q, answers[i]);
  const step = fillStep(q);
  const inside = c => c >= 0 && c < digits.length;
  if (key === 'back') {
    // Delete clears the picked box. If it's already empty, it steps back to the box
    // written just before (to the right for stacked problems, to the left for others) and clears that.
    if (digits[view.cell] === ' ' && inside(view.cell - step)) view.cell -= step;
    digits[view.cell] = ' ';
  } else {
    // Write in the picked box, then move to the next box (if there is one).
    digits[view.cell] = key;
    if (inside(view.cell + step)) view.cell += step;
  }
  answers[i] = digits.join('');
  clearMark('math', i);
  saveState();
  renderBoard();
}

// ---------- Timer (counts up, only when the grown-up switches it on) ----------

function startTimer() {
  stopTimer();
  if (!state.settings.timer) return;
  view.timerId = setInterval(() => {
    if (document.hidden) return; // don't count while the app is in the background
    state.day.seconds = (state.day.seconds || 0) + 1;
    showTimer();
    if (state.day.seconds % 10 === 0) saveState();
  }, 1000);
}

function stopTimer() {
  if (view.timerId) clearInterval(view.timerId);
  view.timerId = null;
}

function showTimer() {
  $('#timer').hidden = !state.settings.timer;
  $('#timer').textContent = `Time: ${minutesText(state.day.seconds || 0)}`;
}

function setUpBoard() {
  $('#back-btn').addEventListener('click', closeBoard);
  $('#check-btn').addEventListener('click', checkSection);
  $('#prev-btn').addEventListener('click', () => goTo(view.index - 1));
  $('#next-btn').addEventListener('click', () => goTo(view.index + 1));

  $('#tabs').addEventListener('click', e => {
    const tab = e.target.closest('[data-section]');
    if (!tab) return;
    view.section = tab.dataset.section;
    selectQuestion(0);
    $('#board-message').textContent = '';
    $('#board-body').innerHTML = '';
    window.scrollTo(0, 0);
    renderBoard();
  });

  $('#dots').addEventListener('click', e => {
    const dot = e.target.closest('[data-i]');
    if (dot) goTo(Number(dot.dataset.i));
  });

  $('#board-body').addEventListener('click', e => answerTap(e.target));

  // Typing the essay saves as you go (no redraw, so the keyboard stays open).
  $('#board-body').addEventListener('input', e => {
    if (e.target.id !== 'essay') return;
    state.day.writing.text = e.target.value;
    $('#word-count').textContent = wordCount(e.target.value);
    saveState();
  });

  $('#keypad').addEventListener('click', e => {
    const button = e.target.closest('[data-key]');
    if (button) pressKey(button.dataset.key);
  });

  // A real keyboard works too, on a laptop: digits, Backspace, and the arrow keys to move.
  document.addEventListener('keydown', e => {
    if ($('#board-view').hidden || e.target.id === 'essay') return;
    if (/^[0-9]$/.test(e.key)) pressKey(e.key);
    else if (e.key === 'Backspace') pressKey('back');
    else if (e.key === 'ArrowRight' && !$('#next-btn').disabled && view.section !== 'writing') goTo(view.index + 1);
    else if (e.key === 'ArrowLeft' && !$('#prev-btn').disabled && view.section !== 'writing') goTo(view.index - 1);
  });
}

// ---------- Grown-up view ----------

// The child's answer (or the right answer) as text, for the results list.
function answerText(q, a) {
  const none = '<span class="none">not answered</span>';
  if (q.type === 'number') return a && a.trim() ? escapeText(a.trim()) : none;
  if (q.type === 'choice') return a === undefined || a === null ? none : q.options[a];
  if (q.type === 'sentence') return a === undefined || a === null ? none : `"${q.sentences[a]}"`;
  if (q.type === 'multi') {
    if (!a || a.length === 0) return none;
    const texts = q.optionText || q.options;
    return a.map(k => texts[k]).join('<br>');
  }
  if (q.type === 'order') {
    if (!a || a.some(n => !n)) return none;
    return q.items.map((item, k) => `${a[k]}. ${item.text}`).sort().join(' ');
  }
  if (q.type === 'twopart') {
    const part = (p, x) => (x === undefined || x === null ? none : p.options[x]);
    return `<b>A:</b> ${part(q.a, a && a.a)}<br><b>B:</b> ${part(q.b, a && a.b)}`;
  }
  return '';
}

function rightAnswerOf(q) {
  if (q.type === 'number') return String(q.answer);
  if (q.type === 'choice' || q.type === 'sentence') return q.answer;
  if (q.type === 'multi') return q.answers;
  if (q.type === 'order') return q.items.map(item => item.n);
  if (q.type === 'twopart') return { a: q.a.answer, b: q.b.answer };
  return null;
}

function questionLabel(section, q) {
  if (section === 'math') return `<span class="topic">${q.topic}</span> ${q.prompt}`;
  const topic = `<span class="topic">${passageById(q.passageId).title}</span>`;
  if (q.type === 'twopart') return `${topic} ${q.a.q} <i>(two parts)</i>`;
  return `${topic} ${q.q}`;
}

function sectionResultsHTML(section) {
  const day = state.day;
  if (section === 'writing') {
    const w = day.writing;
    const prompt = promptById(w.promptId);
    const words = wordCount(w.text);
    let html = `<h3>Writing</h3><p>${words === 0 ? 'Not started yet.' : `${words} words written.`}</p>`;
    if (view.showAnswers) {
      html += `<p class="prompt-small"><b>Prompt:</b> ${prompt.prompt}</p>
        ${words ? `<div class="essay-copy">${escapeText(w.text)}</div>` : ''}
        <p><b>Checklist to read it with:</b></p>
        <ul class="checklist">${CHECKLISTS[prompt.kind].map(c => `<li>${c}</li>`).join('')}</ul>
        <p><b>Sample answer:</b></p><p class="sample">${prompt.sample}</p>`;
    }
    return `<div class="result-block">${html}</div>`;
  }

  const questions = questionsOf(section);
  const answers = answersOf(section);
  const first = day.first[section];
  const marks = day.marks[section];
  const answered = questions.filter((q, i) => overallMark(markOne(q, answers[i])) !== 'blank').length;

  let summary;
  if (!first) {
    summary = `Not checked yet. ${answered} of ${questions.length} questions answered.`;
  } else {
    const now = scoreOf(questions.map((q, i) => markOne(q, answers[i])));
    summary = `First check: <b>${first.right} of ${first.total}</b> right. Now: <b>${now.right} of ${now.total}</b>.`;
  }
  let title = SECTION_NAMES[section];
  if (section === 'reading') title += `: ${day.reading.passageIds.map(id => passageById(id).title).join(' and ')}`;

  // Questions missed at the first check (or still wrong), so the grown-up knows what to work on.
  let missed = '';
  if (marks) {
    const missedList = questions.map((q, i) => ({ q, i, mark: overallMark(markOne(q, answers[i])) }))
      .filter(x => x.mark !== 'right');
    missed = missedList.length
      ? `<p>Still to fix: ${missedList.map(x => `question ${x.i + 1}${section === 'math' ? ` (${x.q.topic})` : ''}`).join(', ')}.</p>`
      : '<p>Everything is right now.</p>';
  }

  let table = '';
  if (view.showAnswers) {
    table = `<ol class="answer-list">${questions.map((q, i) => {
      const mark = overallMark(markOne(q, answers[i]));
      const right = answerText(q, rightAnswerOf(q));
      return `<li class="is-${mark}">
        <p class="label">${questionLabel(section, q)}</p>
        <p><span class="tag">Answer:</span> ${right}</p>
        <p><span class="tag">Child:</span> ${answerText(q, answers[i])} <span class="mark">${mark === 'right' ? '✓' : mark === 'wrong' ? '✗' : ''}</span></p>
      </li>`;
    }).join('')}</ol>`;
  }
  return `<div class="result-block"><h3>${title}</h3><p>${summary}</p>${missed}${table}</div>`;
}

function renderSetup() {
  const s = state.settings;
  $('#on-math').checked = s.math;
  $('#on-reading').checked = s.reading;
  $('#on-writing').checked = s.writing;
  $('#on-timer').checked = s.timer;

  const sections = activeSections();
  $('#start-btn').disabled = sections.length === 0;
  $('#new-math-btn').disabled = !s.math;
  $('#answers-btn').textContent = view.showAnswers ? 'Hide answers' : 'Show answers (for grown-ups)';
  $('#answers-btn').hidden = sections.length === 0;

  if (sections.length === 0) {
    $('#results').innerHTML = '<p class="empty">Switch on math, reading or writing to start today\'s practice.</p>';
    return;
  }
  let html = sections.map(sectionResultsHTML).join('');
  if (s.timer || state.day.seconds) html += `<p class="time-used">Time used today: ${minutesText(state.day.seconds || 0)}</p>`;
  $('#results').innerHTML = html;
}

function setUpControls() {
  ['math', 'reading', 'writing', 'timer'].forEach(name => {
    $(`#on-${name}`).addEventListener('change', e => {
      state.settings[name] = e.target.checked;
      ensureDay();
      saveState();
      renderSetup();
    });
  });

  $('#start-btn').addEventListener('click', openBoard);

  $('#new-math-btn').addEventListener('click', () => {
    const started = state.day.math && state.day.math.questions.some((q, i) => markOne(q, state.day.math.answers[i]) !== 'blank');
    if (started && !confirm('Make new math questions? Today\'s math answers will be cleared.')) return;
    state.day.math = newMath();
    delete state.day.marks.math;
    delete state.day.first.math;
    saveState();
    renderSetup();
  });

  $('#answers-btn').addEventListener('click', () => {
    view.showAnswers = !view.showAnswers;
    renderSetup();
  });
}

// ---------- Start ----------

ensureDay();
saveState();
setUpControls();
setUpBoard();
renderSetup();
