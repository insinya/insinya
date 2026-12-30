const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W;
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
(async()=>{
const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:900,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>/qrcode/.test(r.request().url())?r.fulfill({path:D+'node_modules/qrcode-generator/qrcode.js',contentType:'application/javascript'}):r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const N=Number(process.argv[2]||50), C=Number(process.argv[4]||4), K=4, PAPER=process.argv[5]||'s', RAND=Number(process.argv[3]||0);
const R=rng(7+N+C); const L='ABCDE'.slice(0,C);
const keys={}; for(const s of 'ABCD'){let k=''; for(let i=0;i<N;i++)k+=L[Math.floor(R()*C)]; keys[s]=k;}
await pg.evaluate(([N,K,C,keys,PAPER])=>{window.__FDB.raw.set('gbi','ox',{t:'p',c:'e',n:'Prelim exam',mx:N,day:20261204,b:[],ts:1,om:{n:N,c:C,k:K,p:PAPER,keys}}); window.__FDB.raw.set('gbr','ox',{r:{}});},[N,K,C,keys,PAPER]);
await pg.waitForTimeout(200);
let cases0=null; const studs=await pg.evaluate(()=>window.__T.students().slice(0,10).map(s=>({id:s.id,name:s.name,blk:s.blk,sch:s.sch})));
const cases=[
 {nm:'flat, good light',rx:0,ry:0,rz:0,scale:.95,light:0,blur:0},
 {nm:'tilted 15 deg',rx:15,ry:-8,rz:4,scale:.9,light:.25,blur:.5},
 {nm:'tilted 25 deg, shadow',rx:25,ry:10,rz:-6,scale:.85,light:.45,blur:.7},
 {nm:'upside down',rx:8,ry:0,rz:180,scale:.9,light:.2,blur:.4},
 {nm:'phone held upright (sheet sideways)',rx:5,ry:5,rz:90,scale:.62,light:.2,blur:.4},
 {nm:'small in frame',rx:10,ry:0,rz:-3,scale:.6,light:.3,blur:.6},
 {nm:'dim room',rx:12,ry:-5,rz:2,scale:.9,light:.2,blur:.6,dim:.55},
 {nm:'strong blur',rx:8,ry:4,rz:1,scale:.9,light:.2,blur:1.3},
 {nm:'tilted 20 deg, side light',rx:-20,ry:12,rz:-8,scale:.85,light:.5,blur:.6},
 {nm:'flat, very close',rx:3,ry:0,rz:0,scale:1.02,light:.15,blur:.4},
];
if(RAND){const q=rng(999+N); cases.length=0; for(let i=0;i<RAND;i++)cases.push({nm:'random '+i,rx:(q()-.5)*50,ry:(q()-.5)*30,rz:[0,0,0,180,90,-90][Math.floor(q()*6)]+(q()-.5)*16,scale:.55+q()*.45,light:q()*.55,blur:q()*1.2,dim:.55+q()*.45});}
let tot={items:0,wrong:0,flagNeeded:0,flagMissed:0,falseFlags:0,sheets:0,read:0,qr:0,set:0}; /* qr = school ID read right */
const sheet=await b.newPage({viewport:{width:1700,height:1200},deviceScaleFactor:1});
const LOW=process.env.LOW; const cam=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:LOW?0.5:1});
for(let ci=0;ci<cases.length;ci++){
  const cs=cases[ci], st=studs[ci%studs.length], r=rng(100+ci);
  const set='ABCD'[ci%4], truth=[], marks=[];
  for(let i=0;i<N;i++){
    const u=r(); let kind='ok', a=L[Math.floor(r()*C)];
    if(u<0.04){kind='blank';a='-';} else if(u<0.06){kind='double';} else if(u<0.08){kind='faint';} else if(u<0.11){kind='erased';}
    truth.push({a,kind});
  }
  const svg=await pg.evaluate(([st,N])=>{const it=Object.assign({id:'ox'},window.__DATA.gbi.ox); const L=window.__T.omLayout(window.__T.omVer(it.om)); return {svg:window.__T.omSheetSvg(it,L),L:{W:L.W,H:L.H,b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},[st,N]);
  // marks in mm
  const M=svg.L, mx=10,my=10, PC=process.env.PEN, PO=Number(process.env.PENOP)||0;
  /* a shaded box: a filled rounded rectangle, a little off-centre and not quite the box's size, as a hand does it */
  const box=(x,y,w,h,op,col)=>{const ww=w*(.82+r()*.2), hh=h*(.84+r()*.18); return `<rect x="${(mx+x-ww/2+(r()-.5)*.5).toFixed(2)}" y="${(my+y-hh/2+(r()-.5)*.5).toFixed(2)}" width="${ww.toFixed(2)}" height="${hh.toFixed(2)}" rx="${(ww*.3).toFixed(2)}" fill="${col||PC||'#262626'}" opacity="${op}"/>`;};
  const pen=(x,y,d,op,col)=>box(x,y,M.bw,M.bh,op,col);
  let ov='';
  truth.forEach((t,i)=>{const row=M.b[i]; const j=L.indexOf(t.a);
    if(t.kind==='ok')ov+=pen(row.xs[j],row.y,0,(PO||.88)+r()*.1);
    if(t.kind==='double'){ov+=pen(row.xs[j],row.y,M.d,.9); ov+=pen(row.xs[(j+1)%C],row.y,M.d,.9);}
    if(t.kind==='faint')ov+=pen(row.xs[j],row.y,M.d,.28,'#555');
    if(t.kind==='erased'){ov+=pen(row.xs[j],row.y,M.d,.92); const e=(j+2)%C; ov+=pen(row.xs[e],row.y,M.d,.16,'#666');}
  });
  {const p=M.sets['ABCD'.indexOf(set)]; ov+=box(p.x,p.y,3.4,4.8,(PO||.9));}
  String(st.sch).replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[Number(dg)],M.id.bw,M.id.bh,(PO||.9));});
  const full=svg.svg.replace('</svg>',ov+'</svg>');
  await sheet.setContent(`<html><body style="margin:0;background:#fff"><div id="s" style="width:1600px;display:inline-block">${full.replace(/width="[\d.]+mm" height="[\d.]+mm"/,'width="1600" height="'+Math.round(1600*M.sh/M.sw)+'"')}</div></body></html>`);
  const png=await (await sheet.$('#s')).screenshot();
  const b64=png.toString('base64');
  await cam.setContent(`<html><body style="margin:0;width:1280px;height:720px;overflow:hidden;background:linear-gradient(120deg,#5a4632,#3b2d20);perspective:900px;display:flex;align-items:center;justify-content:center">
    <img id="p" src="data:image/png;base64,${b64}" style="width:${Math.round(1100*cs.scale)}px;transform:rotateX(${cs.rx}deg) rotateY(${cs.ry}deg) rotateZ(${cs.rz}deg);filter:blur(${cs.blur}px) brightness(${cs.dim||1})">
    <div style="position:absolute;inset:0;background:radial-gradient(circle at 20% 30%,rgba(0,0,0,0) 0%,rgba(0,0,0,${cs.light}) 75%)"></div></body></html>`);
  await cam.waitForTimeout(150);
  for(let g=0;g<8;g++){const bb=await cam.evaluate(()=>{const r=document.getElementById('p').getBoundingClientRect(); return [r.left,r.top,r.right,r.bottom];});
    if(bb[0]>=8&&bb[1]>=8&&bb[2]<=1272&&bb[3]<=712)break; cs.scale*=0.88; await cam.evaluate(w=>{document.getElementById('p').style.width=w+'px';},Math.round(1100*cs.scale)); await cam.waitForTimeout(60);}
  const jpg=await cam.screenshot({type:'jpeg',quality:70});
  fs.writeFileSync(D+'omr_case'+ci+'.jpg',jpg);
  const res=await pg.evaluate(async([b64,N])=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const x=c.getContext('2d'); x.drawImage(im,0,0);
    const it=Object.assign({id:'ox'},window.__DATA.gbi.ox); const t0=performance.now(); const r=window.__T.omRead(x.getImageData(0,0,c.width,c.height),it.om); r.ms=Math.round(performance.now()-t0); return r;},[jpg.toString('base64'),N]);
  tot.sheets++;
  if(!res.ok){console.log(`${cs.nm} [rx${Math.round(cs.rx)} rz${Math.round(cs.rz)} s${cs.scale.toFixed(2)}]: NOT READ (${res.why})`); continue;}
  tot.read++; const wantId=String(st.sch).replace(/\D/g,''); res.sid=res.idd===wantId?st.id:res.idd; if(res.idd===wantId)tot.qr++; if(res.set===set)tot.set++;
  let wrong=0, need=0, missed=0, falseF=0; const fl=new Set(res.fl.map(f=>f.i)), bad=[];
  truth.forEach((t,i)=>{tot.items++;
    if(t.kind==='double'||t.kind==='faint'){need++; if(!fl.has(i)){missed++; bad.push(i+1+':'+t.kind+'→'+res.ans[i]);} return;}
    const want=t.a; if(res.ans[i]!==want&&!fl.has(i)){wrong++; bad.push(i+1+':'+t.kind+' '+want+'→'+res.ans[i]);}
    if(fl.has(i))falseF++;
  });
  tot.wrong+=wrong; tot.flagNeeded+=need; tot.flagMissed+=missed; tot.falseFlags+=falseF;
  if(!process.env.Q||wrong||missed||falseF||res.sid!==st.id||res.set!==set)console.log(`${cs.nm} [rx${Math.round(cs.rx)} rz${Math.round(cs.rz)} s${cs.scale.toFixed(2)} blur${cs.blur.toFixed(1)}]: QR ${res.sid===st.id?'ok':'MISS('+res.sid+')'} | set ${res.set===set?'ok':'MISS '+res.set} | wrong ${wrong} | unclear marks caught ${need-missed}/${need} | extra flags ${falseF} | ${res.ms} ms ${bad.length?'| '+bad.slice(0,6).join(', '):''}`);
}
console.log('TOTAL',JSON.stringify(tot)); console.log('errors',errs.length?errs:'none');
await b.close();})();
