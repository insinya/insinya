// Deep durability: the complicated parts of Insinya, fed random, messy classes. Fixed seeds, so any failure replays exactly.
//  A  grades: a random class (items, odd maximums, blanks, half points, scores stored above the maximum or below 0,
//     items for one block only, roll calls, class record totals brought in, each way of counting participation)
//     -> the official TMC class record file -> recalculated by LibreOffice with the file's own formulas -> every
//     term grade, final grade and remark must equal the app's
//  B  the students' page: the same class published, each student signs in with their code and sees exactly the
//     app's grades; a wrong code, or another student's code, opens nothing
//  C  backup: the random class backed up, then heavily damaged, then restored: every record exactly back;
//     broken backup files are refused and change nothing
//  D  stamp points storm: hundreds of random stamps, uses and deletions: balances always add up, never below 0,
//     never more used than earned, and nothing put onto an exam goes past its full marks
const {chromium}=require('playwright'); const fs=require('fs'); const http=require('http'); const {execFileSync}=require('child_process');
const D=require('../lib').W, OUT='/tmp/deep/';
const SEEDS=(process.env.SEEDS||'101,202,303').split(',').map(Number), BIG=process.env.BIG!=='0';
let fails=0, checks=0; const ok=(c,m)=>{checks++; console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const libs=async pg=>{await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
  await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/jszip/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}); if(/xlsx/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/xlsx/dist/xlsx.full.min.js'),contentType:'application/javascript'}); r.abort();});};
async function open(b,q){const pg=await b.newPage({viewport:{width:430,height:950}}); pg.__errs=[];
  pg.on('pageerror',e=>pg.__errs.push(e.message.slice(0,200))); pg.on('dialog',d=>d.accept().catch(()=>{}));
  await libs(pg); await pg.goto('file://'+D+'preview.html?'+q); await pg.waitForTimeout(1500); return pg;}

// ---------- the random class, made inside the app's test copy ----------
const GEN=([seed,combo])=>{
  window.__hold=1;   // the whole class is written as one batch, like a restore: the screen redraws once at the end
  let s=(Math.imul(seed^0x9E3779B9,0x85EBCA6B)^(seed>>>13))>>>0; const R=()=>{s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296;};
  const pick=a=>a[Math.floor(R()*a.length)], F=window.__FDB, T=window.__T, DA=window.__DATA, S=T.students(), BL=T.blocks();
  Object.keys(DA.gbi||{}).forEach(id=>F.doc('gbi/'+id).delete()); Object.keys(DA.gbs||{}).forEach(id=>F.doc('gbs/'+id).delete());
  const CS=['s','t','m'], GU=['d','b','p'];   // every way of counting participation, in turn
  const cfg={cpSrc:CS[combo%3],gpu:GU[Math.floor(combo/3)%3],stOff:R()<0.2,late:R()<0.3?'z':'',cap:R()<0.2?pick([10,20,30]):0};
  F.raw.merge('config','f',{cpSrc:cfg.cpSrc,gpu:cfg.gpu,stOff:cfg.stOff,late:cfg.late,scOff:cfg.cpSrc!=='s',cap:cfg.cap,sv:{p:1,m:1,s:1,f:1,x:1,att:1}});
  const TS={p:20261201,m:20261205,s:20261210,f:20261215}, TE={p:20261204,m:20261209,s:20261214,f:20261219};
  const MX=[1,2,5,7.5,10,12,15,20,25,30,40,50,60,75,100];
  const big=R()<0.25;   // now and then a term with every slot full
  let k=0, info={items:0,scores:0,blank:0,over:0,neg:0,half:0,oneBlock:0,ci:0,att:0};
  const score=(mx)=>{const r=R(); if(r<0.12){info.blank++; return null;} if(r<0.17)return 0; if(r<0.27)return mx;
    if(r<0.29){info.over++; return mx+pick([0.5,1,3,10]);} if(r<0.30){info.neg++; return -pick([1,2,5]);}
    const v=Math.round(mx*(0.3+R()*0.7)*2)/2; if(v%1)info.half++; return Math.min(v,mx);};
  for(const t of ['p','m','s','f']){
    const nT={q:big&&t==='m'?10:Math.floor(R()*5),a:big&&t==='m'?10:Math.floor(R()*4),j:big&&t==='m'?5:Math.floor(R()*3),e:R()<0.8?1:0,o:cfg.cpSrc==='m'?Math.floor(R()*4):0};
    if(R()<0.12){nT.q=nT.a=nT.j=0;}   // a term with no quizzes, activities or projects yet
    for(const c of ['q','a','j','e','o'])for(let i=0;i<nT[c];i++){
      const id='r'+(k++), mx=pick(MX), day=TS[t]+Math.floor(R()*(TE[t]-TS[t]+1)), b=R()<0.15?[pick(BL)]:[];
      if(b.length)info.oneBlock++; info.items++;
      F.raw.set('gbi',id,{t,c,n:({q:'Quiz',a:'Activity',j:'Project',e:'Exam',o:'Participation'})[c]+' '+(i+1),mx,day,b,ts:day*100+i,sj:'main'});
      const sc={}; S.forEach(st=>{const v=score(mx); if(v!==null){sc[st.id]=v; info.scores++;}}); F.raw.set('gbs',id,{s:sc});}
    // class record totals brought in for some terms
    for(const ci of ['o','at'])if(R()<0.25){const id='c'+(k++), mx=pick([10,15,18,20,30]); info.ci++;
      F.raw.set('gbi',id,{t,c:'o',ci,n:'Class record '+ci,mx,day:0,b:[],ts:9,sj:'main',rp:R()<0.5?1:0});
      const few=R()<0.25; if(few)info.fewCi=(info.fewCi||0)+1;   // now and then a total only a few students have (they came from another block's file)
      const sc={}; S.forEach(st=>{if(few?R()<0.1:R()<0.9)sc[st.id]=Math.round(R()*mx*2)/2;}); F.raw.set('gbs',id,{s:sc});}
  }
  // roll calls: every block, a random set of days in each term, a few students not marked
  BL.forEach(bl=>{const d={}; for(const t of ['p','m','s','f'])for(let day=TS[t];day<=TE[t];day++){if(R()<0.45)continue; const m={};
      S.filter(st=>st.blk===bl).forEach(st=>{if(R()<0.05)return; const r=R(); m[st.id]=r<0.7?'p':r<0.8?'l':r<0.95?'a':'x';}); d[day]=m; info.att++;}
    F.raw.set('att2',T.slugOf(bl),{v:2,blk:bl,d,n:{}});});
  // students who joined late, moved block mid-semester, or dropped
  if(BL.length>1||R()<0.8){const en={}, pool=S.slice().sort(()=>R()-0.5);
    const j=pool[0], jd=pick([20261203,20261206,20261208,20261211]); en[j.id]={'0':'',[jd]:j.blk}; info.late=j.name+' joined '+jd;
    if(BL.length>1){const mv=pool[1], other=BL.find(b=>b!==mv.blk), md=pick([20261206,20261211]); en[mv.id]={'0':other,[md]:mv.blk}; info.moved=mv.name+' moved '+md;}
    if(R()<0.6){const dr=pool[2], dd=pick([20261207,20261212]); en[dr.id]={'0':dr.blk,[dd]:''}; info.dropped=dr.name+' dropped '+dd;}
    F.raw.set('enrol','all',{s:en});}
  // everyone needs male/female and course & year for the class record file
  S.forEach(st=>{const r=Object.assign({},DA.roster[st.id]); delete r.id; r.sex=R()<0.5?'M':'F'; r.cy=r.cy||'BSIT-1'; F.doc('roster/'+st.id).set(r);});
  window.__hold=0; F.raw.merge('config','f',{genDone:seed});
  return {cfg,big,info};
};

// a sanity pass over every grade the app works out
const AUDIT=()=>{const T=window.__T, bad=[]; let n=0;
  T.students().forEach(s=>{['p','m','s','f'].forEach(t=>{const g=T.gradeOf(s,t); n++;
      if(g.pct!==null&&!(isFinite(g.pct)&&g.pct>=0&&g.pct<=100.0001))bad.push(s.name+' '+t+' pct '+g.pct);
      if(g.r!==null&&!(g.r>=1&&g.r<=5))bad.push(s.name+' '+t+' grade '+g.r);
      Object.entries(g.c||{}).forEach(([k,c])=>{if(!c)return; if(!isFinite(c.got)||!isFinite(c.max)||c.got<0||c.got>c.max+1e-9)bad.push(s.name+' '+t+' '+k+' '+c.got+'/'+c.max);});});
    const f=T.finalOf(s); if(f.v!==null&&!(f.v>=1&&f.v<=5))bad.push(s.name+' final '+f.v);});
  return {n,bad};};

async function recordFile(pg,dir,tag){
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="classes"]'); await pg.waitForTimeout(300);
  const RI={ins:'Test Teacher',dep:'College of Computer Studies',head:'College Head',reg:'Registrar',sem:'1st Semester',ay:'2026-2027'};
  for(const k in RI)await pg.fill('#ri_'+k,RI[k]); await pg.click('#risave'); await pg.waitForTimeout(150);
  for(const c of await pg.evaluate(()=>window.__T.recClasses().map(c=>c.key))){
    const v={code:'IT 101',desc:'Introduction to Computing',units:'3',room:'Rm 1',t1:'08:00',t2:'09:00'};
    for(const f in v)await pg.fill(`[data-ci="${c}|${f}"]`,v[f]).catch(()=>{});
    for(const dd of ['1','3'])await pg.click(`[data-cidw="${c}|${dd}"]`).catch(()=>{}); await pg.click(`[data-cisave="${c}"]`).catch(()=>{}); await pg.waitForTimeout(60);}
  await pg.setInputFiles('#tplf',D+'tpl_blank.xlsx');
  for(let i=0;i<80&&!/Stored: /.test(await pg.textContent('#app'));i++)await pg.waitForTimeout(250);
  await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="recs"]'); await pg.waitForTimeout(300);
  await pg.evaluate(()=>{window.__b64=null; window.__bins=[];}); await pg.click('#recx');
  for(let i=0;i<400&&!(await pg.evaluate(()=>window.__b64))&&!/Fix these|cannot|could not|too/i.test(await pg.textContent('#recmsg').catch(()=>''));i++)await pg.waitForTimeout(250);
  const msg=(await pg.textContent('#recmsg').catch(()=>''))||''; const b64=await pg.evaluate(()=>window.__b64);
  if(!b64)return {msg,file:null};
  await pg.waitForTimeout(1500);   // a big class is split over several files: wait for the last one
  const bins=await pg.evaluate(()=>window.__bins||[]), file=bins.map((x,i)=>{const f=dir+'record-'+(i+1)+'.xlsx'; fs.writeFileSync(f,Buffer.from(x.b64,'base64')); return f;});
  const app=await pg.evaluate(()=>{const T=window.__T, rn=T.recNotes?T.recNotes(T.recClasses()):{diff:[],blank:[]};
    return T.recClasses().map(c=>({b:c.b,rows:['M','F'].map(x=>c.st.filter(s=>s.sex===x).map(s=>({n:T.nmParts(s.name),g:T.gsRow(s,c.sj),
      sh:T.recSheetTerm?['p','m','s','f'].map(t=>T.recSheetTerm(s,t,c.b,c.sj)):null,note:(rn.diff.find(d=>d.n===s.name&&d.b===(c.b||'No block'))||{}).t||null})))}));});
  fs.writeFileSync(dir+'app.json',JSON.stringify(app));
  return {msg,file,app};
}

