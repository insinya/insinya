// The answer-sheet reader with one corner square hidden (v97).
/* v97: a sheet with one corner square hidden is read from the other three, marked, and never saved without the teacher.
   Part 1: the reader on made-up photos (each corner covered by a cable, a hand or a folded edge; tilted like a webcam).
   Part 2: in the app, Choose files: the review says a corner was hidden, nothing is saved until Save. */
const {chromium}=require('playwright'); const fs=require('fs');
const W0=require('../lib').W, PREV=process.env.PREVIEW||W0+'preview.html';
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
(async()=>{
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:768}}); const pg=await ctx.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+PREV+'?terms&gb'); await pg.waitForTimeout(1500);
const sp=await b.newPage({viewport:{width:1700,height:1200}}), cam=await b.newPage({viewport:{width:1280,height:720}});
/* a covered corner: k 0 top-left, 1 top-right, 2 bottom-right, 3 bottom-left (sheet mm, margins 10) */
function cover(kind,k,M){
  const W=M.sw-20, H=M.sh-20, cx=10+(k===1||k===2?W:0), cy=10+(k>=2?H:0), sx=k===1||k===2?-1:1, sy=k>=2?-1:1;
  if(kind==='cable')return `<path d="M ${cx-sx*14} ${cy+sy*16} C ${cx+sx*2} ${cy+sy*4}, ${cx+sx*6} ${cy-sy*3}, ${cx+sx*30} ${cy-sy*16}" stroke="#151515" stroke-width="5.5" fill="none" stroke-linecap="round"/>`;
  if(kind==='hand')return `<ellipse cx="${cx-sx*3}" cy="${cy-sy*2}" rx="15" ry="11" fill="#b9825f"/><ellipse cx="${cx+sx*9}" cy="${cy+sy*1}" rx="9" ry="4" fill="#c48d6a" transform="rotate(${sx*sy*25} ${cx+sx*9} ${cy+sy*1})"/>`;
  /* a folded corner: the square is folded under, paper colour, a fold line */
  return `<polygon points="${cx-sx*10},${cy-sy*10} ${cx+sx*13},${cy-sy*10} ${cx-sx*10},${cy+sy*13}" fill="#4a3a2a"/><line x1="${cx+sx*13}" y1="${cy-sy*10}" x2="${cx-sx*10}" y2="${cy+sy*13}" stroke="#bbb" stroke-width=".4"/>`;
}
async function photo(iid,{sch,set,ans,cov,cov2,rx=10,ry=0,rz=0,w=1060,blur=0.4,bg='#4a3a2a'}){
  const sv=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); const L=window.__T.omLayout(window.__T.omVer(it.om)); return {svg:window.__T.omSheetSvg(it,L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},iid);
  const M=sv.L, box=(x,y,w2,h)=>`<rect x="${10+x-w2*.45}" y="${10+y-h*.45}" width="${w2*.9}" height="${h*.9}" rx="${w2*.3}" fill="#222" opacity=".9"/>`;
  let ov=''; ans.split('').forEach((a,i)=>{ov+=box(M.b[i].xs['ABCDE'.indexOf(a)],M.b[i].y,M.bw,M.bh);});
  ov+=box(M.sets['ABCD'.indexOf(set)].x,M.sets[0].y,3.4,4.8);
  String(sch).replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[Number(dg)],M.id.bw,M.id.bh);});
  if(cov)ov+=cover(cov[0],cov[1],M); if(cov2)ov+=cover(cov2[0],cov2[1],M);
  const full=sv.svg.replace('</svg>',ov+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,'width="1600" height="'+Math.round(1600*M.sh/M.sw)+'"');
  await sp.setContent(`<html><body style="margin:0"><div id="s" style="width:1600px;display:inline-block;overflow:hidden">${full}</div></body></html>`);
  const png=(await (await sp.$('#s')).screenshot()).toString('base64');
  await cam.setContent(`<html><body style="margin:0;width:1280px;height:720px;overflow:hidden;background:${bg};perspective:900px;display:flex;align-items:center;justify-content:center"><img src="data:image/png;base64,${png}" style="width:${w}px;transform:rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg);filter:blur(${blur}px)"></body></html>`);
  await cam.waitForTimeout(80);
  for(let g=0;g<8;g++){const bb=await cam.evaluate(()=>{const r=document.querySelector('img').getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom];});
    if(bb[0]>=8&&bb[1]>=8&&bb[2]<=1272&&bb[3]<=712)break; w=Math.round(w*0.9); await cam.evaluate(w=>{document.querySelector('img').style.width=w+'px';},w); await cam.waitForTimeout(40);}
  const jpg=await cam.screenshot({type:'jpeg',quality:82}); if(process.env.SAVE){fs.mkdirSync('/tmp/hidden-corner',{recursive:true}); fs.writeFileSync('/tmp/hidden-corner/p'+(photo.n=(photo.n||0)+1)+'.jpg',jpg);} return jpg;
}
const read=(buf,iid)=>pg.evaluate(async([b64,id])=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const x=c.getContext('2d'); x.drawImage(im,0,0);
  const t0=performance.now(); const r=window.__T.omRead(x.getImageData(0,0,c.width,c.height),window.__DATA.gbi[id].om); return {ok:r.ok,why:r.why,ans:r.ok?r.ans.join(''):'',set:r.set,idd:r.idd,c3:!!r.c3,fl:r.ok?r.fl.length:0,fli:r.ok?r.fl.map(f=>f.i):[],ms:Math.round(performance.now()-t0)};},[buf.toString('base64'),iid]);

