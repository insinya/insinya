const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W;
(async()=>{const b=await chromium.launch(); let pass=0,fail=0; const ok=(c,m)=>{if(c){pass++;console.log('PASS',m);}else{fail++;console.log('FAIL',m);}};
for(const mode of ['slow','blocked']){
 const pg=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route(/gstatic|googleapis/,r=>r.abort());
 await pg.route(/cdnjs/,async r=>{const u=r.request().url();
   if(/qrcode/.test(u))return r.abort();
   if(mode==='blocked')return r.abort();
   await new Promise(x=>setTimeout(x,4000));
   if(/jszip/.test(u))return r.fulfill({path:D+'node_modules/jszip/dist/jszip.min.js',contentType:'application/javascript'});
   if(/xlsx/.test(u))return r.fulfill({path:D+'node_modules/xlsx/dist/xlsx.full.min.js',contentType:'application/javascript'}); r.abort();});
 const t0=Date.now(); await pg.goto('file://'+D+'preview.html?terms&gb',{waitUntil:'commit'});
 await pg.waitForSelector('.tabs [data-tab="home"]',{timeout:15000}); const tr=Date.now()-t0;
 if(mode==='slow')ok(tr<3500, mode+': first screen shows before the Excel tools finish loading ('+tr+' ms)');
 await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="classes"]'); await pg.waitForTimeout(200);
 const early=await pg.evaluate(()=>typeof XLSX);
 await pg.setInputFiles('#tplf',D+'rec_filled_official.xlsx');
 let msg=''; for(let i=0;i<40;i++){await pg.waitForTimeout(250); msg=await pg.evaluate(()=>{const e=document.getElementById('recmsg'); return e&&e.style.display!=='none'?e.textContent:'';}); if(msg&&!/Checking|Reading|\u2026/.test(msg))break;}
 ok(mode==='slow'?/Stored|class sheets/.test(msg):/spreadsheet tools could not be downloaded/.test(msg), mode+': picking a class record file (tools were '+early+') ends with a plain message: "'+msg.slice(0,90)+'"');
 ok(!errs.length, mode+': no page errors '+errs.slice(0,2));
 await pg.close();}
console.log('TOTAL pass',pass,'fail',fail); await b.close();})();
