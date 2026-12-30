// A whole exam checked from photos, at class scale, the way a teacher does it: batches of 20 phone photos at random angles,
// light and blur, every question the app asks answered like a careful teacher, then every saved answer and score compared
// with what each student really shaded, scored independently. PART=A: keys typed (4 sets). PART=B: sets made from a
// questionnaire (questions and choices shuffled per set), scored by mapping back to the original questions.
const {chromium}=require('playwright'); const L=require('./omlib.js'); const D=L.D;
const PART=process.env.PART||'A', N=100, C=5, K=4, SETS='ABCD', LET='ABCDE';
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
const R=L.rng(PART==='A'?11:29), q=L.rng(PART==='A'?101:303);
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,200)));
pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb&big',{timeout:180000}); await pg.waitForTimeout(1500);
const all=await pg.evaluate(()=>window.__T.students().filter(s=>!s.dr).map(s=>({id:s.id,name:s.name,sch:s.sch,blk:s.blk})));
const blocks=[...new Set(all.map(s=>s.blk))].sort(), mine=PART==='A'?blocks.slice(0,8):blocks.slice(8), outside=blocks.filter(x=>!mine.includes(x));
// ---- the exam, its keys, and two other exams (an outside block's own exam, and another exam with answer sheets)
const rk=()=>{let k=''; for(let i=0;i<N;i++)k+=LET[Math.floor(R()*C)]; return k;};
let om, ok0=null, map=null;
if(PART==='A'){const keys={}; for(const s of SETS)keys[s]=rk(); keys.A=keys.A.slice(0,40)+'*'+keys.A.slice(41); om={n:N,c:C,k:K,p:'l',keys};}
else{ok0=rk(); ok0=ok0.slice(0,40)+'*'+ok0.slice(41); map={};
  for(const s of SETS){const order=[...Array(N).keys()].sort(()=>R()-.5); map[s]=order.map(x=>{const pl=LET.split('').sort(()=>R()-.5).join(''); return x+':'+pl;}).join(',');}
  const qz={map,ok:ok0,f:'Prelim questionnaire.docx',at:1}; const keys=await pg.evaluate(([q,ok,k])=>window.__T.y75.qzKeysFrom(q,ok,k),[qz,ok0,K]);
  // the keys the app derives, checked against an independent derivation
  let same=true; for(const s of SETS){const mine=map[s].split(',').map(seg=>{const [x,pl]=seg.split(':'); const a=ok0[Number(x)]; return a==='*'?'*':LET[pl.indexOf(a)];}).join(''); if(mine!==keys[s])same=false;}
  ok(same,'the four set keys the app makes from the shuffled questionnaire match an independent derivation');
  om={n:N,c:C,k:K,p:'l',keys,qz};}
await pg.evaluate(([om,mine,outside])=>{const F=window.__FDB.raw; F.set('gbi','ox',{t:'p',c:'e',n:'Prelim exam',mx:100,day:20261204,b:mine,ts:1,om}); F.set('gbr','ox',{r:{}});
  F.set('gbi','oy',{t:'p',c:'e',n:'Prelim exam (other blocks)',mx:50,day:20261204,b:outside,ts:2});
  const k2={}; 'ABCD'.split('').forEach(s=>{k2[s]=om.keys[s].split('').reverse().join('');}); F.set('gbi','oz',{t:'m',c:'e',n:'Midterm exam',mx:100,day:20261220,b:mine,ts:3,om:{n:100,c:5,k:4,p:'l',keys:k2}}); F.set('gbr','oz',{r:{}});},[om,mine,outside]);
await pg.waitForTimeout(400);
const keyOf=async s=>(await pg.evaluate(s=>window.__DATA.gbi.ox.om.keys[s],s));
const KEYS={}; for(const s of SETS)KEYS[s]=await keyOf(s); const ZKEYS=await pg.evaluate(()=>window.__DATA.gbi.oz.om.keys);
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); await pg.click('[data-gbt="p"]'); await pg.waitForTimeout(300);
await pg.selectOption('#gbb',mine[0]).catch(()=>{}); await pg.waitForTimeout(300); await pg.click('[data-gbo="ox"]'); await pg.waitForTimeout(500);
ok(!!(await pg.$('#omf')),'the exam opens with "Check from photos"');
// ---- who sits the exam, and what each one does
const mem=all.filter(s=>mine.includes(s.blk)); const out=all.filter(s=>outside.includes(s.blk));
const plan={}, intended={}; // sid -> answers the teacher ends up confirming
mem.forEach(s=>{const set=SETS[Math.floor(R()*K)], ab=.35+R()*.6; const key=KEYS[set];
  plan[s.id]={set, fill:L.fillPlan(R,N,C,i=>key[i]==='*'?LET[Math.floor(R()*C)]:(R()<ab?key[i]:LET[(LET.indexOf(key[i])+1+Math.floor(R()*(C-1)))%C]))};});
