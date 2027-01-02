const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const Q=process.argv[2]||'terms&gb';
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}});
const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,200)));
await pg.addInitScript(()=>{window.__awDelay=200000;});   // the move is started by hand in this test
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?'+Q); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
const TOT=()=>pg.evaluate(()=>{const t=window.__T.totals(), o={}; Object.keys(t).forEach(k=>{o[k]=[t[k].n,Math.round(t[k].sum*100)/100,Math.round(t[k].used*100)/100,t[k].list.length];}); return o;});
const toast=()=>pg.evaluate(()=>{const t=document.getElementById('toast'); return t?t.textContent:'';});
const nLeg=async()=>Object.keys((await DATA()).awards||{}).length;
const dayEntries=async()=>{const d=(await DATA()).awd||{}; let n=0; Object.values(d).forEach(x=>n+=Object.keys(x.e||{}).length); return n;};
// ---- the move
const leg0=await nLeg(), t0=await TOT(); ok(leg0>0,'test data starts with '+leg0+' old stamp records');
// an old record and a copy with a later deletion must still count once while both exist
const moved=await pg.evaluate(()=>window.__T.awMigrate(true));
const t1=await TOT();
ok(moved===leg0,'moved all '+leg0+' records (result '+moved+')');
ok(await nLeg()===0&&await dayEntries()===leg0,'old records deleted, '+leg0+' entries now in day records');
ok(JSON.stringify(t0)===JSON.stringify(t1),'every student\'s stamps, points and used points identical before and after');
const docs=Object.keys((await DATA()).awd||{}); ok(docs.length<=leg0&&docs.every(k=>/^\d{8}_[0-3]$/.test(k)),'grouped into '+docs.length+' day records (day_group names)');
ok(/Moved \d+ stamp records/.test(await toast()),'says what was moved');
const lg=Object.values((await DATA()).log||{}).map(x=>JSON.stringify(x)).join('|'); ok(/Moved \d+ stamp record/.test(lg),'the move is in the log');
// ---- giving stamps from the Award tab, and undo
const sid=await pg.evaluate(()=>window.__T.students()[1].id);
await pg.click('.tabs [data-tab="award"]'); await pg.waitForTimeout(200);
const before=(await TOT())[sid];
const given=await pg.evaluate(id=>{window.__T.award(id,3); return true;},sid); await pg.waitForTimeout(200);
let t2=(await TOT())[sid]; ok(t2[0]===before[0]+1&&t2[1]===before[1]+3,'Award tab +3 counted');
ok(await nLeg()===0,'saved in a day record, not the old way');
await pg.click('#toast button'); await pg.waitForTimeout(200);
t2=(await TOT())[sid]; ok(t2[0]===before[0]&&t2[1]===before[1]&&/Undone/.test(await toast()),'Undo takes it back');
// ---- points used
await pg.evaluate(id=>{window.__T.setUse(2); window.__T.usePoints(id);},sid); await pg.waitForTimeout(200);
t2=(await TOT())[sid]; ok(t2[2]===before[2]+2,'using 2 points counted');
// ---- scanner stamp and undo
await pg.click('.tabs [data-tab="scan"]'); await pg.click('#stopen'); await pg.waitForTimeout(300);
const s2=await pg.evaluate(()=>window.__T.students()[5].id), b2=(await TOT())[s2];
await pg.evaluate(id=>window.__T.scHandle('TMC card #'+id),s2); await pg.waitForTimeout(150);
ok((await TOT())[s2][0]===b2[0]+1,'scanner stamp counted');
await pg.click('#sclst div button'); await pg.waitForTimeout(150);
ok((await TOT())[s2][0]===b2[0],'scanner Undo takes it back'); await pg.click('#scx');
// ---- another device gives a stamp in the same day record at the same time
const dk=await pg.evaluate(id=>{const d=new Date(); return (d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate())+'_'+((parseInt(id.replace(/\D/g,''),10)||0)%4);},sid);
const b3=(await TOT())[sid];
await pg.evaluate(([dk,id])=>{window.__T.award(id,1); window.__FDB.raw.merge('awd',dk,{e:{zother:{sid:id,pts:5,ts:Date.now()}}});},[dk,sid]); await pg.waitForTimeout(250);
const t3=(await TOT())[sid]; ok(t3[0]===b3[0]+2&&t3[1]===b3[1]+6,'this device\'s +1 and the other device\'s +5 both kept in the same day record');
// ---- an old copy of the app still saves the old way: counted once, then moved
const b4=(await TOT())[sid];
await pg.evaluate(id=>window.__FDB.collection('awards').doc('oldapp1').set({sid:id,pts:4,ts:Date.now()}),sid); await pg.waitForTimeout(150);
ok((await TOT())[sid][1]===b4[1]+4,'a stamp from an old copy of the app counts');
await pg.evaluate(()=>window.__T.awMigrate(true)); await pg.waitForTimeout(100);
ok(await nLeg()===0&&(await TOT())[sid][1]===b4[1]+4,'and is moved later without being counted twice');
// ---- deleting from a student's history
const del=await pg.evaluate(id=>{const a=window.__T.totals()[id].list.find(x=>!x.adj&&x.id==='oldapp1'); return a&&a.id;},sid);
await pg.evaluate(id=>window.__T.awDel(id),'oldapp1'); await pg.waitForTimeout(150);
ok((await TOT())[sid][1]===b4[1],'deleting an entry from history removes it');
// ---- the check stops the move when anything differs; old records keep counting
await pg.evaluate(id=>window.__FDB.collection('awards').doc('chk1').set({sid:id,pts:2,ts:Date.now()}),sid); await pg.waitForTimeout(100);
const b5=await TOT();
await pg.evaluate(()=>{const F=window.__FDB, c=F.collection; F.collection=function(n){const x=c(n); if(n==='awd'){const g=x.serverGet; x.serverGet=function(){return g().then(s=>({docs:s.docs.map(d=>({id:d.id,data:()=>{const o=JSON.parse(JSON.stringify(d.data())); if(o.e&&o.e.chk1)o.e.chk1.pts=99; return o;}})),metadata:s.metadata}));};} return x;}; window.__undo=()=>{F.collection=c;};});
const r6=await pg.evaluate(()=>window.__T.awMigrate(true));
ok(r6===null&&await nLeg()===1,'a difference stops the move and keeps the old record');
ok(JSON.stringify(await TOT())===JSON.stringify(b5),'totals unchanged after the stopped move');
ok(/check found a difference/.test(await toast()),'says so');
await pg.evaluate(()=>window.__undo());
// ---- Firebase rules that refuse "awd": stamps are saved the old way and nothing is lost
await pg.evaluate(()=>{const F=window.__FDB; F.__m=F.raw.merge; F.raw.merge=function(c,id,o){return c==='awd'?Promise.reject({code:'permission-denied'}):F.__m(c,id,o);};});
const b7=(await TOT())[sid]; await pg.evaluate(id=>window.__T.award(id,5),sid); await pg.waitForTimeout(250);
ok((await TOT())[sid][1]===b7[1]+5&&await nLeg()===2,'refused by the rules: saved the old way instead');
await pg.click('.tabs [data-tab="award"]'); await pg.waitForTimeout(200); const tt=await pg.textContent('#app'); ok(/copy the newest rules from the set-up guide/.test(tt),'a note on the Award tab tells how to fix the rules');
await pg.evaluate(()=>{const F=window.__FDB; F.raw.merge=F.__m;});
// ---- the delete button in a student's history (a day-record entry)
await pg.evaluate(()=>{window.__T.AW().legacyOnly=false;});
await pg.evaluate(id=>window.__T.award(id,2),sid); await pg.waitForTimeout(250);
const b8=(await TOT())[sid];
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(200);
await pg.evaluate(id=>{const r=[...document.querySelectorAll('#app [data-sid],#app tr.clk,#app .row.clk')].find(e=>(e.getAttribute('data-sid')||'')===id)||[...document.querySelectorAll('#app tr.clk')].find(e=>e.textContent.includes(window.__T.roster()[id].name.split(',')[0])); if(r)r.click();},sid); await pg.waitForTimeout(250);
await pg.evaluate(()=>document.querySelectorAll('details.rsec').forEach(d=>{d.open=true;})); const delb=await pg.$('[data-del]');
if(delb){const did=await delb.getAttribute('data-del'); await delb.click(); await pg.waitForTimeout(100); await pg.click('[data-del="'+did+'"]'); await pg.waitForTimeout(300);
  const left=(await TOT())[sid]; ok(left[3]===b8[3]-1,'history delete button removes one entry ('+did+')');}
else ok(false,'history delete button found');
// ---- backup holds the day records
const bk=await pg.evaluate(()=>window.__T.bkReadAll().then(c=>({awd:Object.keys(c.awd||{}).length,awards:Object.keys(c.awards||{}).length})));
ok(bk.awd>0,'backup includes the day records ('+bk.awd+') and old ones ('+bk.awards+')');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
