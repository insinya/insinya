# App tests

These tests open a copy of `admin.html` in a real browser (Chromium) and use Insinya the way a teacher does: they tap
through the screens, scan cards, photograph answer sheets, import files and check every number the app saves against
an independent calculation. Your real `admin.html` is never changed: `setup.js` makes a test copy that talks to a
stand-in database instead of Firebase. The security rules are tested separately, in `tests/rules`, against the real
Firestore rules engine.

| Group | What it covers | When it runs | Time |
|---|---|---|---|
| **quick** | Every screen, the main jobs, and one check for every bug fixed so far | After every change (Actions → Checks) | about 5 to 10 min |
| **full** | Every function in depth: scores, answer sheets, questionnaires, item analysis, stamps, roll call, scanning, publishing, the year change, settings changed mid-semester | After every change, in 3 parts side by side | about 10 min |
| **stress** | Whole classes and whole semesters: 321 students, a class of answer sheets photographed at random angles, a week of attendance scanning, hundreds of random taps | When you click Run workflow (Actions → Stress tests), and every Sunday evening | about 20 to 40 min, in 4 parts |

Each test prints `PASS` or `FAIL` lines. A test fails if any check fails, if it stops early, or if fewer checks ran
than it should. A test that fails while others run beside it gets one more run on its own; if it passes then, the
summary says so, and that still deserves a look.

## Run them on your own computer

Needs Node.js 22.

```
npm ci
npx playwright install chromium
npm run test:app:quick      # or test:app:full, test:app:stress
```

Results are in `tests/app/.work/results/` (one text file per test).

## The class record template

Some tests fill in the official class record workbook and recalculate it with LibreOffice, to prove the app's grades
match the workbook's own formulas. That workbook is someone else's work, so it is **not** in this repository. Without
it those tests are listed as skipped.

To run them, the workbook goes in a separate **private** repository, `insinya/test-files`, as `class-record.xlsx`
(plus the few filled copies those tests read). Add a repository secret `TEMPLATE_TOKEN` (Settings → Secrets and
variables → Actions) holding a fine-grained token that can read that private repository. The checks then fetch it
into `tests/fixtures/private/`, which the guard never allows into this public repository.

## Sample files

Everything in `tests/fixtures/app` is made up: the 45-question questionnaire, the grade sheet and the Kobo export.
No real student, photo or exam is used anywhere in these tests.
