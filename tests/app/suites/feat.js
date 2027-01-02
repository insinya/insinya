const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W;
const FCSS=fs.readFileSync(require('../lib').blankCss,'utf8');
let pass=0,fail=0; const ok=(c,m)=>{if(c){pass++;console.log('PASS',m);}else{fail++;console.log('FAIL',m);}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:FCSS})); await pg.route(/gstatic|cdnjs/,r=>r.abort());
 await pg.goto('file://'+D+'preview.html?terms&gb'); await sleep(1800);
 const toast=async()=>(await pg.textContent('#toast'))||'';
 const openItem=async id=>{if(await pg.$('#gbback')){await pg.click('#gbback'); await sleep(200);} const tb=await pg.$$(`[data-gbt="${ex.t}"]`); if(tb.length){await tb[0].click(); await sleep(200);} await pg.click(`[data-gbo="${id}"]`); await sleep(300);};
 // ---------- A. score sheet
 const ex=await pg.evaluate(()=>{const T=window.__T, D=window.__DATA; const ids=Object.keys(D.gbi); const it=ids.map(id=>Object.assign({id},D.gbi[id])).find(x=>x.c==='e')||ids.map(id=>Object.assign({id},D.gbi[id]))[0]; return it;});
 console.log('item:',ex.id,ex.c,ex.t,ex.n,ex.mx);
 await pg.click('.tabs [data-tab="scores"]'); await sleep(300);
 const tb=await pg.$$(`[data-gbt="${ex.t}"]`); if(tb.length)await tb[0].click(); await sleep(200);
 await pg.click(`[data-gbo="${ex.id}"]`); await sleep(300);
 const segs=await pg.$$eval('[data-gbhw]',a=>a.map(x=>x.textContent+(x.classList.contains('on')?'*':'')));
 ok(segs.join('|')==='Type in the list*|Scan cards, type scores|Check answer sheets','"How will you score this?" with three choices, typing chosen: '+segs.join(' | '));
 ok(!(await pg.$('#gbscan'))&&/Paste a column of scores/.test(await pg.textContent('.pg')),'typing: no scan button, paste box shown');
 await pg.click('[data-gbhw="s"]'); await sleep(300);
 ok(await pg.isVisible('#gbscan')&&!/Paste a column of scores/.test(await pg.textContent('.pg'))&&await pg.evaluate(id=>window.__DATA.gbi[id].hw,ex.id)==='s','scan cards: Scan cards button, choice saved with the item');
 await pg.click('[data-gbhw="o"]'); await sleep(300);
 ok(await pg.isVisible('#gbomon')&&/not set up for answer sheets/.test(await pg.textContent('.pg')),'answer sheets not set up: says so, with a button');
 await pg.click('#gbia0'); ok(/Item analysis needs answer sheets checked here/.test(await toast()),'Item analysis (greyed) explains what it needs');
 await pg.click('#gbomon'); await sleep(300);
 ok(await pg.isChecked('#gfo'),'Set up answer sheets opens Edit with answer sheets ticked');
 await pg.click('#gfcancel'); await sleep(200);
 await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{hw:'s'}),ex.id); await sleep(200);
 await openItem(ex.id);
 await pg.click('#gbedit'); await sleep(300); await pg.click('#gfsave'); await sleep(400);
 ok(await pg.evaluate(id=>window.__DATA.gbi[id].hw,ex.id)==='s','editing the item keeps the scoring choice');
 await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{hw:'t'}),ex.id); await sleep(200);
 if(!(await pg.$('#gbsv'))){await openItem(ex.id);}
 // same score: blanks only
 const snap=()=>pg.evaluate(id=>{const T=window.__T; return JSON.parse(JSON.stringify((window.__DATA.gbs[id]||{}).s||{}));},ex.id);
 const mem=await pg.evaluate(()=>[...document.querySelectorAll('[data-gs]')].map(e=>e.getAttribute('data-gs')));
 // make 3 blanks
 await pg.evaluate(([id,m])=>{const o={s:{}}; m.slice(0,3).forEach(s=>o.s[s]=window.__FDB.del?window.__FDB.del():null); window.__FDB.raw.merge('gbs',id,o);},[ex.id,mem]); await sleep(300);
 const s0=await snap(); const blank0=mem.filter(s=>s0[s]===undefined||s0[s]===null);
 const v=Math.min(7,ex.mx);
 await pg.fill('#gbsv',String(v)); await pg.selectOption('#gbsw','b'); await pg.click('#gbsgo'); await sleep(400);
 const s1=await snap();
 ok(blank0.length>0&&blank0.every(s=>s1[s]===v)&&mem.filter(s=>!blank0.includes(s)).every(s=>s1[s]===s0[s]),'"to the still blank": '+blank0.length+' blanks get '+v+', other scores untouched');
 await pg.click('#gbsun'); await sleep(400); const s2=await snap();
 ok(blank0.every(s=>s2[s]===undefined||s2[s]===null),'Undo makes them blank again');
 await pg.fill('#gbsv',String(v)); await pg.selectOption('#gbsw','a'); await sleep(200); await pg.fill('#gbsv',String(v)); await pg.click('#gbsgo'); await sleep(150);
 ok(/Tap again to replace/.test(await pg.textContent('#gbsgo')),'"everyone" asks first: '+(await pg.textContent('#gbsgo')));
 await pg.click('#gbsgo'); await sleep(400); const s3=await snap();
 ok(mem.every(s=>s3[s]===v),'everyone in the block gets '+v);
 await pg.click('#gbsun'); await sleep(400); const s4=await snap();
 ok(mem.every(s=>(s4[s]===undefined||s4[s]===null)?(s2[s]===undefined||s2[s]===null):s4[s]===s2[s]),'Undo puts every score back exactly');
 await pg.fill('#gbsv','999'); await pg.selectOption('#gbsw','b'); await pg.click('#gbsgo'); ok(/Enter a score from 0 to/.test(await toast()),'a score above the maximum is refused');
 // ---------- B. stamps onto the major exam
 await pg.click('#gbback').catch(()=>{}); await sleep(200);
 const st=await pg.evaluate(id=>{const T=window.__T; const s=T.students().filter(x=>!x.dr).find(x=>T.gbScore(id,x.id)!==null&&T.gbScore(id,x.id)<=window.__DATA.gbi[id].mx-6); return s&&{id:s.id,name:s.name,raw:T.gbScore(id,s.id)};},ex.id);
 await pg.evaluate(([sid,id])=>{const F=window.__FDB; const it=window.__DATA.gbi[id]; const tr=JSON.parse(JSON.stringify(window.__T.cfg().terms||{}));
   // stamps dated inside the exam's term
   const day=it.day||window.__T.ymdToday(); const y=Math.floor(day/10000), mo=Math.floor(day/100)%100, dd=day%100; const ts=new Date(y,mo-1,dd,10).getTime();
   const o={day:day,e:{}}; for(let i=0;i<5;i++)o.e['sb'+i]={sid,pts:2,ts:ts+i}; o.e.su={sid,pts:-8,ts:ts+9,adj:true}; F.raw.merge('awd','sb_'+sid,o);
   F.raw.merge('config','f',{stRate:1,stAuto:true,gpu:'d',stCapOn:false});},[st.id,ex.id]); await sleep(400);
 let r=await pg.evaluate(([sid,id,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const g=T.gradeOf(s,t); return {pool:T.stUsedPool(s,t),left:T.ptsIn(s,t),sb:T.stBonus(s,t),got:g.c.e.got,gsb:g.c.e.sb,raw:T.gbScore(id,sid),rec:T.gbScoreFor(window.__T.gbList().find(x=>x.id===id),s)};},[st.id,ex.id,ex.t]);
 console.log('stamps:',JSON.stringify(r));
 const room=ex.mx-r.raw, exp=Math.min(8,room); ok(r.pool===8&&r.sb&&r.sb.add===exp&&r.got===r.raw+exp&&r.gsb===exp,'8 of 10 stamp points used in the term, exam room '+room+' → exam counts +'+exp);
 ok(r.raw===st.raw&&r.rec===st.raw+exp,'raw exam score unchanged; class record gets exam + stamps');
 await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{stCapOn:true,stCap:3})); await sleep(300);
 r=await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); return T.stBonus(s,t).add;},[st.id,ex.t]); ok(r===3,'per-term limit 3 → +3');
 await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{stCapOn:false,stRate:2})); await sleep(300);
 r=await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); return T.stBonus(s,t);},[st.id,ex.t]); ok(r.add===4&&r.used===8,'value 2 stamp points per score point → +4, using 8');
 const av=await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); const x=T.totals()[sid]; T.rzState(s).t=t; return {all:T.overall(s,x.sum,x.used),auto:T.stAutoUsed(s),plan:T.rzPlan(s).avail};},[st.id,ex.t]);
 ok(Math.abs(av.plan-av.all)<0.01,'Raise a grade offers only the points not used yet ('+JSON.stringify(av)+')');
 await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{gpu:'p'})); await sleep(300);
 r=await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); return T.stBonus(s,t);},[st.id,ex.t]); ok(r===null,'off while stamps count in class participation');
 await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="grading"]'); await sleep(300);
 ok(await pg.isDisabled('#stauto')&&/Not available while stamps count in class participation/.test(await pg.textContent('#stval')),'setting is greyed out with the reason');
 await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{gpu:'d'})); await sleep(300); await pg.click('.subtabs [data-tab="grading"]'); await sleep(200);
 ok(!(await pg.isDisabled('#stauto'))&&await pg.isChecked('#stauto'),'setting on when allowed');
 const noex=await pg.evaluate(([id,t])=>{const T=window.__T; const s=T.students().filter(x=>!x.dr).find(x=>T.gbScore(id,x.id)===null); if(!s)return 'none'; const F=window.__FDB; return s.id;},[ex.id,ex.t]);
 if(noex!=='none'){await pg.evaluate(([sid,id])=>{const it=window.__DATA.gbi[id]; const day=it.day; const y=Math.floor(day/10000), mo=Math.floor(day/100)%100, dd=day%100; window.__FDB.raw.merge('awd','nb_'+sid,{day,e:{n1:{sid,pts:5,ts:new Date(y,mo-1,dd,9).getTime()}}});},[noex,ex.id]); await sleep(300);
   ok(await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); return T.stBonus(s,t)===null;},[noex,ex.t]),'no exam score → no stamps added');}
 // Totals and lookup show it
 await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await sleep(200); await pg.click(`[data-term="${ex.t}"]`); await sleep(300);
 const cell=await pg.evaluate(sid=>{const tr=document.querySelector(`tr[data-ex="${sid}"]`); return tr?tr.textContent.replace(/\s+/g,' '):'';},st.id);
 ok(/\+4 stamps/.test(cell),'Totals shows "+4 stamps" on the exam');
 const pub=await pg.evaluate(sid=>{const T=window.__T; const F=window.__FDB; F.raw.merge('config','f',{sv:{p:1,m:1,s:1,f:1}}); return null;},st.id); await sleep(300);
 // ---------- C. Raise a grade: ways
 await pg.evaluate(()=>window.__FDB.raw.merge('config','f',{stAuto:false})); await sleep(300);
 const rs=await pg.evaluate(t=>{const T=window.__T; let pick=null; T.students().filter(s=>!s.dr).forEach(s=>{const g=T.gradeOf(s,t); if(g.r!==null&&g.r>1.6&&g.r<3.0&&(!pick||g.r>pick.r))pick={id:s.id,r:g.r};}); return pick;},ex.t);
 console.log('raise student:',JSON.stringify(rs));
 await pg.click(`tr[data-ex="${rs.id}"]`); await sleep(300); await pg.click('details[data-rsec="rz"] summary'); await sleep(200);
 await pg.click(`[data-rzt="${rs.id}|${ex.t}"]`).catch(()=>{}); await sleep(200);
 const tg=Math.max(1,Math.round((rs.r-0.5)*100)/100);
 await pg.fill(`#rztg_${rs.id}`,String(tg)); await sleep(500);
 ok(!(await pg.$('.rzwr')),'no list of other ways to reach the grade');
 await pg.click(`[data-rzfill="${rs.id}"]`); await pg.waitForTimeout(400);
 const before=await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); return T.gradeOf(s,t).r;},[rs.id,ex.t]);
 await pg.click(`[data-rzgo="${rs.id}|0"]`); await pg.waitForTimeout(600);
 const aft=await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); return T.gradeOf(s,t).r;},[rs.id,ex.t]);
 ok(aft<=tg+1e-9,'Fill it in + Apply reaches the grade ('+before+' → '+aft+')');
 {let n=0; while(n++<8){const u=await pg.$(`#rz_${rs.id} [data-rzundo]`); if(!u)break; await u.click(); await sleep(100); const u2=await pg.$(`#rz_${rs.id} [data-rzundo]`); if(u2)await u2.click(); await sleep(500);
   if(!(await pg.$(`#rz_${rs.id}`))){await pg.click(`tr[data-ex="${rs.id}"]`).catch(()=>{}); await sleep(300); await pg.evaluate(()=>{const d=document.querySelector('details[data-rsec="rz"]'); if(d)d.open=true;});}}}
 const und=await pg.evaluate(([sid,t])=>{const T=window.__T; const s=T.students().find(x=>x.id===sid); return T.gradeOf(s,t).r;},[rs.id,ex.t]);
 ok(Math.abs(und-before)<1e-9,'Undo puts the grade back ('+und+')');
 if(!(await pg.$(`#rz_${rs.id}`))){await pg.click(`tr[data-ex="${rs.id}"]`).catch(()=>{}); await sleep(300);} await pg.evaluate(()=>{const d=document.querySelector('details[data-rsec="rz"]'); if(d)d.open=true;}); await sleep(150);
 if(!(await pg.isVisible(`#rzv_${rs.id}`))){const tr=await pg.$(`tr[data-ex="${rs.id}"]`); if(!(await pg.$('details[data-rsec="rz"]'))){await tr.click(); await sleep(300);} const dt=await pg.$('details[data-rsec="rz"]'); if(dt&&!(await dt.evaluate(d=>d.open))){await pg.click('details[data-rsec="rz"] summary'); await sleep(300);}}
 {const d=await pg.$(`#rz_${rs.id} details.rzput`); if(d&&!(await d.evaluate(x=>x.open)))await pg.click(`#rz_${rs.id} details.rzput summary`); await sleep(150);}
 console.log('rzv:',await pg.evaluate(sid=>{const e=document.getElementById('rzv_'+sid); if(!e)return 'missing'; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e); let p=e, hid=[]; while(p){const c=getComputedStyle(p); if(c.display==='none'||c.visibility==='hidden')hid.push(p.tagName+'.'+p.className); p=p.parentElement;} return JSON.stringify({w:r.width,h:r.height,hid});},rs.id)); console.log('panel:',(await pg.evaluate(sid=>{const e=document.getElementById('rz_'+sid); return e?e.innerText.replace(/\s+/g,' ').slice(0,600):'NO PANEL';},rs.id)));
 const sel=await pg.inputValue(`#rz_${rs.id} [data-rzit]`); const mx=await pg.evaluate(id=>window.__DATA.gbi[id].mx,sel);
 try{await pg.locator(`#rzv_${rs.id}`).fill(String(mx),{timeout:4000});}catch(e){console.log('FILLERR',String(e).slice(0,1500));} await pg.click(`[data-rzputv^="${rs.id}|"]`); await sleep(500);
 ok(await pg.evaluate(([sid,id])=>window.__T.gbScore(id,sid),[rs.id,sel])===mx,'typing a score in Raise a grade saves it ('+mx+')');
 if(!(await pg.isVisible(`#rzv_${rs.id}`))){const tr=await pg.$(`tr[data-ex="${rs.id}"]`); if(!(await pg.$('details[data-rsec="rz"]'))){await tr.click(); await sleep(300);} const dt=await pg.$('details[data-rsec="rz"]'); if(dt&&!(await dt.evaluate(d=>d.open))){await pg.click('details[data-rsec="rz"] summary'); await sleep(300);}}
 {const d=await pg.$(`#rz_${rs.id} details.rzput`); if(d&&!(await d.evaluate(x=>x.open)))await pg.click(`#rz_${rs.id} details.rzput summary`); await sleep(150);}
 await pg.fill(`#rzv_${rs.id}`,String(mx+50)); await pg.click(`[data-rzputv^="${rs.id}|"]`); ok(/Enter a score from 0 to/.test(await toast()),'too high a typed score is refused');
 await pg.screenshot({path:D+'t52/raise.png',fullPage:false});
 // ---------- D. scanner: the name is readable after a scan
 await pg.click('.tabs [data-tab="scan"]'); await sleep(300); await pg.click('#scopen'); await sleep(800);
 const col=await pg.evaluate(()=>{const r=document.getElementById('scres'); r.className='res ok'; r.innerHTML='<div>X</div>'; const a=getComputedStyle(r); return a.color+' on '+a.backgroundColor;});
 ok(/^rgb\(242, 245, 248\) on rgb\(13, 92, 85\)/.test(col),'scan result: light text on teal ('+col+')');
 ok(!errs.length,'no page errors '+errs.join(' | '));
 console.log('TOTAL pass',pass,'fail',fail); await b.close();})();
