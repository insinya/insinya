// The first check of every run, a few seconds long: is the test kit complete, and is it the kit for this app?
//   1 every file listed in tests/kit-files.txt is here (GitHub's upload page takes at most 100 files at a time,
//     so a kit dragged in all at once can arrive with files missing)
//   2 tests/kit.json names the app version the tests are for; version.txt must be that version
// It stops the run with a plain message instead of letting tests fail in confusing ways.
//   node tests/kit-check.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const problems = [], notes = [], reported = new Set();
const part = f => f.startsWith('tests/app/suites/') ? 'part 1' : 'part 2';

// 1 every file of the kit
const listFile = path.join(__dirname, 'kit-files.txt');
if (!fs.existsSync(listFile)) problems.push('tests/kit-files.txt is missing, so the kit cannot be checked. Upload part 2 of the test kit again.');
else {
  const files = fs.readFileSync(listFile, 'utf8').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
  const missing = files.filter(f => !fs.existsSync(path.join(ROOT, f)));
  missing.forEach(f => reported.add(f));
  if (missing.length) {
    const parts = [...new Set(missing.map(part))].sort();
    problems.push(`${missing.length} of the kit's ${files.length} files are not in the repository. Upload ${parts.join(' and ')} of the test kit again` +
      ` (GitHub's upload page takes at most 100 files at a time). Missing: ${missing.slice(0, 12).join(', ')}${missing.length > 12 ? ' and ' + (missing.length - 12) + ' more' : ''}`);
  } else notes.push(`all ${files.length} files of the kit are here`);
}
// every test the list of tests names must exist (also catches a suites.json from a newer kit)
try {
  const suites = JSON.parse(fs.readFileSync(path.join(__dirname, 'app', 'suites.json'), 'utf8'));
  const gone = [...new Set(suites.filter(s => !fs.existsSync(path.join(__dirname, 'app', 'suites', s.file))).map(s => 'tests/app/suites/' + s.file))].filter(f => !reported.has(f));
  if (gone.length) problems.push(`The list of tests names ${gone.length} test file(s) that are not here: ${gone.join(', ')}. Upload part 1 of the test kit again.`);
} catch (e) { problems.push('tests/app/suites.json could not be read (' + e.message + '). Upload part 2 of the test kit again.'); }

// 2 the kit and the app are the same version
const vnum = s => { const m = /\bv(\d+)\b/.exec(s || ''); return m ? Number(m[1]) : null; };
let kit = null, app = null;
try { kit = JSON.parse(fs.readFileSync(path.join(__dirname, 'kit.json'), 'utf8')).forApp; } catch (e) { problems.push('tests/kit.json is missing or unreadable. Upload part 2 of the test kit again.'); }
try { app = fs.readFileSync(path.join(ROOT, 'version.txt'), 'utf8').trim(); } catch (e) { problems.push('version.txt is missing. Upload the shared copy for teachers again (admin.html, index.html, sw.js, version.txt).'); }
if (kit && app) {
  const k = vnum(kit), a = vnum(app);
  let inApp = null; try { const m = /var APP_VER='([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8')); inApp = m && m[1]; } catch (e) {}
  if (inApp && inApp !== app) problems.push(`version.txt says "${app}" but admin.html is "${inApp}". Upload all four files of the shared copy together (admin.html, index.html, sw.js, version.txt).`);
  if (k !== a) problems.push(a < k
    ? `The tests are for ${kit} but the app here is ${app}. Upload the ${kit} shared copy for teachers (admin.html, index.html, sw.js, version.txt), or go back to the ${'v' + a} test kit.`
    : `The app here is ${app} but the tests are for ${kit}. Upload the test kit for ${'v' + a} (both parts).`);
  else notes.push(`the app (${app}) and the tests (for ${kit}) match`);
}

const ok = !problems.length;
console.log(ok ? 'Kit check: OK, ' + notes.join('; ') : 'Kit check: STOPPED\n' + problems.map(p => '- ' + p).join('\n'));
if (process.env.GITHUB_ACTIONS) problems.forEach(p => console.log('::error title=Test kit::' + p.replace(/\n/g, ' ')));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
  ok ? `### Test kit ✅\n${notes.map(n => '- ' + n).join('\n')}\n\n` : `### Test kit ❌ fix this first, then run again\n${problems.map(p => '- ' + p).join('\n')}\n\n`);
process.exit(ok ? 0 : 1);
