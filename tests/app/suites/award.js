// Award tab and points: giving a stamp from the list, its Undo, a double tap, quick taps on different students,
// the bonus box, the cap on overall points, the stamp value, and the Totals CSV against the screen.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const ov=sid=>T(sid=>{const s=window.__T.students().find(x=>x.id===sid), x=window.__T.totalsX()[sid]||{}; return {o:window.__T.overall(s,x.sum,x.used),n:x.n,sum:x.sum,used:x.used};},sid);
const [a,c]=await T(()=>window.__T.students().slice(6,8).map(s=>s.id));
await pg.click('.tabs [data-tab="award"]'); await pg.waitForTimeout(200);
const a0=await ov(a), c0=await ov(c);
// 1 a stamp from the list, then its Undo
await pg.click(`[data-aw="${a}"][data-v="4"]`); await pg.waitForTimeout(300);
let a1=await ov(a); ok(a1.n===a0.n+1&&a1.sum===a0.sum+4&&a1.o===a0.o+4,'tapping 4 gives a 4-point stamp ('+a0.o+' \u2192 '+a1.o+')');
ok(/\+4|4 point|stamp/i.test(await pg.textContent('#toast'))&&!!(await pg.$('#toast button')),'the message offers Undo');
await pg.click('#toast button'); await pg.waitForTimeout(400);
let a2=await ov(a); ok(a2.n===a0.n&&a2.o===a0.o,'Undo takes it back ('+a2.o+')');
// 2 an accidental double tap gives one stamp; quick taps on two students give two
await pg.evaluate(id=>{const b=document.querySelector(`[data-aw="${id}"][data-v="2"]`); b.click(); b.click();},a); await pg.waitForTimeout(400);
a1=await ov(a); ok(a1.n===a0.n+1&&a1.sum===a0.sum+2,'a double tap (same student, same size) gives one stamp');
await pg.evaluate(([x,y])=>{document.querySelector(`[data-aw="${x}"][data-v="1"]`).click(); document.querySelector(`[data-aw="${y}"][data-v="1"]`).click();},[a,c]); await pg.waitForTimeout(400);
ok((await ov(a)).n===a0.n+2&&(await ov(c)).n===c0.n+1,'quick taps on two different students both count');
// 3 the bonus box
const bx=`[data-bo="${a}"]`; const before=(await ov(a)).o;
if(await pg.$(bx)){await pg.fill(bx,'2.5'); await pg.dispatchEvent(bx,'change'); await pg.waitForTimeout(300);
  ok((await ov(a)).o===before+2.5,'a bonus of 2.5 adds 2.5 ('+before+' \u2192 '+(await ov(a)).o+')');
  await pg.fill(bx,'-1'); await pg.dispatchEvent(bx,'change'); await pg.waitForTimeout(300);
  ok((await ov(a)).o===Math.max(0,before-1),'a bonus of -1 takes 1 off ('+(await ov(a)).o+')');
  await pg.fill(bx,''); await pg.dispatchEvent(bx,'change'); await pg.waitForTimeout(300);
  ok((await ov(a)).o===before&&!('bo' in (await T(id=>window.__DATA.roster[id],a))),'clearing the box removes the bonus');}
else ok(false,'bonus box found on the Award list');
// 4 the cap on overall points (Totals)
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(200);
const hi=await T(()=>{const t=window.__T.totalsX(); return Math.max(...window.__T.students().map(s=>{const x=t[s.id]||{}; return window.__T.overall(s,x.sum,x.used);}));});
await pg.fill('#cap','5'); await pg.click('#savecap'); await pg.waitForTimeout(300);
const capOk=await T(()=>{const t=window.__T.totalsX(); return window.__T.students().every(s=>{const x=t[s.id]||{}; return window.__T.overall(s,x.sum,x.used)<=5;});});
ok(capOk&&hi>5,'a cap of 5 limits every overall to 5 (highest was '+hi+')');
await pg.fill('#cap','0'); await pg.click('#savecap'); await pg.waitForTimeout(300);
ok((await T(()=>{const t=window.__T.totalsX(); return Math.max(...window.__T.students().map(s=>{const x=t[s.id]||{}; return window.__T.overall(s,x.sum,x.used);}));}))===hi,'0 removes the cap');
// 5 the Totals CSV matches the app
await T(()=>{window.__files={};}); await pg.click('#dlcsv'); await pg.waitForTimeout(400);
const csv=await T(()=>{const k=Object.keys(window.__files||{}).find(n=>/\.csv$/.test(n)); return k?window.__files[k]:'';});
const lines=csv.trim().split('\n'), head=lines[0].split(','), n=await T(()=>window.__T.students().length);
ok(lines.length===n+1,'the CSV has a row for every student ('+(lines.length-1)+' of '+n+')');
const iO=head.indexOf('Overall'), iId=head.indexOf('No'), iP=head.indexOf('Prelim grade');
const row=lines.slice(1).map(l=>l.match(/("([^"]|"")*"|[^,]*)/g).filter((x,i,a)=>i%2===0)).find(r=>r[iId]===a);
const g=await T(id=>{const s=window.__T.students().find(x=>x.id===id); const g=window.__T.gradeOf(s,'p'); return g.r===null?'':window.__T.fmtR(g.r)+(g.full?'':' (so far)');},a);
ok(row&&Number(row[iO])===(await ov(a)).o,'overall in the CSV = the app ('+(row&&row[iO])+')');
ok(row&&row[iP]===g,'Prelim grade in the CSV = the app ('+(row&&row[iP])+' / '+g+')');
// 6 a stamp worth 2 score points (Grading) is saved and shown
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="grading"]'); await pg.waitForTimeout(200);
if(await pg.$('#strate')){await pg.fill('#strate','2'); await pg.dispatchEvent('#strate','change'); await pg.waitForTimeout(300);
  ok((await T(()=>window.__T.cfg().stRate))===2&&/stamp points = 1 score point/.test(await pg.textContent('#stratel')),'stamp value saved: 2 stamp points = 1 score point');
  await pg.fill('#strate','0'); await pg.dispatchEvent('#strate','change'); await pg.waitForTimeout(300);
  ok((await T(()=>window.__T.cfg().stRate))===2&&/above 0/.test(await pg.textContent('#toast')),'0 is refused');}
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
