// "Check in at the door", as in class: a laptop with a camera at the door, a whole block coming in early, on time and late,
// a student who shows the card twice, a sit-in, a student of a block with no class today, a dropped student, a card that
// is not a card, Undo, Pause and Resume, the tip after 5 seconds, then End: Absent / Excused / Present-no-card.
// Every mark and every participation is checked against what happened, and a second block runs on the same day.
const {chromium}=require('playwright'); const W=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
const rng=s=>()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;}; const R=rng(Number(process.env.SEED||5));
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
(async()=>{const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
const ctx=await b.newContext({viewport:{width:1366,height:768},timezoneId:'Asia/Manila',permissions:['camera']}); const pg=await ctx.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,200))); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
const at=async(min,sec)=>{await pg.clock.setFixedTime(new Date(`2026-12-14T${hm(min)}:${String(sec||0).padStart(2,'0')}+08:00`));};
await at(8*60);
await pg.goto('file://'+(process.env.PREVIEW||W+'preview.html')+'?terms&gb&big',{timeout:180000}); await pg.waitForTimeout(1500);
const all=await pg.evaluate(()=>window.__T.students().map(s=>({id:s.id,name:s.name,blk:s.blk,sch:s.sch})));
const blocks=[...new Set(all.map(s=>s.blk))].sort(); const sj=await pg.evaluate(()=>window.__T.y76.sj());
const A=blocks[0], B=blocks[1], OFF=blocks[2];   // A meets 8:30-10:00 and B 10:30-12:00 on Mondays; OFF only on Tuesdays
const ci={}; ci[sj+'|'+A]={dw:'135',t1:'08:30',t2:'10:00'}; ci[sj+'|'+B]={dw:'135',t1:'10:30',t2:'12:00'}; ci[sj+'|'+OFF]={dw:'24',t1:'08:30',t2:'10:00'};
const memA=all.filter(s=>s.blk===A), memB=all.filter(s=>s.blk===B), drop=memA[7];
await pg.evaluate(([ci,d])=>{const F=window.__FDB.raw; F.merge('config','f',{ci,scUse:'b',scLate:15,cpSrc:'s',scOff:false}); F.merge('enrol','all',{s:{[d.id]:{'0':d.blk,'20261201':''}}});},[ci,{id:drop.id,blk:drop.blk}]);
await pg.waitForTimeout(400);
const card=()=>pg.evaluate(()=>{const c=document.getElementById('dcard'); return c?{cls:c.className,t:c.textContent}:null;});
const scan=async(s,tag)=>{await pg.evaluate(t=>window.__T.scHandle(t),'TMC card #'+s.id+(tag||'')); await pg.waitForTimeout(30); return await card();};
const att=(blk)=>pg.evaluate(b=>window.__T.y76.attDay(b,20261214),blk);
const scans=()=>pg.evaluate(()=>window.__T.y76.scans());
// ---- start from the Scan tab
await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(300);
const sel=await pg.$eval('#dblk',e=>e.value).catch(()=>null);
ok(sel===A,'the Scan tab offers "Check in at the door", with the block that has class next already chosen ('+sel+')');
await pg.click('#dopen'); await pg.waitForTimeout(1200);
ok(await pg.evaluate(()=>window.__T.y93.mode()==='door'&&document.getElementById('scanov').classList.contains('door')),'the door screen opens full-screen');
const head=(await pg.textContent('#dhead')).replace(/\s+/g,' ');
ok(/Check in · /.test(head)&&/8:30/.test(head)&&/late after 8:45 AM/.test(head)&&/0 of 20 in/.test(head),'the header shows the block, its time, when late starts and "0 of 20 in" (the dropped student is not counted): '+head.slice(0,140));
ok(/Show your card/.test((await card()).t),'waiting: "Show your card"');
// ---- the class comes in
const want={}, wantPart={}, events=[]; let n=0;
const order=memA.filter(s=>s.id!==drop.id&&R()>.12).map(s=>({s,t:8*60+15+Math.floor(R()*45)})).sort((x,y)=>x.t-y.t);
let badCard=[];
for(const e of order){await at(e.t,(n++)%60); const c=await scan(e.s);
  const k=e.t>8*60+45?'l':'p'; want[e.s.id]=k; wantPart[e.s.id]=1;
  const okc=k==='p'?/^dcard ok/.test(c.cls)&&/Present/.test(c.t):/^dcard am/.test(c.cls)&&/Late/.test(c.t);
  if(!okc||!c.t.includes(e.s.name))badCard.push(e.s.name+': '+c.t.slice(0,60));}