const absent=[mem[3],mem[40],mem[120]].map(s=>s.id); absent.forEach(id=>delete plan[id]);
const S={unknown:mem[5],noSet:mem[6],wrongSet:mem[7],retake:mem[8],twice:mem[9],wrongExam:mem[10],faintId:mem[11],sit:out[4]};
// a student who answered set B perfectly but shaded set C
plan[S.wrongSet.id]={set:'B',shade:'C',fill:KEYS.B.split('').map(a=>({a:a==='*'?'A':a,kind:'ok'}))};
plan[S.noSet.id].noSet=true; plan[S.unknown.id].sch='26-999999'; plan[S.faintId.id].faintId=true;
const sitPlan={set:'A',fill:L.fillPlan(R,N,C,i=>KEYS.A[i]==='*'?'A':KEYS.A[i])};
// ---- photos, in batches of 20 (a gallery selection), in a shuffled order
const P=await L.pages(b); const t0=Date.now(); let made=0;
async function shoot(sid,p,extra){const st=all.find(s=>s.id===sid)||{}; made++;
  const fill=p.fill.map(x=>Object.assign({},x));
  let sch=p.sch||st.sch; if(p.faintId)sch=sch; // one ID digit is left blank below
  const buf=await L.photo(P,pg,extra&&extra.item||'ox',{plan:fill,set:p.shade||p.set,noSet:p.noSet,sch:p.faintId?sch.slice(0,-1):sch,C,name:st.name,shot:L.randShot(q),r:R});
  return buf;}
