// Publishing by itself, for real: after a change the students' page is published about 2 minutes later,
// without tapping anything (a fake publishing project records what is written).
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-29T19:00:00')});
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(2000);
const PS=()=>pg.evaluate(()=>window.__T.pubState()); const st=await PS();
console.log('   start:',JSON.stringify(st));
// a fake publishing project, signed in as the teacher (as after one manual publish)
await pg.evaluate(()=>{window.__PUBW=[]; const em=window.__T.pubState().email;
  const user={email:em};
  function fsFake(){return {collection:(c)=>({doc:(id)=>({id,set:(o)=>{window.__PUBW.push(['set',c+'/'+id]); return Promise.resolve();}})}),
    batch:()=>{const ops=[]; return {set:(d,o)=>ops.push(['set',d.id]),delete:(d)=>ops.push(['del',d.id]),commit:()=>{window.__PUBW.push(['commit',ops.length]); return Promise.resolve();}};}};}
  const apps={}; window.firebase={app:(n)=>{if(!apps[n])throw new Error('no app'); return apps[n];},
    initializeApp:(c,n)=>{apps[n]={auth:()=>({onAuthStateChanged:(cb)=>{setTimeout(()=>cb(user),0); return ()=>{};},signInWithPopup:()=>Promise.resolve({user})}),firestore:fsFake}; return apps[n];},
    auth:{GoogleAuthProvider:function(){}}};
});
// one manual publish on this device
await pg.evaluate(()=>{window.__export(true,false);});
for(let i=0;i<240&&(await PS()).busy;i++)await pg.waitForTimeout(500);   // the keys take real time to make
const after1=Object.assign(await PS(),{w:await pg.evaluate(()=>window.__PUBW.length)});
console.log('   after manual publish:',JSON.stringify(after1));
ok(after1.w>0&&after1.pub>0&&after1.pubApp,'a manual publish writes the students\' data and marks the time');
// a change: one stamp
await pg.evaluate(()=>{const s=window.__T.students()[0]; window.__T.award(s.id,1);}); await pg.clock.runFor(1000);
const c1=await PS();
console.log('   after a stamp:',JSON.stringify(c1));
ok(c1.ch===after1.ch+1,'the stamp counts as 1 more change');
ok(c1.apT,'a publish is scheduled for about 2 minutes later');
const w0=await pg.evaluate(()=>window.__PUBW.length), p0=(await PS()).pub;
await pg.clock.runFor(140000); await pg.waitForTimeout(300);   // checked every 15 seconds, so 2:00 to 2:15 after the change
for(let i=0;i<240&&(await PS()).busy;i++)await pg.waitForTimeout(500);
const a2=Object.assign(await PS(),{w:await pg.evaluate(()=>window.__PUBW.length)}); console.log('   due-now', a2.due-a2.now);
console.log('   2 minutes later:',JSON.stringify(a2));
ok(a2.w>w0&&a2.pub>p0&&a2.ch===0,'about 2 minutes later it published by itself, and 0 changes remain');
// v88: the countdown is shown under Last published
await pg.evaluate(()=>{const s=window.__T.students()[1]; window.__T.award(s.id,1);}); await pg.clock.runFor(1000);
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(300);
const st1=await pg.textContent('#apstat').catch(()=>'');
ok(/Publishing by itself in about 2 minutes/.test(st1),'Setup shows when it will publish: "'+st1+'"');
// a tab put to sleep: timers stop. Nothing runs until the tab comes back; then it publishes at once.
const w1=await pg.evaluate(()=>window.__PUBW.length);
await pg.clock.pauseAt(new Date(Date.now()+1000)); await pg.clock.fastForward(300000);   // 5 minutes pass, no timer fires
await pg.evaluate(()=>{Object.defineProperty(document,'hidden',{value:false,configurable:true}); document.dispatchEvent(new Event('visibilitychange'));});
await pg.clock.resume(); await pg.waitForTimeout(300);
for(let i=0;i<240&&(await PS()).busy;i++)await pg.waitForTimeout(500);
const w2=await pg.evaluate(()=>window.__PUBW.length);
ok(w2>w1&&(await PS()).ch===0,'a tab that slept past the 2 minutes publishes the moment it is back in front');
// a publish that fails is shown, not hidden, and tried again after 10 minutes
await pg.evaluate(()=>{window.__FAILNEXT=1; const f=firebase.app('pub'); const fs0=f.firestore; f.firestore=()=>{const x=fs0(); const b0=x.batch; x.batch=()=>{const bb=b0(); const c0=bb.commit; bb.commit=()=>window.__FAILNEXT?(window.__FAILNEXT=0,Promise.reject({code:'unavailable'})):c0(); return bb;}; return x;};});
await pg.evaluate(()=>{const s=window.__T.students()[2]; window.__T.award(s.id,1);}); await pg.clock.runFor(1000);
await pg.clock.runFor(140000); await pg.waitForTimeout(300); for(let i=0;i<240&&(await PS()).busy;i++)await pg.waitForTimeout(500);
await pg.clock.runFor(16000); await pg.waitForTimeout(300);
await pg.click('.tabs [data-tab="home"]'); await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(300);
const st2=await pg.textContent('#apstat').catch(()=>'');
ok(/could not finish .*\(unavailable\).*tries again/.test(st2),'a failed publish says so, with the reason: "'+st2+'"');
await pg.clock.runFor(610000); await pg.waitForTimeout(300); for(let i=0;i<240&&(await PS()).busy;i++)await pg.waitForTimeout(500);
ok((await PS()).ch===0,'and 10 minutes later it tries again and publishes');
// the students' page loader carries the icon
const ld=await pg.evaluate(()=>window.__T.loaderHtml());
ok(/<head>.*<link rel="icon"[^>]*image\/png.*<\/head>/s.test(ld.slice(0,ld.indexOf('<body')+6))&&/apple-touch-icon/.test(ld.slice(0,ld.indexOf('<body'))),'the students\' page tab shows the Insinya icon (it is in the loader\'s head)');
ok(!errs.length,'no page errors '+errs.slice(0,2).join(' | '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