/* ---------- part 1: the reader ---------- */
const st=await pg.evaluate(()=>window.__T.students()[0]); const sch=String(st.sch);
const exams=[];
for(const [n,c,p] of [[50,4,'s'],[100,5,'l']]){const R=rng(n+c), L='ABCDE'.slice(0,c), keys={}; for(const s of 'ABCD'){let k=''; for(let i=0;i<n;i++)k+=L[Math.floor(R()*c)]; keys[s]=k;}
  const id='c3x'+n; await pg.evaluate(([id,n,c,p,keys])=>{window.__FDB.raw.set('gbi',id,{t:'p',c:'e',n:'Corner test '+n,mx:n,day:20261231,b:[],ts:1,om:{n,c,k:4,p,keys}}); window.__FDB.raw.set('gbr',id,{r:{}});},[id,n,c,p,keys]);
  exams.push({id,n,c,L,R});}
await pg.waitForTimeout(250);
let tilts=[{rx:0,rz:0},{rx:14,rz:-3},{rx:24,rz:2},{rx:-18,ry:8,rz:4},{rx:10,rz:180}];
if(process.env.RAND){const q=rng(Number(process.env.RAND)); tilts=Array.from({length:6},()=>({rx:(q()-.5)*44,ry:(q()-.5)*20,rz:[0,0,0,180,90,-90][Math.floor(q()*6)]+(q()-.5)*12,blur:q()*1.1}));}
const kinds=['cable','hand','fold'];
let mxms=0, nread=0, mild=0, mildRead=0, tot=0, read3=0, wrongItems=0, idOk=0, setOk=0, slow=0, why={};
for(const ex of exams){
  for(let k=0;k<4;k++)for(let t=0;t<tilts.length;t++){const kind=kinds[(k+t)%3], tl=tilts[t];
    const ans=Array.from({length:ex.n},()=>ex.L[Math.floor(ex.R()*ex.c)]).join(''), set='ABCD'[(k+t)%4];
    const r=await read(await photo(ex.id,{sch,set,ans,cov:[kind,k],...tl}),ex.id); tot++; const isMild=Math.abs(tl.rx||0)<20&&Math.abs(tl.ry||0)<12; if(isMild){mild++; if(r.ok)mildRead++;}
    if(!r.ok){why[r.why]=(why[r.why]||0)+1; console.log(`  ${ex.n} items, ${kind} over corner ${k}, tilt ${JSON.stringify(tl)}: not read (${r.why})`); continue;}
    nread++; if(r.c3)read3++; else console.log(`  ${ex.n} items, ${kind} over corner ${k}: the covered corner still showed enough: read from 4 corners`);
    let w=0; for(let i=0;i<ex.n;i++)if(r.ans[i]!==ans[i]&&r.fli.indexOf(i)<0)w++; wrongItems+=w;
    if(r.idd===sch.replace(/\D/g,''))idOk++; if(r.set===set)setOk++; if(r.ms>1500)slow++; mxms=Math.max(mxms,r.ms);
    if(w||r.set!==set)console.log(`  ${ex.n} items, ${kind} over corner ${k}, tilt ${JSON.stringify(tl)}: ${w} wrong, set ${r.set}/${set}, flags ${r.fl}`);}
}
console.log('covered sheets:',tot,'read:',nread,'of them from 3 corners:',read3,'wrong items:',wrongItems,'ID right:',idOk,'set right:',setOk,'not read:',JSON.stringify(why),'slowest ms:',mxms);
ok(mildRead===mild,`one corner hidden, sheet slanted under 20 degrees: every one read (${mildRead} of ${mild}); steeper: ${nread-mildRead} of ${tot-mild} read, the rest asked to be taken again`);
ok(wrongItems===0,'no answer read wrong on any of them (a row the app asks about is not counted as wrong)');
ok(idOk===nread&&setOk===nread,'school ID and set read right on every one read');
ok(slow===0,'each read in under 1.5 s');
if(process.env.RAND){console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); return;}
/* nothing hidden: never marked as read from 3 corners */
let plain=0, plain3=0, pw=0;
for(const ex of exams)for(let t=0;t<tilts.length;t++){const ans=Array.from({length:ex.n},()=>ex.L[Math.floor(ex.R()*ex.c)]).join('');
  const r=await read(await photo(ex.id,{sch,set:'B',ans,...tilts[t]}),ex.id); if(r.ok){plain++; if(r.c3)plain3++; for(let i=0;i<ex.n;i++)if(r.ans[i]!==ans[i])pw++;}}
