// v76: class record totals chosen per term (used in place, or added to the app's own days); every place says which,
// roll call warns when a day does not change the grade, imported totals are easy to find and change, and grades follow.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{window.__awDelay=2000000000;});   // v84: the stamp-record move never starts by itself in this test (t66/awmid.js tests it during use)
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.route('**/xlsx.full.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}));
await pg.goto('file://'+D+'preview.html?terms'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a), txt=async()=>(await pg.textContent('#app')).replace(/\s+/g,' ');
const TK=['p','m','s','f'], TN={p:'Prelim',m:'Midterm',s:'Semi-final',f:'Final'};
const go=async(g,sub)=>{await pg.click('.tabs [data-tab="'+g+'"]'); if(sub)await pg.click('.subtabs [data-tab="'+sub+'"]'); await pg.waitForTimeout(200);};
const rps=()=>T(()=>{const o={}; window.__T.gbList().filter(i=>i.ci).forEach(i=>{o[i.t]=(o[i.t]||'')+i.rp;}); return o;});
// every student, every term: attendance in the grade = class record total, plus roll call days only where the term adds them
const checkAll=async(tag)=>{const r=await T(()=>{const T=window.__T, bad=[]; let n=0;
  T.students().forEach(s=>['p','m','s','f'].forEach(t=>{const c=T.gradeOf(s,t).c.at, ca=T.gbCarry(s,t,'at'); const ad=ca&&ca.rp?0:T.attDaysS(s.id,s.blk,t);
    const got=Math.round(((ad?T.attScore(s.id,s.blk,t):0)+(ca?ca.g:0))*100)/100, max=Math.round((ad+(ca?ca.m:0))*100)/100; n++;
    if(Math.abs(c.got-got)>0.001||Math.abs(c.max-max)>0.001||(!!c.ci)!==(!!ca)||(ca&&c.ci.rp!==ca.rp))bad.push(s.name+' '+t+' '+c.got+'/'+c.max+' want '+got+'/'+max);
    const o=T.gradeOf(s,t).c.o, co=T.gbCarry(s,t,'o'); if(co&&(!o.ci||o.ci.rp!==co.rp||(co.rp&&Math.abs(o.max-co.m)>0.001)))bad.push(s.name+' '+t+' participation '+JSON.stringify(o.ci));}));
  return {n,bad};}); ok(!r.bad.length,tag+': attendance and participation in every grade follow each term\'s choice ('+r.n+' student-terms) '+r.bad.slice(0,3).join('; '));};
const s01=()=>T(()=>{const T=window.__T, s=T.students().find(x=>x.id==='s01'); const o={}; ['p','m','s','f'].forEach(t=>{const c=T.gradeOf(s,t).c.at; o[t]=[c.got,c.max];}); return o;});

// ---- 1 import, used in place for every term (the default)
await go('scores'); await pg.setInputFiles('#scf',D+'t56/full_saved.xlsx'); await pg.waitForTimeout(7000);
ok(JSON.stringify(await rps())==='{"p":"1111","m":"1111","s":"1111","f":"1111"}','imported: every term uses the class record totals in place');
await checkAll('in place');
let t=await txt();
ok(TK.every(k=>new RegExp(TN[k]+' · used in place of what the app recorded').test(t)),'import card: one line per term, each "used in place"');
ok((await pg.$$('[data-citerm]')).length===4&&(await pg.$$('[data-citerm] [data-cirp]')).length===4,'each term line has its own switch');

// ---- 2 roll call on a Prelim day: warned, saved, grade unchanged
const a0=await s01();
await go('roll'); await pg.selectOption('#rcb','BSIT 1A').catch(()=>{}); await pg.waitForTimeout(150);
const rows=await pg.$$eval('[data-rce]',e=>e.map(x=>x.closest('.row').innerText.replace(/\s+/g,' ')));
ok(rows.filter(r=>/not in the (Prelim|Midterm|Semi-final) grade: the class record total is used/.test(r)).length===rows.length,'Days recorded: every day says it is not in the grade ('+rows.length+')');
await pg.click('[data-rce="BSIT 1A|20261202"]'); await pg.waitForTimeout(200);
t=await txt(); ok(/The Prelim uses the class record total for attendance in BSIT 1A, so this roll call is saved and shown but does not change the Prelim grade/.test(t),'opening a Prelim day says it does not change the grade');
ok(!!(await pg.$('.rcci [data-cirp="p|0"]')),'with a button to count the days too');
await pg.click('[data-rcs="s01|a"]'); await pg.click('#rcreview'); await pg.waitForTimeout(100);
ok(!!(await pg.$('.rcci')),'the warning is still there on the last step');
await pg.click('#rcsave'); await pg.waitForTimeout(400);
ok(/Roll call saved for .*It does not change the Prelim grade: the class record total is used/.test(await pg.textContent('#toast')),'the saved message says so too');
ok(await T(()=>window.__DATA.att2['bsit-1a'].d['20261202'].s01==='a'),'the mark is saved');
ok(JSON.stringify(await s01())===JSON.stringify(a0),'and the grade did not change');
// one-by-one mode shows it too
await pg.click('[data-rce="BSIT 1A|20261206"]'); await pg.waitForTimeout(200);
ok(/The Midterm uses the class record total/.test(await txt()),'a Midterm day says the same for the Midterm');
await T(()=>{window.__T.rcClear(); window.__T.render();}); await pg.waitForTimeout(100);

// ---- 3 per term: count the Prelim's days too, from the roll call warning
await pg.click('[data-rce="BSIT 1A|20261202"]'); await pg.waitForTimeout(200); await pg.click('.rcci [data-cirp="p|0"]'); await pg.waitForTimeout(400);
ok(JSON.stringify(await rps())==='{"p":"0000","m":"1111","s":"1111","f":"1111"}','only the Prelim switched (every Prelim total, both blocks)');
ok(!(await pg.$('.rcci')),'the warning is gone for the Prelim day');
await T(()=>{window.__T.rcClear(); window.__T.render();}); await pg.waitForTimeout(150);
const a1=await s01(); ok(a1.p[1]>a0.p[1]&&a1.m.join()===a0.m.join(),'Juan\'s Prelim now adds his roll call days ('+a0.p+' -> '+a1.p+'), Midterm unchanged');
await checkAll('Prelim added, the rest in place');
// a roll call change in the Prelim now moves the grade; one in the Midterm does not
await pg.click('[data-rce="BSIT 1A|20261202"]'); await pg.waitForTimeout(200); await pg.click('[data-rcs="s01|p"]'); await pg.click('#rcreview'); await pg.waitForTimeout(100); await pg.click('#rcsave'); await pg.waitForTimeout(400);
ok(!/does not change/.test(await pg.textContent('#toast')),'Prelim save: no warning now');
const a2=await s01(); ok(a2.p[0]>a1.p[0]&&a2.p[1]===a1.p[1],'Prelim: absent to present raised the grade ('+a1.p+' -> '+a2.p+')');
await pg.click('[data-rce="BSIT 1A|20261206"]'); await pg.waitForTimeout(200); await pg.click('[data-rcs="s01|a"]'); await pg.click('#rcreview'); await pg.waitForTimeout(100); await pg.click('#rcsave'); await pg.waitForTimeout(400);
ok(JSON.stringify((await s01()).m)===JSON.stringify(a2.m),'Midterm: a change saved, grade unchanged (still in place)');
const rows2=await pg.$$eval('[data-rce]',e=>e.map(x=>[x.getAttribute('data-rce').split('|')[1],/not in the/.test(x.closest('.row').innerText)]));
ok(rows2.every(([d,n])=>n===(d>='20261205')),'Days recorded: only non-Prelim days are marked "not in the grade"');

// ---- 4 Scores: the attendance card, its row, and opening a sheet from another term
await go('scores'); await pg.click('[data-gbt="f"]'); await pg.waitForTimeout(200);
let card=await pg.$eval('#atsec',e=>e.innerText.replace(/\s+/g,' '));
ok(/Counted for the Final: the class record total; roll call days in the Final are not added/.test(card)&&/From the class record.*used in place.*tap to change a total/.test(card),'Final attendance card: says in place, with a row to change the total');
ok(/Roll call days are changed in Roll call; the class record total here/.test(card),'and says where each is changed');
await pg.click('[data-gbt="p"]'); await pg.waitForTimeout(200); card=await pg.$eval('#atsec',e=>e.innerText.replace(/\s+/g,' '));
ok(/Counted for the Prelim: roll call days, plus the class record total/.test(card)&&/added/.test(card),'Prelim attendance card: says added');
await pg.click('[data-gbt="f"]'); await pg.waitForTimeout(200);
const pAt=await T(()=>window.__T.gbList().find(i=>i.ci==='at'&&i.t==='p'&&i.b[0]==='BSIT 1A').id);
await pg.click(`[data-citerm="p"] [data-gbo="${pAt}"]`); await pg.waitForTimeout(300);
ok(!!(await pg.$('input[data-gs="s01"]')),'a Prelim total tapped while the Final is showing opens with every student');
ok(await pg.$eval('.stab.on',e=>e.textContent)==='Prelim','and the Prelim tab is selected');
t=await txt(); ok(/Attendance · Prelim/.test(t)&&/Attendance total for each student, brought in from the class record/.test(t),'the sheet says it is attendance, a total');
ok(!(await pg.$('[data-gbhw]'))&&!(await pg.$('#gbia0'))&&!(await pg.$('[data-ia]')),'no scanning, answer sheet or item analysis options on it');
ok(!!(await pg.$('#gbedit'))&&!!(await pg.$('#gbdel')),'Edit and Delete are still there');
// change Juan's total
const before=(await s01()).p; await pg.fill('input[data-gs="s01"]','1'); await pg.press('input[data-gs="s01"]','Enter'); await pg.waitForTimeout(700);
const after=(await s01()).p; ok(after[0]===Math.round((before[0]-3.5+1)*100)/100&&after[1]===before[1],'typing 1 in place of 3.5 lowers his Prelim attendance by 2.5 ('+before+' -> '+after+')');
ok(await T(()=>{const id=window.__T.gbList().find(i=>i.ci==='at'&&i.t==='p'&&i.b[0]==='BSIT 1A').id; return window.__DATA.gbs[id].s.s01===1;}),'the new total is saved');
// a participation total sheet is labelled as participation
await pg.click('#gbback'); await pg.waitForTimeout(200);
const pO=await T(()=>window.__T.gbList().find(i=>i.ci==='o'&&i.t==='m'&&i.b[0]==='BSIT 1A').id);
await pg.click(`[data-gbo="${pO}"]`); await pg.waitForTimeout(300);
t=await txt(); ok(/Class participation · Midterm/.test(t)&&/Class participation total for each student/.test(t)&&!!(await pg.$('input[data-gs="s01"]')),'participation total opens in the Midterm, labelled as participation');
await pg.click('#gbback'); await pg.waitForTimeout(200);

// ---- 5 the student's record
const rec=async(term)=>{await go('@totalsg','totals'); await pg.click('[data-term="'+term+'"]'); await pg.waitForTimeout(200); await pg.click('table.tt tr.clk[data-ex="s01"]'); await pg.waitForTimeout(200);
  return pg.evaluate(()=>[...document.querySelectorAll('tr.ttopen + tr .cinote')].map(n=>[n.getAttribute('data-cin'),n.textContent.replace(/\s+/g,' ')]));};
let notes=await rec('p');
ok(notes.length===2&&/Prelim: 1 of 4 from the class record, added to the roll call days/.test(notes.find(n=>n[0]==='atp')[1]),'Prelim record: attendance note says added ('+notes.map(n=>n[1].slice(0,60)).join(' | ')+')');
await pg.click('table.tt tr.clk[data-ex="s01"]'); notes=await rec('m');
ok(/Midterm: the class record total \(\d+(\.\d+)? of 5\) is used. The roll call days below are not counted/.test(notes.find(n=>n[0]==='atm')[1]),'Midterm record: says the roll call days below are not counted');
ok(/Midterm: the class record total \(\d+(\.\d+)? of 6\) is used. The scanned days below are not counted/.test((notes.find(n=>n[0]==='om')||[])[1]),'and a participation note: the scanned days are not counted');
await pg.click('table.tt tr.clk[data-ex="s01"]'); notes=await rec('');
ok(notes.filter(n=>/^at/.test(n[0])).length===4,'whole semester: a note for each term');
await pg.click('table.tt tr.clk[data-ex="s01"]'); await pg.waitForTimeout(150); await pg.click('table.tt tr.clk[data-ex="s01"]'); await pg.waitForTimeout(200);
// "Change the total" goes to the sheet
const ch=await pg.$('tr.ttopen + tr .cinote[data-cin="ats"] [data-cied]'); await ch.click(); await pg.waitForTimeout(300);
ok(!!(await pg.$('input[data-gs="s01"]'))&&/Attendance · Semi-final/.test(await txt()),'"Change the total" opens his Semi-final attendance sheet');
// switching from the record
await go('@totalsg','totals'); await pg.click('[data-term="s"]'); await pg.waitForTimeout(200); if(!(await pg.$('tr.ttopen')))await pg.click('table.tt tr.clk[data-ex="s01"]'); await pg.waitForTimeout(200); 
await pg.click('tr.ttopen + tr .cinote[data-cin="ats"] [data-cirp="s|0"]'); await pg.waitForTimeout(400);
ok(JSON.stringify(await rps())==='{"p":"0000","m":"1111","s":"0000","f":"1111"}','switching the Semi-final from his record changes only the Semi-final');
ok(!!(await pg.$('tr.ttopen')),'and his record stays open');
await checkAll('mixed terms');

// ---- 6 the lookup page record follows each term
const lk=await T(()=>{const T=window.__T, s=T.students().find(x=>x.id==='s01'); const r=T.gbPub(s)[0]||{}, P=r.p||r.P||r; return JSON.stringify(Object.keys(P).filter(k=>/^[pmsf]$/.test(k)).map(k=>[k,((P[k]||{}).at||{}).ci]));});
const lkr=JSON.parse(lk).filter(x=>x[1]); ok(lkr.length>=1&&lkr.every(([k,ci])=>ci[2]===({p:0,m:1,s:0,f:1})[k]),'lookup record: each term says used-instead or added the same way ('+lk+')');

// ---- 7 all terms switch, and back; mode.js wording
await go('scores'); if(await pg.$('#gbback')){await pg.click('#gbback'); await pg.waitForTimeout(200);} ok(/Add them for every term/.test(await pg.$eval('#cisw',e=>e.textContent)),'with a mix, the all-terms button offers to add');
await pg.click('#cisw'); await pg.waitForTimeout(400);
ok(JSON.stringify(await rps())==='{"p":"0000","m":"0000","s":"0000","f":"0000"}','"Add them for every term": all added');
await checkAll('all added');
t=await txt(); ok(['Prelim','Midterm','Semi-final','Final'].every(k=>new RegExp(k+' · added to what the app recorded').test(t)),'each term line says added');
await pg.click('#cisw'); await pg.waitForTimeout(400);
ok(JSON.stringify(await rps())==='{"p":"1111","m":"1111","s":"1111","f":"1111"}','"Use them in place for every term": all in place');
await pg.click('[data-citerm="p"] [data-cirp="p|0"]'); await pg.waitForTimeout(300);
ok(JSON.stringify(await rps())==='{"p":"0000","m":"1111","s":"1111","f":"1111"}','the Prelim line\'s own switch changes only the Prelim');

// ---- 8 participation by Roll call ✓: the roll call warning names it
ok((await rps()).m==='1111','the Midterm is in place');
await T(()=>{window.__T.cfg().cpSrc='t'; window.__T.render();}); await go('roll'); await pg.click('[data-rce="BSIT 1A|20261206"]'); await pg.waitForTimeout(200);
ok(/uses the class record total for attendance and participation in BSIT 1A/.test(await txt()),'with participation ticked in Roll call, the warning names both');
await T(()=>{window.__T.rcClear(); window.__T.cfg().cpSrc=undefined; window.__T.render();}); await pg.waitForTimeout(100);
// ---- 9 a block with no class record totals: no warnings
const ok1b=await T(()=>{const T=window.__T; return T.gbList().filter(i=>i.ci&&i.b[0]==='BSIT 1B').length;});
ok(ok1b===8,'BSIT 1B has its own totals ('+ok1b+')');
// ---- 10 re-importing with "add" changes the terms in the file to added, and keeps a per-term choice possible
await go('scores'); await pg.click('#cisw'); await pg.waitForTimeout(300); // all in place
await pg.check('input[name=cimode][value=add]'); await pg.setInputFiles('#scf',D+'t56/full_saved.xlsx'); await pg.waitForTimeout(7000);
ok(JSON.stringify(await rps())==='{"p":"0000","m":"0000","s":"0000","f":"0000"}','importing again with "add" sets the imported terms to added');
await checkAll('after a second import');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
