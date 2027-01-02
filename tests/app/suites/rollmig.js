// Restoring an old backup (from before roll calls were one record per block): the older roll calls are brought
// over by themselves, every day and mark unchanged, attendance the same before and after, and only once.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
const att=()=>T(()=>{const T=window.__T; return T.students().map(s=>JSON.stringify(['p','m','s','f'].map(t=>T.gradeOf(s,t).c.at))).join('|');});
const legacy=await T(()=>{const o={}; Object.values(window.__DATA.attday||{}).forEach(r=>{const x=r.j?JSON.parse(r.j):r; o[window.__T.slugOf(x.blk)+'|'+x.day]=x.e;}); return o;});
ok(Object.keys(legacy).length>=10,'the test copy holds '+Object.keys(legacy).length+' days of older roll calls');
const before=await att();
// an old backup: everything as now, but no new-format roll call records
await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
await T(()=>{window.__b64=null;}); await pg.click('#bkdl'); for(let i=0;i<40&&!(await T(()=>window.__b64));i++)await pg.waitForTimeout(250);
const bk=JSON.parse(Buffer.from(await T(()=>window.__b64),'base64').toString('utf8'));
ok(bk.c&&bk.c.attday&&Object.keys(bk.c.attday).length,'the backup carries the older roll calls');
bk.c.att2={}; delete bk.n;   /* older backups carry no count */
await pg.setInputFiles('#bkfile',{name:'old-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bk))}); await pg.waitForTimeout(600);
await pg.click('#bkgo'); await pg.waitForTimeout(400); if(await pg.$('#bkgo'))await pg.click('#bkgo');
for(let i=0;i<60&&!/Backup restored/.test(await pg.textContent('#toast'));i++)await pg.waitForTimeout(250);
ok(/Backup restored/.test(await pg.textContent('#toast')),'the old backup is restored');
let a2={}; for(let i=0;i<60;i++){a2=await T(()=>JSON.parse(JSON.stringify(window.__DATA.att2||{}))); if(Object.values(a2).length&&Object.values(a2).every(x=>x&&x.mig))break; await pg.waitForTimeout(500);}
ok(Object.keys(a2).length&&Object.values(a2).every(x=>x.mig===1),'the older roll calls were brought over by themselves ('+Object.keys(a2).join(', ')+')');
const miss=Object.keys(legacy).filter(k=>{const [s,d]=k.split('|'); return JSON.stringify((a2[s]&&a2[s].d&&a2[s].d[d])||null)!==JSON.stringify(legacy[k]);});
ok(!miss.length,'every day and every mark arrived unchanged'+(miss.length?' — missing or different: '+miss.slice(0,4).join(', '):''));
ok((await att())===before,'every student\'s attendance is the same as before the restore');
const n1=await T(()=>Object.values(window.__DATA.log||{}).filter(e=>/earlier roll call day/.test(JSON.stringify(e))).length);
await pg.waitForTimeout(62000); await T(()=>window.__FDB.raw.merge('config','f',{poke:1})); await pg.waitForTimeout(2000);
const n2=await T(()=>Object.values(window.__DATA.log||{}).filter(e=>/earlier roll call day/.test(JSON.stringify(e))).length);
ok(n2===n1,'and it happens only once ('+n1+' then '+n2+')');
ok(!errs.length,'no script errors '+errs.slice(0,2).join(' | '));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
