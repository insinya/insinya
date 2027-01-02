// the app already has roll call and participation; then a full workbook comes in, first "use in place", then "add"
const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.route('**/xlsx.full.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}));
await pg.goto('file://'+D+'preview.html?terms'); await pg.waitForTimeout(1500);
const who=()=>pg.evaluate(()=>{const T=window.__T, s=T.students().find(x=>x.name.startsWith('Dela Cruz')); const c=T.gradeOf(s,'p').c; return {o:[c.o.got,c.o.max],at:[c.at.got,c.at.max]};});
const before=await who(); console.log('app only',JSON.stringify(before)); ok(before.at[1]>0,'the app has its own attendance for Prelim');
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300);
ok(await pg.isChecked('input[name=cimode][value=rep]'),'"use the workbook\'s totals" is the default');
await pg.setInputFiles('#scf',D+'t56/full_saved.xlsx'); await pg.waitForTimeout(7000);
const msg=await pg.evaluate(()=>document.getElementById('scmsg').innerText); console.log('MSG',msg.slice(0,300));
const rep=await who(); console.log('use in place',JSON.stringify(rep));
ok(rep.o[0]===2&&rep.o[1]===9&&rep.at[0]===3.5&&rep.at[1]===4,'in place: Prelim uses only the workbook totals (2/9, 3.5/4)');
ok(/All \d+ term grades match the class record/.test(msg),'every grade matches the workbook');
// the student's panel shows them
await pg.click('.tabs [data-tab="totals"]').catch(()=>{}); await pg.waitForTimeout(200);
const tiles=await pg.evaluate(()=>{const T=window.__T; return typeof T.oaOf==='function'?JSON.stringify(T.oaOf(T.students().find(x=>x.name.startsWith('Dela Cruz')),'p')):'';}); console.log('oaOf',tiles);
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300);
ok(/used in place of what the app recorded/.test(await pg.textContent('#app')),'says the totals are used in place');
await pg.click('#cisw'); await pg.waitForTimeout(500);
const add=await who(); console.log('added',JSON.stringify(add));
ok(add.o[1]>9&&add.at[1]===before.at[1]+4&&add.at[0]===Math.round((before.at[0]+3.5)*100)/100,'add: the app\'s days plus the workbook totals');
ok(/added to what the app recorded/.test(await pg.textContent('#app')),'switch works and says so');
console.log('errors',errs.join('\n')||'none'); console.log(fails?'FAILS '+fails:'ALL PASS'); await b.close();})();
