// Settings changed mid-semester: a class whose grading settings, participation counting, late-join rule,
// stamp switch or term dates change after the screens have been used, gives exactly what the same class gives
// with those settings from the start: grades, finals, totals, hand-correction list and the Totals screen.
const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const src=fs.readFileSync(__dirname+'/deep.js','utf8'); const GEN=eval('('+src.match(/const GEN=(\(\[seed,combo\]\)=>\{[\s\S]*?\n\};)/)[1].replace(/;$/,'')+')');
const SNAP=()=>{const T=window.__T; const st=T.students();
  return JSON.stringify({g:st.map(s=>['p','m','s','f'].map(t=>{const g=T.gradeOf(s,t); return [g.pct,g.r,g.full];})),f:st.map(s=>{const f=T.finalOf(s); return [f.v,f.full];}),
    x:st.map(s=>{const x=T.totalsX()[s.id]; return [x.sum,x.used,T.overall(s,x.sum,x.used)];}),n:T.recNotes?T.recNotes(T.recClasses()).diff.map(d=>d.n+':'+d.t.join(';')):[]});};
const CHANGES=[
  ['participation counted from scans, then from your own participation scores',{cpSrc:'m',scOff:true},0],
  ['participation by days, then by stamp points',{gpu:'p'},0],
  ['late joiners left out, then counted as missed',{late:'z'},1],
  ['stamps turned off',{stOff:true},4],
  ['a cap on stamp points added',{cap:3},4],
  ['term dates moved a week',{terms:{p:20261201,m:20261208,s:20261212,f:20261217}},1]];
// the same stamps on both copies, so settings about stamps have something to act on
const STAMPS=()=>{const T=window.__T, S=T.students(); S.slice(0,30).forEach((s,i)=>T.award(s.id,1+(i%4)));};
(async()=>{const b=await chromium.launch();
const open=async()=>{const pg=await b.newPage({viewport:{width:1280,height:900}}); pg.__e=[]; pg.on('pageerror',e=>pg.__e.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort()); await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1200); return pg;};
for(const [i,[label,chg,combo]] of CHANGES.entries()){
  const seed=600+i;
  // X: the class, used for a while, then the setting changes
  const X=await open(); await X.evaluate(GEN,[seed,combo]); await X.evaluate(STAMPS); await X.waitForTimeout(400);
  for(const k of ['@totalsg','scores','home']){await X.click('.tabs [data-tab="'+k+'"]'); await X.waitForTimeout(120);} const before=await X.evaluate(SNAP);
  await X.evaluate(c=>window.__FDB.raw.merge('config','f',c),chg); await X.waitForTimeout(500);
  // Y: the same class with that setting from the start
  const Y=await open(); await Y.evaluate(c=>{window.__FDB.raw.merge('config','f',c);},chg); await Y.evaluate(GEN,[seed,combo]); await Y.evaluate(STAMPS); await Y.evaluate(c=>window.__FDB.raw.merge('config','f',c),chg); await Y.waitForTimeout(400);
  const a=await X.evaluate(SNAP), c=await Y.evaluate(SNAP);
  ok(a!==before,label+': the change really alters grades or totals (so this check means something)');
  let diff=''; if(a!==c){const A=JSON.parse(a),C=JSON.parse(c); for(const k of Object.keys(A)){if(JSON.stringify(A[k])!==JSON.stringify(C[k])){const j=A[k].findIndex((v,ix)=>JSON.stringify(v)!==JSON.stringify(C[k][ix])); diff=k+'['+j+']: '+JSON.stringify(A[k][j])+' vs '+JSON.stringify(C[k][j]); break;}}}
  ok(a===c,label+': grades, finals, totals and the hand-correction list are the same as with that setting from the start'+(diff?' — '+diff:''));
  const tx=async(pg)=>{await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.waitForTimeout(300); return (await pg.textContent('#app')).replace(/\s+/g,' ');};
  const t1=await tx(X), t2=await tx(Y);
  ok(t1===t2,label+': the Totals screen shows the same'+(t1===t2?'':' — first difference near "'+t1.slice([...t1].findIndex((ch,ix)=>ch!==t2[ix])-30).slice(0,80)+'"'));
  ok(!X.__e.length&&!Y.__e.length,label+': no script errors '+X.__e.concat(Y.__e).slice(0,2).join(' | '));
  await X.close(); await Y.close();
}
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
