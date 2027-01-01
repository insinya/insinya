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
| **speed** | A slow phone: 321 students with the processor 4 times slower. Every tab and every action a teacher repeats is timed against a budget (a scan, a roll call tap, a score, a stamp, publishing, reading an answer sheet) | After every change (Actions → Checks) | about 5 min |
| **stress** | Whole classes and whole semesters: 321 students, a class of answer sheets photographed at random angles, a week of attendance scanning, hundreds of random taps | When you click Run workflow (Actions → Stress tests), and every Sunday evening | about 20 to 40 min, in 4 parts |
| **browsers** | 40 of the tests on Safari's engine (WebKit, which every iPhone and iPad browser uses) and on Firefox. The camera tests stay on Chrome | When you click Run workflow (Actions → Safari and Firefox) | about 15 min |
| **real Firestore** | The real app, unchanged, on Google's own Firestore and sign-in engines (the emulators) with the real security rules: sign-in, adding students, a roll call, scores, stamps, publishing, a backup and restore, two devices with one offline, then a class of 391 | When you click Run workflow (Actions → Real Firestore) | about 10 min |

Each test prints `PASS` or `FAIL` lines. A test fails if any check fails, if it stops early, or if fewer checks ran
than it should. A test that fails while others run beside it gets one more run on its own; if it passes then, the
summary says so, and that still deserves a look.

## Before the tests, and on the live sites

- **The kit check** (`tests/kit-check.js`) runs first, in seconds. It stops the run with a plain message when a kit
  file is missing (GitHub's upload page takes at most 100 files at a time, so upload the kit in its two parts) or when
  the kit is for another app version than `version.txt` (`tests/kit.json` names the version the tests are for).
- **Before and after** (`tests/previous.js`): on GitHub the full tests take the app's previous version from this
  repository's history, so checks such as "exams made before print exactly as before" run there too.
- **The results table**: each run's Summary page on the Actions tab lists every failed test, what happened, and what
  it most likely means. No need to download the results to see what failed.
- **The live sites** (`tests/live-check.js`, workflow "Live sites"): after each upload of the app and every Monday,
  the pages students and teachers open are checked: they load, show the version uploaded, the app and its offline copy
  agree, every outside file still loads, and the pages open in Chrome without a script error. It only reads public
  pages. For your class app, the same check runs from the insinya/class repository (its `.github/workflows/live-check.yml`).

## Run them on your own computer

Needs Node.js 22.

```
npm ci
npx playwright install chromium
npm run test:app:quick      # or test:app:full, test:app:stress, test:app:speed
```

Safari's engine and Firefox: `npx playwright install webkit firefox`, then `npm run test:app:safari` or
`npm run test:app:firefox`. The real Firestore test also needs Java 21: `npm run test:app:firestore` starts the
emulators, runs it, and stops them. Nothing it does reaches your real Firebase projects.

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
