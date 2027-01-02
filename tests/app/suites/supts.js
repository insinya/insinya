// v77 around the scanner: Reward only from the record, the history and lookup labels, no signal on the record's button,
// a day outside the terms, Kobo uses already recorded in the app, and scan data no longer replacing a scanner's list.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch();
const open=async(day)=>{const pg=await b.newPage({viewport:{width:430,height:900}}); pg.errs=[]; pg.on('pageerror',e=>pg.errs.push(e.message));
  await pg.clock.install({time:new Date(day)});
  await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
  await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); r.abort();});
  await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
  await pg.evaluate(()=>{const T=window.__T, F=window.__FDB, tt=T.termOf(T.ymdToday()), X=T.totalsX(), now=Date.now()-3600000;
    T.students().filter(s=>!s.dr).slice(0,3).forEach((s,i)=>{const x=X[s.id]||{sum:0,used:0}, p=10-T.overall(s,x.sum||0,x.used||0); if(p){const o={day:T.ymdToday(),e:{}}; o.e['h'+i]={sid:s.id,pts:p,ts:now}; F.raw.merge('awd','h_'+s.id,o);}});
    if(tt){F.raw.set('gbi','exP',{t:tt,c:'e',n:'Major exam',mx:50,day:T.ymdToday(),b:[],ts:Date.now()}); F.raw.merge('gbs','exP',{s:{s01:30}});}
    F.raw.merge('config','f',{stRate:1,stAuto:true,gpu:'d',stCapOn:false});});
  await pg.clock.runFor(6000); return pg;};
const T=(pg,f,a)=>pg.evaluate(f,a);
const rec=async(pg,id)=>{await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('[data-tab="totals"]').catch(()=>{}); await pg.clock.runFor(200);
  if(!(await pg.$('tr.ttopen[data-ex="'+id+'"]'))){await pg.click(`tr[data-ex="${id}"]`); await pg.clock.runFor(250);}
  await pg.evaluate(()=>{const i=document.getElementById('useamt'); let d=i&&i.closest('details'); while(d){d.open=true; d=d.parentElement&&d.parentElement.closest('details');}}); await pg.clock.runFor(100);};
const bal=(pg,id)=>T(pg,id=>{const s=window.__T.students().find(x=>x.id===id), x=window.__T.totalsX()[id]; return window.__T.overall(s,x.sum,x.used);},id);
const sb=(pg,id)=>T(pg,id=>{const T=window.__T, s=T.students().find(x=>x.id===id); return (T.gradeOf(s,T.termOf(T.ymdToday())).c.e||{}).sb||0;},id);
const uses=(pg,id)=>T(pg,id=>{const o=[]; Object.values(window.__DATA.awd||{}).forEach(d=>Object.values(d.e||{}).forEach(e=>{if(e.sid===id&&e.adj)o.push([e.pts,!!e.rw]);})); return JSON.stringify(o.sort());},id);

