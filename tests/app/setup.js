// Prepares tests/app/.work: a test copy of admin.html with a stand-in database (your real admin.html is not changed),
// the same SheetJS, JSZip and QR code files the app loads, and the sample files the tests use.
// Run by the test runner; you never need to run it by hand.
const fs = require('fs'), path = require('path'), https = require('https');
const ROOT = path.resolve(__dirname, '..', '..');
const W = path.join(__dirname, '.work');
const LIBS = { 'xlsx/dist/xlsx.full.min.js': /cdnjs[^'"]*\/xlsx\.full\.min\.js/, 'jszip/dist/jszip.min.js': /cdnjs[^'"]*\/jszip\.min\.js/, 'qrcode-generator/qrcode.js': /cdnjs[^'"]*\/qrcode\.min\.js/ };

function get(url) {
  return new Promise((res, rej) => https.get(url, r => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return get(r.headers.location).then(res, rej);
    if (r.statusCode !== 200) return rej(new Error(url + ': HTTP ' + r.statusCode));
    const b = []; r.on('data', d => b.push(d)); r.on('end', () => res(Buffer.concat(b)));
  }).on('error', rej));
}

function copyTree(src, dst) {
  if (!fs.existsSync(src)) return; fs.mkdirSync(dst, { recursive: true });
  for (const n of fs.readdirSync(src)) { if (n === '.git') continue; const s = path.join(src, n), d = path.join(dst, n);
    if (fs.statSync(s).isDirectory()) copyTree(s, d); else fs.copyFileSync(s, d); }
}

async function main() {
  const app = fs.readFileSync(path.join(ROOT, 'admin.html'), 'utf8');
  fs.rmSync(W, { recursive: true, force: true });
  fs.mkdirSync(W, { recursive: true });
  // 1 the test copy: the stand-in database goes in just before the app starts
  const fake = fs.readFileSync(path.join(__dirname, 'stand-in-database.js'), 'utf8');
  if (app.indexOf('\ninit();') < 0) throw new Error('admin.html: could not find where the app starts (init();)');
  let copy = app.replace('\ninit();', fake + '\ninit();');
  // the teachers' edition asks for Firebase details first; the test copy is "connected" to a made-up project
  const conn = { fb: { apiKey: 'test-key', projectId: 'test-class', authDomain: 'test-class.example.com', appId: '1:0:web:0' }, pub: { apiKey: 'test-pub-key', projectId: 'test-lookup', authDomain: 'test-lookup.example.com', appId: '1:0:web:1' }, email: 'teacher@example.com', school: 'Sample School', name: 'Test Teacher' };
  copy = copy.replace('<head>', '<head><script>try{if(!localStorage.getItem("cs_conn"))localStorage.setItem("cs_conn",' + JSON.stringify(JSON.stringify(conn)) + ');}catch(e){}</script>');
  fs.writeFileSync(path.join(W, 'preview.html'), copy);
  // 1a the version before this one, when tests/previous.js found it: a test copy made the same way, for the
  //     before-and-after checks (the tests read its path from OLD). If it cannot be made, those checks are skipped.
  const OLDSRC = path.join(__dirname, '.old', 'admin.html');
  if (fs.existsSync(OLDSRC)) {
    const old = fs.readFileSync(OLDSRC, 'utf8');
    if (old.indexOf('\ninit();') < 0) console.log('Previous version: could not make its test copy (no init();); the before-and-after checks are skipped');
    else fs.writeFileSync(path.join(W, 'old-preview.html'), old.replace('\ninit();', fake + '\ninit();').replace('<head>', '<head><script>try{if(!localStorage.getItem("cs_conn"))localStorage.setItem("cs_conn",' + JSON.stringify(JSON.stringify(conn)) + ');}catch(e){}</script>'));
  }
  // 1b a second copy for the real-Firestore tests: the real app, unchanged, pointed at Google's Firestore and Auth
  //    emulators on this computer (127.0.0.1:8080 and :9099), signed in as teacher@example.com without a Google window
  const E2E = path.join(W, 'e2e'); fs.mkdirSync(E2E, { recursive: true });
  const SDK = '<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js"></script>';
  if (app.indexOf(SDK) < 0) throw new Error('admin.html: the Firestore script tag changed; update tests/app/setup.js');
  const e2e = app.replace(SDK, SDK + '<script>' + fs.readFileSync(path.join(__dirname, 'e2e-connect.js'), 'utf8') + '</script>');
  fs.writeFileSync(path.join(E2E, 'admin.html'), e2e);
  for (const f of ['sw.js', 'index.html', 'version.txt']) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(E2E, f));
  // 2 the libraries, exactly the versions admin.html loads (from cdnjs), or from a folder given in INSINYA_VENDOR
  for (const [rel, rx] of Object.entries(LIBS)) {
    const dst = path.join(W, 'node_modules', rel); fs.mkdirSync(path.dirname(dst), { recursive: true });
    if (process.env.INSINYA_VENDOR) { fs.copyFileSync(path.join(process.env.INSINYA_VENDOR, rel), dst); continue; }
    const m = rx.exec(app); if (!m) throw new Error('admin.html does not load ' + rel);
    fs.writeFileSync(dst, await get('https://' + m[0]));
  }
  // 3 sample files, at the paths the tests expect
  const FX = path.join(ROOT, 'tests', 'fixtures', 'app');
  copyTree(FX, W);
  // the class record template is not part of this repository; tests that need it look for it here
  // (the private folder holds class-record.xlsx and the filled copies some tests read; INSINYA_PRIVATE can point elsewhere)
  const PRIV = process.env.INSINYA_PRIVATE || path.join(ROOT, 'tests', 'fixtures', 'private');
  copyTree(PRIV, W);
  if (fs.existsSync(path.join(PRIV, 'class-record.xlsx'))) fs.copyFileSync(path.join(PRIV, 'class-record.xlsx'), path.join(W, 'tpl_blank.xlsx'));
  for (const d of ['sh', 'sh/rev', 't53', 't55', 't56', 't59/cam', 't60', 't65', 't68', 'lk']) fs.mkdirSync(path.join(W, d), { recursive: true });
  console.log('Test copy ready: ' + path.relative(ROOT, W) + (fs.existsSync(path.join(W, 'tpl_blank.xlsx')) ? ' (with the class record template)' : ' (no class record template: those tests are skipped)') + (fs.existsSync(path.join(W, 'old-preview.html')) ? ' (with the previous version, for the before-and-after checks)' : ''));
}
main().catch(e => { console.error('Setup failed: ' + e.message); process.exit(1); });
