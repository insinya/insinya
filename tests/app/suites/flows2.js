const {chromium}=require('playwright');
const D=require('../lib').W;
const GRP={classes:'@setup',totals:'@totalsg',terms:'@setup'};
async function go(pg,t){ if(GRP[t]){await pg.click(`.tabs [data-tab="${GRP[t]}"]`); await pg.waitForTimeout(80); await pg.click(`.subtabs [data-tab="${t}"]`);} else await pg.click(`.tabs [data-tab="${t}"]`); await pg.waitForTimeout(200);}
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:390,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
// ---- scan to score
await go(pg,'scores'); await pg.click('[data-gbt="p"]'); await pg.click('[data-gbo="q1"]');
await pg.click('[data-gbhw="s"]').catch(()=>{}); await pg.waitForTimeout(150); await pg.click('#gbscan'); await pg.waitForTimeout(300);
ok(await pg.evaluate(()=>document.getElementById('scanov').classList.contains('score')),'scanner opens in scoring mode');
const sid=await pg.evaluate(()=>window.__T.students()[15].id);  // a BSIT 1B student: quiz 1 is for every block
const card=await pg.evaluate(id=>'TMC card #'+id,sid);
await pg.evaluate(c=>window.__T.scHandle(c),card); await pg.waitForTimeout(100);
ok(await pg.$('#scanov [data-kp="ok"]')!==null,'card scan shows the keypad');
await pg.click('[data-kp="1"]'); await pg.click('[data-kp="7"]'); await pg.click('[data-kp="."]'); await pg.click('[data-kp="5"]'); await pg.click('[data-kp="ok"]'); await pg.waitForTimeout(100);
let d=await DATA(); ok(d.gbs.q1.s[sid]===17.5,'keypad score saved (17.5) for a student of another block');
await pg.evaluate(c=>{window.__T.scHandle(c+'x');},card); // different text so not deduped; not a card -> bad
const sid2=await pg.evaluate(()=>window.__T.students()[2].id);
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id),sid2); await pg.waitForTimeout(50);
await pg.keyboard.type('99'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(80);
d=await DATA(); ok(d.gbs.q1.s[sid2]!==99,'over the highest possible refused in scan mode');
await pg.keyboard.press('Backspace'); await pg.keyboard.press('Backspace'); await pg.keyboard.type('20'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(80);
d=await DATA(); ok(d.gbs.q1.s[sid2]===20,'physical keyboard works in scan mode');
// item only for BSIT 1A: scanning a 1B student refused
await pg.click('#scx'); await pg.click('#gbback'); await pg.click('[data-gbo="q2"]'); await pg.click('[data-gbhw="s"]').catch(()=>{}); await pg.waitForTimeout(150); await pg.click('#gbscan'); await pg.waitForTimeout(400);
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id),sid); await pg.waitForTimeout(80);
ok(/not given/.test(await pg.textContent('#scres')),'a student whose block did not take it is refused');
await pg.click('#scx');
// participation scanner still counts participation
await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(150);
const so=await pg.$('#scopen'); if(so){await so.click(); await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>!document.getElementById('scanov').classList.contains('score')),'Scan tab still opens the participation scanner');
  await pg.click('#scx');}
