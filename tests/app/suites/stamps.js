// Stamp scanner: points per scan, a card read twice by the camera, the same student again soon after,
// a minute later, undo, unknown cards, another block, a save that fails, an undo that fails.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-17T09:00:00')});
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
const T=(f,a)=>pg.evaluate(f,a);
const S=await T(()=>window.__T.students().map(s=>({id:s.id,blk:s.blk,name:s.name})));
const a=S[2], c1b=S.find(s=>s.blk==='BSIT 1B');
const pts=sid=>T(sid=>{let n=0; Object.values(window.__DATA.awd||{}).forEach(d=>Object.values(d.e||{}).forEach(e=>{if(e.sid===sid&&e.ts>=new Date('2026-12-17T08:00:00').getTime())n+=e.pts;})); return n;},sid);
const tot=sid=>T(sid=>{const s=window.__T.students().find(x=>x.id===sid), x=window.__T.totalsX()[sid]||{}; return window.__T.overall(s,x.sum,x.used);},sid);
const res=()=>pg.textContent('#scres');
const scan=async (txt)=>{await T(t=>window.__T.scHandle(t),txt); await pg.clock.runFor(300);};
await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200); await pg.click('#stopen'); await pg.clock.runFor(400);
await pg.waitForFunction(()=>/Camera blocked/.test((document.getElementById('scres')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});   // this machine has no camera: let its answer arrive before the first scan, as a real camera's would
// 1 three points
await pg.click('[data-stp="3"]'); await pg.clock.runFor(100);
const t0=await tot(a.id);
await scan('TMC card #'+a.id);
const r1=await res();   // read the message at once: the app clears it after 3.5 seconds, and this test's clock still runs in real time
ok(await pts(a.id)===3,'+3 saved for '+a.name);
ok((await tot(a.id))===t0+3,'total points go up by 3 ('+t0+' \u2192 '+(await tot(a.id))+')');
ok(/\+3/.test(r1)&&/stamp saved/.test(r1),'the scanner shows +3 stamp saved'+(/stamp saved/.test(r1)?'':' (it showed: '+r1+')'));
// 2 the camera reads the same card again a moment later: nothing happens, no question
await scan('TMC card #'+a.id);
ok(await pts(a.id)===3&&!/seconds ago/.test(await res()),'the same reading again within 6 seconds is ignored');
// 3 the same student again within a minute (a fresh reading): asks; No gives nothing, Yes gives another
await pg.clock.runFor(7000); await scan('TMC card #'+a.id+' ');
ok(/seconds ago\. Give another \+3\?/.test(await res()),'same student within a minute: asks before giving more');
await scan('TMC card #'+c1b.id); ok(await pts(c1b.id)===0&&/Answer first/.test(await res()),'while asking, another card waits');
await pg.keyboard.press('n'); await pg.clock.runFor(200);
ok(await pts(a.id)===3,'No gives nothing');
await pg.clock.runFor(7000); await scan('TMC card #'+a.id); await pg.keyboard.press('Enter'); await pg.clock.runFor(200);
ok(await pts(a.id)===6,'Yes gives another +3 (6)');
// 4 more than a minute later: no question
await pg.clock.runFor(65000); await scan('TMC card #'+a.id+'  ');
ok(await pts(a.id)===9&&!/seconds ago/.test(await res()),'more than a minute later: given at once (9)');
// 5 another block: stamps are for anyone in the class list
await pg.click('[data-stp="1"]'); await pg.clock.runFor(100); await scan('TMC card #'+c1b.id);
ok(await pts(c1b.id)===1,'a student of another block gets the stamp too (+1)');
// 6 undo the last one
await pg.click('#sclst button >> nth=0'); await pg.clock.runFor(400);
ok(await pts(c1b.id)===0&&/taken back/.test(await res()),'Undo takes it back');
// 7 not a student card, an answer sheet
await scan('hello world'); ok(/Not a student card/.test(await res()),'other codes refused');
await scan('CSA1|x|y'); ok(/This is an answer sheet/.test(await res()),'an answer sheet code is explained');
// 8 the save is refused: the stamp is not kept and the scanner says so
await T(()=>{const F=window.__FDB; F.__m=F.raw.merge; F.__d=F.doc; F.raw.merge=()=>Promise.reject({code:'resource-exhausted'});});
const d3=S[5]; await pg.clock.runFor(70000); await scan('TMC card #'+d3.id); await pg.clock.runFor(300);
ok(/NOT saved/.test(await res())&&await pts(d3.id)===0,'a refused save says NOT saved and keeps nothing: '+(await res()).slice(0,60));
ok(!(await pg.textContent('#sclst')).includes(d3.name),'and it is not left in the list of stamps given');
// 9 an undo that is refused must say so
await T(()=>{const F=window.__FDB; F.raw.merge=F.__m; F.doc=F.__d;});
await pg.clock.runFor(70000); await scan('TMC card #'+d3.id); await pg.clock.runFor(300);
ok(await pts(d3.id)===1,'saves again once allowed');
await T(()=>{const F=window.__FDB; F.raw.merge=()=>Promise.reject({code:'resource-exhausted'});});
await pg.click('#sclst button >> nth=0'); await pg.clock.runFor(500);
ok(/Undo not saved/.test(await pg.textContent('#toast'))&&(await pg.textContent('#sclst')).includes(d3.name)&&await pts(d3.id)===1,'a refused undo is reported and the stamp stays listed: '+(await pg.textContent('#toast')).slice(0,80));
await T(()=>{const F=window.__FDB; F.raw.merge=F.__m; F.doc=F.__d;});
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
