const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.route('**/jszip.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
await pg.route('**/xlsx.full.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}));
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
await pg.evaluate(()=>{const F=window.__FDB, R=window.__T.roster(); let k=0;
  const d1={}; Object.keys(R).forEach((sid,i)=>{if(R[sid].blk==='BSIT 1A')d1[sid]=['p','l','a','x'][i%4];}); F.raw.merge('att2','bsit-1a',{d:{'20261216':d1}});
  const d2={}; Object.keys(R).forEach((sid,i)=>{if(R[sid].blk==='BSIT 1B')d2[sid]=['p','p','l','a'][i%4];}); F.raw.merge('att2','bsit-1b',{d:{'20261216':d2,'20261211':d2,'20261207':d2}});
  const add=(t,c,n,mx,day)=>{const id='z'+(k++); F.raw.set('gbi',id,{t,c,n,mx,day,b:[],ts:day}); const s={}; Object.keys(R).forEach((sid,i)=>{if(i%11===5)return; s[sid]=Math.round(mx*(0.45+((i*13+mx+k)%55)/100)*2)/2;}); F.raw.set('gbs',id,{s});};
  for(const t of ['m','s','f']){const dd={m:20261206,s:20261211,f:20261216}[t]; if(t!=='m')add(t,'q','Quiz 1',30,dd); add(t,'a','Activity 1',40,dd); add(t,'j','Project 1',50,dd); add(t,'e',t+' exam',70,dd);}
  Object.keys(R).forEach((sid,i)=>{const r=Object.assign({},R[sid]); if(i!==7)r.sex=i%3===0?'F':'M'; F.doc('roster/'+sid).set(r);});
});
await pg.waitForTimeout(200);
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="recs"]'); await pg.waitForTimeout(200);
ok(/no male\/female set/.test(await pg.textContent('#app')),'missing male/female is reported');
await pg.click('#recx'); await pg.waitForTimeout(200); ok(/Fix these first/.test(await pg.textContent('#recmsg')),'download refused until fixed');
// fix it in the block's student list
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="classes"]'); await pg.waitForTimeout(200);
const k1=await pg.evaluate(()=>window.__T.recClasses()[0].key);
await pg.click(`[data-recopen="${k1}"]`); await pg.waitForTimeout(100);
const s7=await pg.evaluate(()=>window.__T.students()[7].id);
await pg.click(`[data-sx="${s7}|M"]`); await pg.waitForTimeout(100);
await pg.fill('#cyall','BSIT-1'); await pg.click(`[data-cyall="${k1}"]`); await pg.waitForTimeout(100);
await pg.fill(`[data-mi="${s7}"]`,'R.'); await pg.dispatchEvent(`[data-mi="${s7}"]`,'change');
ok(!/no male\/female set/.test(await pg.textContent('#app')),'set from the list');
// signatures and class details
const RI={ins:'Test Teacher',dep:'College of Computer Studies',head:'Sample Head',reg:'Sample Registrar',sem:'1st Semester',ay:'2026-2027'};
for(const k in RI)await pg.fill('#ri_'+k,RI[k]); await pg.click('#risave'); await pg.waitForTimeout(100);
for(const c of await pg.evaluate(()=>window.__T.recClasses().map(c=>c.key))){
  const v={code:'CMC',desc:'Introduction to Computing',units:'3',room:'Rm '+c.slice(-2),t1:'08:00',t2:'09:00'};
  for(const f in v)await pg.fill(`[data-ci="${c}|${f}"]`,v[f]); for(const dd of ['1','3','5'])await pg.click(`[data-cidw="${c}|${dd}"]`); await pg.click(`[data-cisave="${c}"]`); await pg.waitForTimeout(80);}
// store the official file and download (both in Totals > Records)
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="classes"]'); await pg.waitForTimeout(200);
await pg.setInputFiles('#tplf',D+'tpl_blank.xlsx');
for(let i=0;i<60&&!/Stored: /.test(await pg.textContent('#app'));i++)await pg.waitForTimeout(250);
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="recs"]'); await pg.waitForTimeout(200);
await pg.evaluate(()=>{const F=window.__FDB; F.raw.merge('config','f',{cpSrc:'m'}); F.raw.merge('gbi','po1',{t:'p',c:'o',sj:'main',n:'Recitation',mx:20,day:0,b:[],ts:1}); const sc={}; window.__T.students().forEach((x,i)=>sc[x.id]=10+(i%10)); F.raw.merge('gbs','po1',{s:sc});}); await pg.waitForTimeout(500);
const want=await pg.evaluate(()=>{const T=window.__T; const c=T.recClasses()[0]; const s=c.st.filter(x=>x.sex==='M')[0]||c.st[0]; return {id:s.id,v:T.gbScore('po1',s.id),name:s.name};});
await pg.evaluate(()=>{window.__b64=null;}); await pg.click('#recx');
for(let i=0;i<120&&!(await pg.evaluate(()=>window.__b64));i++)await pg.waitForTimeout(250);
const msg=await pg.textContent('#recmsg'); console.log('   ',msg);
ok(/Checked: all \d+ names and scores read back exactly/.test(msg),'file read back and matched');
fs.writeFileSync(D+'gs31_out.xlsx',Buffer.from(await pg.evaluate(()=>window.__b64),'base64'));
/*X*/const app0=await pg.evaluate(()=>{const T=window.__T; return T.recClasses().map(c=>({b:c.b,rows:['M','F'].map(x=>c.st.filter(s=>s.sex===x).map(s=>({n:T.nmParts(s.name),mi:s.mi,cy:s.cy,g:T.gsRow(s,c.sj)})))}));});
const wbx=require('../lib').XLSX.read(fs.readFileSync(D+'gs31_out.xlsx')); const sh=wbx.Sheets[wbx.SheetNames.find(n=>/BLK1A/.test(n)&&!/^GS/.test(n))];
const colOf=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;};
let found=null; for(let c=20;c<45;c++){const cc=sh[require('../lib').XLSX.utils.encode_cell({r:7,c})]; if(cc&&cc.v===20){found=c;break;}}
console.log('PART max cell col',found===null?'none':require('../lib').XLSX.utils.encode_col(found));
let hit=false; for(let r=9;r<60;r++){const b=sh['B'+(r+1)]; if(b&&want.name.startsWith(b.v)){const v=sh[require('../lib').XLSX.utils.encode_cell({r,c:found})]; console.log('PART row',r+1,'value',v&&v.v,'want',want.v); hit=v&&v.v===want.v; break;}}
console.log(hit?'PASS own participation score written to the class record':'FAIL own participation score not in the class record');
await b.close(); })();