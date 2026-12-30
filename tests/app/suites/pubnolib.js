// The spreadsheet tools blocked (school wifi): publishing to the lookup page still works.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const r=await pg.evaluate(async()=>{let out; try{out=await window.__export(true,true);}catch(e){out='threw '+e.message;} return {t:typeof XLSX+'/'+typeof JSZip, out:out===undefined?'undefined':(out===null?'null':typeof out)};});
ok(r.t==='undefined/undefined','tools really blocked ('+r.t+')');
ok(r.out!=='null'&&!/threw/.test(r.out),'publishing still runs without them ('+r.out+')');
ok(!/spreadsheet tools could not/.test(await pg.textContent('#toast')),'no spreadsheet-tools message for publishing: '+(await pg.textContent('#toast')).slice(0,80));
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
