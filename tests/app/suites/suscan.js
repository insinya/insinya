// v77 points scanner: scan a card, see the points, type or pick an amount, On the exam / Reward only, Use or Cancel,
// every refusal with its reason, double scans, Undo, saves that fail, no signal, and the stamp scanner still separate.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-17T09:00:00')});
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
const T=(f,a)=>pg.evaluate(f,a);
const info=await T(()=>{const T=window.__T, F=window.__FDB, tt=T.termOf(T.ymdToday()), st=T.students().filter(s=>!s.dr), A=st[0], B=st[1], C=st[2], now=Date.now()-3600000;
  const X=T.totalsX(), base=s=>{const x=X[s.id]||{sum:0,used:0}; return T.overall(s,x.sum||0,x.used||0);};
  const add=(s,id,p)=>{p=p-base(s); if(!p)return; const o={day:T.ymdToday(),e:{}}; o.e[id]={sid:s.id,pts:p,ts:now}; F.raw.merge('awd','x_'+s.id,o);};
  add(A,'a1',13); add(B,'b1',3); add(C,'c1',6);
  F.raw.set('gbi','exU',{t:tt,c:'e',n:'Major exam',mx:50,day:T.ymdToday(),b:[],ts:Date.now()}); F.raw.merge('gbs','exU',{s:{[A.id]:30,[B.id]:49,[C.id]:50}});
  F.raw.merge('config','f',{stRate:2,stAuto:true,gpu:'d',stCapOn:false});
  return {tt,A:A.id,B:B.id,C:C.id,An:A.name,Bn:B.name};});
await pg.clock.runFor(400);
const bal=id=>T(id=>{const s=window.__T.students().find(x=>x.id===id), x=window.__T.totalsX()[id]||{}; return window.__T.overall(s,x.sum,x.used);},id);
const bonus=id=>T(([id,t])=>{const s=window.__T.students().find(x=>x.id===id); return (window.__T.gradeOf(s,t).c.e||{}).sb||0;},[id,info.tt]);
const uses=id=>T(id=>{const o=[]; Object.values(window.__DATA.awd||{}).forEach(d=>Object.values(d.e||{}).forEach(e=>{if(e.sid===id&&e.adj)o.push([e.pts,!!e.rw]);})); return o;},id);
const res=async()=>(await pg.textContent('#scres')).replace(/\s+/g,' '), panel=async()=>(await pg.textContent('#scstp')).replace(/\s+/g,' ');
const scan=async t=>{await T(t=>window.__T.scHandle(t),t); await pg.clock.runFor(300);};
const key=async k=>{await pg.click(`[data-su="${k}"]`); await pg.clock.runFor(80);};
const useOn=async()=>!(await pg.$eval('[data-su="ok"]',e=>e.disabled));
console.log('   term',info.tt,'A',info.An,'B',info.Bn);

// ---- 1 the Scan tab and opening the points scanner
await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200);
ok(/Use points/.test(await pg.textContent('#app'))&&!!(await pg.$('#suopen')),'Scan tab has a Use points card with its own button');
await pg.click('#suopen'); await pg.clock.runFor(300);
ok(await pg.$eval('#scanov',e=>e.classList.contains('use')&&!e.classList.contains('stamp')),'the scanner opens in points mode (its own colour)');
ok(/USING POINTS/.test(await pg.textContent('#scanov .top b')),'the top says USING POINTS');
ok(/Scan a student’s card/.test(await panel())&&/No points used yet/.test(await pg.textContent('#scn')),'before a scan it asks for a card');

// ---- 2 scan: name, points, exam room; nothing taken yet
await scan('TMC card #'+info.A);
let p=await panel();
ok(p.includes(info.An)&&/Available\s*13/.test(p)&&/Left\s*13/.test(p),'shows the name, Available 13 and Left 13 ('+p.slice(0,120)+')');
ok(/Major exam: room for \+20 at 2 points each/.test(p),'shows the exam room: +20 at 2 points each');
ok(/Add to Major examraises the grade/.test(p)&&/Redeem a rewardgrade unchanged/.test(p),'the two choices: "Add to Major exam · raises the grade" and "Redeem a reward · grade unchanged"');
ok(!(await useOn())&&(await pg.textContent('[data-su="ok"]'))==='Use','Use is off until an amount is typed');
ok(await pg.$eval('#scanov',e=>e.classList.contains('suon')),'while a student is open the camera view is hidden (the camera is paused)');
ok((await uses(info.A)).length===0,'nothing is taken by scanning');
ok(await pg.$eval('[data-su="rw0"]',e=>e.classList.contains('on')),'Add to exam is chosen by default');

