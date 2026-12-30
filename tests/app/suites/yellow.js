// The "yellow" parts under stress: roll call (hundreds of random taps in both modes, editing a day, deleting a day),
// a messy registrar grade sheet and a messy Kobo export. Fixed seeds.
const {chromium}=require('playwright'); const XLSX=require('../lib').XLSX; const fs=require('fs'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
const rng=s=>()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;};
async function open(b){const pg=await b.newPage({viewport:{width:430,height:950}}); pg.__e=[]; pg.on('pageerror',e=>pg.__e.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
  await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
  await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); r.abort();});
  await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1200); return pg;}
const shown=pg=>pg.evaluate(()=>{const o={}; document.querySelectorAll('[data-rcs].on').forEach(e=>{const [id,a]=e.getAttribute('data-rcs').split('|'); o[id]=a;}); return o;});
const saved=(pg,blk,day)=>pg.evaluate(([b,d])=>{const T=window.__T, a=T.att()[T.slugOf(b)]; return JSON.parse(JSON.stringify(((a||{}).d||{})[d]||{}));},[blk,day]);
async function saveRc(pg){if(await pg.$('[data-rc]')){await pg.click('#rcend'); await pg.waitForTimeout(100);} if(await pg.$('#rcreview')){await pg.click('#rcreview',{timeout:3000});} await pg.waitForTimeout(200); await pg.click('#rcsave',{timeout:3000}); await pg.waitForTimeout(500);}
(async()=>{const b=await chromium.launch();
// ---- 1 roll call storm
for(const seed of [3,17]){
  const pg=await open(b), R=rng(seed), pick=a=>a[Math.floor(R()*a.length)], blk=seed===3?'BSIT 1A':'BSIT 1B';
  const today=await pg.evaluate(()=>window.__T.ymdToday());
  const members=await pg.evaluate(b=>window.__T.students().filter(s=>s.blk===b&&!s.dr).map(s=>s.id),blk);
  await pg.click('.tabs [data-tab="roll"]'); await pg.selectOption('#rcb',blk); await pg.click('#rcgo'); await pg.waitForTimeout(200);
  // the real screens: one-by-one card (P/L/A/E, Skip, Back, Undo in "Called so far", Stop and save -> finish screen with the
  // mode bar), whole-list view (tap any mark, All present, Clear, Review and save -> finish screen)
  for(let i=0;i<260;i++){const r=R(); let s;
    const has=async q=>!!(await pg.$(q));
    if(await has('[data-rc]')){ s=r<0.55?'[data-rc="'+pick(['p','p','p','l','a','x'])+'"]':r<0.68?'#rcskip':r<0.78?'#rcback':r<0.88?'[data-rcu]':r<0.94?'#rcend':'[data-rct]'; }
    else if(await has('[data-rcs]')){ s=r<0.8?'[data-rcs]':r<0.84?'#rcallp':r<0.86?'#rcclear':r<0.93?'#rcreview':'[data-rcm="call"]'; }
    else { s=r<0.5?'[data-rcm="list"]':r<0.8?'[data-rcm="call"]':'#rcback'; }
    const els=await pg.$$(s); if(els.length&&!(await els[0].isDisabled().catch(()=>true)))await pick(els).click().catch(()=>{});
    await pg.waitForTimeout(20);}
  if(!(await pg.$('[data-rcs]'))){await pg.click('#rcend').catch(()=>{}); await pg.waitForTimeout(100); await pg.click('[data-rcm="list"]'); await pg.waitForTimeout(150);}
  const want0=await shown(pg), want={}; members.forEach(id=>{want[id]=want0[id]||'a';});
  await saveRc(pg);
  const got=await saved(pg,blk,today);
  ok(JSON.stringify(Object.keys(want).sort().map(k=>[k,want[k]]))===JSON.stringify(Object.keys(got).sort().map(k=>[k,got[k]])),'roll call, seed '+seed+': after 260 random taps in both modes, what is saved is exactly what the screen showed ('+Object.keys(got).length+' students marked)');
  ok(Object.keys(got).every(k=>members.includes(k))&&Object.values(got).every(v=>/^[plax]$/.test(v)),'roll call, seed '+seed+': only this block\'s students, only valid marks');
  // edit the same day again: change five marks
  await pg.click(`[data-rce="${blk}|${today}"]`).catch(()=>{}); await pg.waitForTimeout(250);
  await pg.click('[data-rcm="list"]').catch(()=>{}); await pg.waitForTimeout(150);
  const bs=await pg.$$('[data-rcs]'); for(let i=0;i<5&&bs.length;i++){await (await pg.$$('[data-rcs]'))[Math.floor(R()*bs.length)].click(); await pg.waitForTimeout(40);}
  const w2=await shown(pg), want2={}; members.forEach(id=>{want2[id]=w2[id]||'a';}); await saveRc(pg);
  const got2=await saved(pg,blk,today);
  ok(JSON.stringify(want2)===JSON.stringify(Object.fromEntries(Object.keys(want2).map(k=>[k,got2[k]]))),'roll call, seed '+seed+': editing the day again saves the new marks');
  // delete an earlier day
  const days=await pg.evaluate(b=>{const T=window.__T; return Object.keys(((T.att()[T.slugOf(b)]||{}).d)||{}).map(Number).sort();},blk);
  const victim=days[0], st0=await pg.evaluate(([b,id])=>{const s=window.__T.students().find(x=>x.id===id); return ['p','m','s','f'].map(t=>window.__T.gradeOf(s,t).c.at.max);},[blk,members[0]]);
  await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(200);
  const x=await pg.$(`[data-rcx="${blk}|${victim}"]`); if(x){await x.click(); await pg.waitForTimeout(300); const y=await pg.$(`[data-rcx="${blk}|${victim}"]`); if(y){await y.click(); await pg.waitForTimeout(400);}}
  const after=await pg.evaluate(b=>{const T=window.__T; return Object.keys(((T.att()[T.slugOf(b)]||{}).d)||{}).map(Number);},blk);
  console.log('   toasts: '+(await pg.evaluate(()=>[...document.querySelectorAll('.toast,#toast')].map(e=>e.textContent).join(' / '))));
  ok(!after.includes(victim)&&after.length===days.length-1,'roll call, seed '+seed+': deleting the roll call of '+victim+' removes that day only ('+days.length+' \u2192 '+after.length+' days)');
  ok(!pg.__e.length,'roll call, seed '+seed+': no script errors '+pg.__e.slice(0,2).join(' | '));
  await pg.close();
}
// ---- 2 a messy registrar grade sheet
{ const wb=XLSX.readFile(D+'t60/BSIT 2C.xlsx'); const ws=wb.Sheets[wb.SheetNames[0]]; const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});
  const idRows=rows.map((r,i)=>[i,r]).filter(([i,r])=>r.some(c=>/^\d\d-\d{5,6}$/.test(String(c).trim())));
  const out=[]; rows.forEach((r,i)=>{out.push(r); if(idRows.length&&i===idRows[0][0]){out.push(r.slice()); out.push(r.map(()=>''));}   // a duplicate row and a blank row
    if(idRows.length>1&&i===idRows[1][0]){const c=r.slice(); out[out.length-1]=c.map(v=>typeof v==='string'&&/,/.test(v)?'   '+v.toUpperCase()+'  ':v);}});
  out.push(['','*** NOTHING FOLLOWS ***']); out.push(['Prepared by:','','','Registrar']);
  const nw=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(nw,XLSX.utils.aoa_to_sheet(out),wb.SheetNames[0]); const f='/tmp/messy-registrar.xlsx'; XLSX.writeFile(nw,f);
  const pg=await open(b); const n0=await pg.evaluate(()=>window.__T.students().length);
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]').catch(()=>{}); await pg.waitForTimeout(300);
  await pg.setInputFiles('#rgf',f); await pg.waitForTimeout(2500);
  const pv=(await pg.textContent('#app')).replace(/\s+/g,' ');
  ok(/4 new/.test(pv),'messy grade sheet: the preview still finds the same 4 new students (duplicate row, blank row, shouting spaces, footer lines)');
  await pg.click('#pvadd').catch(()=>{}); await pg.waitForTimeout(1500);
  const r=await pg.evaluate(()=>window.__T.students().map(s=>({n:s.name,sch:s.sch})));
  const dupe=r.map(x=>x.sch).filter((s,i,a)=>s&&a.indexOf(s)!==i);
  ok(r.length===n0+4&&!dupe.length,'messy grade sheet: exactly 4 added, nobody twice ('+n0+' \u2192 '+r.length+(dupe.length?', twice: '+dupe.join(','):'')+')');
  ok(r.every(x=>x.n===x.n.trim()&&!/\s{2}/.test(x.n)&&!/NOTHING|Prepared/i.test(x.n)),'messy grade sheet: no stray spaces, no footer line taken for a student');
  ok(!pg.__e.length,'messy grade sheet: no script errors '+pg.__e.slice(0,2).join(' | ')); await pg.close(); }
