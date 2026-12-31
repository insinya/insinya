// A slow phone and a big class: 321 students, the processor slowed 4 times (a budget Android phone), and every
// screen and every action a teacher repeats all day is timed: each tab, a card scan, a check-in at the door, a roll call
// tap, a typed score, a stamp, the totals, a backup, the students' page, and reading a photographed answer sheet.
// Each has a budget; a change that makes the app noticeably slower fails here before a teacher feels it.
// The test copy's own start-up is not timed (its stand-in database is much slower to start than Firestore).
const { chromium } = require('playwright'); const path = require('path'); const W = require('../lib').W; const L = require('./omlib.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
process.on('unhandledRejection', e => { console.log('FAIL stopped: ' + String(e && e.message || e).split('\n')[0].slice(0, 300)); process.exit(1); });
const RATE = Number(process.env.SLOW || 4);
// budgets in milliseconds at 4x slower; SPEED_SCALE loosens them all on a busy computer (GitHub sets nothing)
const K = Number(process.env.SPEED_SCALE || 1);
// Measured here (4x slower): tabs 20-310, a scan 35, a tap 20, a score 65, a stamp 650, totals 280, a backup 180,
// an answer sheet 470, the first publish of 321 students 35 s, the next one 1.2 s. GitHub's computers are slower, so
// the budgets leave room; they are there to catch a change that makes something several times slower.
// The stamp is the slowest tap: the Award tab redraws its whole list of every student three times per stamp.
const BUD = { tab: 1500, sub: 1500, scan: 250, door: 250, tap: 250, score: 400, stamp: 1500, totals: 1500, backup: 2000, sheet: 4000, sheet200: 8000, lock1: 90000, lock2: 8000 };
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const worst = a => Math.max.apply(null, a);
const row = [];
const check = (what, kind, times, note) => {
  const m = med(times), w = worst(times), b = BUD[kind] * K;
  row.push([what, m, w, b]);
  // the typical time must be within the budget; one slow moment (the computer busy with something else) may reach 4x
  ok(m <= b && w <= b * 4, what + ': ' + Math.round(m) + ' ms typical, ' + Math.round(w) + ' ms worst (budget ' + Math.round(b) + ')' + (note ? ' ' + note : ''));
};
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Manila', permissions: ['camera'], acceptDownloads: true });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message.slice(0, 200))); pg.on('dialog', d => d.accept().catch(() => {}));
  await pg.route(/gstatic|googleapis|jsdelivr/, r => r.abort());
  const LIBS = { xlsx: 'xlsx/dist/xlsx.full.min.js', jszip: 'jszip/dist/jszip.min.js', qrcode: 'qrcode-generator/qrcode.js' };
  await pg.route(/cdnjs/, r => { const u = r.request().url(), k = Object.keys(LIBS).find(x => u.indexOf(x) >= 0); return k ? r.fulfill({ path: W + 'node_modules/' + LIBS[k], contentType: 'application/javascript' }) : r.abort(); });
  await pg.goto('file://' + (process.env.PREVIEW || W + 'preview.html') + '?terms&gb&big', { timeout: 180000 }); await pg.waitForTimeout(1500);
  const all = await pg.evaluate(() => window.__T.students().map(s => ({ id: s.id, blk: s.blk, sch: s.sch, name: s.name })));
  ok(all.length >= 300, 'a big class is loaded: ' + all.length + ' students');
  // writes reach only the listeners of the collection written, once at once and once when "the server" confirms, as in
  // Firestore (the stand-in otherwise refreshes every listener on every write, which is far slower than the real thing)
  await pg.evaluate(() => { window.__FIRE1 = true;
    window.__tm = fn => new Promise(res => { const t = performance.now(); fn(); setTimeout(() => setTimeout(() => requestAnimationFrame(() => res(performance.now() - t)), 0), 0); }); });
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  // time a click: the app redraws in the same step, so the click's own time is what the teacher waits; then one frame
  const tclick = sel => pg.evaluate(s => { const e = document.querySelector(s); return e ? window.__tm(() => e.click()) : -1; }, sel);
  const tscan = id => pg.evaluate(t => window.__tm(() => window.__T.scHandle(t)), 'TMC card #' + id);
  const twice = async (sel, n) => { const out = []; for (let i = 0; i < (n || 3); i++) { const t = await tclick(sel); if (t >= 0) out.push(t); await pg.waitForTimeout(120); } return out; };

  // 1 every top tab, three times each (the first visit and the return visits)
  const tops = await pg.$$eval('.tabs [data-tab]', e => e.map(x => x.getAttribute('data-tab')));
  const tabT = {}; for (let r = 0; r < 3; r++) for (const t of tops) { const d = await tclick(`.tabs [data-tab="${t}"]`); (tabT[t] = tabT[t] || []).push(d); await pg.waitForTimeout(100); }
  for (const t of tops) check('open ' + t.replace('@', '') + ' tab', 'tab', tabT[t]);
  for (const grp of ['@setup', '@care']) {
    await pg.click(`.tabs [data-tab="${grp}"]`); await pg.waitForTimeout(200);
    const subs = await pg.$$eval('.subtabs [data-tab]', e => e.map(x => x.getAttribute('data-tab')));
    for (const s of subs) check('open ' + grp.slice(1) + ' \u2192 ' + s, 'sub', await twice(`.subtabs [data-tab="${s}"]`, 2));
  }

  // 2 card scans (the scanner's own step after a code is read), 40 students in a row
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(300);
  const scanT = []; for (const s of all.slice(0, 40)) { scanT.push(await tscan(s.id)); await pg.waitForTimeout(40); }
  check('a card scan', 'scan', scanT);
  await pg.evaluate(() => { try { window.__T.y74.scClear && window.__T.y74.scClear(); } catch (e) {} });

  // 3 check in at the door: a block of 40 coming in
  const blocks = [...new Set(all.map(s => s.blk))].sort(); const A = blocks[0], mem = all.filter(s => s.blk === A);
  await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(300);
  let doorT = [];
  if (await pg.$('#dopen')) {
    await pg.selectOption('#dblk', A).catch(() => {}); await pg.click('#dopen'); await pg.waitForTimeout(800);
    for (const s of mem.slice(0, 40)) { doorT.push(await tscan(s.id)); await pg.waitForTimeout(60); }
    check('a check-in at the door', 'door', doorT);
    await pg.evaluate(() => { const x = document.getElementById('scx'); if (x) x.click(); }); await pg.waitForTimeout(400);
    for (const s of ['.dkx', '#dendno', '.dend button']) if (await pg.$(s)) { await pg.click(s).catch(() => {}); break; }
    await pg.evaluate(() => { const o = document.getElementById('scanov'); if (o && o.classList.contains('on')) { const x = document.getElementById('scx'); if (x) x.click(); } });
  } else ok(false, 'the "Check in at the door" card is on the Scan tab');
  await pg.reload({ timeout: 180000 }); await pg.waitForTimeout(1500); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  await pg.evaluate(() => { window.__FIRE1 = true;
    window.__tm = fn => new Promise(res => { const t = performance.now(); fn(); setTimeout(() => setTimeout(() => requestAnimationFrame(() => res(performance.now() - t)), 0), 0); }); });

  // 4 a roll call of the biggest block: every tap times the next student's card
  await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(300);
  const counts = {}; all.forEach(s => { counts[s.blk] = (counts[s.blk] || 0) + 1; }); const big = Object.keys(counts).sort((x, y) => counts[y] - counts[x])[0];
  await pg.selectOption('#rcb', big).catch(() => {}); await pg.waitForTimeout(200);
  const tapT = [];
  if (await pg.$('#rcgo')) { await pg.click('#rcgo'); await pg.waitForTimeout(300);
    for (let i = 0; i < counts[big]; i++) { const t = await tclick(`[data-rc="${['p', 'p', 'l', 'a', 'p'][i % 5]}"]`); if (t < 0) break; tapT.push(t); await pg.waitForTimeout(30); }
    check('a roll call tap (' + tapT.length + ' students of ' + big + ')', 'tap', tapT);
    if (await pg.$('#rcend')) await pg.click('#rcend'); const sv = await twice('#rcsave', 1); check('saving the roll call', 'score', sv);
  } else ok(false, 'the roll call starts');

  // 5 typed scores in a quiz of the biggest block
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); await pg.click('[data-gbt="p"]').catch(() => {}); await pg.selectOption('#gbb', big).catch(() => {}); await pg.waitForTimeout(300);
  const open = await pg.$('[data-gbo]'); const scoreT = [];
  if (open) { await open.click(); await pg.waitForTimeout(500);
    const ids = await pg.$$eval('[data-gs]', e => e.slice(0, 25).map(x => x.getAttribute('data-gs')));
    for (const [i, id] of ids.entries()) scoreT.push(await pg.evaluate(([id, v]) => { const e = document.querySelector('[data-gs="' + id + '"]'); e.value = v; return window.__tm(() => { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); }, [id, String(5 + i % 10)]));
    check('a typed score (' + scoreT.length + ' in a row)', 'score', scoreT);
  } else ok(false, 'a score sheet opens');

  // 6 stamps
  if (await pg.$('.tabs [data-tab="award"]')) { await pg.click('.tabs [data-tab="award"]'); await pg.waitForTimeout(400);
    const aw = await pg.$$eval('[data-aw][data-v="1"]', e => e.slice(0, 12).map(x => x.getAttribute('data-aw'))); const stT = [];
    for (const a of aw) { stT.push(await tclick(`[data-aw="${a}"][data-v="1"]`)); await pg.waitForTimeout(150); }
    check('a stamp (' + stT.length + ' in a row)', 'stamp', stT); }

  // 7 the totals of every student, a backup, the students' page
  await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(200);
  check('the totals of ' + all.length + ' students', 'totals', await (async () => { const o = []; for (let i = 0; i < 2; i++) { o.push(await tclick('.tabs [data-tab="@totalsg"]')); await pg.waitForTimeout(200); await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(200); } return o; })());
  await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
  const bk = []; for (let i = 0; i < 2; i++) { await pg.evaluate(() => { window.__b64 = null; }); const t0 = Date.now(); await pg.click('#bkdl');
    for (let j = 0; j < 600 && !(await pg.evaluate(() => !!window.__b64)); j++) await pg.waitForTimeout(50); bk.push(Date.now() - t0); await pg.waitForTimeout(300); }
  check('a backup of the whole class', 'backup', bk);
  // publishing: every student's record is locked with their own code. The first time is the slow one; after that the
  // keys are remembered and only what changed is redone (auto-publish runs it again and again)
  const lock = async () => { await pg.evaluate(() => { window.__b64 = null; const t = document.getElementById('toast'); if (t) t.textContent = ''; }); const t0 = Date.now(); await pg.evaluate(() => { window.__T.exportStudents(false); });
    let msg = ''; for (let j = 0; j < 2400; j++) { await pg.waitForTimeout(50); msg = await pg.evaluate(() => (document.getElementById('toast') || {}).textContent || ''); if (/^(Ready|Saved)|could not|failed|error/i.test(msg)) break; }
    return { t: Date.now() - t0, msg }; };
  const l1 = await lock(); for (let j = 0; j < 200 && !(await pg.evaluate(() => !!window.__b64)); j++) await pg.waitForTimeout(100); await pg.waitForTimeout(1500); const l2 = await lock();
  ok(/^(Ready|Saved)/.test(l1.msg) && /^(Ready|Saved)/.test(l2.msg), 'publishing finishes (' + (l1.msg || 'no message').slice(0, 60) + ')');
  check('first publish: locking ' + all.length + ' records', 'lock1', [l1.t]);
  check('next publish (keys remembered)', 'lock2', [l2.t]);

  // 8 reading photographed answer sheets (the heaviest work on a phone): 3 photos of a 50-item exam
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const mine = [big]; const st = all.filter(s => s.blk === big).slice(0, 3);
  await pg.evaluate(mine => { const F = window.__FDB.raw; const key = 'ABCDABCDAB'.repeat(5); F.set('gbi', 'sp', { t: 'p', c: 'e', n: 'Speed exam', mx: 50, day: 20261214, b: mine, ts: 9, om: { n: 50, c: 4, k: 1, p: 'l', keys: { A: key } } }); F.set('gbr', 'sp', { r: {} }); }, mine);
  await pg.waitForTimeout(400);
  const P = await L.pages(b); const R = L.rng(7); const files = [];
  for (const s of st) { const plan = L.fillPlan(R, 50, 4, i => 'ABCD'[i % 4], { blank: 0, double: 0, faint: 0, erased: 0 }); files.push({ name: s.sch + '.jpg', mimeType: 'image/jpeg', buffer: await L.photo(P, pg, 'sp', { plan, set: 'A', sch: s.sch, C: 4, name: s.name, shot: { rx: 8, ry: -5, rz: 3, scale: .8, light: .2, blur: .4, dim: .9 }, r: R }) }); }
  await P.sheet.close(); await P.cam.close();
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); if (await pg.$('#gbback')) await pg.click('#gbback'); await pg.click('[data-gbt="p"]').catch(() => {}); await pg.selectOption('#gbb', big).catch(() => {}); await pg.waitForTimeout(300);
  await pg.click('[data-gbo="sp"]'); await pg.waitForTimeout(500); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const shT = [];
  if (await pg.$('#omf')) {
    const state = () => pg.evaluate(() => { const m = document.getElementById('ommsg'); return { msg: m && m.style.display !== 'none' ? m.textContent : '', rev: !!window.__T.y75.rev() }; });
    for (const f of files) { await pg.evaluate(() => { const m = document.getElementById('ommsg'); if (m) m.textContent = ''; }); const t0 = Date.now(); await pg.setInputFiles('#omf', [f]); let t = 0;
      for (let i = 0; i < 1200; i++) { await pg.waitForTimeout(50); const st = await state();
        if (st.rev) { if (!t) t = Date.now() - t0; await pg.click('[data-omrev="ok"]').catch(() => {}); continue; }
        if (/^Done:/.test(st.msg)) { if (!t) t = Date.now() - t0; break; } }
      shT.push(t || 60000); await pg.waitForTimeout(300); }
    const got = await pg.evaluate(() => Object.keys((window.__DATA.gbs.sp || {}).s || {}).length);
    check('reading one photographed answer sheet', 'sheet', shT, '(' + got + ' of 3 scored)');
    // the 200-item sheet (v98): a whole long-bond page, A-E, laid sideways under the camera
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await pg.evaluate(mine => { const F = window.__FDB.raw; const key = 'ABCDE'.repeat(40); F.set('gbi', 'sp2', { t: 'p', c: 'e', n: 'Speed exam 200', mx: 200, day: 20261214, b: mine, ts: 9, om: { n: 200, c: 5, k: 1, p: 'l', keys: { A: key } } }); F.set('gbr', 'sp2', { r: {} }); }, mine);
    await pg.waitForTimeout(400);
    const P2 = await L.pages(b); const files2 = [];
    for (const s of st.slice(0, 2)) { const plan = L.fillPlan(R, 200, 5, i => 'ABCDE'[i % 5], { blank: 0, double: 0, faint: 0, erased: 0 }); files2.push({ name: s.sch + '-200.jpg', mimeType: 'image/jpeg', buffer: await L.photo(P2, pg, 'sp2', { plan, set: 'A', sch: s.sch, C: 5, name: s.name, r: R, shot: { rx: 6, ry: 0, rz: 90, scale: 1, light: .2, blur: .4 } }) }); }
    await P2.sheet.close(); await P2.cam.close();
    if (await pg.$('#gbback')) await pg.click('#gbback'); await pg.waitForTimeout(200); await pg.click('[data-gbo="sp2"]').catch(() => {}); await pg.waitForTimeout(500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const sh2 = [];
    if (await pg.$('#omf')) {
      for (const f of files2) { await pg.evaluate(() => { const m = document.getElementById('ommsg'); if (m) m.textContent = ''; }); const t0 = Date.now(); await pg.setInputFiles('#omf', [f]); let t = 0;
        for (let i = 0; i < 1200; i++) { await pg.waitForTimeout(50); const st2 = await state();
          if (st2.rev) { if (!t) t = Date.now() - t0; await pg.click('[data-omrev="ok"]').catch(() => {}); continue; }
          if (/^Done:/.test(st2.msg)) { if (!t) t = Date.now() - t0; break; } }
        sh2.push(t || 60000); await pg.waitForTimeout(300); }
      const got2 = await pg.evaluate(() => Object.keys((window.__DATA.gbs.sp2 || {}).s || {}).length);
      ok(got2 === 2, 'both 200-item sheets scored (' + got2 + ' of 2)');
      check('reading one 200-item sheet (a whole page)', 'sheet200', sh2, '(' + got2 + ' of 2 scored)');
    } else ok(false, 'the 200-item exam opens');
  } else ok(false, 'the exam opens with "Check from photos"');

  ok(!errs.length, 'no script errors ' + errs.slice(0, 3).join(' | '));
  console.log('\n   what                                          typical   worst   budget (ms, ' + RATE + 'x slower)');
  row.forEach(r => console.log('   ' + r[0].slice(0, 44).padEnd(46) + String(Math.round(r[1])).padStart(7) + String(Math.round(r[2])).padStart(8) + String(Math.round(r[3])).padStart(9)));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
