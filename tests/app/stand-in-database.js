
setTimeout(function(){window.__export=exportStudents; window.__T={tab:function(){return tab;},y93:{door:function(){return DOOR?JSON.parse(JSON.stringify({b:DOOR.b,log:DOOR.log,card:DOOR.card,tip:DOOR.tip,paused:DOOR.paused,ch:DOOR.ch})):null;},mode:function(){return SC.mode;},caps:function(){return SC.caps;}},y76:{sj:function(){return sjCur();},sch:function(){return JSON.parse(JSON.stringify(schToday0()));},attDay:function(b,d){return JSON.parse(JSON.stringify((((attSum[slugOf(b)]||{}).d)||{})[String(d)]||{}));},attDays:function(b){return Object.keys(((attSum[slugOf(b)]||{}).d)||{});},scans:function(){return JSON.parse(JSON.stringify(scanDocs));},res:function(){var r=document.getElementById('scres'); return r?r.textContent:'';},blkOn:function(id,d){var s=roster[id]; return blkOnId(id,s&&s.blk,d);}},y75:{rev:function(){var R=OMS.rev; if(!R)return null; return {idd:R.r.idd,sid:R.sid||'',why:(R.who||{}).why||'',other:(R.who||{}).other||'',set:R.set||'',fl:(R.fl||[]).map(function(f){return typeof f==='object'?f.i:f;}),bl:(R.bl||[]).map(function(f){return typeof f==='object'?f.i:f;}),ans:R.ans.join(''),prev:!!R.prev,dupe:!!R.dupe,setFl:!!R.r.setFl};},qzKeysFrom:function(q,ok,k){return qzKeysFrom(q,ok,k);},iaData:function(id,blk,set){var b0=iaBlk,s0=iaSet; iaBlk=blk||''; iaSet=set||'A'; try{return JSON.parse(JSON.stringify(iaData(Object.assign({id:id},GB.items[id]))));}finally{iaBlk=b0; iaSet=s0;}},omRescore:function(id){return omRescore(Object.assign({id:id},GB.items[id]));},gbScore:function(id,sid){return gbScore(id,sid);},omsLog:function(){return (OMS.log||[]).length;},omp:function(){return JSON.parse(JSON.stringify(OMP));},gbOpen:function(){return gbOpen;}},y74:{db:function(){return db;},rt:function(n){var t=performance.now(); for(var i=0;i<n;i++){fresh(); render();} return (performance.now()-t)/n;},scanKeys:function(){return Object.keys(scanDocs).sort().map(function(k){return [k,!!scanDocs[k].x];});},scClear:function(a){scClear(a);},trash:function(){return TRASH.map(function(g){return {gid:g.gid,n:(g.docs||[]).reduce(function(a,d){return a+d.recs.length;},0)};});},trashRestore:function(g){trashRestore(g);},doUndo:function(k){doUndo(k);},noMerge:function(){impMerge=false;},HELP:function(){return HELP;},helpPickImg:function(f){helpPickImg(f);}},setHA:function(v){HELP_ADMIN=v;},hgChecks:typeof hgChecks==='undefined'?null:hgChecks,HG:typeof HG==='undefined'?null:HG,stShort:typeof stShort==='undefined'?null:stShort,stBonusItem:typeof stBonusItem==='undefined'?function(){return 0;}:stBonusItem,lateZero:typeof lateZero==='undefined'?null:lateZero,stLost:typeof stLost==='undefined'?null:stLost,suUse:typeof stUseCheck==='undefined'?null:function(id,amt,rw){var c=stUseCheck(id,amt,rw); if(!c.ok)return c; stUseSave(id,c,rw,'test'); return c;},lkHist:lkHist,gbPub:gbPub,setRoster:setRoster,render:render,cfg:function(){return config;},rcClear:function(){rc=null;},lkCodes:lkCodes,clsSort:typeof clsSort!=='undefined'?clsSort:null,viewL:function(){return view();},snapAutoAgain:function(){snapTried=false; snapAuto();},award:award,blockDays:blockDays,loadGrades:loadGrades,pvGet:function(){return pv;},absWarn:absWarn,attScore:attScore,attDaysS:attDaysS,clsDays:clsDays,attOf:attOf,gbCarry:gbCarry,fmtR:fmtR,termOf:termOf,attListS:attListS,lkPart:lkPart,cpSrc:cpSrc,stampsOn:stampsOn,totalsX:totals,overall:overall,slugOf:slugOf,scAttFinish:scAttFinish,blocks:blocks,blkOnId:blkOnId,lkReady:lkReady,lkFail:lkFail,cfgDel:function(k){delete config[k];delete cfgF[k];},cfg:function(){return config;},gradeOf:gradeOf,finalOf:finalOf,trans:trans,xr1:xr1,students:students,roster:function(){return roster;},att:function(){return attSum;},DATA:function(){return window.__DATA;},GB:GB,cfg:function(){return config;},setT:function(t){curT=t;render();},ptsIn:ptsIn,partOf:partOf,attOf:attOf,gbItems:gbItems,gbPub:gbPub,lkBody:lkBody,totals:totals,scHandle:scHandle,gbKey:gbKey,subjects:subjects,imp:function(){return imp;},stAnswer:stAnswer,omRead:omRead,omCorners:omCorners,omGray:omGray,omLayout:omLayout,omSheetSvg:omSheetSvg,omScore:omScore,omGot:omGot,OMS:OMS,omSave:omSave,attDaysS:attDaysS,clsDays:clsDays,gbItemsS:gbItemsS,blkOn:blkOn,ENR:function(){return ENR;},cuMissing:cuMissing,gsRow:gsRow,pubState:function(){return {pubApp:typeof pubApp!=='undefined'&&!!pubApp,apT:typeof apT!=='undefined'&&apT!==null,busy:busy,apFail:typeof apFail!=='undefined'?apFail:null,ch:typeof pubChanges==='function'?pubChanges():null,on:typeof apOn==='function'?apOn():null,ready:typeof pubReady==='function'?pubReady():null,pub:config.pub||0,email:FB_EMAIL,pid:PUB_CONFIG.projectId,online:navigator.onLine,due:typeof apDue!=='undefined'?apDue:null,now:Date.now()};},recNotes:typeof recNotes!=='undefined'?recNotes:null,recSheetTerm:typeof recSheetTerm!=='undefined'?recSheetTerm:null,gsHtml:gsHtml,recClasses:recClasses,nmParts:nmParts,lookupHtml:lookupHtml,loaderHtml:loaderHtml,exportCodes:exportCodes,exportStudents:exportStudents,qzRead:typeof qzRead!=='undefined'?qzRead:null,qzPlan:typeof qzPlan!=='undefined'?qzPlan:null,qzBuild:typeof qzBuild!=='undefined'?qzBuild:null,qzKeysFrom:typeof qzKeysFrom!=='undefined'?qzKeysFrom:null,qzBack:typeof qzBack!=='undefined'?qzBack:null,qzScan:typeof qzScan!=='undefined'?qzScan:null,QZ:function(){return typeof QZ!=='undefined'?QZ:null;},ymdToday:typeof ymdToday!=='undefined'?ymdToday:null,termNow:typeof termNow!=='undefined'?termNow:null,dayStr:typeof dayStr!=='undefined'?dayStr:null,awMigrate:typeof awMigrate!=='undefined'?awMigrate:null,awDel:typeof awDel!=='undefined'?awDel:null,award:award,usePoints:usePoints,setUse:function(v){usedraft=String(v);},bkReadAll:bkReadAll,AW:function(){return typeof AW!=='undefined'?AW:null;},omWho:typeof omWho!=='undefined'?omWho:null,omVer:typeof omVer!=='undefined'?omVer:null,omUndoSession:typeof omUndoSession!=='undefined'?omUndoSession:null,rzPlan:typeof rzPlan!=='undefined'?rzPlan:null,rzSim:typeof rzSim!=='undefined'?rzSim:null,gbScore:gbScore,gbAdd:typeof gbAdd!=='undefined'?gbAdd:null,overall:overall,stRate:typeof stRate!=='undefined'?stRate:null,missOf:typeof missOf!=='undefined'?missOf:null,fuOf:typeof fuOf!=='undefined'?fuOf:null,abokOf:typeof abokOf!=='undefined'?abokOf:null,setRoster:setRoster,stBonus:(typeof stBonus==='function'?stBonus:null),rzWays:(typeof rzWays==='function'?rzWays:null),gbHow:(typeof gbHow==='function'?gbHow:null),stAutoUsed:(typeof stAutoUsed==='function'?stAutoUsed:null),ptsIn:ptsIn,gbAdd:gbAdd,gbScoreFor:gbScoreFor,cfgSet:cfgSet,gbList:gbList,rzState:rzState,scHandle:(typeof scHandle==='function'?scHandle:null),scCount:(typeof scCount==='function'?scCount:null),blocks:blocks,gbPut:gbPut,cpSrc:cpSrc,rzFill:(typeof rzFill==='function'?rzFill:null),rzCats:(typeof rzCats==='function'?rzCats:null),rzSimD:(typeof rzSimD==='function'?rzSimD:null),RZ:(typeof RZ!=='undefined'?RZ:null),termOf:termOf,stUsedPool:(typeof stUsedPool==='function'?stUsedPool:null),stUseFit:(typeof stUseFit==='function'?stUseFit:null),oaOf:(typeof oaOf==='function'?oaOf:null),parseRecordSheet:(typeof parseRecordSheet==='function'?parseRecordSheet:null),matchRecord:(typeof matchRecord==='function'?matchRecord:null),omFit:(typeof omFit==='function'?omFit:null)};},50);

