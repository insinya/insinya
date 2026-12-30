// Two students in the wrong blocks trade places with "Wrong block from the start" (like Kevin in block 6 and Nash in block 10).
// Afterwards each is a plain member of the right block everywhere, their marks and scores went where they should, nothing of
// anyone else changed, their card scans (including a sit-in) still count, and the class list shows each inside the right block.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&noatt&fresh'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a); const DATA=()=>T(()=>JSON.parse(JSON.stringify(window.__DATA)));
const ids=await T(()=>{const T=window.__T, F=window.__FDB, R=T.roster(), st=T.students();
  const A=st.filter(s=>s.blk==='BSIT 1A'&&!s.dr), B=st.filter(s=>s.blk==='BSIT 1B'&&!s.dr);
  st.forEach((s,i)=>T.setRoster(s.id,{sex:i%2?'F':'M'}));
  const mk=(list,pat)=>{const o={}; list.forEach((s,i)=>o[s.id]=pat[i%pat.length]); return o;};
  // 11 Dec both blocks met; 12 Dec only 1A; 13 Dec only 1B
  F.raw.merge('att2','bsit-1a',{d:{'20261211':mk(A,['p','l']),'20261212':mk(A,['p','a'])}});
  F.raw.merge('att2','bsit-1b',{d:{'20261211':mk(B,['p','x']),'20261213':mk(B,['l','p'])}});
  const sc=(list,mx)=>{const o={}; list.forEach((s,i)=>o[s.id]=Math.round(mx*(0.4+(i%6)/10))); return o;};
  F.raw.set('gbi','qa',{t:'p',c:'q',n:'Quiz 1',mx:10,day:20261211,b:['BSIT 1A'],ts:1}); F.raw.set('gbs','qa',{s:sc(A,10)});
  F.raw.set('gbi','qb',{t:'p',c:'q',n:'Quiz 1',mx:20,day:20261211,b:['BSIT 1B'],ts:2}); F.raw.set('gbs','qb',{s:sc(B,20)});
  F.raw.set('gbi','qall',{t:'p',c:'a',n:'Activity 1',mx:10,day:20261211,b:[],ts:3}); F.raw.set('gbs','qall',{s:sc(st,10)});
  const kev=A[2], nash=B[3];
  // card scans: everyone on their own class day; Kevin also sat in with 1B on 13 Dec (saved as a sit-in, negative time)
  const now=Date.now(), recs=[]; A.forEach(s=>recs.push({day:20261212,sid:s.id,ts:now})); B.forEach(s=>recs.push({day:20261213,sid:s.id,ts:now}));
  recs.push({day:20261213,sid:kev.id,ts:-now});
  F.dayScans.markMany(recs);
  return {kev:kev.id,nash:nash.id,kn:kev.name,nn:nash.name};});
await pg.waitForTimeout(800);
const snap=()=>T(ids=>{const T=window.__T, o={}; T.students().forEach(s=>{o[s.id]={blk:s.blk,part:T.partOf(s).slice().sort(),qall:T.gbScore('qall',s.id),qa:T.gbScore('qa',s.id),qb:T.gbScore('qb',s.id),
  g:['p','m','s','f'].map(t=>{const g=T.gradeOf(s,t); return [g.r,g.full,g.pct];})};}); return o;},ids);
const before=await snap(), d0=await DATA();
const k0=Object.keys(d0.att2['bsit-1a'].d).filter(x=>d0.att2['bsit-1a'].d[x][ids.kev]), n0=Object.keys(d0.att2['bsit-1b'].d).filter(x=>d0.att2['bsit-1b'].d[x][ids.nash]);
console.log('   Kevin', ids.kn,'marks',k0,'part',before[ids.kev].part,'| Nash',ids.nn,'marks',n0,'part',before[ids.nash].part);
ok(before[ids.kev].part.includes(20261213),'before: Kevin\'s sit-in on 13 Dec counts as taking part');
// the swap, through the class list
const logs=[]; const fix=async(id,nb)=>{await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]'); await pg.waitForTimeout(150);
  await pg.click(`[data-rman="${id}"]`); await pg.selectOption('#ra','fix'); await pg.fill('#rbk',nb); await pg.click('#rapply'); await pg.waitForTimeout(1500); logs.push(await T(()=>{const L=Object.values((window.__DATA.log)||{}); return L.map(x=>x.t).join(' || ');}));};
