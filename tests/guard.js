// Keeps class data and private details out of this public repository.
// Runs first in every check; it fails if a file that could hold real students' data is added.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['.git', 'node_modules', 'test-results', 'playwright-report', '.lighthouseci', '.work']);
const FIXTURES = path.join('tests', 'fixtures') + path.sep;
const problems = [];
const files = [];
(function walk(dir) {
  for (const n of fs.readdirSync(dir)) {
    if (SKIP.has(n)) continue;
    const f = path.join(dir, n), rel = path.relative(ROOT, f);
    if (fs.statSync(f).isDirectory()) walk(f); else files.push(rel);
  }
})(ROOT);

const DATA_NAMES = [/(^|\/)data-\d+\.json$/, /(^|\/)student-data\.json$/, /codes?\.csv$/i, /backup/i, /\.zip$/i, /\.xlsx?$/i, /roster/i];
for (const rel of files) {
  const unix = rel.split(path.sep).join('/');
  if (!rel.startsWith(FIXTURES) && DATA_NAMES.some(r => r.test(unix)))
    problems.push(unix + ': looks like class data (student codes, published records, a backup or a spreadsheet). Keep it out of this repository.');
}

// The class record template belongs to its author and stays in a private repository
if (files.some(f => f.split(path.sep).join('/').startsWith('tests/fixtures/private/')))
  problems.push('tests/fixtures/private: this folder holds the class record template and must never be added to this public repository');

// The fixture is fictional: student IDs start with 99- and the school is "Sample School"
const fixDir = path.join(ROOT, 'tests', 'fixtures', 'students-page');
if (fs.existsSync(fixDir)) {
  const csv = fs.readFileSync(path.join(fixDir, 'codes.csv'), 'utf8').trim().split('\n').slice(1);
  if (!csv.every(l => /^99-\d{4},/.test(l))) problems.push('tests/fixtures: every test student ID must start with 99- (fictional)');
  for (const f of ['index.html', 'student-data.json'])
    if (!/Sample School/.test(fs.readFileSync(path.join(fixDir, f), 'utf8'))) problems.push('tests/fixtures/' + f + ': the school must be "Sample School"');
}

// The public app must not carry anyone's own sign-in email or class project
const app = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
if (!/var FB_EMAIL='PASTE/.test(app)) problems.push('admin.html: FB_EMAIL must be the PASTE placeholder, not a real email');
const emails = app.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z0-9.-]*[a-z]{2,}/g) || [];
const real = emails.filter(e => !/@example\.(com|org)$/.test(e));
if (real.length) problems.push('admin.html: contains email addresses: ' + [...new Set(real)].join(', '));
const projects = [...new Set((app.match(/projectId:'([^']*)'/g) || []).map(x => x.slice(11, -1)))];
const allowed = ['PASTE_projectId', 'look-up-page'];   // look-up-page = the help inbox, which is meant to be shared
const extra = projects.filter(p => !allowed.includes(p));
if (extra.length) problems.push('admin.html: contains a class Firebase project: ' + extra.join(', '));

if (problems.length) { console.error('Guard found ' + problems.length + ' problem(s):\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('Guard: ' + files.length + ' files checked, no class data or private details found.');