const queue=[]; mem.forEach(s=>{if(plan[s.id]&&s.id!==S.wrongExam.id)queue.push({sid:s.id});});
queue.sort(()=>R()-.5);
// specials placed in the run
queue.splice(15,0,{sid:S.twice.id,again:true}); // the same photo twice in one batch (placed next to the first below)
queue.splice(30,0,{sid:S.wrongExam.id,midterm:true}); queue.splice(55,0,{sid:S.wrongExam.id});
queue.splice(70,0,{sid:S.sit.id,sit:true}); queue.push({sid:S.retake.id,retake:true}); queue.splice(80,0,{nosheet:true});
const tw=queue.findIndex(x=>x.sid===S.twice.id&&!x.again); const twA=queue.findIndex(x=>x.again); const [a1]=queue.splice(twA,1); queue.splice(tw+1,0,a1);
// the retake: a different paper of the same student, later; it replaces the first
const retakePlan={set:plan[S.retake.id].set,fill:L.fillPlan(R,N,C,i=>KEYS[plan[S.retake.id].set][i]==='*'?'A':KEYS[plan[S.retake.id].set][i])};
let reviews=0, asks={}, silentFaint=0, unread=[], twiceBuf=null;
const teacher=async(ctx)=>{ // answer the open review like a careful teacher; returns what was decided
  const rv=await pg.evaluate(()=>window.__T.y75.rev()); if(!rv)return null; reviews++;
  const sidById=all.find(s=>s.sch.replace(/\D/g,'')===rv.idd);
  // which paper is this?  by ID, or by what the teacher sees on the name line
  let who=rv.sid||(sidById&&sidById.id)||null, p=null, note='';
  if(rv.idd==='26999999'){who=S.unknown.id; note='unknown';}
  if(rv.idd.indexOf('?')>=0){who=S.faintId.id; note='faintid';}
  const cur=ctx.cur; // the queue entry whose photo this is
  if(cur&&cur.midterm){asks.wrongExam=(asks.wrongExam||0)+1; await pg.click('#omrev [data-omrev="no"]'); await pg.waitForTimeout(80); return {cancel:true};}
  if(cur&&cur.sit){asks.sit=rv.why; const bt=await pg.$('#omrev [data-omsit="oy"]'); if(!bt){await pg.click('#omrev [data-omrev="no"]'); return {cancel:true,why:'no sit button'};} await bt.click(); await pg.waitForTimeout(80); p=sitPlan;}
  else p=cur&&cur.retake?retakePlan:plan[who];
  if(!p){await pg.click('#omrev [data-omrev="no"]'); return {cancel:true,why:'unknown paper '+rv.idd};}
  if(note==='unknown'||note==='faintid'){asks[note]=rv.why; const st=all.find(s=>s.id===who); await pg.fill('#omrev #omwho',st.name.split(',')[0]); await pg.dispatchEvent('#omrev #omwho','input'); await pg.waitForTimeout(80);
    const bt=await pg.$(`#omrev [data-omwho="${who}"]`); if(!bt){await pg.click('#omrev [data-omrev="no"]'); return {cancel:true,why:'name not offered'};} await bt.click(); await pg.waitForTimeout(80);}
  const want=p.set; const rv2=await pg.evaluate(()=>window.__T.y75.rev());
  if(rv2.set!==want){if(who===S.wrongSet.id)asks.wrongSet=1; if(who===S.noSet.id)asks.noSet=1; await pg.click(`#omrev [data-omset="${want}"]`); await pg.waitForTimeout(80);}
  const rv3=await pg.evaluate(()=>window.__T.y75.rev());
  const final=p.fill.map(t=>t.kind==='double'||t.kind==='blank'?'-':t.a);
  for(const i of new Set(rv3.fl.concat(rv3.bl))){if(rv3.ans[i]!==final[i]){await pg.click(`#omrev [data-omans="${i}|${final[i]}"]`); await pg.waitForTimeout(30);}}
  const rv4=await pg.evaluate(()=>window.__T.y75.rev());
  if(rv.prev||rv.dupe)asks[cur&&cur.retake?'retake':'again']=(rv.dupe?'dupe':'prev');
  await pg.click('#omrev [data-omrev="ok"]'); await pg.waitForTimeout(60);
  return {who,ans:rv4.ans,set:want};
};
const saved={}; // sid -> answers saved, as the app had them after the teacher's review
for(let bi=0;bi<queue.length;bi+=20){
  const batch=queue.slice(bi,bi+20), files=[];
  for(const e of batch){
    if(e.nosheet){await P.cam.setContent('<html><body style="margin:0;width:1280px;height:720px;background:linear-gradient(90deg,#6b5a45,#2e241a)"><div style="margin:200px;width:300px;height:200px;background:#ddd;transform:rotate(12deg)"></div></body></html>'); files.push({name:'desk.jpg',mimeType:'image/jpeg',buffer:await P.cam.screenshot({type:'jpeg'})}); continue;}
    let buf;
    if(e.again){buf=twiceBuf;}
    else if(e.midterm){const p={set:'A',fill:ZKEYS.A.split('').map(a=>({a,kind:'ok'}))}; buf=await shoot(e.sid,p,{item:'oz'});}
    else if(e.sit)buf=await shoot(e.sid,sitPlan);
    else if(e.retake)buf=await shoot(e.sid,retakePlan);
    else buf=await shoot(e.sid,plan[e.sid]);
    if(e.sid===S.twice.id&&!e.again)twiceBuf=buf;
    files.push({name:'IMG_'+(1000+bi+files.length)+'.jpg',mimeType:'image/jpeg',buffer:buf});}
  const okBefore=await pg.evaluate(()=>window.__T.y75.omsLog());
  await pg.setInputFiles('#omf',files);
  // the app reads all photos, then saves the clear ones and stops at each one it needs to ask about, in order
  const readable=batch.filter(e=>!e.nosheet); let idx=0, guard=0;
  while(guard++<200){await pg.waitForTimeout(120);
    const st=await pg.evaluate(()=>{const m=document.getElementById('ommsg'); const rv=window.__T.y75.rev(); return {msg:m&&m.style.display!=='none'?m.textContent:'',rev:!!rv,idd:rv&&rv.idd};});
    if(st.rev){ // find which photo: match by ID digits, else the specials by elimination
      const cur=readable.find(e=>!e.done&&(e.sid&&all.find(s=>s.id===e.sid).sch.replace(/\D/g,'')===st.idd))||readable.find(e=>!e.done&&e.sid===S.unknown.id&&st.idd==='26999999')||readable.find(e=>!e.done&&e.sid===S.faintId.id&&st.idd.indexOf('?')>=0);
      const res=await teacher({cur}); if(cur)cur.done=true; if(res&&!res.cancel)saved[res.who]={ans:res.ans,set:res.set,sit:!!(cur&&cur.sit)}; if(res&&res.cancel&&res.why)console.log('   cancelled: '+res.why);
      continue;}
    if(/^Done:/.test(st.msg)){ if(/Could not find a sheet in/.test(st.msg))unread.push(st.msg.match(/Could not find a sheet in: ([^.]*)/)[1]); break;}
  }
  await pg.evaluate(()=>{const m=document.getElementById('ommsg'); if(m){m.textContent=''; m.style.display='none';}});
}
const secs=(Date.now()-t0)/1000;
console.log(`   ${made} photos made and checked in ${Math.round(secs)} s; the app asked about ${reviews}`);
// ---- read back what was stored
const DATA=await pg.evaluate(()=>({r:(window.__DATA.gbr.ox||{}).r||{},s:(window.__DATA.gbs.ox||{}).s||{},oy:(window.__DATA.gbs.oy||{}).s||{},zr:(window.__DATA.gbr.oz||{}).r||{},zs:(window.__DATA.gbs.oz||{}).s||{}}));
// the answers each student meant (what the teacher confirms): double and blank count as no answer
const meant=p=>p.fill.map(t=>t.kind==='double'||t.kind==='blank'?'-':t.a).join('');
// independent scoring
const scoreA=(set,a)=>{const k=KEYS[set]; let s=0; for(let i=0;i<N;i++)if(k[i]==='*'||k[i]===a[i])s++; return s;};
const scoreB=(set,a)=>{let s=0; map[set].split(',').forEach((seg,pos)=>{const [x,pl]=seg.split(':'); const want=ok0[Number(x)]; if(want==='*'){s++;return;} const j=LET.indexOf(a[pos]); if(j>=0&&pl[j]===want)s++;}); return s;};
const score=PART==='A'?scoreA:scoreB;
let wrongAns=[], wrongScore=[], missing=[];
for(const s of mem){const p=s.id===S.retake.id?retakePlan:plan[s.id]; if(!p)continue; const r=DATA.r[s.id];
  if(!r){missing.push(s.name); continue;}
  const want=meant(p); let bad=[];
  for(let i=0;i<N;i++){if(r.a[i]===want[i])continue; if(p.fill[i].kind==='faint'&&r.a[i]==='-'){silentFaint++; continue;} bad.push((i+1)+':'+p.fill[i].kind+' '+want[i]+'\u2192'+r.a[i]);}
  if(bad.length)wrongAns.push(s.name+' ['+bad.slice(0,4).join(', ')+']');
  if(r.s!==p.set)wrongAns.push(s.name+' set '+r.s+' not '+p.set);
  if(DATA.s[s.id]!==score(r.s,r.a))wrongScore.push(s.name+' '+DATA.s[s.id]+' vs '+score(r.s,r.a));}
