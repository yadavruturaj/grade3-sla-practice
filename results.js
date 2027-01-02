// results.js: the results card in the grown-up view, for today or a past day.
// The same card is used for "Save as PDF" (see the print part of styles.css).

// The child's answer (or the right answer) as text, for the results list.
function answerText(q, a) {
  const none = '<span class="none">not answered</span>';
  if (q.type === 'number') return a && a.trim() ? escapeText(a.trim()) : none;
  if (q.type === 'choice') return a === undefined || a === null ? none : q.options[a];
  if (q.type === 'sentence') return a === undefined || a === null ? none : `"${q.sentences[a]}"`;
  if (q.type === 'multi') {
    if (!a || a.length === 0) return none;
    // Options that are pictures (fraction bars) show the picture with a few words next to it.
    return a.map(k => (q.optionText ? `${q.options[k]} ${q.optionText[k]}` : q.options[k])).join('<br>');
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

// "2027-01-01" becomes "Friday, January 1, 2027".
function dateText(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

// Work saved by version 0.2 or older had one passage a day, kept in "passageId".
function passageIdsOf(reading) {
  return reading.passageIds || [reading.passageId];
}

function passageTitle(id) {
  const passage = passageById(id);
  return passage ? passage.title : 'Reading';
}

function questionLabel(section, q, day) {
  if (section === 'math') return `<span class="topic">${q.topic}</span> ${q.prompt}`;
  const topic = `<span class="topic">${passageTitle(q.passageId || passageIdsOf(day.reading)[0])}</span>`;
  if (q.type === 'twopart') return `${topic} ${q.a.q} <i>(two parts)</i>`;
  return `${topic} ${q.q}`;
}

function scoreOfPart(day, section) {
  const { questions, answers } = day[section];
  return scoreOf(questions.map((q, i) => markOne(q, answers[i])));
}

// Today's answers stay hidden until that part is submitted, so nobody can peek first.
// Past days can't be changed any more, so their answers can always be shown.
function canShowAnswers(day, section) {
  return day !== state.day || isSubmitted(section);
}

const ANSWERS_LATER = '<p class="answers-later">The answers can be shown after this part is submitted.</p>';

function writingResultsHTML(day) {
  const w = day.writing;
  const prompt = promptById(w.promptId);
  const words = wordCount(w.text);
  const summary = words === 0 ? 'Nothing written.' : `${words} words written.`;
  if (!prompt) return `<div class="result-block"><h3>Writing</h3><p>${summary}</p><div class="essay-copy">${escapeText(w.text)}</div></div>`;
  if (!canShowAnswers(day, 'writing')) {
    return `<div class="result-block"><h3>Writing</h3><p>${summary} Not submitted.</p>${ANSWERS_LATER}</div>`;
  }
  return `<div class="result-block"><h3>Writing</h3>
    <p>${summary}${day.submitted.writing ? '' : ' Not submitted.'}</p>
    <div class="details">
      <p class="prompt-small"><b>Prompt:</b> ${prompt.prompt}</p>
      ${words ? `<div class="essay-copy">${escapeText(w.text)}</div>` : ''}
      <p><b>Checklist to read it with:</b></p>
      <ul class="checklist">${CHECKLISTS[prompt.kind].map(c => `<li>${c}</li>`).join('')}</ul>
      <p><b>Sample answer:</b></p><p class="sample">${prompt.sample}</p>
    </div></div>`;
}

function sectionResultsHTML(day, section) {
  if (section === 'writing') return writingResultsHTML(day);

  const { questions, answers } = day[section];
  const score = scoreOfPart(day, section);
  let summary;
  let missed = '';
  if (day.submitted[section]) {
    summary = `Score: <b>${score.right} of ${score.total}</b> right.${score.blank ? ` ${score.blank} not answered.` : ''}`;
    // The questions to go over together.
    const list = questions.map((q, i) => ({ q, i })).filter(x => overallMark(markOne(x.q, answers[x.i])) !== 'right');
    missed = list.length
      ? `<p>To go over together: ${list.map(x => `question ${x.i + 1}${section === 'math' ? ` (${x.q.topic})` : ''}`).join(', ')}.</p>`
      : '<p>Everything is right!</p>';
  } else {
    const answered = questions.filter((q, i) => !pointsOf(markOne(q, answers[i])).includes('blank')).length;
    summary = `Not submitted. ${answered} of ${questions.length} questions answered.`;
    // Versions before 0.4 had "Check my work" instead of submitting.
    const first = day.first && day.first[section];
    if (first) summary += ` First check: <b>${first.right} of ${first.total}</b> right.`;
  }

  let title = SECTION_NAMES[section];
  if (section === 'reading') title += `: ${passageIdsOf(day.reading).map(passageTitle).join(' and ')}`;

  const table = !canShowAnswers(day, section) ? ANSWERS_LATER : `<ol class="answer-list details">${questions.map((q, i) => {
    const mark = overallMark(markOne(q, answers[i]));
    return `<li class="is-${mark}">
      <p class="label">${questionLabel(section, q, day)}</p>
      ${q.visual ? `<div class="result-picture">${drawVisual(q.visual)}</div>` : ''}
      <p class="answer-row"><span class="tag">Answer:</span> <span>${answerText(q, rightAnswerOf(q))}</span></p>
      <p class="answer-row"><span class="tag">Child:</span> <span>${answerText(q, answers[i])} <span class="mark">${mark === 'right' ? '✓' : mark === 'wrong' ? '✗' : ''}</span></span></p>
    </li>`;
  }).join('')}</ol>`;
  return `<div class="result-block"><h3>${title}</h3><p>${summary}</p>${missed}${table}</div>`;
}

// One line for the list of days, like "Friday, January 1, 2027: Math 17/20, Reading 12/14".
function recordName(record) {
  const parts = SECTIONS.filter(s => record[s]).map(s => {
    if (s === 'writing') return 'Writing';
    if (!record.submitted[s]) return `${SECTION_NAMES[s]} (not submitted)`;
    const { right, total } = scoreOfPart(record, s);
    return `${SECTION_NAMES[s]} ${right}/${total}`;
  });
  return `${dateText(record.date)}: ${parts.join(', ')}`;
}

// The day picked in the list: today, or one of the past results.
function shownDay(history) {
  return history.find(record => record.id === view.shownId) || state.day;
}

function renderResults() {
  const history = loadHistory();
  const day = shownDay(history);
  const isToday = day === state.day;
  const sections = isToday ? todaysResultSections() : SECTIONS.filter(s => day[s]);

  $('#day-row').hidden = history.length === 0;
  $('#day-select').innerHTML = `<option value="">Today</option>${history.map(r =>
    `<option value="${r.id}" ${r === day ? 'selected' : ''}>${recordName(r)}</option>`).join('')}`;
  $('#results-title').textContent = isToday ? 'Today\'s results' : 'Past results';
  $('#results-date').textContent = dateText(day.date);

  $('#answers-btn').textContent = view.showAnswers ? 'Hide answers' : 'Show answers (for grown-ups)';
  $('#answers-btn').hidden = !sections.some(s => canShowAnswers(day, s));
  $('#pdf-btn').hidden = sections.length === 0;
  $('#results').classList.toggle('hide-details', !view.showAnswers);

  if (sections.length === 0) {
    $('#results').innerHTML = '<p class="empty">Switch on math, reading or writing to start today\'s practice.</p>';
    return;
  }
  let html = sections.map(s => sectionResultsHTML(day, s)).join('');
  if (day.seconds) html += `<p class="time-used">Time used: ${minutesText(day.seconds)}</p>`;
  $('#results').innerHTML = html;
}

// Opens the device's print window, where the results can be saved as a PDF.
// The page's title becomes the file name, so it gets the date for a moment.
function savePDF() {
  const title = document.title;
  document.title = `Grade 3 practice ${shownDay(loadHistory()).date}`;
  window.addEventListener('afterprint', () => { document.title = title; }, { once: true });
  window.print();
}

function setUpResults() {
  $('#answers-btn').addEventListener('click', () => {
    view.showAnswers = !view.showAnswers;
    renderResults();
  });
  $('#day-select').addEventListener('change', e => {
    view.shownId = e.target.value;
    renderResults();
  });
  $('#pdf-btn').addEventListener('click', savePDF);
}
