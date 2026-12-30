const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W;
const FCSS=fs.readFileSync(require('../lib').blankCss,'utf8');
let pass=0,fail=0; const ok=(c,m)=>{if(c){pass++;console.log('PASS',m);}else{fail++;console.log('FAIL',m);}};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:FCSS})); await pg.route(/gstatic|cdnjs/,r=>r.abort());
 await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1800);
 // settings
 await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="grading"]'); await pg.waitForTimeout(200);
 ok(await pg.isVisible('#strate'),'stamp value setting shown');
 await pg.fill('#strate','2'); await pg.dispatchEvent('#strate','change'); await pg.waitForTimeout(200);
 ok(await pg.evaluate(()=>window.__T.stRate())===2&&/stamp points = 1 score point/.test(await pg.textContent('#stval')),'value saved: 2 = 1');
 ok(!(await pg.$('#stcap')),'limit off by default');
 await pg.check('#stcapon'); await pg.waitForTimeout(200); ok(await pg.isVisible('#stcap'),'limit turned on shows the number');
 await pg.fill('#stcap','5'); await pg.press('#stcap','Tab'); await pg.waitForTimeout(400);
 await pg.screenshot({path:D+'sh/rz32_set.png',fullPage:false,clip:{x:0,y:300,width:390,height:544}});
 // Totals table: term columns
 await pg.click('.tabs [data-tab="@totalsg"]'); await pg.waitForTimeout(300); await pg.screenshot({path:D+'sh/rz32_dbg.png'}); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(200);
 await pg.click('[data-term="p"]'); await pg.waitForTimeout(250);
 const th=await pg.$$eval('table.tt th',e=>e.map(x=>x.textContent.trim()));
 ok(th.join('|').includes('Quizzes 15%')&&th.join('|').includes('Exam 40%')&&th.join('|').includes('Attend. 10%'),'term columns: '+th.join(' | '));
 await pg.click('[data-term=""]'); await pg.waitForTimeout(250);
 const th2=await pg.$$eval('table.tt th',e=>e.map(x=>x.textContent.trim()));
 ok(/Prelim.*Midterm.*Semi-final.*Final/.test(th2.join('|')),'semester columns: '+th2.join(' | '));
 // pick a student with a prelim exam score and a failing-ish grade
 const pick=await pg.evaluate(()=>{const T=window.__T; let best=null; T.students().filter(s=>!s.dr).forEach(s=>{const g=T.gradeOf(s,'p'); if(g.r!==null&&(!best||g.r>best.r))best={id:s.id,r:g.r,name:s.name};}); return best;});
 console.log('   student',JSON.stringify(pick));
 // give them stamp points
 await pg.evaluate(id=>{const F=window.__FDB; const ts=Date.now()-86400000; const d=window.__T.ymdToday(); const o={day:d,e:{}}; for(let i=0;i<6;i++)o.e['zz'+i]={sid:id,pts:5,ts:ts+i}; F.raw.merge('awd','zz_'+id,o);},pick.id);
 await pg.waitForTimeout(300);
 await pg.click('[data-term="p"]'); await pg.waitForTimeout(200);
 await pg.click(`tr[data-ex="${pick.id}"]`); await pg.waitForTimeout(300);
 await pg.click('details[data-rsec="rz"] summary'); await pg.waitForTimeout(200);
 const sid=pick.id;
 ok(await pg.isVisible(`#rztg_${sid}`),'Consideration opens in the record');
 const target=Math.max(1,Math.round((pick.r-0.4)*100)/100);
 await pg.fill(`#rztg_${sid}`,target.toFixed(2)); await pg.waitForTimeout(300);
 await pg.click(`[data-rzfill="${sid}"]`); await pg.waitForTimeout(400);
 let txt=await pg.textContent(`#rz_${sid}`); console.log('   ',txt.replace(/\s+/g,' ').slice(-330));
 ok(/needs [\d.]+%/.test(txt)&&/\+\d+ points? in all/.test(txt),'computation shown for target '+target);
 ok(await pg.$$eval(`#rz_${sid} table.rzt tr`,e=>e.length)>=8,'part-by-part table now/after');
 const chk=await pg.evaluate(([sid,tg])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const d=T.RZ[sid].d; const ids=Object.keys(d); const g=T.rzSimD(s,'p',d);
   let one=null; if(ids.length===1){const d2={}; d2[ids[0]]=d[ids[0]]-1; one=T.rzSimD(s,'p',d2).r;} return {ids:ids.length,r:g.r,one};},[sid,target]);
 console.log('   ',JSON.stringify(chk));
 ok(chk.r<=target+1e-9&&(chk.one===null||chk.one>target),'the points filled in are the fewest that reach the target');
 const before=await pg.evaluate(([sid])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const x=T.totals()[sid]; const d=T.RZ[sid].d; let add=0; Object.keys(d).forEach(id=>add+=d[id]-(T.gbScore(id,sid)||0)); return {d:JSON.parse(JSON.stringify(d)),avail:T.overall(s,x.sum,x.used),add};},[sid]);
 const ub=await pg.$(`[data-rzgo="${sid}|1"]`);
 ok(before.add<=5?!!ub:!ub&&/this needs/.test(txt),'stamp button only when the points and the term limit allow ('+before.add+' points)');
 if(ub){await ub.click(); await pg.waitForTimeout(600);
  const after=await pg.evaluate(([sid,d])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const x=T.totals()[sid]; const id=Object.keys(d)[0]; return {sc:T.gbScore(id,sid),avail:T.overall(s,x.sum,x.used),ax:T.gbAdd(id,sid)};},[sid,before.d]);
  ok(Math.abs((before.avail-after.avail)-before.add*2)<1e-9,'stamp points used = 2 x added ('+(before.avail-after.avail)+')');
  ok(after.ax&&after.ax.h[0].r===2,'value kept with the score');
  txt=await pg.textContent(`#rz_${sid}`); ok(/Given before in the/.test(txt),'record lists what was given');
  ok(/\+\d/.test(await pg.textContent(`tr[data-ex="${sid}"]`)),'Totals row marks the part given points');
  let n=0; while(n++<8){const u=await pg.$(`#rz_${sid} [data-rzundo]`); if(!u)break; await u.click(); await pg.waitForTimeout(100); const u2=await pg.$(`#rz_${sid} [data-rzundo]`); if(u2)await u2.click(); await pg.waitForTimeout(500);
    if(!(await pg.$(`#rz_${sid}`))){await pg.click(`tr[data-ex="${sid}"]`).catch(()=>{}); await pg.waitForTimeout(300); await pg.evaluate(()=>{const d=document.querySelector('details[data-rsec="rz"]'); if(d)d.open=true;});}}
  const und=await pg.evaluate(([sid])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const x=T.totals()[sid]; return {avail:T.overall(s,x.sum,x.used),g:T.gradeOf(s,'p').r};},[sid]);
  ok(und.avail===before.avail&&Math.abs(und.g-pick.r)<1e-9,'Undo restores the scores and stamp points');
  await pg.click(`[data-rzt="${sid}|p"]`).catch(()=>{}); await pg.waitForTimeout(200); await pg.click(`[data-rzfill="${sid}"]`); await pg.waitForTimeout(400);
 }
 const sb=await pg.$(`[data-rzgo="${sid}|0"]`); if(sb){await sb.click(); await pg.waitForTimeout(600);
  const r3=await pg.evaluate(([sid])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const x=T.totals()[sid]; return {avail:T.overall(s,x.sum,x.used),g:T.gradeOf(s,'p').r};},[sid]);
  ok(r3.avail===before.avail&&r3.g<=target+1e-9,'Apply without stamps reaches the target, points untouched (grade '+r3.g+')');}
 // stamps off: no use button
 await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{stOff:true})); await pg.waitForTimeout(300);
 await pg.click(`[data-rzfill="${sid}"]`).catch(()=>{}); await pg.waitForTimeout(300); ok(!(await pg.$(`[data-rzgo="${sid}|1"]`)),'stamps off: only Apply without stamps');
 ok(!errs.length,'no page errors '+errs.slice(0,2)); console.log('TOTAL pass',pass,'fail',fail); await b.close();})();
