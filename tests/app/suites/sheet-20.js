// The 20-item answer sheet (v100): a quarter page, 4 per page; printing, reading made-up photos, the flow in the app.
/* v100: the 20-item answer sheet (a quarter page, 4 per page); this test grew from the 200-item one.
   v98: the 200-item answer sheet, a whole page, short bond (5 columns x 40) or long bond (4 columns x 50).
   1 the 50- and 100-item sheets print exactly as before; the 200-item sheet prints one per page with its mark
   2 the reader on made-up photos: webcam, phone live camera, a file; flat, tilted, sideways, upside down, one corner hidden
   3 in the app: set up a 200-item exam, read a sheet, the review lists the answers in the sheet's columns */
const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W, PREV=process.env.PREVIEW||D+'preview.html', OLD=process.env.OLD;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
(async()=>{
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:768}}); const pg=await ctx.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+PREV+'?terms&gb'); await pg.waitForTimeout(1500);
const sheetOf=(p,o)=>p.evaluate(o=>{const L=window.__T.omLayout(window.__T.omVer(o)); return window.__T.omSheetSvg({id:'x',n:'Exam',om:o},L);},o);

/* ---- 1 printing ---- */
if(OLD){const old=await b.newPage(); await old.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort()); await old.goto('file://'+OLD+'?terms&gb'); await old.waitForTimeout(1500);
  let same=0, n=0; for(const items of [10,20,50,100,150,200])for(const c of [4,5])for(const p of ['s','l']){n++; const o={n:items,c,k:4,p,keys:{}}; if(await sheetOf(pg,o)===await sheetOf(old,o))same++;}
  ok(same===n,`exams made before v100 (no quarter-page choice) print exactly as before: 10 to 200 items (${same} of ${n} kinds)`); await old.close();}
