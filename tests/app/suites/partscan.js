// Participation (and attendance) card scans: counted once a day, repeat readings, undo, delete today's scans,
// the three "a scan records" choices, late after the start, not enrolled, the grade, and a student from another block.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const OBS=process.env.OBS;
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-18T09:20:00')});   // Friday, Final term, no scans yet in the test data
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
const T=(f,a)=>pg.evaluate(f,a); const DAY=20261218;
const S=await T(()=>window.__T.students().map(s=>({id:s.id,blk:s.blk,name:s.name})));
const A=S.filter(s=>s.blk==='BSIT 1A'), B=S.filter(s=>s.blk==='BSIT 1B');
const part=sid=>T(([sid,d])=>window.__T.partOf(window.__T.students().find(x=>x.id===sid)).includes(d),[sid,DAY]);
const cls=sid=>T(sid=>window.__T.clsDays(window.__T.students().find(x=>x.id===sid),'f'),sid);
const attD=sid=>T(sid=>{const s=window.__T.students().find(x=>x.id===sid); return window.__T.attDaysS(s.id,s.blk,'f');},sid);
const mark=(blk,sid)=>T(([blk,sid,d])=>{const s=window.__T.att()[window.__T.slugOf(blk)]; return (((s||{}).d||{})[d]||{})[sid]||'';},[blk,sid,String(DAY)]);
const res=()=>pg.textContent('#scres');
const scan=async t=>{await T(t=>window.__T.scHandle(t),t); await pg.clock.runFor(300);};
const open=async()=>{await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200); await pg.click('#scopen'); await pg.clock.runFor(400);};
const close=async()=>{await pg.click('#scx').catch(()=>{}); await pg.clock.runFor(200); await pg.click('#scmiss button.pri').catch(()=>{}); await pg.clock.runFor(200);};
// ---- participation only (the default)
const c0=await cls(A[1].id);
await open();
await scan('TMC card #'+A[0].id);
ok(await part(A[0].id),'a scan counts class participation today');
ok((await pg.textContent('#sclst')).includes(A[0].name),'the scanned student is listed in the scanner');
ok((await mark('BSIT 1A',A[0].id))==='','participation only: no attendance mark');
ok((await cls(A[1].id))===c0+1,'today becomes a class day for BSIT 1A ('+c0+' \u2192 '+(await cls(A[1].id))+')');
await scan('TMC card #'+A[0].id); ok(!/Already/.test(await res()),'the same reading at once is ignored silently');
await pg.clock.runFor(7000); await scan('TMC card #'+A[0].id+' '); ok(/Already counted today/.test(await res()),'a later reading the same day: Already counted today');
const gp=await T(sid=>{const g=window.__T.gradeOf(window.__T.students().find(x=>x.id===sid),'f'); return g.c.o;},A[0].id);
ok(gp.days>=1&&gp.cd>=gp.days,'the Final participation part counts it ('+gp.days+' of '+gp.cd+' days)');
// undo the scan of the last student
await scan('TMC card #'+A[2].id); ok(await part(A[2].id),'second student counted');
await pg.click('#sclst button >> nth=0'); await pg.clock.runFor(400);
ok(!(await part(A[2].id)),'Undo removes that participation day');
// not enrolled today
await T(sid=>window.__FDB.raw.merge('enrol','all',{s:{[sid]:{'20261201':''}}}),A[3].id); await pg.clock.runFor(300);
await scan('TMC card #'+A[3].id); ok(/not enrolled|not in|dropped|Not a student/i.test(await res())&&!(await part(A[3].id)),'a dropped student is refused: '+(await res()).slice(0,70));
await close();
// ---- "Delete today's scans"
await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200);
const hasDel=await pg.$('#scclt'); ok(!!hasDel,'"Delete today\'s scans" is offered');
if(hasDel){await pg.click('#scclt'); await pg.clock.runFor(200); const y=await pg.$('#scyes'); if(y){await y.click(); await pg.clock.runFor(400);}
  ok(!(await part(A[0].id)),'deleting today\'s scans removes them');}
