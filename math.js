// math.js: makes the day's 10 math questions, and draws their pictures (clock, graph...).
// Every answer is worked out here by the code, never typed by hand.
//
// Every question is a small object. The "type" says how the child answers:
//   { type: 'number',  prompt, answer: 42 }                      typed into one box per digit
//        stacked problems also have stack: { top, bottom, op } and are drawn like on paper
//   { type: 'choice',  prompt, options: [...], answer: 2 }        tap one (answer = option index)
//   { type: 'multi',   prompt, options: [...], answers: [0, 3] }  tap all that are right
// "topic" is shown to the grown-up in the results. "visual" is an optional picture (see drawVisual).

// ---------- Small helpers ----------

// A random whole number from min to max (both included).
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// One random item from a list.
function pick(list) {
  return list[randomInt(0, list.length - 1)];
}

// Mix up a list into random order (the "Fisher-Yates shuffle").
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Builds a multiple-choice question from the right answer and some wrong ones.
// Duplicates are dropped, the choices are mixed up, and "answer" points at the right one.
function choiceQuestion(topic, prompt, right, wrongs, visual = null) {
  const unique = [...new Set(wrongs.filter(w => w !== right))].slice(0, 3);
  const options = shuffle([right, ...unique]);
  return { topic, type: 'choice', prompt, options, answer: options.indexOf(right), visual };
}

// A fraction drawn with the top number over the bottom number.
function fracHTML(top, bottom) {
  return `<span class="frac"><span>${top}</span><span>${bottom}</span></span>`;
}

// ---------- The question makers (one per topic) ----------

// A stacked (vertical) problem, written like on paper: the top number, the sign and
// the bottom number, a line, and one answer box per digit under it (like Chalk & Color).
function stacked(topic, top, bottom, op, answer) {
  return { topic, type: 'number', prompt: `${top} ${op} ${bottom} = ?`, answer, stack: { top, bottom, op } };
}

// How many answer boxes a question gets, one per digit.
// Stacked problems get one box per column (the sign takes a column too), like on paper.
// Other answers always get 4 boxes, so the number of boxes doesn't give the answer away.
const OPEN_ANSWER_BOXES = 4;
function answerWidth(q) {
  const answerLength = String(q.answer).length;
  if (q.stack) return Math.max(String(q.stack.top).length, String(q.stack.bottom).length + 1, answerLength);
  return Math.max(OPEN_ANSWER_BOXES, answerLength);
}

// Saved math from an older version is replaced when the page loads (see ensureDay in app.js).
// Version 2: stacked problems and one box per digit.
const MATH_LAYOUT = 2;

// Multiplication facts up to 10 x 10, stacked. The bigger number goes on top, as it is usually written.
function makeMultiply() {
  const a = randomInt(2, 10);
  const b = randomInt(2, 10);
  return stacked('Multiplication facts', Math.max(a, b), Math.min(a, b), '×', a * b);
}

// A multiplication fact with the missing number in the middle, like 6 × ? = 42.
function makeMissingFactor() {
  const a = randomInt(2, 10);
  const b = randomInt(2, 10);
  return { topic: 'Multiplication facts', type: 'number', prompt: `${a} × ? = ${a * b}`, answer: b };
}

// Division facts: always divide evenly (no remainders in Grade 3).
function makeDivide() {
  const a = randomInt(2, 10);
  const b = randomInt(2, 10);
  return { topic: 'Division facts', type: 'number', prompt: `${a * b} ÷ ${a} = ?`, answer: b };
}

