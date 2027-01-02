# Grade 3 SLA Practice

Short daily practice for **Grade 3** reading, writing and math, in the style of the
Grade 3 state tests: reading a passage on screen, "pick all that apply", two-part questions,
and math word problems without a calculator.

Made for iPad, laptop and phone, with a friendly green chalkboard look.

**Try it:** https://yadavruturaj.github.io/grade3-sla-practice/

> Not connected to any state or test company. Every question and passage is written for this app.

## How it works

1. **The grown-up picks today's practice:** math (20 questions), reading (2 passages, 12 questions),
   writing (1 short essay), or any mix. A timer that counts up can be switched on.
2. **The child presses Start practice** and works one question at a time, with numbered dots to jump around.
   - Math numbers are typed with big on-screen buttons, so the iPad keyboard never covers the question.
   - Adding, subtracting and multiplying are stacked like on paper, with one box per digit under the line.
     The ones box is filled first, and each digit stays in the box it was typed in. Other answers also get
     one box per digit, filled left to right.
   - Reading has one story and one true passage a day. It shows the passage beside the question (above it on a phone), with numbered paragraphs.
   - Writing has a box to type in, tips, and a word count.
3. **Submit** works once for each part. It freezes the answers and marks them green (✓) or pink (✗), so the
   child and a grown-up can go over them together. Before submitting, the app says which questions aren't finished.
4. **The grown-up sees the results:** the score, which questions to go over, and with **Show answers**, every
   question with its picture, the right answer and the child's, plus a checklist and sample answer for the essay.
   Today's answers can only be shown after that part is submitted.
5. **Past results** stay in a list (up to 60 sets). **Save as PDF** opens the print window, to keep a copy.

New math questions come every day. Passages and writing prompts don't repeat until all have been used.

## What's inside

- **Math:** multiplication and division facts, adding and subtracting to 1,000, rounding,
  fractions (number lines and fraction bars), area and perimeter, telling time to the minute,
  bar graphs and two-step word problems. Every answer is worked out by the code.
- **Reading:** 20 passages (10 stories and 10 true passages), each with 6 questions:
  multiple choice, pick two, Part A / Part B, putting events in order, and tapping a sentence.
- **Writing:** 8 prompts (stories, opinions and explaining).

## Privacy

Everything stays in your own browser (`localStorage`). Nothing is sent anywhere, and no names are stored.
The page uses no outside fonts or libraries, so it works offline once loaded.

## Run it locally

No build step and no dependencies. Serve the folder with any static file server and open `index.html`
(saving needs `http://`, not `file://`).

## Project files

| File | What it does |
|---|---|
| `index.html` | Page structure: the grown-up view and the chalkboard |
| `math.js` | Makes the day's math questions and draws the clock, number line, rectangle, bar graph and fraction bars |
| `passages.js` | The first 10 reading passages and their questions |
| `passages-more.js` | 10 more reading passages |
| `prompts.js` | The 8 writing prompts, checklists and sample answers |
| `history.js` | Keeps the results of past days |
| `results.js` | Draws the results, for today or a past day, and saves them as a PDF |
| `app.js` | Saves the day's practice, draws both views, checks the answers |
| `styles.css` | Looks for the grown-up view, the chalkboard, and phones |
| `REQUIREMENTS.md` | What the app must do, agreed before building |

## Version history

| Version | Date | Changes |
|---|---|---|
| v0.1 | 2026-12-08 | First version: math, reading and writing practice on a chalkboard for iPad, laptop and phone; check my work; results and answers for grown-ups |
| v0.2 | 2026-12-08 | Stacked adding, subtracting and multiplying with one box per digit (like Chalk & Color); every typed answer gets one box per digit; at least 2 stacked problems a day |
| v0.3 | 2026-12-29 | More practice: 20 math questions a day (was 10) with 6 stacked problems and 3 word problems; 2 reading passages a day (was 1); 10 new passages, 20 in all |
| v0.3.1 | 2026-12-29 | Checked the facts in the first 5 true passages; corrected the redwoods and Mary Anderson ones |
| v0.4 | 2027-01-02 | Submit once instead of checking again and again; past results are kept, with Save as PDF; pictures (rectangles, fraction bars, clocks, graphs, number lines) in the results |
| v0.4.1 | 2027-01-02 | Today's answers stay hidden until that part is submitted |