const lays=await pg.evaluate(()=>[['s',4],['s',5],['l',4],['l',5]].map(([p,c])=>{const L=window.__T.omLayout(window.__T.omVer({n:20,c,p,q:1})); return {p,c,C:L.C,rows:L.rows,bw:+L.bw.toFixed(2),bh:+L.bh.toFixed(2),sw:L.sw,sh:L.sh,s:L.v.s,pitch:+L.pitch.toFixed(2)};}));
console.log('layouts',JSON.stringify(lays));
ok(lays.every(l=>l.s===20&&l.C===1&&l.rows===20&&l.sw===107.95),'a quarter page (4.25 in wide), one column of 20 rows');
ok(lays.find(l=>l.p==='l').sh===165.1&&lays.find(l=>l.p==='s').sh===139.7,'4.25 x 6.5 in (long bond quarter), 4.25 x 5.5 in (short bond quarter)');
ok(lays.every(l=>l.bw>=4.3&&l.bh>=3.7),'boxes at least 4.3 x 3.7 mm: '+lays.map(l=>l.bw+'x'+l.bh).join(', '));
const marks=async o=>{const svg=await sheetOf(pg,o); return (svg.match(/width="3.6" height="3.6" fill="#000"/g)||[]).length;};
ok(await marks({n:20,c:4,p:'s',q:1})===2&&await marks({n:20,c:5,p:'l',q:1})===4&&await marks({n:200,c:4,p:'s'})===3,'the marks along the bottom: the 20-item sheet has its own pair');
ok(await pg.evaluate(()=>window.__T.omVer({n:20,c:4,p:'s'}).s)===50&&await pg.evaluate(()=>window.__T.omVer({n:21,c:4,p:'s',q:1}).s)===50,'an exam made before v100, or of more than 20 items, keeps the 50-item sheet');
/* ---- 2 the reader ---- */
const sp=await b.newPage({viewport:{width:1700,height:1200}});
async function photo(o,{ans,set,sch,rx=8,ry=0,rz=0,frame=[1920,1080],cov=null,blur=0.4}){
  const sv=await pg.evaluate(o=>{const L=window.__T.omLayout(window.__T.omVer(o)); return {svg:window.__T.omSheetSvg({id:'x',n:'Exam',om:o},L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},o);
  const M=sv.L, box=(x,y,w,h)=>`<rect x="${10+x-w*.45}" y="${10+y-h*.45}" width="${w*.9}" height="${h*.9}" rx="${w*.3}" fill="#222" opacity=".9"/>`;
  let ov=''; ans.split('').forEach((a,i)=>{if(a!=='-')ov+=box(M.b[i].xs['ABCDE'.indexOf(a)],M.b[i].y,M.bw,M.bh);});
  ov+=box(M.sets['ABCD'.indexOf(set)].x,M.sets[0].y,3.4,4.8);
  String(sch).replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[Number(dg)],M.id.bw,M.id.bh);});
  if(cov){const W=M.sw-20,H=M.sh-20,cx=10+(cov===1||cov===2?W:0),cy=10+(cov>=2?H:0); ov+=`<ellipse cx="${cx}" cy="${cy}" rx="15" ry="11" fill="#b9825f"/>`;}
  const full=sv.svg.replace('</svg>',ov+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,'width="1600" height="'+Math.round(1600*M.sh/M.sw)+'"');
  await sp.setContent(`<html><body style="margin:0"><div id="s" style="width:1600px;display:inline-block;overflow:hidden">${full}</div></body></html>`);
  const png=(await (await sp.$('#s')).screenshot()).toString('base64');
  const cam=await b.newPage({viewport:{width:frame[0],height:frame[1]}});
  let w=frame[0];
  await cam.setContent(`<html><body style="margin:0;width:${frame[0]}px;height:${frame[1]}px;overflow:hidden;background:#4a3a2a;perspective:${Math.round(frame[0]*0.7)}px;display:flex;align-items:center;justify-content:center"><img src="data:image/png;base64,${png}" style="width:${w}px;transform:rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg);filter:blur(${blur}px)"></body></html>`);
  await cam.waitForTimeout(80);
  for(let g=0;g<30;g++){const bb=await cam.evaluate(()=>{const r=document.querySelector('img').getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom];});
    if(bb[0]>=8&&bb[1]>=8&&bb[2]<=frame[0]-8&&bb[3]<=frame[1]-8)break; w=Math.round(w*0.92); await cam.evaluate(w=>{document.querySelector('img').style.width=w+'px';},w); await cam.waitForTimeout(30);}
  const jpg=await cam.screenshot({type:'jpeg',quality:82}); await cam.close();
  if(process.env.SAVE){fs.mkdirSync(D+'results/sheet-20',{recursive:true}); fs.writeFileSync(D+'results/sheet-20/p'+(photo.n=(photo.n||0)+1)+'.jpg',jpg);}
  return jpg;
}
const read=(buf,o,scale)=>pg.evaluate(async([b64,o,scale])=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const k=scale?Math.min(1,scale/Math.max(im.width,im.height)):1, c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); const x=c.getContext('2d'); x.drawImage(im,0,0,c.width,c.height);
  const t0=performance.now(); const r=window.__T.omRead(x.getImageData(0,0,c.width,c.height),o); return {ok:r.ok,why:r.why,need:r.need,ans:r.ok?r.ans.join(''):'',set:r.set,idd:r.idd,c3:!!r.c3,fli:r.ok?r.fl.map(f=>f.i):[],ms:Math.round(performance.now()-t0)};},[buf.toString('base64'),o,scale||0]);
