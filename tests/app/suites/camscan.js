// The real camera path: a student card held in front of the phone camera (a video of the printed card).
// Participation: counted once, even if the card is held there for 15 seconds. Stamps: one stamp per hold.
// A school ID card ("25-010234 - Name") works too. A blurred card is not misread as someone else.
const {chromium}=require('playwright'); const fs=require('fs'); const {execSync}=require('child_process'); const qrg=require(require('../lib').W+'node_modules/qrcode-generator/qrcode.js');
const D=require('../lib').W, C=D+'t59/cam/'; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
async function video(name,text,blur){
  const q=qrg(0,'M'); q.addData(text); q.make(); const url=q.createDataURL(8,2);
  const b=await chromium.launch(); const p=await b.newPage({viewport:{width:640,height:480}});
  await p.setContent(`<html><body style="margin:0;width:640px;height:480px;background:#7a6a55;display:flex;align-items:center;justify-content:center">
    <div style="background:#fff;padding:14px 18px;border-radius:10px;transform:rotate(-4deg);${blur?'filter:blur('+blur+'px)':''}"><img src="${url}" style="width:250px;height:250px;image-rendering:pixelated;display:block"><div style="font:14px sans-serif;text-align:center">Student card</div></div></body></html>`);
  await p.screenshot({path:C+name+'.png'}); await b.close();
  execSync(`ffmpeg -y -loglevel error -loop 1 -i ${C}${name}.png -t 4 -r 15 -pix_fmt yuv420p ${C}${name}.y4m`);
}
async function run(name,fn){
  const b=await chromium.launch({args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+C+name+'.y4m']});
  const ctx=await b.newContext({viewport:{width:430,height:900},permissions:['camera']}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
  await fn(pg); ok(errs.length===0,name+': no page errors '+errs.join('; ')); await b.close();
}
(async()=>{
const link='https://example.com/insinya/admin.html#s04';
await video('link',link); await video('school','25-010234 - Juan Miguel Dela Cruz'); await video('blur',link,6);
const today=(()=>{const d=new Date(); return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();})();
const part=(pg,sid)=>pg.evaluate(([sid,d])=>window.__T.partOf(window.__T.students().find(x=>x.id===sid)).includes(d),[sid,today]);
const nScans=(pg,sid)=>pg.evaluate(([sid,d])=>Object.keys((window.__SD||{})[d]||{}).filter(k=>k===sid).length,[sid,today]);
const stampsToday=(pg,sid)=>pg.evaluate(([sid])=>{let n=0,c=0; const t0=new Date(); t0.setHours(0,0,0,0); Object.values(window.__DATA.awd||{}).forEach(d=>Object.values(d.e||{}).forEach(e=>{if(e.sid===sid&&e.ts>=t0.getTime()){n+=e.pts;c++;}})); return [n,c];},[sid]);
// 1 participation: the card is held up for 15 seconds
await run('link',async pg=>{
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen');
  let t=0; while(t<10000&&!(await part(pg,'s04'))){await pg.waitForTimeout(250); t+=250;}
  ok(await part(pg,'s04'),'the camera reads a printed card (app link) and counts participation ('+t+' ms)');
  await pg.waitForTimeout(15000);
  const log=await pg.textContent('#sclst'); const n=(log.match(/Abellana/g)||[]).length;
  ok(n===1&&(await nScans(pg,'s04'))===1,'held there for 15 more seconds: still counted once ('+n+' in the list)');
  ok(/frames checked: [1-9]/.test(await pg.evaluate(()=>(document.getElementById('scst')||{}).textContent||'')),'the camera kept reading frames meanwhile');
});
// 2 stamps: one stamp per hold, however long
await run('link',async pg=>{
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#stopen');
  let t=0; while(t<10000&&!(await stampsToday(pg,'s04'))[1]){await pg.waitForTimeout(250); t+=250;}
  const s1=await stampsToday(pg,'s04'); ok(s1[1]===1&&(s1[0]===1||s1[0]===2),'stamp scanner: one stamp from the camera at the points picked (+'+s1[0]+', '+t+' ms)');
  await pg.waitForTimeout(15000);
  const st=await stampsToday(pg,'s04'); ok(st[1]===1,'card held 15 more seconds: still one stamp, no question asked ('+st[1]+' stamps)');
});
// 3 a school ID card with "ID - name"
await run('school',async pg=>{
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen');
  let t=0; while(t<10000&&!(await part(pg,'s01'))){await pg.waitForTimeout(250); t+=250;}
  ok(await part(pg,'s01'),'a school ID card (25-010234 - name) is matched to Dela Cruz ('+t+' ms)');
});
// 4 a blurred card: nothing, or the right student; never someone else
await run('blur',async pg=>{
  await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(200); await pg.click('#scopen'); await pg.waitForTimeout(8000);
  const who=await pg.evaluate(d=>Object.keys((window.__SD||{})[d]||{}),today);
  ok(who.every(x=>x==='s04'),'a blurred card is never read as another student ('+(who.join(',')||'not read')+')');
});
console.log(fails?fails+' FAILED':'ALL PASS');})();
