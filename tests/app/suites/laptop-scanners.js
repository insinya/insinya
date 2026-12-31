// The scanners on a laptop (v96): camera on the left, that scanner's controls on the right, for participation, stamps,
// using points, typing scores by card and answer sheets. Phones (narrow or upright screens, or a phone held sideways)
// keep today's layout. A small card that the old layout read is still read in the bigger box.
const {chromium}=require('playwright'); const fs=require('fs'); const {execSync}=require('child_process'); const path=require('path');
const W=require('../lib').W, C='/tmp/widescan81/'; fs.mkdirSync(C,{recursive:true});
const qrg=require(process.env.QRLIB||(W+'node_modules/qrcode-generator/qrcode.js'));
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
async function video(name,text,px){
  const q=qrg(0,'M'); q.addData(text); q.make(); const url=q.createDataURL(8,2);
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1920,height:1080}});
  await p.setContent(`<html><body style="margin:0;width:1920px;height:1080px;background:#6d5f4c;display:flex;align-items:center;justify-content:center"><div style="background:#fff;padding:${Math.round(px*.08)}px;border-radius:8px;transform:rotate(-3deg)"><img src="${url}" style="width:${px}px;height:${px}px;image-rendering:pixelated"></div></body></html>`);
  await p.screenshot({path:C+name+'.png'}); await b.close();
  execSync(`ffmpeg -y -loglevel error -loop 1 -i ${C}${name}.png -t 4 -r 15 -pix_fmt yuv420p ${C}${name}.y4m`);
}
async function run(vp,file,fn){
  const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'].concat(file?['--use-file-for-fake-video-capture='+file]:[])});
  const ctx=await b.newContext({viewport:vp,permissions:['camera']}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.goto('file://'+(process.env.PREVIEW||W+'preview.html')+'?terms&gb'); await pg.waitForTimeout(1500);
  await fn(pg); ok(!errs.length,'no page errors '+errs.slice(0,2).join('; ')); await b.close();
}
const rect=(pg,sel)=>pg.evaluate(s=>{const e=document.querySelector(s); if(!e)return null; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),shown:cs.display!=='none'&&r.width>0};},sel);
const close=async pg=>{await pg.click('#scx').catch(()=>{}); await pg.waitForTimeout(300); const m=await pg.$('#scmiss button'); if(m){await pg.evaluate(()=>{const o=document.getElementById('scanov'); if(o&&o.classList.contains('on'))document.getElementById('scx').click();});}};
async function wide(pg,name,open,W0,H0){
  await open(); await pg.waitForTimeout(1200);
  const v=await rect(pg,'#scanov .vid'), top=await rect(pg,'#scanov .top'), res=await rect(pg,'#scres'), lst=await rect(pg,'#sclst'), box=await rect(pg,'#scbox'), st=await rect(pg,'#scst');
  const L=W0-440;
  ok(v&&v.x===0&&Math.abs(v.w-L)<=2&&v.h>H0-56-74-60,name+': the camera fills the left side ('+(v?v.w+'\u00d7'+v.h:'none')+')');
  ok(top&&top.w===W0&&top.y===0,name+': the title bar runs across the top');
  ok(res&&res.shown&&res.x>=L-1&&res.w<=441&&lst&&lst.x>=L-1,name+': the result and the list stand on the right');
  ok(st&&st.x===0&&st.y>=v.y+v.h-2,name+': the camera status line stays under the camera');
  if(name!=='Answer sheets')ok(box&&box.shown&&box.w>=400,name+': the box to hold a card in is large ('+(box?box.w:0)+' px; it was about 245 at this size)');
  await close(pg);
}
(async()=>{
await video('mid','https://example.com/insinya/admin.html#s04',120);
// 1 every scanner on a 1366x768 laptop, and the answer sheets too
await run({width:1366,height:768},null,async pg=>{
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200);
  await wide(pg,'Participation',()=>pg.click('#scopen'),1366,768);
  await pg.click('#stopen'); await pg.waitForTimeout(800); const stp=await rect(pg,'#scstp'); ok(stp&&stp.shown&&stp.x>=925,'Stamps: the 1\u20135 point buttons are in the right panel'); await close(pg);
  await wide(pg,'Stamps',()=>pg.click('#stopen'),1366,768);
  await wide(pg,'Using points',()=>pg.click('#suopen'),1366,768);
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200); await pg.click('[data-gbt="p"]').catch(()=>{}); await pg.click('[data-gbo="q1"]'); await pg.waitForTimeout(300);
  await pg.click('[data-gbhw="s"]').catch(()=>{}); await pg.waitForTimeout(150);
  await wide(pg,'Typing scores by card',()=>pg.click('#gbscan'),1366,768);
  await pg.evaluate(()=>{const F=window.__FDB.raw; F.set('gbi','sx',{t:'p',c:'e',n:'Sheet test',mx:20,day:20261214,b:[],ts:9,om:{n:20,c:4,k:1,p:'l',keys:{A:'ABCDABCDABCDABCDABCD'}}}); F.set('gbr','sx',{r:{}});});
  await pg.waitForTimeout(300); await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200); await pg.click('[data-gbt="p"]').catch(()=>{});
  await pg.click('[data-gbo="sx"]'); await pg.waitForTimeout(300);
  await wide(pg,'Answer sheets',async()=>{await pg.click('#omcheck'); await pg.waitForTimeout(400); await pg.click('#omlive').catch(()=>{});},1366,768);
});
// 2 a smaller card (a 120-pixel code in full HD) is still read in the bigger box
await run({width:1366,height:768},C+'mid.y4m',async pg=>{
  const today=await pg.evaluate(()=>{const d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();});
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen');
  let got=false; for(let i=0;i<40&&!got;i++){await pg.waitForTimeout(250); got=await pg.evaluate(d=>!!(window.__SD&&window.__SD[d]&&window.__SD[d].s04),today);}
  ok(got,'a card whose code is 120 camera pixels wide is read in the laptop layout');
});
// 3 phones keep today's layout: upright, and held sideways (short screen)
for(const vp of [{width:412,height:915},{width:844,height:390},{width:768,height:1024}])
await run(vp,null,async pg=>{
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen'); await pg.waitForTimeout(1000);
  const v=await rect(pg,'#scanov .vid'), res=await rect(pg,'#scres');
  ok(v&&Math.abs(v.w-vp.width)<=1&&res&&res.y>=v.y+v.h-1&&res.x===0,vp.width+'\u00d7'+vp.height+': today\u2019s layout (camera across the top, result under it)');
  await close(pg);
});
console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
