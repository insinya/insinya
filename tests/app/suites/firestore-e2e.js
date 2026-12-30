// The real app against Google's real Firestore engine (the emulator), with the real security rules, as a teacher uses it:
// sign in, add students by typing and from a grade sheet, a roll call, a quiz with scores, stamps, publish to students,
// a backup and a restore, two devices with one offline, a reload, then a full-size class of 321 more students.
// What the app shows is checked against what the database really holds (read directly, past the rules).
// Needs the emulators: npm run test:app:firestore (GitHub runs it in the "Real Firestore" job).
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const { W, XLSX } = require('../lib'); const { rulesFor } = require('../../rules/extract');
const FS = 'http://127.0.0.1:8080', AU = 'http://127.0.0.1:9099', P = 'demo-insinya', PUB = 'demo-insinya-pub', TEACHER = 'teacher@example.com';
// On a failure a picture of the screen goes to tests/app/.work/results (GitHub keeps it with the run).
const SHOTS = path.join(W, 'results'); fs.mkdirSync(SHOTS, { recursive: true }); let CUR = null, nshot = 0;
const shot = () => CUR ? CUR.screenshot({ path: path.join(SHOTS, 'firestore-e2e-' + (++nshot) + '.png'), fullPage: true }).catch(() => {}) : Promise.resolve();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) { fails++; shot(); } };
process.on('unhandledRejection', async e => { console.log('FAIL stopped: ' + String(e && e.message || e).split('\n')[0].slice(0, 300));
  try { if (CUR) console.log('   messages shown: ' + JSON.stringify(await CUR.evaluate(() => window.__toasts || [])).slice(0, 600)); } catch (x) {}
  await shot(); process.exit(1); });

// ---- the database, read directly (as the owner, past the rules)
const H = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
function val(v) {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null; if ('timestampValue' in v) return v.timestampValue;
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = val(x); return o; }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  return null;
}
async function col(c, proj) {
  const out = {}; let tok = '';
  do { const r = await fetch(`${FS}/v1/projects/${proj || P}/databases/(default)/documents/${c}?pageSize=300${tok ? '&pageToken=' + encodeURIComponent(tok) : ''}`, { headers: H });
    const j = await r.json(); (j.documents || []).forEach(d => { let o = val({ mapValue: { fields: d.fields || {} } }); if (o && typeof o.j === 'string' && d.name.indexOf('/pub/') < 0) { try { o = Object.assign(JSON.parse(o.j), o.ts !== undefined ? { ts: o.ts } : {}); } catch (e) {} } out[d.name.split('/').pop()] = o; }); tok = j.nextPageToken || ''; } while (tok);
  return out;
}
async function until(fn, ms, step) { const t0 = Date.now(); let v; while (Date.now() - t0 < (ms || 20000)) { v = await fn(); if (v) return v; await new Promise(r => setTimeout(r, step || 300)); } return v; }
async function reset() {
  for (const p of [P, PUB]) { await fetch(`${FS}/emulator/v1/projects/${p}/databases/(default)/documents`, { method: 'DELETE' }); await fetch(`${AU}/emulator/v1/projects/${p}/accounts`, { method: 'DELETE' }); }
  const put = (p, rules) => fetch(`${FS}/emulator/v1/projects/${p}:securityRules`, { method: 'PUT', headers: H, body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: rules }] } }) });
  const a = await put(P, rulesFor('rulesMain', TEACHER)), b = await put(PUB, rulesFor('rulesPub', TEACHER));
  return a.ok && b.ok;
}
// ---- the app, served the way GitHub Pages serves it
const ROOT = path.join(W, 'e2e');
const server = http.createServer((q, s) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'admin.html');
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'text/plain' }); fs.createReadStream(f).pipe(s); });
const URL0 = 'http://127.0.0.1:4176/admin.html';

