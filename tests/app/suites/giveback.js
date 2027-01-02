// v78: points used for an exam before it had a score. The warning before (scanner and record), the warning after
// scoring when they do not fit (record and exam sheet), and Give them back: newest uses first, rewards untouched.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-27T03:11:00')});
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
const T=(f,a)=>pg.evaluate(f,a);
const S=await T(()=>{const T=window.__T, F=window.__FDB, tt=T.termOf(T.ymdToday()), s=T.students().filter(x=>!x.dr)[0], X=T.totalsX()[s.id]||{sum:0,used:0};
  T.gbList().filter(i=>i.c==='e'&&i.t===tt).forEach(i=>F.raw.set('gbi',i.id,Object.assign({},window.__DATA.gbi[i.id],{t:'p'})));
  F.raw.merge('awd','w_'+s.id,{day:T.ymdToday(),e:{w0:{sid:s.id,pts:80-T.overall(s,X.sum||0,X.used||0),ts:Date.now()-9e6}}});
  F.raw.set('gbi','mid',{t:tt,c:'e',n:'Midterm exam',mx:50,day:T.ymdToday(),b:[],ts:Date.now()});
  F.raw.merge('config','f',{stRate:1,stAuto:true,gpu:'d',stCapOn:false}); return {id:s.id,name:s.name,tt};});
await pg.clock.runFor(6000);
const st=()=>T(([id,t])=>{const T=window.__T, s=T.students().find(x=>x.id===id), g=T.gradeOf(s,t), x=T.totalsX()[id]; return {sb:(g.c.e||{}).sb||0,bal:T.overall(s,x.sum,x.used),
  uses:JSON.stringify(Object.values(window.__DATA.awd).flatMap(d=>Object.values(d.e||{})).filter(e=>e.sid===id&&e.adj).map(e=>[e.pts,!!e.rw]).sort((a,b)=>a[0]-b[0]))};},[S.id,S.tt]);
const rec=async()=>{await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('[data-tab="totals"]').catch(()=>{}); await pg.clock.runFor(200);
  if(!(await pg.$('tr.ttopen[data-ex="'+S.id+'"]'))){await pg.click(`tr[data-ex="${S.id}"]`); await pg.clock.runFor(250);}
  await pg.evaluate(()=>document.querySelectorAll('tr.ttopen + tr details').forEach(d=>d.open=true)); await pg.clock.runFor(100); return (await pg.textContent('#app')).replace(/\s+/g,' ');};
