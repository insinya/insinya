const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W;
const FCSS=fs.readFileSync(require('../lib').blankCss,'utf8');
let pass=0,fail=0; const ok=(c,m)=>{if(c){pass++;console.log('PASS',m);}else{fail++;console.log('FAIL',m);}};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
 await pg.route('**/fonts.googleapis.com/**',r=>r.fulfill({status:200,contentType:'text/css',body:FCSS})); await pg.route(/xlsx\.full\.min\.js/,r=>r.fulfill({path:D+'node_modules/xlsx/dist/xlsx.full.min.js',contentType:'application/javascript'})); await pg.route(/jszip\.min\.js/,r=>r.fulfill({path:D+'node_modules/jszip/dist/jszip.min.js',contentType:'application/javascript'})); await pg.route(/gstatic/,r=>r.abort());
 await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1800);
 // synthetic exam: 10 questions, original key, set A = original order, set B = reversed order with choices rotated
 const plan=await pg.evaluate(()=>{
  const T=window.__T, F=window.__FDB, L='ABCD', ok='ABCDABCDAB', n=10;
  const mapA=[...Array(n).keys()].map(x=>x+':ABCD').join(',');
  const rot='BCDA'; // printed choice j shows original choice rot[j]
  const mapB=[...Array(n).keys()].reverse().map(x=>x+':'+rot).join(',');
  const keyB=[...Array(n).keys()].reverse().map(x=>L[rot.indexOf(ok[x])]).join('');
  F.raw.set('gbi','ex1',{t:'p',c:'e',sj:'main',n:'Prelim exam',mx:n,day:20261203,b:[],ts:1,om:{n:n,c:4,k:2,p:'s',keys:{A:ok,B:keyB},qz:{f:'q.docx',at:1,ok:ok,map:{A:mapA,B:mapB}}}});
  const st=T.students().filter(s=>!s.dr); const r={}, sc={}, truth=[];
  st.forEach((s,si)=>{ // ability = si; item q answered right if si%(q+2)!==0 ; wrong pick = next letter; item 9 always wrong for top half (bad item)
    const set=si%2?'B':'A'; const orig=[]; for(let q=0;q<n;q++){let right=(si*7+q*3)%10<(10-q); if(q===9)right=si>=st.length/2; orig.push(right?ok[q]:L[(L.indexOf(ok[q])+1)%4]);}
    let a=''; if(set==='A')a=orig.join(''); else {for(let pos=0;pos<n;pos++){const x=n-1-pos; const j=rot.indexOf(orig[x]); a+=L[j];}}
    r[s.id]={a,s:set,at:1}; truth.push({sid:s.id,orig}); sc[s.id]=orig.filter((v,q)=>v===ok[q]).length;});
  F.raw.set('gbr','ex1',{r}); F.raw.set('gbs','ex1',{s:sc});
  return {ok,truth};});
 await pg.waitForTimeout(500);
 // independent computation
 const N=plan.truth.length, g=Math.max(1,Math.round(N*0.27)); const tot=plan.truth.map(t=>({t, s:t.orig.filter((v,q)=>v===plan.ok[q]).length})).sort((a,b)=>b.s-a.s);
 const up=tot.slice(0,g), lo=tot.slice(N-g); const exp=[...Array(10).keys()].map(q=>{const p=plan.truth.filter(t=>t.orig[q]===plan.ok[q]).length/N; const D=(up.filter(x=>x.t.orig[q]===plan.ok[q]).length-lo.filter(x=>x.t.orig[q]===plan.ok[q]).length)/g; return {p,D};});
 const mean=tot.reduce((a,x)=>a+x.s,0)/N, vr=tot.reduce((a,x)=>a+(x.s-mean)**2,0)/N, spq=exp.reduce((a,x)=>a+x.p*(1-x.p),0), kr=(10/9)*(1-spq/vr);
 const A=await pg.evaluate(()=>{const T=window.__T; return null;});
 await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300);
 const tb=await pg.$$('[data-gbt="p"]'); if(tb.length)await tb[0].click(); await pg.waitForTimeout(200);
 await pg.click('[data-gbo="ex1"]'); await pg.waitForTimeout(300);
 ok(!!(await pg.$('[data-ia="ex1"]')),'Item analysis button on the exam');
 await pg.click('[data-ia="ex1"]'); await pg.waitForTimeout(400);
 const got=await pg.$$eval('table.iat tbody tr',trs=>trs.map(tr=>{const td=[...tr.querySelectorAll('td')].map(x=>x.textContent.trim()); return {q:Number(td[0]),p:parseFloat(td[2]),D:parseFloat(td[3]),v:td[4]};}));
 let okAll=got.length===10; got.forEach(x=>{const e=exp[x.q-1]; if(Math.abs(e.p-x.p)>0.006||Math.abs(e.D-x.D)>0.006){okAll=false; console.log('   mismatch',x,e);}});
 ok(okAll,'difficulty and discrimination match an independent calculation for all 10 questions (sets A and B combined)');
 const krShown=parseFloat(await pg.textContent('.rtiles div:nth-child(3) b')); ok(Math.abs(krShown-kr)<0.006,'KR-20 '+krShown+' = '+kr.toFixed(3));
 const neg=got.filter(x=>x.D<0); ok(neg.length>0&&neg.every(x=>/Check the key/.test(x.v))&&got.filter(x=>x.D>=0).every(x=>!/Check the key/.test(x.v)),'negative discrimination = Check the key ('+neg.map(x=>x.q).join(',')+')');
 const vr2=got.every(x=>{const want=x.D<0?'Check the key':x.D<0.2?'Reject':(x.D<0.3||x.p<0.2||x.p>0.8)?'Revise':'Keep'; return x.v.startsWith(want);}); ok(vr2,'every verdict follows the rule');
 console.log('   verdicts',got.map(x=>x.q+':'+x.v.split(/[A-Z][a-z]+ [a-z]+ by|drew/)[0]).join(' | ').slice(0,300));
 await pg.screenshot({path:D+'sh/ia39.png',fullPage:false});
 await pg.evaluate(()=>{window.__b64=null;}); await pg.click('#iax'); for(let i=0;i<40&&!(await pg.evaluate(()=>window.__b64));i++)await pg.waitForTimeout(250);
 const fn=await pg.evaluate(()=>window.__name); ok(/Item analysis/.test(fn||''),'Excel download: '+fn);
 const b64=await pg.evaluate(()=>window.__b64); if(b64){const wb=require('../lib').XLSX.read(Buffer.from(b64,'base64')); const rows=require('../lib').XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1}); ok(rows.length===14&&rows[3][0]==='Question','Excel has the summary and 10 question rows ('+rows.length+')');}
 await pg.click('#iaback'); await pg.waitForTimeout(200); ok(!!(await pg.$('#gbback')),'back to the exam');
 ok(!errs.length,'no page errors '+errs.slice(0,2)); console.log('TOTAL pass',pass,'fail',fail); await b.close();})();
