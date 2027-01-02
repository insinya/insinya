// Makes a release from one edited admin.html: the teachers' shared copy and your own class app, with matching versions.
// It needs only Node (https://nodejs.org). It changes nothing in this folder and uploads nothing; it writes a new folder
// NEXT TO this one, because your class app holds your own Firebase project and sign-in address, which never belong here.
//
//   node tools/release.js --edited admin.html --class "C:\Insinya\class\admin.html" --version 103
//
//   --edited   the admin.html you changed (this repository's copy or your class app, either works)
//   --class    your class app's admin.html, any version: only its Firebase settings and sign-in address are read
//   --version  the new version number, higher than the one in version.txt
//   --date     optional, YYYY-MM-DD; today if left out
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const stop = m => { console.error('STOPPED: ' + m + '\nNothing was written.'); process.exit(1); };
const read = (f, what) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { stop('could not open ' + what + ': ' + f); } };
if (!opt('edited') || !opt('class') || !opt('version')) stop('use it like this:\n  node tools/release.js --edited admin.html --class "path to your class admin.html" --version 103');
const num = Number(String(opt('version')).replace(/^v/i, ''));
if (!Number.isInteger(num) || num < 1) stop('--version must be a whole number, like 103');
const now = new Date(), p2 = n => String(n).padStart(2, '0');
const date = opt('date') || `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) stop('--date must look like 2027-02-14');
const VER = `${date} v${num}`;
const edited = read(opt('edited'), 'the edited admin.html'), mine = read(opt('class'), 'your class admin.html');
const live = Number((/v(\d+)/.exec(read(path.join(ROOT, 'version.txt'), 'version.txt')) || [])[1] || 0);
if (num <= live) stop(`version ${num} is not higher than v${live}, the version here. Phones only offer an update when the number goes up.`);

// the places where the two editions differ
const RX = { fb: /var FB_CONFIG=\{[^}]*\};/g, email: /var FB_EMAIL='[^']*';/g, pub: /var PUB_CONFIG=\{[^}]*\};/g, help: /var HELP_CONFIG=(?:PUB_CONFIG|\{[^}]*\});/g, ver: /var APP_VER='\d{4}-\d{2}-\d{2} v\d+'/g };
const one = (s, rx, what, where) => { const m = s.match(rx) || []; if (m.length !== 1) stop(`${where}: expected "${what}" once, found it ${m.length} times.`); return m[0]; };
const set = (s, rx, what, to) => { one(s, rx, what, 'the edited admin.html'); return s.replace(rx, () => to); };
const my = { fb: one(mine, RX.fb, 'var FB_CONFIG', 'your class admin.html'), email: one(mine, RX.email, 'var FB_EMAIL', 'your class admin.html'), pub: one(mine, RX.pub, 'var PUB_CONFIG', 'your class admin.html') };
if (/PASTE/.test(my.fb + my.email + my.pub)) stop('the file given as --class is the shared copy, not your class app: it has no Firebase settings of its own.');
const blank = "{apiKey:'PASTE_apiKey',authDomain:'PASTE_authDomain',projectId:'PASTE_projectId',appId:'PASTE_appId'}";
const NOTE_CLASS = 'public project (look-up-page)', NOTE_SHARED = "public project ('+esc(PUB_CONFIG.projectId)+')";
const note = (s, to) => { const n = s.split(NOTE_CLASS).length + s.split(NOTE_SHARED).length - 2; if (n !== 1) stop('the edited admin.html: the "public project" note was changed; update tools/release.js to match.'); return s.split(NOTE_CLASS).join(to).split(NOTE_SHARED).join(to); };

const base = set(edited, RX.ver, 'var APP_VER', `var APP_VER='${VER}'`);
let cls = set(set(set(set(base, RX.fb, 'var FB_CONFIG', my.fb), RX.email, 'var FB_EMAIL', my.email), RX.pub, 'var PUB_CONFIG', my.pub), RX.help, 'var HELP_CONFIG', 'var HELP_CONFIG=PUB_CONFIG;');
cls = note(cls, NOTE_CLASS);
// the help inbox of the shared copy is your own lookup project, so teachers' messages reach you
let shared = set(set(set(set(base, RX.fb, 'var FB_CONFIG', `var FB_CONFIG=${blank};`), RX.email, 'var FB_EMAIL', "var FB_EMAIL='PASTE_your_Gmail_address';"), RX.pub, 'var PUB_CONFIG', `var PUB_CONFIG=${blank};`), RX.help, 'var HELP_CONFIG', my.pub.replace('PUB_CONFIG', 'HELP_CONFIG'));
shared = note(shared, NOTE_SHARED);

// a typing mistake in the code would leave a blank page: every script must at least be readable
const scripts = s => { const b = s.replace(/<template\b[\s\S]*?<\/template>/g, ''); return [...b.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]); };
for (const [name, s] of [['your class app', cls], ['the shared copy', shared]]) scripts(s).forEach(code => { try { new vm.Script(code); } catch (e) { stop(`the code in ${name} has a mistake: ${e.message}`); } });

// nothing of yours may be in the public copy
const project = (/projectId:'([^']+)'/.exec(my.fb) || [])[1], address = (/'([^']*)'/.exec(my.email) || [])[1];
if (project && shared.includes(project)) stop('the shared copy would contain your class Firebase project (' + project + ').');
if (address && shared.includes(address)) stop('the shared copy would contain your sign-in address.');

// the students' page of the shared copy comes out of the template inside admin.html
const t0 = shared.indexOf('<template id="lookup-tpl">'), t1 = shared.indexOf('</template>', t0); if (t0 < 0 || t1 < 0) stop('the students\' page template was not found in admin.html.');
let page = shared.slice(t0 + '<template id="lookup-tpl">'.length, t1);
const put = (a, b) => { if (page.split(a).length !== 2) stop('the students\' page template changed near: ' + a.slice(0, 50) + '. Update tools/release.js to match.'); page = page.split(a).join(b); };
put('var PUB=null;//PUBMARK', "/*CLASS-STATUS-SHARED-LOOKUP v1*/var PUB=(function(){var m=/[?&#]t=([a-z0-9-]{4,40})~([A-Za-z0-9_-]{20,80})/.exec(location.search+location.hash);return m?{projectId:m[1],apiKey:m[2]}:null;})();window.__nolink=!PUB;");
put('function getJ(doc,file){', "function getJ(doc,file){if(window.__nolink)return Promise.reject(new Error('nolink'));");
put('<p class="inst">Trinidad Municipal College</p>', '<p class="inst"></p>');
const index = '<!DOCTYPE html>\n<html lang="en">\n' + page + '\n</html>\n';

// the offline copy: its own name for each edition, with the new number
const sw0 = read(path.join(ROOT, 'sw.js'), 'sw.js');
const sw = (prefix, title) => { let s = sw0.replace(/^\/\* Insinya service worker(?:, shared copy for teachers \(only touches its own caches\))?:/, () => '/* Insinya service worker' + title + ':');
  const c = s.match(/var CACHE='[a-z-]+-v\d+';/g) || [], k = s.match(/k\.indexOf\('[a-z-]+-'\)===0/g) || []; if (c.length !== 1 || k.length !== 1) stop('sw.js changed; update tools/release.js to match.');
  return s.replace(c[0], () => `var CACHE='${prefix}v${num}';`).replace(k[0], () => `k.indexOf('${prefix}')===0`); };

const OUT = path.join(path.dirname(ROOT), 'insinya-release-v' + num); if (fs.existsSync(OUT)) stop('this folder already exists; delete or rename it first: ' + OUT);
const kit = JSON.parse(read(path.join(ROOT, 'tests', 'kit.json'), 'tests/kit.json')); kit.forApp = 'v' + num;
const write = (rel, s) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };
const A = '1 upload to insinya-insinya/', B = '2 upload to insinya-class/';
write(A + 'admin.html', shared); write(A + 'index.html', index); write(A + 'sw.js', sw('class-status-shared-', ', shared copy for teachers (only touches its own caches)')); write(A + 'version.txt', VER + '\n'); write(A + 'tests/kit.json', JSON.stringify(kit) + '\n');
write(B + 'admin.html', cls); write(B + 'sw.js', sw('stamp-admin-', '')); write(B + 'version.txt', VER + '\n');
console.log(`Release ${VER} is ready in:\n  ${OUT}\n\n1. Upload everything in "1 upload to insinya-insinya" to a NEW BRANCH of insinya/insinya. Wait for Checks to be green.\n2. Upload the 3 files in "2 upload to insinya-class" to insinya/class and use it yourself first.\n3. If it works, merge the branch. MAINTAINING.md, sections 6 and 8, shows each step.\nKeep this folder: it is your saved copy of v${num}. Folder 2 holds your own settings, so never upload it to insinya/insinya.`);
