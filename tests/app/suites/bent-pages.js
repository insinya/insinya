// Bent and folded answer sheets (v99): read right, or asked about, or refused ("flatten it"), never silently wrong.
/* bent and folded sheets: the page bulges toward the camera (dome), or was folded in half across (fold-y) or lengthwise (fold-x).
   Strength k: how much nearer the camera the highest point is, as a share of the camera's distance (0.04 = 2 cm at 50 cm). */
const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W, PREV=process.env.PREVIEW||D+'preview.html';
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
(async()=>{
const b=await chromium.launch(); const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+PREV+'?terms&gb'); await pg.waitForTimeout(1500);
const sp=await b.newPage({viewport:{width:1700,height:1200}});
const st=await pg.evaluate(()=>window.__T.students()[0]); const sch=String(st.sch); const R=rng(84);
async function photo(o,{ans,set,shape,k,rz=90,rx=6,frame=[1920,1080]}){
  const sv=await pg.evaluate(o=>{const L=window.__T.omLayout(window.__T.omVer(o)); return {svg:window.__T.omSheetSvg({id:'x',n:'Exam',om:o},L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},o);
  const M=sv.L, box=(x,y,w,h)=>`<rect x="${10+x-w*.45}" y="${10+y-h*.45}" width="${w*.9}" height="${h*.9}" rx="${w*.3}" fill="#222" opacity=".9"/>`;
  let ov=''; ans.split('').forEach((a,i)=>{if(a!=='-')ov+=box(M.b[i].xs['ABCDE'.indexOf(a)],M.b[i].y,M.bw,M.bh);});
  ov+=box(M.sets['ABCD'.indexOf(set)].x,M.sets[0].y,3.4,4.8); sch.replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[+dg],M.id.bw,M.id.bh);});
  const Wp=1600, Hp=Math.round(1600*M.sh/M.sw);
  const full=sv.svg.replace('</svg>',ov+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,`width="${Wp}" height="${Hp}"`);
  await sp.setContent(`<html><body style="margin:0"><div id="s" style="width:${Wp}px;display:inline-block;overflow:hidden">${full}</div></body></html>`);
  const png=(await (await sp.$('#s')).screenshot()).toString('base64');
  /* the bend: each point moves away from the page centre as the page rises toward the camera */
  const warped=await sp.evaluate(async([png,shape,k])=>{const im=new Image(); im.src='data:image/png;base64,'+png; await im.decode(); const W=im.width,H=im.height;
    const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.drawImage(im,0,0); const src=x.getImageData(0,0,W,H), out=x.createImageData(W,H);
    const z=(u,v)=>shape==='dome'?k*Math.cos(u*Math.PI/2)*Math.cos(v*Math.PI/2):shape==='fold-y'?k*(1-Math.abs(v)):shape==='fold-x'?k*(1-Math.abs(u)):
      /* shapes the reader's page model does not have: a bulge off to one side, an S-shaped wave, a sheet folded in quarters */
      shape==='dome-off'?k*Math.max(0,1-((u+0.35)*(u+0.35)+(v-0.3)*(v-0.3))/0.9):shape==='wave'?k*Math.pow(Math.sin(Math.PI*(v+1)),2)*Math.cos(u*Math.PI/2):shape==='quarters'?k*(1-Math.abs(u))*(1-Math.abs(v)):0;
    for(let py=0;py<H;py++)for(let px=0;px<W;px++){const pu=(px-W/2)/(W/2), pv=(py-H/2)/(H/2); let u=pu,v=pv; for(let it=0;it<4;it++){const s=1-z(u,v); u=pu*s; v=pv*s;}
      const sx=Math.round(u*W/2+W/2), sy=Math.round(v*H/2+H/2), o=(py*W+px)*4; if(sx<0||sy<0||sx>=W||sy>=H){out.data[o]=74;out.data[o+1]=58;out.data[o+2]=42;out.data[o+3]=255;continue;}
      const i=(sy*W+sx)*4; let sh=1; if(shape==='fold-y')sh=1-0.10*Math.max(0,1-Math.abs(v)*40); if(shape==='fold-x')sh=1-0.10*Math.max(0,1-Math.abs(u)*40);
      out.data[o]=src.data[i]*sh; out.data[o+1]=src.data[i+1]*sh; out.data[o+2]=src.data[i+2]*sh; out.data[o+3]=255;}
    x.putImageData(out,0,0); return c.toDataURL('image/png').split(',')[1];},[png,shape,k]);
  const cam=await b.newPage({viewport:{width:frame[0],height:frame[1]}}); let w=frame[0];
  await cam.setContent(`<html><body style="margin:0;width:${frame[0]}px;height:${frame[1]}px;overflow:hidden;background:#4a3a2a;perspective:${Math.round(frame[0]*0.7)}px;display:flex;align-items:center;justify-content:center"><img src="data:image/png;base64,${warped}" style="width:${w}px;transform:rotateX(${rx}deg) rotateZ(${rz}deg);filter:blur(${process.env.BLUR||'.4'}px)"></body></html>`);
  await cam.waitForTimeout(60);
  for(let g=0;g<30;g++){const bb=await cam.evaluate(()=>{const r=document.querySelector('img').getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom];});
    if(bb[0]>=8&&bb[1]>=8&&bb[2]<=frame[0]-8&&bb[3]<=frame[1]-8)break; w=Math.round(w*0.92); await cam.evaluate(w=>{document.querySelector('img').style.width=w+'px';},w); await cam.waitForTimeout(30);}
  const jpg=await cam.screenshot({type:'jpeg',quality:Number(process.env.JQ||82)}); await cam.close();
  if(process.env.SAVE){fs.mkdirSync(D+'results/bent',{recursive:true}); fs.writeFileSync(D+`results/bent/${o.n}-${o.p}-${shape}-${k}.jpg`,jpg);}
  return jpg;
}
const read=(buf,o)=>pg.evaluate(async([b64,o])=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const x=c.getContext('2d'); x.drawImage(im,0,0);
  const r=window.__T.omRead(x.getImageData(0,0,c.width,c.height),o); return {ef:r.edgeFit||null,eu:r.edgeU,rbend:r.bend,redge:r.edge,ok:r.ok,bentFl:!!r.bentFl,why:r.why,ans:r.ok?r.ans.join(''):'',set:r.set,idd:r.idd,bend:r.bend,edge:r.edge,fli:r.ok?r.fl.map(f=>f.i):[],idImg:r.idImg||''};},[buf.toString('base64'),o]);
