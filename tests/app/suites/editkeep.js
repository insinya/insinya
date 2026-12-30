// editing a sheet keeps sit-in students and the class record mark
const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const info=await pg.evaluate(()=>{const T=window.__T,F=window.__FDB; const st=T.students(); const b=st.find(s=>s.blk==='BSIT 1B');
  F.raw.set('gbi','qx',{t:'p',c:'q',n:'Quiz X',mx:10,day:20261210,b:['BSIT 1A'],ts:9,xs:{[b.id]:1}}); F.raw.merge('gbs','qx',{s:{[b.id]:8}});
  F.raw.set('gbi','cx',{t:'p',c:'o',ci:'o',rp:1,n:'Class participation from class record',mx:9,day:0,b:['BSIT 1A'],ts:10}); return {b:b.id};});
await pg.waitForTimeout(300);
const g0=await pg.evaluate(()=>{const T=window.__T; return T.students().map(s=>T.gradeOf(s,'p').r).join(',');});
for(const id of ['qx','cx']){
  await pg.evaluate(id=>{const T=window.__T; T.gbEditForm?T.gbEditForm(id):null;},id);
}
// edit through the UI: open the sheet, Edit, rename, save
await pg.click('.tabs [data-tab="scores"]'); await pg.click('[data-gbt="p"]'); await pg.waitForTimeout(200);
if(await pg.$('#gbb'))await pg.selectOption('#gbb','BSIT 1A'); await pg.waitForTimeout(200);
for(const id of ['qx','cx']){
  await pg.click(`[data-gbo="${id}"]`); await pg.waitForTimeout(300);
  const eb=await pg.$('#gbedit, [data-gbedit]'); if(!eb){console.log('no edit button for',id); await pg.click('#gbback').catch(()=>{}); continue;}
  await eb.click(); await pg.waitForTimeout(200); await pg.fill('#gfn','Renamed '+id); await pg.click('#gfsave'); await pg.waitForTimeout(300);
  await pg.click('#gbback').catch(()=>{}); await pg.waitForTimeout(200);}
const d=await pg.evaluate(()=>({qx:window.__DATA.gbi.qx,cx:window.__DATA.gbi.cx}));
console.log(JSON.stringify(d));
ok(d.qx.n==='Renamed qx'&&d.qx.xs&&d.qx.xs[info.b]===1,'renamed quiz keeps its sit-in student');
ok(d.cx.n==='Renamed cx'&&d.cx.ci==='o'&&d.cx.rp===1,'renamed class record total keeps its mark (not counted twice)');
const g1=await pg.evaluate(()=>{const T=window.__T; return T.students().map(s=>T.gradeOf(s,'p').r).join(',');});
ok(g0===g1,'every grade the same after renaming');
console.log('errors',errs.join('\n')||'none'); console.log(fails?'FAILS '+fails:'ALL PASS'); await b.close();})();
