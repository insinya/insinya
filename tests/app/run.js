// Runs the app tests.  node tests/app/run.js quick|full|stress|speed|browsers [--shard 2/4] [--only name,name]
// A test FAILS if it reports a failure, stops early (crash, time limit), runs fewer checks than its minimum, or lacks
// the line it must print. A test that fails while others run beside it gets one more run alone; passing then is
// reported as a note.  Results: the console, tests/app/.work/results/, and the GitHub job summary.
const fs = require('fs'), path = require('path'), { spawn, spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), W = path.join(__dirname, '.work'), RES = path.join(W, 'results');
const args = process.argv.slice(2), tier = args[0] || 'quick';
const opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const shard = (opt('shard') || '1/1').split('/').map(Number), only = opt('only') ? opt('only').split(',') : null;
const JOBS = Number(process.env.JOBS || 2);

if (!process.env.SKIP_SETUP) { const r = spawnSync(process.execPath, [path.join(__dirname, 'setup.js')], { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
fs.mkdirSync(RES, { recursive: true });
const hasTpl = fs.existsSync(path.join(W, 'tpl_blank.xlsx'));
const hasSoffice = spawnSync('sh', ['-c', 'command -v soffice'], { encoding: 'utf8' }).status === 0;
let list = JSON.parse(fs.readFileSync(path.join(__dirname, 'suites.json'), 'utf8'))
  .filter(s => only ? only.includes(s.name) : (tier === 'all' || s.tier === tier || (tier === 'browsers' && s.browsers)));
list = list.filter((s, i) => i % shard[1] === shard[0] - 1);

function runOne(s) {
  return new Promise(done => {
    if (s.needs === 'template' && !hasTpl) return done({ s, state: 'skip', why: 'needs the class record template (tests/fixtures/private/class-record.xlsx)', out: '' });
    const env = Object.assign({}, process.env);
    (s.env || '').split(' ').filter(Boolean).forEach(kv => { const i = kv.indexOf('='); env[kv.slice(0, i)] = kv.slice(i + 1); });
    // BROWSER=webkit (Safari's engine) or firefox: the same tests on that engine (see engine.js)
    if (env.BROWSER && env.BROWSER !== 'chromium') env.NODE_OPTIONS = ((env.NODE_OPTIONS || '') + ' --require ' + JSON.stringify(path.join(__dirname, 'engine.js'))).trim();
    const t0 = Date.now(), p = spawn(process.execPath, [path.join(__dirname, 'suites', s.file)].concat(s.args || []), { cwd: ROOT, env });
    let out = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    const timer = setTimeout(() => { out += '\nTIME LIMIT (' + s.timeout + ' s) reached'; p.kill('SIGKILL'); }, (s.timeout || 400) * 1000);
    p.on('close', code => {
      clearTimeout(timer);
      const lines = out.split('\n'), pass = lines.filter(l => /^PASS/.test(l)).length, fail = lines.filter(l => /^FAIL /.test(l));
      const crash = lines.find(l => !/^(PASS|FAIL)/.test(l) && /TimeoutError|Traceback|Error: |^node:internal|TIME LIMIT/.test(l));
      let why = '';
      if (fail.length) why = fail.length + ' failed: ' + fail[0].slice(0, 160);
      else if (code && !crash) why = 'ended with code ' + code;
      else if (crash) why = 'stopped: ' + crash.slice(0, 160);
      else if (pass < (s.min || 0)) why = 'only ' + pass + ' of ' + s.min + ' checks ran';
      else if (s.must && lines.filter(l => new RegExp(s.must).test(l)).length < (s.mustCount || 1)) why = 'missing "' + s.must + '"';
      else if (!pass && !s.must) why = 'no checks ran';
      fs.writeFileSync(path.join(RES, s.name + (process.env.BROWSER ? '-' + process.env.BROWSER : '') + '.txt'), out);
      done({ s, state: why ? 'fail' : 'ok', why, pass, secs: Math.round((Date.now() - t0) / 1000), out });
    });
  });
}

(async () => {
  console.log(`Insinya app tests: ${tier}${process.env.BROWSER ? ' on ' + process.env.BROWSER : ''}${shard[1] > 1 ? ' (part ' + shard.join(' of ') + ')' : ''}, ${list.length} suites, ${JOBS} at a time` + (hasTpl ? '' : '; class record template not present') + (hasSoffice ? '' : '; LibreOffice not installed'));
  const results = [], queue = list.slice();
  await Promise.all(Array.from({ length: JOBS }, async () => { while (queue.length) { const s = queue.shift(); const r = await runOne(s); results.push(r);
    console.log((r.state === 'ok' ? 'OK   ' : r.state === 'skip' ? 'SKIP ' : 'FAIL ') + s.name + (r.state === 'ok' ? ' (' + (r.pass ? r.pass + ' checks' : 'result line found') + ', ' + r.secs + ' s)' : ': ' + r.why)); } }));
  // a failure next to other tests gets one more run on its own
  for (const r of results.filter(r => r.state === 'fail')) {
    const again = await runOne(r.s);
    if (again.state === 'ok') { r.state = 'ok'; r.note = 'passed only on a second run (first: ' + r.why + ')'; r.pass = again.pass; console.log('OK   ' + r.s.name + ' on a second run'); }
    else { console.log('FAIL ' + r.s.name + ' again: ' + again.why); if (r.s.note) console.log('     ' + r.s.note); }
  }
  const ok = results.filter(r => r.state === 'ok'), bad = results.filter(r => r.state === 'fail'), skip = results.filter(r => r.state === 'skip');
  const summary = `${bad.length ? bad.length + ' of ' + results.length + ' FAILED' : 'All ' + ok.length + ' passed'}` + (skip.length ? `, ${skip.length} skipped (need the class record template)` : '') + `, ${ok.reduce((a, r) => a + r.pass, 0)} checks`;
  console.log('-----\n' + summary); ok.filter(r => r.note).forEach(r => console.log('NOTE ' + r.s.name + ': ' + r.note));
  if (process.env.GITHUB_STEP_SUMMARY) {
    const md = ['### App tests: ' + tier + (process.env.BROWSER ? ' on ' + process.env.BROWSER : '') + (shard[1] > 1 ? ' (part ' + shard.join(' of ') + ')' : ''), '', '**' + summary + '**', '', '| Test | Result |', '|---|---|']
      .concat(results.sort((a, b) => a.s.name.localeCompare(b.s.name)).map(r => `| ${r.s.name} | ${r.state === 'ok' ? '✅ ' + (r.pass ? r.pass + ' checks' : 'passed (its result line: ' + r.s.must.replace(/\|/g, '/') + ')') + (r.note ? ' ⚠️ ' + r.note : '') : r.state === 'skip' ? '⏭️ ' + r.why : '❌ ' + r.why.replace(/\|/g, '/')} |`));
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n') + '\n');
  }
  process.exit(bad.length ? 1 : 0);
})();
