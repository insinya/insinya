// The webcam changes (v93): a card held farther away (its code small in the white box) is still read, at full HD;
// a camera with no manual focus gets no Focus slider; a few seconds with no card shows how to hold it.
const {chromium}=require('playwright'); const fs=require('fs'); const {execSync}=require('child_process'); const path=require('path');
const W=require('../lib').W, C='/tmp/webcam77/'; fs.mkdirSync(C,{recursive:true});
const qrg=require(process.env.QRLIB||(W+'node_modules/qrcode-generator/qrcode.js'));
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
async function video(name,text,px){   // a 1920x1080 frame; the card's code is px wide (a card held about 30 cm from a webcam)
  const q=qrg(0,'M'); q.addData(text); q.make(); const url=q.createDataURL(8,2);
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1920,height:1080}});
  await p.setContent(`<html><body style="margin:0;width:1920px;height:1080px;background:#6d5f4c;display:flex;align-items:center;justify-content:center"><div style="background:#fff;padding:${Math.round(px*.08)}px;border-radius:8px;transform:rotate(-3deg)"><img src="${url}" style="width:${px}px;height:${px}px;display:block"></div></body></html>`);
  await p.screenshot({path:C+name+'.png'}); await b.close();
  execSync(`ffmpeg -y -loglevel error -loop 1 -i ${C}${name}.png -t 4 -r 15 -pix_fmt yuv420p ${C}${name}.y4m`);
}
async function run(file,fn){
  const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'].concat(file?['--use-file-for-fake-video-capture='+file]:[])});
  const ctx=await b.newContext({viewport:{width:1366,height:768},permissions:['camera']}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.goto('file://'+(process.env.PREVIEW||W+'preview.html')+'?terms&gb'); await pg.waitForTimeout(1500);
  await fn(pg); ok(!errs.length,'no page errors '+errs.slice(0,2).join('; ')); await b.close();
}
(async()=>{
const sid='s04', today=(()=>{const d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();})();
await video('small','https://example.com/insinya/admin.html#'+sid,150);
await run(C+'small.y4m',async pg=>{
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen');
  let got=false; for(let i=0;i<40&&!got;i++){await pg.waitForTimeout(250); got=await pg.evaluate(([s,d])=>!!(window.__SD&&window.__SD[d]&&window.__SD[d][s]),[sid,today]);}
  const res=await pg.evaluate(()=>{const v=document.getElementById('scvid'); return {w:v.videoWidth,h:v.videoHeight};});
  ok(res.w===1920&&res.h===1080,'the camera is asked for full HD and gives it ('+res.w+'\u00d7'+res.h+')');
  ok(got,'a card held farther away (a small code in a full-HD picture) is read');
  ok(!(await pg.$('#scfoc')),'a camera without manual focus shows no Focus slider');
});
await run(null,async pg=>{   // the built-in test pattern: no card in view
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen');
  await pg.waitForTimeout(8000); const t=await pg.textContent('#scres');
  ok(/Can.t read the card yet/.test(t)&&/30 cm/.test(t),'after a few seconds with no card: "'+t.replace(/\s+/g,' ').slice(0,90)+'"');
});
console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
