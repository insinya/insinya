const {chromium}=require('playwright');
const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:844}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
const awN=async sid=>{const d=await DATA(); const all=Object.values(d.awards||{}); Object.values(d.awd||{}).forEach(x=>Object.values(x.e||{}).forEach(e=>all.push(e))); return all.filter(a=>a.sid===sid);};
await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(150);
await pg.click('#stopen'); await pg.waitForTimeout(500);
ok(await pg.evaluate(()=>document.getElementById('scanov').classList.contains('stamp')),'stamp scanner opens in its own mode');
ok((await pg.textContent('#scanov .top b'))==='Giving stamps','title says Giving stamps');
ok(await pg.evaluate(()=>document.querySelector('[data-stp="1"]').classList.contains('on')),'1 point picked by default');
await pg.click('[data-stp="3"]');
const sid=await pg.evaluate(()=>window.__T.students()[2].id), before=(await awN(sid)).length;
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id),sid); await pg.waitForTimeout(100);
let a=await awN(sid); ok(a.length===before+1&&a.some(x=>x.pts===3),'scan gives +3');
ok(/\+3/.test(await pg.textContent('#scres')),'result shows the stamp');
// same card again (moments later): asks
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id+' '),sid); await pg.waitForTimeout(80);
ok(/another \+3/.test(await pg.textContent('#scres'))&&(await awN(sid)).length===before+1,'second scan within a minute asks first');
await pg.click('[data-sta="no"]'); await pg.waitForTimeout(80); ok((await awN(sid)).length===before+1,'No gives nothing');
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id+'  '),sid); await pg.waitForTimeout(80);
await pg.keyboard.press('Enter'); await pg.waitForTimeout(80); ok((await awN(sid)).length===before+2,'Yes (Enter) gives another');
// points stay picked; keyboard picks points
await pg.keyboard.press('5'); ok(await pg.evaluate(()=>document.querySelector('[data-stp="5"]').classList.contains('on')),'key 5 picks 5 points');
const sid2=await pg.evaluate(()=>window.__T.students()[4].id);
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id),sid2); await pg.waitForTimeout(80);
ok((await awN(sid2)).some(x=>x.pts===5),'next student gets +5');
// undo from the list
const n2=(await awN(sid2)).length; await pg.click('#sclst div button'); await pg.waitForTimeout(80);
ok((await awN(sid2)).length===n2-1,'Undo takes the stamp back');
// log
const lg=Object.values((await DATA()).log).map(x=>x.t||x.text||JSON.stringify(x)).join('|'); ok(/\(scanner\)/.test(lg),'stamps are logged as from the scanner');
// not a card / dropped
await pg.evaluate(()=>window.__T.scHandle('TMCOMR|exam1|s01')); await pg.waitForTimeout(50); ok(/Not a student card/.test(await pg.textContent('#scres')),'other codes are refused');
await pg.evaluate(()=>window.__FDB.raw.merge('enrol','all',{s:{s06:{'20261201':''}}})); await pg.waitForTimeout(50);
const nd=(await awN('s06')).length; await pg.evaluate(()=>window.__T.scHandle('card #s06')); await pg.waitForTimeout(50);
ok((await awN('s06')).length===nd,'dropped student refused');
await pg.click('#scx'); await pg.waitForTimeout(100);
// a stamp never counts participation
await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{stpart:1}));
await pg.click('#stopen'); await pg.waitForTimeout(400);
const today=await pg.evaluate(()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();});
const pr=await pg.evaluate(t=>{const S=window.__T.students()[9]; const b=window.__T.partOf(S).includes(t); window.__T.scHandle('TMC card #'+S.id); return [b,window.__T.partOf(window.__T.students()[9]).includes(t)];},today);
ok(!pr[0]&&!pr[1]&&!/participation/.test(await pg.textContent('#scres')),'a stamp never counts as class participation');
ok(!(await pg.$('#stpart')),'no option to mix them');
await pg.click('#scx');
// participation scanner is unchanged
await pg.click('#scopen'); await pg.waitForTimeout(300);
ok(await pg.evaluate(()=>{const o=document.getElementById('scanov');return !o.classList.contains('stamp')&&o.querySelector('.top b').textContent==='Class participation';}),'participation scanner opens in its own mode');
const sid4=await pg.evaluate(()=>window.__T.students()[11].id), aw4=(await awN(sid4)).length;
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id),sid4); await pg.waitForTimeout(80);
ok((await awN(sid4)).length===aw4,'participation scan gives no stamp'); await pg.click('#scx'); await pg.waitForTimeout(200); await pg.click('#scmiss button.pri').catch(()=>{}); await pg.waitForTimeout(200);
// ---- Kobo stop date
const t0=await pg.evaluate(()=>{const I=window.__T.imp(); return [Object.values(I.tot).reduce((p,c)=>p+c[0],0),Object.values(I.part).reduce((p,c)=>p+c.length,0)];});
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]'); await pg.waitForTimeout(150);
await pg.fill('#kstop','2026-12-10'); await pg.dispatchEvent('#kstop','change'); await pg.click('#kstopsave'); await pg.waitForTimeout(200);
const t1=await pg.evaluate(()=>{const I=window.__T.imp(); return [Object.values(I.tot).reduce((p,c)=>p+c[0],0),Object.values(I.part).reduce((p,c)=>p+c.length,0),I.kcut, Object.values(I.stamps).flat().every(e=>parseInt(e)<20261210), Object.values(I.part).flat().every(d=>d<20261210)];});
console.log('    kobo stamps/participation before',t0,'after',t1.slice(0,3));
ok(t1[0]<t0[0]&&t1[1]<t0[1]&&t1[2]>0&&t1[3]&&t1[4],'Kobo entries on or after the stop date are left out');
ok(/left out/.test(await pg.textContent('#app')),'the import page says how many');
await pg.fill('#kstop',''); await pg.dispatchEvent('#kstop','change'); await pg.click('#kstopsave'); await pg.waitForTimeout(200);
const t2=await pg.evaluate(()=>{const I=window.__T.imp(); return [Object.values(I.tot).reduce((p,c)=>p+c[0],0),Object.values(I.part).reduce((p,c)=>p+c.length,0)];});
console.log('    dbg2',t2,await pg.evaluate(()=>JSON.stringify(window.__DATA.config.f)));
ok(t2[0]===t0[0]&&t2[1]===t0[1],'clearing the date brings them back');
await pg.screenshot({path:D+'v10_import.png'});
console.log('page errors:',errs.length?errs:'none'); console.log('FAILS',fails);
await b.close();})();