// ---- 3 a messy Kobo export: the same file twice, and a duplicated submission
{ const pg=await open(b); const tot=()=>pg.evaluate(()=>JSON.stringify(window.__T.totalsX()));
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]').catch(()=>{}); await pg.waitForTimeout(300);
  await pg.setInputFiles('#impf',D+'t60/kobo_export.xlsx'); await pg.waitForTimeout(2500); const t1=await tot();
  await pg.setInputFiles('#impf',D+'t60/kobo_export.xlsx'); await pg.waitForTimeout(2500); const t2=await tot();
  ok(t1===t2,'Kobo: importing the same file twice does not count anything twice');
  // the same export downloaded again later under another name, with blank rows in every sheet and stray spaces in cells
  const wb=XLSX.readFile(D+'t60/kobo_export.xlsx'), nw=XLSX.utils.book_new();
  for(const n of wb.SheetNames){const rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''});
    const out=[rows[0]]; rows.slice(1).forEach(r=>{out.push(r.map(v=>typeof v==='string'?'  '+v+' ':v)); out.push(r.map(()=>''));});
    XLSX.utils.book_append_sheet(nw,XLSX.utils.aoa_to_sheet(out),n);}
  XLSX.writeFile(nw,'/tmp/Kobo export (2).xlsx');
  await pg.setInputFiles('#impf','/tmp/Kobo export (2).xlsx'); await pg.waitForTimeout(2500); const t3=await tot();
  if(t3!==t1){const A=JSON.parse(t1),B=JSON.parse(t3); for(const k of Object.keys(A))if(JSON.stringify(A[k])!==JSON.stringify(B[k]))console.log('   diff '+k+': '+JSON.stringify(A[k]).slice(0,150)+' vs '+JSON.stringify(B[k]).slice(0,150)); console.log('   msg: '+(await pg.textContent('#app')).replace(/\s+/g,' ').match(/(No stamps|Could not|Reading)[^.]*\./));}
  ok(t3===t1,'Kobo: the same export again under another name, with blank rows and stray spaces, counts nothing twice');
  // the export opened in Excel and saved: dates become M/D/YYYY text, row numbers become text
  const nw2=XLSX.utils.book_new();
  for(const n of wb.SheetNames){const rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''});
    XLSX.utils.book_append_sheet(nw2,XLSX.utils.aoa_to_sheet(rows.map((r,i)=>i?r.map(v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m?(+m[2])+'/'+(+m[3])+'/'+m[1]:typeof v==='number'?String(v):v;}):r)),n);}
  XLSX.writeFile(nw2,'/tmp/Kobo saved in Excel.xlsx');
  await pg.setInputFiles('#impf','/tmp/Kobo saved in Excel.xlsx'); await pg.waitForTimeout(2500);
  ok(await tot()===t1,'Kobo: the export saved again in Excel (dates as 12/1/2026, numbers as text) reads the same');
  ok(!pg.__e.length,'Kobo: no script errors '+pg.__e.slice(0,2).join(' | ')); await pg.close(); }
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
