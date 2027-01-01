const {chromium}=require('playwright');
const D=require('../lib').W;
const GRP={classes:'@setup',totals:'@totalsg',terms:'@setup',roster:'@setup'};
async function go(pg,t){ if(GRP[t]){await pg.click(`.tabs [data-tab="${GRP[t]}"]`); await pg.waitForTimeout(80); await pg.click(`.subtabs [data-tab="${t}"]`);} else await pg.click(`.tabs [data-tab="${t}"]`); await pg.waitForTimeout(200);}
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:390,height:900}}); const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
const S=i=>pg.evaluate(i=>{const s=window.__T.students()[i]; return s;},i);
const fn=(f,...a)=>pg.evaluate(([f,a])=>{const T=window.__T; const S=T.students(); return T[f](...a.map(x=>typeof x==='string'&&x.startsWith('#S')?S[+x.slice(2)]:x));},[f,a]);
// ---- ID safety: a student another device just added (not yet seen here)
await pg.evaluate(()=>{window.__DATA.roster['s099']={name:'Other Device, Added',sch:'',blk:'BSIT 1A'};});
await go(pg,'roster'); await pg.fill('#rn','Late, Lorna'); await pg.fill('#rb','BSIT 1A'); await pg.fill('#rj','2026-12-08'); await pg.dispatchEvent('#rj','change');
await pg.click('#addn'); await pg.waitForTimeout(300);
let d=await DATA(); const lid=Object.keys(d.roster).find(k=>d.roster[k].name==='Late, Lorna');
ok(lid==='s100','new student numbered after the other device\'s one ('+lid+')');
ok(d.enrol&&d.enrol.all.s[lid]&&d.enrol.all.s[lid]['20261208']==='BSIT 1A','join date recorded');
const li=await pg.evaluate(id=>window.__T.students().findIndex(s=>s.id===id),lid);
ok(await fn('attDaysS',lid,'BSIT 1A')===3,'late joiner: only roll calls from their join day count (3 of 10)');
const g=await fn('gradeOf','#S'+li,'p'); ok(g.c.q.k===0&&g.c.at.max===0,'late joiner: Prelim quizzes and roll calls before joining left out');
// offline add refused
await ctx.setOffline(true); await pg.fill('#rn','Offline, Olga'); await pg.click('#addn'); await pg.waitForTimeout(200);
ok(/internet/.test(await pg.textContent('#toast')),'adding offline is refused with a reason'); await ctx.setOffline(false);
await pg.fill('#rn','');
// ---- move a student 1A -> 1B from Dec 6
const s0=await S(0); await pg.fill('#rq',s0.name.split(',')[0]); await pg.waitForTimeout(100);
await pg.click(`[data-rman="${s0.id}"]`); await pg.selectOption('#ra','move'); await pg.fill('#rd','2026-12-06'); await pg.dispatchEvent('#rd','change'); await pg.fill('#rbk','BSIT 1B'); await pg.click('#rapply'); await pg.waitForTimeout(200);
d=await DATA(); ok(d.roster[s0.id].blk==='BSIT 1B'&&d.enrol.all.s[s0.id]['0']==='BSIT 1A'&&d.enrol.all.s[s0.id]['20261206']==='BSIT 1B','move recorded, current block updated');
const ad=await fn('attDaysS',s0.id,'BSIT 1B'); ok(ad===10,'moved: roll calls from both blocks count, each on its own days ('+ad+')');
const ac=await pg.evaluate(id=>{const T=window.__T;return T.att(),0},s0.id);
const att=await pg.evaluate(id=>{const A=window.__DATA.att2; let n=0; for(const day of Object.keys(A['bsit-1a'].d)) if(+day<20261206&&A['bsit-1a'].d[day][id])n++; for(const day of Object.keys(A['bsit-1b'].d)) if(+day>=20261206&&A['bsit-1b'].d[day][id])n++; return n;},s0.id);
ok(att===5,'(his marks exist in 1A before the move; 1B has no marks for him yet: '+att+')');
const its=await fn('gbItemsS','#S0','p'); ok(its.some(i=>i.id==='q2'),'moved: Quiz 2 given to 1A before the move still counts');
// roll call for 1A on Dec 7 leaves him out, 1B includes him
const rc=await pg.evaluate(id=>{const S=window.__T.students(); return [S.filter(s=>window.__T.blkOn(s,20261207)==='BSIT 1A').some(s=>s.id===id),S.filter(s=>window.__T.blkOn(s,20261207)==='BSIT 1B').some(s=>s.id===id)];},s0.id);
ok(!rc[0]&&rc[1],'roll call lists follow the move date');
// ---- drop and come back
const s1=await S(1); await pg.fill('#rq',s1.name.split(',')[0]); await pg.waitForTimeout(100);
await pg.click(`[data-rman="${s1.id}"]`); await pg.selectOption('#ra','drop'); await pg.fill('#rd','2026-12-09'); await pg.dispatchEvent('#rd','change'); await pg.click('#rapply'); await pg.waitForTimeout(150);
d=await DATA(); ok(d.enrol.all.s[s1.id]['20261209']==='','dropped recorded');
ok(await fn('attDaysS',s1.id,'BSIT 1A')===8,'dropped: roll calls after the drop not counted (8 of 10)');
await go(pg,'totals'); ok(!(await pg.textContent('#ttab')).includes(s1.name),'dropped student hidden in Totals');
await pg.check('#showdr'); await pg.waitForTimeout(100); ok((await pg.textContent('#ttab')).includes('Dropped'),'shown with a Dropped tag when asked'); await pg.uncheck('#showdr');
await go(pg,'roster'); await pg.fill('#rq',s1.name.split(',')[0]); await pg.waitForTimeout(100); if(!await pg.$('#ra'))await pg.click(`[data-rman="${s1.id}"]`);
ok(await pg.$eval('#ra',e=>e.value)==='back','Came back offered for a dropped student');
await pg.fill('#rd','2026-12-15'); await pg.dispatchEvent('#rd','change'); await pg.click('#rapply'); await pg.waitForTimeout(150);
const s1b=await pg.evaluate(id=>window.__T.students().find(s=>s.id===id),s1.id);
ok(!s1b.dr,'came back: active again');
const on=await pg.evaluate(s=>[window.__T.blkOn(s,20261210),window.__T.blkOn(s,20261216)],s1b); ok(on[0]===null&&on[1]==='BSIT 1A','away days skipped, back from Dec 15');
// undo the return
await pg.click(`[data-tlx="${s1.id}|20261215"]`); await pg.waitForTimeout(150);
ok(await pg.evaluate(id=>window.__T.students().find(s=>s.id===id).dr,s1.id),'undo puts the change back');
// ---- two devices at once: changes for different students both kept
await pg.evaluate(()=>window.__FDB.raw.merge('enrol','all',{s:{s05:{'20261211':''}}}));
d=await DATA(); ok(d.enrol.all.s.s05&&d.enrol.all.s[s1.id]['20261209']==='','enrolment changes from two devices both kept');
// ---- count-as-missed setting
await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{late:'z'}));
ok(await fn('attDaysS',lid,'BSIT 1A')===10,'"count as missed" makes the late joiner match Excel (10 days)');
await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{late:'s'}));
// ---- score sheet shows the late joiner tagged; scanner refuses dropped
await go(pg,'scores'); await pg.click('[data-gbt="p"]'); await pg.click('[data-gbo="q1"]'); await pg.waitForTimeout(150);
ok((await pg.textContent('#app')).includes('joined '),'score sheet tags a student who joined after the quiz');
await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(100);
await pg.evaluate(()=>window.__FDB.raw.merge('enrol','all',{s:{s05:{'20261211':''}}}));
await pg.waitForTimeout(150); await pg.click('#scopen'); await pg.waitForTimeout(400); // click the button as drawn after the enrolment change (WebKit re-draws later)
await pg.evaluate(()=>window.__T.scHandle('card #s05')); await pg.waitForTimeout(60);
ok(/not enrolled/.test(await pg.textContent('#scres')),'participation scanner refuses a dropped student'); await pg.click('#scx');
console.log('page errors:',errs.length?errs:'none'); console.log('FAILS',fails);
await b.close();})();