// ---- before: used while the exam has no score
let r=await T(id=>window.__T.suUse(id,35,false),S.id);
ok(r.ok&&/goes onto Midterm exam once it has a score; points that do not fit then are lost/.test(r.note),'using 35 before scoring warns: "points that do not fit then are lost"');
await T(id=>window.__T.suUse(id,10,false),S.id); await T(id=>window.__T.suUse(id,5,true),S.id); await pg.clock.runFor(300);
let a=await st(); ok(a.bal===30&&a.sb===0,'45 for the exam and 5 redeemed: 30 left, nothing on the exam yet');
let t=await rec(); ok(!/no longer fit/.test(t),'no warning while the exam has no score');
// ---- scored 30: room 20, so 25 do not fit
await T(id=>window.__FDB.raw.merge('gbs','mid',{s:{[id]:30}}),S.id); await pg.clock.runFor(400);
a=await st(); ok(a.sb===20,'scored 30/50: +20 goes on (50/50)');
t=await rec(); ok(/25 used points no longer fit on Midterm exam \(a perfect score or the limit\), so they add nothing/.test(t)&&!!(await pg.$('[data-sgb]')),'the record says 25 used points no longer fit, with Give them back');
await pg.click('.tabs [data-tab="scores"]'); await pg.clock.runFor(200); await pg.click('[data-gbo="mid"]'); await pg.clock.runFor(300);
t=(await pg.textContent('#app')).replace(/\s+/g,' ');
ok(/1 student has used points that no longer fit on Midterm exam\./.test(t)&&t.includes(S.name+' · 25 points'),'the exam sheet lists '+S.name+' · 25 points');
// ---- give back from the exam sheet
await pg.click(`[data-sgb="${S.id}|${S.tt}"]`); await pg.clock.runFor(500);
a=await st();
ok(a.uses==='[[-20,false],[-5,true]]','newest first: the 10 removed, the 35 made 20; the reward untouched ('+a.uses+')');
ok(a.bal===55&&a.sb===20,'25 back: 55 left, still +20 on the exam');
ok(/Gave back 25 points to/.test(await pg.textContent('#toast')),'"Gave back 25 points"');
t=(await pg.textContent('#app')).replace(/\s+/g,' '); ok(!/no longer fit/.test(t),'the warning is gone');
ok(/Gave back 25 points to .*did not fit on the Final exam/.test(await T(()=>JSON.stringify(window.__DATA.log||{}))),'the log has it');
// ---- 2 points per score point, a remainder is not lost
await T(()=>window.__FDB.raw.merge('config','f',{stRate:2})); await pg.clock.runFor(300);
await T(id=>window.__FDB.raw.merge('gbs','mid',{s:{[id]:45}}),S.id); await pg.clock.runFor(300);
a=await st(); ok(a.sb===5,'rate 2, scored 45: 20 used = 10 score points, room 5 → +5');
t=await rec(); ok(/10 used points no longer fit/.test(t),'10 points (5 score points) no longer fit');
await pg.click(`[data-sgb="${S.id}|${S.tt}"]`); await pg.clock.runFor(500);
a=await st(); ok(a.uses==='[[-10,false],[-5,true]]'&&a.sb===5&&a.bal===65,'give back 10: 10 used, +5 still on, 65 left ('+a.uses+')');
r=await T(id=>window.__T.suUse(id,1,false),S.id); ok(!r.ok&&/use 2 or more/.test(r.msg),'1 more at 2 each is refused (half a score point)');
// 3 points per score point: 10 used = 3 whole score points and 1 towards a 4th; room 5, so +3 and nothing lost
await T(()=>window.__FDB.raw.merge('config','f',{stRate:3})); await pg.clock.runFor(400);
a=await st(); ok(a.sb===3,'at 3 each: 10 used = +3');
t=await rec(); ok(!/no longer fit/.test(t),'the 1 point towards a 4th score point is not called lost');
// ---- the limit: 3 score points per term
await T(()=>window.__FDB.raw.merge('config','f',{stRate:1,stCapOn:true,stCap:3})); await T(id=>window.__FDB.raw.merge('gbs','mid',{s:{[id]:10}}),S.id); await pg.clock.runFor(400);
a=await st(); ok(a.sb===3,'1 each with a limit of 3: +3');
t=await rec(); ok(/7 used points no longer fit/.test(t),'10 used, 3 count: 7 no longer fit');
await pg.click(`[data-sgb="${S.id}|${S.tt}"]`); await pg.clock.runFor(500);
a=await st(); ok(a.uses==='[[-5,true],[-3,false]]'&&a.sb===3&&a.bal===72,'give back 7: the 10 made 3, 72 left ('+a.uses+')');
// ---- two exams, one without a score: not lost yet
await T(()=>window.__FDB.raw.merge('config','f',{stCapOn:false})); await T(id=>{const T=window.__T; window.__FDB.raw.set('gbi','mid2',{t:T.termOf(T.ymdToday()),c:'e',n:'Midterm exam B',mx:50,day:T.ymdToday(),b:[],ts:Date.now()+5});},S.id);
await T(id=>window.__FDB.raw.merge('gbs','mid',{s:{[id]:50}}),S.id); await pg.clock.runFor(400);
t=await rec(); ok(!/no longer fit/.test(t),'two exams, one not scored yet: no warning (they may still fit there)');
await T(id=>window.__FDB.raw.merge('gbs','mid2',{s:{[id]:49}}),S.id); await pg.clock.runFor(400);
a=await st(); ok(a.sb===1,'second exam scored 49: +1 goes there');
t=await rec(); ok(/2 used points no longer fit/.test(t),'and the other 2 no longer fit');
// ---- exam bonus off: no warnings at all
await T(()=>window.__FDB.raw.merge('config','f',{stAuto:false})); await pg.clock.runFor(300);
t=await rec(); ok(!/no longer fit/.test(t)&&!(await pg.$('[data-sgb]')),'exam bonus off: no warnings');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