// ---- sheet search across blocks, blank filter, zero
await go(pg,'scores'); if(await pg.$('#gbback'))await pg.click('#gbback'); await pg.click('[data-gbo="q1"]');
const nm=await pg.evaluate(id=>window.__T.roster()[id].name.split(',')[0],sid);
await pg.fill('#gbq',nm.toLowerCase()); await pg.waitForTimeout(150);
ok(await pg.evaluate(id=>!!document.getElementById('gs_'+id),sid),'find shows a student from another block');
await pg.fill('#gbq',''); await pg.waitForTimeout(100);
await pg.check('#gbblank'); await pg.waitForTimeout(100);
const blanks=await pg.$$eval('[data-gs]',e=>e.length);
ok(blanks>0&&await pg.$$eval('[data-gs]',e=>e.every(x=>x.value==='')),'only-blank filter shows blanks ('+blanks+')');
await pg.fill('#gbsv','0'); await pg.dispatchEvent('#gbsv','input'); await pg.selectOption('#gbsw','b').catch(()=>{}); await pg.click('#gbsgo'); await pg.waitForTimeout(150);
ok(await pg.$$eval('[data-gs]',e=>e.length)===0,'give 0 fills the blanks');
// ---- jump from a student's record to a score
await go(pg,'totals'); await pg.click('[data-term="p"]'); await pg.click('tr.clk'); await pg.waitForTimeout(150);
await pg.evaluate(()=>document.querySelectorAll('details.rsec').forEach(d=>{d.open=true;})); const ch=await pg.$('[data-gbj]'); ok(!!ch,'score chips in the student record'); await ch.click(); await pg.waitForTimeout(200);
ok(await pg.evaluate(()=>document.activeElement&&document.activeElement.hasAttribute('data-gs')),'tapping a chip opens the sheet on that student');
// ---- second subject for BSIT 1B only
await go(pg,'classes'); if(!await pg.isVisible('#sjadd'))await pg.click('details.fold:has(#sjadd) > summary'); await pg.click('#sjadd'); await pg.waitForTimeout(100);
const ids=await pg.$$eval('[data-sjn]',e=>e.map(x=>x.getAttribute('data-sjn')));
await pg.fill(`[data-sjn="${ids[0]}"]`,'IT 101'); await pg.fill(`[data-sjn="${ids[1]}"]`,'GE 5');
await pg.uncheck(`[data-sjb="${ids[1]}|BSIT 1A"]`); await pg.waitForTimeout(100);
await pg.click('#sjsave'); await pg.waitForTimeout(150);
d=await DATA(); ok(d.config.f.subjs.length===2&&d.config.f.sblk[ids[1]].join()==='BSIT 1B','subjects saved with blocks');
await go(pg,'scores'); await pg.selectOption('#sjsel',ids[1]); await pg.waitForTimeout(100);
ok(await pg.evaluate(()=>document.querySelector('#app').textContent.indexOf('BSIT 1A')<0),'second subject only lists its block');
await pg.click('[data-gbt="p"]'); await pg.click('[data-gba="q"]'); await pg.fill('#gfm','10'); await pg.click('#gfsave'); await pg.waitForTimeout(100);
d=await DATA(); ok(Object.values(d.gbi).some(i=>i.sj===ids[1]),'new quiz belongs to the second subject');
await pg.evaluate(j=>{const D=window.__DATA,id=Object.keys(D.gbi).find(k=>D.gbi[k].sj===j); window.__T.gbPut(id,window.__T.students()[15].id,'8');},ids[1]); await pg.waitForTimeout(200); /* v103: a quiz counts once somebody has a score */
const g=await pg.evaluate(j=>{const S=window.__T.students(); return [window.__T.gradeOf(S[0],'p',j).no,window.__T.gradeOf(S[15],'p',j).c.q.k,window.__T.gradeOf(S[15],'p','main').c.q.k];},ids[1]);
ok(g[0]===true&&g[1]===1&&g[2]===1,'grades are kept per subject');
await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{sv:{p:1}}));
const pub=await pg.evaluate(()=>{const S=window.__T.students(); return [window.__T.gbPub(S[0]).map(x=>x.c),window.__T.gbPub(S[15]).map(x=>x.c)];});
ok(pub[0].join()==='IT 101'&&pub[1].join()==='IT 101,GE 5','students see each subject they take '+JSON.stringify(pub));
await go(pg,'totals'); ok(!!await pg.$('#sjsel'),'subject choice in Totals');
console.log('page errors:',errs.length?errs:'none'); console.log('FAILS',fails);
await b.close();})();