// "Pick all": which facts equal a number? Two (or more) are right.
function makePickAllFacts() {
  // Numbers with at least two different fact pairs up to 10 x 10, like 24 = 3 x 8 = 4 x 6.
  const targets = [12, 16, 18, 20, 24, 30, 36, 40];
  const n = pick(targets);
  const rightPairs = [];
  for (let a = 2; a <= 10; a++) {
    const b = n / a;
    if (Number.isInteger(b) && b >= a && b <= 10) rightPairs.push(`${a} × ${b}`);
  }
  // Wrong facts are close: their answer is 1 to 4 away from n (like 5 x 5 = 25 for 24).
  const wrongPairs = [];
  for (let a = 2; a <= 9; a++) {
    for (let b = a; b <= 9; b++) {
      if (a * b !== n && Math.abs(a * b - n) <= 4) wrongPairs.push(`${a} × ${b}`);
    }
  }
  const right = rightPairs.slice(0, 3);
  const options = shuffle([...right, ...shuffle(wrongPairs).slice(0, 5 - right.length)]);
  return {
    topic: 'Multiplication facts',
    type: 'multi',
    prompt: `Pick <b>all</b> the facts that equal ${n}.`,
    options,
    answers: right.map(r => options.indexOf(r)).sort((x, y) => x - y),
  };
}

// Adding within 1,000, stacked.
function makeAddition() {
  const a = randomInt(105, 879);
  const b = randomInt(25, 999 - a);
  return stacked('Adding to 1,000', a, b, '+', a + b);
}

// Subtracting within 1,000, stacked. The bigger number is always on top.
function makeSubtraction() {
  const a = randomInt(300, 999);
  const b = randomInt(102, a - 50);
  return stacked('Subtracting to 1,000', a, b, '−', a - b);
}

// Rounding to the nearest 10 or 100. Halfway rounds up, as taught in school (45 -> 50).
function makeRounding() {
  const n = randomInt(101, 989);
  const place = pick([10, 100]);
  const answer = Math.round(n / place) * place;
  return { topic: 'Rounding', type: 'number', prompt: `Round ${n} to the nearest ${place}.`, answer };
}

// A point on a number line from 0 to 1: which fraction is it?
function makeFractionLine() {
  const d = pick([2, 3, 4, 6, 8]);
  const k = randomInt(1, d - 1);
  const wrongs = [];
  if (k + 1 < d) wrongs.push(fracHTML(k + 1, d));
  if (k - 1 > 0) wrongs.push(fracHTML(k - 1, d));
  wrongs.push(fracHTML(d - k, d), fracHTML(k, d + 1), fracHTML(d, k), fracHTML(k, d * 2), fracHTML(k + 1, d + 1));
  return choiceQuestion('Fractions on a number line', 'What fraction is the point on the number line?',
    fracHTML(k, d), shuffle(wrongs), { kind: 'numberline', d, k });
}

// "Pick all" the bars that show a fraction, including equal ones like 2/4 for 1/2.
function makeFractionBars() {
  const d = pick([2, 3, 4]);
  const k = randomInt(1, d - 1);
  const right = [[k, d], [k * 2, d * 2]];
  // Wrong bars: close to right, but never equal to k/d (a/b equals k/d when a x d = k x b).
  const candidates = [[k, d + 1], [k + 1, d], [k - 1, d], [k * 2 + 1, d * 2], [k * 2 - 1, d * 2]];
  const wrong = shuffle(candidates.filter(([a, b]) => a > 0 && a < b && a * d !== k * b)).slice(0, 3);
  const bars = shuffle([...right.map(b => ({ b, ok: true })), ...wrong.map(b => ({ b, ok: false }))]);
  return {
    topic: 'Fractions and equal fractions',
    type: 'multi',
    prompt: `Pick <b>all</b> the bars that have ${fracHTML(k, d)} shaded.`,
    options: bars.map(({ b }) => barSVG(b[0], b[1])),
    answers: bars.map((x, i) => (x.ok ? i : -1)).filter(i => i >= 0),
    // A short text version for the grown-up's results.
    optionText: bars.map(({ b }) => `${b[0]}/${b[1]} shaded`),
  };
}

// Area or perimeter of a rectangle with its side lengths labeled.
function makeRectangle() {
  const w = randomInt(3, 9);
  const h = randomInt(2, 7);
  const unit = pick(['cm', 'm', 'in', 'ft']);
  return { w, h, unit, visual: { kind: 'rectangle', w, h, unit } };
}

