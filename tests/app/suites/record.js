// A student's record (Totals): absence warning settled and undone, absent again after settling,
// follow-up notes saved and deleted. Tools > Log: search, filter, CSV. Board: block and view switches.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const sid=await T(()=>window.__T.students()[2].id), nm=await T(id=>window.__DATA.roster[id].name,sid);
const warn=()=>T(id=>window.__T.absWarn(window.__T.students().find(x=>x.id===id)).map(w=>w.k+':'+w.T+':'+w.n),sid);
await T(id=>window.__FDB.raw.merge('att2','bsit-1a',{v:2,blk:'BSIT 1A',d:{'20261205':{[id]:'a'},'20261206':{[id]:'a'},'20261207':{[id]:'a'},'20261208':{[id]:'p'},'20261209':{[id]:'p'}},n:{}}),sid); await pg.waitForTimeout(300);
const w0=await warn(); ok(w0.some(x=>/^g:m:3$/.test(x)),'3 absences in the Midterm: guardian warning ('+w0.join(',')+')');
// open the record
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(250);
await pg.click(`tr.clk[data-ex="${sid}"]`); await pg.waitForTimeout(300);
const btn=`[data-abset="${sid}|m"]`; ok(!!(await pg.$(btn)),'the record offers "Mark as settled"');
await pg.click(btn); await pg.waitForTimeout(150); ok(/Tap again to confirm/.test(await pg.textContent(btn)),'first tap asks to confirm');
await pg.click(btn); await pg.waitForTimeout(400);
ok(!(await warn()).some(x=>/:m:/.test(x)),'settled: no Midterm warning now ('+(await warn()).join(',')+')');
const und=`[data-abundo="${sid}|m"]`; ok(!!(await pg.$(und)),'the settled line has Undo');
await pg.click(und); await pg.waitForTimeout(400); ok((await warn()).some(x=>/^g:m:3$/.test(x)),'Undo brings the warning back');
await pg.click(btn); await pg.waitForTimeout(150); await pg.click(btn); await pg.waitForTimeout(400);
await T(id=>window.__FDB.raw.merge('att2','bsit-1a',{d:{'20261208':{[id]:'a'}}}),sid); await pg.waitForTimeout(400);
ok((await warn()).some(x=>/^d:m:4$/.test(x)),'absent again after settling: a new warning ('+(await warn()).join(',')+')');
// follow-up notes
const sum=await pg.$('details[data-rsec="fu"] > summary'); if(sum){await sum.click(); await pg.waitForTimeout(200);}
const q=await pg.$(`[data-fuq^="${sid}|"]`); ok(!!q,'quick notes offered');
if(q){await q.click(); await pg.waitForTimeout(100);}
const ta=`#fut_${sid}`; const qt=await pg.inputValue(ta); ok(qt.length>0,'a quick note fills the box ("'+qt+'")');
await pg.fill(ta,qt+'. Parent called, will attend.'); await pg.click(`[data-fus="${sid}"]`); await pg.waitForTimeout(400);
const fu=await T(id=>JSON.parse(JSON.stringify(((window.__DATA.enrol||{}).xt||{}).fu||{}))[id]||{},sid);
const notes=Object.values(fu); ok(notes.length===1&&/Parent called/.test(notes[0].t),'the note is saved ('+(notes[0]||{}).t+')');
const del=await pg.$(`[data-fudel^="${sid}|"]`); if(del){const a=await del.getAttribute('data-fudel'); await del.click(); await pg.waitForTimeout(150); await pg.click(`[data-fudel="${a}"]`); await pg.waitForTimeout(400);}
ok(!Object.keys(await T(id=>JSON.parse(JSON.stringify(((window.__DATA.enrol||{}).xt||{}).fu||{}))[id]||{},sid)).length,'Delete (asked twice) removes the note');
// log
await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="log"]'); await pg.waitForTimeout(400);
const all=await pg.$$eval('#lglist > *',e=>e.length);
await pg.fill('#lgq',nm.split(',')[0]); await pg.dispatchEvent('#lgq','input'); await pg.waitForTimeout(300);
const found=await pg.textContent('#lglist'); ok(found.includes(nm.split(',')[0])&&(await pg.$$eval('#lglist > *',e=>e.length))<=all,'log search shows entries about '+nm.split(',')[0]);
await pg.fill('#lgq',''); await pg.dispatchEvent('#lgq','input'); await pg.waitForTimeout(200);
const kinds=await pg.$$eval('#lgk option',o=>o.map(x=>x.value)); if(kinds.includes('attend')){await pg.selectOption('#lgk','attend'); await pg.waitForTimeout(300); ok(/settled/i.test(await pg.textContent('#lglist')),'filtering by attendance shows the settled warning');}
await T(()=>{window.__files={};}); await pg.click('#lgcsv'); await pg.waitForTimeout(500);
const csv=await T(()=>{const k=Object.keys(window.__files||{}).find(n=>/\.csv$/.test(n)); return k?window.__files[k]:'';});
ok(csv.split('\n').length>3,'log CSV downloaded ('+(csv.split('\n').length-1)+' rows)');
// board
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="board"]'); await pg.waitForTimeout(300);
for(const sel of ['[data-brb]','[data-bdshow]','#bdall','[data-term]']){const els=await pg.$$(sel); for(const e of els.slice(0,4)){await e.click().catch(()=>{}); await pg.waitForTimeout(80);}}
const bt=await pg.textContent('#app'); ok(!/NaN|undefined/.test(bt),'board switches leave no NaN or undefined');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
