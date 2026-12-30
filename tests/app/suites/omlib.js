// Shared by the answer-sheet class tests: realistic filled sheets photographed at random angles, light and blur.
const fs=require('fs'); const D=require('../lib').W;
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
async function pages(b){return {sheet:await b.newPage({viewport:{width:1700,height:1200},deviceScaleFactor:1}), cam:await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1})};}
// what a student does on each item: ok (one clear mark), blank, double (two marks), faint (a very light mark), erased (one mark + a badly erased one)
function fillPlan(r,n,C,want,rates){const L='ABCDE'.slice(0,C), out=[]; rates=rates||{blank:.03,double:.015,faint:.012,erased:.02};
  for(let i=0;i<n;i++){const u=r(); let kind='ok', a=want?want(i):L[Math.floor(r()*C)];
    if(u<rates.blank){kind='blank'; a='-';} else if(u<rates.blank+rates.double)kind='double'; else if(u<rates.blank+rates.double+rates.faint)kind='faint'; else if(u<rates.blank+rates.double+rates.faint+rates.erased)kind='erased';
    out.push({a,kind});}
  return out;}
// a camera shot of the sheet; shot = {rx,ry,rz,scale,light,blur,dim}
async function photo(P,pg,itemId,{plan,set,sch,C,name,noSet,shot,r,extraAfter}){
  const sv=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); const L=window.__T.omLayout(window.__T.omVer(it.om)); return {svg:window.__T.omSheetSvg(it,L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},itemId);
  const M=sv.L, L='ABCDE'.slice(0,C), mx=10, my=10;
  const box=(x,y,w,h,op,col)=>{const ww=w*(.82+r()*.2), hh=h*(.84+r()*.18); return `<rect x="${(mx+x-ww/2+(r()-.5)*.5).toFixed(2)}" y="${(my+y-hh/2+(r()-.5)*.5).toFixed(2)}" width="${ww.toFixed(2)}" height="${hh.toFixed(2)}" rx="${(ww*.3).toFixed(2)}" fill="${col||'#262626'}" opacity="${op}"/>`;};
  let ov='';
  plan.forEach((t,i)=>{const row=M.b[i]; if(!row)return; const j=L.indexOf(t.a);
    if(t.kind==='ok')ov+=box(row.xs[j],row.y,M.bw,M.bh,.88+r()*.1);
    if(t.kind==='double'){ov+=box(row.xs[j],row.y,M.bw,M.bh,.9); ov+=box(row.xs[(j+1+Math.floor(r()*(C-1)))%C],row.y,M.bw,M.bh,.9);}
    if(t.kind==='faint')ov+=box(row.xs[j],row.y,M.bw,M.bh,.28,'#555');
    if(t.kind==='erased'){ov+=box(row.xs[j],row.y,M.bw,M.bh,.92); ov+=box(row.xs[(j+2)%C],row.y,M.bw,M.bh,.16,'#666');}});
  (extraAfter||[]).forEach(i=>{const row=M.b[i]; if(row)ov+=box(row.xs[0],row.y,M.bw,M.bh,.9);});
  if(!noSet){const p=M.sets['ABCD'.indexOf(set)]; ov+=box(p.x,p.y,3.4,4.8,.9);}
  String(sch).replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[Number(dg)],M.id.bw,M.id.bh,.9);});
  ov+=`<text x="${mx+22}" y="${my+10}" font-size="4.2" font-family="cursive" fill="#1a3a9a">${String(name||'').replace(/[<&]/g,'')}</text>`;
  const full=sv.svg.replace('</svg>',ov+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,'width="1600" height="'+Math.round(1600*M.sh/M.sw)+'"');
  await P.sheet.setContent(`<html><body style="margin:0;background:#fff"><div id="s" style="width:1600px;display:inline-block">${full}</div></body></html>`);
  const png=(await (await P.sheet.$('#s')).screenshot()).toString('base64'); const cs=Object.assign({},shot);
  await P.cam.setContent(`<html><body style="margin:0;width:1280px;height:720px;overflow:hidden;background:linear-gradient(120deg,#5a4632,#3b2d20);perspective:900px;display:flex;align-items:center;justify-content:center">
    <img id="p" src="data:image/png;base64,${png}" style="width:${Math.round(1100*cs.scale)}px;transform:rotateX(${cs.rx}deg) rotateY(${cs.ry}deg) rotateZ(${cs.rz}deg);filter:blur(${cs.blur}px) brightness(${cs.dim||1})">
    <div style="position:absolute;inset:0;background:radial-gradient(circle at 20% 30%,rgba(0,0,0,0) 0%,rgba(0,0,0,${cs.light}) 75%)"></div></body></html>`);
  await P.cam.waitForTimeout(60);
  for(let g=0;g<8;g++){const bb=await P.cam.evaluate(()=>{const q=document.getElementById('p').getBoundingClientRect(); return [q.left,q.top,q.right,q.bottom];});
    if(bb[0]>=8&&bb[1]>=8&&bb[2]<=1272&&bb[3]<=712)break; cs.scale*=0.88; await P.cam.evaluate(w=>{document.getElementById('p').style.width=w+'px';},Math.round(1100*cs.scale)); await P.cam.waitForTimeout(40);}
  return await P.cam.screenshot({type:'jpeg',quality:72});
}
function randShot(q){return {rx:(q()-.5)*50,ry:(q()-.5)*30,rz:[0,0,0,180,90,-90][Math.floor(q()*6)]+(q()-.5)*16,scale:.55+q()*.45,light:q()*.55,blur:q()*1.2,dim:.55+q()*.45};}
module.exports={rng,pages,fillPlan,photo,randShot,D};
