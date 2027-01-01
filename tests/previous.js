// Finds the app as it was in the version before this one, from this repository's history, for the before-and-after
// checks (for example "exams made before print exactly as before"). It writes tests/app/.old/admin.html; setup.js
// makes a test copy of it and the tests compare the two. Needs the whole history (actions/checkout with fetch-depth: 0).
// Without a previous version it says so and the before-and-after checks are skipped, as before.
//   node tests/previous.js
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(__dirname, 'app', '.old');
const git = (...a) => { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); return r.status === 0 ? r.stdout : null; };
const note = m => { console.log('Previous version: ' + m); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Before and after\n' + m + '\n\n'); };
fs.rmSync(OUT, { recursive: true, force: true });
const now = fs.existsSync(path.join(ROOT, 'version.txt')) ? fs.readFileSync(path.join(ROOT, 'version.txt'), 'utf8').trim() : '';
const log = git('log', '--format=%H', '--', 'version.txt');
if (!now || log === null) { note('not found (no version.txt, or no history here); the before-and-after checks are skipped.'); process.exit(0); }
if (git('rev-parse', '--is-shallow-repository') === 'true\n') { note('the history was not fetched (fetch-depth: 0 is needed); the before-and-after checks are skipped.'); process.exit(0); }
for (const c of log.split('\n').filter(Boolean)) {
  const v = (git('show', c + ':version.txt') || '').trim();
  if (!v || v === now) continue;
  const app = git('show', c + ':admin.html');
  if (!app) continue;
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'admin.html'), app);
  fs.writeFileSync(path.join(OUT, 'version.txt'), v + '\n');
  note(`this run compares ${now} with the version before it, ${v} (from commit ${c.slice(0, 7)}).`);
  process.exit(0);
}
note(`no earlier version than ${now} in this repository's history; the before-and-after checks are skipped.`);