function makeArea() {
  const { w, h, unit, visual } = makeRectangle();
  return { topic: 'Area', type: 'number', prompt: `What is the area of this rectangle, in square ${unitName(unit)}?`, answer: w * h, visual };
}

function makePerimeter() {
  const { w, h, unit, visual } = makeRectangle();
  return { topic: 'Perimeter', type: 'number', prompt: `What is the perimeter of this rectangle, in ${unitName(unit)}?`, answer: 2 * (w + h), visual };
}

function unitName(unit) {
  return { cm: 'centimeters', m: 'meters', in: 'inches', ft: 'feet' }[unit];
}

// Telling time to the minute on a clock with hands.
function makeClock() {
  const h = randomInt(1, 12);
  const m = randomInt(0, 59);
  const time = (hh, mm) => `${((hh + 11) % 12) + 1}:${String((mm + 60) % 60).padStart(2, '0')}`;
  const right = time(h, m);
  const wrongs = [time(h + 1, m), time(h, m + 5), time(h, m - 5), time(Math.floor(m / 5) || 12, h * 5)];
  return choiceQuestion('Telling time', 'What time does the clock show?', right, shuffle(wrongs), { kind: 'clock', h, m });
}

// A bar graph where each line on the scale is 2. "How many more" or "how many in all".
function makeBarGraph() {
  const graph = pick([
    { title: 'Favorite Fruit', labels: ['Apple', 'Banana', 'Grape', 'Pear'], thing: 'children' },
    { title: 'Books Read', labels: ['Ana', 'Ben', 'Cal', 'Dee'], thing: 'books' },
    { title: 'Pets in Our Class', labels: ['Dog', 'Cat', 'Fish', 'Bird'], thing: 'pets' },
    { title: 'Weather This Month', labels: ['Sunny', 'Cloudy', 'Rainy', 'Snowy'], thing: 'days' },
  ]);
  // Values from 2 to 20, all different, so each bar is easy to tell apart.
  const values = shuffle([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]).slice(0, 4);
  const visual = { kind: 'bargraph', title: graph.title, labels: graph.labels, values };
  const [i, j] = shuffle([0, 1, 2, 3]);
  const [big, small] = values[i] > values[j] ? [i, j] : [j, i];
  if (Math.random() < 0.5) {
    return {
      topic: 'Bar graphs', type: 'number', visual,
      prompt: `How many more ${graph.thing} for <b>${graph.labels[big]}</b> than for <b>${graph.labels[small]}</b>?`,
      answer: values[big] - values[small],
    };
  }
  return {
    topic: 'Bar graphs', type: 'number', visual,
    prompt: `How many ${graph.thing} for <b>${graph.labels[i]}</b> and <b>${graph.labels[j]}</b> together?`,
    answer: values[i] + values[j],
  };
}

// Two-step word problems, from templates with fresh numbers each day.
const NAMES = ['Maya', 'Leo', 'Ava', 'Sam', 'Zara', 'Omar', 'Lily', 'Noah', 'Grace', 'Ravi'];

