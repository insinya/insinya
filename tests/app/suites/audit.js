// The integrity audit: rules every student and every record must satisfy, checked inside the app after every step.
// It recounts from the raw saved records wherever it can, instead of trusting the app's own totals.
exports.audit=async function(pg){return pg.evaluate(()=>{
  const T=window.__T, D=window.__DATA, cfg=T.cfg(), V=[], W=[], snap={}, R=x=>Math.round(x*100)/100;
  const st=T.students(), ids=new Set(st.map(s=>s.id)), TKs=['p','m','s','f'];
  const X=T.totalsX(), awd=[]; Object.values(D.awd||{}).forEach(d=>Object.entries(d.e||{}).forEach(([k,e])=>awd.push(Object.assign({k},e))));
  Object.values(D.awards||{}).forEach(e=>awd.push(e));
  const imps=(D.imports||{}).kobo||{};
  // ---- records that point at no student
  awd.forEach(e=>{if(!ids.has(e.sid))W.push('stamp record for a student not in the class list: '+e.sid);});
  Object.entries(D.gbs||{}).forEach(([iid,d])=>Object.keys(d.s||{}).forEach(sid=>{if(!ids.has(sid))W.push('score on '+iid+' for a student not in the class list: '+sid);}));
  Object.entries(D.att2||{}).forEach(([k,d])=>Object.entries(d.d||{}).forEach(([day,m])=>Object.keys(m||{}).forEach(sid=>{if(!ids.has(sid))W.push('roll call mark on '+day+' in '+k+' for a student not in the class list: '+sid);})));
  st.forEach(s=>{
    const id=s.id, nm=s.name, x=X[id]||{sum:0,used:0,n:0};
    // ---- stamp points, recounted from the raw records
    let earned=0, used=0; awd.filter(e=>e.sid===id).forEach(e=>{if(e.adj)used+=Math.abs(Number(e.pts)||0); else earned+=Number(e.pts)||0;});
    earned+=((imps.tot||{})[id]||[0,0])[1]*0; // Kobo totals are folded in by the app after hiding; compared below via the app's own Kobo part
    const kS=x.ks||0, kU=x.ku||0; earned=R(earned+kS+(s.bo||0)); used=R(used+kU);
    let cap=Number(cfg.cap)||0, eC=cap>0?Math.min(Math.max(0,earned),cap):Math.max(0,earned), bal=R(Math.max(0,eC-used));
    const appBal=T.overall(s,x.sum,x.used);
    if(Math.abs(appBal-bal)>0.001)V.push(nm+': stamp balance '+appBal+' but the records give '+bal);
    if(used>eC+0.001){const appShort=T.stShort?T.stShort(s,x):null;
      if(appShort!==null&&Math.abs(appShort-R(used-eC))<0.001)W.push(nm+': used '+R(used-eC)+' more points than earned, and the app shows it');
      else V.push(nm+': OVERSPENT: '+used+' points used but only '+eC+' earned, and the app does not show it (balance 0)');}
    // ---- attendance, recounted from the raw roll call marks
    const aw={p:T.attW?T.attW('p'):1};
    let sem={p:0,l:0,x:0,a:0,d:0};
    Object.entries(D.att2||{}).forEach(([k,d])=>{const b=d.blk; Object.entries(d.d||{}).forEach(([day,m])=>{
      const on=T.blkOnId(id,s.blk,Number(day)); if(on!==b)return; sem.d++; const v=(m||{})[id]; if(v&&sem[v]!==undefined)sem[v]++;});});
    const ad=T.attDaysS(id,s.blk), ao=T.attOf(id,s.blk);
    if(!T.lateZero||!T.lateZero()){
      if(ad!==sem.d)V.push(nm+': attendance days '+ad+' but the roll calls give '+sem.d);
      ['p','l','x','a'].forEach(k=>{if((ao[k]||0)!==sem[k])V.push(nm+': attendance '+k+' '+ao[k]+' but the roll calls give '+sem[k]);});}
    // ---- grades: in range, parts within their maximum, exam bonus within the rules
    const g4=TKs.map(t=>{const g=T.gradeOf(s,t);
      if(g.r!==null&&!(g.r>=1&&g.r<=5))V.push(nm+' '+t+': grade '+g.r+' out of range');
      if(g.pct!==null&&g.pct!==undefined&&!(g.pct>=0&&g.pct<=100.0001))V.push(nm+' '+t+': '+g.pct+'% out of range');
      Object.entries(g.c||{}).forEach(([k,c])=>{if(!c||typeof c.got!=='number')return; if(c.got<-0.0001)V.push(nm+' '+t+' '+k+': negative '+c.got); if(c.max>0&&c.got>c.max+0.0001)V.push(nm+' '+t+' '+k+': '+c.got+' over its maximum '+c.max); if(!isFinite(c.got)||!isFinite(c.max))V.push(nm+' '+t+' '+k+': not a number');});
      const sb=(g.c.e||{}).sb||0;
      if(sb){const rate=T.stRate(), pool=T.stUsedPool(s,t); if(sb>Math.floor(pool/rate+1e-9))V.push(nm+' '+t+': exam bonus +'+sb+' but only '+pool+' points used at '+rate+' each');
        if(cfg.stCapOn&&sb>(Number(cfg.stCap)||10))V.push(nm+' '+t+': exam bonus +'+sb+' over the limit');}
      return [g.r,g.full,g.pct,(g.c.at||{}).got,(g.c.at||{}).max,(g.c.o||{}).got,(g.c.o||{}).max,sb];});
    T.gbList().filter(it=>it.c==='e').forEach(it=>{const sc=T.gbScore(it.id,id); if(sc===null)return; const add=T.stBonusItem(it,s); if(sc+add>it.mx+0.0001)V.push(nm+': '+it.n+' '+sc+' + bonus '+add+' over '+it.mx);});
    // ---- the students' lookup record says the same as the app
    let pub=null; try{pub=T.gbPub(s);}catch(e){V.push(nm+': lookup record failed: '+e.message);}
    const P=pub&&pub[0]&&pub[0].p;
    if(P)TKs.forEach((t,i)=>{const r=P[t]; if(!r)return; const g=T.gradeOf(s,t), want=g.r===null?'':T.fmtR(g.r);
      if(r.r!==undefined&&String(r.r)!==want&&!(r.r===null&&want===''))V.push(nm+' '+t+': lookup shows grade '+r.r+' but the app has '+want);});
    snap[id]={blk:s.blk,dr:!!s.dr,bal:appBal,used:R(x.used),g:g4,f:(f=>[f.v,f.full])(T.finalOf(s)),att:[ad,ao.p,ao.l,ao.x,ao.a],part:T.partOf(s).length,warn:JSON.stringify(T.absWarn(s))};
  });
  // ---- every student is in exactly one block of the class list
  const blocks=T.blocks(); st.forEach(s=>{if(!s.dr&&blocks.indexOf(s.blk)<0)V.push(s.name+': block '+s.blk+' is not a known block');});
  return {V,W,snap,n:st.length};
});};