function sheet(b, list) {
  const aoa = [['SAMPLE SCHOOL'], ['GRADE SHEET'], ['SUBJECT', '', ':', 'CS 1' + b.slice(5), '', 'UNITS', ':', '3'], ['DESCRIPTION', '', ':', 'Programming', '', 'DAYS', ':', 'MWF'],
    ['SEMESTER', '', ':', '2nd Semester', '', 'TIME', ':', '8:00-9:00 AM'], ['ACADEMIC YEAR', '', ':', '2026-2027', '', 'ROOM', ':', 'CL1'], [], ['No.', 'ID NUMBER', 'NAME', '', '', 'Course & Year']];
  let k = 1; for (const sx of ['M', 'F']) { aoa.push(['', sx === 'M' ? 'MALE' : 'FEMALE']); list.filter(p => p.sex === sx).forEach(p => aoa.push([k++, p.sch, p.last, ',', p.first, '', 'BSCS-1'])); }
  aoa.push([]); aoa.push(['', '*** NOTHING FOLLOWS ***']);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'Grade Sheet'); const f = path.join(W, 'e2e', b + '.xlsx'); XLSX.writeFile(wb, f); return f;
}
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', word = n => 'Sur' + ABC[n % 26].toLowerCase() + ABC[Math.floor(n / 26) % 26].toLowerCase() + 'an';

