const {chromium}=require('playwright'); const fs=require('fs'); const {execSync}=require('child_process');
const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const N=50, KEY='ABCD'.repeat(13).slice(0,N);
const route=async pg=>{await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort()); await pg.route(/cdnjs/,r=>/qrcode/.test(r.request().url())?r.fulfill({path:D+'node_modules/qrcode-generator/qrcode.js',contentType:'application/javascript'}):r.abort());};
const setup=pg=>pg.evaluate(([N,KEY])=>{window.__FDB.raw.set('gbi','ox',{t:'p',c:'e',n:'Prelim exam',mx:N,day:20261204,b:[],ts:1,om:{n:N,c:4,k:2,p:'s',keys:{A:KEY,B:KEY}}}); window.__FDB.raw.set('gbr','ox',{r:{}});},[N,KEY]);
(async()=>{
// 1) photos of two students' sheets, as a phone would see them
const b=await chromium.launch(); const pg=await b.newPage(); await route(pg);
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1300); await setup(pg); await pg.waitForTimeout(200);
const st=await pg.evaluate(()=>window.__T.students().slice(0,3).map(s=>({id:s.id,name:s.name,blk:s.blk,sch:s.sch})));
const sp=await b.newPage({viewport:{width:1700,height:1200}});
async function sheetPng(s,wrong){
  const sv=await pg.evaluate(([s])=>{const it=Object.assign({id:'ox'},window.__DATA.gbi.ox); const L=window.__T.omLayout(window.__T.omVer(it.om)); return {svg:window.__T.omSheetSvg(it,L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},[s]);
  const M=sv.L, box=(x,y,w,h)=>`<rect x="${10+x-w*.45}" y="${10+y-h*.45}" width="${w*.9}" height="${h*.9}" rx="${w*.3}" fill="#222" opacity=".92"/>`;
  let ov=''; for(let i=0;i<N;i++){const a=i<wrong?'ABCD'[('ABCD'.indexOf(KEY[i])+1)%4]:KEY[i]; ov+=box(M.b[i].xs['ABCD'.indexOf(a)],M.b[i].y,M.bw,M.bh);} ov+=box(M.sets[0].x,M.sets[0].y,3.4,4.8);
  String(s.sch).replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[Number(dg)],M.id.bw,M.id.bh);});
  const full=sv.svg.replace('</svg>',ov+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,'width="1600" height="'+Math.round(1600*M.sh/M.sw)+'"');
  await sp.setContent(`<html><body style="margin:0"><div id="s" style="width:1600px;display:inline-block">${full}</div></body></html>`);
  return (await (await sp.$('#s')).screenshot()).toString('base64');
}
async function scene(png,w,h,rot,sw,file){ // the sheet on a desk, seen by a camera of w x h
  const cam=await b.newPage({viewport:{width:w,height:h}});
  await cam.setContent(`<html><body style="margin:0;width:${w}px;height:${h}px;overflow:hidden;background:#5a4630;display:flex;align-items:center;justify-content:center"><img src="data:image/png;base64,${png}" style="width:${sw}px;transform:rotate(${rot}deg) rotateX(6deg)"></body></html>`);
  await cam.waitForTimeout(80); await cam.screenshot({path:file,type:'jpeg',quality:85}); await cam.close();
}
const png0=await sheetPng(st[0],5), png1=await sheetPng(st[1],0);
await scene(png0,640,480,2,560,D+'cam_old.jpg');           // old phone, landscape picture
await scene(png0,480,640,90,600,D+'cam_portrait.jpg');      // upright phone, sheet lying sideways
await scene(png1,3000,2250,-3,2700,D+'cam_photo.jpg');      // a still photo from the phone's camera app
await b.close();
for(const f of ['cam_old','cam_portrait'])execSync(`ffmpeg -y -loglevel error -loop 1 -i ${D}${f}.jpg -t 3 -pix_fmt yuv420p ${D}${f}.y4m`);
// 2) live camera, fed with those pictures
for(const [f,label] of [['cam_old','old phone 640x480'],['cam_portrait','upright phone, sheet sideways']]){
  const bb=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+D+f+'.y4m']});
  const ctx=await bb.newContext({viewport:{width:390,height:780},permissions:['camera']}); const p=await ctx.newPage(); await route(p);
  const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,150)));
  await p.addInitScript(()=>{try{localStorage.setItem('omcam','live');}catch(e){}});
  await p.goto('file://'+D+'preview.html?terms&gb'); await p.waitForTimeout(1300); await setup(p); await p.waitForTimeout(200);
  await p.click('.tabs [data-tab="scores"]'); await p.click('[data-gbt="p"]'); await p.waitForTimeout(100); await p.click('[data-gbo="ox"]'); await p.waitForTimeout(200);
  await p.click('#omcheck'); await p.waitForTimeout(3500);
  const vis=await p.evaluate(()=>{const v=document.getElementById('scvid'), r=v.getBoundingClientRect(); return {fit:getComputedStyle(v).objectFit,h:Math.round(r.height),w:Math.round(r.width),vw:v.videoWidth,vh:v.videoHeight,tb:!!document.getElementById('omtb')&&getComputedStyle(document.getElementById('omtb')).display};});
  const d=await p.evaluate(()=>window.__DATA.gbs.ox&&window.__DATA.gbs.ox.s);
  await p.screenshot({path:D+'omcam_'+f+'.png'});
  ok(vis.fit==='contain','['+label+'] whole camera picture shown, nothing cropped');
  ok(vis.h>=420,'['+label+'] picture uses most of the screen ('+vis.w+'x'+vis.h+' of 390x780; camera '+vis.vw+'x'+vis.vh+')');
  ok(d&&d[st[0].id]===45,'['+label+'] sheet read and saved: '+JSON.stringify(d));
  if(f==='cam_old')ok(/small picture/.test(await p.textContent('#scst')),'['+label+'] suggests Take photo for a small live picture');
  ok(errs.length===0,'['+label+'] no page errors '+errs.join(';'));
  await bb.close();
}
// 3) Take photo: the phone's camera app hands back a full-size still
{const bb=await chromium.launch(); const p=await bb.newPage({viewport:{width:390,height:780}}); await route(p);
  const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,150)));
  await p.goto('file://'+D+'preview.html?terms&gb'); await p.waitForTimeout(1300); await setup(p); await p.waitForTimeout(200);
  await p.click('.tabs [data-tab="scores"]'); await p.click('[data-gbt="p"]'); await p.waitForTimeout(100); await p.click('[data-gbo="ox"]'); await p.waitForTimeout(200);
  await p.click('#omcheck'); await p.waitForTimeout(800);
  await p.click('#omphoto'); await p.waitForTimeout(200);
  ok(await p.evaluate(()=>document.getElementById('scanov').classList.contains('photo')&&getComputedStyle(document.getElementById('omph')).display==='flex'),'Take photo shows the photo button');
  ok(await p.$eval('#omcap',e=>e.getAttribute('capture')==='environment'&&e.accept==='image/*'),'it opens the phone\'s back camera');
  await p.screenshot({path:D+'omcam_photo_mode.png'});
  await p.setInputFiles('#omcap',D+'cam_photo.jpg'); await p.waitForTimeout(1500);
  const d=await p.evaluate(()=>window.__DATA.gbs.ox&&window.__DATA.gbs.ox.s);
  ok(d&&d[st[1].id]===50,'photo read and saved: 50 / 50');
  ok(/50 \/ 50|saved/.test(await p.textContent('#scres')),'result shown: '+(await p.textContent('#scres')).slice(0,60));
  await p.setInputFiles('#omcap',D+'cam_photo.jpg'); await p.waitForTimeout(1500);
  ok(/Already saved/.test(await p.textContent('#scres')),'same sheet again: Already saved');
  // a photo without a sheet
  await p.setInputFiles('#omcap',{name:'x.jpg',mimeType:'image/jpeg',buffer:fs.readFileSync(D+'cam_photo.jpg').slice(0,0)}).catch(()=>{}); await p.waitForTimeout(600);
  ok(await p.evaluate(()=>localStorage.getItem('omcam'))==='photo','the choice is remembered on this phone');
  await p.click('#scx'); await p.waitForTimeout(100); await p.click('#omcheck'); await p.waitForTimeout(400);
  ok(await p.evaluate(()=>document.getElementById('scanov').classList.contains('photo')),'reopening starts in Take photo');
  ok(errs.length===0,'no page errors '+errs.join(';'));
  await bb.close();}
{const bb=await chromium.launch(); const p=await bb.newPage(); await route(p);
  await p.goto('file://'+D+'preview.html?terms&gb'); await p.waitForTimeout(1300); await setup(p); await p.waitForTimeout(200);
  const r1=await p.evaluate(async b64=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; c.getContext('2d').drawImage(im,0,0); const img=c.getContext('2d').getImageData(0,0,c.width,c.height);
    return [window.__T.omRead(img,{n:60,c:4,k:2,p:'s',keys:{}}),window.__T.omRead(img,{n:50,c:5,k:2,p:'s',keys:{}}),window.__T.omRead(img,{n:50,c:4,k:2,p:'l',keys:{}})].map(r=>r.ok?'ok:'+r.idd:r.why);},fs.readFileSync(D+'cam_photo.jpg').toString('base64'));
  ok(r1[0]==='small','50-item sheet on a 60-item exam is refused with a reason');
  ok(r1[1]==='fewch','A-D sheet on an A-E exam is refused with a reason');
  ok(/^ok:\d{8}$/.test(r1[2]),'a short-bond sheet still reads when the exam is set to long bond (the sheet says which it is): '+r1[2]);
  await bb.close();}
console.log(fails?fails+' FAILED':'ALL PASS');})();