function makeWordProblem() {
  const name = pick(NAMES);
  const templates = [
    () => {
      const trays = randomInt(3, 9); const each = randomInt(4, 9); const sold = randomInt(5, trays * each - 5);
      return { prompt: `A baker makes ${trays} trays of muffins. Each tray holds ${each} muffins. She sells ${sold} muffins. How many muffins are left?`, answer: trays * each - sold };
    },
    () => {
      const start = randomInt(12, 60); const packs = randomInt(2, 6); const each = randomInt(3, 9);
      return { prompt: `${name} has ${start} stickers. Then ${name} buys ${packs} packs with ${each} stickers in each pack. How many stickers does ${name} have now?`, answer: start + packs * each };
    },
    () => {
      const boxes = randomInt(3, 8); const per = randomInt(3, 9); const extra = randomInt(2, 9);
      return { prompt: `A class puts ${boxes * per} crayons into ${boxes} boxes, with the same number in each box. Then they add ${extra} more crayons to one box. How many crayons are in that box now?`, answer: per + extra };
    },
    () => {
      const perDay = randomInt(4, 9); const days = randomInt(3, 7); const left = randomInt(10, 90);
      return { prompt: `${name} reads ${perDay} pages every day for ${days} days. The book has ${perDay * days + left} pages. How many pages are left to read?`, answer: left };
    },
    () => {
      const rows = randomInt(3, 8); const per = randomInt(4, 9); const eaten = randomInt(3, 12);
      return { prompt: `A farmer plants ${rows} rows of carrots with ${per} carrots in each row. Rabbits eat ${eaten} carrots. How many carrots are left?`, answer: rows * per - eaten };
    },
    () => {
      const price = randomInt(3, 9); const count = randomInt(2, 6); const paid = Math.ceil((price * count + 1) / 10) * 10 + pick([0, 10]);
      return { prompt: `${name} buys ${count} books that cost $${price} each. ${name} pays with $${paid}. How much change does ${name} get, in dollars?`, answer: paid - price * count };
    },
  ];
  const story = randomInt(0, templates.length - 1);
  return { topic: 'Two-step word problems', type: 'number', story, ...templates[story]() };
}

// ---------- The day's set ----------

// The kinds of question in one day: 20 in all.
const DAILY_MATH = [
  makeAddition, makeAddition, makeSubtraction, makeSubtraction, makeMultiply, makeMultiply, // stacked
  makeWordProblem, makeWordProblem, makeWordProblem,
  makeDivide, makeMissingFactor, makePickAllFacts, makeRounding,
  makeFractionLine, makeFractionBars,
  makeArea, makePerimeter,
  makeBarGraph, makeBarGraph,
  makeClock,
];
const MATH_PER_DAY = DAILY_MATH.length;

// What must not appear twice in a day: the same word problem story, the same graph, or the same sum.
function sameKindKey(q) {
  if (q.story !== undefined) return `story ${q.story}`;
  if (q.visual && q.visual.kind === 'bargraph') return `graph ${q.visual.title}`;
  return q.prompt;
}

// Makes the questions, then mixes up their order, like on the real test.
function makeMathSet() {
  const seen = new Set();
  return shuffle(DAILY_MATH).map(make => {
    let q = make();
    while (seen.has(sameKindKey(q))) q = make();
    seen.add(sameKindKey(q));
    return q;
  });
}

// ---------- Drawings (SVG) ----------
// Lines and text use "currentColor", so they come out in chalk white on the chalkboard.

function drawVisual(v) {
  if (!v) return '';
  if (v.kind === 'clock') return clockSVG(v.h, v.m);
  if (v.kind === 'numberline') return numberLineSVG(v.d, v.k);
  if (v.kind === 'rectangle') return rectangleSVG(v.w, v.h, v.unit);
  if (v.kind === 'bargraph') return barGraphSVG(v);
  return '';
}

// A clock face with all 60 minute marks, so the time can be read to the minute.
function clockSVG(h, m) {
  let marks = '';
  for (let i = 0; i < 60; i++) {
    const angle = i * 6 * Math.PI / 180;
    const inner = i % 5 === 0 ? 76 : 82;
    marks += `<line x1="${100 + inner * Math.sin(angle)}" y1="${100 - inner * Math.cos(angle)}" x2="${100 + 88 * Math.sin(angle)}" y2="${100 - 88 * Math.cos(angle)}" stroke-width="${i % 5 === 0 ? 3 : 1.5}"/>`;
  }
  let numbers = '';
  for (let n = 1; n <= 12; n++) {
    const angle = n * 30 * Math.PI / 180;
    numbers += `<text x="${100 + 64 * Math.sin(angle)}" y="${100 - 64 * Math.cos(angle) + 7}">${n}</text>`;
  }
  // The hour hand moves a little as the minutes pass (at 4:30 it is halfway between 4 and 5).
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minuteAngle = m * 6;
  return `<svg class="visual clock" viewBox="0 0 200 200" role="img" aria-label="A clock">
    <circle cx="100" cy="100" r="92" fill="none" stroke-width="4"/>
    ${marks}${numbers}
    <line x1="100" y1="100" x2="100" y2="58" stroke-width="7" transform="rotate(${hourAngle} 100 100)"/>
    <line x1="100" y1="100" x2="100" y2="24" stroke-width="4" transform="rotate(${minuteAngle} 100 100)"/>
    <circle cx="100" cy="100" r="5" class="fill"/>
  </svg>`;
}