// ---- 3 typing: live line, refusals
await key('k1'); p=await panel(); ok(/At 2 stamp points per score point, use 2 or more/.test(p)&&!(await useOn()),'1 point: refused at 2 points per score point');
await key('k9'); p=await panel(); ok(/Only 13 points available/.test(p)&&!(await useOn()),'19 points: only 13 available');
await key('clr'); await key('k5'); p=await panel(); ok(/Left\s*8/.test(p)&&/Major exam 30\/50 → 32\/50/.test(p)&&await useOn()&&(await pg.textContent('[data-su="ok"]'))==='Use 5 points','5 points: Left 8, "Major exam 30/50 → 32/50", button "Use 5 points"');
await key('plus'); await key('k3'); p=await panel(); ok(/5 \+ 3/.test(await pg.textContent('#suv'))&&/= 8/.test(p)&&/Left\s*5/.test(p)&&/30\/50 → 34\/50/.test(p),'+ adds: "5 + 3 = 8", Left 5, 30/50 → 34/50');
await key('plus'); await key('plus'); ok((await pg.textContent('#suv')).trim()==='5 + 3 +'&&!(await useOn())===false,'a second + in a row is ignored (and Use still works on 8)');
await key('k⌫'); await key('k⌫'); await key('k⌫'); await key('k⌫'); ok((await pg.textContent('#suv'))==='0'&&!(await useOn()),'backspace all the way: 0, Use off');
await key('all'); ok(await pg.textContent('#suv')==='12','All with 13 points at 2 each: 12 (the last point cannot make a score point)');
await key('clr'); await key('k4'); ok(await pg.textContent('#suv')==='4','C clears, typing works');
await key('k.'); await key('k5'); await key('k5'); await key('k5'); ok(await pg.textContent('#suv')==='4.55','decimals stop at two places');
await key('k⌫'); await key('k⌫'); await key('k⌫'); await key('k⌫');

// ---- 4 a second card while one is open waits
await scan('TMC card #'+info.B); ok(/Finish first/.test(await res())&&(await panel()).includes(info.An),'another card while one is open: "Finish first"');

// ---- 5 Use 4 on the exam
await key('clr'); await key('k4'); await key('ok');
ok(JSON.stringify(await uses(info.A))==='[[-4,false]]','Use 4: saved as a use, on the exam');
ok(await bal(info.A)===9,'balance 13 → 9');
ok(await bonus(info.A)===2,'+2 goes onto the major exam');
ok(!(await pg.$eval('#scanov',e=>e.classList.contains('suon'))),'the camera view is back for the next card');
ok(/− ?4/.test(await res())&&/9 left/.test(await res()),'the scanner shows −4 and 9 left');
ok(/1 use this session · −4/.test(await pg.textContent('#scn')),'the session list counts it');
ok(/Scan a student’s card/.test(await panel()),'and is ready for the next card');

// ---- 6 the camera reads the same card again: ignored; again after 7 s: opens with a warning; Cancel
await scan('TMC card #'+info.A); ok(/Scan a student’s card/.test(await panel()),'the same reading within 6 seconds is ignored');
await pg.clock.runFor(7000); await scan('TMC card #'+info.A+' ');
ok(/Used 4 points \d+ seconds ago. Check before using more/.test(await panel()),'the same student within a minute: opens with a warning');
await key('k2'); await key('cancel');
ok(JSON.stringify(await uses(info.A))==='[[-4,false]]'&&/Nothing used/.test(await res()),'Cancel: nothing used');

// ---- 7 Reward only
await pg.clock.runFor(61000); await scan('TMC card #'+info.A);
await key('rw1'); await key('k3');
p=await panel(); ok(/Left\s*6/.test(p)&&/Grade unchanged/.test(p)&&await useOn(),'Redeem a reward: 3 points allowed (no 2-point rule), Left 6, "Grade unchanged"');
await key('all'); ok(await pg.textContent('#suv')==='9','All for a reward: every available point (9)');
await key('clr'); await key('k3'); await key('ok');
ok(JSON.stringify((await uses(info.A)).sort())==='[[-3,true],[-4,false]]','the reward is saved as a reward');
ok(await bal(info.A)===6&&await bonus(info.A)===2,'balance 6, exam bonus still +2 (the reward is not on the exam)');
ok(/\(reward\)/.test(await pg.textContent('#sclst'))&&/\(exam\)/.test(await pg.textContent('#sclst')),'the session list marks reward and exam');
// ---- 8 next scan starts on the exam again
await pg.clock.runFor(61000); await scan('TMC card #'+info.A); ok(await pg.$eval('[data-su="rw0"]',e=>e.classList.contains('on')),'every scan starts on Add to exam');
await key('cancel');

// ---- 9 Undo: the reward, then the exam use
const rows=await pg.$$('#sclst button'); ok(rows.length===2,'two uses with Undo');
await rows[0].click(); await pg.clock.runFor(200);
ok(JSON.stringify(await uses(info.A))==='[[-4,false]]'&&await bal(info.A)===9,'Undo the reward: 3 points back (9)');
await (await pg.$('#sclst button')).click(); await pg.clock.runFor(200);
ok((await uses(info.A)).length===0&&await bal(info.A)===13&&await bonus(info.A)===0,'Undo the exam use: back to 13, the +2 is off the exam');

