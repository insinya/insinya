// v98: the 200-item sheet's bands, filling a key from a shaded sheet, the key check.
/* v98 guards: the 200-item sheet's bands and paper note, the too-small refusal, a key filled from a shaded sheet, the key check */
const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W, PREV=process.env.PREVIEW||D+'preview.html';
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
(async()=>{
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1366,height:768}}); const pg=await ctx.newPage();
const errs=[]; pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+PREV+'?terms&gb'); await pg.waitForTimeout(1500);
const R=rng(85);
const svgOf=o=>pg.evaluate(o=>{const L=window.__T.omLayout(window.__T.omVer(o)); return window.__T.omSheetSvg({id:'x',n:'Exam',om:o},L);},o);
/* 1 the sheet */
const l200=await svgOf({n:200,c:5,p:'l'}), s200=await svgOf({n:200,c:4,p:'s'}), h100=await svgOf({n:100,c:5,p:'l'});
const bands=s=>(s.match(/fill="#ececec"/g)||[]).length;
ok(bands(l200)===20&&bands(s200)===20&&bands(h100)===0,'light bands behind every other five rows on the 200-item sheets only ('+bands(l200)+', '+bands(s200)+', '+bands(h100)+')');
ok(/long bond, one side only/.test(l200)&&/short bond, one side only/.test(s200)&&!/one side only/.test(h100),'the 200-item sheet says its paper and "one side only"');
/* 2 photos */
const sp=await b.newPage({viewport:{width:1700,height:1200}});
const st=await pg.evaluate(()=>window.__T.students()[0]);
async function photo(o,{ans,set,sch,rx=8,rz=0,w0=1060,frame=[1280,720]}){
  const sv=await pg.evaluate(o=>{const L=window.__T.omLayout(window.__T.omVer(o)); return {svg:window.__T.omSheetSvg({id:'x',n:'Exam',om:o},L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},o);
  const M=sv.L, box=(x,y,w,h)=>`<rect x="${10+x-w*.45}" y="${10+y-h*.45}" width="${w*.9}" height="${h*.9}" rx="${w*.3}" fill="#222" opacity=".9"/>`;
  let ov=''; ans.split('').forEach((a,i)=>{if(a!=='-')ov+=box(M.b[i].xs['ABCDE'.indexOf(a)],M.b[i].y,M.bw,M.bh);});
  if(set)ov+=box(M.sets['ABCD'.indexOf(set)].x,M.sets[0].y,3.4,4.8); if(sch)String(sch).replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[+dg],M.id.bw,M.id.bh);});
  const full=sv.svg.replace('</svg>',ov+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,'width="1600" height="'+Math.round(1600*M.sh/M.sw)+'"');
  await sp.setContent(`<html><body style="margin:0"><div id="s" style="width:1600px;display:inline-block">${full}</div></body></html>`);
  const png=(await (await sp.$('#s')).screenshot()).toString('base64');
  const cam=await b.newPage({viewport:{width:frame[0],height:frame[1]}});
  await cam.setContent(`<html><body style="margin:0;width:${frame[0]}px;height:${frame[1]}px;overflow:hidden;background:#4a3a2a;perspective:900px;display:flex;align-items:center;justify-content:center"><img src="data:image/png;base64,${png}" style="width:${w0}px;transform:rotateX(${rx}deg) rotateZ(${rz}deg)"></body></html>`);
  await cam.waitForTimeout(60); const jpg=await cam.screenshot({type:'jpeg',quality:85}); await cam.close(); return jpg;
}
const read=(buf,o)=>pg.evaluate(async([b64,o])=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const x=c.getContext('2d'); x.drawImage(im,0,0);
  const r=window.__T.omRead(x.getImageData(0,0,c.width,c.height),o); return {ok:r.ok,why:r.why,ans:r.ok?r.ans.join(''):''};},[buf.toString('base64'),o]);
