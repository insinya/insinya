// workbook in -> class record out -> that file in on a fresh copy: the grades must match
const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const MODE=process.argv[2]||'rep';
(async()=>{const b=await chromium.launch();
const open=async()=>{const pg=await b.newPage({viewport:{width:430,height:900}}); pg.errs=[]; pg.on('pageerror',e=>pg.errs.push(e.stack.slice(0,300)));
 await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
 await pg.route('**/jszip.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
 await pg.route('**/xlsx.full.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}));
 await pg.goto('file://'+D+'preview.html?terms&fresh&noatt'); await pg.waitForTimeout(1500); return pg;};
const grades=pg=>pg.evaluate(()=>{const T=window.__T; const o={}; T.students().forEach(s=>{o[s.name]=['p','m','s','f'].map(t=>T.gradeOf(s,t).r);}); return o;});
const bring=async(pg,file)=>{await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); await pg.check(`input[name=cimode][value=${MODE}]`); await pg.setInputFiles('#scf',file); await pg.waitForTimeout(7000); return pg.evaluate(()=>document.getElementById('scmsg').innerText);};
const A=await open(); console.log('A:',(await bring(A,D+'t56/full_saved.xlsx')).replace(/\n/g,' ').slice(0,200));
const gA=await grades(A);
await A.evaluate(()=>{const F=window.__FDB,R=window.__T.roster(); Object.keys(R).forEach((sid,i)=>{const r=Object.assign({},R[sid]); r.sex=i%3===0?'F':'M'; F.doc('roster/'+sid).set(r);});}); await A.waitForTimeout(300);
// write the class record from A
await A.click('.tabs [data-tab="@setup"]'); await A.click('.subtabs [data-tab="classes"]'); await A.waitForTimeout(200);
await A.setInputFiles('#tplf',D+'tpl_blank.xlsx'); for(let i=0;i<60&&!/Stored\./.test(await A.evaluate(()=>{const e=document.getElementById('recmsg')||document.getElementById('tplmsg');return e?e.textContent:document.body.innerText.match(/Stored\./)?'Stored.':''}));i++)await A.waitForTimeout(250);
await A.click('.tabs [data-tab="@totalsg"]'); await A.click('.subtabs [data-tab="recs"]'); await A.waitForTimeout(200);
await A.evaluate(()=>{window.__b64=null;}); await A.click('#recx'); for(let i=0;i<120&&!(await A.evaluate(()=>window.__b64));i++)await A.waitForTimeout(250);
const named=await A.evaluate(()=>{const T=window.__T; return T.recNotes?T.recNotes(T.recClasses()).diff.map(d=>d.n):[];});   // v87: grades the file cannot work out are named for hand correction
const rmsg=await A.textContent('#recmsg'); console.log('record:',rmsg.slice(0,160)); ok(/read back exactly/.test(rmsg),'class record written and read back exactly');
fs.writeFileSync('/tmp/round_out.xlsx',Buffer.from(await A.evaluate(()=>window.__b64),'base64'));
// bring that file into a fresh copy
const B=await open(); const bm=await bring(B,'/tmp/round_out.xlsx'); console.log('B:',bm.replace(/\n/g,' ').slice(0,300));
const gB=await grades(B);
const diff=Object.keys(gA).filter(n=>!named.includes(n)&&JSON.stringify(gA[n])!==JSON.stringify(gB[n])).map(n=>n+' '+JSON.stringify(gA[n])+' vs '+JSON.stringify(gB[n]));
ok(!diff.length,'every term grade the same after the round trip'+(named.length?' (except '+named.join(', ')+', named for hand correction)':'')+(diff.length?': '+diff.slice(0,4).join('; '):''));
ok(!A.errs.length&&!B.errs.length,'no page errors '+A.errs.concat(B.errs).slice(0,2));
console.log(fails?'FAILS '+fails:'ALL PASS'); await b.close();})();
