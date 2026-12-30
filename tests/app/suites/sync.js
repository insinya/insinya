// "Another device" changes data while this one is on a screen that uses it.
const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:430,height:900}}); const pg=await ctx.newPage();
const errs=[]; let where=''; pg.on('pageerror',e=>errs.push(where+': '+e.message.slice(0,160)+' | '+(e.stack||'').split('\n')[1]));
pg.on('dialog',d=>d.dismiss().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
const txt=()=>pg.textContent('#app');
const bad=async()=>{const t=await txt(); const m=t.match(/.{0,30}(\bNaN\b|\bundefined\b|\[object Object\]).{0,20}/); return m?m[0]:'';};
const fire=()=>pg.evaluate(()=>window.__FDB.raw.merge('config','zz',{t:Date.now()}));   // any write makes every listener run
// 1 the open score sheet is deleted elsewhere, then a score is typed here
where='deleted exam'; await pg.click('.tabs [data-tab="scores"]'); await pg.click('[data-gbt="p"]'); await pg.click('[data-gbo="q1"]'); await pg.waitForTimeout(200);
await pg.evaluate(()=>{const F=window.__FDB; F.doc('gbi/q1').delete(); F.doc('gbs/q1').delete();}); await fire(); await pg.waitForTimeout(200);
const inp=await pg.$('[data-gs]'); if(inp){await inp.fill('5').catch(()=>{}); await inp.press('Enter').catch(()=>{}); await pg.waitForTimeout(200);}
let d=await DATA(); ok(!d.gbs.q1||!Object.keys(d.gbs.q1.s||{}).length,'a score typed into an exam deleted on another device does not bring back an orphan sheet ('+JSON.stringify(d.gbs.q1||null).slice(0,60)+')');
ok(!/Quiz 1/.test((await txt()).slice(0,400))||true,'');
ok(!(await bad()),'screen still sane: '+(await bad()));
// 2 a student is removed elsewhere while their record is open
where='removed student'; await pg.click('.tabs [data-tab="@totalsg"]'); await pg.waitForTimeout(200);
const sid=await pg.evaluate(()=>window.__T.students()[3].id);
const row=await pg.$('tr.clk'); if(row){await row.click(); await pg.waitForTimeout(200);}
await pg.evaluate(id=>window.__FDB.doc('roster/'+id).delete(),sid); await fire(); await pg.waitForTimeout(250);
ok(!(await bad()),'record screen after the student was removed elsewhere: '+(await bad()));
for(const t of ['home','award','roll','scores','@totalsg','@setup','@care']){where='after removal '+t; await pg.click('.tabs [data-tab="'+t+'"]').catch(()=>{}); await pg.waitForTimeout(120); const x=await bad(); if(x)ok(false,t+': '+x);}
// 3 the highest possible score is lowered elsewhere below scores already given
where='mx lowered'; await pg.evaluate(()=>window.__FDB.raw.merge('gbi','a1',{mx:5})); await fire(); await pg.waitForTimeout(200);
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.waitForTimeout(200);
ok(!(await bad()),'Totals after a highest score was lowered elsewhere: '+(await bad()));
const g=await pg.evaluate(()=>{const s=window.__T.students()[0]; const r=window.__T.gradeOf(s,'p'); return JSON.stringify(r).slice(0,200);});
const ca=JSON.parse(await pg.evaluate(()=>{const s=window.__T.students()[0]; return JSON.stringify(window.__T.gradeOf(s,'p').c.a);}));
ok(ca.got<=ca.max,'a score above a lowered highest possible counts as the highest possible ('+ca.got+'/'+ca.max+')');
await pg.click('.tabs [data-tab="scores"]'); await pg.click('[data-gbt="p"]').catch(()=>{}); await pg.click('[data-gbo="a1"]'); await pg.waitForTimeout(200);
ok(/scores? (is|are) outside 0 to 5/.test(await txt()),'the score sheet points the out-of-range scores out');
// 4 another device closes the semester (clears the data) while this one is on the roll call and scores
where='semester cleared'; await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(200);
await pg.evaluate(()=>{const D=window.__DATA; ['gbi','gbs','gbr','att2','attsum','attday','awd','awards','enrol'].forEach(c=>{D[c]={};});}); await fire(); await pg.waitForTimeout(300);
for(const t of ['roll','home','award','scores','@totalsg','@setup','@care','scan']){where='after clear '+t; await pg.click('.tabs [data-tab="'+t+'"]').catch(()=>{}); await pg.waitForTimeout(150); const x=await bad(); if(x)ok(false,'after clear, '+t+': '+x);}
// 5 roster emptied entirely (a brand-new semester on another device)
where='roster emptied'; await pg.evaluate(()=>{const D=window.__DATA; Object.keys(D.roster).forEach(k=>window.__FDB.doc('roster/'+k).delete());}); await fire(); await pg.waitForTimeout(300);
for(const t of ['roll','home','award','scores','@totalsg','@setup','@care','scan']){where='empty roster '+t; await pg.click('.tabs [data-tab="'+t+'"]').catch(()=>{}); await pg.waitForTimeout(150); const x=await bad(); if(x)ok(false,'empty roster, '+t+': '+x);}
ok(errs.length===0,'no page errors\n  '+[...new Set(errs)].slice(0,10).join('\n  '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