ok(!badCard.length,`${order.length} students checked in; each saw a green "Present" or amber "Late" card with their name`+(badCard.length?': '+badCard.slice(0,3).join(' | '):''));
// the same card shown again after a while
await at(9*60+1); let c=await scan(order[0].s,' ');
ok(/Already in/.test(c.t)&&/Nothing changed/.test(c.t),'a student who shows the card again: "Already in … nothing changed"');
// a sit-in from block B (B's class is later), a student of a block with no class today, the dropped student, a non-card
c=await scan(memB[0]); ok(/sitting in/.test(c.t)&&/Participation counted as a sit-in/.test(c.t)&&/^dcard am/.test(c.cls),'a student from another block: amber "sitting in", participation as a sit-in, no attendance');
const off=all.find(s=>s.blk===OFF); c=await scan(off); ok(/No class today for /.test(c.t)&&/attendance is not recorded/.test(c.t),'a student whose block has no class today: says so, no attendance (participation as a sit-in)'); wantPart[off.id]='sit';
c=await scan(drop); ok(/Dropped/.test(c.t)&&/^dcard bad/.test(c.cls),'the dropped student: red "Dropped"');
await pg.evaluate(()=>window.__T.scHandle('https://example.com/menu')); await pg.waitForTimeout(40); c=await card(); ok(/not an Insinya card/.test(c.t),'a QR code that is not a card: red "not an Insinya card"');
wantPart[memB[0].id]='sit';
// Undo the last real check-in
const last=order[order.length-1].s; await pg.click(`[data-dundo][aria-label="Undo ${last.name}"]`); await pg.waitForTimeout(200);
delete want[last.id]; delete wantPart[last.id];
let a=await att(A); ok(!(last.id in a)&&!((await scans())['20261214_'+last.id]),'Undo takes back the last check-in: mark and participation');
// Pause and Resume
await pg.click('#dpause'); await pg.waitForTimeout(300); ok(/Check-in paused/.test((await card()).t)&&!(await pg.evaluate(()=>!!document.querySelector('#scvid').srcObject&&document.querySelector('#scvid').srcObject.active)),'Pause turns the camera off and says so');
await pg.click('#dpause'); await pg.waitForTimeout(1500); ok(/Show your card/.test((await card()).t),'Resume brings the camera back');
// the tip after 5 seconds with no read (the camera is on and shows no card)
await at(9*60+20); await pg.waitForTimeout(400); await at(9*60+20,8); await pg.waitForTimeout(1200);
ok(/Can.t read the card yet/.test((await card()).t)&&/30 cm/.test((await card()).t),'after 5 seconds with no read: "Can\u2019t read the card yet … about 30 cm away"');
// counter and the not-in list
const inN=Object.keys(want).length, memN=memA.length-1;
ok(new RegExp(inN+' of '+memN+' in').test(await pg.textContent('#dhead')),'the counter says '+inN+' of '+memN+' in');
await pg.click('#dmiss'); await pg.waitForTimeout(150); const ml=await pg.textContent('#dmissl');
const notIn=memA.filter(s=>s.id!==drop.id&&!want[s.id]); ok(notIn.every(s=>ml.includes(s.name))&&!ml.includes(drop.name),'"Not in yet" lists exactly the '+notIn.length+' who did not come');
// ---- End: choose for each, save
await pg.click('#dendb'); await pg.waitForTimeout(250);
const tiles=(await pg.textContent('.dtiles')).replace(/\s+/g,' ');
const nP=Object.values(want).filter(v=>v==='p').length, nL=Object.values(want).filter(v=>v==='l').length;
ok(tiles.includes(nP+'present')&&tiles.includes(nL+'late')&&tiles.includes(notIn.length+'not in yet')&&tiles.includes('2sat in'),'the end screen counts '+nP+' present, '+nL+' late, '+notIn.length+' not in, 2 from other blocks');
await pg.click(`[data-dch="${notIn[0].id}|x"]`); await pg.waitForTimeout(80); if(notIn[1]){await pg.click(`[data-dch="${notIn[1].id}|p"]`); await pg.waitForTimeout(80);}
notIn.forEach((s,i)=>{want[s.id]=i===0?'x':i===1?'p':'a';});
await pg.click('#dsave'); await pg.waitForTimeout(500);
a=await att(A); const badA=Object.keys(want).filter(k=>a[k]!==want[k]).map(k=>all.find(s=>s.id===k).name+' '+a[k]+'\u2260'+want[k]); const extraA=Object.keys(a).filter(k=>!(k in want));
ok(!badA.length&&!extraA.length,'BSIT roll call for the day is exactly right: present, late, excused, "present, no card" and absent ('+Object.keys(a).length+' marks)'+(badA.length?': '+badA.slice(0,3).join('; '):'')+(extraA.length?' extra: '+extraA.join(','):''));
const sc=await scans(); const badP=Object.keys(wantPart).filter(k=>{const r=sc['20261214_'+k]; return !r||(!!r.x)!==(wantPart[k]==='sit');}).concat(Object.keys(sc).filter(k=>k.startsWith('20261214_')&&!(k.slice(9) in wantPart)).map(k=>'extra '+k));
ok(!badP.length,'participation: one per student who came, the sit-in marked as a sit-in, nobody else'+(badP.length?': '+badP.slice(0,4).join(', '):''));
ok(!(await pg.evaluate(()=>document.getElementById('scanov').classList.contains('on')))&&await pg.evaluate(()=>window.__T.y93.mode()!=='door'),'Save and finish closes the door screen');
ok(!(drop.id in a),'the dropped student is never marked');
// ---- the next block, same laptop, same day: B
await at(10*60+20); await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(300);
await pg.selectOption('#dblk',B); await pg.click('#dopen'); await pg.waitForTimeout(800);
const before=JSON.stringify(await att(A));
for(let i=0;i<memB.length;i++){await at(10*60+20+i); await scan(memB[i]);}
const b2=await att(B); ok(memB.every(s=>b2[s.id]==='p'),'the next block on the same laptop: all '+memB.length+' present (the earlier sit-in counts here too)');
ok(JSON.stringify(await att(A))===before,'and the first block\u2019s roll call is untouched');
await pg.click('#dendb'); await pg.waitForTimeout(200); await pg.click('#dsave'); await pg.waitForTimeout(300);
ok(!errs.length,'no script errors '+errs.slice(0,3).join(' | '));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
