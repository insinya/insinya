// Stamps never count as class participation: a stamp scanned today adds points, not a participation day.
const {chromium}=require('playwright'); let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+require('../lib').W+'preview.html?terms&gb'); await pg.waitForTimeout(1300);
await pg.click('.tabs [data-tab="scan"]'); await pg.click('#stopen'); await pg.waitForTimeout(400);
const today=await pg.evaluate(()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();});
const sid=await pg.evaluate(()=>window.__T.students()[9].id);
const before=await pg.evaluate(([t,id])=>({p:window.__T.partOf(window.__T.students().find(s=>s.id===id)).includes(t),aw:Object.keys(window.__DATA.awd||{}).length+Object.keys(window.__DATA.awards||{}).length}),[today,sid]);
await pg.click('[data-stp="4"]'); await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id),sid); await pg.waitForTimeout(400);
const after=await pg.evaluate(([t,id])=>{const s=window.__T.students().find(s=>s.id===id); const awd=window.__DATA.awd||{}; let pts=0; Object.values(awd).forEach(d=>Object.values(d.e||{}).forEach(e=>{if(e.sid===id&&e.ts>Date.now()-60000)pts+=e.pts;})); Object.values(window.__DATA.awards||{}).forEach(e=>{if(e.sid===id&&e.ts>Date.now()-60000)pts+=e.pts;}); return {p:window.__T.partOf(s).includes(t),pts};},[today,sid]);
ok(after.pts===4,'stamp of 4 points saved ('+after.pts+')');
ok(after.p===before.p,'participation today unchanged by the stamp ('+before.p+' \u2192 '+after.p+')');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