// Every screen: no "NaN", "undefined", "[object", "Infinity" anywhere, no page errors.
exports.sweep=async function(pg,clock){
  const bad=[], tick=async ms=>{if(clock)await pg.clock.runFor(ms); else await pg.waitForTimeout(ms);};
  const look=async where=>{const t=await pg.evaluate(()=>document.getElementById('app').innerText); const m=t.match(/.{0,40}(NaN|undefined|\[object|Infinity).{0,40}/); if(m)bad.push(where+': "'+m[0].replace(/\s+/g,' ')+'"');};
  const tabs=await pg.$$eval('.tabs [data-tab]',e=>e.map(x=>x.getAttribute('data-tab')));
  for(const tb of tabs){await pg.click('.tabs [data-tab="'+tb+'"]'); await tick(200);
    const subs=await pg.$$eval('.subtabs [data-tab]',e=>e.map(x=>x.getAttribute('data-tab'))).catch(()=>[]);
    if(tb.charAt(0)==='@'&&subs.length){for(const sb of subs){await pg.click('.subtabs [data-tab="'+sb+'"]'); await tick(200);
        if(sb==='totals'){for(const t of ['p','m','s','f','']){await pg.click('[data-term="'+t+'"]'); await tick(150); await look('Totals '+(t||'semester'));
          const ex=await pg.$eval('table.tt tr.clk',e=>e.getAttribute('data-ex')).catch(()=>null); if(ex){const sel='table.tt tr.clk[data-ex="'+ex+'"]'; await pg.click(sel); await tick(200); await pg.evaluate(()=>document.querySelectorAll('tr.ttopen + tr details').forEach(d=>d.open=true)); await tick(100); await look('Totals '+(t||'semester')+' record'); if(await pg.$('tr.ttopen'))await pg.click(sel); await tick(100);}}}
        else await look(tb+' / '+sb);}}
    else if(tb==='scores'){for(const t of ['p','m','s','f']){await pg.click('[data-gbt="'+t+'"]').catch(()=>{}); await tick(150); await look('Scores '+t);}}
    else await look(tb);}
  return bad;
};
// which students changed between two snapshots
exports.diff=function(a,b){return Object.keys(b).filter(id=>JSON.stringify(a[id])!==JSON.stringify(b[id]));};