ok(plain===exams.length*tilts.length,`all four corners in view: every sheet read (${plain})`);
ok(plain3===0,'all four corners in view: none marked as read from 3 corners');
ok(pw===0,'all four corners in view: no answer wrong');
/* two corners hidden: refused, never guessed */
let two=0, twoBad=0;
for(const [a,c2] of [[0,1],[1,2],[0,2],[3,1]]){const ex=exams[0], ans=Array.from({length:ex.n},()=>ex.L[Math.floor(ex.R()*ex.c)]).join('');
  const r=await read(await photo(ex.id,{sch,set:'A',ans,cov:['cable',a],cov2:['hand',c2],rx:12}),ex.id);
  if(!r.ok)two++; else {let w=0; for(let i=0;i<ex.n;i++)if(r.ans[i]!==ans[i])w++; if(w)twoBad++;}}
ok(twoBad===0,`two corners hidden: never read wrong (${two} of 4 refused)`);
/* ---------- part 2: in the app ---------- */
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200);
let cat='e'; if(await pg.$eval('[data-gba="e"]',e=>e.disabled))cat='q';
await pg.click(`[data-gba="${cat}"]`); await pg.waitForTimeout(150);
await pg.fill('#gfn','Corner exam'); await pg.check('#gfo'); await pg.waitForTimeout(100);
await pg.fill('#gfon','40'); await pg.dispatchEvent('#gfon','input'); await pg.selectOption('#gfok','2'); await pg.selectOption('#gfop','s');
await pg.click('#gfsave'); await pg.waitForTimeout(300);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
let d=await DATA(); const iid=Object.keys(d.gbi).find(k=>d.gbi[k].n==='Corner exam');
await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{b:['BSIT 1A']}),iid); await pg.waitForTimeout(200);
if(!(await pg.$('#omkeys'))){await pg.click(`[data-gbo="${iid}"]`); await pg.waitForTimeout(200);}
const R=rng(5), keys={}; for(const s of 'AB'){let k=''; for(let i=0;i<40;i++)k+='ABCD'[Math.floor(R()*4)]; keys[s]=k;}
await pg.fill('#omk_A',keys.A); await pg.fill('#omk_B',keys.B); await pg.click('#omkeys'); await pg.waitForTimeout(200);
const mem=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); return window.__T.students().filter(s=>!s.dr&&window.__T.gbItemsS(s,it.t,it.c,it.sj).some(x=>x.id===id)).slice(0,3).map(s=>({id:s.id,sch:s.sch}));},iid);
const pick=async(name,buf)=>{await pg.focus('#omf'); await pg.setInputFiles('#omf',[{name:name+'.jpg',mimeType:'image/jpeg',buffer:buf}]); await pg.waitForTimeout(1500);};
const ansB=keys.B.slice(0,37)+keys.B.slice(37).split('').map(a=>'ABCD'[('ABCD'.indexOf(a)+1)%4]).join('');   /* 37 / 40 */
await pick('covered',await photo(iid,{sch:mem[0].sch,set:'B',ans:ansB,cov:['cable',1],rx:14}));
d=await DATA(); let t=await pg.textContent('#omrev').catch(()=>'');
ok(!(d.gbs[iid]&&d.gbs[iid].s&&d.gbs[iid].s[mem[0].id]!==undefined),'a sheet read from 3 corners is not saved by itself');
ok(/One corner square was hidden/.test(t)&&/read from the other three/.test(t),'the review says one corner was hidden');
const cols=await pg.$$eval('#omrev .omcols > div',ds=>ds.map(d=>d.children.length));
ok(cols.join(',')==='17,17,6','the review lists the 40 answers in the sheet\'s own columns (17, 17, 6)');
await pg.click('#omrev [data-omrev="ok"]'); await pg.waitForTimeout(300); d=await DATA();
ok(d.gbs[iid].s[mem[0].id]===37&&d.gbr[iid].r[mem[0].id].s==='B','after Save: 37 / 40 saved with set B');
await pick('clear',await photo(iid,{sch:mem[1].sch,set:'A',ans:keys.A,rx:14})); d=await DATA();
ok(d.gbs[iid].s[mem[1].id]===40,'a sheet with all four corners still saves by itself: 40 / 40');
/* the batch: a covered sheet is no longer listed as "could not find a sheet" */
await pg.setInputFiles('#omf',[{name:'c1.jpg',mimeType:'image/jpeg',buffer:await photo(iid,{sch:mem[2].sch,set:'A',ans:keys.A,cov:['hand',3],rx:10})},{name:'c2.jpg',mimeType:'image/jpeg',buffer:await photo(iid,{sch:mem[1].sch,set:'A',ans:keys.A,rx:6})}]);
await pg.waitForTimeout(3500); t=await pg.textContent('#app');
ok(!/Could not find a sheet in: c1\.jpg/.test(t),'in a batch the covered sheet is read, not listed as "could not find a sheet"');
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();
})();