let sheets=[{n:200,c:5,k:4,p:'l'},{n:200,c:4,k:4,p:'s'},{n:100,c:5,k:4,p:'l'},{n:50,c:4,k:4,p:'s'},{n:20,c:4,k:4,p:'l',q:1},{n:20,c:5,k:4,p:'s',q:1}];
if(process.env.ONLY)sheets=sheets.filter(o=>process.env.ONLY.split(',').indexOf(String(o.n))>=0);
const shapes=(process.env.SHAPES||'dome,fold-y,fold-x').split(','), ks=(process.env.KS||'0.02,0.04,0.06').split(',').map(Number);
let tot=0, readN=0, wrongTot=0, flagTot=0, mildBad=0; const table=[], wrongWhy=[], noNum=[], nearLimit=[];
for(const o of sheets){o.keys={}; const L='ABCDE'.slice(0,o.c);
  for(const shape of shapes)for(const k of ks){const ans=Array.from({length:o.n},()=>R()<0.03?'-':L[Math.floor(R()*o.c)]).join('');
    const jpg=await photo(o,{ans,set:'B',shape,k,rz:o.n===200?90:0}); const r=await read(jpg,o); tot++;
    let w=0; if(r.ok){readN++; for(let i=0;i<o.n;i++)if(r.ans[i]!==ans[i]&&r.fli.indexOf(i)<0)w++;} wrongTot+=w; flagTot+=r.fli.length;
    const tag=`${o.n} ${o.p==='l'?'long':'short'} ${shape} ${k}`; if(!r.ok&&(/^(small|fewch)$/.test(r.why)||(r.why==='old'&&k<=0.04)))wrongWhy.push(tag+' ('+r.why+')'); if(!r.ok&&r.why==='bent'&&r.redge==null)noNum.push(tag); if(r.ok&&k<=0.04&&(r.eu||0)>3.5)nearLimit.push(tag+' ('+r.eu+' mm)');
    const bad=!r.ok||w>0||r.set!=='B'||r.idd!==sch.replace(/\D/g,''); if(bad&&k<=0.04)mildBad++;
    /* a photo that fails (an answer wrong and not asked about, or a sheet bent up to 4% not read right) is kept, with its answers,
       so the exact photo GitHub's computer made can be read again elsewhere */
    if(w>0||(bad&&k<=0.04)||(r.ok&&k<=0.04&&(r.eu||0)>3.5)){const dir=D+'results/bent-photos-to-check/'; fs.mkdirSync(dir,{recursive:true}); const nm=`${o.n}-${o.p}-${shape}-${k}${process.env.BLUR?'-blur'+process.env.BLUR:''}`; fs.writeFileSync(dir+nm+'.jpg',jpg); fs.writeFileSync(dir+nm+'.json',JSON.stringify({sheet:o,answers:ans,set:'B',id:sch,result:r}));}
    const line=`${o.n} ${o.p==='l'?'long':'short'} ${shape} ${k}: ${r.ok?`${w} wrong, ${r.fli.length} asked, set ${r.set}, id ${r.idd===sch.replace(/\D/g,'')?'ok':r.idd}, moved ${r.bend} mm, edge ${r.edge} mm`:'not read ('+r.why+')'}`; console.log('  '+line+(r.ef?` [fit top ${r.ef.top} (pred ${r.ef.pt}) bot ${r.ef.bot} (pred ${r.ef.pb})]`:'')+(!r.ok&&r.redge!=null?` [moved ${r.rbend} mm, edge ${r.redge} mm]`:'')); if(r.ok&&r.bentFl)console.log('    (marked: check before saving)'); if(process.env.SAVE&&r.idImg)fs.writeFileSync(D+`results/bent/id-${o.n}-${shape}-${k}.jpg`,Buffer.from(r.idImg.split(',')[1],'base64'));}}
console.log('bent photos:',tot,'read:',readN,'wrong (not asked):',wrongTot,'asked:',flagTot);
ok(wrongTot===0,'no answer read wrong without being asked about, however bent');
ok(!wrongWhy.length,'a bent page is never taken for a smaller sheet or one with fewer choices, nor (bent up to 4%) for an old sheet (v101)'+(wrongWhy.length?': '+wrongWhy.join(', '):''));
ok(!noNum.length,'a page refused as too bent says how bent it was (v101)'+(noNum.length?': '+noNum.join(', '):''));
if(!process.env.STRICT_ONLY)ok(!nearLimit.length,'sheets bent up to 4% stay well inside the edge limit: under 3.5 of the 5.5 mm, once the fitted shape explains the move (v101)'+(nearLimit.length?': '+nearLimit.join(', '):''));
if(!process.env.STRICT_ONLY)ok(mildBad===0,'bent up to 4% (2 cm at 50 cm): every sheet read, every answer, ID and set right');
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();
})();
