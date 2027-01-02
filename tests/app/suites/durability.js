// Durability: the app under bombardment. Seeded random tapping and typing on a phone and a computer,
// a flood of scans, saves that fail or are slow, a big class, hostile input, and changes arriving from
// another device while the teacher is typing. Every run uses fixed seeds, so a failure can be replayed exactly.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const SEEDS=(process.env.SEEDS||'11,23').split(',').map(Number), STEPS=Number(process.env.STEPS||500);
function rng(seed){let s=seed>>>0; return ()=>{s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296;};}
const HOSTILE=['<img src=x onerror="window.__xss=1">','"><script>window.__xss=2<\/script>',"'; DROP TABLE students; --",
  'Ñoño, José María Dela Cruz-Santos','👩‍🏫📚✅','‮gnp.exe','x'.repeat(600),'   ','-5','0','7','99999','1e309','3.5','12abc','nan','<b>bold</b>'];
const NOGO=/delete|remove|clear|reset|restore|sign ?out|log ?out|erase|wipe|archive|start over|new term|forget|disconnect|import|upload|download|export|print|camera|share|copy|backup|publish|send|install|update now|reload|replace|merge|undo all/i;
const BADTEXT=/\bNaN\b|\bundefined\b|\[object Object\]|\bInfinity\b/;

async function open(b,vp,q){const pg=await b.newPage({viewport:vp}); pg.__errs=[];
  pg.on('pageerror',e=>pg.__errs.push(e.message.slice(0,160))); pg.on('dialog',d=>d.dismiss().catch(()=>{}));
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.route(/^https?:\/\/(?!.*(gstatic|googleapis|cdnjs|jsdelivr))/,r=>r.abort());   // no outside links open
  await pg.goto('file://'+D+'preview.html?'+(q||'terms&gb')); await pg.waitForTimeout(1500); return pg;}

// data that must stay sound whatever is tapped
const audit=pg=>pg.evaluate(()=>{const D=window.__DATA, T=window.__T, bad=[];
  Object.keys(D.gbs||{}).forEach(id=>{const it=(D.gbi||{})[id], s=(D.gbs[id]||{}).s||{};
    Object.keys(s).forEach(sid=>{const v=s[sid]; if(v===null||v==='')return;
      if(typeof v!=='number'||!isFinite(v)||v<0||(it&&v>it.mx))bad.push('score '+id+'/'+sid+'='+JSON.stringify(v));});});
  Object.keys(D.awd||{}).forEach(d=>Object.values((D.awd[d]||{}).e||{}).forEach(e=>{if(!e||typeof e.pts!=='number'||!isFinite(e.pts)||e.pts<=0||!e.sid)bad.push('stamp '+d+' '+JSON.stringify(e).slice(0,80));}));
  Object.keys(D.roster||{}).forEach(id=>{const r=D.roster[id]; if(!r||typeof r.name!=='string'||!r.name.trim())bad.push('student '+id);});
  try{const tx=T.totalsX(); Object.keys(tx).forEach(id=>{const x=tx[id]; if(!isFinite(x.sum)||!isFinite(x.used))bad.push('total '+id);});}catch(e){bad.push('totals threw '+e.message);}
  return {bad:bad.slice(0,8),nbad:bad.length,xss:window.__xss||0,students:Object.keys(D.roster||{}).length};});

