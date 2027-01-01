// Sheets not read get the true reason (v101): a flat old, smaller or fewer-choice sheet is still named as such.
/* v101: the reason given for a sheet not read is the true one. A bent page is told to flatten (the reader tests check that it is never
   called an old or wrong sheet); these check the other way: a flat sheet that really is old, smaller, or has fewer choices is still
   told so, so the teacher hands out the right sheet. */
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
  if(process.env.SAVE){fs.mkdirSync(D+'results/reasons',{recursive:true}); fs.writeFileSync(D+'results/reasons/p'+(photo.n=(photo.n||0)+1)+'.jpg',jpg);}
  return jpg;
}
const read=(buf,o,scale)=>pg.evaluate(async([b64,o,scale])=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const k=scale?Math.min(1,scale/Math.max(im.width,im.height)):1, c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); const x=c.getContext('2d'); x.drawImage(im,0,0,c.width,c.height);
  const t0=performance.now(); const r=window.__T.omRead(x.getImageData(0,0,c.width,c.height),o); return {ok:r.ok,why:r.why,need:r.need,ans:r.ok?r.ans.join(''):'',set:r.set,idd:r.idd,c3:!!r.c3,fli:r.ok?r.fl.map(f=>f.i):[],ms:Math.round(performance.now()-t0)};},[buf.toString('base64'),o,scale||0]);
const st=await pg.evaluate(()=>window.__T.students()[0]); const sch=String(st.sch);
const drop3=svg=>{const m=[...svg.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="3.6" height="3.6" fill="#000"\/>/g)]; const far=m.reduce((a,b)=>+b[1]>+a[1]?b:a); return svg.replace(far[0],'');};
const ans=n=>Array.from({length:n},(_,i)=>'ABCD'[(i*7)%4]).join('');
/* an old sheet: printed before the always-printed mark (the right-hand mark on the bottom edge) */
{const o={n:40,c:4,k:4,p:'s',keys:{}}; const orig=photo; let svgHook=true;
 const sv0=sp.setContent.bind(sp); sp.setContent=async h=>{if(svgHook)h=drop3(h); return sv0(h);};
 const r=await read(await photo(o,{ans:ans(40),set:'B',sch,rx:6}),o); svgHook=false; sp.setContent=sv0;
 console.log('old sheet:',JSON.stringify({ok:r.ok,why:r.why}));
 ok((r.ok||r.why==='old')&&r.why!=='bent','a flat sheet printed before the always-printed mark: read as this exam\'s sheet, as in v100 (never called bent)');}
{const sheet={n:100,c:4,k:4,p:'l',keys:{}}, exam={n:150,c:4,k:4,p:'l',keys:{}};
 const r=await read(await photo(sheet,{ans:ans(100),set:'B',sch,rx:6}),exam); console.log('small:',JSON.stringify({ok:r.ok,why:r.why,need:r.need}));
 ok(!r.ok&&r.why==='small'&&r.need===200,'a flat 100-item sheet for a 150-item exam: "too small", the 200-item sheet named (not "bent")');}
{const sheet={n:50,c:4,k:4,p:'s',keys:{}}, exam={n:50,c:5,k:4,p:'s',keys:{}};
 const r=await read(await photo(sheet,{ans:ans(50),set:'B',sch,rx:6}),exam); console.log('fewch:',JSON.stringify({ok:r.ok,why:r.why}));
 ok(!r.ok&&r.why==='fewch','a flat A-D sheet for an A-E exam: "too few choices" (not "bent")');}
{const sheet={n:20,c:4,k:4,p:'s',q:1,keys:{}}, exam={n:30,c:4,k:4,p:'s',q:1,keys:{}};
 const r=await read(await photo(sheet,{ans:ans(20),set:'B',sch,rx:6}),exam); console.log('small 20:',JSON.stringify({ok:r.ok,why:r.why,need:r.need}));
 ok(!r.ok&&r.why==='small','a flat 20-item sheet for a 30-item exam: "too small" (not "bent")');}
{const o={n:50,c:4,k:4,p:'s',keys:{}}; const r=await read(await photo(o,{ans:ans(50),set:'B',sch,rx:6}),o);
 ok(r.ok&&r.set==='B'&&r.idd===sch.replace(/\D/g,''),'the same flat sheet for its own exam: read');}
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();
})();