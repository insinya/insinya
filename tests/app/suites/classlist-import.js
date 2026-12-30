// Class list: adding students from a registrar grade sheet (new block), a student already in another block,
// typing names, editing a student, block change on a date, drop, delete with its Undo.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const OBS=process.env.OBS;
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); r.abort();});
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a); const R=()=>T(()=>JSON.parse(JSON.stringify(window.__DATA.roster)));
const bySch=async sch=>{const r=await R(); const k=Object.keys(r).find(k=>r[k].sch===sch); return k?Object.assign({id:k},r[k]):null;};
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]'); await pg.waitForTimeout(300);
const n0=Object.keys(await R()).length;
// 1 a grade sheet file for a new block
await pg.setInputFiles('#rgf',D+'t60/BSIT 2C.xlsx'); await pg.waitForTimeout(2500);
const pvt=(await pg.textContent('#app')).replace(/\s+/g,' ');
ok(/CMC 102/.test(pvt)&&/TTH 1:00-2:30 PM/.test(pvt),'the preview shows the subject and schedule read from the file');
console.log('   preview: '+(pvt.match(/\d+ students? · [^A]*Add \d+ students?/)||[''])[0]);
ok(/4 new/.test(pvt)&&/will move from today: Dela Cruz, Juan Miguel \(BSIT 1A \u2192 BSIT 2C\)/.test(pvt)&&/Add 4 students and move 1/.test(pvt),'the preview says 4 are new and Dela Cruz would move from BSIT 1A, before anything changes');
await pg.click('#pvadd'); await pg.waitForTimeout(1500);
const r1=await R(); const n1=Object.keys(r1).length;
ok(n1===n0+4,'4 new students added, the existing one not duplicated ('+n0+' \u2192 '+n1+')');
const reyes=await bySch('25-099101'), lim=await bySch('25-099103'), dp=await bySch('25-099104');
ok(reyes&&reyes.blk==='BSIT 2C'&&reyes.name==='Reyes, Jose Paolo'&&reyes.sex==='M'&&reyes.mi==='D'&&reyes.cy==='BSIT-2','Reyes: block, name, male, middle initial, course & year ('+JSON.stringify(reyes).slice(0,120)+')');
ok(lim&&lim.sex==='F'&&dp&&/Dela Pe\u00f1a, Ma\. Luisa/i.test(dp.name),'female set; "Dela Pe\u00f1a, Ma. Luisa" kept as written ('+(dp&&dp.name)+')');
const dc=await bySch('25-010234');
const hist=await T(id=>{const s=window.__T.students().find(x=>x.id===id); return [window.__T.blkOnId(id,s.blk,20261210),window.__T.blkOnId(id,s.blk,window.__T.ymdToday())];},dc.id);
ok(hist[0]==='BSIT 1A'&&hist[1]==='BSIT 2C','Dela Cruz was in BSIT 1A before today and is in BSIT 2C from today ('+hist.join(' \u2192 ')+')');
const ci=await T(()=>JSON.stringify(window.__T.cfg().ci||{}));
ok(/CMC 102/.test(ci)&&/CL2/.test(ci),'the class details went into Setup \u2192 Classes');
// 2 typing names into a block
await pg.fill('#rn','25-099201 | Uy, Kevin\nTan, Grace'); await pg.fill('#rb','BSIT 2C'); await pg.click('#addn'); await pg.waitForTimeout(1500);
const uy=await bySch('25-099201'); const tan=Object.values(await R()).find(x=>/Tan, Grace/.test(x.name));
ok(uy&&uy.name==='Uy, Kevin'&&uy.blk==='BSIT 2C'&&tan&&tan.blk==='BSIT 2C','typed names added to BSIT 2C ('+(uy&&uy.blk)+', '+(tan&&tan.blk)+')');
await pg.fill('#rn','Tan, Grace'); await pg.fill('#rb','BSIT 2C'); await pg.click('#addn'); await pg.waitForTimeout(1200);
ok(Object.values(await R()).filter(x=>/Tan, Grace/.test(x.name)).length===1,'the same name again in the same block is skipped');
// 3 a file with no students: the message stays on screen
await pg.setInputFiles('#rgf',D+'t60/empty.xlsx'); await pg.waitForTimeout(2500);
await T(()=>window.__FDB.raw.merge('config','zz',{t:Date.now()})); await pg.waitForTimeout(300);
ok(/No students found/.test(await pg.textContent('#pvmsg'))&&await pg.isVisible('#pvmsg'),'"No students found" stays on screen after the app refreshes');
// 4 delete a student for good (asks first); a student added later never takes over their number or old scores
const last=Object.keys(await R()).sort((x,y)=>Number(x.slice(1))-Number(y.slice(1))).pop();
await T(id=>window.__FDB.raw.merge('gbs','q1',{s:{[id]:19}}),last); await pg.waitForTimeout(150);
await pg.click(`[data-rman="${last}"]`).catch(()=>{}); await pg.waitForTimeout(200);
const del=await pg.$(`[data-rdel="${last}"]`); ok(!!del,'Manage offers Delete');
if(del){await del.click(); await pg.waitForTimeout(150); ok(!!(await R())[last],'first tap only asks');
  await pg.click(`[data-rdel="${last}"]`); await pg.waitForTimeout(400); ok(!(await R())[last],'second tap deletes '+last);}
