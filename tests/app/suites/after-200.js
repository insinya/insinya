// A 200-item exam after scanning (v98): exam card, item analysis and its Excel file, scores, backups.
/* v98: a 200-item exam after scanning: the exam card's table, item analysis and its Excel file, the class record, a backup */
const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W, PREV=process.env.PREVIEW||D+'preview.html';
const XLSX=require('../lib').XLSX;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
(async()=>{
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:900}}); const pg=await ctx.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); return /xlsx/.test(u)?r.fulfill({path:D+'node_modules/xlsx/dist/xlsx.full.min.js',contentType:'application/javascript'}):/jszip/.test(u)?r.fulfill({path:D+'node_modules/jszip/dist/jszip.min.js',contentType:'application/javascript'}):r.abort();});
await pg.goto('file://'+PREV+'?terms&gb'); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200);
let cat='e'; if(await pg.$eval('[data-gba="e"]',e=>e.disabled))cat='q';
await pg.click(`[data-gba="${cat}"]`); await pg.waitForTimeout(150);
await pg.fill('#gfn','Final 200'); await pg.check('#gfo'); await pg.waitForTimeout(100);
await pg.fill('#gfon','200'); await pg.dispatchEvent('#gfon','input'); await pg.selectOption('#gfok','2'); await pg.selectOption('#gfop','l');
await pg.click('#gfsave'); await pg.waitForTimeout(300);
let d=await DATA(); const iid=Object.keys(d.gbi).find(k=>d.gbi[k].n==='Final 200'); const om=d.gbi[iid].om, CL='ABCDE'.slice(0,om.c);
await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{b:['BSIT 1A']}),iid); await pg.waitForTimeout(200);
if(!(await pg.$('#omkeys'))){await pg.click(`[data-gbo="${iid}"]`); await pg.waitForTimeout(200);}
const R=rng(86), keys={}; for(const s of 'AB'){let k=''; for(let i=0;i<200;i++)k+=CL[Math.floor(R()*om.c)]; keys[s]=k;}
await pg.fill('#omk_A',keys.A); await pg.dispatchEvent('#omk_A','input'); await pg.fill('#omk_B',keys.B); await pg.dispatchEvent('#omk_B','input'); await pg.click('#omkeys'); await pg.waitForTimeout(300);
/* 30 students: abilities spread out, so the item analysis has something to say */
const mem=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); return window.__T.students().filter(s=>!s.dr&&window.__T.gbItemsS(s,it.t,it.c,it.sj).some(x=>x.id===id)).slice(0,30).map(s=>s.id);},iid);
const res={}, sc={}; mem.forEach((sid,j)=>{const set=j%2?'B':'A', K=keys[set], p=0.45+0.5*j/mem.length; let a='', n=0; for(let i=0;i<200;i++){const right=R()<p; const x=right?K[i]:CL[(CL.indexOf(K[i])+1+Math.floor(R()*(om.c-1)))%om.c]; a+=x; if(x===K[i])n++;} res[sid]={a,s:set,at:1}; sc[sid]=n;});
await pg.evaluate(([id,res,sc])=>{window.__FDB.raw.merge('gbr',id,{r:res}); window.__FDB.raw.merge('gbs',id,{s:sc});},[iid,res,sc]); await pg.waitForTimeout(600);
await pg.evaluate(()=>window.__T.render&&window.__T.render()); await pg.waitForTimeout(400);
/* the exam card */
const rowsCard=await pg.$$eval('table.oma tbody tr',t=>t.length).catch(()=>0);
ok(rowsCard===200,'the exam card\'s "How each question went" lists all 200 questions ('+rowsCard+')');
/* the class record: the scores are there, out of 200 */
d=await DATA(); const s0=mem[0];
ok(d.gbs[iid].s[s0]===sc[s0]&&d.gbi[iid].mx===200,'scores saved out of 200 ('+sc[s0]+' / 200 for the first student)');
const pct=await pg.evaluate(([id,sid])=>{try{return window.__T.gradeOf?null:null;}catch(e){return null;}},[iid,s0]);
/* item analysis */
if(!(await pg.$(`[data-ia="${iid}"]`))){await pg.click(`[data-gbo="${iid}"]`).catch(()=>{}); await pg.waitForTimeout(300);}
const iab=await pg.$(`[data-ia="${iid}"]`); ok(!!iab,'the exam has its Item analysis button');
if(iab){await iab.click(); await pg.waitForTimeout(800);
  const txt=await pg.textContent('#app'); const m=txt.match(/(\d+) keep · (\d+) revise · (\d+) reject/); const n=m?(+m[1])+(+m[2])+(+m[3]):0;
  ok(n===200,'item analysis judges all 200 questions ('+(m?m[0]:'no summary')+')');
  ok(/KR-?20/i.test(txt),'item analysis shows the test\'s KR-20');
  await pg.evaluate(()=>{window.__b64=null; window.__bins=[];}); await pg.click('#iax');
  for(let i=0;i<80&&!(await pg.evaluate(()=>(window.__bins||[]).length));i++)await pg.waitForTimeout(250);
  const bin=await pg.evaluate(()=>(window.__bins||[]).slice(-1)[0]);
  if(bin){const wb=XLSX.read(Buffer.from(bin.b64,'base64')); const names=wb.SheetNames; let maxRow=0, has200=false;
    names.forEach(n=>{const rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1}); maxRow=Math.max(maxRow,rows.length); if(rows.some(r=>r.some(c=>String(c)==='200')))has200=true;});
    ok(maxRow>=200&&has200,'the Excel file has a row for every question, up to No. 200 ('+names.join(', ')+'; '+maxRow+' rows)');}
  else ok(false,'item analysis downloads an Excel file');}
/* a backup carries every student's 200 answers */
await pg.click('.tabs [data-tab="@care"]').catch(()=>{}); await pg.click('.subtabs [data-tab="backup"]').catch(()=>{}); await pg.waitForTimeout(300);
await pg.evaluate(()=>{window.__b64=null; window.__bins=[];});
if(await pg.$('#bkdl')){await pg.click('#bkdl'); for(let i=0;i<80&&!(await pg.evaluate(()=>(window.__bins||[]).length||window.__b64));i++)await pg.waitForTimeout(250);
  const raw=await pg.evaluate(()=>{const x=(window.__bins||[]).slice(-1)[0]; return x?x.b64:window.__b64;}); let txt='';
  try{const buf=Buffer.from(raw,'base64'); txt=buf.toString('utf8'); if(!/Final 200/.test(txt)){const JSZip=require(D+'node_modules/jszip/dist/jszip.min.js'); const z=await JSZip.loadAsync(buf); for(const f of Object.keys(z.files))txt+=await z.files[f].async('string');}}catch(e){txt='';}
  ok(txt.indexOf(res[s0].a)>=0,'a backup holds every student\'s 200 answers');}
else ok(false,'the backup button is there');
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();
})();
