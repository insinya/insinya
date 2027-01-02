// v103: shared helpers for the tests of the 26 fixes
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0;
exports.ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;}; exports.end=async b=>{console.log(fails?fails+' FAILED':'ALL PASS'); await b.close(); process.exit(0);};
exports.launch=()=>chromium.launch();
exports.open=async(b,q,o={})=>{const c=await b.newContext(Object.assign({viewport:{width:1100,height:900}},o.ctx||{})); const p=await c.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message.slice(0,160))); p.on('dialog',d=>d.accept().catch(()=>{}));
 await p.addInitScript(()=>{window.__ask=1;}); if(o.init)await p.addInitScript(o.init);
 await p.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
 await p.route(/cdnjs/,r=>{const u=r.request().url(); if(!o.nolib){if(/qrcode/.test(u))return r.fulfill({path:D+'node_modules/qrcode-generator/qrcode.js',contentType:'application/javascript'}); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'});} return r.abort();});
 if(o.clock)await p.clock.install({time:new Date(o.clock)});
 await p.goto((o.url||'file://'+D+'preview.html')+'?terms&gb'+(q||'')); if(o.clock)await p.clock.runFor(2500); else await p.waitForTimeout(1300);
 p.T=(f,a)=>p.evaluate(f,a); p.toast=()=>p.evaluate(()=>document.getElementById('toast').textContent); p.txt=()=>p.evaluate(()=>document.querySelector('#app').innerText.replace(/\s+/g,' '));
 p.go=async(t,s)=>{await p.click(`.tabs [data-tab="${t}"]`); if(s)await p.click(`.subtabs [data-tab="${s}"]`); await p.waitForTimeout(150);};
 p.set=(id,v)=>p.evaluate(([id,v])=>{const e=document.getElementById(id); if(e.type==='checkbox')e.checked=v; else e.value=v; ['input','change'].forEach(x=>e.dispatchEvent(new Event(x,{bubbles:true})));},[id,v]);
 p.tap=s=>p.evaluate(s=>{const e=document.querySelector(s); if(!e)return 'missing '+s; e.click();},s);
 p.box=()=>p.evaluate(()=>{const d=document.getElementById('askov'); return d?d.innerText.replace(/\s+/g,' '):'';});
 p.grades=()=>p.evaluate(()=>{const T=window.__T; return JSON.stringify(T.students().map(s=>[s.id].concat(['p','m','s','f'].map(t=>{const g=T.gradeOf(s,t); return g.pct+'/'+g.r+'/'+g.full;}))));});
 p.wait=async(f,n=80)=>{for(let i=0;i<n;i++){if(await p.evaluate(f))return true; await p.waitForTimeout(150);} return false;};
 return p;};
exports.close=async p=>p.context().close();
