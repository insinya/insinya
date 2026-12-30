// A semester, step by step, on one test copy. After every step: the full integrity audit (t64/audit.js), and only the
// students a step should touch may change. Screens are swept for NaN/undefined at the start, the middle and the end.
const {chromium}=require('playwright'); const A=require('./audit.js'); const D=require('../lib').W;
let fails=0, warns=[]; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-17T09:00:00')});
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); r.abort();});
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
const T=(f,a)=>pg.evaluate(f,a), tick=ms=>pg.clock.runFor(ms);
const go=async(g,sub)=>{await pg.click('.tabs [data-tab="'+g+'"]'); if(sub)await pg.click('.subtabs [data-tab="'+sub+'"]'); await tick(200);};
await T(()=>window.__FDB.raw.merge('config','f',{stRate:1,stAuto:true,gpu:'d',stCapOn:false})); await tick(6000);
const S=await T(()=>{const T=window.__T, st=T.students().filter(s=>!s.dr), A=st.filter(s=>s.blk==='BSIT 1A'), B=st.filter(s=>s.blk==='BSIT 1B');
  const td=T.ymdToday(), fresh=l=>l.filter(s=>T.partOf(s).indexOf(td)<0).map(s=>s.id);
  return {today:T.ymdToday(),tt:T.termOf(T.ymdToday()),A:A.map(s=>s.id),B:B.map(s=>s.id),nA:fresh(A),nB:fresh(B),all:T.students().map(s=>s.id),name:Object.fromEntries(T.students().map(s=>[s.id,s.name]))};});
console.log('   not scanned today: BSIT 1A '+S.nA.length+', BSIT 1B '+S.nB.length);
let prev=null, n=0;
async function step(title,act,expect){
  n++; let r=null, err=null;
  if(act){try{r=await act();}catch(e){err=e.message.split('\n')[0];}}
  await tick(600);
  const a=await A.audit(pg), ch=prev?A.diff(prev,a.snap):[];
  const allow=expect==='all'?null:new Set([].concat(expect||[]));
  const extra=allow?ch.filter(id=>!allow.has(id)):[];
  const label=`step ${String(n).padStart(2)}: ${title}`;
  ok(!err,label+(err?' — the step itself failed: '+err:''));
  ok(!a.V.length,'   audit: '+(a.V.length?a.V.length+' broken rules: '+a.V.slice(0,4).join(' | '):'all rules hold for '+a.n+' students')+(ch.length?' · '+ch.length+' changed':''));
  if(allow)ok(!extra.length,'   only the expected students changed'+(extra.length?' — also: '+extra.slice(0,5).map(id=>S.name[id]).join(', '):''));
  a.W.forEach(w=>{if(warns.indexOf(w)<0){warns.push(w); console.log('   NOTE '+w);}});
  prev=a.snap; return {r,a,ch};
}
const sweep=async where=>{const bad=await A.sweep(pg,true); ok(!bad.length,'   screens ('+where+'): no NaN / undefined / [object anywhere'+(bad.length?' — '+bad.slice(0,4).join(' | '):''));};

// ---------------------------------------------------------------- the semester
await step('start: sample class, 2 blocks, scores, roll calls, stamps',null,null); await sweep('start');
await step('roll call for BSIT 1A today: everyone, one late, one absent',async()=>{
  await go('roll'); await pg.selectOption('#rcb','BSIT 1A'); await tick(150); await pg.click('#rcallgo'); await tick(200);
  await pg.click(`[data-rcs="${S.A[1]}|l"]`); await pg.click(`[data-rcs="${S.A[2]}|a"]`); await pg.click('#rcreview'); await tick(100); await pg.click('#rcsave'); await tick(300);},S.A);
await step('the same roll call opened again and one mark changed',async()=>{
  await pg.click(`[data-rce="BSIT 1A|${S.today}"]`); await tick(200); await pg.click(`[data-rcs="${S.A[2]}|p"]`); await pg.click('#rcreview'); await tick(100); await pg.click('#rcsave'); await tick(300);},[S.A[2]]);
const scanned=S.nB.slice(0,3);
const sc=await step('card scans for class participation: three BSIT 1B students not yet scanned today',async()=>{
  await T(ids=>window.__FDB.dayScans.markMany(ids.map(sid=>({day:window.__T.ymdToday(),sid,ts:Date.now()}))),scanned);},scanned);
ok(sc.ch.length===scanned.length,'   each of the three gained a participation day ('+sc.ch.length+' changed)');
const sitter=S.nA[0];
const si=await step('a sit-in scan: a BSIT 1A student (not scanned today) in a BSIT 1B class',async()=>{
  await T(sid=>window.__FDB.dayScans.markMany([{day:window.__T.ymdToday(),sid,ts:-Date.now()}]),sitter);},[sitter]);