async function studentsPage(b,pg,dir,tag,R){
  await pg.evaluate(()=>{window.__files={}; window.__T.exportCodes();});
  for(let i=0;i<80&&!(await pg.evaluate(()=>window.__files&&window.__files['student-codes.csv']));i++)await pg.waitForTimeout(250);
  const csv=await pg.evaluate(()=>window.__files['student-codes.csv']);
  await pg.evaluate(()=>{window.__b64=null; window.__T.exportStudents(false);});
  for(let i=0;i<600&&!(await pg.evaluate(()=>window.__b64));i++)await pg.waitForTimeout(250);
  const JSZip=require(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'); const z=await JSZip.loadAsync(Buffer.from(await pg.evaluate(()=>window.__b64),'base64'));
  const docs={}; for(const n of Object.keys(z.files)){const t=await z.file(n).async('string'); if(n==='student-data.json')docs.manifest=t; const m=n.match(/^data-(\d+)\.json$/); if(m)docs['d'+m[1]]=t;}
  docs.page=JSON.stringify(await pg.evaluate(()=>window.__T.lookupHtml()));
  const loader=await pg.evaluate(()=>window.__T.loaderHtml());
  // a term appears on the page once it has a quiz, activity, project or exam for the student (by design); then its grade must be the app's
  const exp=await pg.evaluate(()=>{const T=window.__T, o={}; T.students().forEach(s=>{o[s.sch]={name:s.name,t:{}}; ['p','m','s','f'].forEach(t=>{const g=T.gradeOf(s,t);
    const work=['q','a','j','e','o'].some(c=>T.gbItemsS(s,t,c).length>0); o[s.sch].t[t]={pct:work?g.pct:null,full:g.full,r:g.pct===null?null:T.fmtR(g.r),work};});}); return o;});
  const codes=csv.trim().split('\n').slice(1).map(l=>{const m=l.match(/^([^,]*),"?(.*?)"?,([^,]*),([^,]*)$/); return {sch:m[1],name:m[2],code:m[4]};});
  const srv=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'}); r.end(loader);}).listen(0); const P=srv.address().port;
  const sp=await b.newPage({viewport:{width:390,height:900}}); const errs=[]; sp.on('pageerror',e=>errs.push(e.message));
  await sp.route(/fonts\.g/,r=>r.abort());
  await sp.route(/firestore\.googleapis\.com/,r=>{const id=(r.request().url().match(/documents\/pub\/([^?]+)/)||[])[1]; const body=docs[id]; r.fulfill({status:body?200:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:body?JSON.stringify({fields:{j:{stringValue:body}}}):'{}'});});
  const TN={p:'Prelim',m:'Midterm',s:'Semi-final',f:'Final'};
  const signIn=async(sch,code,first)=>{await sp.goto('http://localhost:'+P+'/'); await sp.waitForTimeout(600);
    await sp.fill('#sid',sch); await sp.fill('#cd',code); await sp.fill('#nmi',first); await sp.click('#go');
    for(let i=0;i<60&&await sp.evaluate(()=>document.getElementById('res').hidden&&document.getElementById('err').hidden);i++)await sp.waitForTimeout(200);
    return sp.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true); const terms={};
      [...document.querySelectorAll('#sc details.per')].forEach(d=>{terms[d.querySelector('summary').firstChild.textContent.trim()]=(d.querySelector('summary .chip')||{}).textContent||'';});
      return {ok:!document.getElementById('res').hidden,err:document.getElementById('err').hidden?'':document.getElementById('err').textContent,terms,text:document.getElementById('res').innerText||''};});};
  const pickN=codes.slice().sort(()=>R()-0.5).slice(0,5); let seen=0, wrong=[];
  for(const c of pickN){const V=await signIn(c.sch,c.code,c.name.split(', ')[1]||''); if(!V.ok){wrong.push(c.name+': could not sign in ('+V.err.slice(0,60)+')'); continue;} seen++;
    const ex=exp[c.sch]; if(!V.text.includes(ex.name.split(',')[0]))wrong.push(c.name+': page shows another name');
    for(const t of ['p','m','s','f']){const x=ex.t[t], chip=V.terms[TN[t]]; if(!x.work&&chip!==undefined)wrong.push(c.name+' '+TN[t]+': shown with no work yet'); if(x.pct===null)continue;
      const want=x.full?'Score '+x.pct+'% · Grade '+x.r:'Score '+x.pct+'% so far'; if(!chip||!chip.startsWith(want))wrong.push(c.name+' '+TN[t]+': page "'+chip+'", app "'+want+'"');}}
  ok(seen===pickN.length&&!wrong.length,tag+'students\' page: '+seen+' students signed in and each sees exactly the app\'s term grades'+(wrong.length?' — '+wrong.slice(0,3).join(' | '):''));
  // a wrong code, and another student's code, open nothing
  const a=pickN[0], o=pickN[1], flip=a.code.slice(0,-1)+(a.code.slice(-1)==='A'?'B':'A');
  const w1=await signIn(a.sch,flip,a.name.split(', ')[1]||''), w2=await signIn(a.sch,o.code,a.name.split(', ')[1]||'');
  ok(!w1.ok&&!w2.ok&&!w1.text.includes(o.name.split(',')[0]),tag+'students\' page: a code one letter off, and another student\'s code, open nothing');
  ok(!errs.length,tag+'students\' page: no script errors'+(errs.length?' — '+errs[0]:''));
  srv.close(); await sp.close();
}

