const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); await pg.addInitScript(()=>{window.__awDelay=2000000000;});   // the stamp-record move never starts by itself here (t66/awmid.js tests it during use)
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
// a failing student in some term
const rs=await pg.evaluate(()=>{const T=window.__T; for(const t of ['p','m','s','f'])for(const s of T.students()){if(s.dr)continue; const g=T.gradeOf(s,t); if(g.r!==null&&g.r>3&&g.full)return {id:s.id,name:s.name,t,r:g.r,pct:g.pct};} return null;});
console.log('student',JSON.stringify(rs));
// fill modes reach 3.00 and never touch attendance
for(const m of ['e','v','l']){const r=await pg.evaluate(([sid,t,m])=>{const T=window.__T, s=T.students().find(x=>x.id===sid); const d=T.rzFill(s,t,3,m); const g=T.rzSimD(s,t,d); const now=T.gradeOf(s,t);
  const by={}; Object.keys(d).forEach(id=>{const it=T.gbList().find(x=>x.id===id); by[it.c]=(by[it.c]||0)+d[id]-(T.gbScore(id,sid)||0);}); return {r:g.r,by,at:[now.c.at.got,g.c.at.got]};},[rs.id,rs.t,m]);
  console.log(m,JSON.stringify(r)); ok(r.r!==null&&r.r<=3&&r.at[0]===r.at[1],'"'+({e:'Exam first',v:'Evenly',l:'Lowest part first'})[m]+'" reaches 3.00, attendance unchanged');
  if(m==='e')ok(Object.keys(r.by)[0]==='e'||r.by.e>0,'exam first: the exam gets points');
  if(m==='v')ok(Object.keys(r.by).length>=2,'evenly: several parts get points');}
// the UI
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.waitForTimeout(200); await pg.click('[data-tab="totals"]').catch(()=>{}); await pg.waitForTimeout(200);
const tb=await pg.$$(`[data-tt="${rs.t}"], [data-ttt="${rs.t}"]`); 
await pg.click(`tr[data-ex="${rs.id}"]`); await pg.waitForTimeout(300);
await pg.evaluate(()=>{const d=document.querySelector('details[data-rsec="rz"]'); if(d)d.open=true;}); await pg.waitForTimeout(100);
const title=await pg.evaluate(()=>{const d=document.querySelector('details[data-rsec="rz"] summary'); return d?d.innerText:'';}); ok(/Consideration/.test(title),'called Consideration ('+title.replace(/\s+/g,' ')+')');
await pg.click(`[data-rzt="${rs.id}|${rs.t}"]`); await pg.waitForTimeout(200);
const math=await pg.textContent('.rzmath'); console.log('math:',math); ok(/3\.00 needs 75%/.test(math)&&/One point adds/.test(math),'math line shows what 3.00 needs and what one point adds');
ok((await pg.$$('.rzlock')).length>=1,'attendance locked');
await pg.click(`[data-rzfill="${rs.id}"]`); await pg.waitForTimeout(400);
let txt=await pg.evaluate(id=>document.getElementById('rz_'+id).innerText.replace(/\s+/g,' '),rs.id); console.log('after fill:',txt.slice(txt.indexOf('Grade so far')>0?txt.indexOf('Grade'):0).slice(0,300));
ok((await pg.$$('.rzdet')).length>=1,'After shows which scores change');
// + on quizzes, - on quizzes
const qp=await pg.$(`[data-rzpm="${rs.id}|q|1"]`); const before=await pg.evaluate(id=>JSON.stringify(window.__T.RZ[id].d),rs.id);
if(qp&&!(await qp.isDisabled())){await qp.click(); await pg.waitForTimeout(250); const a1=await pg.evaluate(id=>JSON.stringify(window.__T.RZ[id].d),rs.id); ok(a1!==before,'+ on Quizzes adds a point');
  await pg.click(`[data-rzpm="${rs.id}|q|-1"]`); await pg.waitForTimeout(250); const a2=await pg.evaluate(id=>JSON.stringify(window.__T.RZ[id].d),rs.id); ok(a2===before,'\u2212 takes it back');}
// apply without stamps
const goBtn=await pg.$(`[data-rzgo="${rs.id}|0"]`); await goBtn.click(); await pg.waitForTimeout(700);
const g2=await pg.evaluate(([sid,t])=>{const T=window.__T, s=T.students().find(x=>x.id===sid); return T.gradeOf(s,t).r;},[rs.id,rs.t]); ok(g2<=3,'Apply saves: grade now '+g2);
txt=await pg.evaluate(id=>document.getElementById('rz_'+id)?document.getElementById('rz_'+id).innerText:'',rs.id);
ok(/Given before in the/.test(txt),'listed under "Given before" with Undo');
// undo every one
let n=0; while(n++<10){const u=await pg.$(`#rz_${rs.id} [data-rzundo]`); if(!u)break; await u.click(); await pg.waitForTimeout(100); const u2=await pg.$(`#rz_${rs.id} [data-rzundo]`); if(u2)await u2.click(); await pg.waitForTimeout(500);
  if(!(await pg.$(`#rz_${rs.id}`))){await pg.click(`tr[data-ex="${rs.id}"]`).catch(()=>{}); await pg.waitForTimeout(300); await pg.evaluate(()=>{const d=document.querySelector('details[data-rsec="rz"]'); if(d)d.open=true;});}}
const g3=await pg.evaluate(([sid,t])=>{const T=window.__T, s=T.students().find(x=>x.id===sid); return T.gradeOf(s,t).r;},[rs.id,rs.t]); ok(Math.abs(g3-rs.r)<1e-9,'Undo puts the grade back to '+g3);
console.log('errors',errs.join('\n')||'none'); console.log(fails?'FAILS '+fails:'ALL PASS'); await b.close();})();
