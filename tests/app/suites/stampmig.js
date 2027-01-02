// Restoring an old backup whose stamps are in the older format: the stamp-record move runs after the restore
// (never during it), and every student's points come back exactly, with nothing lost or doubled.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:950}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(7000);   // the first move of the test data's stamps has run
const T=(f,a)=>pg.evaluate(f,a);
await T(()=>{const S=window.__T.students(); S.slice(0,40).forEach((s,i)=>window.__T.award(s.id,1+(i%3)));}); await pg.waitForTimeout(800);
const pts=()=>T(()=>{const x=window.__T.totalsX(); return JSON.stringify(Object.keys(x).sort().map(k=>[k,x[k].sum,x[k].used]));});
const before=await pts();
await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
await T(()=>{window.__b64=null;}); await pg.click('#bkdl'); for(let i=0;i<40&&!(await T(()=>window.__b64));i++)await pg.waitForTimeout(250);
const bk=JSON.parse(Buffer.from(await T(()=>window.__b64),'base64').toString('utf8'));
// make it an old backup: every stamp in the older one-record-per-stamp format, no day records
let n=0; const aw={}; Object.values(bk.c.awd||{}).forEach(d=>{const x=d.j?JSON.parse(d.j):d; Object.entries(x.e||{}).forEach(([id,e])=>{const r={sid:e.sid,pts:e.pts,ts:e.ts}; if(e.adj)r.adj=true; if(e.rw)r.rw=1; aw[id]=r; n++;});});
Object.entries(bk.c.awards||{}).forEach(([id,e])=>{aw[id]=e.j?JSON.parse(e.j):e;});
bk.c.awards=aw; bk.c.awd={}; delete bk.n;   /* older backups carry no count */
ok(n>=20,'the old backup holds '+Object.keys(aw).length+' stamps in the older format');
await pg.setInputFiles('#bkfile',{name:'old-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bk))}); await pg.waitForTimeout(600);
await pg.click('#bkgo'); await pg.waitForTimeout(400); if(await pg.$('#bkgo'))await pg.click('#bkgo');
for(let i=0;i<60&&!/Backup restored/.test(await pg.textContent('#toast'));i++)await pg.waitForTimeout(250);
ok(/Backup restored/.test(await pg.textContent('#toast')),'the old backup is restored');
ok((await pts())===before,'right after the restore, every student has the same points');
await pg.waitForTimeout(15000);
const after=await pts();
const moved=await T(()=>{let n=0; Object.values(window.__DATA.awd||{}).forEach(d=>{n+=Object.keys((d&&d.e)||{}).length;}); return {awd:n,legacy:Object.keys(window.__DATA.awards||{}).length};});
ok(after===before,'after the stamp-record move, every student still has exactly the same points (nothing lost or doubled)');
ok(moved.awd>=20,'the stamps now live in the new day records ('+moved.awd+' moved, '+moved.legacy+' older records left)');
ok(!errs.length,'no script errors '+errs.slice(0,2).join(' | '));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
