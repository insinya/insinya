// Step by step through the most sensitive part: used points becoming exam points. One student, one term, 2 stamp points
// per score point. After every step: the exam score the grade uses, the points used for that exam, the balance, the grade.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.clock.install({time:new Date('2026-12-17T09:00:00')});
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(1500);
const T=(f,a)=>pg.evaluate(f,a);
const S=await T(()=>{const T=window.__T, F=window.__FDB, tt=T.termOf(T.ymdToday()), s=T.students().filter(x=>!x.dr)[0], X=T.totalsX()[s.id]||{sum:0,used:0};
  const p=14-T.overall(s,X.sum||0,X.used||0); const o={day:T.ymdToday(),e:{w0:{sid:s.id,pts:p,ts:Date.now()-7200000}}}; F.raw.merge('awd','w_'+s.id,o);
  T.gbList().filter(i=>i.c==='e'&&i.t===tt).forEach(i=>F.raw.set('gbi',i.id,Object.assign({},window.__DATA.gbi[i.id],{t:'p'}))); // only our exam in this term
  F.raw.set('gbi','exW',{t:tt,c:'e',n:'Final exam',mx:50,day:T.ymdToday(),b:[],ts:Date.now()}); F.raw.merge('gbs','exW',{s:{[s.id]:30}});
  F.raw.merge('config','f',{stRate:2,stAuto:true,gpu:'d',stCapOn:false}); return {id:s.id,name:s.name,tt};});
await pg.clock.runFor(6000);
const state=()=>T(([id,t])=>{const T=window.__T, s=T.students().find(x=>x.id===id), g=T.gradeOf(s,t), x=T.totalsX()[id]; return {e:g.c.e, sb:(g.c.e||{}).sb||0, bal:T.overall(s,x.sum,x.used), r:g.r, pct:g.pct};},[S.id,S.tt]);
const use=(amt,rw)=>T(([id,amt,rw])=>{const T=window.__T; return T.suUse(id,amt,rw);},[S.id,amt,rw]);
const step=async(n,what,act,want)=>{const r=act?await act():null; await pg.clock.runFor(400); const s=await state();
  const line=`step ${n}: ${what}`.padEnd(64)+` → exam bonus +${s.sb}, balance ${s.bal}, term grade ${s.r} (${s.pct}%)`+(r&&r.msg?` [${r.msg}]`:'');
  const good=(want.sb===undefined||s.sb===want.sb)&&(want.bal===undefined||s.bal===want.bal)&&(want.ok===undefined||(r&&r.ok)===want.ok);
  ok(good,line+(good?'':' — wanted '+JSON.stringify(want))); return s;};
console.log('   '+S.name+', term '+S.tt+', Final exam 30/50, 14 points, 2 points per score point');
const s0=await step(0,'start',null,{sb:0,bal:14});
const s1=await step(1,'use 4 on the exam',()=>use(4,false),{ok:true,sb:2,bal:10});
ok(s1.r!==null&&(s1.pct>s0.pct),'   the term grade went up with the +2 ('+s0.pct+'% → '+s1.pct+'%)');
await step(2,'use 3 as a reward',()=>use(3,true),{ok:true,sb:2,bal:7});
await step(3,'use 1 on the exam (half a score point)',()=>use(1,false),{ok:false,sb:2,bal:7});
await step(4,'use 3 on the exam (7 used: 3 score points, 1 left over)',()=>use(3,false),{ok:true,sb:3,bal:4});
await step(5,'use 1 on the exam (completes the 4th point)',()=>use(1,false),{ok:true,sb:4,bal:3});
await step(6,'raise the exam score to 48/50 (room for +2 only)',()=>T(id=>window.__FDB.raw.merge('gbs','exW',{s:{[id]:48}}),S.id),{sb:2,bal:3});
const e6=await T(id=>{const T=window.__T, s=T.students().find(x=>x.id===id), it=T.gbList().find(i=>i.id==='exW'); return {raw:T.gbScoreFor?T.gbScoreFor(it,s):null, e:T.gradeOf(s,it.t).c.e};},S.id);
ok(e6.e&&Math.abs(e6.e.got-e6.e.max)<0.001&&e6.e.max===50,'   the exam is counted as 48 + 2 = 50 of 50, never more ('+JSON.stringify({got:e6.e&&e6.e.got,max:e6.e&&e6.e.max})+')');
await step(7,'try 2 more on the exam (it is full)',()=>use(2,false),{ok:false,sb:2,bal:3});
await step(8,'lower the exam back to 30/50',()=>T(id=>window.__FDB.raw.merge('gbs','exW',{s:{[id]:30}}),S.id),{sb:4,bal:3});
await step(9,'turn on the limit of 3 score points per term',()=>T(()=>window.__FDB.raw.merge('config','f',{stCapOn:true,stCap:3})),{sb:3,bal:3});
await step(10,'turn the limit off again',()=>T(()=>window.__FDB.raw.merge('config','f',{stCapOn:false})),{sb:4,bal:3});
await step(11,'undo the use of 3 from step 4',()=>T(id=>{const A=window.__DATA.awd, F=window.__FDB; for(const k of Object.keys(A)){const e=A[k].e||{}; for(const x of Object.keys(e)){if(e[x].sid===id&&e[x].adj&&e[x].pts===-3&&!e[x].rw){const n=Object.assign({},A[k]); n.e=Object.assign({},e); delete n.e[x]; F.raw.set('awd',k,n); return {ok:true};}}}},S.id),{sb:2,bal:6});
await step(12,'undo the reward from step 2 (no change on the exam)',()=>T(id=>{const A=window.__DATA.awd, F=window.__FDB; for(const k of Object.keys(A)){const e=A[k].e||{}; for(const x of Object.keys(e)){if(e[x].sid===id&&e[x].rw){const n=Object.assign({},A[k]); n.e=Object.assign({},e); delete n.e[x]; F.raw.set('awd',k,n); return {ok:true};}}}},S.id),{sb:2,bal:9});
await step(13,'a second exam in the term, 50/50 already: the bonus stays on the first',()=>T(id=>{const T=window.__T, F=window.__FDB; F.raw.set('gbi','exW2',{t:T.termOf(T.ymdToday()),c:'e',n:'Final exam B',mx:50,day:T.ymdToday(),b:[],ts:Date.now()+1}); F.raw.merge('gbs','exW2',{s:{[id]:50}});},S.id),{sb:2,bal:9});
// the record and the lookup page agree with the numbers
const hist=await T(id=>JSON.stringify(window.__T.lkHist(id,window.__T.totalsX()[id])),S.id);
ok(/,-4\]/.test(hist)&&/,-1\]/.test(hist)&&!/,1\]$/.test(hist.replace(/\]\]$/,']')),'lookup history lists the uses that remain: '+hist);
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