// ---- attendance only, then both, with a schedule: class 09:00 to 10:00 on Thursdays, late after 15 minutes
await T(()=>{const c=window.__T.recClasses(); const ci={}; c.forEach(k=>{ci[k.key]={dw:k.b==='BSIT 1A'?'5':'1',t1:'09:00',t2:'10:00'};}); window.__FDB.raw.merge('config','f',{scUse:'a',scLate:15,ci});}); await pg.clock.runFor(400);
await open();
await scan('TMC card #'+A[4].id);
ok((await mark('BSIT 1A',A[4].id))==='l'&&!(await part(A[4].id)),'attendance only, 20 minutes after the start: marked late, no participation');
await pg.clock.runFor(7000); await scan('TMC card #'+A[4].id+' '); ok(/Already marked late today/.test(await res()),'scanned again: Already marked late');
await T(()=>window.__FDB.raw.merge('config','f',{scUse:'b'})); await pg.clock.runFor(300);
await pg.clock.runFor(7000); await scan('TMC card #'+A[5].id);
ok((await mark('BSIT 1A',A[5].id))==='l'&&(await part(A[5].id)),'both: marked late and participation counted');
// an absent mark from roll call earlier today becomes late when the student turns up and scans
await T(([sid,d])=>window.__FDB.raw.merge('att2','bsit-1a',{v:2,blk:'BSIT 1A',d:{[d]:{[sid]:'a'}},n:{}}),[A[6].id,String(DAY)]); await pg.clock.runFor(200);
await pg.clock.runFor(7000); await scan('TMC card #'+A[6].id);
ok((await mark('BSIT 1A',A[6].id))==='l','marked absent earlier, then scanned: now late');
// ---- a student of BSIT 1B (no class today) scanned during BSIT 1A
const b0c=await cls(B[1].id), b0a=await attD(B[1].id);
await pg.clock.runFor(7000); await scan('TMC card #'+B[0].id);
ok(/not this class/.test(await res()),'another block during this class: amber warning');
const b1c=await cls(B[1].id), b1a=await attD(B[1].id);
console.log('   OBSERVE: BSIT 1B classmates: class days '+b0c+' \u2192 '+b1c+', attendance days '+b0a+' \u2192 '+b1a);
ok(await part(B[0].id),'the sit-in student\'s participation still counts for them');
ok(/sit-in/.test(await res())&&/attendance not recorded/.test(await res()),'the scanner says it is a sit-in and attendance was not recorded: '+(await res()).slice(0,120));
ok((await mark('BSIT 1B',B[0].id))==='','no attendance mark in BSIT 1B for a class it did not have');
ok(b1c===b0c,'BSIT 1B classmates get no extra class day from one sit-in scan');
ok(b1a===b0a,'nor an extra attendance day (they would count as absent)');
const sd=await T(([d,sid])=>(window.__SD[d]||{})[sid],[DAY,B[0].id]); ok(sd<0,'stored as a sit-in (negative time) so it survives a reload');
// a real class day of BSIT 1B later: their own scans make it a class day as usual
await T(()=>{const c=window.__T.recClasses(); const ci={}; c.forEach(k=>{ci[k.key]={dw:'5',t1:k.b==='BSIT 1B'?'09:00':'13:00',t2:k.b==='BSIT 1B'?'10:00':'14:00'};}); window.__FDB.raw.merge('config','f',{ci,scUse:'b'});}); await pg.clock.runFor(400);
await pg.clock.runFor(7000); await scan('TMC card #'+B[2].id);
ok((await cls(B[1].id))===b0c+1&&(await mark('BSIT 1B',B[2].id))!=='','when BSIT 1B itself is in class, a scan makes it their class day and marks attendance');
// attendance only: a sit-in records nothing, and says why
await T(()=>window.__FDB.raw.merge('config','f',{scUse:'a'})); await pg.clock.runFor(300);
await pg.clock.runFor(7000); await scan('TMC card #'+A[7].id);
ok(/not this class/.test(await res())&&/attendance not recorded/.test(await res())&&(await mark('BSIT 1A',A[7].id))==='','attendance only: a student of another block is not marked, and the scanner says why');
await close();
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