const st=await pg.evaluate(()=>window.__T.students()[0]); const sch=String(st.sch);
const R=rng(200);
const views=[
  {nm:'webcam, flat',frame:[1920,1080],rz:0,rx:0},{nm:'webcam, flat, sideways',frame:[1920,1080],rz:90,rx:0},
  {nm:'webcam, tilted, sideways',frame:[1920,1080],rz:-88,rx:12},
  {nm:'webcam, upright page',frame:[1920,1080],rz:0,rx:6},
  {nm:'webcam, upside down, sideways',frame:[1920,1080],rz:268,rx:8},
  {nm:'phone live 1280x720, sideways',frame:[1280,720],rz:90,rx:10},
  {nm:'phone photo held upright 1080x1920 (file, made 1800 tall)',frame:[1080,1920],rz:0,rx:10,file:1800},
  {nm:'webcam, one corner hidden',frame:[1920,1080],rz:90,rx:8,cov:2},
];
let tot=0, readN=0, wrong=0, idOk=0, setOk=0, slow=0, mx=0, notRead=[];
for(const p of ['s','l'])for(const c of [4,5]){const o={n:20,c,k:4,p,q:1,keys:{}}, L='ABCDE'.slice(0,c);
  for(const v of views){const ans=Array.from({length:20},()=>R()<0.05?'-':L[Math.floor(R()*c)]).join(''), set='ABCD'[Math.floor(R()*4)];
    const r=await read(await photo(o,{ans,set,sch,...v}),o,v.file); tot++;
    const tag=`${p==='l'?'long':'short'} A-${L[c-1]}, ${v.nm}`;
    if(!r.ok){notRead.push(tag+' ('+r.why+')'); continue;} readN++; mx=Math.max(mx,r.ms); if(r.ms>3000)slow++;
    let w=0; for(let i=0;i<20;i++){const want=ans[i]; if(r.ans[i]!==want&&r.fli.indexOf(i)<0)w++;} wrong+=w;
    if(r.idd===sch.replace(/\D/g,''))idOk++; if(r.set===set)setOk++;
    if(w||r.set!==set||r.idd!==sch.replace(/\D/g,''))console.log(`  ${tag}: ${w} wrong, set ${r.set}/${set}, id ${r.idd}, flags ${r.fli.length}`);
    else console.log(`  ${tag}: all 20 right, ${r.fli.length} asked about, ${r.ms} ms${r.c3?', read from 3 corners':''}`);}}
console.log('20-item photos:',tot,'read:',readN,'not read:',JSON.stringify(notRead),'slowest ms:',mx);
ok(readN===tot,`every 20-item photo read (${readN} of ${tot})`);
ok(wrong===0,'no answer read wrong (a row the app asks about is not counted as wrong)');
ok(idOk===readN&&setOk===readN,'school ID and set right on every one');
ok(slow===0,'each read in under 3 s (slowest '+mx+' ms)');
/* the wrong sheet: the 20-item sheet for a 30-item exam is refused, the 50-item sheet named; the 50-item sheet (printed before) for a 20-item exam is read */
{const o20={n:20,c:4,k:4,p:'s',q:1,keys:{}}, o30={n:30,c:4,k:4,p:'s',keys:{}};
 const r=await read(await photo(o20,{ans:'A'.repeat(20),set:'A',sch,rx:8}),o30);
 ok(!r.ok&&r.why==='small'&&r.need===50,'the 20-item sheet for a 30-item exam: refused, the 50-item sheet named ('+(r.ok?'read':r.why)+')');
 const o50={n:50,c:4,k:4,p:'s',keys:{}}, ans=Array.from({length:20},()=>'ABCD'[Math.floor(R()*4)]).join('');
 const r2=await read(await photo(o50,{ans,set:'B',sch,rx:8}),o20); let w=0; for(let i=0;i<20;i++)if(r2.ans[i]!==ans[i]&&r2.fli.indexOf(i)<0)w++;
 ok(r2.ok&&w===0&&r2.ans.length===20,'a 20-item exam, students given the 50-item sheet printed before: read, all 20 right ('+(r2.ok?'read':r2.why)+')');
 const r3=await read(await photo(o20,{ans,set:'C',sch,rx:8}),{n:12,c:4,k:4,p:'s',keys:{}}); let w3=0; for(let i=0;i<12;i++)if(r3.ans[i]!==ans[i]&&r3.fli.indexOf(i)<0)w3++;
 ok(r3.ok&&w3===0&&r3.ans.length===12,'a 12-item exam made before (the 50-item sheet by default), given the 20-item sheet: read, all 12 right ('+(r3.ok?'read':r3.why)+')');}
/* the 50- and 100-item sheets still read (a quick look; the full tests are omr50, omr100, omclass) */
{let good=0; for(const o of [{n:50,c:4,k:4,p:'s',keys:{}},{n:100,c:5,k:4,p:'l',keys:{}}]){const ans=Array.from({length:o.n},()=>'ABCD'[Math.floor(R()*4)]).join('');
  const r=await read(await photo(o,{ans,set:'C',sch,rx:10}),o); let w=0; for(let i=0;i<o.n;i++)if(r.ans[i]!==ans[i]&&r.fli.indexOf(i)<0)w++; if(r.ok&&!w&&r.set==='C')good++;}
 ok(good===2,'the 50- and 100-item sheets still read right');}

