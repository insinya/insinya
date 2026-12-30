// Yellow parts, second half: deleted scans and their restore, the Kobo "undo" switch back and forth, printable cards with
// very long names, the help screenshot shrinker, and Home's "Needs attention" under random broken data.
const {chromium}=require('playwright'); const XLSX=require('../lib').XLSX; const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
async function open(b,q){const pg=await b.newPage({viewport:{width:430,height:950}}); pg.__e=[]; pg.on('pageerror',e=>pg.__e.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
  await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
  await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); if(/qrcode/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/qrcode-generator/qrcode.js'),contentType:'application/javascript'}); r.abort();});
  await pg.goto('file://'+D+'preview.html?'+(q||'terms&gb'),{timeout:120000}); await pg.waitForTimeout(1200); return pg;}
(async()=>{const b=await chromium.launch();
// ---- 1 deleted scans come back exactly
{ const pg=await open(b,'terms&gb&cp=s');
  await pg.evaluate(()=>{const ids=window.__T.students().map(s=>s.id), recs=[]; let t=1;
    for(let d=0;d<6;d++)ids.forEach((id,i)=>{if((i+d)%3)recs.push({day:20261201+d,sid:id,ts:(1798000000000+t++)*((i+d)%7===0?-1:1)});});
    window.__REC=recs.length; return window.__T.y74.db().dayScans.markMany(recs);});
  await pg.waitForTimeout(800);
  const snap=()=>pg.evaluate(()=>JSON.stringify(window.__T.y74.scanKeys()));
  const before=await snap(), n0=JSON.parse(before).length;
  await pg.evaluate(()=>window.__T.y74.scClear(true)); await pg.waitForTimeout(1200);
  const mid=JSON.parse(await snap()).length, tr=await pg.evaluate(()=>window.__T.y74.trash());
  ok(n0>80&&mid===0&&tr.length===1&&tr[0].n===n0,'deleting all '+n0+' scans keeps every one in "Recently deleted" ('+JSON.stringify(tr)+')');
  await pg.evaluate(g=>window.__T.y74.trashRestore(g),tr[0].gid); await pg.waitForTimeout(1500);
  const after=await snap();
  ok(after===before,'Restore brings back every scan, on its day, with "excused" kept ('+JSON.parse(after).length+' of '+n0+')');
  ok(!(await pg.evaluate(()=>window.__T.y74.trash().length)),'the restored group leaves "Recently deleted"');
  ok(!pg.__e.length,'scans: no script errors '+pg.__e.slice(0,2).join(' | ')); await pg.close(); }
// ---- 2 Kobo: undo switches back and forth, exactly
{ const pg=await open(b); const tot=()=>pg.evaluate(()=>JSON.stringify(window.__T.totalsX()));
  const imps=()=>pg.evaluate(()=>JSON.stringify(Object.keys(window.__DATA.imports||{}).sort().map(k=>[k,k==='kobo'?Object.assign({},window.__DATA.imports[k],{at:0}):window.__DATA.imports[k]])));
  await pg.evaluate(()=>window.__T.y74.noMerge());
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="import"]').catch(()=>{}); await pg.waitForTimeout(300);
  await pg.setInputFiles('#impf',D+'t60/kobo_export.xlsx'); await pg.waitForTimeout(2500); const tA=await tot(), iA=await imps();
  const wb=XLSX.readFile(D+'t60/kobo_export.xlsx'), nw=XLSX.utils.book_new();
  for(const n of wb.SheetNames){let rows=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,defval:''}); if(n==='stamps')rows=[rows[0]].concat(rows.slice(2)); XLSX.utils.book_append_sheet(nw,XLSX.utils.aoa_to_sheet(rows),n);}
  XLSX.writeFile(nw,'/tmp/kobo-B.xlsx');
  await pg.setInputFiles('#impf','/tmp/kobo-B.xlsx'); await pg.waitForTimeout(2500); const tB=await tot(), iB=await imps();
  ok(tA!==tB,'a second, different export replaces the first (one stamp of s01 fewer)');
  let good=true;
  for(let i=0;i<4;i++){await pg.evaluate(()=>window.__T.y74.doUndo('imp')); await pg.waitForTimeout(1200); const t=await tot(), im=await imps();
    const want=i%2===0?[tA,iA]:[tB,iB]; if(t!==want[0]||im!==want[1]){good=false; console.log('   switch '+(i+1)+' differs');}}
  ok(good,'Undo switches to the earlier import and back, 4 times, and the stored import is identical each time');
  ok(!pg.__e.length,'undo: no script errors '+pg.__e.slice(0,2).join(' | ')); await pg.close(); }
