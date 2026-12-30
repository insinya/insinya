// Consideration "Fill it in", for every student, term and fill mode, targets 3.00, 2.50, 2.00, 1.50:
// it reaches the target when that is possible, never puts a score above its highest possible,
// never lowers a score, never touches attendance; when the target cannot be reached, everything is at full marks.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const r=await pg.evaluate(()=>{const T=window.__T, out={cases:0,reached:0,full:0,bad:[]};
  for(const s of T.students())for(const t of ['p','m','s','f']){const g0=T.gradeOf(s,t); if(g0.r===null)continue;
    for(const tg of [3,2.5,2,1.5]){if(g0.r<=tg)continue;
      for(const m of ['e','v','l']){out.cases++; const d=T.rzFill(s,t,tg,m), g=T.rzSimD(s,t,d);
        const its=Object.keys(d).map(id=>({it:T.gbList().find(x=>x.id===id),v:d[id],old:T.gbScore(id,s.id)}));
        const over=its.filter(x=>x.v>x.it.mx+1e-9), lower=its.filter(x=>x.old!==null&&x.v<x.old-1e-9), att=g.c.at.got!==g0.c.at.got;
        if(over.length||lower.length||att)out.bad.push(s.name+' '+t+' '+tg+' '+m+': '+(over.length?'above max ':'')+(lower.length?'lowered ':'')+(att?'attendance changed':''));
        if(g.r!==null&&g.r<=tg+1e-9)out.reached++;
        else{ // could not reach: every score that counts in this term must be at full marks
          const left=['q','a','j','e','o'].flatMap(c=>T.gbItemsS(s,t,c)).filter(it=>!it.ci&&((d[it.id]!==undefined?d[it.id]:T.gbScore(it.id,s.id))||0)<it.mx-1e-9);
          if(left.length)out.bad.push(s.name+' '+t+' '+tg+' '+m+': stopped at '+g.r+' with '+left.length+' scores not full'); else out.full++;}}}}
  return out;});
console.log('   '+r.cases+' cases: target reached in '+r.reached+', everything already full in '+r.full);
ok(r.cases>100,'many cases checked ('+r.cases+')');
ok(!r.bad.length,'every case behaves\n  '+r.bad.slice(0,10).join('\n  '));
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