let pg=await open('2026-12-17T09:00:00');
// ---- 1 Reward only from the record
await rec(pg,'s01');
ok(!!(await pg.$('#userw'))&&/Add to exam.*Redeem a reward/.test(await pg.$eval('#userw',e=>e.textContent)),'the record shows Add to exam / Redeem a reward when exam bonus is on');
await pg.selectOption('#userw','1'); await pg.fill('#useamt','3'); await pg.click('[data-use="s01"]'); await pg.clock.runFor(300);
ok(await uses(pg,'s01')==='[[-3,true]]'&&await bal(pg,'s01')===7&&await sb(pg,'s01')===0,'Reward only: 3 points off, nothing on the exam');
ok(/Used 3 from .*\(redeemed a reward; grade unchanged\)/.test(await pg.textContent('#toast')),'the message says redeemed a reward, grade unchanged');
await rec(pg,'s01');
ok(await pg.$eval('#userw',e=>e.value)==='','the choice goes back to Add to exam afterwards');
await pg.fill('#useamt','2'); await pg.click('[data-use="s01"]'); await pg.clock.runFor(300);
ok(await uses(pg,'s01')==='[[-2,false],[-3,true]]'&&await sb(pg,'s01')===2,'then 2 on the exam: +2 on the exam, the reward still not');
await rec(pg,'s01');
const hist=(await pg.textContent('#app')).replace(/\s+/g,' ');
ok(/Used -3 · [^·]+· redeemed a reward/.test(hist)&&/Used -2 · [^·]+· added to the Final exam/.test(hist),'history: "· redeemed a reward" and "· added to the Final exam"');
// lookup record
const lk=await T(pg,()=>JSON.stringify(window.__T.lkHist('s01',window.__T.totalsX()['s01'])));
ok(/\[\d{8},-3,1\]/.test(lk)&&/\[\d{8},-2\]/.test(lk),'lookup record: the reward carries a reward mark, the exam use does not');
const tpl=await T(pg,()=>document.getElementById('lookup-tpl').innerHTML);
ok(tpl.includes("(e[2]?' \\u00b7 reward (grade unchanged)':'')"),'the lookup page labels it "Points used −3 · reward (grade unchanged)"');
// ---- 2 the record's button with no signal: says saved, clears, the next one works
await T(pg,()=>{const F=window.__FDB, m=F.raw.merge; F.__m=m; F.raw.merge=function(){m.apply(F.raw,arguments); return new Promise(()=>{});}; Object.defineProperty(navigator,'onLine',{get:()=>false,configurable:true});});
await rec(pg,'s02'); await pg.fill('#useamt','2'); await pg.click('[data-use="s02"]'); await pg.clock.runFor(300);
ok(/Used 2 from .*saved on this device; it uploads when there is internet/.test(await pg.textContent('#toast')),'no signal: "saved on this device; it uploads when there is internet"');
await rec(pg,'s02');
ok(await pg.$eval('#useamt',e=>e.value)==='','the box is cleared');
await pg.fill('#useamt','1'); await pg.click('[data-use="s02"]'); await pg.clock.runFor(300);
ok(await uses(pg,'s02')==='[[-1,false],[-2,false]]'&&await bal(pg,'s02')===7,'a second use with no signal works too (7 left)');
await T(pg,()=>{const F=window.__FDB; F.raw.merge=F.__m; delete navigator.onLine;});
// ---- 3 the stamp and points scanners keep their own list when scan data arrives
await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200); await pg.click('#stopen'); await pg.clock.runFor(300);
await T(pg,()=>window.__T.scHandle('TMC card #s03')); await pg.clock.runFor(300);
const before=await pg.textContent('#sclst');
await T(pg,()=>{const F=window.__FDB; F.dayScans.markMany([{day:window.__T.ymdToday(),sid:'s04',ts:Date.now()}]);}); await pg.clock.runFor(400);
ok(before.includes('+1')&&(await pg.textContent('#sclst'))===before&&/stamp/.test(await pg.textContent('#scn')),'stamp scanner: participation data arriving keeps the stamp list and its Undo');
await pg.click('#scx'); await pg.clock.runFor(200); await pg.click('#suopen'); await pg.clock.runFor(300);
await T(pg,()=>window.__T.scHandle('TMC card #s03')); await pg.clock.runFor(200); await pg.click('[data-su="k1"]'); await pg.click('[data-su="ok"]'); await pg.clock.runFor(300);
const ub=await pg.textContent('#sclst');
await T(pg,()=>{const F=window.__FDB; F.dayScans.markMany([{day:window.__T.ymdToday(),sid:'s05',ts:Date.now()}]);}); await pg.clock.runFor(400);
ok(/−1/.test(ub)&&(await pg.textContent('#sclst'))===ub&&/1 use this session/.test(await pg.textContent('#scn')),'points scanner: the same');
await pg.click('#scx'); await pg.clock.runFor(200);
ok(pg.errs.length===0,'no page errors '+pg.errs.join('; ')); await pg.close();

// ---- 5 Kobo point uses already recorded in the app
pg=await open('2026-12-17T09:00:00');
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]'); await pg.clock.runFor(300);
await pg.setInputFiles('#impf',D+'t60/kobo_export.xlsx'); await pg.clock.runFor(3000);
const k=await T(pg,()=>{const u=(window.__DATA.imports.p0||{}).u||{}; const id=Object.keys(u)[0]; return id?{id,e:u[id][0]}:null;});
ok(!!k,'the Kobo file has a point use ('+JSON.stringify(k)+')');
ok(!/looks? already recorded in this app/.test(await pg.textContent('#app')),'no warning before the app has the same use');
// the same use recorded in the app on the same day
const [kd,kp]=String(k.e).split(':');
await T(pg,([id,d,p])=>{const F=window.__FDB, y=+d.slice(0,4), m=+d.slice(4,6)-1, dd=+d.slice(6,8), ts=new Date(y,m,dd,10,0).getTime(); const o={day:+d,e:{}}; o.e.kdup={sid:id,pts:-Number(p),ts:ts,adj:true}; F.raw.merge('awd','k_'+id,o);},[k.id,kd,kp]);
await pg.clock.runFor(400); await pg.click('.subtabs [data-tab="import"]'); await pg.clock.runFor(300);
let t=(await pg.textContent('#app')).replace(/\s+/g,' ');
ok(/1 Kobo point use looks already recorded in this app/.test(t),'the Kobo card warns: 1 Kobo point use looks already recorded in this app');
await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200);
ok(/1 Kobo point use looks already recorded in this app/.test((await pg.textContent('#app')).replace(/\s+/g,' ')),'and so does the Use points card');
await rec(pg,k.id);
ok(/also in the app/.test(await pg.textContent('#app')),'the student\'s Kobo row is marked "also in the app"');
const b0=await bal(pg,k.id);
// hide the Kobo copy
await pg.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true);}); await pg.clock.runFor(100);
const hb=await pg.$$eval('[data-hide]',e=>e.map(x=>[x.getAttribute('data-hide'),x.closest('div').parentElement.textContent]));
const hide=hb.find(x=>/also in the app/.test(x[1]));
ok(!!hide,'that row has a Remove button');
if(hide){await pg.click(`[data-hide="${hide[0]}"]`); await pg.clock.runFor(200); await pg.click(`[data-hide="${hide[0]}"]`); await pg.clock.runFor(800);
  ok(await bal(pg,k.id)===Math.round((b0+Number(kp))*100)/100,'removing the Kobo copy gives the '+kp+' back (counted once now)');
  await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200);
  ok(!/already recorded in this app/.test(await pg.textContent('#app')),'and the warning is gone');}
ok(pg.errs.length===0,'no page errors '+pg.errs.join('; ')); await pg.close();
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
