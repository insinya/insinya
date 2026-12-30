// Tools > Fix: find a student, add and remove one participation day; Kobo > skip a class day for a block and
// restore it; Scan tab: delete today's scans and bring them back from "Recently deleted".
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const S=await T(()=>window.__T.students().map(s=>({id:s.id,name:s.name,blk:s.blk})));
const st=S[1];   // Balili, BSIT 1A
const part=(sid,d)=>T(([sid,d])=>window.__T.partOf(window.__T.students().find(x=>x.id===sid)).includes(d),[sid,d]);
const cls=sid=>T(sid=>window.__T.clsDays(window.__T.students().find(x=>x.id===sid)),sid);
// ---- 1 Fix: search, open, add a day, remove it
await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="fix"]'); await pg.waitForTimeout(250);
await pg.fill('#attq','bali'); await pg.dispatchEvent('#attq','input'); await pg.waitForTimeout(200);
ok(await pg.$(`[data-att="${st.id}"]`)!==null,'searching "bali" finds Balili');
await pg.fill('#attq','25-010241'); await pg.dispatchEvent('#attq','input'); await pg.waitForTimeout(200);
ok(await pg.$(`[data-att="${st.id}"]`)!==null,'searching the school ID finds Balili');
await pg.click(`[data-att="${st.id}"]`); await pg.waitForTimeout(250);
const before=await T(sid=>window.__T.partOf(window.__T.students().find(x=>x.id===sid)).length,st.id);
// a class day of the block on which this student was not active
const inactive=await T(sid=>{const s=window.__T.students().find(x=>x.id===sid); const p=window.__T.partOf(s); return (window.__T.blockDays()[s.blk]||[]).find(d=>!p.includes(d))||0;},st.id);
if(inactive){const ap=await pg.$(`[data-ap="${inactive}"]`)||await pg.$(`[data-ap$="${inactive}"]`);
  const attr=ap?await ap.getAttribute('data-ap'):null; if(ap){await ap.click(); await pg.waitForTimeout(400);}
  ok(await part(st.id,inactive),'Add on an inactive class day makes it active (data-ap='+attr+')');
  const ap2=await pg.$(`[data-ap="${attr}"]`); await ap2.click(); await pg.waitForTimeout(150);
  ok(await part(st.id,inactive),'Remove asks first');
  await (await pg.$(`[data-ap="${attr}"]`)).click(); await pg.waitForTimeout(400);
  ok(!(await part(st.id,inactive)),'second tap removes it again');}
else ok(false,'found an inactive class day to test with');
await pg.fill('#attd','2026-12-02'); await pg.click('#attadd'); await pg.waitForTimeout(400);
ok(await part(st.id,20261202),'"Add this day" with a date adds that day');
// ---- 2 skip a class day for one block, then restore it
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]').catch(()=>{}); await pg.waitForTimeout(250);
const day=await T(()=>{const bd=window.__T.blockDays(); return (bd['BSIT 1A']||[])[0];});
const c0=await cls(st.id), b0=await cls(S.find(x=>x.blk==='BSIT 1B').id);
if(await pg.$('#skd')){await pg.selectOption('#skd',String(day)); await pg.selectOption('#skb','BSIT 1A').catch(()=>{}); await pg.click('#skgo'); await pg.waitForTimeout(400);
  ok((await cls(st.id))===c0-1&&!(await part(st.id,day)),'skipping a day for BSIT 1A takes it out of their class days ('+c0+' \u2192 '+(await cls(st.id))+')');
  ok((await cls(S.find(x=>x.blk==='BSIT 1B').id))===b0,'BSIT 1B is not affected');
  const r=await pg.$(`[data-sk="BSIT 1A|${day}"]`); if(r){await r.click(); await pg.waitForTimeout(400);}
  ok((await cls(st.id))===c0,'Restore brings it back');}
else ok(false,'the skip card is on the Kobo page');
// ---- 3 delete today's scans, then restore them from Recently deleted
const today=await T(()=>window.__T.ymdToday());
await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen'); await pg.waitForTimeout(300);
for(const x of S.slice(10,13))await T(t=>window.__T.scHandle(t),'TMC card #'+x.id);
await pg.waitForTimeout(300); await pg.click('#scx').catch(()=>{}); await pg.waitForTimeout(200); await pg.click('#scmiss button.pri').catch(()=>{}); await pg.waitForTimeout(300);
ok(await part(S[10].id,today)&&await part(S[12].id,today),'three scans today');
await pg.click('#scclt'); await pg.waitForTimeout(150); await pg.click('#scyes'); await pg.waitForTimeout(600);
ok(!(await part(S[10].id,today))&&!(await part(S[12].id,today)),'deleted');
await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(400);
const tr=await pg.$('[data-tr]'); ok(!!tr,'"Recently deleted" offers Restore');
if(tr){await tr.click(); await pg.waitForTimeout(800); ok(await part(S[10].id,today)&&await part(S[12].id,today),'Restore brings the three scans back');}
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