/* ---- preview harness (not shipped) ---- */
function fbConnect(){
  authScreen=false;
  var BIG=(location.search.indexOf('big')>=0);
  var NAMES=['Dela Cruz, Juan Miguel','Balili, Ivan James','Santos, Maria Clara','Abellana, Rose Ann',
  'Lumapas, Kenneth','Tabanao, Jessa Mae','Omadto, Rey Vincent','Pahang, Cristina','Gerodias, Mark Anthony',
  'Butalid, Shiela May','Loquias, Dante','Ocampo, Lyka Jane','Rabor, Jhon Carlo','Sumaylo, Angelica',
  'Tupas, Renzo','Varquez, Hannah Grace','Alcoran, Diego','Bonghanoy, Marvin','Caballes, Nikka',
  'Degamo, Paulo','Esclamado, Trisha','Fuentes, Alvin','Gimena, Rochelle','Hinlo, Patrick'];
  if(BIG){var base=NAMES.slice(); NAMES=[]; for(var z=0;z<321;z++)NAMES.push(base[z%base.length].replace(',',' '+z+','));}
  var ros={}, tot={}, part={}, stamps={}, aw=[], days=[];
  if(BIG){for(var dz=0;dz<60;dz++)days.push(20260900+dz*1);}else{days=[20261201,20261203,20261208,20261210,20261215,20261217];}
  NAMES.forEach(function(n,i){
    var id='s'+(i<9?'0'+(i+1):(i+1)), blk=BIG?('BSIT '+(1+Math.floor(i/41))+(['A','B'][i%2])):(i<13?'BSIT 1A':'BSIT 1B');
    ros[id]={name:n,sch:'25-0'+(10234+i*7),blk:blk};
    if(i===4)ros[id].bo=2;
    var ns=(i*5)%7, sum=0, arr=[];
    for(var k=0;k<ns;k++){var v=[1,2,3,4,5][(i+k)%5]; sum+=v; arr.push(days[(i+k)%6]+':'+v);}
    if(ns){tot[id]=[ns,sum]; stamps[id]=arr;}
    part[id]=days.filter(function(d,j){return (i+j)%5!==2;});
    if(BIG){for(var kk=0;kk<9;kk++){var vv=1+((i+kk)%5); (stamps[id]=stamps[id]||[]).push(days[(i+kk)%days.length]+':'+vv);} var tt=(stamps[id]||[]).reduce(function(p,c){return p+Number(c.split(':')[1]);},0); tot[id]=[(stamps[id]||[]).length,tt];}
    if(i%4===0)aw.push({id:'a'+i,sid:id,pts:[1,3,5][i%3],ts:Date.now()-i*36e5});
  });
  var LOG=[['stamp','Stamp +3 to Dela Cruz, Juan Miguel'],['attend','Marked Santos, Maria Clara present on Wed 17/12/2026'],
    ['import','Merged Kobo export (those days replaced, other days kept); totals now: 212 stamps, 604 participation scans, 3 point uses'],
    ['publish','Published to students (9 data files)'],['remove','Removed participation date Tue 15/12/2026 for Balili, Ivan James'],
    ['backup','Downloaded a backup'],['bonus','Lumapas, Kenneth: bonus set to 2']];
  var DATA={
    roster:ros,
    awards:{}, imports:{}, config:{}, scores:{}, log:{}, scantrash:{}, importprev:{}, scoresprev:{}
  };
  if(location.search.indexOf('fresh')>=0)aw=[];
  aw.forEach(function(a){DATA.awards[a.id]={sid:a.sid,pts:a.pts,ts:a.ts};});
  if(location.search.indexOf('fresh')>=0){tot={};part={};stamps={};}
  DATA.imports.kobo={tot:tot,cnt:212,pcnt:604,ucnt:3,used:{s03:4},at:Date.now()-26*36e5,un:['Unknown Scan 1']};
  DATA.imports.p0={m:part,s:stamps,u:{s03:['20261215:4']}};
  if(location.search.indexOf('noatt')<0){
    DATA.attsum={}; DATA.attday={}; var byB={}, K=['p','p','p','l','a','p','x','p','a','p','p'];
    Object.keys(ros).forEach(function(id,i){var b=ros[id].blk||''; (byB[b]=byB[b]||[]).push([id,i]);});
    Object.keys(byB).forEach(function(b){
      var slug=String(b||'none').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'none', days={}, e={};
      for(var d=0;d<10;d++){var day=20261201+d, de={}; days[day]=1;
        byB[b].forEach(function(p){var k=K[(p[1]*3+d*7)%K.length]; de[p[0]]=k; var c=e[p[0]]||(e[p[0]]={p:0,l:0,x:0,a:0}); c[k]++;});
        DATA.attday[day+'_'+slug]={day:day,blk:b,at:Date.now(),e:de,n:{}};}
      DATA.attsum[slug]={blk:b,days:days,e:e};
    });
  }
  if(location.search.indexOf('terms')>=0)DATA.config.f={terms:{p:20261201,m:20261205,s:20261210,f:20261215}};
  if(location.search.indexOf('gb')>=0){
    DATA.gbi={}; DATA.gbs={};
    var mk=function(id,t,c,n,mx,day,b){DATA.gbi[id]={t:t,c:c,n:n,mx:mx,day:day,b:b,ts:day};};
    mk('q1','p','q','Quiz 1',20,20261202,[]); mk('q2','p','q','Quiz 2',10,20261203,['BSIT 1A']);
    mk('a1','p','a','Activity 1',50,20261202,[]); mk('j1','p','j','Project 1',100,20261204,[]); mk('e1','p','e','Prelim exam',60,20261204,[]);
    mk('q3','m','q','Quiz 1',25,20261206,[]);
    Object.keys(DATA.gbi).forEach(function(id){var it=DATA.gbi[id], sc={};
      Object.keys(ros).forEach(function(sid,i){if(it.b.length&&it.b.indexOf(ros[sid].blk)<0)return; if(i%9===4)return; sc[sid]=Math.round(it.mx*(0.55+((i*37+it.mx)%45)/100));});
      DATA.gbs[id]={s:sc};});
  }
  DATA.config=DATA.config||{}; DATA.config.main={cap:0,mode:'app',link:'https://example.com/insinya/admin.html',form:'',hi:24,sec:'demo',sv:{p:1},pub:Date.now()-50*36e5,bk:Date.now()-5*864e5};
  DATA.scores.main={at:Date.now()-40*36e5,n:24,rows:26,un:[],fz:[]};
  var rr={}; Object.keys(ros).forEach(function(id,i){rr[id]=[{c:'English 11',d:'MWF 9-10',p:{p:{g:88+i%8,r:'1.75',q:{t:37,tm:40,m:20,i:[[1,18],[2,19]]}},m:{g:85+i%6,r:'2.00'}}}];});
  DATA.scores.c0={r:rr};
  LOG.forEach(function(e,i){DATA.log['L'+i]={ts:Date.now()-i*72e5,k:e[0],t:e[1],sid:''};});
  window.__DATA=DATA; var LIS=[];
  function __V(k,p,x){try{window.__viol=window.__viol||[]; window.__viol.push(k+' '+p+' '+x);}catch(e){}}
  function __K(c,id,o,mg,cur){var P=c+'/'+id;
    if(!String(id)||/\//.test(id)||id==='.'||id==='..'||/^__.*__$/.test(id)||String(id).length>1400)__V('BADID',P,'');
    (function w(v,path,inA,cu){
      if(v===undefined){__V('UNDEFINED',P,path);return;} if(typeof v==='function'){__V('FUNCTION',P,path);return;}
      if(v&&v.__del){if(!mg)__V('DELETE-IN-SET',P,path);return;}
      if(Array.isArray(v)){if(inA)__V('NESTED-ARRAY',P,path); v.forEach(function(x,i){w(x,path+'['+i+']',true);});return;}
      if(v&&typeof v==='object'){var ks=Object.keys(v); if(mg&&!ks.length&&path&&cu&&typeof cu==='object'&&Object.keys(cu).length)__V('WIPES-MAP',P,path+' had '+Object.keys(cu).length);
        ks.forEach(function(k){if(k===''||/^__.*__$/.test(k))__V('BADKEY',P,path+'.'+k); w(v[k],path+'.'+k,false,cu&&typeof cu==='object'?cu[k]:undefined);});}
    })(o,'',false,cur);
  }
  function __S(c,id){try{var n=new Blob([JSON.stringify((DATA[c]||{})[id]||{})]).size; if(n>1000000)__V('TOOBIG',c+'/'+id,n);}catch(e){}}

  window.__LISC=window.__LISC||{}; function fire(c){if(window.__hold)return; if(window.__FIRE1&&c){var g=function(){LIS.forEach(function(f){if(f.c===c){try{f();}catch(e){}}});}; g(); setTimeout(g,0); return;} LIS.forEach(function(f){try{f();}catch(e){}}); if(window.__SDOUT)window.__SDOUT();}
  function snapDocs(col){return Object.keys(DATA[col]||{}).map(function(id){
    return {id:id,exists:true,hasPendingWrites:false,metadata:{hasPendingWrites:false,fromCache:false},data:function(){return DATA[col][id];}};});}
  function dr(path){var a=path.split('/');
    return {id:a[1],
      get:function(){var x=(DATA[a[0]]||{})[a[1]];return Promise.resolve({id:a[1],exists:!!x,data:function(){return x;}});},
      set:function(o){ if(!a[1]||a.length>2)__V('BADID',path,''); (DATA[a[0]]=DATA[a[0]]||{})[a[1]]=o; __S(a[0],a[1]); fire(a[0]); return Promise.resolve();},
      update:function(o){var c=(DATA[a[0]]=DATA[a[0]]||{})[a[1]]||{};Object.keys(o).forEach(function(k){c[k]=o[k];});DATA[a[0]][a[1]]=c;return Promise.resolve();},
      delete:function(){delete (DATA[a[0]]||{})[a[1]];fire(a[0]);return Promise.resolve();},
      onSnapshot:function(cb){var f=function(){var x=(DATA[a[0]]||{})[a[1]];cb({id:a[1],exists:!!x,data:function(){return x;}});}; f.c=a[0]; LIS.push(f); f(); return function(){};}};}
  var FDB={
    collection:function(n){return {
      doc:function(id){return dr(n+'/'+id);},
      add:function(o){var id='x'+Math.random().toString(36).slice(2);(DATA[n]=DATA[n]||{})[id]=o;setTimeout(function(){if(n!=='log')fire(); if(!window.__hold)(window.__LISC[n]||[]).forEach(function(f){try{f();}catch(e){}});},0);return Promise.resolve({id:id});},
      get:function(){return Promise.resolve({docs:snapDocs(n),metadata:{fromCache:false}});},
      serverGet:function(){return Promise.resolve({docs:snapDocs(n),metadata:{fromCache:false}});},
      recent:function(k,cb){var f=function(){cb({docs:snapDocs(n).sort(function(a,b){return b.data().ts-a.data().ts;}).slice(0,k)});};window.__LISC=window.__LISC||{};(window.__LISC[n]=window.__LISC[n]||[]).push(f);f();return function(){};},
      recentOnce:function(k){return Promise.resolve({docs:snapDocs(n).sort(function(a,b){return b.data().ts-a.data().ts;}).slice(0,k)});},
      onSnapshot:function(cb){var Q=location.search; if(n==='roster'&&/nocopy/.test(Q)){cb({docs:[],metadata:{fromCache:true}});return function(){};} var f=function(){cb({docs:snapDocs(n),metadata:{fromCache:false}});}; f.c=n; if(n==='roster'&&/slowros/.test(Q)){setTimeout(function(){LIS.push(f);f();},2500);return function(){};} LIS.push(f);f();return function(){};}};},
    doc:function(p){return dr(p);},
    batch:function(){var ops=[];var w={delete:function(d){ops.push(d);return w;},set:function(r,v,o){ops.push({__set:r,v:v,o:o});return w;},
      commit:function(){window.__hold=1; ops.forEach(function(d){if(d&&d.__set)d.__set.set(d.v,d.o); else if(d&&d.delete)d.delete();}); window.__hold=0; fire(); return Promise.resolve();}};return w;},
    dayScans:(function(){
      /* scans are kept as "scansd" records (one per day), as the app saves them, so a backup includes them and a restore brings them back */
      var C=DATA.scansd=DATA.scansd||{}, L=[], seeded=window.__SDSEED;
      if(!seeded){C['20261217_g']={day:20261217,e:{s01:Date.now(),s02:Date.now(),s05:Date.now()}};}
      var view=function(){var o={}; Object.keys(DATA.scansd||{}).forEach(function(k){var d=DATA.scansd[k]; if(!d)return; var day=d.day||Number(String(k).split('_')[0]); o[day]=Object.assign(o[day]||{},d.e||{});}); return o;};
      Object.defineProperty(window,'__SD',{configurable:true,get:view});
      var out=function(){var SD=view(), rows=Object.keys(SD).map(function(d){return {day:Number(d),e:JSON.parse(JSON.stringify(SD[d]))};}); L.forEach(function(cb){try{cb(rows);}catch(e){}});};
      window.__SDOUT=function(){setTimeout(out,0);};
      var doc=function(d){var k=d+'_g', C=DATA.scansd=DATA.scansd||{}; return C[k]||(C[k]={day:Number(d),e:{}});};
      return {mark:function(d,sid,ts){doc(d).e[sid]=ts; setTimeout(out,0); return Promise.resolve();},
        markMany:function(recs){recs.forEach(function(r){doc(r.day).e[r.sid]=r.ts;}); setTimeout(out,0); return Promise.resolve();},
        unmark:function(d,sids){var C=DATA.scansd||{}; Object.keys(C).forEach(function(k){var x=C[k]; if(x&&Number(x.day)===Number(d))(sids||[]).forEach(function(s){delete x.e[s];});}); setTimeout(out,0); return Promise.resolve();},
        listen:function(cb){L.push(cb); var SD=view(); cb(Object.keys(SD).map(function(d){return {day:Number(d),e:JSON.parse(JSON.stringify(SD[d]))};})); return function(){};}};})(),
    raw:{set:function(c,id,o){__K(c,id,o,false);(DATA[c]=DATA[c]||{})[id]=JSON.parse(JSON.stringify(o));__S(c,id);fire(c);return Promise.resolve();},
      merge:function(c,id,o){var col=(DATA[c]=DATA[c]||{}), cur=col[id]||{};__K(c,id,o,true,cur);
        (function mg(dst,src){Object.keys(src).forEach(function(k){var v=src[k];
          if(v&&v.__del){delete dst[k];return;}
          if(v&&typeof v==='object'&&!Array.isArray(v)){if(!Object.keys(v).length){dst[k]={};return;} /* as Firestore does: an empty map replaces the stored one */ if(!dst[k]||typeof dst[k]!=='object')dst[k]={}; mg(dst[k],v);} else dst[k]=v;});})(cur,o);
        col[id]=cur; __S(c,id); window.__writes=(window.__writes||0)+1; fire(c); return Promise.resolve();},
      listen:function(c,cb){var f=function(){cb(Object.keys(DATA[c]||{}).map(function(id){return {id:id,data:JSON.parse(JSON.stringify(DATA[c][id])),pending:false};}),{});};f.c=c; LIS.push(f);f();return function(){};}},
    del:function(){return {__del:1};}
  };
  window.__FDB=FDB;
  /* v103: the older suites change grade settings freely, so the new question is answered "yes" for them; a suite that tests the question sets window.__ask */
  new MutationObserver(function(){if(window.__ask)return; var d=document.getElementById('askov'), y=d&&d.querySelector('#askyes'), i=d&&d.querySelector('#asknote'); if(i)i.value='test'; if(y)y.click();}).observe(document.documentElement,{childList:true,subtree:true});
  return Promise.resolve([FDB,{save:function(o){
    window.__name=o.filename; window.__files=window.__files||{}; if(typeof o.data==='string'){window.__files[o.filename]=o.data;}
    if(o.data&&o.data.arrayBuffer)return o.data.arrayBuffer().then(function(ab){
      var u=new Uint8Array(ab),s='';for(var i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);
      window.__b64=btoa(s); (window.__bins=window.__bins||[]).push({name:o.filename,b64:window.__b64}); return;});
    return Promise.resolve();}}]);
}
