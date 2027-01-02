# Grade 3 SLA Practice: requirements (v1)

Agreed with the owner on 2026-12-08, using `app-requirements-template.md`.

Background: inspired by the NJSLA (the Grade 3 state tests in reading, writing and math);
this app is not connected to the State of New Jersey. All questions are written in our own words.

## 1. Problem
Grade 3 is the first year of the state tests. Children have never seen questions in this style:
reading a passage and answering on a screen, "pick all that apply", two-part questions,
or math word problems without a calculator. Parents want short, calm daily practice in that
style at home, without buying test-prep books.

## 2. Users
- A parent who sets up the practice, often in the evening on a laptop. Setup should take under a minute.
- A child in Grade 3 who works on an iPad (mostly), a laptop or a phone. Reads alone but slowly,
  and tires after about 20 to 30 minutes.
- Grade 3 only for now. Grades 4 and 5 may come later.
- Screens only. Nothing is printed for the child.

## 3. User stories
- As a parent, I want to switch math, reading and writing on or off for today, so practice matches what my child needs most.
- As a parent, I want new questions every day, so my child can't memorize answers.
- As a parent, I want to see the score and which questions were missed, so I know what to work on.
- As a child, I want to answer by tapping and typing on the chalkboard and see if I'm right, so practice feels like the real test, but friendlier.
- As a child, I want to practice the new question styles ("pick all that apply", "which sentence shows...",
  putting things in order, math word problems), so the real test doesn't surprise me.
- As a child, I want to write a short essay about a story or topic, so the long writing part feels familiar.
  A grown-up reads it; the app can't mark it.

## 4. Rules
- **Daily set:** 20 math questions, and 2 reading passages (1 story, 1 true) with 6 questions each
  (raised on 2026-12-29 from 10 questions and 1 passage). Writing is 1 prompt,
  switched on by the parent only on days they want it.
- **Fresh every day.** Passages and writing prompts don't repeat until all have been used.
- **Math topics (Grade 3, no calculator):** multiplication and division facts up to 10 × 10;
  adding and subtracting up to 1,000; rounding to the nearest 10 or 100; fractions (halves, thirds,
  fourths, sixths, eighths) on a number line and in pictures; area and perimeter; telling time to the
  minute; picture graphs and bar graphs; two-step word problems.
- **Word problems** come from templates with fresh random numbers each day. Every answer is worked out by the code.
- **Question types:** multiple choice; "pick all that apply" (right only if every correct choice is
  picked, as on the real test); typed numbers with the big on-screen keypad; two-part reading
  questions (Part A and Part B, each marked on its own); putting things in order (tap 1, 2, 3);
  tapping a sentence in the passage.
- **Writing:** typed on the device, with a live word count. The grown-up answers view shows a short
  checklist in plain words and a sample answer.
- **Timer:** none by default. A parent can switch on a "test-day timer" that shows time used (not a countdown).
- **One question at a time,** with Back and Next, and small dots to jump to any question.
- **Submitting** (changed on 2027-01-02, was "Check my work"): each part is submitted once. Answers are then
  frozen and marked: right ones green with a ✓, wrong ones pink. The parent goes over them with the child.
- **Reading passages:** new ones (not the Chalk & Color stories), about half stories and half true,
  fact-based passages, all in our own words.
- **Answers for grown-ups:** a "Show answers (for grown-ups)" button on screen, instead of a printed key.
  Today's answers only show after that part is submitted (added 2027-01-02).
- **Scratch work:** the child uses paper the parent provides. The app has no drawing pad.
- **Layout:** on iPad and laptop, the passage sits on the left and the questions on the right.
  On a phone they stack: passage first, then the questions.

## 5. Edge cases
- Stopping halfway: answers save as you go, so the child can carry on later the same day.
- A new day brings a fresh set. Earlier work, finished or not, moves to the past results
  (changed on 2027-01-02; up to 60 sets are kept on the device).
- Blank answers are marked "not answered", not wrong.
- Math, reading and writing all switched off: show a friendly message instead of an empty screen.
- Essays are saved with the day's work and kept in the past results.
- Browser data cleared: saved work and past results are lost. A saved PDF is the safe copy.
- No internet: works once the page has loaded (no outside fonts or libraries).
- Phone turned sideways or window resized: the layout adjusts.
- One child per device. No names or profiles.

## 6. Out of scope (v1)
- Printing worksheets. (Results can be saved as a PDF since 2027-01-02.)
- Grades 4 and 5, and science.
- Accounts, logins, child names, profiles and progress charts over weeks.
- A drawing or scratch pad.
- Automatic or AI marking of essays.
- Questions that adapt to how the child is doing (everyone gets the same Grade 3 mix).
- Copying the real test's look, its tools (highlighter, line reader) or any real test questions.
- State names or logos that make the app look official. The app says "Practice in the style of the
  Grade 3 state tests" and that it is not connected to any state.
- Sound and read-aloud.

## 7. Quality
- Plain HTML, CSS and JavaScript. No build step, no libraries.
- The same green chalkboard look and big on-screen number keypad as Chalk & Color.
- Works well on iPad (main use), laptop and phone. Buttons at least 48 pixels tall. No zooming needed.
- Large, clear reading text.
- Opens in about a second, and works offline once loaded.
- Screen-reader labels on buttons. Right and wrong are not shown by color alone (✓ with green). Good contrast.
- No data leaves the browser (localStorage only). No names stored.
- Math answers are worked out by the code. True passages use correct facts. All questions are in our own words.
- English only.

## 8. Success
- The child finishes a day's math and reading on the iPad without help, in about 30 minutes.
- She practices on 4 or more days a week, for 3 weeks.
- The parent sees the score and missed questions in under a minute.
- Scores go up on topics that were hard at first (the parent judges this from the past results).
- On test day, the question styles feel familiar.
- Bonus: one other parent uses it.
