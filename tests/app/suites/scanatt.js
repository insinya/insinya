// Card scans that record attendance ("Attendance" and "Both"), for 321 students over a school week, with the real clock
// moved through each class: early, on time, late, re-scans, students of a block that has no class now, sit-ins, dropped
// students, then "Mark the rest absent" for every block. Every stored mark is checked against an independent expectation.
const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
const rng=s=>()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;}; const R=rng(Number(process.env.SEED||9));
const hm=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
(async()=>{const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:430,height:950},timezoneId:'Asia/Manila'}); const pg=await ctx.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,200))); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
const at=async(day,min)=>{const s=String(day); await pg.clock.setFixedTime(new Date(`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6)}T${hm(min)}:00+08:00`));};
await at(20261214,7*60);
await pg.goto('file://'+D+'preview.html?terms&gb&big',{timeout:180000}); await pg.waitForTimeout(1500);
const all=await pg.evaluate(()=>window.__T.students().map(s=>({id:s.id,name:s.name,blk:s.blk,dr:!!s.dr})));
const blocks=[...new Set(all.map(s=>s.blk))].sort(); const sj=await pg.evaluate(()=>window.__T.y76.sj());
// the schedule: 8 blocks on Mon/Wed/Fri, 8 on Tue/Thu, 1.5 hours each from 7:30
const SL=[450,540,630,780,870,960,1050,1140], sched={};
blocks.forEach((bk,i)=>{sched[bk]={dw:i<8?'135':'24',a:SL[i%8],z:SL[i%8]+90};});
const ci={}; blocks.forEach(bk=>{ci[sj+'|'+bk]={dw:sched[bk].dw,t1:hm(sched[bk].a),t2:hm(sched[bk].z)};});
// two students dropped before the week
const drop=[all[5],all[200]]; await pg.evaluate(([ci,d])=>{const F=window.__FDB.raw; F.merge('config','f',{ci,scUse:'b',scLate:15,cpSrc:'s',scOff:false}); const s={}; d.forEach(x=>{s[x.id]={'0':x.blk,'20261201':''};}); F.merge('enrol','all',{s});},[ci,drop.map(x=>({id:x.id,blk:x.blk}))]);
await pg.waitForTimeout(500);
const dropped=new Set(drop.map(x=>x.id));
await pg.click('.tabs [data-tab="scan"]'); await pg.waitForTimeout(300); await pg.click('#scopen'); await pg.waitForTimeout(800);
const isDr=await pg.evaluate(ids=>ids.map(id=>window.__T.y76.blkOn(id,20261214)),[...dropped]); ok(isDr.every(x=>x===null),'two students set as dropped from Dec 1 ('+JSON.stringify(isDr)+')');
const scan=async(s,tag)=>{await pg.evaluate(t=>window.__T.scHandle(t),'TMC card #'+s.id+(tag||'')); await pg.waitForTimeout(8); return await pg.evaluate(()=>window.__T.y76.res());};
const want={}, wantScan={}, wantSit={}; let msgs={}, n=0;
const note=(k)=>{msgs[k]=(msgs[k]||0)+1;};
// ---- the week: Mon 14 to Fri 18, scans record BOTH; Thursday the switch is set to ATTENDANCE only
const sc0=await pg.evaluate(()=>window.__T.y76.scans());
for(const day of [20261214,20261215,20261217]){
  const dow=new Date(`${String(day).slice(0,4)}-${String(day).slice(4,6)}-${String(day).slice(6)}T12:00:00+08:00`).getDay();
  const use=day===20261217?'a':'b'; await pg.evaluate(u=>window.__FDB.raw.merge('config','f',{scUse:u}),use); await pg.waitForTimeout(200);
  const today=blocks.filter(bk=>sched[bk].dw.includes(String(dow))).sort((x,y)=>sched[x].a-sched[y].a);
  for(const bk of today){const S=sched[bk]; const mem=all.filter(s=>s.blk===bk);
    // who comes, and when (minutes from the start): early, on time, late; 10% absent
    const ev=[]; mem.forEach(s=>{if(R()<.1)return; ev.push({s,t:S.a+Math.floor(R()*56)-15});});
    // a sit-in from a block that is not in class now; a re-scan of someone already in
    const out=all.filter(s=>!today.includes(s.blk)||sched[s.blk].a!==S.a); if(R()<.5)ev.push({s:out[Math.floor(R()*out.length)],t:S.a+5,sit:true});
    if(ev.length)ev.push({s:ev[0].s,t:S.a+30,again:true});
    ev.sort((x,y)=>x.t-y.t);
    if(bk===today[3]){const none=all.filter(x=>!today.includes(x.blk)&&!dropped.has(x.id)), later=all.filter(x=>today.slice(4).includes(x.blk)&&!dropped.has(x.id)); for(let i=0;i<4;i++)ev.unshift({s:none[Math.floor(R()*none.length)],t:730,off:true}); for(let i=0;i<2;i++)ev.unshift({s:later[Math.floor(R()*later.length)],t:730,early:true});}
    for(const e of ev){await at(day,e.t); const s=e.s; n++;
      const r=await scan(s,e.again?' ':'');
      const k=day+'_'+s.id, slug=s.blk;
      if(dropped.has(s.id)){note('dropped refused'); if(!/not enrolled/.test(r))note('dropped NOT refused: '+r.slice(0,60)); continue;}
      if(e.off){ if(use==='a'){note('no class today, attendance only: refused'); if(!/no class today/.test(r))note('NOT refused: '+r.slice(0,60));} else {if(!wantScan[k])wantScan[k]=1; note('no class today: participation only'); if(!/attendance not recorded/.test(r))note('no reason shown: '+r.slice(0,60));} continue;}
      const myS=sched[s.blk], onNow=today.filter(x=>e.t>=sched[x].a-15&&e.t<=sched[x].z), other=onNow.length>0&&!onNow.includes(s.blk);
      if(other){ if(use==='a'){note('sit-in, attendance only: refused');} else {if(!wantScan[k]){wantScan[k]=1; wantSit[k]=1;} note('sit-in counted');} continue;}
      // attendance for their own block today (only if not already marked)
      const mark=e.t>myS.a+15?'l':'p';
      const key=s.blk+'|'+day; want[key]=want[key]||{}; if(!want[key][s.id])want[key][s.id]=mark;
      if(use==='b'&&!wantScan[k])wantScan[k]=1;
    }
  }
  // after the day's classes: Mark the rest absent, for every block that met
  await at(day,21*60); await pg.click('#scx').catch(()=>{}); await pg.waitForTimeout(200); {const cl=await pg.$('#scmiss .pri'); if(cl)await cl.click(); await pg.waitForTimeout(200);} await pg.click('.tabs [data-tab="home"]').catch(()=>{}); await pg.click('.tabs [data-tab="scan"]').catch(()=>{}); await pg.waitForTimeout(300);
  for(let g=0;g<20;g++){const bk=await pg.evaluate(()=>{const e=document.querySelector('[data-scab]'); return e?e.getAttribute('data-scab'):null;}); if(!bk)break;
    await pg.evaluate(b=>document.querySelector(`[data-scab="${b}"]`).click(),bk); await pg.waitForTimeout(80); await pg.evaluate(b=>document.querySelector(`[data-scab="${b}"]`).click(),bk); await pg.waitForTimeout(250);
    const key=bk+'|'+day; want[key]=want[key]||{}; all.filter(s=>s.blk===bk&&!dropped.has(s.id)).forEach(s=>{if(!want[key][s.id])want[key][s.id]='a';});}
  await pg.click('#scopen').catch(()=>{}); await pg.waitForTimeout(500);
}
await pg.waitForTimeout(800);
// ---- compare
let badA=[], extraDays=[];
for(const bk of blocks){const days=await pg.evaluate(b=>window.__T.y76.attDays(b),bk);
  for(const d of days){if(d<'20261214')continue; const key=bk+'|'+d; if(!want[key]){extraDays.push(key); continue;}}
  for(const key of Object.keys(want).filter(k=>k.startsWith(bk+'|'))){const d=key.split('|')[1]; const got=await pg.evaluate(([b,d])=>window.__T.y76.attDay(b,d),[bk,d]);
    const w=want[key]; const ks=new Set(Object.keys(w).concat(Object.keys(got))); ks.forEach(id=>{if(w[id]!==got[id])badA.push(key+' '+(all.find(s=>s.id===id)||{}).name+': '+got[id]+' (expected '+w[id]+')');});}}