// ---- 10 exam room of 1 (49 of 50): All gives 2, more is refused
await pg.clock.runFor(61000); await scan('TMC card #'+info.B);
ok(/room for \+1/.test(await panel()),'B: room for +1');
await key('all'); ok(await pg.textContent('#suv')==='2','All: 2 points (one score point)');
await key('clr'); await key('k3'); ok(await useOn(),'3 points still allowed: it completes one score point');
await key('cancel');
// full marks: refused for the exam, fine as a reward
await scan('TMC card #'+info.C); ok(/full; nothing more fits/.test(await panel()),'C at 50/50: the exam choice says it is full');
await key('k2');
ok(/already has a perfect score or is at the limit/.test(await panel())&&!(await useOn()),'C at 50/50: adding to the exam refused');
await key('rw1'); ok(await useOn(),'as a reward it is allowed');
await key('cancel');

// ---- 11 cards that are not students, students not enrolled
await scan('hello world'); ok(/Not a student card/.test(await res()),'not a student card');
const drop=await T(()=>{const T=window.__T, s=T.students().find(x=>x.dr); return s&&s.id;});
if(drop){await pg.clock.runFor(7000); await scan('TMC card #'+drop); ok(/not enrolled/.test(await res())&&/Scan a student’s card/.test(await panel()),'a dropped student: refused, nothing opened');}

// ---- 12 a save that fails: nothing taken, said loudly
await pg.clock.runFor(61000); await scan('TMC card #'+info.A); await key('k2');
await T(()=>{const F=window.__FDB; F.__m=F.raw.merge; F.raw.merge=()=>Promise.reject({code:'resource-exhausted'});});
await key('ok'); await pg.clock.runFor(200);
ok(/NOT saved/.test(await res())&&(await uses(info.A)).length===0&&!/Undo/.test(await pg.textContent('#sclst')),'a failed save: "NOT saved", nothing listed, nothing taken');
await T(()=>{const F=window.__FDB; F.raw.merge=F.__m;});
// ---- 13 no signal: saved on the device at once, the scanner moves on
await T(()=>{const F=window.__FDB, m=F.__m; F.raw.merge=function(){m.apply(F.raw,arguments); return new Promise(()=>{});}; Object.defineProperty(navigator,'onLine',{get:()=>false,configurable:true});});
await pg.clock.runFor(61000); await scan('TMC card #'+info.A); await key('k2'); await key('ok');
ok(JSON.stringify(await uses(info.A))==='[[-2,false]]'&&await bal(info.A)===11,'no signal: the use is saved on the device at once (11 left)');
ok(/saved on this device/.test(await res())&&/Scan a student’s card/.test(await panel()),'the scanner says so and is ready for the next card');
await pg.clock.runFor(61000); await scan('TMC card #'+info.B); await key('k2'); await key('ok');
ok(JSON.stringify(await uses(info.B))==='[[-2,false]]','a second use with no signal also goes through');
await T(()=>{const F=window.__FDB; F.raw.merge=F.__m; delete navigator.onLine;});
// ---- 14 keyboard
await pg.clock.runFor(61000); await scan('TMC card #'+info.A); await pg.keyboard.press('4'); await pg.clock.runFor(50); ok(await pg.textContent('#suv')==='4','typing on a keyboard works');
await pg.keyboard.press('Escape'); await pg.clock.runFor(100); ok(/Nothing used/.test(await res()),'Escape cancels');
// ---- 14b no points at all: only Close
const Z=await T(()=>{const T=window.__T, X=T.totalsX(); const s=T.students().filter(x=>!x.dr).find(s=>{const x=X[s.id]||{sum:0,used:0}; return T.overall(s,x.sum||0,x.used||0)<=0;}); return s&&s.id;});
if(Z){await pg.clock.runFor(61000); await scan('TMC card #'+Z); ok(/No points to use/.test(await panel())&&!(await pg.$('[data-su="ok"]'))&&!!(await pg.$('[data-su="cancel"]')),'a student with no points: "No points to use", only Close'); await key('cancel');}
await pg.clock.runFor(61000); await scan('TMC card #'+info.A); await pg.keyboard.type('2+2'); await pg.clock.runFor(80); ok((await pg.textContent('#suv'))==='2 + 2','keyboard + works'); await pg.keyboard.press('Escape'); await pg.clock.runFor(80);
// ---- 15 the stamp scanner is still separate
await pg.click('#scx'); await pg.clock.runFor(200); await pg.click('#stopen'); await pg.clock.runFor(300);
ok(await pg.$eval('#scanov',e=>e.classList.contains('stamp')&&!e.classList.contains('use'))&&/Giving stamps/.test(await pg.textContent('#scanov .top b'))&&!!(await pg.$('[data-stp="1"]')),'the stamp scanner opens as before, no points panel');
await pg.click('#scx'); await pg.clock.runFor(200);
// ---- 16 the log
const log=await T(()=>JSON.stringify(window.__DATA.log||{}));
ok(/Used 4 points from .*\(scanner\)/.test(log)&&/Undid use of 3 points/.test(log),'the log has the uses and the undos');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
