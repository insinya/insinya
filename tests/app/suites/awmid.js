// v84: the stamp-record move happening while the teacher is working. The move is started at a chosen moment
// (never by its own timer), with a student's record open. Afterwards every grade and stamp total must be exactly
// as before, the record still open, and taps still work. Then a copy that does not match: nothing may be deleted.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch();
const open=async()=>{const pg=await b.newPage({viewport:{width:430,height:900}}); pg.__errs=[]; pg.on('pageerror',e=>pg.__errs.push(e.message.slice(0,200)));
  await pg.addInitScript(()=>{window.__awDelay=2000000000;});   // the move never starts by itself here
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500); return pg;};
const snap=pg=>pg.evaluate(()=>{const T=window.__T, g={}, st={}, t=T.totals();
  T.students().forEach(s=>{g[s.id]=['p','m','s','f',''].map(x=>JSON.stringify(T.gradeOf(s,x||null)));});
  Object.keys(t).forEach(k=>{st[k]=[t[k].n,Math.round(t[k].sum*100)/100,Math.round(t[k].used*100)/100,t[k].list.length];});
  return {g:JSON.stringify(g),st:JSON.stringify(st),n:T.students().length};});
const counts=pg=>pg.evaluate(()=>{const D=window.__DATA; let e=0; Object.values(D.awd||{}).forEach(x=>e+=Object.keys(x.e||{}).length); return {leg:Object.keys(D.awards||{}).length,day:e};});
const notes=pg=>pg.evaluate(()=>[...document.querySelectorAll('tr.ttopen + tr .cinote')].map(n=>n.getAttribute('data-cin')+':'+n.textContent.replace(/\s+/g,' ')).join('|'));
const toast=pg=>pg.evaluate(()=>{const t=document.getElementById('toast'); return t?t.textContent:'';});

// ---- 1. the move while a student's record is open
let pg=await open();
const c0=await counts(pg), s0=await snap(pg);
ok(c0.leg>0,'the test data starts with '+c0.leg+' old stamp records waiting to be moved');
await pg.waitForTimeout(3000);
ok((await counts(pg)).leg===c0.leg,'the move does not start by itself here (it waits to be started)');
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(200);
await pg.click('[data-term="s"]'); await pg.waitForTimeout(200);
await pg.click('table.tt tr.clk[data-ex="s01"]'); await pg.waitForTimeout(200);
const n0=await notes(pg);
const rowTxt=async()=>pg.evaluate(()=>{const r=document.querySelector('tr.ttopen[data-ex="s01"]'); return r?(r.textContent+'||'+r.nextElementSibling.textContent).replace(/\s+/g,' '):'';});
const r0=await rowTxt(); ok(r0.length>20,'a student\'s record is open');
const moved=await pg.evaluate(()=>window.__T.awMigrate(true)); await pg.waitForTimeout(400);
const c1=await counts(pg), s1=await snap(pg);
ok(moved===c0.leg,'all '+c0.leg+' old records were moved (result '+moved+')');
ok(c1.leg===0&&c1.day===c0.leg,'none left in the old form, all '+c1.day+' now in day records');
ok(s1.g===s0.g,'every grade of all '+s0.n+' students, each term and the whole semester, is exactly the same');
ok(s1.st===s0.st,'every student\'s stamps, points and used points are exactly the same');
ok(await rowTxt()===r0&&await notes(pg)===n0,'the same student\'s record is still open, showing exactly the same');
ok(/Moved \d+ stamp records/.test(await toast(pg))&&/totals were checked/.test(await toast(pg)),'a message says the records were moved and the totals checked');
// the next taps work the first time: each found and tapped at once, no waiting or second try
let h=await pg.$('table.tt tr.clk[data-ex="s01"]'); await h.click(); await pg.waitForTimeout(150);
ok(!(await pg.$('tr.ttopen')),'the next tap works: tapping the student closes his record');
h=await pg.$('table.tt tr.clk[data-ex="s02"]'); await h.click(); await pg.waitForTimeout(150);
ok(!!(await pg.$('tr.ttopen[data-ex="s02"]')),'and tapping another student opens hers');
ok(pg.__errs.length===0,'no page errors'+(pg.__errs.length?': '+pg.__errs.join(' | '):''));
await pg.close();

// ---- 2. a copy that does not match: the move must stop and delete nothing
pg=await open();
const d0=await counts(pg), e0=await snap(pg);
await pg.evaluate(()=>{const raw=window.__FDB.raw, m=raw.merge; let done=false;
  raw.merge=function(c,id,o){if(c==='awd'&&!done&&o&&o.e){const k=Object.keys(o.e)[0]; if(k){o=JSON.parse(JSON.stringify(o)); o.e[k].pts=Number(o.e[k].pts)+1; done=true;}} return m.call(this,c,id,o);};});
const r2=await pg.evaluate(()=>window.__T.awMigrate(true)); await pg.waitForTimeout(400);
const d1=await counts(pg), e1=await snap(pg);
ok(r2===null,'the move stops when one copied record does not match');
ok(d1.leg===d0.leg,'not one old record was deleted ('+d1.leg+' of '+d0.leg+' still there)');
ok(e1.st===e0.st&&e1.g===e0.g,'every stamp total and grade is still exactly as before (the old records still count)');
ok(/not moved: the check found a difference, so the old records were kept and still count. Nothing was lost, and Insinya will check again tomorrow/.test(await toast(pg)),'a message says the records were not moved, the old ones still count, nothing was lost, and it checks again tomorrow');
await pg.evaluate(()=>window.__T.awMigrate(false)); await pg.waitForTimeout(300);
ok((await counts(pg)).leg===d0.leg,'and it does not try again on its own straight away');
ok(pg.__errs.length===0,'no page errors'+(pg.__errs.length?': '+pg.__errs.join(' | '):''));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
