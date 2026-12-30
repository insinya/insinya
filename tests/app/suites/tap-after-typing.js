// A tap right after typing is never lost (fixed in v94). Before, typing a score without Enter and then tapping another
// tab, or typing a number in "Give this score" and tapping the button, redrew the screen in the middle of the tap and the
// browser dropped it. Checked twice: as Chrome behaves, and as Safari and iPhones behave (a tapped button does not take
// the focus away from the box being typed in).
const { chromium } = require('playwright'); const W = require('../lib').W;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
process.on('unhandledRejection', e => { console.log('FAIL stopped: ' + String(e && e.message || e).split('\n')[0].slice(0, 300)); process.exit(1); });
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const mode of ['Chrome', 'Safari']) {
    const pg = await b.newPage({ viewport: { width: 430, height: 900 } }); pg.on('pageerror', e => errs.push(e.message.slice(0, 200)));
    await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/, r => r.abort());
    await pg.goto('file://' + (process.env.PREVIEW || W + 'preview.html') + '?terms&gb'); await pg.waitForTimeout(1500);
    if (mode === 'Safari') await pg.evaluate(() => document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('button')) e.preventDefault(); }, true));
    const on = () => pg.evaluate(() => { const t = document.querySelector('.tabs .tab.on'); return t ? t.getAttribute('data-tab') : ''; });
    // 1 a score typed without Enter, then a tap on Roll call
    await pg.click('.tabs [data-tab="scores"]'); await pg.click('[data-gbt="p"]'); await pg.click('[data-gbo="q1"]'); await pg.waitForTimeout(200);
    const sid = await pg.getAttribute('[data-gi="0"]', 'data-gs');
    await pg.focus('[data-gi="0"]'); await pg.keyboard.press('Control+A'); await pg.keyboard.type('13');
    await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(400);
    ok(await on() === 'roll' && !!(await pg.$('#rcd, #rcgo, [data-rc]')), mode + ': one tap on Roll call opens it right after typing a score');
    ok(await pg.evaluate(s => window.__DATA.gbs.q1.s[s], sid) === 13, mode + ': and the typed score (13) is saved');
    // 2 "Give this score" to the still blank, typed and tapped at once
    await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200); if (await pg.$('[data-gbo="q1"]')) await pg.click('[data-gbo="q1"]'); await pg.waitForTimeout(200);
    await pg.evaluate(() => window.__FDB.raw.merge('gbs', 'q1', { s: { s01: window.__FDB.del(), s02: window.__FDB.del() } })); await pg.waitForTimeout(200);
    await pg.fill('#gbsv', '7'); await pg.click('#gbsgo'); await pg.waitForTimeout(400);
    const s = await pg.evaluate(() => window.__DATA.gbs.q1.s);
    ok(s.s01 === 7 && s.s02 === 7 && !!(await pg.$('#gbsun')), mode + ': one tap on "Give this score" gives it, and Undo shows');
    // 3 a number typed in the bonus box of the Award list, then a tap on Totals
    if (await pg.$('.tabs [data-tab="award"]')) { await pg.click('.tabs [data-tab="award"]'); await pg.waitForTimeout(300);
      const bx = await pg.$('input[type="number"]');
      if (bx) { await bx.focus(); await pg.keyboard.type('2'); await pg.click('.tabs [data-tab="@totalsg"]'); await pg.waitForTimeout(400);
        ok(await on() === '@totalsg' || /total/i.test(await on()), mode + ': one tap on Totals opens it right after typing in the Award list'); }
      else ok(true, mode + ': (no number box on the Award list)'); }
    await pg.close();
  }
  ok(!errs.length, 'no script errors ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
