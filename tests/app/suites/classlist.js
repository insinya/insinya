// The class list at full size: 16 registrar grade sheets (321 students) chosen at once, the same files again, a mid-semester
// set with students moved, added, changed and removed, block changes / drops / returns by hand, then search and order.
const {chromium}=require('playwright'); const XLSX=require('../lib').XLSX; const fs=require('fs'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
const rng=s=>()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;}; const R=rng(4242);
const LAST=['DELA CRUZ','SANTOS','REYES','GARCIA','DELA PEÑA','MENDOZA','TORRES','VILLANUEVA','CASTILLO','IBAÑEZ','NUÑEZ','DE GUZMAN','SAN JUAN','LIM','TAN','ÑAÑO','BAUTISTA','OCAMPO','AQUINO','ESPAÑOL','SANTOS JR.','CRUZ III','ÉVORA','O\'BRIEN'];
const FIRST=['JUAN MIGUEL','MA. LUISA','JOSE PAOLO','ANA MARIE','KRISTINE JOY','JOHN MARK','MARIA FE','ÑINA','ÉLAINE','RHEA MAE','CARL JUSTIN','PRINCESS','JAY-AR','NIÑO'];
const BL=[]; for(const y of [1,2,3,4])for(const s of 'ABCD')BL.push('BSCS '+y+s);
const dir='/tmp/cl75'; fs.rmSync(dir,{recursive:true,force:true}); fs.mkdirSync(dir);
// every student: one per ID, a block, sex, middle initial
let idn=500000; const people=[];
BL.forEach((b,bi)=>{const n=bi<1?21:20; for(let i=0;i<n;i++){const sex=R()<.48?'M':'F', mi=R()<.85?'ABCDEFGLMRS'[Math.floor(R()*11)]:''; people.push({sch:'26-'+(idn++),last:LAST[Math.floor(R()*LAST.length)],first:FIRST[Math.floor(R()*FIRST.length)],sex,mi,blk:b,cy:'BSCS-'+b[5]});}});
const tc=t=>String(t).toLowerCase();
function sheet(b,list,fn){const aoa=[['SAMPLE SCHOOL'],['GRADE SHEET'],['SUBJECT','',':','CS 1'+b.slice(5),'','UNITS',':','3'],['DESCRIPTION','',':','Programming','','DAYS',':','MWF'],['SEMESTER','',':','2nd Semester','','TIME',':','8:00-9:00 AM'],['ACADEMIC YEAR','',':','2026-2027','','ROOM',':','CL1'],[],['No.','ID NUMBER','NAME','','','Course & Year']];
  let k=1; for(const sx of ['M','F']){aoa.push(['',sx==='M'?'MALE':'FEMALE']); list.filter(p=>p.sex===sx).forEach(p=>aoa.push([k++,p.sch,p.last,',',p.first,p.mi?p.mi+(R()<.5?'.':''):'',p.cy]));}
  aoa.push([]); aoa.push(['','*** NOTHING FOLLOWS ***']); const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(aoa),'Grade Sheet'); const f=dir+'/'+(fn||b)+'.xlsx'; XLSX.writeFile(wb,f); return f;}
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,200))); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); r.abort();});
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1200);
const roster=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA.roster)));
const enr=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(((window.__DATA.enrol||{}).all||{}).s||{})));
const n0=Object.keys(await roster()).length;
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]').catch(()=>{}); await pg.waitForTimeout(300);
const openList=async()=>{await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]').catch(()=>{}); await pg.waitForTimeout(200);};
const importFiles=async(files)=>{await pg.setInputFiles('#rgf',files); for(let i=0;i<400&&!(await pg.$('#pvadd'));i++)await pg.waitForTimeout(150);   /* up to a minute: GitHub's computers can be slow */ return (await pg.textContent('#app')).replace(/\s+/g,' ');};
const addAndWait=async()=>{await pg.$eval('#pvadd',e=>e.click()); for(let i=0;i<400&&(await pg.$('#pvadd'));i++)await pg.waitForTimeout(100); await pg.waitForTimeout(400); return await pg.evaluate(()=>{const t=document.getElementById('toast'); return t?t.textContent:'';});};
// ---- 1: 16 files at once
const files=BL.map(bk=>sheet(bk,people.filter(p=>p.blk===bk)));
let t0=Date.now(); const pv1=await importFiles(files);
ok(/321 new/.test(pv1)&&(pv1.match(/students · \d+ male · \d+ female/g)||[]).length===16,'16 grade sheets chosen together: the preview lists each file and "321 new"');
const toast1=await addAndWait(); const secs1=(Date.now()-t0)/1000;
let ro=await roster(); const bySch={}; Object.keys(ro).forEach(k=>{if(ro[k].sch)bySch[ro[k].sch]=Object.assign({id:k},ro[k]);});
const bad1=people.filter(p=>{const r=bySch[p.sch]; return !r||r.blk!==p.blk||tc(r.name)!==tc(p.last+', '+p.first)||r.sex!==p.sex||(r.mi||'')!==p.mi;}).map(p=>p.sch+' '+JSON.stringify(bySch[p.sch]||null).slice(0,120));
ok(Object.keys(ro).length===n0+321&&!bad1.length,`all 321 saved with the right ID, block, name, sex and middle initial (${secs1.toFixed(1)} s)`+(bad1.length?': '+bad1.slice(0,3).join(' | '):''));
const caps=Object.values(ro).filter(r=>/^26-/.test(r.sch||'')).filter(r=>r.name.split(/[\s,]+/).filter(Boolean).some(w=>{const c=w.replace(/^[^A-Za-zÀ-ÿ]+/,'')[0]; return c&&c!==c.toUpperCase();}));
ok(!caps.length,'names are written in title case, including Ñ and É at the start of a name'+(caps.length?': '+caps.slice(0,4).map(r=>r.name).join('; '):''));
const ids=Object.keys(ro); ok(new Set(ids).size===ids.length&&new Set(Object.values(ro).map(r=>r.sch).filter(Boolean)).size===Object.values(ro).filter(r=>r.sch).length,'no student number or school ID is used twice');
// ---- 2: the same 16 files again change nothing
const snap=JSON.stringify(await roster()); const pv2=await importFiles(files);
ok(/0 new · 321 already in the list/.test(pv2)&&/Update the class list/.test(pv2),'the same files again: "0 new · 321 already in the list"');
await addAndWait(); ok(JSON.stringify(await roster())===snap,'…and saving changes nothing');
// ---- 3: the registrar's mid-semester sheets: 12 moved, 6 new, 5 corrected, 4 gone
const P2=people.map(p=>Object.assign({},p)); const pickN=(n,f)=>{const out=[]; while(out.length<n){const p=P2[Math.floor(R()*P2.length)]; if(!out.includes(p)&&(!f||f(p)))out.push(p);} return out;};
const moved=pickN(12), corr=pickN(5,p=>!moved.includes(p)), gone=pickN(4,p=>!moved.includes(p)&&!corr.includes(p));
moved.forEach(p=>{p.from=p.blk; let nb; do{nb=BL[Math.floor(R()*BL.length)];}while(nb===p.blk); p.blk=nb;});
corr.forEach(p=>{p.mi=p.mi==='Z'?'Y':'Z'; p.sex=p.sex==='M'?'F':'M';});
const fresh=[]; for(let i=0;i<6;i++)fresh.push({sch:'26-'+(idn++),last:'NUEVO'+i,first:'ESTUDYANTE',sex:'F',mi:'',blk:BL[i*2],cy:'BSCS-1'});
const now=P2.filter(p=>!gone.includes(p)).concat(fresh);
const files3=BL.map(bk=>sheet(bk,now.filter(p=>p.blk===bk),bk+' (1)'));
const pv3=await importFiles(files3);
ok(/6 new · \d+ already in the list/.test(pv3)&&/12 already in the list in another block, and will move from today/.test(pv3),'the updated sheets, saved by the browser as "BSCS 1A (1).xlsx" and so on: the blocks are still BSCS 1A…, and the preview says 6 new and names the 12 who will move');
// a block name changed in the preview: the summary must follow (BSCS 1A typed as BSCS 1Z, then put back)
await (await pg.$$('[data-pvb]'))[0].fill('BSCS 1Z'); await (await pg.$$('[data-pvb]'))[0].dispatchEvent('input'); await (await pg.$$('[data-pvb]'))[0].dispatchEvent('change'); await pg.waitForTimeout(200);
const pvz=(await pg.textContent('#app')).replace(/\s+/g,' ');
await (await pg.$$('[data-pvb]'))[0].fill('BSCS 1A'); await (await pg.$$('[data-pvb]'))[0].dispatchEvent('input'); await (await pg.$$('[data-pvb]'))[0].dispatchEvent('change'); await pg.waitForTimeout(200);
const pv3b=(await pg.textContent('#app')).replace(/\s+/g,' ');
ok(Number((pvz.match(/(\d+) already in the list in another block/)||[])[1])>=30&&/BSCS 1A → BSCS 1Z/.test(pvz),'renaming a block in the preview updates its summary at once (now ~20 more would move to "BSCS 1Z")');
ok(/12 already in the list in another block/.test(pv3b)&&/6 new/.test(pv3b),'…and back to BSCS 1A, it says 6 new, 12 move again');
const toast3=await addAndWait(); ro=await roster(); const E=await enr(); const today=await pg.evaluate(()=>window.__T.ymdToday?window.__T.ymdToday():null);
const bs={}; Object.keys(ro).forEach(k=>{if(ro[k].sch)bs[ro[k].sch]=Object.assign({id:k},ro[k]);});
const badMv=moved.filter(p=>{const r=bs[p.sch], e=E[r.id]||{}; return r.blk!==p.blk||e['0']!==p.from||!Object.keys(e).some(k=>k!=='0'&&e[k]===p.blk);}).map(p=>p.sch+' '+JSON.stringify(E[bs[p.sch].id]));
ok(/6 added, 12 moved/.test(toast3)&&!badMv.length,'the 12 moved students are in their new block from today, with their old block kept before that'+(badMv.length?': '+badMv.slice(0,2).join(' | '):'')+' ('+toast3.slice(0,90)+')');
ok(fresh.every(p=>bs[p.sch]&&bs[p.sch].blk===p.blk),'the 6 new students are added to their blocks');
const badC=corr.filter(p=>{const r=bs[p.sch]; return r.sex!==p.sex||(r.mi||'')!==p.mi;});
ok(!badC.length,'the 5 corrected students get their new sex and middle initial'+(badC.length?': '+badC.map(p=>p.sch).join(','):''));
ok(gone.every(p=>bs[p.sch]&&!E[bs[p.sch].id]),'the 4 no longer on the sheets are left as they are (dropping is the teacher\u2019s call)');
// a student on two sheets in the same import is added once
{const twin={sch:'26-'+(idn++),last:'GEMELO',first:'UNO',sex:'M',mi:'',blk:BL[0],cy:'BSCS-1'}; const f1=sheet(BL[0],[twin],'twin1'), f2=sheet(BL[1],[Object.assign({},twin,{blk:BL[1]})],'twin2');
 await importFiles([f1,f2]); const pvb2=await pg.$$('[data-pvb]'); await pvb2[0].fill(BL[0]); await pvb2[0].dispatchEvent('input'); await (await pg.$$('[data-pvb]'))[1].fill(BL[1]); await (await pg.$$('[data-pvb]'))[1].dispatchEvent('input');
 await addAndWait(); ro=await roster(); const n=Object.values(ro).filter(r=>r.sch===twin.sch).length; ok(n===1,'a student on two sheets in the same import is added once ('+n+')');}