const o50={n:50,c:4,k:4,p:'s',keys:{}}, a50=Array.from({length:50},()=>'ABCD'[Math.floor(R()*4)]).join('');
const o2s={n:200,c:5,k:4,p:'s',keys:{}}, a2s=Array.from({length:200},()=>'ABCDE'[Math.floor(R()*5)]).join('');
const small=await read(await photo(o2s,{ans:a2s,set:'A',sch:st.sch,w0:560,rx:8,rz:90}),o2s);
ok(small.ok&&small.ans===a2s,'the sheet with the smallest boxes (200 items, short bond, A-E) only 560 px across a 1280 x 720 picture: every answer right');
const near=await read(await photo(o50,{ans:a50,set:'A',sch:st.sch,w0:420,rx:0}),o50);
ok(near.ok&&near.ans===a50,'a small but readable sheet (420 px wide in a 1280 x 720 picture) is still read, every answer right');
/* 3 in the app: a 100-item exam, two sets */
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200);
let cat='e'; if(await pg.$eval('[data-gba="e"]',e=>e.disabled))cat='q';
await pg.click(`[data-gba="${cat}"]`); await pg.waitForTimeout(150);
await pg.fill('#gfn','Midterm keys'); await pg.check('#gfo'); await pg.waitForTimeout(100);
await pg.fill('#gfon','100'); await pg.dispatchEvent('#gfon','input'); await pg.selectOption('#gfok','2'); await pg.selectOption('#gfop','l');
await pg.click('#gfsave'); await pg.waitForTimeout(300);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
let d=await DATA(); const iid=Object.keys(d.gbi).find(k=>d.gbi[k].n==='Midterm keys'); const om=d.gbi[iid].om;
await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{b:['BSIT 1A']}),iid); await pg.waitForTimeout(200);
if(!(await pg.$('#omkeys'))){await pg.click(`[data-gbo="${iid}"]`); await pg.waitForTimeout(200);}
ok(!!(await pg.$('#omkscan')),'the key area has "Fill a key from a shaded sheet"');
const CL='ABCD'.slice(0,om.c), keyB=Array.from({length:100},()=>CL[Math.floor(R()*om.c)]).join('');
/* the key sheet: set B shaded, no ID; No. 40 left blank by mistake */
const keyAns=keyB.slice(0,39)+'-'+keyB.slice(40);
await pg.setInputFiles('#omkf',[{name:'key.jpg',mimeType:'image/jpeg',buffer:await photo(om,{ans:keyAns,set:'B',sch:'',w0:850,rx:6})}]); await pg.waitForTimeout(2500);
const v=await pg.$eval('#omk_B',e=>e.value).catch(()=>''); const tt=await pg.evaluate(()=>{const t=document.getElementById('toast'); return t?t.textContent:'';});
ok(v.replace(/\s/g,'')===keyB.slice(0,39)+'?'+keyB.slice(40),'set B key filled in from the photo, the blank No. 40 marked ?');
ok(/Fix No\. 40/.test(tt),'the message names No. 40 to fix ('+tt.slice(0,90)+')');
d=await DATA(); ok(!(d.gbi[iid].om.keys&&d.gbi[iid].om.keys.B),'nothing saved until the teacher saves');
await pg.fill('#omk_B',keyB); await pg.dispatchEvent('#omk_B','input');
const keyA=Array.from({length:100},()=>CL[Math.floor(R()*om.c)]).join(''); await pg.fill('#omk_A',keyA); await pg.dispatchEvent('#omk_A','input');
await pg.click('#omkeys'); await pg.waitForTimeout(300); d=await DATA();
ok(d.gbi[iid].om.keys.B===keyB&&d.gbi[iid].om.keys.A===keyA,'after the fix and Save: both keys saved');
/* the key check: 10 set-A sheets; on No. 7 nine of them chose the same letter the key does not have */
const wrongK=CL[(CL.indexOf(keyA[6])+1)%om.c], mem=await pg.evaluate(()=>window.__T.students().filter(s=>s.blk==='BSIT 1A').slice(0,10).map(s=>s.id));
const res={}; mem.forEach((sid,j)=>{let a=keyA.split(''); if(j<9)a[6]=wrongK; if(j%3===0)a[20]=CL[(CL.indexOf(keyA[20])+1)%om.c]; res[sid]={a:a.join(''),s:'A'};});
await pg.evaluate(([id,res])=>{window.__FDB.raw.merge('gbr',id,{r:res});},[iid,res]); await pg.waitForTimeout(400);
await pg.evaluate(()=>window.__T.render&&window.__T.render()); await pg.waitForTimeout(300);
const card=await pg.textContent('#app');
ok(new RegExp('Check the key: No\\. 7 \\(set A\\): 9 of 10 students chose '+wrongK+', but the key says '+keyA[6]).test(card),'the key check names No. 7: 9 of 10 chose '+wrongK+', the key says '+keyA[6]);
ok(!/No\. 21 \(set A\)/.test(card),'a question only a few got wrong (No. 21, 4 of 10) is not named');
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();
})();