const sc=await pg.evaluate(()=>window.__T.y76.scans());
const badS=Object.keys(wantScan).filter(k=>!sc[k]||(!!sc[k].x)!==!!wantSit[k]).concat(Object.keys(sc).filter(k=>/^2026121[4-8]_/.test(k)&&!wantScan[k]&&!sc0[k]).map(k=>'extra '+k));
const totalMarks=Object.values(want).reduce((a,w)=>a+Object.keys(w).length,0), late=Object.values(want).reduce((a,w)=>a+Object.values(w).filter(v=>v==='l').length,0), abs=Object.values(want).reduce((a,w)=>a+Object.values(w).filter(v=>v==='a').length,0);
console.log(`   ${n} scans over 3 days; ${Object.keys(want).length} roll calls; ${totalMarks} marks (${late} late, ${abs} marked absent); ${Object.keys(wantScan).length} participation days; `+JSON.stringify(msgs));
ok(!badA.length,'every attendance mark is right: present before start + 15 min, late after, absent for the rest, per block and day'+(badA.length?': '+badA.slice(0,4).join(' | ')+(badA.length>4?' … '+badA.length:''):''));
ok(!extraDays.length,'no roll call was made for a block on a day it has no class'+(extraDays.length?': '+extraDays.slice(0,6).join(', '):''));
ok(!badS.length,'participation: one per student per day when scans record both, none on the attendance-only day; sit-ins counted and marked as sit-ins'+(badS.length?': '+badS.slice(0,4).join(' | '):''));
const incomplete=Object.keys(want).filter(k=>{const bk=k.split('|')[0]; return Object.keys(want[k]).length!==all.filter(x=>x.blk===bk&&!dropped.has(x.id)).length;});
ok(!incomplete.length,'after "Mark the rest absent", every enrolled student of every block that met has a mark ('+Object.keys(want).length+' roll calls)'+(incomplete.length?': incomplete '+incomplete.slice(0,5).join(', '):''));
ok(dropped.size===2&&!Object.values(want).some(w=>[...dropped].some(id=>id in w)),'dropped students are refused at the scanner and never marked absent');
ok(!errs.length,'no script errors '+errs.slice(0,3).join(' | '));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
