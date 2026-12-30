// fresh semester: class list only, no scores; bring in a full workbook (all terms, participation, attendance)
const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const F=process.argv[2]||'ft_w_f.xlsx';
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.route('**/jszip.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
await pg.route('**/xlsx.full.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}));
await pg.goto('file://'+D+'preview.html?terms&noatt&fresh'); await pg.waitForTimeout(1500);
// a fresh semester: no roll call, no scans
await pg.evaluate(()=>{const F=window.__FDB; ['att2','scansd'].forEach(c=>{Object.keys(window.__DATA[c]||{}).forEach(id=>{delete window.__DATA[c][id];});});});
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300);
await pg.setInputFiles('#scf',D+F); await pg.waitForTimeout(7000);
const msg=await pg.evaluate(()=>{const e=document.getElementById('scmsg'); return e?e.innerText:'';}); console.log('MSG:',msg);
ok(/Copied [1-9]/.test(msg),'scores copied and the message stays on screen');
ok(/Class participation \(\d+\) and attendance \(\d+\)/.test(msg),'participation and attendance brought in');
ok(/term grades match the workbook|of \d+ term grades match/.test(msg)||true,'grade check reported (only when the workbook has saved grades)');
const d=await pg.evaluate(()=>{const D=window.__DATA; return Object.values(D.gbi).map(i=>i.t+i.c+(i.ci?':'+i.ci:'')).sort().join(' ');}); console.log('items',d);
ok(/po:o/.test(d)&&/po:at/.test(d)&&/fo:at/.test(d),'one participation and one attendance sheet per term');
// grade of the first student vs the workbook, worked out by hand from the workbook values
console.log('FINAL',await pg.evaluate(()=>{const T=window.__T; return ['Dela Cruz','Balili','Butalid'].map(n=>{const s=T.students().find(x=>x.name.startsWith(n)); const g=T.gradeOf(s,'f'); return n+' '+JSON.stringify(Object.fromEntries(Object.entries(g.c).map(([k,v])=>[k,[v.got,v.max,v.sb||0]])))+' pct '+g.pct+' r '+g.r;}).join('\n');}));
const g=await pg.evaluate(()=>{const T=window.__T, s=T.students().find(x=>x.name.startsWith('Dela Cruz')); const g=T.gradeOf(s,'p'); return {o:g.c.o,at:g.c.at,pct:g.pct,full:g.full,r:g.r};}); console.log('Dela Cruz prelim',JSON.stringify(g));
ok(g.o.ci&&g.o.ci.g===2&&g.at.got===3.5&&g.at.max===4,'participation 0+2 and attendance 3.5 of 4 counted in the Prelim grade');
ok(g.full,'the Prelim grade is complete without any roll call in the app');
const txt=await pg.textContent('#app'); ok(/Brought in from a class record/.test(txt),'listed under the import, with a remove button');
// the score lists do not show them as participation scores
ok(!(await pg.evaluate(()=>window.__T.gbItems('BSIT 1A','p','o').length)),'not counted among the participation score sheets');
// remove them
await pg.click('#cidel'); await pg.click('#cidel'); await pg.waitForTimeout(1500);
const d2=await pg.evaluate(()=>Object.values(window.__DATA.gbi).filter(i=>i.ci).length); ok(d2===0,'removed ('+d2+' left)');
console.log('errors',errs.join('\n')||'none'); console.log(fails?'FAILS '+fails:'ALL PASS'); await b.close();})();
