// Roll call, end to end: one by one, whole list, editing a saved day, a past day, deleting a day,
// what late and excused are worth in the grade, absence warnings, and a mark made on another device meanwhile.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
pg.on('dialog',d=>d.accept('Sick, with a note').catch(()=>{}));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const today=await T(()=>window.__T.ymdToday()), D0=String(today);
const day=(blk,d)=>T(([blk,d])=>{const A=window.__T.att(); const s=A[window.__T.slugOf(blk)]; return JSON.parse(JSON.stringify(((s||{}).d||{})[d]||{}));},[blk,d]);
const ids=await T(()=>window.__T.students().filter(s=>s.blk==='BSIT 1A'&&!s.dr).map(s=>s.id));
await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(200);
// ---- 1 one by one, today
await pg.selectOption('#rcb','BSIT 1A').catch(()=>{}); await pg.waitForTimeout(150);
await pg.click('#rcgo'); await pg.waitForTimeout(200);
const first=[]; for(const k of ['p','l','x','a']){first.push(await pg.evaluate(()=>document.querySelector('.rcname').textContent)); await pg.click(`[data-rc="${k}"]`); await pg.waitForTimeout(80);}
ok(/5 of 13/.test(await pg.textContent('#app')),'one by one moves to the next name (5 of 13)');
await pg.click('#rcback'); await pg.waitForTimeout(80);
ok((await pg.textContent('.rcname'))===first[3],'Back returns to the last name and clears its mark');
await pg.click('[data-rc="a"]'); await pg.waitForTimeout(80);
await pg.click('#rcend'); await pg.waitForTimeout(150);
ok(/9 students not marked yet\. Saving now records them absent/.test(await pg.textContent('#app')),'Stop and save warns that 9 unmarked will be absent');
await pg.click('#rcsave'); await pg.waitForTimeout(300);
let d1=await day('BSIT 1A',D0); const vals=Object.values(d1);
ok(Object.keys(d1).length===13&&vals.filter(v=>v==='a').length===10&&vals.includes('p')&&vals.includes('l')&&vals.includes('x'),'saved: 1 present, 1 late, 1 excused, 10 absent ('+vals.join('')+')');
ok(/Roll call saved/.test(await pg.textContent('#toast')),'says it is saved');
// ---- 2 open the saved day, change one absent to present, nothing else changes
await pg.click(`[data-rce="BSIT 1A|${today}"]`); await pg.waitForTimeout(200);
ok(/13 of 13 marked/.test(await pg.textContent('#app')),'a saved day opens as the whole list, all 13 marked');
const absentOne=Object.keys(d1).find(k=>d1[k]==='a');
await pg.click(`[data-rcs="${absentOne}|p"]`); await pg.waitForTimeout(80);
await pg.click('#rcreview'); await pg.waitForTimeout(100); await pg.click('#rcsave'); await pg.waitForTimeout(300);
let d2=await day('BSIT 1A',D0); const changed=Object.keys(d2).filter(k=>d2[k]!==d1[k]);
ok(changed.length===1&&changed[0]===absentOne&&d2[absentOne]==='p','editing changes only that one student');
// ---- 3 whole list with everyone present, then tap the few; excused asks for a reason
await pg.selectOption('#rcb','BSIT 1B').catch(()=>{}); await pg.waitForTimeout(150);
await pg.fill('#rcd','2026-12-14'); await pg.dispatchEvent('#rcd','change'); await pg.waitForTimeout(150);
await pg.click('#rcallgo'); await pg.waitForTimeout(200);
const ids1b=await T(()=>window.__T.students().filter(s=>s.blk==='BSIT 1B'&&!s.dr).map(s=>s.id));
ok(/11 of 11 marked · 11 present/.test(await pg.textContent('#app')),'"Mark all present" starts with all 11 present');
await pg.click(`[data-rcs="${ids1b[0]}|x"]`); await pg.waitForTimeout(80); await pg.click(`[data-rcs="${ids1b[1]}|l"]`); await pg.waitForTimeout(80);
await pg.click('#rcreview'); await pg.waitForTimeout(100); await pg.click('#rcsave'); await pg.waitForTimeout(300);
const d3=await day('BSIT 1B','20261214'); const n3=await T(()=>{const s=window.__T.att()[window.__T.slugOf('BSIT 1B')]; return JSON.parse(JSON.stringify(((s||{}).n||{})['20261214']||{}));});
ok(Object.keys(d3).length===11&&d3[ids1b[0]]==='x'&&d3[ids1b[1]]==='l'&&Object.values(d3).filter(v=>v==='p').length===9,'a past day saved with 9 present, 1 late, 1 excused');
ok(n3[ids1b[0]]==='Sick, with a note','the excused reason is saved');
ok(/Mon 14\/12\/2026|14\/12\/2026|Dec 14|14 Dec/.test(await pg.textContent('#app')),'the past day is listed under Days recorded');
// ---- 4 the grade: late and excused worth 0.5 by default, then late = 1
const g=async sid=>T(sid=>{const s=window.__T.students().find(x=>x.id===sid); const g=window.__T.gradeOf(s,'s'); return {got:g.c.at.got,max:g.c.at.max};},sid);
const want=(sid,L)=>T(([sid,L])=>{const A=window.__T.att(), W={p:1,l:L,x:0.5,a:0}; let g=0,m=0; Object.values(A).forEach(sl=>Object.entries(sl.d||{}).forEach(([d,mk])=>{if(window.__T.termOf(Number(d))!=='s'||!mk[sid])return; if(sl.blk&&sl.blk!=='BSIT 1B')return; m++; g+=W[mk[sid]]||0;})); return {got:Math.round(g*100)/100,max:m};},[sid,L]);
let allOk=true, sh=[]; for(const sid of ids1b){const a=await g(sid), w2=await want(sid,0.5); sh.push(a.got+'/'+w2.got); if(a.got!==w2.got||a.max!==w2.max)allOk=false;}
ok(allOk,'Semi-final attendance for all 11: present 1, late 0.5, excused 0.5, absent 0 ('+sh.slice(0,4).join(' ')+'…)');
await T(()=>window.__FDB.raw.merge('config','f',{attL:1})); await pg.waitForTimeout(200);
allOk=true; for(const sid of ids1b){const a=await g(sid), w2=await want(sid,1); if(a.got!==w2.got)allOk=false;}
ok(allOk,'with late worth 1, every grade follows');
await T(()=>window.__FDB.raw.merge('config','f',{attL:0.5})); await pg.waitForTimeout(150);
// ---- 5 delete a day: asks twice, then the day and its marks are gone
await pg.selectOption('#rcb','BSIT 1B').catch(()=>{}); await pg.waitForTimeout(150);
const before=await T(sid=>window.__T.attDaysS(sid,'BSIT 1B'),ids1b[2]);
await pg.click(`[data-rcx="BSIT 1B|20261214"]`); await pg.waitForTimeout(100);
ok(Object.keys(await day('BSIT 1B','20261214')).length===11,'first tap only asks');
await pg.click(`[data-rcx="BSIT 1B|20261214"]`); await pg.waitForTimeout(300);
ok(!Object.keys(await day('BSIT 1B','20261214')).length&&(await T(sid=>window.__T.attDaysS(sid,'BSIT 1B'),ids1b[2]))===before-1,'second tap deletes the day; one class day fewer');
// ---- 6 absence warning: a student with 3 absences in the Midterm is warned; 2 is not enough
const sw=ids[2];
const warnOf=()=>T(sid=>window.__T.absWarn(window.__T.students().find(x=>x.id===sid)).map(x=>x.k+':'+x.n),sw);
await T(sid=>window.__FDB.raw.merge('att2','bsit-1a',{v:2,blk:'BSIT 1A',d:{'20261205':{[sid]:'a'},'20261206':{[sid]:'a'},'20261207':{[sid]:'p'},'20261208':{[sid]:'p'},'20261209':{[sid]:'p'}},n:{}}),sw); await pg.waitForTimeout(200);
ok(!(await warnOf()).length,'2 absences in the Midterm: no warning yet ('+(await warnOf()).join(',')+')');
await T(sid=>window.__FDB.raw.merge('att2','bsit-1a',{d:{'20261207':{[sid]:'a'}}}),sw); await pg.waitForTimeout(200);
const w3=await warnOf(); ok(w3.some(x=>/^g:3$/.test(x)),'the 3rd absence in the Midterm brings the guardian warning ('+w3.join(',')+')');
await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(200);
const nm=await T(sid=>window.__T.students().find(x=>x.id===sid).name,sw);
ok((await pg.textContent('#app')).includes(nm),'Home names the student with the warning');
await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(150);
// ---- 7 a mark from another device while this roll call is open is kept, not overwritten as absent
await pg.selectOption('#rcb','BSIT 1A').catch(()=>{}); await pg.fill('#rcd','2026-12-15'); await pg.dispatchEvent('#rcd','change'); await pg.waitForTimeout(150);
await pg.click('#rcgo'); await pg.waitForTimeout(200);
await pg.click('[data-rc="p"]'); await pg.waitForTimeout(80);
const late=ids[ids.length-1];
await T(([sid])=>window.__FDB.raw.merge('att2','bsit-1a',{v:2,blk:'BSIT 1A',d:{'20261215':{[sid]:'p'}},n:{}}),[late]); await pg.waitForTimeout(200);
await pg.click('#rcend'); await pg.waitForTimeout(100); await pg.click('#rcsave'); await pg.waitForTimeout(300);
const d7=await day('BSIT 1A','20261215');
ok(d7[late]==='p','a student scanned present on another device while the roll call was open stays present (got '+d7[late]+')');
// a student dropped from the block is not called
await T(sid=>window.__FDB.raw.merge('enrol','all',{s:{[sid]:{'20261201':''}}}),ids[5]); await pg.waitForTimeout(200);
await pg.fill('#rcd','2026-12-16'); await pg.dispatchEvent('#rcd','change'); await pg.waitForTimeout(150);
await pg.click('#rcallgo'); await pg.waitForTimeout(200);
ok(/12 of 12 marked/.test(await pg.textContent('#app'))&&!(await pg.$(`[data-rcs="${ids[5]}|p"]`)),'a dropped student is not on the roll call (12 of 12)');
await pg.click('#rcreview'); await pg.waitForTimeout(100); await pg.click('#rcsave'); await pg.waitForTimeout(300);
ok(!(ids[5] in await day('BSIT 1A','20261216')),'and gets no mark');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