/* ---- 3 in the app ---- */
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200);
let cat='q'; if(await pg.$eval('[data-gba="q"]',e=>e.disabled))cat='e';
await pg.click(`[data-gba="${cat}"]`); await pg.waitForTimeout(150);
await pg.fill('#gfn','Quiz 20'); await pg.check('#gfo'); await pg.waitForTimeout(150);
ok(await pg.$eval('#gfoq',e=>e.value)==='1','a new quiz: "Quarter page, 4 per page" is chosen');
ok(/Short bond \(8\.5 × 11 in\)/.test(await pg.textContent('#gfop'))&&!/2 sheets per page/.test(await pg.textContent('#app')),'the paper choice names the paper only (no "2 sheets per page")');
await pg.fill('#gfon','20'); await pg.dispatchEvent('#gfon','input'); await pg.selectOption('#gfop','l'); await pg.selectOption('#gfok','2');
await pg.click('#gfsave'); await pg.waitForTimeout(300);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
let d=await DATA(); const iid=Object.keys(d.gbi).find(k=>d.gbi[k].n==='Quiz 20');
ok(!!iid&&d.gbi[iid].om.q===1&&d.gbi[iid].om.n===20,'saved with the quarter-page sheet');
await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{b:['BSIT 1A']}),iid); await pg.waitForTimeout(200);
if(!(await pg.$('#omkeys'))){await pg.click(`[data-gbo="${iid}"]`); await pg.waitForTimeout(200);}
const om=(await DATA()).gbi[iid].om, CL='ABCDE'.slice(0,om.c), keys={}; for(const s2 of 'AB'){let k=''; for(let i=0;i<20;i++)k+=CL[Math.floor(R()*om.c)]; keys[s2]=k;}
await pg.fill('#omk_A',keys.A); await pg.fill('#omk_B',keys.B); await pg.click('#omkeys'); await pg.waitForTimeout(250);
ok(/the 20-item sheet, A–[DE], long bond, 4 per page/.test(await pg.textContent('#app'))&&/quarter-page sheets on long bond/.test(await pg.textContent('#app')),'the card: the 20-item sheet, long bond, 4 per page, quarter-page sheets');
await pg.fill('#omcopies','6');
const [pop]=await Promise.all([pg.context().waitForEvent('page'),pg.click('#omprint')]); await pop.waitForTimeout(300);
const ph=await pop.content(); ok((ph.match(/<svg/g)||[]).length===6&&(ph.match(/class="pg g4"/g)||[]).length===2&&/size:8.5in 13in/.test(ph)&&/class="cutv"/.test(ph),'6 copies: 2 long pages of 4, cut lines both ways');
await pop.close();
const mem=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); return window.__T.students().filter(s=>!s.dr&&window.__T.gbItemsS(s,it.t,it.c,it.sj).some(x=>x.id===id)).slice(0,3).map(s=>({id:s.id,sch:s.sch}));},iid);
const pick=async(name,buf)=>{await pg.focus('#omf'); await pg.setInputFiles('#omf',[{name:name+'.jpg',mimeType:'image/jpeg',buffer:buf}]); await pg.waitForTimeout(2000);};
const ansB=keys.B.slice(0,18)+keys.B.slice(18).split('').map(a=>CL[(CL.indexOf(a)+1)%om.c]).join('');
await pick('q1',await photo(om,{ans:ansB,set:'B',sch:mem[0].sch,rx:8})); d=await DATA();
ok(d.gbs[iid]&&d.gbs[iid].s[mem[0].id]===18&&d.gbr[iid].r[mem[0].id].s==='B','a 20-item sheet is read and saved: 18 / 20, set B');
await pick('q2',await photo({n:50,c:om.c,k:2,p:'l',keys:{}},{ans:keys.A,set:'A',sch:mem[1].sch,rx:8})); d=await DATA();
ok(d.gbs[iid].s[mem[1].id]===20,'the 50-item sheet printed before, for this quiz: read and saved, 20 / 20');
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();
})();