// ---- 3 printable cards with very long names
{ const pg=await open(b); const long='Dela Cruz-Villanueva y Ñoño-Montemayor, Maria Josefina Concepcion Esperanza Purificacion';
  await pg.evaluate(n=>{const ids=window.__T.students().map(s=>s.id); window.__FDB.raw.merge('roster',ids[0],{name:n}); window.__FDB.raw.merge('roster',ids[1],{name:'Ng, Li'}); window.__FDB.raw.merge('roster',ids[2],{name:'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW, WWWWWWWWWWWWWWWW'});},long);
  await pg.waitForTimeout(400);
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(300);
  if(await pg.$('#lnk')){await pg.fill('#lnk','https://insinya.github.io/class/admin.html'); await pg.dispatchEvent('#lnk','input'); await pg.click('#savelink').catch(()=>{}); await pg.waitForTimeout(300);}
  await pg.evaluate(()=>{window.__files={}; window.__b64=null;}); await pg.click('#dlcards');
  let html=null; for(let i=0;i<40&&!html;i++){html=await pg.evaluate(()=>{const n=Object.keys(window.__files||{}).find(k=>/stamp-cards/.test(k)); return n?window.__files[n]:null;}); if(!html)await pg.waitForTimeout(150);}
  ok(!!html,'printable cards downloaded');
  if(html){const p2=await b.newPage(); await p2.route(/.*/,r=>r.request().url().startsWith('data:')?r.continue():r.abort()); await p2.setContent(html); await p2.emulateMedia({media:'print'}); await p2.waitForTimeout(300);
    const r=await p2.evaluate(()=>[...document.querySelectorAll('.c')].map(c=>{const cb=c.getBoundingClientRect(); const bad=[...c.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect(); return r.width&&(r.right>cb.right+1||r.left<cb.left-1||r.bottom>cb.bottom+1);}).map(e=>e.className||e.tagName); return {nm:(c.querySelector('.nm')||{}).textContent,bad:bad};}).filter(x=>x.bad.length));
    ok(!r.length,'every card keeps its name, code and QR inside the card, even a 90-letter name and an unbroken "WWWW…" name'+(r.length?': '+JSON.stringify(r.slice(0,3)).slice(0,300):''));
    if(p2.context().browser().browserType().name()!=='chromium'){console.log('   (printing to PDF is checked on Chrome only: Playwright can make a PDF only there)'); await p2.close();}
    else{const pdf=await p2.pdf({format:'A4'}); ok(pdf.length>5000,'the cards print to A4 ('+Math.round(pdf.length/1024)+' KB)'); await p2.close();}}
  ok(!pg.__e.length,'cards: no script errors '+pg.__e.slice(0,2).join(' | ')); await pg.close(); }