await pg.fill('#rn','Newcomer, Test'); await pg.fill('#rb','BSIT 2C'); await pg.click('#addn'); await pg.waitForTimeout(1500);
const nc=Object.entries(await R()).find(([k,v])=>/Newcomer, Test/.test(v.name));
ok(nc&&nc[0]!==last,'the next new student gets a new number ('+(nc&&nc[0])+', deleted was '+last+')');
ok(nc&&(await T(id=>{const v=(window.__DATA.gbs.q1.s||{})[id]; return v===undefined;},nc[0])),'and none of the deleted student\'s scores');
// 5 a registrar grade sheet of 40 (made up, "Sample BSIT Block3.xlsx"): cancel first, then add
await pg.setInputFiles('#rgf',D+'t60/Sample BSIT Block3.xlsx'); await pg.waitForTimeout(2500);
const rt=(await pg.textContent('#app')).replace(/\s+/g,' ');
ok(/40 students · 23 male · 17 female/.test(rt)&&/TTH 01:00 PM - 02:30 PM/.test(rt),'a 40-student grade sheet: 40 students, 23 male, 17 female, TTH 1:00-2:30 PM');
await pg.click('#pvclr'); await pg.waitForTimeout(200);
ok(!(await pg.isVisible('#pvmsg'))&&!(await pg.$('#pvadd')),'Cancel clears the preview, no leftover message');
await pg.setInputFiles('#rgf',D+'t60/Sample BSIT Block3.xlsx'); await pg.waitForTimeout(2500);
const nb=await R(); const k0=Object.keys(nb).length; await pg.click('#pvadd'); await pg.waitForTimeout(4000);
const r5=await R(), added=Object.values(r5).filter(x=>x.blk==='BSIT Block 3');
ok(added.length===40&&Object.keys(r5).length===k0+40,'all 40 added to the block "BSIT Block 3" (named from the file)');
ok(added.every(x=>/^\d{2}-\d{4,7}$/.test(x.sch)&&/^[^,]+, .+/.test(x.name)&&(x.sex==='M'||x.sex==='F')),'every one has a school ID, "Last, First" name and male/female');
ok(added.filter(x=>x.sex==='M').length===23&&added.filter(x=>x.sex==='F').length===17,'23 male and 17 female, as in the file');
console.log('   e.g. '+added.slice(0,3).map(x=>x.name+' '+x.sch+(x.mi?' '+x.mi+'.':'')+(x.cy?' '+x.cy:'')).join(' | '));
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