await fix(ids.kev,'BSIT 1B'); await fix(ids.nash,'BSIT 1A');
const d=await DATA(), after=await snap();
ok(d.roster[ids.kev].blk==='BSIT 1B'&&d.roster[ids.nash].blk==='BSIT 1A','blocks swapped');
ok(d.enrol.all.s[ids.kev].fx&&!d.enrol.all.s[ids.kev]['0']&&d.enrol.all.s[ids.nash].fx&&!d.enrol.all.s[ids.nash]['0'],'both are plain members of their right block (no dated move)');
const A1=d.att2['bsit-1a'].d, B1=d.att2['bsit-1b'].d;
ok(Object.keys(A1).every(x=>!A1[x][ids.kev])&&Object.keys(B1).every(x=>!B1[x][ids.nash]),'no marks left in their old blocks');
ok(B1['20261211'][ids.kev]===d0.att2['bsit-1a'].d['20261211'][ids.kev],'Kevin\'s 11 Dec mark (both blocks met) is now in 1B');
ok(A1['20261211'][ids.nash]===d0.att2['bsit-1b'].d['20261211'][ids.nash],'Nash\'s 11 Dec mark is now in 1A');
ok(!B1['20261212']&&Object.keys(d.att2['bsit-1a'].mv[ids.kev]).length===k0.length,'Kevin\'s 12 Dec mark (only 1A met) is kept aside, not counted');
const mK=await T(id=>window.__T.cuMissing(window.__T.students().find(s=>s.id===id)).map(p=>p[0]),ids.kev), mN=await T(id=>window.__T.cuMissing(window.__T.students().find(s=>s.id===id)).map(p=>p[0]),ids.nash);
ok(mK.join()==='20261213','Kevin: the 1B roll call he is not on (13 Dec) is offered to mark ('+mK+')');
ok(mN.join()==='20261212','Nash: the 1A roll call he is not on (12 Dec) is offered to mark ('+mN+')');
// scores
ok(after[ids.kev].qb===before[ids.kev].qa*2,'Kevin\'s 1A quiz '+before[ids.kev].qa+'/10 carried to the 1B quiz as '+after[ids.kev].qb+'/20');
ok(after[ids.nash].qa===before[ids.nash].qb/2,'Nash\'s 1B quiz '+before[ids.nash].qb+'/20 carried to the 1A quiz as '+after[ids.nash].qa+'/10');
ok(after[ids.kev].qall===before[ids.kev].qall&&after[ids.nash].qall===before[ids.nash].qall,'the activity for every block keeps their scores');
// card scans: count on the new block's class days (Kevin's sit-in with 1B on 13 Dec now counts as a normal day);
// a scan on a day only the old block met no longer counts, the scan stays saved, and the message says so
ok(JSON.stringify(after[ids.kev].part)==='[20261213]','Kevin: his 1B sit-in day counts, his 1A-only day does not ('+after[ids.kev].part+')');
ok(JSON.stringify(after[ids.nash].part)==='[]','Nash: his 1B-only day no longer counts ('+after[ids.nash].part+')');
const sd=await T(()=>JSON.parse(JSON.stringify(window.__SD)));
ok(sd['20261212'][ids.kev]>0&&sd['20261213'][ids.kev]<0&&sd['20261213'][ids.nash]>0,'the scans themselves are kept');
ok(/Santos[^]*1 class participation day was on days BSIT 1B did not meet/.test(logs.join('|'))&&/Alcoran[^]*1 class participation day was on days BSIT 1A did not meet/.test(logs.join('|')),'the message says which scan days no longer count');
// nobody else changed
const others=Object.keys(before).filter(id=>id!==ids.kev&&id!==ids.nash), diff=others.filter(id=>JSON.stringify(before[id])!==JSON.stringify(after[id]));
ok(!diff.length,'nobody else\'s block, scans, scores or grades changed ('+others.length+' students) '+diff.join(','));
ok(['p','m','s','f'].every((t,i)=>[ids.kev,ids.nash].every(id=>after[id].g[i][0]===null||isFinite(after[id].g[i][0]))),'their grades work out (no errors, no NaN)');
// everywhere they appear
await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(150);
for(const [bb,inn,out] of [['BSIT 1B',ids.kev,ids.nash],['BSIT 1A',ids.nash,ids.kev]]){
  await pg.selectOption('#rcb',bb); await pg.waitForTimeout(120); await pg.click('#rcallgo'); await pg.waitForTimeout(200);
  const got=await pg.$$eval('[data-rcs$="|p"]',e=>e.map(x=>x.getAttribute('data-rcs').split('|')[0]));
  ok(got.includes(inn)&&!got.includes(out),'roll call '+bb+' lists the right one of them');
  await T(()=>{window.__T.rcClear(); window.__T.render();}); await pg.waitForTimeout(120);}
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(150); await pg.click('[data-gbt="p"]'); await pg.waitForTimeout(150);
await pg.selectOption('#gbb','BSIT 1B').catch(()=>{}); await pg.waitForTimeout(150); await pg.click('[data-gbo="qb"]'); await pg.waitForTimeout(200);
let gs=await pg.$$eval('[data-gs]',e=>e.map(x=>x.getAttribute('data-gs')));
ok(gs.includes(ids.kev)&&!gs.includes(ids.nash),'1B quiz sheet lists Kevin, not Nash');
const kv=await pg.$eval(`[data-gs="${ids.kev}"]`,e=>e.value); ok(Number(kv)===after[ids.kev].qb,'and shows his carried score '+kv);
// class list: each sits inside his new block, in order
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]'); await pg.waitForTimeout(200);
const rows=await pg.$$eval('[data-rman]',e=>e.map(x=>x.getAttribute('data-rman')));
const blkOf=await T(()=>{const o={}; window.__T.students().forEach(s=>o[s.id]=s.blk); return o;});
const firstB=rows.findIndex(id=>blkOf[id]==='BSIT 1B');
ok(rows.indexOf(ids.nash)<firstB&&rows.indexOf(ids.kev)>=firstB,'class list: Nash among 1A, Kevin among 1B');
ok(rows.every((id,i)=>i===0||blkOf[rows[i-1]].localeCompare(blkOf[id],undefined,{numeric:true})<=0),'class list grouped by block, no student out of place');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