// ---- 4 help screenshot: a huge noisy picture is shrunk under the limit; a non-picture is refused
{ const pg=await open(b);
  const r=await pg.evaluate(async()=>{const HELP=window.__T.y74.HELP(), helpPickImg=window.__T.y74.helpPickImg; const c=document.createElement('canvas'); c.width=4000; c.height=3000; const x=c.getContext('2d'), im=x.createImageData(4000,3000);
    for(let i=0;i<im.data.length;i++)im.data[i]=(i%4===3)?255:(Math.random()*256)|0; x.putImageData(im,0,0);
    const blob=await new Promise(r=>c.toBlob(r,'image/png')); const f=new File([blob],'shot.png',{type:'image/png'});
    HELP.img=null; helpPickImg(f); for(let i=0;i<200&&(HELP.imgBusy||!HELP.img);i++)await new Promise(r=>setTimeout(r,100));
    const big=HELP.img?HELP.img.length:-1; HELP.img=null;
    helpPickImg(new File(['hello'],'notes.txt',{type:'text/plain'})); await new Promise(r=>setTimeout(r,200));
    return {big:big,mb:Math.round(blob.size/1048576*10)/10,txt:HELP.img};});
  ok(r.big>0&&r.big<=380000,'a '+r.mb+' MB noisy 4000×3000 screenshot is shrunk to '+Math.round(r.big/1024)+' KB (limit 371 KB)');
  ok(r.txt===null,'a text file is refused as a screenshot');
  ok(/text:t\.slice\(0,4000\)/.test(require('fs').readFileSync(D+'preview.html','utf8'))&&/id="hptext" rows="5" maxlength="4000"/.test(require('fs').readFileSync(D+'preview.html','utf8')),'messages are limited to 4,000 characters, in the box and when sent');
  ok(!pg.__e.length,'help: no script errors '+pg.__e.slice(0,2).join(' | ')); await pg.close(); }
// ---- 5 Home under random broken data
{ const pg=await open(b); let bad=[];
  for(let seed=1;seed<=25;seed++){
    await pg.evaluate(seed=>{const R=(s=>()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;})(seed*7919), F=window.__FDB, ids=window.__T.students().map(s=>s.id), pick=a=>a[Math.floor(R()*a.length)];
      const ops=[()=>F.raw.merge('roster',pick(ids),{blk:pick(['','BSIT 9Z','BSIT 1A',' BSIT 1B '])}),
        ()=>F.raw.merge('roster',pick(ids),{dr:pick([1,0,true,'yes'])}),
        ()=>F.raw.merge('roster',pick(ids),{name:pick(['',' ','A','Ñ, É'])}),
        ()=>F.raw.merge('config','main',{terms:pick([{},{p:20261201},{p:20261201,m:20261201,s:20261201,f:20261201},{p:20261201,m:20261130}])}),
        ()=>F.raw.merge('att2',pick(['bsit-1a','bsit-1b']),{v:2,d:{[20261201+Math.floor(R()*20)]:{[pick(ids)]:pick(['p','l','a','x','q',''])}}}),
        ()=>F.raw.merge('log','z'+seed+Math.floor(R()*1e6),{ts:Date.now()-Math.floor(R()*1e10),k:pick(['roll','scan','x']),t:pick(['','<b>bold</b>','x'.repeat(500)])}),
        ()=>F.raw.merge('config','main',{schedule:pick([{},{'BSIT 1A':{d:'135',a:'08:00',b:'07:00'}},null])})];
      for(let i=0;i<4;i++)pick(ops)();},seed);
    await pg.waitForTimeout(150); await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(150);
    const t=(await pg.textContent('#app')).replace(/\s+/g,' ');
    const m=t.match(/.{0,40}(NaN|undefined|\[object|Infinity).{0,40}/); if(m)bad.push('seed '+seed+': '+m[0]);
  }
  ok(!bad.length,'Home and "Needs attention" stay readable through 25 rounds of random broken data (blank names, unknown blocks, odd terms, bad roll-call marks, an end time before the start)'+(bad.length?': '+bad.slice(0,3).join(' | '):''));
  ok(!pg.__e.length,'Home: no script errors '+pg.__e.slice(0,3).join(' | ').slice(0,400)); await pg.close(); }
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
