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
    br.newContext = o => nc(ctxOpts(o)); br.newPage = o => np(ctxOpts(o)); return br; };
  pw.chromium = Object.assign(Object.create(engine), {
    launch: o => engine.launch(clean(o)).then(wrap),
    launchPersistentContext: (d, o) => engine.launchPersistentContext(d, ctxOpts(clean(o))),
    name: () => name
  });
}