ok(si.ch.length===1,'   the sit-in counts for that student only');
await step('a new quiz for BSIT 1A, three scores typed, one typed as 99 of 20',async()=>{
  await T(()=>{const T=window.__T; window.__FDB.raw.set('gbi','jq1',{t:T.termOf(T.ymdToday()),c:'q',n:'Journey quiz',mx:20,day:T.ymdToday(),b:['BSIT 1A'],ts:Date.now()});});
  await tick(300); await T(ids=>window.__FDB.raw.merge('gbs','jq1',{s:{[ids[0]]:18,[ids[1]]:12,[ids[2]]:99}}),S.A);},S.A);
await step('stamps given with the stamp scanner to two students, one taken back',async()=>{
  await go('scan'); await pg.click('#stopen'); await tick(300);
  await T(sid=>window.__T.scHandle('TMC card #'+sid),S.A[0]); await tick(300); await tick(7000);
  await T(sid=>window.__T.scHandle('TMC card #'+sid),S.B[0]); await tick(300);
  await (await pg.$('#sclst button')).click(); await tick(300); await pg.click('#scx'); await tick(200);},[S.A[0],S.B[0]]);
const give=async(sid,p)=>T(([sid,p])=>{const o={day:window.__T.ymdToday(),e:{}}; o.e['j'+Date.now()]={sid,pts:p,ts:Date.now()-60000}; window.__FDB.raw.merge('awd','j_'+sid,o);},[sid,p]);
await step('more stamps: 30 points to two students',async()=>{await give(S.A[3],30); await give(S.B[1],30);},[S.A[3],S.B[1]]);
await step('points used before the exam exists: 20 for the exam, and 5 redeemed',async()=>{
  const r1=await T(sid=>window.__T.suUse(sid,20,false),S.A[3]); const r2=await T(sid=>window.__T.suUse(sid,5,true),S.B[1]); if(!r1.ok||!r2.ok)throw new Error(r1.msg||r2.msg);},[S.A[3],S.B[1]]);
await step('the major exam is added and scored for everyone',async()=>{
  await T(()=>{const T=window.__T, sc={}; T.students().forEach((s,i)=>sc[s.id]=25+(i*7)%26); window.__FDB.raw.set('gbi','jex',{t:T.termOf(T.ymdToday()),c:'e',n:'Journey exam',mx:50,day:T.ymdToday(),b:[],ts:Date.now()}); window.__FDB.raw.merge('gbs','jex',{s:sc});});},'all');
const lost=await T(sid=>{const T=window.__T, s=T.students().find(x=>x.id===sid); const L=T.stLost(s,T.termOf(T.ymdToday())); return L&&L.pts;},S.A[3]);
console.log('   '+S.name[S.A[3]]+': points that no longer fit: '+(lost||0));
if(lost)await step('Give them back for the points that do not fit',async()=>{await T(sid=>{window.__T.render();},S.A[3]);
  await go('@totalsg','totals'); await pg.click(`tr[data-ex="${S.A[3]}"]`); await tick(250); await pg.evaluate(()=>document.querySelectorAll('tr.ttopen + tr details').forEach(d=>d.open=true)); await tick(100);
  await pg.click('[data-sgb]'); await tick(400);},[S.A[3]]);
await step('a stamp is removed AFTER the student redeemed points (could go below zero)',async()=>{
  await T(sid=>{const D=window.__DATA, F=window.__FDB; for(const k of Object.keys(D.awd)){const e=D.awd[k].e||{}; for(const x of Object.keys(e)){if(e[x].sid===sid&&!e[x].adj&&e[x].pts===30){const o={e:{}}; o.e[x]=F.del(); F.raw.merge('awd',k,o); return;}}}},S.B[1]);},[S.B[1]]);
await sweep('middle');
const im=await step('the class record workbook is brought in (totals used in place)',async()=>{
  await go('scores'); if(await pg.$('#gbback')){await pg.click('#gbback'); await tick(200);}
  await pg.setInputFiles('#scf',D+'t56/full_saved.xlsx');
  for(let i=0;i<80;i++){await pg.waitForTimeout(250); await tick(200); if(/All \d+ term grades match the workbook|did not match/.test(await pg.textContent('#app')))break;}
  const m=(await pg.textContent('#app')).match(/Copied[^.]*\.[^.]*\.[^.]*\./); console.log('   '+(m?m[0].replace(/\s+/g,' '):'no import message'));},'all');
ok(im.ch.length>=13,'   the workbook\'s students changed ('+im.ch.length+')');
await step('the Prelim switched to add the app\'s own days',async()=>{
  await go('scores'); await pg.click('[data-citerm="p"] [data-cirp="p|0"]'); await tick(400);},'all');
