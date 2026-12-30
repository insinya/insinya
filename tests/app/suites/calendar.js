// The calendar: a semester whose terms cross into 2027. At each moment (end of 2026, just after midnight on New Year,
// the first school day of 2027, mid-semester, the last week) every screen opens without errors or broken numbers,
// the term and week are right, a roll call and a stamp land on the right date, and grades do not change just
// because the year turned.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const TERMS={p:20261201,m:20270104,s:20270201,f:20270301};
const MOMENTS=[
  ['2026-12-31T08:00:00','p',5,'the last day of 2026'],
  ['2027-01-01T00:05:00','p',5,'five minutes into 2027'],
  ['2027-01-04T09:00:00','m',1,'the first school day of 2027 (Midterm starts)'],
  ['2027-02-15T10:30:00','s',3,'mid-semester'],
  ['2027-03-31T16:00:00','f',5,'the last week']];
(async()=>{const b=await chromium.launch();
let gradesAt={};
for(const [when,term,week,label] of MOMENTS){
  const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
  await pg.clock.install({time:new Date(when)});
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.goto('file://'+D+'preview.html?gb'); await pg.waitForTimeout(1200);
  const T=(f,a)=>pg.evaluate(f,a);
  // the teacher's semester, and a little history from December 2026
  await T(t=>{const F=window.__FDB; F.raw.merge('config','f',{terms:t});},TERMS); await pg.waitForTimeout(300);
  const today=await T(()=>window.__T.ymdToday());
  const want=Number(when.slice(0,10).replace(/-/g,''));
  ok(today===want,label+': today is '+today);
  const tn=await T(()=>window.__T.termNow?window.__T.termNow():null);
  ok(tn===term,label+': the term is '+tn+' (expected '+term+')');
  // every screen, and the words on it
  const bad=[];
  for(const k of ['home','award','roll','scan','scores','@totalsg','@setup','@care']){await pg.click('.tabs [data-tab="'+k+'"]'); await pg.waitForTimeout(150);
    const subs=await pg.$$eval('.subtabs [data-tab]',x=>x.map(e=>e.getAttribute('data-tab')));
    for(const s of subs.length?subs:[null]){if(s){await pg.click('.subtabs [data-tab="'+s+'"]'); await pg.waitForTimeout(120);}
      const t=await pg.evaluate(()=>document.body.innerText); const m=t.match(/.{0,30}(\bNaN\b|\bundefined\b|\[object Object\]|Invalid Date|\bInfinity\b|week -\d|week 0\b).{0,30}/);
      if(m)bad.push(k+(s?'/'+s:'')+': '+m[0].replace(/\s+/g,' '));}}
  ok(!bad.length,label+': every screen opens with no broken dates or numbers'+(bad.length?' — '+bad.slice(0,3).join(' | '):''));
  await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(200);
  const head=(await pg.textContent('#app')).match(/(Prelim|Midterm|Semi-final|Final) · week (\d+)/);
  ok(head&&Number(head[2])===week,label+': Home says "'+(head?head[0]:'nothing')+'" (expected week '+week+')');
  // a roll call and a stamp today land on today's date
  await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(200);
  await pg.selectOption('#rcb','BSIT 1A').catch(()=>{}); await pg.waitForTimeout(150);
  await pg.click('#rcgo'); await pg.waitForTimeout(200);
  for(let i=0;i<3;i++){await pg.click('[data-rc="p"]'); await pg.waitForTimeout(60);}
  await pg.click('#rcend'); await pg.waitForTimeout(150); await pg.click('#rcsave'); await pg.waitForTimeout(300);
  const att=await T(d=>{const A=window.__T.att(); const s=A[window.__T.slugOf('BSIT 1A')]; return Object.keys(((s||{}).d)||{}).map(Number);},today);
  ok(att.includes(today),label+': the roll call is saved under '+today+' ('+att.slice(-3).join(', ')+')');
  const sid=await T(()=>window.__T.students().find(s=>s.blk==='BSIT 1A').id);
  await T(s=>window.__T.award(s,2),sid); await pg.waitForTimeout(400);
  const aw=await T(([s,d])=>{const o=[]; Object.entries(window.__DATA.awd||{}).forEach(([k,x])=>Object.values((x||{}).e||{}).forEach(e=>{if(e.sid===s)o.push(Number(k.replace(/\D/g,'').slice(0,8))||null);})); return o;},[sid,today]);
  ok(aw.includes(today),label+': the stamp is filed under '+today+' ('+aw.join(', ')+')');
  // the stamp and the roll call count in this term, and in the right week of the students' record
  const g=await T(([s,t])=>{const st=window.__T.students().find(x=>x.id===s); const r=window.__T.gradeOf(st,t); return {pts:r.c.o.pts,att:r.c.at.max,pct:r.pct};},[sid,term]);
  ok(g.att>0,label+': today\'s roll call counts in the '+term+' term (attendance out of '+g.att+')');
  ok(errs.length===0,label+': no script errors'+(errs.length?' — '+errs.slice(0,2).join(' | '):''));
  await pg.close();
}
// the same records, read either side of midnight, give the same grades
{ const g2=[];
  for(const when of ['2026-12-31T23:58:00','2027-01-01T00:02:00']){const pg=await b.newPage(); await pg.clock.install({time:new Date(when)});
    await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort()); await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1200);
    g2.push(await pg.evaluate(()=>{const T=window.__T; return JSON.stringify(T.students().map(s=>['p','m','s','f'].map(t=>{const g=T.gradeOf(s,t); return [g.pct,g.r,g.full];})).concat([T.students().map(s=>T.finalOf(s).v)]));})); await pg.close();}
  ok(g2[0]===g2[1],'the same records give the same grades at 23:58 on 31 December and 00:02 on 1 January');
}
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
