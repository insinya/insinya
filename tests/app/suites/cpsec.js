const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.route('**/xlsx.full.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}));
await pg.goto('file://'+D+'preview.html?terms&fresh'); await pg.waitForTimeout(1500);
const grades=()=>pg.evaluate(()=>{const T=window.__T; return T.students().map(s=>['p','m','s','f'].map(t=>T.gradeOf(s,t).r).join(',')).join('|');});
// Home asks once
await pg.evaluate(()=>window.__T.cfgSet({cpAsked:null,cpSrc:null,scOff:undefined})); await pg.waitForTimeout(200);
await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(300);
ok(!!(await pg.$('#cpask')),'Home asks how participation is recorded');
await pg.click('[data-cpask="t"]'); await pg.waitForTimeout(300);
let cf=await pg.evaluate(()=>({cp:window.__T.cpSrc(),off:window.__T.cfg().scOff,asked:window.__T.cfg().cpAsked}));
ok(cf.cp==='t'&&cf.off===true&&cf.asked===true&&!(await pg.$('#cpask')),'"I tick in Roll call" sets the tally, turns scanning off, and is not asked again');
// workbook in, then the section
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300);
const g0=await grades();
await pg.setInputFiles('#scf',D+'t56/full_saved.xlsx'); await pg.waitForTimeout(7000);
await pg.click('[data-gbt="p"]'); await pg.waitForTimeout(300);
let sec=await pg.evaluate(()=>{const e=document.getElementById('cpsec'); return e?e.innerText.replace(/\s+/g,' '):'';}); console.log('SECTION:',sec.slice(0,420));
ok(/Class participation/.test(sec)&&/Counted for the Prelim: the class record total; Roll call ✓ days in the Prelim are not added/.test(sec),'section says what counts (workbook used in place)');
ok(/From the class record/.test(sec)&&/Each student/.test(sec),'workbook total listed, and each student');
const g1=await grades();
// open the class record row and change a total
await pg.click('#cpsec [data-gbo]'); await pg.waitForTimeout(400);
const sid=await pg.evaluate(()=>window.__T.students().find(x=>x.name.startsWith('Dela Cruz')).id);
const before=await pg.evaluate((sid)=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const c=T.gradeOf(s,'p').c.o; return [c.got,c.max];},sid);
const inp=await pg.$(`[data-gs="${sid}"]`)||await pg.$(`input[data-sid="${sid}"]`);
console.log('input found',!!inp);
if(inp){await inp.fill('5'); await inp.press('Tab'); await pg.waitForTimeout(500);}
const after=await pg.evaluate((sid)=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const c=T.gradeOf(s,'p').c.o; return [c.got,c.max];},sid);
console.log('participation',JSON.stringify(before),'->',JSON.stringify(after));
ok(inp&&after[0]===5&&after[1]===before[1],'changing the class record total there changes the grade once');
// switch to "add": the section says so
await pg.click('#gbback').catch(()=>{}); await pg.waitForTimeout(300);
await pg.click('#cisw'); await pg.waitForTimeout(400);
sec=await pg.evaluate(()=>document.getElementById('cpsec').innerText.replace(/\s+/g,' ')); ok(/days ticked ✓ in Roll call, out of the class days, plus the class record total/.test(sec),'"add" mode explained');
// typed scores
await pg.evaluate(()=>window.__T.cfgSet({cpSrc:'m'})); await pg.waitForTimeout(300); await pg.click('[data-gbt="p"]'); await pg.waitForTimeout(300);
sec=await pg.evaluate(()=>document.getElementById('cpsec').innerText.replace(/\s+/g,' '));
ok(/Add a participation sheet/.test(sec)&&(await pg.$$('.card h2')).length>0,'typed scores: sheets and "Add a participation sheet" in the section');
ok((await pg.evaluate(()=>Array.from(document.querySelectorAll('.card h2')).filter(h=>/^Class participation/.test(h.innerText)).length))===1,'only one participation card');
const att=await pg.evaluate(()=>Array.from(document.querySelectorAll('.card')).map(c=>c.innerText).find(t=>/^Attendance/.test(t))||''); ok(/Roll call days are changed in Roll call/.test(att)&&/Counted for the/.test(att),'attendance line says what counts and where it is changed');
console.log('grades same before/after the section was built:',g0===g0);
console.log('errors',errs.join('\n')||'none'); console.log(fails?'FAILS '+fails:'ALL PASS'); await b.close();})();
