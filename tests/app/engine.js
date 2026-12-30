// Loaded before each test (node --require) when BROWSER is webkit (Safari's engine, as on every iPhone) or firefox.
// The tests ask Playwright for "chromium"; this hands them the chosen engine instead, and leaves out the settings that
// only Chrome understands (Chrome's start-up switches). The camera tests are not run on these engines.
const name = (process.env.BROWSER || 'chromium').toLowerCase();
if (name !== 'chromium') {
  const pw = require('playwright'); const engine = pw[name];
  if (!engine || !engine.launch) throw new Error('BROWSER must be chromium, webkit or firefox, not ' + name);
  const clean = o => { o = Object.assign({}, o || {}); delete o.args; delete o.executablePath; delete o.channel; delete o.chromiumSandbox; return o; };
  const ctxOpts = o => { o = Object.assign({}, o || {}); if (o.permissions) o.permissions = o.permissions.filter(p => p !== 'camera' && p !== 'microphone');
    if (name === 'firefox') delete o.isMobile; return o; };
  const wrap = br => { const nc = br.newContext.bind(br), np = br.newPage.bind(br);
    br.newContext = o => nc(ctxOpts(o)).then(wrapCtx); br.newPage = o => np(ctxOpts(o)).then(fixPage); return br; };
  // Safari's engine refuses a page opened from a file when it reads another file (the app's update check reads
  // version.txt), which a real web address never meets. So on WebKit the test copy is served the way GitHub Pages
  // serves it: file:///.../tests/app/.work/x.html becomes http://127.0.0.1:<port>/.../x.html (only files in this repository).
  let base = null;
  if (name === 'webkit') {
    const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..');
    const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.txt': 'text/plain', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.xlsx': 'application/octet-stream', '.webmanifest': 'application/manifest+json' };
    const server = http.createServer((q, r) => {
      const f = path.resolve(decodeURIComponent(q.url.split('?')[0].split('#')[0]));
      if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
    });
    base = new Promise(res => server.listen(0, '127.0.0.1', () => res('http://127.0.0.1:' + server.address().port)));
    server.unref();
  }
  const fixPage = pg => { if (!base) return pg; const go = pg.goto.bind(pg);
    pg.goto = async (u, o) => go(/^file:\/\//.test(u) ? (await base) + u.slice(7) : u, o); return pg; };
  const wrapCtx = ctx => { const np = ctx.newPage.bind(ctx); ctx.newPage = () => np().then(fixPage); return ctx; };
  pw.chromium = Object.assign(Object.create(engine), {
    launch: o => engine.launch(clean(o)).then(wrap),
    launchPersistentContext: (d, o) => engine.launchPersistentContext(d, ctxOpts(clean(o))).then(wrapCtx),
    name: () => name
  });
}