async function monkey(b,vp,seed,label){
  const pg=await open(b,vp), R=rng(seed), pick=a=>a[Math.floor(R()*a.length)];
  const a0=await audit(pg); let shown=[], stuck=0, acted=0;
  for(let i=0;i<STEPS;i++){
    const cands=await pg.evaluate(nogo=>{const re=new RegExp(nogo,'i'), out=[];
      document.querySelectorAll('button,[data-tab],a[href^="#"],input,select,textarea,summary,[role=button],[role=tab]').forEach((e,k)=>{
        const r=e.getBoundingClientRect(); if(r.width<2||r.height<2||e.disabled||e.closest('[hidden]'))return;
        if(getComputedStyle(e).visibility==='hidden')return;
        const t=(e.textContent||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.id||'')+' '+(e.title||'');
        if(re.test(t)||e.type==='file'||e.target==='_blank')return;
        e.setAttribute('data-mk',String(k)); out.push({k:String(k),tag:e.tagName,type:e.type||''});});
      return out;},NOGO.source);
    if(!cands.length){stuck++; await pg.keyboard.press('Escape'); continue;}
    const c=pick(cands), sel='[data-mk="'+c.k+'"]';
    try{
      if(c.tag==='INPUT'&&!/checkbox|radio|button|submit|range|color/.test(c.type)||c.tag==='TEXTAREA'){
        await pg.fill(sel,pick(HOSTILE),{timeout:800}); if(R()<0.5)await pg.press(sel,pick(['Enter','Tab']),{timeout:800});}
      else if(c.tag==='SELECT'){const n=await pg.$eval(sel,e=>e.options.length); if(n)await pg.selectOption(sel,{index:Math.floor(R()*n)},{timeout:800});}
      else await pg.click(sel,{timeout:800});
      acted++;
    }catch(e){/* element went away mid-action: that is the app re-drawing, fine */}
    if(R()<0.05)await pg.keyboard.press(pick(['Escape','Enter','Tab','Backspace']));
    await pg.waitForTimeout(15);
    if(i%50===49){const t=await pg.evaluate(()=>document.body.innerText); const m=t.match(new RegExp('.{0,40}('+'\\bNaN\\b|\\bundefined\\b|\\[object Object\\]|\\bInfinity\\b'+').{0,40}'));
      if(m&&shown.length<3)shown.push('step '+(i+1)+': …'+m[0].replace(/\s+/g,' ')+'…');}
  }
  const a1=await audit(pg);
  // still usable afterwards: every main screen opens
  await pg.keyboard.press('Escape'); if(await pg.isVisible('#scx'))await pg.click('#scx');   // the scanner covers the screen until its Close button is tapped, by design
  let navOk=true;
  for(const k of ['home','award','roll','scores']){try{await pg.click('.tabs [data-tab="'+k+'"]',{timeout:2000}); await pg.waitForTimeout(80);}catch(e){navOk=false;
    if(process.env.DBG){console.log('NAV',k,e.message.split('\n').filter(l=>/intercept|visible|waiting/.test(l)).slice(0,4).join(' / ')); await pg.screenshot({path:'/tmp/nav-'+label.replace(/\W+/g,'_')+'.png'});}}}
  const w=await pg.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
  ok(pg.__errs.length===0,label+': no script errors in '+STEPS+' random actions ('+acted+' done)'+(pg.__errs.length?' — '+[...new Set(pg.__errs)].slice(0,3).join(' | '):''));
  ok(shown.length===0,label+': no NaN, undefined or [object Object] on screen'+(shown.length?' — '+shown.join(' / '):''));
  ok(a1.xss===0,label+': none of the hostile text ran as code');
  ok(a1.nbad===0,label+': every saved score is within 0 and its maximum, every stamp and total is a real number'+(a1.nbad?' — '+a1.bad.join('; '):''));
  ok(navOk&&w[0]<=w[1]+1,label+': afterwards every main screen still opens and nothing spills sideways ('+w[0]+'/'+w[1]+')');
  await pg.close(); return a0;
}