const COLS=['roster','awd','gbi','gbs','att2','config','imports'];
const snap=pg=>pg.evaluate(C=>{const o={}; C.forEach(c=>{const x=window.__DATA[c]||{}; o[c]=JSON.stringify(Object.keys(x).sort().reduce((a,k)=>(a[k]=x[k],a),{}));}); return o;},COLS);
async function backup(pg,tag,R){
  await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(300);
  const before=await snap(pg);
  await pg.evaluate(()=>{window.__b64=null; window.__name='';}); await pg.click('#bkdl'); for(let i=0;i<40&&!(await pg.evaluate(()=>window.__b64));i++)await pg.waitForTimeout(250);
  const name=await pg.evaluate(()=>window.__name||'backup.json'), json=Buffer.from((await pg.evaluate(()=>window.__b64))||'','base64').toString('utf8');
  // heavy damage: students deleted, scores changed, an item deleted, roll calls wiped, stamps added
  await pg.evaluate(seed=>{let s=seed; const R=()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;};
    const F=window.__FDB, DA=window.__DATA, ids=Object.keys(DA.roster), it=Object.keys(DA.gbs);
    for(let i=0;i<4;i++)F.doc('roster/'+ids[Math.floor(R()*ids.length)]).delete();
    for(let i=0;i<30;i++){const g=it[Math.floor(R()*it.length)]; F.raw.merge('gbs',g,{s:{[ids[Math.floor(R()*ids.length)]]:Math.round(R()*9)}});}
    if(it.length)F.doc('gbi/'+it[0]).delete(); Object.keys(DA.att2||{}).forEach(k=>F.doc('att2/'+k).delete());
    window.__T.award(ids[1],2);},Math.floor(R()*1e6));
  await pg.waitForTimeout(500);
  const damaged=await snap(pg); ok(COLS.some(c=>damaged[c]!==before[c]),tag+'backup: the class was damaged after the backup');
  // broken files first: each must be refused with nothing changed
  const broken=[['cut short',json.slice(0,Math.floor(json.length/2))],['empty',''],['students turned into text',JSON.stringify(Object.assign(JSON.parse(json),{c:Object.assign({},JSON.parse(json).c,{roster:'oops'})}))],
    ['another app\'s file',JSON.stringify({app:'other',c:{}})]];
  const refused=[];
  for(const [what,body] of broken){await pg.setInputFiles('#bkfile',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(body)}); await pg.waitForTimeout(500);
    let go=await pg.$('#bkgo'); if(go){await go.click(); await pg.waitForTimeout(400); if(await pg.$('#bkgo'))await pg.click('#bkgo'); await pg.waitForTimeout(800);}
    const now=await snap(pg); if(COLS.every(c=>now[c]===damaged[c]))refused.push(what); else {console.log('   changed by "'+what+'":',COLS.filter(c=>now[c]!==damaged[c]).join(','));}
    await pg.click('.tabs [data-tab="@care"]'); await pg.click('.subtabs [data-tab="backup"]'); await pg.waitForTimeout(200);}
  ok(refused.length===broken.length,tag+'backup: broken files change nothing ('+refused.join(', ')+')');
  await pg.setInputFiles('#bkfile',{name,mimeType:'application/json',buffer:Buffer.from(json)}); await pg.waitForTimeout(600);
  await pg.click('#bkgo'); await pg.waitForTimeout(400); if(await pg.$('#bkgo'))await pg.click('#bkgo');
  for(let i=0;i<60&&!/Backup restored/.test(await pg.textContent('#toast'));i++)await pg.waitForTimeout(250);
  await pg.waitForTimeout(400);
  const after=await snap(pg), diff=COLS.filter(c=>c!=='config'&&after[c]!==before[c]);
  ok(/Backup restored/.test(await pg.textContent('#toast'))&&!diff.length,tag+'backup: restored, and every student, score, item, roll call and stamp is exactly back'+(diff.length?' — differs: '+diff.join(','):''));
}

