const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W;
const GRP={classes:'@setup',totals:'@totalsg',terms:'@setup',grading:'@setup',import:'@setup'};
async function go(pg,t){ if(GRP[t]){await pg.click(`.tabs [data-tab="${GRP[t]}"]`); await pg.waitForTimeout(80); await pg.click(`.subtabs [data-tab="${t}"]`);} else await pg.click(`.tabs [data-tab="${t}"]`); await pg.waitForTimeout(200);}
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:390,height:1000}});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.route('**/xlsx.full.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}));
await pg.route('**/jszip.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
await pg.goto('file://'+D+'preview.html?terms'); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
// --- add a quiz
await go(pg,'scores'); await pg.click('[data-gbt="p"]');
await pg.click('[data-gba="q"]'); await pg.fill('#gfn','Quiz 1'); await pg.fill('#gfm','20'); await pg.click('#gfsave'); await pg.waitForTimeout(200);
let d=await DATA(); const qid=Object.keys(d.gbi||{})[0];
ok(qid&&d.gbi[qid].mx===20&&d.gbi[qid].t==='p'&&d.gbi[qid].b.length===0,'quiz created for every block, Prelim, out of 20');
ok(await pg.$('[data-gs]')!==null,'score sheet opens after adding');
// type scores with Enter
const ins=await pg.$$('[data-gs]'); await ins[0].fill('18'); await ins[0].press('Enter'); await pg.waitForTimeout(150);
ok(await pg.evaluate(()=>document.activeElement.getAttribute('data-gi'))==='1','Enter moves to the next name');
await pg.keyboard.type('25'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(150);
d=await DATA(); const sids=await pg.evaluate(()=>[...document.querySelectorAll('[data-gs]')].map(e=>e.getAttribute('data-gs')));
ok(d.gbs[qid].s[sids[0]]===18,'first score saved');
ok(d.gbs[qid].s[sids[1]]===undefined,'25 out of 20 refused');
ok(await pg.evaluate(()=>document.querySelector('[data-gi="1"]').classList.contains('bad')),'refused box marked');
await pg.fill('[data-gi="1"]','12.5'); await pg.press('[data-gi="1"]','Enter'); await pg.waitForTimeout(150);
d=await DATA(); ok(d.gbs[qid].s[sids[1]]===12.5,'decimal score saved');
await pg.fill('[data-gi="0"]',''); await pg.press('[data-gi="0"]','Enter'); await pg.waitForTimeout(150);
d=await DATA(); ok(!(sids[0] in d.gbs[qid].s),'emptied box removes the score');
// paste
await pg.fill('#gbpaste','15\n\nAbc\t17\n'); await pg.click('#gbpgo'); await pg.waitForTimeout(150);
d=await DATA(); ok(d.gbs[qid].s[sids[1]]===12.5,'invalid paste line stops everything');
await pg.fill('#gbpaste','15\n\nName\t17\n20'); await pg.click('#gbpgo'); await pg.waitForTimeout(150);
d=await DATA(); ok(d.gbs[qid].s[sids[0]]===15&&d.gbs[qid].s[sids[1]]===12.5&&d.gbs[qid].s[sids[2]]===17&&d.gbs[qid].s[sids[3]]===20,'paste fills in order, empty line keeps');
// another device writes a different student at the same time: both kept
await pg.evaluate(s=>window.__FDB.raw.merge('gbs',Object.keys(window.__DATA.gbi)[0],{s:{[s]:9}}),sids[5]);
await pg.waitForTimeout(100); d=await DATA(); ok(d.gbs[qid].s[sids[5]]===9&&d.gbs[qid].s[sids[0]]===15,'scores from two devices both kept');
// edit max below a score refused
await pg.click('#gbedit'); await pg.fill('#gfm','10'); await pg.click('#gfsave'); await pg.waitForTimeout(100);
d=await DATA(); ok(d.gbi[qid].mx===20,'cannot lower highest possible under an entered score');
await pg.fill('#gfm','30'); await pg.click('#gfsave'); await pg.waitForTimeout(150); d=await DATA(); ok(d.gbi[qid].mx===30,'edit saved');
// exam limit
await pg.click('#gbback'); await pg.click('[data-gba="e"]'); await pg.fill('#gfm','50'); await pg.click('#gfsave'); await pg.waitForTimeout(150);
await pg.click('#gbback'); ok(await pg.$eval('[data-gba="e"]',e=>e.disabled),'only one major exam per term');
// delete and undo
await pg.click(`[data-gbo="${qid}"]`); await pg.click('#gbdel'); await pg.click('#gbdel'); await pg.waitForTimeout(150);
d=await DATA(); ok(!d.gbi[qid],'quiz deleted');
await pg.click('#toast button'); await pg.waitForTimeout(200); d=await DATA(); ok(d.gbi[qid]&&d.gbs[qid].s[sids[0]]===15,'undo brings back the quiz and scores');
// log
await pg.evaluate(()=>{}); 
// --- roll call on att2
await go(pg,'roll'); await pg.fill('#rcd','2026-12-16'); await pg.dispatchEvent('#rcd','change'); await pg.click('#rcallgo'); await pg.waitForTimeout(200);
await pg.click('[data-rcs$="|a"]'); await pg.click('#rcreview'); await pg.click('#rcsave'); await pg.waitForTimeout(200);
d=await DATA(); const day=d.att2['bsit-1a']&&d.att2['bsit-1a'].d['20261216'];
ok(day&&Object.values(day).filter(x=>x==='a').length===1&&Object.keys(day).length===13,'roll call saved per student in att2');
ok(!d.attday['20261216_bsit-1a'],'old per-day record no longer written');
// open and change
await pg.click('[data-rce="BSIT 1A|20261216"]'); await pg.waitForTimeout(150);
await pg.click('[data-rcs$="|l"]'); await pg.click('#rcreview'); await pg.click('#rcsave'); await pg.waitForTimeout(200);
d=await DATA(); ok(Object.values(d.att2['bsit-1a'].d['20261216']).filter(x=>x==='l').length===1,'edited day saved');
await pg.click('[data-rcx="BSIT 1A|20261216"]'); await pg.click('[data-rcx="BSIT 1A|20261216"]'); await pg.waitForTimeout(150);
d=await DATA(); ok(!d.att2['bsit-1a'].d['20261216'],'day deleted');
ok(Object.keys(d.att2['bsit-1a'].d).length===10,'earlier migrated days untouched');
// --- term attendance counts
const c=await pg.evaluate(()=>{const s=window.__T.students()[0]; return [window.__T.attOf(s.id,s.blk,'p'),window.__T.attOf(s.id,s.blk,'m'),window.__T.attOf(s.id,s.blk)];});
const sum=o=>o.p+o.l+o.x+o.a; ok(sum(c[0])===4&&sum(c[1])===5&&sum(c[2])===10,'roll call split by term dates (4 prelim, 5 midterm, 10 all)');
// --- settings from two devices
await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{cap:7}));
await go(pg,'grading'); if(!await pg.isVisible('input[name=gpu][value=d]'))await pg.click('details.fold:has(input[name=gpu]) > summary'); await pg.check('input[name=gpu][value=b]'); await pg.waitForTimeout(150);
d=await DATA(); ok(d.config.f.cap===7&&d.config.f.gpu==='b'&&d.config.f.terms.m===20261205,'settings changed on two devices both kept');
// term dates validation
await go(pg,'terms'); await pg.fill('#ts_m','2026-12-20'); await pg.dispatchEvent('#ts_m','change'); await pg.click('#tssave'); await pg.waitForTimeout(100);
d=await DATA(); ok(d.config.f.terms.m===20261205,'out of order term dates refused');
// --- publish body includes grades
await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{sv:{p:1,m:1,x:1},subj:'IT 101'}));
// --- Excel seed
await go(pg,'scores'); await pg.setInputFiles('#scf',D+'gt_out.xlsx'); 
for(let i=0;i<40;i++){await pg.waitForTimeout(250); const t=await pg.evaluate(()=>{const e=document.getElementById('scmsg');return e&&e.style.display!=='none'?e.textContent:'';}); if(/Copied|Could not/.test(t)){console.log('   seed:',t.slice(0,200));break;}}
d=await DATA(); const items=Object.values(d.gbi); ok(items.filter(i=>i.t==='f').length>=4,'Excel import made score sheets for other terms');
ok(items.filter(i=>i.t==='p'&&i.c==='q').length===2,'Prelim quiz columns matched to existing sheet + new one');
console.log('page errors:',errs.length?errs:'none'); console.log('FAILS',fails);
await b.close();})();