(async()=>{const b=await chromium.launch();
// 1 random tapping and typing
for(const seed of SEEDS){
  await monkey(b,{width:390,height:844},seed,'phone, seed '+seed);
  await monkey(b,{width:1280,height:820},seed+1000,'computer, seed '+(seed+1000));
}

// 2-4 the scanner under pressure (controlled clock, like the stamps test)
{ const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.clock.install({time:new Date('2026-12-17T09:00:00')});
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
  const T=(f,a)=>pg.evaluate(f,a);
  const S=await T(()=>window.__T.students().map(s=>({id:s.id,name:s.name})));
  const since=new Date('2026-12-17T08:00:00').getTime();
  const pts=()=>T(t=>{const o={}; Object.values(window.__DATA.awd||{}).forEach(d=>Object.values(d.e||{}).forEach(e=>{if(e.ts>=t)o[e.sid]=(o[e.sid]||0)+e.pts;})); return o;},since);
  const scan=async (t,ms)=>{await T(x=>window.__T.scHandle(x),t); await pg.clock.runFor(ms==null?60:ms);};
  await pg.click('.tabs [data-tab="scan"]'); await pg.clock.runFor(200); await pg.click('#stopen'); await pg.clock.runFor(400);
  await pg.waitForFunction(()=>/Camera blocked/.test((document.getElementById('scres')||{}).textContent||''),null,{timeout:10000}).catch(()=>{});
  await pg.click('[data-stp="2"]'); await pg.clock.runFor(100);
  // 2a one card held in front of the camera: 30 readings in 2 seconds
  for(let i=0;i<30;i++)await scan('TMC card #'+S[0].id,66);
  let p=await pts(); ok(p[S[0].id]===2,'one card read 30 times in 2 seconds gives its stamp once (+2): got '+p[S[0].id]);
  // 2b a queue of students: 20 different cards, one every 80 ms
  await pg.clock.runFor(70000);
  for(let i=1;i<=20;i++)await scan('TMC card #'+S[i].id,80);
  await pg.clock.runFor(500); p=await pts();
  const got=S.slice(1,21).map(s=>p[s.id]||0);
  ok(got.every(v=>v===2),'20 different cards in 1.6 seconds: each gets exactly +2 ('+got.join(',')+')');
  // 3 a bad connection: about a third of saves fail (seeded)
  await pg.clock.runFor(70000);
  await T(()=>{const F=window.__FDB, R=(s=>()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;})(7); F.__m=F.raw.merge;
    F.raw.merge=function(){return R()<0.35?Promise.reject({code:'unavailable'}):F.__m.apply(this,arguments);};});
  const before=await pts(), msgs=[];
  for(const s of S.slice(1,21)){await scan('TMC card #'+s.id+' ',400); msgs.push(await pg.textContent('#scres'));}
  await pg.clock.runFor(800); let after=await pts();
  const gained=S.slice(1,21).map(s=>(after[s.id]||0)-(before[s.id]||0));
  const saidSaved=msgs.filter(m=>/stamp saved/.test(m)).length, saidNot=msgs.filter(m=>/NOT saved/.test(m)).length;
  ok(gained.every(v=>v===0||v===2),'bad connection: each student has the stamp once or not at all, never twice or half ('+gained.join(',')+')');
  ok(saidNot>0&&saidSaved===gained.filter(v=>v===2).length&&saidNot===gained.filter(v=>v===0).length,'bad connection: every scan says honestly whether it was saved ('+saidSaved+' saved, '+saidNot+' NOT saved)');
  // the connection comes back: scanning the missed ones again saves them, once
  await T(()=>{const F=window.__FDB; F.raw.merge=F.__m;}); await pg.clock.runFor(70000);
  for(const s of S.slice(1,21).filter((s,i)=>gained[i]===0))await scan('TMC card #'+s.id+'  ',400);
  after=await pts(); const fin=S.slice(1,21).map(s=>(after[s.id]||0)-(before[s.id]||0));
  ok(fin.every(v=>v===2),'when the connection returns, the missed students are given their stamp, once each');
  // 4 a slow connection: every save takes 1.5 seconds; 10 cards in quick succession
  await pg.clock.runFor(70000);
  await T(()=>{const F=window.__FDB; F.raw.merge=function(){const a=arguments,t=this; return new Promise(r=>setTimeout(()=>r(F.__m.apply(t,a)),1500));};});
  const b4=await pts();
  for(const s of S.slice(1,11))await scan('TMC card #'+s.id+'   ',120);
  await pg.clock.runFor(4000); const a4=await pts();
  const g4=S.slice(1,11).map(s=>(a4[s.id]||0)-(b4[s.id]||0));
  ok(g4.every(v=>v===2),'slow connection (1.5 s per save): 10 quick scans each saved exactly once ('+g4.join(',')+')');
  await T(()=>{const F=window.__FDB; F.raw.merge=F.__m;});
  ok(errs.length===0,'scanner under pressure: no script errors'+(errs.length?' — '+errs.slice(0,2).join(' | '):''));
  await pg.close(); }

// 5 a big class: 321 students, every screen
{ const pg=await open(b,{width:390,height:844},'terms&gb&big'); const times=[];
  /* the one-time move of older roll calls comes first: the stand-in database redraws for every save, so it is not part of this timing */
  for(let i=0;i<120&&!(await pg.evaluate(()=>{const A=window.__DATA.att2||{},k=Object.keys(A); return k.length&&k.every(x=>A[x].mig)&&!Object.keys(window.__DATA.awards||{}).length;}));i++)await new Promise(r=>setTimeout(r,500)); await new Promise(r=>setTimeout(r,1500));
  for(const k of ['home','award','roll','scan','scores','@totalsg','@setup','@care']){const t0=Date.now();
    await pg.click('.tabs [data-tab="'+k+'"]'); await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>r()))); times.push(k+' '+(Date.now()-t0)+'ms');}
  const slow=times.filter(x=>Number(x.split(' ')[1].replace('ms',''))>1500);
  ok(slow.length===0,'321 students: every screen opens in under 1.5 seconds ('+times.join(', ')+')');
  ok(pg.__errs.length===0,'321 students: no script errors');
  await pg.close(); }