async function storm(pg,tag,seed){
  const r=await pg.evaluate(async seed=>{let s=seed; const R=()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;};
    const T=window.__T, F=window.__FDB, S=T.students(), bad=[]; let given=0, used=0, refused=0, dels=0;
    const wait=ms=>new Promise(r=>setTimeout(r,ms));
    const ids=()=>{const o=[]; Object.entries(window.__DATA.awd||{}).forEach(([d,x])=>Object.entries((x||{}).e||{}).forEach(([id,e])=>o.push(Object.assign({id},e)))); return o;};
    for(let i=0;i<260;i++){const st=S[Math.floor(R()*S.length)], r=R();
      if(r<0.55){T.award(st.id,1+Math.floor(R()*5)); given++;}
      else if(r<0.85&&T.suUse){const x=T.totalsX()[st.id], av=T.overall(st,x.sum,x.used), amt=Math.max(1,Math.round(R()*(av+3)));
        const c=T.suUse(st.id,amt,R()<0.4); if(c&&c.ok){used++; if(amt>av+1e-9)bad.push('used '+amt+' with only '+av+' available');} else refused++;}
      else {const l=ids().filter(e=>!e.adj); if(l.length){T.awDel(l[Math.floor(R()*l.length)].id); dels++;}}
      if(i%20===19)await wait(30);}
    await wait(400);
    const tot=T.totalsX(), all=ids();
    S.forEach(st=>{let sum=0,u=0; all.forEach(e=>{if(e.sid!==st.id)return; if(e.adj)u+=Math.abs(e.pts); else sum+=e.pts;});
      const x=tot[st.id]; if(Math.abs(x.sum-(sum+(x.ks||0)))>1e-6||Math.abs(x.used-(u+(x.ku||0)))>1e-6)bad.push(st.name+': totals '+x.sum+'/'+x.used+' vs records '+sum+'/'+u);
      const o=T.overall(st,x.sum,x.used); if(!(o>=0)||!isFinite(o))bad.push(st.name+': balance '+o);
      ['p','m','s','f'].forEach(t=>{const g=T.gradeOf(st,t), e=g.c&&g.c.e; if(e&&e.max>0&&e.got>e.max+1e-9)bad.push(st.name+' '+t+': exam '+e.got+' of '+e.max+' after stamps');});});
    return {given,used,refused,dels,bad:bad.slice(0,5),nbad:bad.length};},seed);
  ok(r.nbad===0,tag+'stamp storm ('+r.given+' stamps, '+r.used+' uses, '+r.refused+' refused, '+r.dels+' deleted): balances add up, never below 0, never more used than available, no exam past full marks'+(r.nbad?' — '+r.bad.join(' | '):''));
}