const mover=S.A[5], fixer=S.A[6], drop=S.B[2];
await step('a student changes block from 10 Dec (BSIT 1A → 1B)',async()=>{
  await go('@setup','roster'); await pg.click(`[data-rman="${mover}"]`); await pg.selectOption('#ra','move'); await pg.fill('#rd','2026-12-10'); await pg.dispatchEvent('#rd','change'); await pg.fill('#rbk','BSIT 1B'); await pg.click('#rapply'); await tick(1500);},[mover]);
await step('another was in the wrong block from the start (BSIT 1A → 1B)',async()=>{
  await go('@setup','roster'); await pg.click(`[data-rman="${fixer}"]`); await pg.selectOption('#ra','fix'); await pg.fill('#rbk','BSIT 1B'); await pg.click('#rapply'); await tick(1500);},[fixer]);
await step('a student is dropped from 12 Dec',async()=>{
  await go('@setup','roster'); await pg.click(`[data-rman="${drop}"]`); await pg.selectOption('#ra','drop'); await pg.fill('#rd','2026-12-12'); await pg.dispatchEvent('#rd','change'); await pg.click('#rapply'); await tick(1500);},[drop]);
await step('a roll call for BSIT 1B today (the moved students are on it)',async()=>{
  await go('roll'); await pg.selectOption('#rcb','BSIT 1B'); await tick(150); await pg.click('#rcallgo'); await tick(200);
  const on=await pg.$$eval('[data-rcs$="|p"]',e=>e.map(x=>x.getAttribute('data-rcs').split('|')[0]));
  if(on.indexOf(mover)<0||on.indexOf(fixer)<0)throw new Error('the moved students are not on the BSIT 1B roll call');
  if(on.indexOf(drop)>=0)throw new Error('the dropped student is on the roll call');
  await pg.click('#rcreview'); await tick(100); await pg.click('#rcsave'); await tick(300);},S.B.concat([mover,fixer]));
await step('no signal: two point uses saved on the phone, then the signal returns',async()=>{
  await T(()=>{const F=window.__FDB, m=F.raw.merge; F.__m=m; F.raw.merge=function(){m.apply(F.raw,arguments); return new Promise(()=>{});};});
  const r1=await T(sid=>window.__T.suUse(sid,2,true),S.A[0]); await T(()=>{window.__FDB.raw.merge=window.__FDB.__m;}); if(!r1.ok)throw new Error(r1.msg);},[S.A[0]]);
await step('settings: names A to Z, 2 points per score point, a limit of 3',async()=>{
  await T(()=>window.__FDB.raw.merge('config','f',{ord:'a',stRate:2,stCapOn:true,stCap:3}));},'all');
await sweep('end');
// ---- backup and restore: everything comes back exactly
const before=prev;
await go('@care','backup'); await T(()=>{window.__b64=null; window.__name='';}); await pg.click('#bkdl'); for(let i=0;i<40&&!(await T(()=>window.__b64));i++)await tick(250);
const json=Buffer.from(await T(()=>window.__b64),'base64').toString(), name=await T(()=>window.__name);
ok(json.length>1000,'backup downloaded ('+Math.round(json.length/1024)+' KB)');
const pg2=await b.newPage({viewport:{width:430,height:900}}); const errs2=[]; pg2.on('pageerror',e=>errs2.push(e.message));
await pg2.clock.install({time:new Date('2026-12-17T09:00:00')}); await pg2.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg2.goto('file://'+D+'preview.html?terms&fresh&noatt'); await pg2.clock.runFor(1500);
await pg2.click('.tabs [data-tab="@care"]'); await pg2.click('.subtabs [data-tab="backup"]'); await pg2.clock.runFor(300);
await pg2.setInputFiles('#bkfile',{name,mimeType:'application/json',buffer:Buffer.from(json)}); await pg2.clock.runFor(800);
await pg2.click('#bkgo'); await pg2.clock.runFor(400); if(await pg2.$('#bkgo'))await pg2.click('#bkgo'); await pg2.clock.runFor(6000);
const a2=await A.audit(pg2), d2=A.diff(before,a2.snap).concat(Object.keys(before).filter(id=>!a2.snap[id]));
ok(!a2.V.length,'restored copy: all rules hold'+(a2.V.length?' — '+a2.V.slice(0,3).join(' | '):''));
const fd=(x,y)=>{const o=[]; Object.keys(Object.assign({},x,y)).forEach(k=>{if(JSON.stringify(x[k])!==JSON.stringify(y&&y[k]))o.push(k+': '+JSON.stringify(x[k])+' → '+JSON.stringify(y&&y[k]));}); return o.join('; ');};
ok(!d2.length,'restored copy: every student exactly as before ('+Object.keys(before).length+' students)'+(d2.length?' — differs: '+d2.slice(0,3).map(id=>S.name[id]+' '+fd(before[id],a2.snap[id]||{})).join(' | '):''));
ok(!errs2.length,'restored copy: no page errors '+errs2.join('; '));
ok(errs.length===0,'no page errors in the whole semester '+errs.join('; '));
console.log('   notes found: '+warns.length);
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