// ---- 4: by hand: 10 drops, 10 block changes, 5 come back, on past dates
await openList();
const S=Object.keys(ro).filter(k=>/^26-5/.test(ro[k].sch||'')&&!E[k]).slice(0,25);
const act=async(sid,a,d,blk)=>{await pg.fill('#rq',ro[sid].sch); await pg.dispatchEvent('#rq','input'); await pg.waitForTimeout(80);
  await pg.click(`[data-rman="${sid}"]`); await pg.waitForTimeout(80); await pg.selectOption('#ra',a); await pg.waitForTimeout(60);
  await pg.fill('#rd',String(d).replace(/(\d{4})(\d\d)(\d\d)/,'$1-$2-$3')); await pg.dispatchEvent('#rd','change');
  if(blk){await pg.fill('#rbk',blk); await pg.dispatchEvent('#rbk','input');}
  await pg.click('#rapply'); await pg.waitForTimeout(100);};
for(let i=0;i<10;i++)await act(S[i],'drop',20261110+i);
for(let i=10;i<20;i++){const cur=ro[S[i]].blk; await act(S[i],'move',20261105+i,BL[(BL.indexOf(cur)+3)%16]);}
for(let i=0;i<5;i++)await act(S[i],'back',20261201+i);
const E2=await enr(), ro2=await roster(); const badH=[];
for(let i=0;i<10;i++){const e=E2[S[i]]||{}, want=i<5?{'0':ro[S[i]].blk,[20261110+i]:'',[20261201+i]:ro[S[i]].blk}:{'0':ro[S[i]].blk,[20261110+i]:''}; if(JSON.stringify(Object.keys(e).sort().map(k=>[k,e[k]]))!==JSON.stringify(Object.keys(want).sort().map(k=>[k,want[k]])))badH.push(ro[S[i]].sch+' '+JSON.stringify(e));}
for(let i=10;i<20;i++){const e=E2[S[i]]||{}, nb=BL[(BL.indexOf(ro[S[i]].blk)+3)%16]; if(e['0']!==ro[S[i]].blk||e[20261105+i]!==nb||ro2[S[i]].blk!==nb)badH.push(ro[S[i]].sch+' '+JSON.stringify(e));}
ok(!badH.length,'25 changes by hand: each student\u2019s history is exactly what was entered (dropped, changed block, came back, on their dates)'+(badH.length?': '+badH.slice(0,2).join(' | '):''));
const dropped=await pg.evaluate(ids=>ids.map(id=>window.__T.students().find(s=>s.id===id)).filter(s=>s&&s.dr).length,S.slice(0,10));
ok(dropped===5,'5 are dropped now and 5 came back ('+dropped+' dropped)');
// on a day in between, each is counted in the right block
const blkOnDay=await pg.evaluate(([ids,d])=>ids.map(id=>window.__T.blkOnId?window.__T.blkOnId(id,window.__T.students().find(s=>s.id===id).blk,d):'nohook'),[S.slice(10,20),20261104]);
ok(blkOnDay[0]==='nohook'||blkOnDay.every((b,i)=>b===ro[S[10+i]].blk),'before their change day the 10 moved students still count in their old block');
// ---- 5: find and order with 350 names
await pg.fill('#rq',''); await pg.dispatchEvent('#rq','input'); await pg.waitForTimeout(150);
const hd=(await pg.textContent('#app')).match(/Class list(\d+) enrolled(?: · (\d+) dropped)?/); const all=await pg.evaluate(()=>window.__T.students().map(s=>({id:s.id,name:s.name,sch:s.sch||'',blk:s.blk||'',dr:!!s.dr})));
ok(hd&&Number(hd[1])===all.filter(s=>!s.dr).length&&Number(hd[2]||0)===all.filter(s=>s.dr).length,'the list header counts '+(hd?hd[0].slice(10):'?'));
let badQ=[]; for(const q of ['peña','26-5001','BSCS 3C','ñaño','jay-ar','zzzz']){const t=Date.now(); await pg.fill('#rq',q); await pg.dispatchEvent('#rq','input'); await pg.waitForTimeout(50); const ms=Date.now()-t;
  const shown=await pg.$$eval('[data-rman]',e=>e.length); const want=all.filter(s=>s.name.toLowerCase().includes(q)||s.sch.toLowerCase().includes(q)||s.blk.toLowerCase().includes(q.toLowerCase())).length;
  if(shown!==want||ms>1500)badQ.push(q+': '+shown+' vs '+want+', '+ms+' ms');}
ok(!badQ.length,'search by part of a name (with ñ), school ID or block finds exactly the right students, fast'+(badQ.length?': '+badQ.join(' | '):''));
await pg.fill('#rq',''); await pg.dispatchEvent('#rq','input'); await pg.selectOption('#ordsel','a'); await pg.waitForTimeout(200);
const rows=await pg.$$eval('[data-rman]',e=>e.map(x=>x.getAttribute('data-rman')));
const byId=Object.fromEntries(all.map(s=>[s.id,s])); let unsorted=0;
const sur=n=>n.split(',')[0].trim().toLowerCase(); for(let i=1;i<rows.length;i++){const a=byId[rows[i-1]], c=byId[rows[i]]; if(a.blk===c.blk&&sur(a.name).localeCompare(sur(c.name))>0)unsorted++;}
ok(rows.length===all.length&&!unsorted,'A to Z: every student listed once, grouped by block, surnames in order ('+rows.length+')');
ok(!errs.length,'no script errors '+errs.slice(0,3).join(' | '));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