const sat=mem.length-absent.length;
ok(!missing.length,`every student who handed in a sheet is saved (${sat-missing.length} of ${sat})`+(missing.length?': missing '+missing.slice(0,5).join('; '):''));
ok(!wrongAns.length,'no saved answer differs from what the student shaded'+(wrongAns.length?': '+wrongAns.slice(0,4).join(' | '):'')+` (${silentFaint} very light marks of ${Object.values(plan).reduce((n,p)=>n+p.fill.filter(t=>t.kind==='faint').length,0)} were read as blank without asking)`);
ok(!wrongScore.length,'every score equals an independent count against '+(PART==='A'?'the set\u2019s key (item 41 counts for everyone)':'the original questions, mapped back through each set\u2019s shuffle')+(wrongScore.length?': '+wrongScore.slice(0,4).join(' | '):''));
ok(absent.every(id=>!(id in DATA.r)&&!(id in DATA.s)),'the 3 absent students have no score');
ok(Object.keys(DATA.s).every(id=>mem.some(s=>s.id===id)),'nobody outside the exam\u2019s blocks got a score in it');
ok(unread.length===1&&/desk/.test(unread[0]),'a photo with no answer sheet is named as not found: '+unread.join(' / '));
ok(!!asks.wrongExam&&!(S.wrongExam.id in DATA.zr)&&DATA.r[S.wrongExam.id]&&DATA.r[S.wrongExam.id].a===meant(plan[S.wrongExam.id]),'a Midterm sheet checked by mistake is caught (fits another exam\u2019s key), cancelled, and the student\u2019s real Prelim sheet is saved');
ok(asks.wrongSet===1&&DATA.r[S.wrongSet.id].s==='B'&&DATA.s[S.wrongSet.id]===100,'a sheet with the wrong set shaded is caught (answers fit Set B far better); after choosing B it scores 100/100');
ok(asks.noSet===1&&DATA.r[S.noSet.id]&&DATA.r[S.noSet.id].s===plan[S.noSet.id].set,'a sheet with no set shaded asks for the set');
ok(asks.unknown==='none'&&DATA.r[S.unknown.id],'an ID nobody has asks whose sheet it is; found by typing the name');
ok(asks.faintid==='unclear'&&DATA.r[S.faintId.id],'an ID with a digit left blank asks whose sheet it is; found by typing the name');
ok(asks.again==='prev'||asks.again==='dupe','the same photo twice in one batch is stopped ('+asks.again+')');
ok(asks.retake==='dupe'&&DATA.r[S.retake.id].a===meant(retakePlan),'a second paper of the same student later in the session is stopped, and saving replaces the first');
{const sc=score('A',DATA.r[S.sit.id]?DATA.r[S.sit.id].a:''); const want=Math.round(sc/100*50*100)/100;
 ok(asks.sit==='other'&&DATA.r[S.sit.id]&&DATA.r[S.sit.id].x==='oy'&&DATA.oy[S.sit.id]===want&&!(S.sit.id in DATA.s),`a student from ${S.sit.blk} who sat in: counted for their own exam out of 50 (${DATA.oy[S.sit.id]} = ${sc}/100 scaled), not in this exam`);}