// A number line from 0 to 1, cut into d equal parts, with a dot at k/d.
function numberLineSVG(d, k) {
  const left = 30;
  const right = 370;
  const x = i => left + (right - left) * i / d;
  let ticks = '';
  for (let i = 0; i <= d; i++) ticks += `<line x1="${x(i)}" y1="28" x2="${x(i)}" y2="52" stroke-width="3"/>`;
  return `<svg class="visual numberline" viewBox="0 0 400 90" role="img" aria-label="A number line from 0 to 1">
    <line x1="${left}" y1="40" x2="${right}" y2="40" stroke-width="3"/>
    ${ticks}
    <text x="${left}" y="80">0</text><text x="${right}" y="80">1</text>
    <circle cx="${x(k)}" cy="40" r="9" class="fill dot"/>
  </svg>`;
}

// A bar cut into "parts" equal pieces, with "shaded" of them colored in.
function barSVG(shaded, parts) {
  const w = 200 / parts;
  let cells = '';
  for (let i = 0; i < parts; i++) {
    cells += `<rect x="${4 + i * w}" y="4" width="${w}" height="40" class="${i < shaded ? 'shade' : ''}" fill="none" stroke-width="3"/>`;
  }
  return `<svg class="visual bar" viewBox="0 0 208 48" role="img" aria-label="${shaded} of ${parts} parts shaded">${cells}</svg>`;
}

// A rectangle drawn to scale, with its width and height written on the sides.
function rectangleSVG(w, h, unit) {
  const s = 30;
  return `<svg class="visual rectangle" viewBox="0 0 ${w * s + 110} ${h * s + 60}" role="img" aria-label="A rectangle ${w} ${unit} by ${h} ${unit}">
    <rect x="20" y="10" width="${w * s}" height="${h * s}" fill="none" stroke-width="4"/>
    <text x="${20 + w * s / 2}" y="${h * s + 46}">${w} ${unit}</text>
    <text x="${w * s + 30}" y="${10 + h * s / 2 + 8}" class="start">${h} ${unit}</text>
  </svg>`;
}

// A bar graph whose scale goes up by 2, from 0 to 20.
function barGraphSVG({ title, labels, values }) {
  const left = 50;
  const bottom = 230;
  const step = 10; // pixels for each 1 on the scale
  let grid = '';
  for (let v = 0; v <= 20; v += 2) {
    const y = bottom - v * step;
    grid += `<line x1="${left}" y1="${y}" x2="380" y2="${y}" stroke-width="1" class="grid"/>
      <text x="${left - 10}" y="${y + 6}" class="small end">${v}</text>`;
  }
  const bars = values.map((v, i) => {
    const x = left + 20 + i * 80;
    return `<rect x="${x}" y="${bottom - v * step}" width="50" height="${v * step}" class="shade" stroke-width="3"/>
      <text x="${x + 25}" y="${bottom + 24}" class="small">${labels[i]}</text>`;
  }).join('');
  return `<svg class="visual bargraph" viewBox="0 0 390 270" role="img" aria-label="Bar graph: ${title}">
    <text x="215" y="18">${title}</text>
    ${grid}${bars}
    <line x1="${left}" y1="${bottom}" x2="380" y2="${bottom}" stroke-width="3"/>
    <line x1="${left}" y1="${bottom}" x2="${left}" y2="20" stroke-width="3"/>
  </svg>`;
}
