// v87: a blank class record total counts as 0 (and is listed before downloading); a moved student's grade that the
// official file cannot work out is named with the grade to write by hand; Escape closes the scanner; "Camera off".
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
ok(/v(8[7-9]|9\d|\d{3})/.test(await T(()=>(document.body.innerHTML.match(/20\d\d-\d\d-\d\d v\d+/)||[''])[0])),'version v87 or later');
await T(()=>{const F=window.__FDB, R=window.__DATA.roster; Object.keys(R).forEach((id,i)=>{const r=Object.assign({},R[id]); r.sex=i%2?'F':'M'; r.cy='BSIT-1'; F.doc('roster/'+id).set(r);});});   // the class record needs male/female
// 1 a Midterm participation total from the class record; s02 left blank
const S=await T(()=>window.__T.students().filter(s=>s.blk==='BSIT 1A').map(s=>s.id));
await T(S=>{const F=window.__FDB, sc={}; S.forEach((id,i)=>{if(i!==1)sc[id]=15;}); F.raw.set('gbi','cio',{t:'m',c:'o',ci:'o',n:'Class participation (class record)',mx:20,day:0,b:[],ts:9,sj:'main'}); F.raw.set('gbs','cio',{s:sc});},S);
await pg.waitForTimeout(300);
const og=id=>T(id=>{const s=window.__T.students().find(x=>x.id===id), o=window.__T.gradeOf(s,'m').c.o; return {got:o.got,max:o.max,ci:o.ci};},id);
const a=await og(S[0]), z=await og(S[1]);
ok(a.ci&&a.ci.g===15&&a.ci.m===20,'a student with a total: 15 of 20 from the class record');
ok(z.ci&&z.ci.g===0&&z.ci.m===20&&z.ci.bl===1&&z.max===a.max,'a blank total counts as 0 of 20, like a blank quiz and the official file ('+JSON.stringify(z.ci)+')');
// a student who joined late, with "leave them out": a blank stays out; with "count them as missed": 0 of 20
await T(id=>window.__FDB.raw.merge('enrol','all',{s:{[id]:{'0':'','20261208':'BSIT 1A'}}}),S[1]); await T(()=>window.__FDB.raw.merge('config','f',{late:'s'})); await pg.waitForTimeout(300);
ok(!(await og(S[1])).ci,'joined late with "leave them out": the blank total stays out of the grade');
await T(()=>window.__FDB.raw.merge('config','f',{late:'z'})); await pg.waitForTimeout(300);
ok((await og(S[1])).ci.m===20,'joined late with "count them as missed": the blank counts as 0 of 20');
await T(()=>window.__FDB.raw.merge('config','f',{late:'s'})); await T(id=>window.__FDB.raw.merge('enrol','all',{s:{[id]:null}}),S[1]); await pg.waitForTimeout(300);
// a total only 2 of the block have (from another block's file): a blank there is "not in that file", not 0
await T(S=>{const F=window.__FDB; F.raw.set('gbi','cif',{t:'s',c:'o',ci:'at',n:'Attendance (class record)',mx:12,day:0,b:[],ts:9,sj:'main'}); F.raw.set('gbs','cif',{s:{[S[4]]:10,[S[5]]:11}});},S);
await pg.waitForTimeout(300);
const at=id=>T(id=>{const s=window.__T.students().find(x=>x.id===id); return window.__T.gradeOf(s,'s').c.at.ci;},id);
const a4=await at(S[4]), a6=await at(S[6]);
ok(a4&&a4.g===10&&a4.m===12,'a total held by only 2 students still counts for them (10 of 12)');
ok(!a6,'and for the rest of the block a blank there means "not in that file": left out, not 0');
await T(()=>window.__FDB.doc('gbi/cif').delete()); await pg.waitForTimeout(200);
// 2 listed before downloading, in Totals > Records
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="recs"]'); await pg.waitForTimeout(300);
const nm1=await T(id=>window.__DATA.roster[id].name,S[1]);
const bl=await pg.textContent('#recblank').catch(()=>'');
ok(/counted as 0/.test(bl)&&bl.includes(nm1+' (Midterm participation)'),'Records lists the blank total before downloading: "'+bl.replace(/\s+/g,' ').slice(0,120)+'"');
// a student who moved from BSIT 1B on 11 Dec; a Midterm project only BSIT 1B had
const mv=S[2];
await T(([id])=>{const F=window.__FDB; F.raw.merge('enrol','all',{s:{[id]:{'0':'BSIT 1B','20261211':'BSIT 1A'}}});
  F.raw.set('gbi','pj1b',{t:'m',c:'j',n:'Project B',mx:50,day:20261207,b:['BSIT 1B'],ts:20261207,sj:'main'}); F.raw.set('gbs','pj1b',{s:{[id]:40}});},[mv]);
await pg.waitForTimeout(400);
const fc=await T(id=>{const T=window.__T, s=T.students().find(x=>x.id===id), app=T.gsRow(s,'main'), sh=['p','m','s','f'].map(t=>T.recSheetTerm(s,t,'BSIT 1A','main')); return {app:app.t,sh};},mv);
console.log('   moved student: Insinya',JSON.stringify(fc.app),'file',JSON.stringify(fc.sh));
await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="recs"]'); await pg.waitForTimeout(300);
const df=(await pg.textContent('#recdiff').catch(()=>''))||'', nmm=await T(id=>window.__DATA.roster[id].name,mv);
const differs=fc.app.some((x,i)=>(x===null)!==(fc.sh[i]===null)||(x!==null&&Math.abs(x-fc.sh[i])>1e-9));
ok(differs,'the moved student\'s grade differs between Insinya and the file (the case being tested)');
ok(df.includes(nmm)&&/Correct these by hand/.test(df)&&/(Prelim|Midterm): write [0-9.]+, the file gives/.test(df),'Records names the moved student, the term and the grade to write by hand: "'+df.replace(/\s+/g,' ').slice(0,200)+'"');
const others=await T(()=>{const T=window.__T; return T.recNotes(T.recClasses()).diff.map(d=>d.n);});
ok(others.length===1,'nobody else is listed ('+others.join('; ')+')');
// 3 scanner: camera off, Escape
await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#stopen'); 
await pg.waitForFunction(()=>/Camera blocked/.test((document.getElementById('scres')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});
ok((await pg.textContent('#scst'))==='Camera off','"Camera off" in place of "Starting camera\u2026" when the camera is blocked');
await T(id=>window.__T.scHandle('TMC card #'+id),S[3]); await pg.waitForTimeout(100);
await T(id=>window.__T.scHandle('TMC card #'+id+' '),S[3]); await pg.waitForTimeout(6200);
await T(id=>window.__T.scHandle('TMC card #'+id+'  '),S[3]); await pg.waitForTimeout(200);
const asking=/Give another/.test(await pg.textContent('#scres'));
await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
ok(asking&&await pg.isVisible('#scx'),'while it asks "Give another?", Escape means No and the scanner stays open');
await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
ok(!(await pg.isVisible('#scx')),'Escape closes the scanner');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