// ---- item analysis, independently
for(const blk of ['',mine[1]]){const set='A';
  const ia=await pg.evaluate(([b,s])=>window.__T.y75.iaData('ox',b,s),[blk,set]);
  const rows=[]; const keyO=PART==='A'?KEYS.A:ok0;
  Object.keys(DATA.r).forEach(sid=>{const r=DATA.r[sid]; if(!r.a)return; const st=all.find(s=>s.id===sid); if(blk&&st.blk!==blk)return; // a student who sat in answered these same questions, so their sheet counts here too
    let resp; if(PART==='A'){if(r.s!==set)return; resp=r.a.split('').map(c=>LET.includes(c)?c:'');}
    else{resp=new Array(N).fill(''); map[r.s].split(',').forEach((seg,pos)=>{const [x,pl]=seg.split(':'); const j=LET.indexOf(r.a[pos]); resp[Number(x)]=j>=0?pl[j]:'';});}
    rows.push({sid,resp});});
  // the app's row order is the stored order; ties keep it
  const order=Object.keys(DATA.r); rows.sort((a,b)=>order.indexOf(a.sid)-order.indexOf(b.sid));
  const its=[...Array(N).keys()].filter(i=>keyO[i]!=='*'); rows.forEach(r=>{r.tot=its.filter(i=>r.resp[i]===keyO[i]).length;});
  const n=rows.length, g=Math.max(1,Math.round(n*.27)), so=rows.slice().sort((a,b)=>b.tot-a.tot), up=so.slice(0,g), lo=so.slice(n-g);
  const mean=rows.reduce((a,r)=>a+r.tot,0)/n, vr=rows.reduce((a,r)=>a+(r.tot-mean)**2,0)/n; let spq=0, bad=[];
  its.forEach((i,j)=>{const p=rows.filter(r=>r.resp[i]===keyO[i]).length/n; spq+=p*(1-p); const Dd=(up.filter(r=>r.resp[i]===keyO[i]).length-lo.filter(r=>r.resp[i]===keyO[i]).length)/g;
    const x=ia.items[j]; if(!x||x.i!==i||Math.abs(x.p-p)>1e-9||Math.abs(x.D-Dd)>1e-9)bad.push(i+1);
    const cnt={}; rows.forEach(r=>{const v=r.resp[i]||'-'; cnt[v]=(cnt[v]||0)+1;}); if(x&&JSON.stringify(Object.keys(cnt).sort().map(k=>[k,cnt[k]]))!==JSON.stringify(Object.keys(x.cnt).sort().map(k=>[k,x.cnt[k]])))bad.push((i+1)+'c');});
  const kr=(its.length/(its.length-1))*(1-spq/vr);
  if(bad.length)console.log('   app N '+ia.N+' mean '+ia.mean+' kr '+ia.kr+' | mine '+n+' '+mean+' '+kr+' | item1 app '+JSON.stringify(ia.items[0])+' mine p '+(rows.filter(r=>r.resp[0]===keyO[0]).length/n));
  ok(ia.N===n&&Math.abs(ia.mean-mean)<1e-9&&Math.abs(ia.kr-kr)<1e-9&&!bad.length,`item analysis (${blk||'all blocks'}${PART==='A'?', set A':', original question numbers'}): ${n} sheets, average ${mean.toFixed(2)}, KR-20 ${kr.toFixed(3)}, each item's difficulty, discrimination and choice counts match an independent calculation`+(bad.length?': differ at '+bad.slice(0,6).join(','):''));}
