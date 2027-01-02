// v79: a student who has used more stamp points than they now earn (a stamp removed, or the limit lowered, after points
// were used) is warned about before it happens and shown afterwards: record, Home, the stamp scanner's Undo, the log.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-17T09:00:00')});
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
const T=(f,a)=>pg.evaluate(f,a), tick=ms=>pg.clock.runFor(ms);
const S=await T(()=>{const T=window.__T, s=T.students().filter(x=>!x.dr&&x.blk==='BSIT 1B').find(s=>{const x=T.totalsX()[s.id]||{sum:0,used:0}; return T.overall(s,x.sum||0,x.used||0)===0&&!(x.used>0);}); return {id:s.id,name:s.name};});
await T(()=>window.__FDB.raw.merge('config','f',{stAuto:false})); await tick(6000);
const short=()=>T(id=>{const T=window.__T, s=T.students().find(x=>x.id===id); return T.stShort(s);},S.id);
const rec=async()=>{await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('[data-tab="totals"]').catch(()=>{}); await tick(200);
  if(!(await pg.$('tr.ttopen[data-ex="'+S.id+'"]'))){await pg.click(`tr[data-ex="${S.id}"]`); await tick(250);}
  await pg.evaluate(()=>document.querySelectorAll('tr.ttopen + tr details').forEach(d=>d.open=true)); await tick(100); return (await pg.textContent('#app')).replace(/\s+/g,' ');};
// 30 earned, 5 redeemed
await T(id=>{const o={day:window.__T.ymdToday(),e:{z30:{sid:id,pts:30,ts:Date.now()-60000}}}; window.__FDB.raw.merge('awd','z_'+id,o);},S.id); await tick(300);
await T(id=>window.__T.suUse(id,5,true),S.id); await tick(300);
ok(await short()===0,'30 earned, 5 used: nothing short');
let t=await rec(); ok(!/more than earned/.test(t),'no warning in the record');
// remove the 30: the second tap warns
const del=await pg.$$eval('[data-del]',e=>e.map(x=>[x.getAttribute('data-del'),x.closest('div').textContent]));
const d30=del.find(x=>/\+30/.test(x[1]))[0];
await pg.click(`[data-del="${d30}"]`); await tick(150);
ok(/Tap again: leaves them 5 short/.test(await pg.textContent(`[data-del="${d30}"]`)),'the second tap on Remove says "Sure? Leaves them 5 short"');
await pg.click(`[data-del="${d30}"]`); await tick(400);
ok(/has now used 5 points more than earned/.test(await pg.textContent('#toast')),'after removing: "has now used 5 points more than earned"');
ok(await short()===5,'5 short');
t=await rec(); ok(/Used 5 points more than earned\. 5 used, but only 0 earned now/.test(t),'the record says: Used 5 points more than earned (5 used, 0 earned)');
await pg.click('.tabs [data-tab="home"]'); await tick(300);
ok(/1 student has used more stamp points than earned/.test((await pg.textContent('#app')).replace(/\s+/g,' ')),'Home lists it');
ok(/Deleted stamp \(\+30\).*now 5 points used more than earned/.test(await T(()=>JSON.stringify(window.__DATA.log||{}))),'the log records it');
// give a stamp of 5: fixed
await T(id=>{const o={day:window.__T.ymdToday(),e:{z5:{sid:id,pts:5,ts:Date.now()}}}; window.__FDB.raw.merge('awd','z_'+id,o);},S.id); await tick(300);
ok(await short()===0,'a stamp of 5 makes it right');
await pg.click('.tabs [data-tab="home"]'); await tick(300); ok(!/used more stamp points than earned/.test(await pg.textContent('#app')),'and Home no longer lists it');
// the stamp scanner's Undo after points were used
await pg.click('.tabs [data-tab="scan"]'); await tick(200); await pg.click('#stopen'); await tick(300);
await pg.click('[data-stp="5"]').catch(()=>{}); await tick(100);
await T(id=>window.__T.scHandle('TMC card #'+id),S.id); await tick(300);
const given=await T(id=>{let n=0; Object.values(window.__DATA.awd).forEach(d=>Object.values(d.e||{}).forEach(e=>{if(e.sid===id&&!e.adj)n+=e.pts;})); return n;},S.id);
await pg.click('#scx'); await tick(200);
await T(id=>{const T=window.__T, s=T.students().find(x=>x.id===id), x=T.totalsX()[id]; return T.suUse(id,T.overall(s,x.sum,x.used),true);},S.id); await tick(300); // uses everything left
await pg.click('#stopen'); await tick(300);
// the stamp scanner keeps its session list across opening: undo the stamp given in it
const ub=await pg.$('#sclst button'); if(ub){await ub.click(); await tick(300);
  ok(/They have now used \d+ more than they earned/.test(await pg.textContent('#scres')),'stamp scanner Undo: "They have now used … more than they earned"');}
else ok(false,'the stamp scanner kept its Undo list');
await pg.click('#scx'); await tick(200);
// lowering the limit after points were used
await T(()=>window.__FDB.raw.merge('config','f',{cap:1})); await tick(300);
const sh=await short(); ok(sh>0,'a limit lowered to 1 after points were used: '+sh+' short, and shown');
await T(()=>window.__FDB.raw.merge('config','f',{cap:0})); await tick(300);
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
