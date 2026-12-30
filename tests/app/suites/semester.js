// A full semester for 321 students: 18 weeks of roll calls (3 a week, every block), 40 score sheets with every
// student scored, 2,000 stamps, uses and a full log. Then: no stored record comes near Firebase's 1 MB limit,
// every screen still opens quickly, publishing and the backup still work and stay within their limits.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1280,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('dialog',d=>d.accept().catch(()=>{}));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); r.abort();});
const g0=Date.now(); await pg.goto('file://'+D+'preview.html?gb&big',{timeout:180000}); console.log('   page load: '+((Date.now()-g0)/1000).toFixed(1)+' s'); await pg.waitForTimeout(2000);
const t0=Date.now();
const info=await pg.evaluate(()=>{
  window.__hold=1;
  let s=12345; const R=()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;};
  const F=window.__FDB, T=window.__T, S=T.students(), BL=T.blocks();
  F.raw.merge('config','f',{terms:{p:20260824,m:20260921,s:20261026,f:20261123}});
  // school days: Mon, Wed, Fri from 24 Aug to 23 Dec 2026 (18 weeks)
  const days=[]; for(let d=new Date(2026,7,24); d<=new Date(2026,11,23); d.setDate(d.getDate()+1)){const w=d.getDay(); if(w===1||w===3||w===5)days.push(d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate());}
  BL.forEach(bl=>{const dd={}; days.forEach(day=>{const m={}; S.filter(x=>x.blk===bl).forEach(x=>{const r=R(); m[x.id]=r<0.8?'p':r<0.88?'l':r<0.95?'a':'x';}); dd[day]=m;}); F.raw.set('att2',T.slugOf(bl),{v:2,blk:bl,d:dd,n:{},mig:1});});
  const TS=['p','m','s','f'], C=['q','q','q','a','a','a','j','e','o','q']; let k=0;
  TS.forEach((t,ti)=>{for(let i=0;i<10;i++){const id='sem'+(k++), mx=[10,20,25,50,100][i%5]; const day=days[Math.min(days.length-1,ti*13+i)];
    F.raw.set('gbi',id,{t,c:C[i],n:'Item '+k,mx,day,b:[],ts:day*100+i,sj:'main'}); const sc={}; S.forEach(x=>{sc[x.id]=Math.round(R()*mx*2)/2;}); F.raw.set('gbs',id,{s:sc});}});
  // a semester's card scans: one per student per school day they were present, in day records
  return {days:days.length,students:S.length,blocks:BL.length,items:k};
});
// 2,000 stamps and 300 uses, through the app itself
await pg.evaluate(()=>{const T=window.__T, S=T.students(); let s=7; const R=()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;};
  for(let i=0;i<2000;i++)T.award(S[Math.floor(R()*S.length)].id,1+Math.floor(R()*3));
  for(let i=0;i<300;i++){const st=S[Math.floor(R()*S.length)]; const x=T.totalsX()[st.id]; const av=T.overall(st,x.sum,x.used); if(av>=1&&T.suUse)T.suUse(st.id,1,false);}
  window.__hold=0; window.__FDB.raw.merge('config','f',{semDone:1});});
await pg.waitForTimeout(1500);
console.log('   built a semester:',JSON.stringify(info),'in',((Date.now()-t0)/1000).toFixed(0)+' s');
// 1 every stored record, measured
const sizes=await pg.evaluate(()=>{const D=window.__DATA, out=[]; Object.keys(D).forEach(c=>{const x=D[c]; if(!x||typeof x!=='object')return; Object.keys(x).forEach(id=>{const v=x[id]; if(v&&typeof v==='object')out.push([c+'/'+id,JSON.stringify(v).length]);});}); out.sort((a,b)=>b[1]-a[1]); return out.slice(0,6);});
console.log('   largest records:',sizes.map(x=>x[0]+' '+Math.round(x[1]/1024)+' KB').join(', '));
ok(sizes[0][1]<700000,'the largest stored record is '+Math.round(sizes[0][1]/1024)+' KB, well under Firebase\'s 1 MB limit ('+sizes[0][0]+')');
// 2 every screen, timed
const times=[]; for(const k of ['home','award','roll','scan','scores','@totalsg','@setup','@care']){const a=Date.now(); await pg.click('.tabs [data-tab="'+k+'"]',{timeout:60000}); await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)))); times.push([k,Date.now()-a]);}
const slow=times.filter(x=>x[1]>2000);
ok(!slow.length,'with a full semester every screen opens in under 2 seconds ('+times.map(x=>x[0].replace('@','')+' '+(x[1]/1000).toFixed(1)+'s').join(', ')+')');
const g=await pg.evaluate(()=>{const a=performance.now(); const T=window.__T; T.students().forEach(s=>['p','m','s','f'].forEach(t=>T.gradeOf(s,t))); return performance.now()-a;});
ok(g<5000,'all 1,284 term grades worked out in '+(g/1000).toFixed(2)+' s');
const bad=(await pg.evaluate(()=>document.body.innerText)).match(/.{0,30}(\bNaN\b|\bundefined\b|\[object Object\]|Infinity).{0,30}/);
ok(!bad,'no broken numbers on screen'+(bad?' — '+bad[0]:''));
// 3 publishing: every data file under the 900 KB cap, and the time it takes
await pg.evaluate(()=>{window.__SH=[]; const user={email:window.__T.pubState().email}; const apps={};
  function fsF(){return {collection:()=>({doc:(id)=>({id,set:(o)=>{window.__SH.push([id,JSON.stringify(o).length]); return Promise.resolve();}})}),batch:()=>{const ops=[]; return {set:(d,o)=>ops.push([d.id,JSON.stringify(o).length]),delete(){},commit:()=>{window.__SH.push(...ops); return Promise.resolve();}};}};}
  window.firebase={app:n=>{if(!apps[n])throw 0;return apps[n];},initializeApp:(c,n)=>apps[n]={auth:()=>({onAuthStateChanged:cb=>{setTimeout(()=>cb(user),0);return()=>{};},signInWithPopup:()=>Promise.resolve({user})}),firestore:fsF},auth:{GoogleAuthProvider:function(){}}};});
const p0=Date.now(); await pg.evaluate(()=>window.__export(true,true)); await pg.waitForTimeout(300); for(let i=0;i<600&&(await pg.evaluate(()=>window.__T.pubState().busy));i++)await pg.waitForTimeout(250);
const sh=await pg.evaluate(()=>window.__SH); const big=sh.reduce((m,x)=>Math.max(m,x[1]),0);
ok(sh.length>2&&big<900000,'publishing writes '+sh.length+' files, the largest '+Math.round(big/1024)+' KB (limit 900 KB), in '+((Date.now()-p0)/1000).toFixed(0)+' s including every student\'s first key');
// 4 the backup file
await pg.evaluate(()=>{window.__b64=null;}); await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
const b0=Date.now(); await pg.click('#bkdl'); for(let i=0;i<120&&!(await pg.evaluate(()=>window.__b64));i++)await pg.waitForTimeout(250);
const bs=await pg.evaluate(()=>window.__b64?Math.round(window.__b64.length*0.75):0);
ok(bs>100000,'a backup of the whole semester downloads: '+(bs/1048576).toFixed(1)+' MB in '+((Date.now()-b0)/1000).toFixed(1)+' s');
ok(!errs.length,'no script errors'+(errs.length?' — '+[...new Set(errs)].slice(0,2).join(' | '):''));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
