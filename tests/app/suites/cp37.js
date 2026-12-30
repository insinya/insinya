const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W;
const FCSS=fs.readFileSync(require('../lib').blankCss,'utf8');
let pass=0,fail=0; const ok=(c,m)=>{if(c){pass++;console.log('PASS',m);}else{fail++;console.log('FAIL',m);}};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:FCSS})); await pg.route(/gstatic|cdnjs/,r=>r.abort());
 await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1800);
 const T=(fn,a)=>pg.evaluate(fn,a);
 const s0=await T(()=>{const T=window.__T; const s=T.students().filter(x=>!x.dr)[0]; const g=T.gradeOf(s,'p'); return {id:s.id,o:g.c.o,r:g.r};});
 console.log('   scans:',JSON.stringify(s0.o));
 ok(s0.o.cd>0&&s0.o.man===undefined,'default: participation from card scans');
 await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="grading"]'); await pg.waitForTimeout(200);
 ok(await pg.isVisible('input[name=cpsrc][value=s]')&&await pg.isChecked('input[name=cpsrc][value=s]'),'setting shown, Card scans chosen');
 await pg.check('input[name=scuse][value=a]'); await pg.waitForTimeout(300);
 ok(/Scans record attendance only/.test(await pg.textContent('#cpw')),'warning: attendance-only scans with participation from scans');
 // own score
 await pg.check('input[name=cpsrc][value=m]'); await pg.waitForTimeout(300);
 ok(!/Scans record attendance only/.test(await pg.textContent('#cpw')),'warning gone after choosing own score');
 const s1=await T(()=>{const T=window.__T; const s=T.students().filter(x=>!x.dr)[0]; return T.gradeOf(s,'p');});
 ok(s1.c.o.man&&s1.c.o.max===0&&!s1.full,'no participation scores yet: term is "so far", not a 0');
 await pg.screenshot({path:D+'sh/cp37_set.png',fullPage:false});
 await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300);
 await pg.click('[data-term="p"]').catch(()=>{}); await pg.waitForTimeout(200);
 ok(/Class participation/.test(await pg.textContent('#app'))&&!!(await pg.$('[data-gba="o"]')),'Scores tab has Class participation sheets');
 await pg.click('[data-gba="o"]'); await pg.waitForTimeout(200);
 await pg.fill('#gfm','20'); const all=await pg.$('input[name=gfa][value=all]'); if(all)await all.check();
 await pg.click('#gfsave'); await pg.waitForTimeout(400);
 const it=await T(()=>Object.values(window.__T.GB.items).find(x=>x.c==='o'));
 ok(it&&it.mx===20&&/Participation 1/.test(it.n),'participation sheet created: '+(it&&it.n));
 // score everyone 15/20 via db
 await T(()=>{const T=window.__T; const it=Object.entries(T.GB.items).find(([k,x])=>x.c==='o'); const s={}; T.students().forEach(x=>s[x.id]=15); window.__FDB.raw.merge('gbs',it[0],{s});});
 await pg.waitForTimeout(400);
 const s2=await T(()=>{const T=window.__T; const it=Object.values(T.GB.items).find(x=>x.c==='o'); const s=T.students().filter(x=>!x.dr&&(!it.b.length||it.b.includes(x.blk)))[0]; return T.gradeOf(s,it.t);});
 console.log('   own:',JSON.stringify(s2.c.o),'grade',s2.r); console.log('   dbg',JSON.stringify(await T(()=>{const T=window.__T; const it=Object.values(T.GB.items).find(x=>x.c==='o'); const s=T.students().filter(x=>!x.dr)[0]; return {it,blk:s.blk,sj:T.sjCur?T.sjCur():null, n:T.gbItemsS?T.gbItemsS(s,it.t,'o').length:'na'};})));
 ok(s2.c.o.got===15&&s2.c.o.max===20&&Math.abs(s2.c.o.w-7.5)<1e-9,'participation = 15/20 = 7.5 of 10');
 // class record writes it into the participation cells
 const cells=await T(()=>{const T=window.__T; return 1;});
 // board participation share
 await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="board"]'); await pg.waitForTimeout(250);
 ok(/75%/.test(await pg.textContent('.bdfig')),'Board participation 75% from own scores');
 // tally
 await T(()=>window.__FDB.raw.merge('config','f',{cpSrc:'t',scUse:'a'})); await pg.waitForTimeout(300);
 await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(200);
 await pg.click('#rcallgo'); await pg.waitForTimeout(300);
 const first=await pg.getAttribute('[data-rct]','data-rct'); ok(!!first,'Roll call list has the ✓ tally');
 const day=await T(()=>window.__T.ymdToday());
 const before=await T(([id])=>{const T=window.__T; const s=T.students().find(x=>x.id===id); return T.partOf(s).length;},[first]);
 await pg.click(`[data-rct="${first}"]`); await pg.waitForTimeout(300);
 const after=await T(([id])=>{const T=window.__T; const s=T.students().find(x=>x.id===id); return T.partOf(s).length;},[first]);
 ok(after===before+1&&await pg.getAttribute(`[data-rct="${first}"]`,'aria-pressed')==='true','✓ counts as an active day ('+before+' → '+after+')');
 await pg.screenshot({path:D+'sh/cp37_rc.png'});
 await pg.click(`[data-rct="${first}"]`); await pg.waitForTimeout(300);
 const back=await T(([id])=>{const T=window.__T; const s=T.students().find(x=>x.id===id); return T.partOf(s).length;},[first]);
 ok(back===before,'tap again takes it back');
 ok(!errs.length,'no page errors '+errs.slice(0,2)); console.log('TOTAL pass',pass,'fail',fail); await b.close();})();
