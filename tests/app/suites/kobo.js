// Kobo import: a KoboToolbox export with stamps, class participation and points used; an unknown card is listed;
// the import can be cleared and undone; a single Kobo entry can be removed and restored.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); r.abort();});
await pg.goto('file://'+D+'preview.html?terms&gb&fresh'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const tot=id=>T(id=>{const s=window.__T.students().find(x=>x.id===id), x=window.__T.totalsX()[id]||{}; return {n:x.n||0,sum:x.sum||0,used:x.used||0,o:window.__T.overall(s,x.sum||0,x.used||0)};},id);
const part=(id,d)=>T(([id,d])=>window.__T.partOf(window.__T.students().find(x=>x.id===id)).includes(d),[id,d]);
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]'); await pg.waitForTimeout(300);
const s1=await tot('s01'), s2=await tot('s02');
await pg.setInputFiles('#impf',D+'t60/kobo_export.xlsx'); await pg.waitForTimeout(2500);
console.log('   imports: '+JSON.stringify(await T(()=>window.__DATA.imports)).slice(0,600));
const a1=await tot('s01'), a2=await tot('s02');
ok(a1.n===s1.n+2&&a1.sum===s1.sum+5,'s01: 2 stamps, 5 points from Kobo ('+JSON.stringify(a1)+')');
ok(a2.sum===s2.sum+5&&a2.used===s2.used+2&&a2.o===s2.o+3,'s02: +5 earned, 2 used, overall +3');
ok(await part('s03',20261201)&&await part('s03',20261203)&&await part('s04',20261203)&&!(await part('s04',20261201)),'participation days from Kobo, on the right dates');
ok(/UNKNOWN CARD 99/.test(await pg.textContent('#app')),'an unknown card is listed so it can be checked');
// remove one Kobo stamp from a student's record, then restore it
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(250);
await pg.click('tr.clk[data-ex="s01"]'); await pg.waitForTimeout(300);
await pg.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true)); await pg.waitForTimeout(150);
const hb=await pg.$('[data-hide^="s|s01|"]')||await pg.$('[data-hide*="|s01|"]'); ok(!!hb,'a Kobo stamp in the record can be removed');
if(hb){const k=await hb.getAttribute('data-hide'); await hb.click(); await pg.waitForTimeout(150); await pg.click(`[data-hide="${k}"]`); await pg.waitForTimeout(500);
  const after=await tot('s01'); ok(after.n===a1.n-1,'removed: one stamp fewer ('+a1.n+' \u2192 '+after.n+')');
  await pg.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
  const rb=await pg.$('[data-hide$="|0"]'); if(rb){await rb.click(); await pg.waitForTimeout(500);} ok((await tot('s01')).n===a1.n,'Restore brings it back');}
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]'); await pg.waitForTimeout(300);
// clear the import, then undo
const clr=await pg.$('#impclr'); if(clr){await clr.click(); await pg.waitForTimeout(150); await pg.click('#impclr'); await pg.waitForTimeout(800);
  ok((await tot('s01')).sum===s1.sum&&!(await part('s03',20261201)),'Clear removes what the import brought in');
  await pg.waitForTimeout(1500); await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]'); await pg.waitForTimeout(400);
  const und=await pg.$('#undoimp'); if(und){await und.click(); await pg.waitForTimeout(150); await pg.click('#undoimp'); await pg.waitForTimeout(1500); ok((await tot('s01')).sum===a1.sum&&await part('s03',20261201),'Undo brings the import back');}
  else ok(false,'Undo offered after Clear ('+JSON.stringify(await T(()=>Object.keys(window.__DATA.importprev||{})))+')');}
else ok(false,'Clear import offered');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
