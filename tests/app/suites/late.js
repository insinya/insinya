// A student who joined BSIT 1A on 8 Dec: with "leave them out", the quizzes, roll calls and class days before that
// day are not in their grade; with "count them as missed", those count as zero, like the Excel class record.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const sid=await T(()=>window.__T.students()[3].id);
// joined on 8 Dec (no block before), all of Midterm's roll calls after that present
await T(id=>window.__FDB.raw.merge('enrol','all',{s:{[id]:{'0':'','20261208':'BSIT 1A'}}}),sid); await pg.waitForTimeout(300);
const G=()=>T(id=>{const s=window.__T.students().find(x=>x.id===id); const g=window.__T.gradeOf(s,'m'); return {at:[g.c.at.got,g.c.at.max],o:[g.c.o.got,g.c.o.max],q:[g.c.q.got,g.c.q.max,g.c.q.k],pct:g.pct,full:g.full,blk7:window.__T.blkOnId(id,s.blk,20261207),blk9:window.__T.blkOnId(id,s.blk,20261209)};},sid);
await T(()=>window.__FDB.raw.merge('config','f',{late:'s'})); await pg.waitForTimeout(300);
const a=await G();
await T(()=>window.__FDB.raw.merge('config','f',{late:'z'})); await pg.waitForTimeout(300);
const z=await G();
console.log('   leave out: '+JSON.stringify(a)+'\n   count as missed: '+JSON.stringify(z));
ok(a.blk7===null&&a.blk9==='BSIT 1A','not in a block on 7 Dec, in BSIT 1A on 9 Dec');
ok(z.at[1]===a.at[1]+3,'counting as missed adds the 3 earlier roll-call days (5-7 Dec) to the attendance days ('+a.at.join('/')+' \u2192 '+z.at.join('/')+')');
ok(z.o[1]>=a.o[1],'and the earlier class days to participation ('+a.o.join('/')+' \u2192 '+z.o.join('/')+')');
ok(z.pct===null||a.pct===null||z.pct<=a.pct,'so the Midterm score is lower or equal ('+a.pct+' \u2192 '+z.pct+')');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