// ---- the key is corrected after checking: every score follows
{let changed=0; if(PART==='A'){const i=12, nk=KEYS.A.slice(0,i)+LET[(LET.indexOf(KEYS.A[i])+1)%C]+KEYS.A.slice(i+1); KEYS.A=nk;
   await pg.fill('#omk_A',nk); await pg.dispatchEvent('#omk_A','input');}
 else{const i=7, nk=ok0.slice(0,i)+LET[(LET.indexOf(ok0[i])+2)%C]+ok0.slice(i+1); ok0=nk; await pg.fill('#qzok',nk); await pg.dispatchEvent('#qzok','input');}
 await pg.click('#omkeys'); await pg.waitForTimeout(800);
 const D2=await pg.evaluate(()=>({r:window.__DATA.gbr.ox.r,s:window.__DATA.gbs.ox.s}));
 const bad=[]; Object.keys(D2.r).forEach(sid=>{if(D2.r[sid].x)return; const w=score(D2.r[sid].s,D2.r[sid].a); if(D2.s[sid]!==w)bad.push(sid); if(DATA.s[sid]!==w)changed++;});
 ok(!bad.length&&changed>5,`after correcting one answer in the key, all ${Object.keys(D2.s).length} scores are re-counted (${changed} changed) and each equals an independent count`+(bad.length?': '+bad.length+' differ':''));}
// ---- camera mode: 8 more sheets one by one, then "Undo this session" puts everything back exactly
{const before=await pg.evaluate(()=>JSON.stringify({r:window.__DATA.gbr.ox.r,s:window.__DATA.gbs.ox.s}));
 await pg.click('#omcheck'); await pg.waitForTimeout(500); await pg.click('#omphoto').catch(()=>{}); await pg.waitForTimeout(200);
 const pick=mem.filter(s=>plan[s.id]&&!Object.values(S).includes(s)).slice(20,28); let auto=0, asked=0;
 for(const s of pick){const p={set:plan[s.id].set,fill:plan[s.id].fill.map(t=>({a:t.a==='-'?'A':t.a,kind:'ok'}))}; // a retake with every item answered: the app must stop (already checked)
   const buf=await L.photo(P,pg,'ox',{plan:p.fill,set:p.set,sch:s.sch,C,name:s.name,shot:L.randShot(q),r:R});
   await pg.setInputFiles('#omcap',{name:'c.jpg',mimeType:'image/jpeg',buffer:buf}); await pg.waitForTimeout(900);
   const rv=await pg.evaluate(()=>window.__T.y75.rev()); if(rv){asked++; for(const i of new Set(rv.fl.concat(rv.bl))){if(rv.ans[i]!==p.fill[i].a)await pg.click(`#scomr [data-omans="${i}|${p.fill[i].a}"]`);} await pg.click('#scomr [data-omrev="ok"]'); await pg.waitForTimeout(150);} else auto++;}
 const mid=await pg.evaluate(()=>JSON.stringify({r:window.__DATA.gbr.ox.r,s:window.__DATA.gbs.ox.s}));
 ok(asked===8,`8 re-checked papers through the camera each stop as "already checked" before replacing (${asked} stopped)`);
 await pg.click('#omundo'); await pg.waitForTimeout(100); await pg.click('#omundo'); await pg.waitForTimeout(600);
 const after=await pg.evaluate(()=>JSON.stringify({r:window.__DATA.gbr.ox.r,s:window.__DATA.gbs.ox.s}));
 const strip=j=>{const o=JSON.parse(j); Object.values(o.r).forEach(x=>{delete x.at;}); return JSON.stringify(o);};
 ok(mid!==before&&strip(after)===strip(before),'"Undo this session" puts all 8 back exactly as before (answers, sets and scores)');
 await pg.click('#scx').catch(()=>{});}
ok(!errs.length,'no script errors '+errs.slice(0,3).join(' | '));
console.log(`   speed: ${(made/secs*60).toFixed(0)} sheets a minute including making the photos`);
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