// 6 hostile names in the class list, shown on every screen and in the students' page
{ const pg=await open(b,{width:390,height:844});
  await pg.evaluate(H=>{const ids=window.__T.students().map(s=>s.id); H.forEach((h,i)=>window.__FDB.raw.merge('roster',ids[i],{name:h.trim()?h:'Blank, Name'}));},HOSTILE.slice(0,8));
  await pg.waitForTimeout(400);
  for(const k of ['home','award','roll','scan','scores','@totalsg','@setup','@care']){await pg.click('.tabs [data-tab="'+k+'"]'); await pg.waitForTimeout(150);}
  const lk=await pg.evaluate(()=>window.__T.lookupHtml());
  const p2=await b.newPage({viewport:{width:390,height:844}}); await p2.route(/^https?:/,r=>r.abort()); await p2.setContent(lk); await p2.waitForTimeout(300);
  const w=await pg.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
  ok((await pg.evaluate(()=>window.__xss||0))===0&&(await p2.evaluate(()=>window.__xss||0))===0,'hostile student names never run as code, in the app or the students\' page');
  ok(w[0]<=w[1]+1,'a 600-letter name does not push the screen sideways ('+w[0]+'/'+w[1]+')');
  ok(pg.__errs.length===0,'hostile names: no script errors'+(pg.__errs.length?' — '+pg.__errs.slice(0,2).join(' | '):''));
  await p2.close(); await pg.close(); }

// 7 another device keeps changing data while the teacher types a score
{ const pg=await open(b,{width:390,height:844});
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200);
  const tb=await pg.$('[data-gbt="p"]'); if(tb){await tb.click(); await pg.waitForTimeout(250);}
  await pg.click('[data-gbo="q1"]',{timeout:3000}).catch(()=>{}); await pg.waitForTimeout(400);
  const inp=await pg.$('input[data-gs]');
  if(inp){
    const sid=await inp.getAttribute('data-gs'); await inp.click(); await inp.fill(''); await pg.keyboard.type('1');
    await pg.evaluate(()=>{let n=0; const t=setInterval(()=>{window.__FDB.raw.merge('log','r'+n,{ts:Date.now(),k:'x',t:'remote '+n,sid:''}); if(++n>=60)clearInterval(t);},25);});
    await pg.keyboard.type('5'); await pg.waitForTimeout(900); await pg.keyboard.type('');
    const st=await pg.evaluate(s=>{const e=document.querySelector('input[data-gs="'+s+'"]'); return {v:e&&e.value,f:document.activeElement===e};},sid);
    ok(st.v==='15'&&st.f,'60 changes from another device while typing a score: the typed "15" and the cursor stay put (value "'+st.v+'", focused '+st.f+')');
  } else ok(false,'could not open a score sheet to type in');
  ok(pg.__errs.length===0,'changes from another device: no script errors');
  await pg.close(); }

await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
