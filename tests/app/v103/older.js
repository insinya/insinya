// v103, item 22: "Remove it" takes away the old class record import with all its parts, students stop seeing it, and it can be undone.
const L=require('./lib.js'),ok=L.ok; (async()=>{const b=await L.launch(); const p=await L.open(b);
await p.T(()=>{const R=window.__FDB.raw; R.set('scores','main',{at:Date.now()-9e8,n:2,rows:2,un:[],fz:[]}); R.set('scores','c0',{r:{s01:{t:{p:88}}}}); R.set('scores','c1',{r:{s02:{t:{p:77}}}});}); await p.waitForTimeout(400);
const n=()=>p.T(()=>Object.keys(window.__DATA.scores||{}).filter(k=>window.__DATA.scores[k]).sort().join());
await p.go('scores'); ok(await p.T(()=>!!document.getElementById('scclr')),'the old import is named, with "Remove it"'); ok(await n()==='c0,c1,main','it has three parts');
await p.tap('#scclr'); await p.waitForTimeout(150); ok(await n()==='c0,c1,main','one tap only asks'); await p.tap('#scclr'); await p.waitForTimeout(900); ok(await n()==='','two taps remove every part: "'+await n()+'"'); ok(/Class record cleared|removed/i.test(await p.toast()),'it says so: '+await p.toast());
ok(await p.T(()=>!document.getElementById('scclr')),'the line is gone'); const u=await p.T(()=>!!document.getElementById('undosc')); ok(u,'Undo is offered'); if(u){await p.tap('#undosc'); await p.waitForTimeout(150); await p.tap('#undosc'); await p.waitForTimeout(1200); ok(await n()==='c0,c1,main','Undo brings all of it back');}
ok(!p.errs.length,'no page errors '+p.errs); await L.close(p); await L.end(b);})().catch(e=>{console.log('Error: '+e.message.slice(0,500)); process.exit(1);});
