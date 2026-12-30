// Publishing by itself is on unless the teacher turns it off; the switch remembers "off".
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const cfg=await pg.evaluate(()=>window.__T.cfg().autopub);
ok(cfg===undefined,'a teacher who never touched the setting ('+cfg+')');
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(300);
ok(await pg.isChecked('#autopub'),'"Publish by itself" is on by default');
await pg.uncheck('#autopub'); await pg.waitForTimeout(300);
ok((await pg.evaluate(()=>window.__DATA.config.f.autopub))===0,'turning it off is saved as off');
await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(300);
ok(!(await pg.isChecked('#autopub')),'and stays off');
await pg.click('.subtabs [data-tab="grading"]'); await pg.waitForTimeout(300);
ok(/still count as class participation days/.test(await pg.textContent('#app'))&&!/just not counted while it is off/.test(await pg.textContent('#app')),'card scanning switch says earlier scans still count');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