(async () => {
  await new Promise(r => server.listen(4176, '127.0.0.1', r));
  const up = await fetch(FS).then(() => true, () => false) && await fetch(AU).then(() => true, () => false);
  if (!up) { console.log('FAIL the Firestore and Auth emulators are not running (start with: npm run test:app:firestore)'); process.exit(1); }
  ok(await reset(), 'the emulators start empty, with the security rules exactly as admin.html gives them');
  const b = await chromium.launch(); const errs = [];
  const open = async (offlineLater) => { const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(e.message.slice(0, 200))); pg.on('dialog', d => d.accept().catch(() => {}));
    await pg.goto(URL0); return { ctx, pg }; };
  const toasts = pg => pg.evaluate(() => (window.__toasts || []).slice());
  const bad = t => t.filter(x => /not saved|could not|failed|error|refused|permission/i.test(x));

  // 1 sign in
  const A = await open(); let pg = A.pg; CUR = pg;
  const gsi = await until(() => pg.$('#gsi'), 20000); ok(!!gsi, 'the sign-in screen shows (a real Firebase sign-in, through the Auth emulator)');
  await pg.click('#gsi'); const tabs = await until(() => pg.$('.tabs [data-tab="home"]'), 20000);
  ok(!!tabs, 'signed in as the teacher: the app opens on an empty class');

  // 2 students: typed, then a grade sheet of 40
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]').catch(() => {}); await pg.waitForTimeout(400);
  const typed = []; for (let i = 1; i <= 30; i++) typed.push('99-5' + String(i).padStart(5, '0') + ' | Typed' + i + ', Student');
  await pg.fill('#rn', typed.join('\n')); await pg.fill('#rb', 'BSIT 1A'); await pg.click('#addn');
  let ros = await until(async () => { const r = await col('roster'); return Object.keys(r).length >= 30 ? r : null; }, 30000);
  ok(ros && Object.keys(ros).length === 30 && Object.values(ros).every(s => s.blk === 'BSIT 1A' && /^99-5/.test(s.sch)), '30 typed students are in the real database, each with its block and school ID');
  await pg.setInputFiles('#rgf', path.join(W, 't60', 'Sample BSIT Block3.xlsx')); await until(() => pg.$('#pvadd'), 15000);
  await pg.$eval('#pvadd', e => e.click());
  ros = await until(async () => { const r = await col('roster'); return Object.keys(r).length >= 70 ? r : null; }, 30000);
  ok(ros && Object.keys(ros).length === 70 && Object.values(ros).filter(s => s.blk === 'BSIT Block 3').length === 40, 'a 40-student grade sheet is saved in one go: 70 students in the database');
  ok(new Set(Object.keys(ros || {})).size === Object.keys(ros || {}).length, 'no student number used twice');

  // 3 a roll call: P P L A P … for BSIT 1A
  await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(300); await pg.selectOption('#rcb', 'BSIT 1A').catch(() => {}); await pg.click('#rcgo'); await pg.waitForTimeout(300);
  const pat = []; for (let i = 0; i < 30; i++) { const k = ['p', 'p', 'l', 'a', 'p'][i % 5]; pat.push(k); await pg.click(`[data-rc="${k}"]`); await pg.waitForTimeout(40); }
  if (await pg.$('#rcend')) await pg.click('#rcend'); await pg.waitForTimeout(200); await pg.click('#rcsave'); 
  const att = await until(async () => { const a = await col('att2'); const d = a['bsit-1a'] && a['bsit-1a'].d; const day = d && Object.keys(d)[0]; return day && Object.keys(d[day]).length === 30 ? d[day] : null; }, 20000);
  const cnt = k => Object.values(att || {}).filter(v => v === k).length;
  ok(att && cnt('p') === 18 && cnt('l') === 6 && cnt('a') === 6, 'the roll call is saved as tapped: 18 present, 6 late, 6 absent (' + (att ? [cnt('p'), cnt('l'), cnt('a')].join('/') : 'nothing saved') + ')');

  // 4 a quiz with scores typed in the score sheet
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); await pg.selectOption('#gbb', 'BSIT 1A').catch(() => {});
  await pg.click('[data-gba="q"]'); await pg.fill('#gfn', 'Quiz 1'); await pg.fill('#gfm', '20'); await pg.click('#gfsave'); await pg.waitForTimeout(800);
  const gbi = await until(async () => { const g = await col('gbi'); return Object.values(g).find(x => x.n === 'Quiz 1') ? g : null; }, 15000);
  const qid = gbi && Object.keys(gbi).find(k => gbi[k].n === 'Quiz 1');
  if (qid && !(await pg.$('[data-gs]')) && await pg.$(`[data-gbo="${qid}"]`)) { await pg.click(`[data-gbo="${qid}"]`); await pg.waitForTimeout(500); }
  const inputs = await pg.$$('[data-gs]'); const want = {};
  for (let i = 0; i < Math.min(10, inputs.length); i++) { const sid = await inputs[i].getAttribute('data-gs'); const v = (i * 3) % 21; await inputs[i].fill(String(v)); await inputs[i].dispatchEvent('change'); want[sid] = v; await pg.waitForTimeout(60); }
  const gbs = await until(async () => { const g = await col('gbs'); const s = g[qid] && g[qid].s; return s && Object.keys(want).every(k => s[k] === want[k]) ? s : null; }, 20000);
  ok(!!qid && Object.keys(want).length === 10 && !!gbs, 'a quiz out of 20 and 10 typed scores are in the database exactly as typed');

  // 5 stamps
  await pg.click('.tabs [data-tab="award"]'); await pg.waitForTimeout(400);
  const aw = await pg.$$eval('[data-aw][data-v="3"]', e => e.slice(0, 5).map(x => x.getAttribute('data-aw')));
  for (const a of aw) { await pg.click(`[data-aw="${a}"][data-v="3"]`); await pg.waitForTimeout(250); }
  const awd = await until(async () => { const d = await col('awd'); let n = 0; Object.values(d).forEach(x => Object.values(x.e || {}).forEach(e => { if (e && e.pts === 3) n++; })); return n >= aw.length && aw.length ? n : null; }, 20000);
  ok(aw.length === 5 && awd === 5, 'five 3-point stamps are in the database (' + awd + ')');

  // 6 publish to students (the second project, its own sign-in)
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(400); await pg.click('#lkpub');
  const pub = await until(async () => { const d = await col('pub', PUB); return d.manifest ? d : null; }, 30000);
  ok(!!pub && Object.keys(pub).length >= 2, 'publishing writes the students\u2019 page data to the second project (' + (pub ? Object.keys(pub).length + ' records' : 'nothing') + '), allowed by its rules');
  ok(pub && Object.values(pub).every(d => !JSON.stringify(d).includes('Typed1, Student')), 'what is published is encrypted: no student name in it');

  // 7 a backup, a change, then restore the backup
  await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(400);
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 30000 }), pg.click('#bkdl')]); const bkf = path.join(W, 'e2e', 'backup-test.json'); await dl.saveAs(bkf);
  const firstSid = Object.keys(want)[0];
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); if (await pg.$(`[data-gbo="${qid}"]`)) await pg.click(`[data-gbo="${qid}"]`); await pg.waitForTimeout(400);
  await pg.fill(`#gs_${firstSid}`, '19'); await pg.dispatchEvent(`#gs_${firstSid}`, 'change');
  await until(async () => ((await col('gbs'))[qid].s || {})[firstSid] === 19, 15000);
  await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
  await pg.setInputFiles('#bkfile', bkf); await pg.waitForTimeout(800); await pg.click('#bkgo'); await pg.waitForTimeout(400); if (await pg.$('#bkgo')) await pg.click('#bkgo');
  const back = await until(async () => ((await col('gbs'))[qid].s || {})[firstSid] === want[firstSid], 40000);
  ok(!!back, 'restoring the backup puts the score back (' + want[firstSid] + ', it had been changed to 19)');
  ros = await col('roster'); ok(Object.keys(ros).length === 70, 'and the class list is whole after the restore (70)');

  // 8 two devices, one offline
  const B = await open(); const pb = B.pg; await until(() => pb.$('#gsi'), 20000); await pb.click('#gsi'); await until(() => pb.$('.tabs [data-tab="home"]'), 20000);
  const sids = Object.keys(want); const sx = sids[1], sy = sids[2];
  for (const p of [pg, pb]) { await p.click('.tabs [data-tab="scores"]'); await p.waitForTimeout(300); await p.selectOption('#gbb', 'BSIT 1A').catch(() => {}); if (await p.$(`[data-gbo="${qid}"]`)) await p.click(`[data-gbo="${qid}"]`); await p.waitForTimeout(500); }
  await B.ctx.setOffline(true);
  await pb.fill(`#gs_${sx}`, '7'); await pb.dispatchEvent(`#gs_${sx}`, 'change'); await pb.waitForTimeout(500);
  await pg.fill(`#gs_${sy}`, '8'); await pg.dispatchEvent(`#gs_${sy}`, 'change');
  await until(async () => ((await col('gbs'))[qid].s || {})[sy] === 8, 15000);
  await B.ctx.setOffline(false);
  const both = await until(async () => { const s = (await col('gbs'))[qid].s || {}; return s[sx] === 7 && s[sy] === 8; }, 40000);
  ok(!!both, 'two devices, one offline: the offline device\u2019s score arrives when it reconnects, and the other device\u2019s score is kept');
  const onA = await until(async () => (await pg.inputValue(`#gs_${sx}`).catch(() => '')) === '7', 20000);
  ok(!!onA, 'the first device shows the score saved on the other device');

  // 9 reload: everything comes back from the database
  await pg.reload(); await until(() => pg.$('.tabs [data-tab="home"]'), 30000);
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); await pg.selectOption('#gbb', 'BSIT 1A').catch(() => {}); if (await pg.$(`[data-gbo="${qid}"]`)) await pg.click(`[data-gbo="${qid}"]`); await pg.waitForTimeout(800);
  ok((await pg.inputValue(`#gs_${sy}`).catch(() => '')) === '8', 'after a reload the app shows what the database holds');

  // 10 a full-size class: 16 more grade sheets, 321 students, then publish again
  const people = []; let id = 600000; const BL = []; for (const y of [1, 2, 3, 4]) for (const s of 'ABCD') BL.push('BSCS ' + y + s);
  BL.forEach((bk, i) => { for (let j = 0; j < (i ? 20 : 21); j++) people.push({ sch: '99-' + (id++), last: word(people.length), first: 'Student', sex: j % 2 ? 'F' : 'M', blk: bk }); });
  const files = BL.map(bk => sheet(bk, people.filter(p => p.blk === bk)));
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]').catch(() => {}); await pg.waitForTimeout(300);
  await pg.setInputFiles('#rgf', files); await until(() => pg.$('#pvadd'), 30000); await pg.$eval('#pvadd', e => e.click());
  ros = await until(async () => { const r = await col('roster'); return Object.keys(r).length >= 391 ? r : null; }, 90000);
  ok(ros && Object.keys(ros).length === 391, '16 grade sheets at once: 321 more students saved (391 in all)');
  await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(400); const t0 = Date.now(); await pg.click('#lkpub');
  const pub2 = await until(async () => { const d = await col('pub', PUB); const m = d.manifest; return m && JSON.stringify(m) !== JSON.stringify(pub.manifest) ? d : null; }, 90000);
  ok(!!pub2, 'publishing 391 students works against the real database\u2019s size limits (' + Math.round((Date.now() - t0) / 1000) + ' s, ' + (pub2 ? Object.keys(pub2).length : 0) + ' records)');

  const tA = await toasts(pg), tB = await toasts(pb);
  ok(!bad(tA).length && !bad(tB).length, 'no "not saved", "failed" or permission message appeared' + (bad(tA.concat(tB)).length ? ': ' + bad(tA.concat(tB)).slice(0, 3).join(' | ') : ''));
  ok(!errs.filter(e => !/emulator|firebase|Failed to fetch|NetworkError|ERR_INTERNET/i.test(e)).length, 'no script errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); server.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
