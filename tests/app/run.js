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

// the kit check first: a missing file or a kit for another version stops the run with a plain message
if (!process.env.SKIP_KIT_CHECK) { const k = spawnSync(process.execPath, [path.join(ROOT, 'tests', 'kit-check.js')], { stdio: 'inherit', env: Object.assign({}, process.env, { GITHUB_STEP_SUMMARY: '' }) }); if (k.status) process.exit(k.status); }
if (!process.env.SKIP_SETUP) { const r = spawnSync(process.execPath, [path.join(__dirname, 'setup.js')], { stdio: 'inherit' }); if (r.status) process.exit(r.status); }
fs.mkdirSync(RES, { recursive: true });
const hasTpl = fs.existsSync(path.join(W, 'tpl_blank.xlsx'));
const hasOld = fs.existsSync(path.join(W, 'old-preview.html'));
const appVer = (() => { try { return fs.readFileSync(path.join(ROOT, 'version.txt'), 'utf8').trim(); } catch (e) { return '?'; } })();
const oldVer = (() => { try { return fs.readFileSync(path.join(__dirname, '.old', 'version.txt'), 'utf8').trim(); } catch (e) { return ''; } })();
const hasSoffice = spawnSync('sh', ['-c', 'command -v soffice'], { encoding: 'utf8' }).status === 0;
let list = JSON.parse(fs.readFileSync(path.join(__dirname, 'suites.json'), 'utf8'))
  .filter(s => only ? only.includes(s.name) : (tier === 'all' || s.tier === tier || (tier === 'browsers' && s.browsers)));
list = list.filter((s, i) => i % shard[1] === shard[0] - 1);

// what a failure most likely means, in a line, for the results table
function hint(r) {
  const o = r.out || '', w = r.why || '';
  if (/Cannot find module '[^']*tests\/app\/suites\//.test(o)) return 'a test file is missing from the repository: upload part 1 of the test kit again';
  if (/Cannot find module/.test(o)) return 'a file the tests need is missing: upload both parts of the test kit again';
  if (/TIME LIMIT/.test(o)) return 'ran out of time: GitHub\'s computer may have been slow; run again, and if it fails twice, send the results';
  if (/only \d+ of \d+ checks ran/.test(w)) return 'the test stopped part way: send the results';
  if (/^1 failed: FAIL stopped/.test(w) && /Failed to find element|waiting for (locator|selector)/.test(o)) return 'the test looked for something on screen that is not there: a real change or bug; send the results';
  return 'a check found something wrong: send the results';
}
function runOne(s) {
  return new Promise(done => {
    if (s.needs === 'template' && !hasTpl) return done({ s, state: 'skip', why: 'needs the class record template (tests/fixtures/private/class-record.xlsx)', out: '' });
    const env = Object.assign({}, process.env);
    // the previous version's test copy, when setup.js made one: the before-and-after checks run against it
    if (!env.OLD && hasOld) env.OLD = path.join(W, 'old-preview.html');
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
  console.log(`Insinya app tests: ${tier}${process.env.BROWSER ? ' on ' + process.env.BROWSER : ''}${shard[1] > 1 ? ' (part ' + shard.join(' of ') + ')' : ''}, ${list.length} suites, ${JOBS} at a time` + (hasTpl ? '' : '; class record template not present') + '; app ' + appVer + (hasOld ? ', compared with ' + oldVer : '') + (hasSoffice ? '' : '; LibreOffice not installed'));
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
    const esc = t => String(t).replace(/\|/g, '/').replace(/</g, '&lt;');
    const md = ['### App tests: ' + tier + (process.env.BROWSER ? ' on ' + process.env.BROWSER : '') + (shard[1] > 1 ? ' (part ' + shard.join(' of ') + ')' : '') + ', app ' + appVer, '', '**' + summary + '**' + (hasOld ? ' · before-and-after checks against ' + oldVer : ''), '']
      .concat(bad.length ? ['| Failed test | What happened | What it most likely means |', '|---|---|---|'].concat(bad.map(r => `| ❌ ${r.s.name} | ${esc(r.why)} | ${hint(r)} |`)).concat(['']) : [])
      .concat(bad.length ? bad.map(r => { const f = r.out.split('\n').filter(l => /^FAIL /.test(l)).slice(0, 8); return f.length ? `<details><summary>${r.s.name}: the failed checks</summary>\n\n${f.map(l => '- ' + esc(l.slice(5, 220))).join('\n')}\n\n</details>\n` : ''; }) : [])
      .concat(['<details><summary>Every test in this part</summary>', '', '| Test | Result |', '|---|---|'])
      .concat(results.sort((a, b) => a.s.name.localeCompare(b.s.name)).map(r => `| ${r.s.name} | ${r.state === 'ok' ? '✅ ' + (r.pass ? r.pass + ' checks' : 'passed (its result line: ' + esc(r.s.must) + ')') + (r.note ? ' ⚠️ ' + esc(r.note) : '') : r.state === 'skip' ? '⏭️ ' + r.why : '❌ ' + esc(r.why)} |`)).concat(['', '</details>']);
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join('\n') + '\n');
  }
  process.exit(bad.length ? 1 : 0);
})();