(async()=>{const b=await chromium.launch(); fs.mkdirSync(OUT,{recursive:true});
const runs=process.env.BIGONLY?[]:SEEDS.map(s=>[s,'terms&gb']); const COMBO0=Number(process.env.COMBO||0); if(BIG||process.env.BIGONLY)runs.push([SEEDS[0]+7,'terms&gb&big']);
for(const [seed,q] of runs){
  const big=/big/.test(q), tag=(big?'321 students, ':'')+'seed '+seed+': ', dir=OUT+seed+(big?'b':'')+'/'; fs.rmSync(dir,{recursive:true,force:true}); fs.mkdirSync(dir,{recursive:true});
  let rs=seed; const R=()=>{rs=(rs*1103515245+12345)&0x7fffffff; return rs/0x7fffffff;};
  const pg=await open(b,q);
  const g=await pg.evaluate(GEN,[seed,COMBO0+runs.findIndex(x=>x[0]===seed&&x[1]===q)]); await pg.waitForTimeout(800);
  console.log('   '+tag+JSON.stringify(g));
  // A
  const a=await pg.evaluate(AUDIT);
  ok(!a.bad.length,tag+'all '+a.n+' term grades are real numbers between 1 and 5, every part within its maximum'+(a.bad.length?' — '+a.bad.slice(0,3).join(' | '):''));
  for(const k of ['@totalsg','scores','home']){await pg.click('.tabs [data-tab="'+k+'"]'); await pg.waitForTimeout(200);}
  const t=await pg.evaluate(()=>document.body.innerText); const m=t.match(/.{0,30}(\bNaN\b|\bundefined\b|\[object Object\]|Infinity).{0,30}/);
  ok(!m,tag+'no broken numbers on the Totals, Scores and Home screens'+(m?' — '+m[0]:''));
  const rec=await recordFile(pg,dir,tag);
  if(!rec.file)ok(big&&/\w/.test(rec.msg),tag+'class record file: '+(big?'a clear message when it cannot be made: ':'made: ')+rec.msg.slice(0,140));
  else {
    ok(/Checked: all \d+ names and scores read back exactly/.test(rec.msg),tag+'class record file'+(rec.file.length>1?'s ('+rec.file.length+')':'')+' made and read back by the app ('+rec.msg.replace(/\s+/g,' ').slice(0,90)+')');
    const out=JSON.parse(execFileSync('python3',[__dirname+'/wbcheck.py',dir+'app.json',dir+'calc'].concat(rec.file),{timeout:900000}).toString().trim().split('\n').pop());
    ok(out.nbad===0&&out.cells>50,tag+'official file recalculated by LibreOffice: '+out.cells+' grade cells; each equals Insinya\'s grade, or Insinya names it to correct by hand with the file\'s value'+(out.named?' ('+out.named+' named)':'')+(out.nbad?' — '+out.nbad+' differ: '+out.bad.slice(0,4).join(' | '):''));
    if(out.shn!==null)ok(out.shbad.length===0,tag+'Insinya\'s own forecast of the file\'s grades equals LibreOffice for all '+out.shn+' term grades'+(out.shbad.length?' — '+out.shbad.slice(0,3).join(' | '):''));
    ok(out.nerr===0,tag+'no formula errors (#DIV/0!, #VALUE! ...) on the grade sheets'+(out.nerr?' — '+out.errs.join(' '):''));
  }
  if(!big){
    // B
    await studentsPage(b,pg,dir,tag,R);
    // C
    await backup(pg,tag,R);
    // D
    await storm(pg,tag,seed);
  }
  ok(!pg.__errs.length,tag+'no script errors in the app'+(pg.__errs.length?' — '+[...new Set(pg.__errs)].slice(0,3).join(' | '):''));
  await pg.close();
}
await b.close(); console.log('checks',checks); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
