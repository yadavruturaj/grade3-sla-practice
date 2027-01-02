// history.js: keeps the results of past days, in this browser only.
// They are saved under their own key, apart from today's practice.

const HISTORY_KEY = 'grade3-sla-practice-history-v1';
const MAX_HISTORY = 60; // the oldest results are dropped after this many, so the browser's space doesn't run out

// The past results, newest first.
function loadHistory() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (e) {
    return []; // nothing saved yet, or it can't be read
  }
}

function saveHistory(list) {
  const kept = list.slice(0, MAX_HISTORY);
  while (kept.length) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(kept));
      return;
    } catch (e) {
      kept.pop(); // no space left: let go of the oldest one and try again
    }
  }
}

// Was anything at all picked or typed for this answer?
function hasAnswer(a) {
  if (a === undefined || a === null) return false;
  if (typeof a === 'string') return a.trim() !== '';
  if (Array.isArray(a)) return a.some(x => x !== null && x !== undefined);
  return true;
}

// Did the child submit this part, or at least start it?
function hasWork(day, section) {
  const part = day[section];
  if (!part) return false;
  if (day.submitted && day.submitted[section]) return true;
  return section === 'writing' ? part.text.trim() !== '' : part.answers.some(hasAnswer);
}

// Puts a day's work into the past results. Parts that were never started are left out.
function addToHistory(day, id = day.date) {
  const sections = SECTIONS.filter(s => hasWork(day, s));
  if (sections.length === 0) return;
  const history = loadHistory();
  if (history.some(record => record.id === id)) return; // already kept (for example by a second tab)
  const record = { id, date: day.date, seconds: day.seconds || 0, submitted: day.submitted || {}, first: day.first || {} };
  sections.forEach(s => { record[s] = day[s]; });
  saveHistory([record, ...history]);
}
