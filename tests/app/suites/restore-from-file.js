// Backup: download one, change things, restore the file: every record comes back exactly. A file that is not a
// backup is refused. Term dates: out of order refused, saved dates move work between terms.
// Closing the semester while keeping the class list keeps the students and clears the term's work.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); r.abort();});
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const COLS=['roster','awd','gbi','gbs','gbr','att2','enrol','imports'];
const snap=()=>T(C=>{const o={}; C.forEach(c=>o[c]=JSON.parse(JSON.stringify(window.__DATA[c]||{}))); return o;},COLS);
// some work first so the backup has every kind of record
await T(()=>{const S=window.__T.students(); window.__T.award(S[0].id,3); window.__FDB.raw.merge('att2','bsit-1a',{v:2,blk:'BSIT 1A',d:{'20261211':{[S[0].id]:'l'}},n:{'20261211':{}}});}); await pg.waitForTimeout(500);
const before=await snap();
// ---- 1 download a backup
await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
await T(()=>{window.__b64=null; window.__name='';}); await pg.click('#bkdl'); for(let i=0;i<20&&!(await T(()=>window.__b64));i++)await pg.waitForTimeout(250);
const name=await T(()=>window.__name||''), json=Buffer.from((await T(()=>window.__b64))||'','base64').toString('utf8');
let bk=null; try{bk=JSON.parse(json);}catch(e){}
ok(bk&&bk.app==='stamp-points'&&bk.c&&bk.c.roster&&Object.keys(bk.c.roster).length===Object.keys(before.roster).length,'backup downloaded with every student ('+name+')');
// ---- 2 change things: a score, a roll call, a student removed, a stamp added
const sids=Object.keys(before.roster);
await T(([a,b])=>{const F=window.__FDB; F.raw.merge('gbs','q1',{s:{[a]:0}}); F.raw.merge('att2','bsit-1a',{d:{'20261211':{[a]:'a'}}}); F.doc('roster/'+b).delete(); window.__T.award(a,5);},[sids[0],sids[5]]); await pg.waitForTimeout(600);
const changed=await snap(); ok(JSON.stringify(changed)!==JSON.stringify(before),'the data changed after the backup');
// ---- 3 a file that is not a backup is refused
await pg.setInputFiles('#bkfile',{name:'notes.json',mimeType:'application/json',buffer:Buffer.from('{"hello":1}')}); await pg.waitForTimeout(600);
ok(/not an Insinya backup/.test(await pg.textContent('#toast'))&&!(await pg.$('#bkgo')),'a JSON file that is not a backup is refused');
// ---- 4 restore the backup
await pg.setInputFiles('#bkfile',{name:name,mimeType:'application/json',buffer:Buffer.from(json)}); await pg.waitForTimeout(600);
ok(!!(await pg.$('#bkgo')),'the backup is checked and Restore is offered');
const txt=(await pg.textContent('#app')).replace(/\s+/g,' '); ok(/In the copy\s*Saved now\s*Students/.test(txt),'it says what the backup holds');
await pg.click('#bkgo'); await pg.waitForTimeout(400); if(await pg.$('#bkgo'))await pg.click('#bkgo');
for(let i=0;i<40&&!/Backup restored/.test(await pg.textContent('#toast'));i++)await pg.waitForTimeout(250);
ok(/Backup restored/.test(await pg.textContent('#toast')),'restored');
const after=await snap();
for(const c of COLS){const nz=o=>JSON.stringify(Object.keys(o).sort().reduce((a,k)=>(a[k]=o[k],a),{})); const same=nz(after[c])===nz(before[c]); if(!same&&c==='roster'){const A=after[c],B=before[c]; console.log('   diff:',JSON.stringify(Object.keys(B).filter(k=>JSON.stringify(A[k])!==JSON.stringify(B[k])).map(k=>[k,A[k],B[k]])).slice(0,300));} ok(same,c+' is exactly as in the backup'+(same?'':': '+JSON.stringify(after[c]).slice(0,80)+' vs '+JSON.stringify(before[c]).slice(0,80)));}
// ---- 5 term dates
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="terms"]'); await pg.waitForTimeout(300);
const cur=await T(()=>window.__T.cfg().terms);
await pg.fill('#ts_m','2026-12-12'); await pg.fill('#ts_s','2026-12-08'); await pg.click('#tssave'); await pg.waitForTimeout(300);
ok(/must start after the one before/.test(await pg.textContent('#toast'))&&JSON.stringify(await T(()=>window.__T.cfg().terms))===JSON.stringify(cur),'terms out of order are refused and nothing changes');
await pg.fill('#ts_m','2026-12-03'); await pg.fill('#ts_s','2026-12-12'); await pg.click('#tssave'); await pg.waitForTimeout(400);
const tt=await T(()=>[window.__T.termOf(20261204),window.__T.termOf(20261211),window.__T.termOf(20261213)]);
ok(tt.join()==='m,m,s','new dates place each day in its term ('+tt.join()+')');
// ---- 6 close the semester, keeping the class list
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="terms"]'); await pg.waitForTimeout(300);
const nStud=Object.keys(await T(()=>window.__DATA.roster)).length;
if(await pg.$('#tkeep')){await pg.check('#tkeep'); await pg.waitForTimeout(150);
  await pg.fill('#pnew','2026-2027 2nd Sem').catch(()=>{});
  await pg.click('#tclose'); await pg.waitForTimeout(250); await pg.click('#tclose'); await pg.waitForTimeout(300);
  if(await pg.$('#tcgo'))await pg.click('#tcgo');
  for(let i=0;i<40;i++){await pg.waitForTimeout(250); if(!Object.keys(await T(()=>window.__DATA.gbs||{})).length)break;}
  await pg.waitForTimeout(800);
  const left=await T(()=>({r:Object.keys(window.__DATA.roster||{}).length,gbs:Object.keys(window.__DATA.gbs||{}).length,att2:Object.keys(window.__DATA.att2||{}).length,awd:Object.keys(window.__DATA.awd||{}).length,snaps:Object.keys(window.__DATA.snapmeta||{}).length}));
  ok(left.r===nStud&&left.gbs===0&&left.att2===0&&left.awd===0,'closing with "keep the class list": '+left.r+' students kept, scores, roll calls and stamps cleared ('+JSON.stringify(left)+')');
  ok(left.snaps>0,'a copy of the closed semester was saved first');}
else ok(false,'"keep the class list" option found');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
