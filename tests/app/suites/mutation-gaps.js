// Gaps found by mutation testing (v95): six planted mistakes that no test noticed. Each check below fails on its
// mistake and passes on the real app.
//  1-2 score limits at the exact edges (a score of max+0.5 or -1 was never tried, only 999)
//  3   100% transmutes to 1.00 exactly (only 75-99% were ever reached)
//  4   the grade so far averages only the terms that have started
//  5   a stored score above the highest possible counts as the highest possible
//  6   a student who moved blocks keeps the roll calls of the old block
const {chromium}=require('playwright'); const PREVIEW=process.env.PREVIEW||(require('../lib').W+'preview.html');
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,200)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+PREVIEW+'?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
// ---- 1-2 the edges of a score: typed in the score sheet
await pg.click('.tabs [data-tab="scores"]'); await pg.click('[data-gbt="p"]'); await pg.click('[data-gbo="q1"]'); await pg.waitForTimeout(300);
const mx=await T(()=>window.__DATA.gbi.q1.mx), sid=await pg.getAttribute('[data-gi="0"]','data-gs');
const typ=async v=>{await pg.fill('[data-gi="0"]',String(v)); await pg.press('[data-gi="0"]','Enter'); await pg.waitForTimeout(250); return T(s=>window.__DATA.gbs.q1.s[s],sid);};
ok(await typ(mx)===mx,'a score equal to the highest possible ('+mx+') is saved');
ok(await typ(mx+0.5)===mx,'a score just above it ('+(mx+0.5)+') is refused, the saved score stays');
ok(await typ(0)===0,'a score of 0 is saved');
ok(await typ(-1)===0,'a score of -1 is refused');
ok(await typ(mx-0.5)===mx-0.5,'a half point below the highest possible is saved');
// ---- 3 the ends of the transmutation table
const tr=await T(()=>[window.__T.trans(100),window.__T.trans(99.96),window.__T.trans(75),window.__T.trans(74.94)]);
ok(tr[0]===1&&tr[1]===1,'100% (and 99.96%, which rounds to 100.0) transmutes to 1.00, not '+tr[0]);
ok(tr[2]===3&&tr[3]===5,'75% transmutes to 3.00 and 74.94% to 5.00 ('+tr.slice(2).join(', ')+')');
// ---- 4 the grade so far: the average of the terms that have started, recomputed here from each term's grade
// a new student in a new block with one quiz score: only the first term has started for them
await T(()=>{window.__FDB.collection('roster').doc('s990').set({name:'Nuevo, Estudyante',sch:'26-0990990',blk:'BSIT 9Z'}); window.__FDB.raw.merge('gbs','q1',{s:{s990:15}});}); await pg.waitForTimeout(400);
const fin=await T(()=>window.__T.students().map(s=>{const f=window.__T.finalOf(s); return {id:s.id,v:f.v,full:f.full,t:f.terms.map(x=>({r:x.r,full:x.full,any:x.any}))};}));
let bad=[], partial=0;
fin.forEach(f=>{const all=f.t.every(x=>x.full), use=all?f.t:f.t.filter(x=>x.any); if(!all&&use.length&&use.length<f.t.length)partial++;
  const exp=use.length?((a=>all&&a>3?5:a)(use.reduce((p,x)=>p+x.r,0)/use.length)):null;
  if(!(exp===null?f.v===null:Math.abs(exp-f.v)<1e-9))bad.push(f.id+': '+f.v+' vs '+exp);});
ok(partial>0&&!bad.length,'the grade so far of all '+fin.length+' students averages only the terms that have started ('+partial+' students mid-semester)'+(bad.length?': '+bad.slice(0,3).join(' | '):''));
// ---- 5 a stored score above the highest possible (the highest possible lowered on another device)
const sid2=await T(()=>window.__T.students().find(s=>s.blk==='BSIT 1A').id);
const gotWith=async v=>{await T(([s,v])=>window.__FDB.raw.merge('gbs','q1',{s:{[s]:v}}),[sid2,v]); await pg.waitForTimeout(250); return T(s=>{const st=window.__T.students().find(x=>x.id===s); return window.__T.gradeOf(st,'p').c.q.got;},sid2);};
const atMax=await gotWith(mx), over=await gotWith(mx+7);
ok(atMax===over,'a stored '+(mx+7)+' out of '+mx+' counts as '+mx+' (quiz points of the term: '+over+', the same as with '+mx+')');
// ---- 6 a student who moved from BSIT 1A to BSIT 2A on Dec 5 keeps the roll calls of BSIT 1A before Dec 5
const mv=await T(()=>{const a=window.__DATA.att2['bsit-1a']||{}, d=a.d||{}; const sids={}; Object.keys(d).forEach(day=>{if(Number(day)<20261205)Object.keys(d[day]).forEach(s=>{sids[s]=(sids[s]||0)+1;});});
  const s=Object.keys(sids).sort((x,y)=>sids[y]-sids[x])[0]; return {s, n:sids[s]};});
await T(s=>{const F=window.__FDB.raw; F.merge('enrol','all',{s:{[s]:{'0':'BSIT 1A','20261205':'BSIT 2A'}}}); window.__FDB.collection('roster').doc(s).update({blk:'BSIT 2A'}); F.merge('config','f',{tick:Date.now()});},mv.s);
await pg.waitForTimeout(500);
const o=await T(s=>window.__T.attOf(s,'BSIT 2A'),mv.s);
const n=o?(o.p+o.l+o.x+o.a):0;
ok(mv.n>0&&n>=mv.n,'after the move the student still has the '+mv.n+' roll calls of BSIT 1A before Dec 5 (counted '+n+')');
ok(!errs.length,'no script errors '+errs.slice(0,3).join(' | '));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
