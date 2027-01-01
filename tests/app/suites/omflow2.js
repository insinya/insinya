const {chromium}=require('playwright'); const fs=require('fs');
const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
function rng(seed){let s=seed>>>0; return ()=>{s=(s*1664525+1013904223)>>>0; return s/4294967296;};}
(async()=>{const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:430,height:900}}); const pg=await ctx.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.stack.slice(0,300)));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const DATA=()=>pg.evaluate(()=>JSON.parse(JSON.stringify(window.__DATA)));
const toast=()=>pg.evaluate(()=>{const t=document.getElementById('toast'); return t?t.textContent:'';});
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(200);
let cat='e'; if(await pg.$eval('[data-gba="e"]',e=>e.disabled))cat='q';
await pg.click(`[data-gba="${cat}"]`); await pg.waitForTimeout(150);
await pg.fill('#gfn','Generic exam'); await pg.check('#gfo'); await pg.waitForTimeout(100);
await pg.fill('#gfon','40'); await pg.dispatchEvent('#gfon','input'); await pg.selectOption('#gfok','2'); await pg.selectOption('#gfop','s');
await pg.click('#gfsave'); await pg.waitForTimeout(300);
let d=await DATA(); const iid=Object.keys(d.gbi).find(k=>d.gbi[k].n==='Generic exam');
await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{b:['BSIT 1A']}),iid); await pg.waitForTimeout(200); console.log('exam blocks:',JSON.stringify((await DATA()).gbi[iid].b));
if(!(await pg.$('#omkeys'))){await pg.click(`[data-gbo="${iid}"]`); await pg.waitForTimeout(200);}
const R=rng(3), keys={}; for(const s of 'AB'){let k=''; for(let i=0;i<40;i++)k+='ABCD'[Math.floor(R()*4)]; keys[s]=k;}
await pg.fill('#omk_A',keys.A); await pg.fill('#omk_B',keys.B); await pg.click('#omkeys'); await pg.waitForTimeout(200);
// print: one generic sheet, copies
const card=await pg.textContent('#app');
ok(/One sheet for everyone: the 50-item sheet, A–D, short bond/.test(card),'card explains the one generic sheet');
ok(!(await pg.$('#omprintb'))&&!!(await pg.$('#omcopies')),'no per-student or blank printing, just copies');
await pg.fill('#omcopies','5');
const [pop]=await Promise.all([ctx.waitForEvent('page'),pg.click('#omprint')]); await pop.waitForTimeout(300);
const ph=await pop.content(); ok((ph.match(/<svg/g)||[]).length===5&&(ph.match(/class="pg"/g)||[]).length===3,'5 copies on 3 pages');
ok(!/CSA1/.test(ph)&&/SCHOOL ID/.test(ph)&&/ANSWER SHEET/.test(ph),'sheet has the ID box and no QR code');
await pop.close();
// make photos of filled sheets
const mem=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); return window.__T.students().filter(s=>!s.dr&&window.__T.gbItemsS(s,it.t,it.c,it.sj).some(x=>x.id===id)).slice(0,5).map(s=>({id:s.id,name:s.name,sch:s.sch,blk:s.blk}));},iid);
const other=await pg.evaluate(blk=>window.__T.students().find(s=>s.blk!==blk),mem[0].blk);
const sp=await b.newPage({viewport:{width:1700,height:1200}}), cam=await b.newPage({viewport:{width:1280,height:720}});
async function photo({sch,set,wrong,extra,dbl,ver}){
  const sv=await pg.evaluate(([id,ver])=>{const it=Object.assign({id},window.__DATA.gbi[id]); const L=window.__T.omLayout(ver||window.__T.omVer(it.om)); return {svg:window.__T.omSheetSvg(it,L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},[iid,ver||null]);
  const M=sv.L, box=(x,y,w,h)=>`<rect x="${10+x-w*.45}" y="${10+y-h*.45}" width="${w*.9}" height="${h*.9}" rx="${w*.3}" fill="#222" opacity=".9"/>`;
  let ov=''; const K=keys[set];
  for(let i=0;i<40;i++){const a=i<wrong?'ABCD'[('ABCD'.indexOf(K[i])+1)%4]:K[i]; ov+=box(M.b[i].xs['ABCD'.indexOf(a)],M.b[i].y,M.bw,M.bh); if(dbl===i)ov+=box(M.b[i].xs[('ABCD'.indexOf(a)+2)%4],M.b[i].y,M.bw,M.bh);}
  (extra||[]).forEach(i=>{ov+=box(M.b[i].xs[0],M.b[i].y,M.bw,M.bh);});
  ov+=box(M.sets['ABCD'.indexOf(set)].x,M.sets[0].y,3.4,4.8);
  String(sch).replace(/\D/g,'').split('').forEach((dg,j)=>{ov+=box(M.id.x[j],M.id.y[Number(dg)],M.id.bw,M.id.bh);});
  ov+=`<text x="${10+22}" y="${10+10}" font-size="4.2" font-family="cursive" fill="#1a3a9a">${'Juan D.'}</text>`;
  const full=sv.svg.replace('</svg>',ov+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,'width="1600" height="'+Math.round(1600*M.sh/M.sw)+'"');
  await sp.setContent(`<html><body style="margin:0"><div id="s" style="width:1600px;display:inline-block">${full}</div></body></html>`);
  const png=(await (await sp.$('#s')).screenshot()).toString('base64');
  await cam.setContent(`<html><body style="margin:0;width:1280px;height:720px;overflow:hidden;background:#4a3a2a;perspective:900px;display:flex;align-items:center;justify-content:center"><img src="data:image/png;base64,${png}" style="width:1060px;transform:rotateX(9deg) rotateZ(-2deg)"></body></html>`);
  await cam.waitForTimeout(80); return await cam.screenshot({type:'jpeg',quality:82});
}
const P={
 clear:await photo({sch:mem[0].sch,set:'B',wrong:4}),               // 36
 unknown:await photo({sch:'25-999999',set:'A',wrong:0}),             // nobody
 otherBlk:await photo({sch:other.sch,set:'A',wrong:0}),               // a student not in this exam
 dbl:await photo({sch:mem[1].sch,set:'A',wrong:0,dbl:7}),             // two marks on No. 8
 pastEnd:await photo({sch:mem[2].sch,set:'A',wrong:0,extra:[44,45]}), // shaded after No. 40
 again:await photo({sch:mem[0].sch,set:'B',wrong:10}),                 // same ID, different answers
};
fs.writeFileSync(D+'omflow2_clear.jpg',P.clear);
const pick=async(name,buf)=>{await pg.focus('#omf'); await pg.setInputFiles('#omf',[{name:name+'.jpg',mimeType:'image/jpeg',buffer:buf}]); await pg.waitForTimeout(1300);};
// 1 clear
await pick('clear',P.clear); d=await DATA();
ok(d.gbs[iid].s[mem[0].id]===36&&d.gbr[iid].r[mem[0].id].s==='B','clear sheet matched by its school ID and saved: 36 / 40');
// 2 unknown ID
await pick('unknown',P.unknown); let t=await pg.textContent('#omrev');
ok(/Whose sheet is this\?/.test(t)&&/25-999999/.test(t)&&/no student in your class list has this ID/.test(t),'unknown ID asks whose it is and shows the ID');
ok(await pg.$eval('#omrev img',e=>e.src.startsWith('data:image/jpeg')),'shows the handwritten name line');
await pg.click('#omrev [data-omrev="no"]'); await pg.waitForTimeout(200);
// 3 ID of a student from another block
await pick('other',P.otherBlk); t=await pg.textContent('#omrev');
ok(new RegExp('does not take this exam').test(t)&&t.includes(other.name),'ID of a student outside this exam is named and asked about');
await pg.click('#omrev [data-omrev="no"]'); await pg.waitForTimeout(200);
// 4 double mark
await pick('dbl',P.dbl); t=await pg.textContent('#omrev');
ok(t.includes(mem[1].name)&&/No\. 8/.test(t),'double mark on No. 8 asks, student already known');
await pg.click(`#omrev [data-omans="7|${keys.A[7]}"]`); await pg.click('#omrev [data-omrev="ok"]'); await pg.waitForTimeout(250);
d=await DATA(); ok(d.gbs[iid].s[mem[1].id]===40,'after choosing, saved 40 / 40');
// 5 shading after the last item
await pick('pastEnd',P.pastEnd); t=await pg.textContent('#omrev');
ok(/Answers are shaded after No\. 40/.test(t)&&/No\. 45, 46/.test(t),'answers past No. 40 ask if it is the right exam');
await pg.click('#omrev [data-omrev="no"]'); await pg.waitForTimeout(200);
// camera mode for the rest
await pg.click('#omcheck'); await pg.waitForTimeout(500); await pg.click('#omphoto').catch(()=>{}); await pg.waitForTimeout(200);
const shot=async buf=>{await pg.setInputFiles('#omcap',{name:'p.jpg',mimeType:'image/jpeg',buffer:buf}); await pg.waitForTimeout(1300);};
await shot(P.clear); ok(/Already saved/.test(await pg.textContent('#scres')),'same sheet again: Already saved');
await shot(P.again); t=await pg.textContent('#scomr');
ok(/Already checked before/.test(t)||/Another sheet with this ID/.test(t),'same ID with different answers stops: '+t.slice(0,90));
await pg.click('#scomr [data-omrev="no"]'); await pg.waitForTimeout(200);
// a new student via camera, then undo the session
await shot(await photo({sch:mem[3].sch,set:'A',wrong:2})); d=await DATA();
ok(d.gbs[iid].s[mem[3].id]===38,'camera photo saved 38 / 40');
ok((await pg.$$('#sclst .omli img')).length>=1,'checked list shows each name line photo');
await pg.click('#omundo'); await pg.waitForTimeout(100); ok(/Tap again/.test(await pg.textContent('#omundo')),'undo asks to tap again');
await pg.click('#omundo'); await pg.waitForTimeout(300); d=await DATA();
ok(!(mem[3].id in d.gbs[iid].s)&&!(mem[3].id in d.gbr[iid].r),'undo removes the sheet saved in this session');
ok(d.gbs[iid].s[mem[0].id]===36,'sheets saved before this session stay');
// wrong kinds of sheet
const oldSheet=await (async()=>{const html=`<html><body style="margin:0;background:#4a3a2a;width:1280px;height:720px;display:flex;align-items:center;justify-content:center"><div style="width:1000px;height:640px;background:#fff;position:relative">${[[20,20],[950,20],[20,590],[950,590]].map(p=>`<div style="position:absolute;left:${p[0]}px;top:${p[1]}px;width:32px;height:32px;background:#000"></div>`).join('')}<div style="position:absolute;left:430px;top:22px;width:140px;height:14px;background:#000"></div></div></body></html>`; await cam.setContent(html); return await cam.screenshot({type:'jpeg'});})();
await shot(oldSheet); t=await pg.textContent('#scres'); ok(/old sheet with a QR code/.test(t)&&/flatten it/.test(t),'an old QR sheet is explained: '+t.slice(0,80));
await pg.click('#scx'); await pg.waitForTimeout(200);
ok(errs.length===0,'no page errors '+errs.join('\n'));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
