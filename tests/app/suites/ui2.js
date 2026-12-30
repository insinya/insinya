// The rest: automatic copies (taken on opening, only the newest N kept, other copies untouched); roll call's
// smaller buttons; absence-warning wording; Totals and Board search; the backup reminder; the publish changes list.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:430,height:950}}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept('Fever').catch(()=>{}));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
// ---- automatic copies: keep 2; a manual copy exists; open the app on 3 different days
await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
await pg.click('#snapnow'); await pg.waitForTimeout(1500);
await pg.check('#abk'); await pg.waitForTimeout(200); await pg.fill('#abkeep','2'); await pg.dispatchEvent('#abkeep','change'); await pg.waitForTimeout(300);
ok((await T(()=>window.__T.cfg().abk))===1&&(await T(()=>window.__T.cfg().abkeep))===2,'automatic copies on, keep 2');
for(let d=1;d<=3;d++){await T(()=>window.__FDB.raw.merge('config','f',{snapAt:Date.now()-3*86400000})); await T(()=>window.__T.snapAutoAgain&&window.__T.snapAutoAgain()); await pg.waitForTimeout(1500);}
const kinds=await T(()=>Object.values(window.__DATA.snapmeta||{}).map(m=>m.kind));
console.log('   copies: '+JSON.stringify(kinds));
ok(kinds.filter(k=>k==='auto').length===2,'only the newest 2 automatic copies are kept ('+kinds.filter(k=>k==='auto').length+')');
ok(kinds.filter(k=>k!=='auto').length===1,'the copy saved by hand is untouched');
// ---- roll call: switch views, all present, clear, skip, undo one, excused reason, cancel asks first
await pg.waitForTimeout(2000); for(let i=0;i<10&&!(await pg.$('#rcb'));i++){await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(400);} await pg.selectOption('#rcb','BSIT 1B'); await pg.fill('#rcd','2026-12-11'); await pg.dispatchEvent('#rcd','change'); await pg.waitForTimeout(150);
await pg.click('#rcgo'); await pg.waitForTimeout(200);
const n1=await pg.textContent('.rcname'); await pg.click('#rcskip'); await pg.waitForTimeout(100);
ok((await pg.textContent('.rcname'))!==n1,'Skip moves to the next name without a mark');
await pg.click('#rcend'); await pg.waitForTimeout(150); await pg.click('[data-rcm="list"]'); await pg.waitForTimeout(150); ok(/0 of 11 marked/.test(await pg.textContent('#app')),'from the end of the call, the whole list opens with nothing marked');
await pg.click('#rcallp'); await pg.waitForTimeout(150); ok(/11 of 11 marked · 11 present/.test(await pg.textContent('#app')),'All present');
const one=await pg.$eval('[data-rcs$="|x"]',e=>e.getAttribute('data-rcs').split('|')[0]);
await pg.click(`[data-rcs="${one}|x"]`); await pg.waitForTimeout(150);
ok(/Fever/.test(await pg.textContent('#app')),'excused asks for a reason and shows it');
await pg.click('#rcclear'); await pg.waitForTimeout(150); ok(/0 of 11 marked/.test(await pg.textContent('#app')),'Clear removes every mark');
await pg.click('#rcallp'); await pg.waitForTimeout(100);
await pg.click('#rccancel'); await pg.waitForTimeout(150); ok(/discard these marks/.test(await pg.textContent('#rccancel')),'Cancel with marks asks first');
await pg.click('#rccancel'); await pg.waitForTimeout(200); ok(!(await pg.$('#rcallp'))&&!Object.keys(await T(()=>{const s=window.__T.att()['bsit-1b']; return JSON.parse(JSON.stringify(((s||{}).d||{})['20261211']||{}));})).length,'second tap discards; nothing saved');
// ---- absence warning wording: save and reset
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="grading"]'); await pg.waitForTimeout(300);
const tIn=await pg.$('[data-abw="t"]'); if(tIn){await pg.fill('[data-abw="t"]','4'); await pg.dispatchEvent('[data-abw="t"]','input'); await pg.click('#abwsave'); await pg.waitForTimeout(300);
  ok((await T(()=>window.__T.cfg().absw.t))===4,'warning after 4 absences saved');
  await pg.click('#abwreset'); await pg.waitForTimeout(300); ok((await T(()=>window.__T.cfg().absw.t))===4,'"Use the original wording" keeps the numbers');}
else ok(false,'absence warning settings found');
// ---- Totals and Board search
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(250);
await pg.fill('#tq','bali'); await pg.dispatchEvent('#tq','input'); await pg.waitForTimeout(200);
ok((await pg.$$('#ttab tr.clk')).length===1&&/Balili/.test(await pg.textContent('#ttab')),'Totals search finds one');
await pg.click('.subtabs [data-tab="board"]'); await pg.waitForTimeout(250);
if(await pg.$('#bdq')){await pg.fill('#bdq','santos'); await pg.dispatchEvent('#bdq','input'); await pg.waitForTimeout(200); ok(/Santos/.test(await pg.textContent('#bdbody'))&&!/Balili/.test(await pg.textContent('#bdbody')),'Board search narrows the list');}
// ---- backup reminder snooze; publish changes list
await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(200);
if(await pg.$('#bksnz')){await pg.click('#bksnz'); await pg.waitForTimeout(200); ok(!(await pg.$('#bksnz')),'"Remind me tomorrow" hides the backup reminder');}
if(await pg.$('#pubsee')){await pg.click('#pubsee'); await pg.waitForTimeout(200); ok(/Hide changes/.test(await pg.textContent('#pubsee')),'"See changes" opens the list of what students cannot see yet');}
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
