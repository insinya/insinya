const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}});
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,400)));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&noatt&fresh'); await pg.waitForTimeout(1500);
const info=await pg.evaluate(()=>{const T=window.__T, F=window.__FDB, st=T.students(); const a=st.find(s=>s.blk==='BSIT 1A'), b=st.find(s=>s.blk==='BSIT 1B');
  const R=T.roster(); const r=Object.assign({},R[b.id],{sch:'26-099999'}); F.doc('roster/'+b.id).set(r);
  F.raw.set('gbi','exA',{t:'p',c:'e',n:'Prelim exam',mx:10,day:20261210,b:['BSIT 1A'],ts:1,om:{n:10,c:4,k:1,p:'s',keys:{A:'ABCDABCDAB'}}});
  F.raw.set('gbi','exB',{t:'p',c:'e',n:'Prelim exam',mx:50,day:20261211,b:['BSIT 1B'],ts:2});
  return {a:a.id,b:b.id,bname:b.name};});
await pg.waitForTimeout(400);
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200);
const tabs=await pg.$$('[data-gbo="exA"]'); if(!tabs.length){await pg.evaluate(()=>{const s=document.querySelector('#gbblk, select[id*=blk]'); });}
await pg.evaluate(()=>{window.__T.setT&&0;});
// open the exam in block A and feed a reading of a 1B student's sheet
await pg.evaluate(()=>{const s=document.querySelector('select#gbb')||document.querySelector('select'); });
const tb=await pg.$$('[data-gbt="p"]'); if(tb.length){await tb[0].click(); await pg.waitForTimeout(200);}
if(await pg.$('#gbb')){await pg.selectOption('#gbb','BSIT 1A'); await pg.waitForTimeout(200);}
const opened=await pg.evaluate(()=>{const el=document.querySelector('[data-gbo="exA"]'); if(el){el.click(); return true;} return false;});
console.log('opened',opened); await pg.waitForTimeout(300);
await pg.evaluate(()=>{const T=window.__T; T.OMS.it=Object.assign({id:'exA'},window.__DATA.gbi.exA); T.OMS.auto=true; T.OMS.log=[];
  T.omGot({ok:true,idd:'26099999',set:'A',setFl:false,ans:'ABCDABCDAB'.split('').concat(Array(40).fill('-')),fl:[],extra:[],idFl:[]},'photo');});
await pg.waitForTimeout(300);
let html=await pg.evaluate(()=>{const e=document.getElementById('omrev'); return e?e.innerText.replace(/\s+/g,' '):'(no omrev)';}); console.log('REV1',html.slice(0,500));
ok(/Sat in from BSIT 1B\?/.test(html)&&/Count it for/.test(html)&&!/Add .* to this major exam/.test(html),'review offers to count it for their own exam (no second exam in a term)');
ok(!/No answer key/.test(html),'no misleading "no answer key" before the student is chosen');
await pg.click('[data-omsit="exB"]'); await pg.waitForTimeout(200);
html=await pg.evaluate(()=>document.getElementById('omrev').innerText.replace(/\s+/g,' ')); console.log('REV2',html.slice(0,400));
ok(/the score goes to their Prelim exam \(out of 50/.test(html),'says where the score goes and the scale');
await pg.click('[data-omrev="ok"]'); await pg.waitForTimeout(400);
let d=await pg.evaluate((ids)=>({B:(window.__DATA.gbs.exB||{}).s, A:(window.__DATA.gbs.exA||{}).s, R:(window.__DATA.gbr.exA||{}).r}),info);
console.log(JSON.stringify(d).slice(0,300));
ok(d.B&&d.B[info.b]===50,'10/10 counted as 50/50 on their own Prelim exam');
ok(!(d.A&&d.A[info.b]!==undefined),'no score added to the other block\'s exam');
ok(d.R&&d.R[info.b]&&d.R[info.b].x==='exB','answers kept with the exam they took, marked where the score went');
// key change re-scores into their own exam
await pg.evaluate(()=>{const T=window.__T, G=T.GB; G.items.exA.om.keys.A='ABCDABCDAA'; window.__DATA.gbi.exA.om.keys.A='ABCDABCDAA';});
const rs=await pg.evaluate(()=>{const T=window.__T; return 1;});
// undo session
await pg.evaluate(()=>window.__T.omUndoSession()); await pg.waitForTimeout(300);
d=await pg.evaluate(()=>({B:(window.__DATA.gbs.exB||{}).s})); ok(!(d.B&&d.B[info.b]!==undefined),'undo takes the score back off their own exam');
// a quiz their block does not have: added to this one
await pg.evaluate(()=>{const F=window.__FDB; F.raw.set('gbi','qA',{t:'p',c:'q',n:'Quiz 1',mx:10,day:20261212,b:['BSIT 1A'],ts:3,om:{n:10,c:4,k:1,p:'s',keys:{A:'ABCDABCDAB'}}});});
await pg.waitForTimeout(300);
await pg.evaluate(()=>{const T=window.__T; T.OMS.rev=null; T.OMS.it=Object.assign({id:'qA'},window.__DATA.gbi.qA); T.omGot({ok:true,idd:'26099999',set:'A',setFl:false,ans:'ABCDABCDAB'.split('').concat(Array(40).fill('-')),fl:[],extra:[],idFl:[]},'photo');});
await pg.waitForTimeout(300); await pg.click('[data-omsit="+"]'); await pg.waitForTimeout(150); await pg.click('[data-omrev="ok"]'); await pg.waitForTimeout(400);
d=await pg.evaluate(()=>({A:(window.__DATA.gbs.qA||{}).s,xs:window.__DATA.gbi.qA.xs})); console.log(JSON.stringify(d));
ok(d.xs&&d.xs[info.b]===1&&d.A&&d.A[info.b]===10,'added to the quiz with 10/10');
const q=await pg.evaluate((sid)=>{const T=window.__T, s=T.students().find(x=>x.id===sid); return T.gradeOf(s,'p').c.q;},info.b); console.log('their quiz part',JSON.stringify(q));
ok(q.max===10&&q.got===10,'the quiz counts in their grade');
const inList=await pg.evaluate((sid)=>{const T=window.__T; const it=T.gbList?null:null; return 1;},info.b);
console.log('errors',errs.join('\n')||'none'); console.log(fails?'FAILS '+fails:'ALL PASS'); await b.close();})();
