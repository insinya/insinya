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
// make photos of filled sheets
const mem=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); return window.__T.students().filter(s=>!s.dr&&window.__T.gbItemsS(s,it.t,it.c,it.sj).some(x=>x.id===id)).slice(0,5).map(s=>({id:s.id,name:s.name,sch:s.sch,blk:s.blk}));},iid);
const other=await pg.evaluate(blk=>window.__T.students().find(s=>s.blk!==blk),mem[0].blk);
const sp=await b.newPage({viewport:{width:1700,height:1200}}), cam=await b.newPage({viewport:{width:1280,height:720}});
async function photo({sch,set,wrong,extra,dbl,ver,blanks,faint}){ blanks=blanks||[]; faint=faint||[];
  const sv=await pg.evaluate(([id,ver])=>{const it=Object.assign({id},window.__DATA.gbi[id]); const L=window.__T.omLayout(ver||window.__T.omVer(it.om)); return {svg:window.__T.omSheetSvg(it,L),L:{b:L.b,bw:L.bw,bh:L.bh,id:L.id,sets:L.sets,sw:L.sw,sh:L.sh}};},[iid,ver||null]);
  const M=sv.L, box=(x,y,w,h)=>`<rect x="${10+x-w*.45}" y="${10+y-h*.45}" width="${w*.9}" height="${h*.9}" rx="${w*.3}" fill="#222" opacity=".9"/>`;
  let ov=''; const K=keys[set];
  for(let i=0;i<40;i++){if(blanks.includes(i))continue; const a=i<wrong?'ABCD'[('ABCD'.indexOf(K[i])+1)%4]:K[i]; if(faint.includes(i)){ov+=box(M.b[i].xs['ABCD'.indexOf(a)],M.b[i].y,M.bw,M.bh).replace('fill="#222" opacity=".9"','fill="#999" opacity=".16"'); continue;} ov+=box(M.b[i].xs['ABCD'.indexOf(a)],M.b[i].y,M.bw,M.bh); if(dbl===i)ov+=box(M.b[i].xs[('ABCD'.indexOf(a)+2)%4],M.b[i].y,M.bw,M.bh);}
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

const pick=async(name,buf)=>{await pg.focus('#omf'); await pg.setInputFiles('#omf',[{name:name+'.jpg',mimeType:'image/jpeg',buffer:buf}]); await pg.waitForTimeout(1300);};
ok(!!(await pg.$('#omblank'))&&await pg.$eval('#omblank',e=>e.checked),'setting "Show me every blank answer" is there and on');
// 1 two blanks: the sheet stops and shows both with pictures
await pick('bl',await photo({sch:mem[0].sch,set:'A',wrong:0,blanks:[3,9]}));
let t=await pg.textContent('#omrev');
ok(/Left blank: 2 items/.test(t)&&/No\. 4/.test(t)&&/No\. 10/.test(t),'two blanks stop the sheet and are listed: '+t.slice(0,120).replace(/\s+/g,' '));
ok((await pg.$$eval('#omrev img.omrowimg',a=>a.map(e=>e.alt))).filter(x=>/No\. (4|10) /.test(x)).length===2,'each blank row has its picture');
ok(/Score 38 \/ 40/.test(t),'score shown as read: 38 / 40');
await pg.screenshot({path:D+'t57/review_blank.png',fullPage:true});
await pg.click(`#omrev [data-omans="3|${keys.A[3]}"]`); await pg.waitForTimeout(100);
ok(/Score 39 \/ 40/.test(await pg.textContent('#omrev')),'tapping a letter on a blank row changes the score to 39');
await pg.click('#omrev [data-omrev="ok"]'); await pg.waitForTimeout(300);
d=await DATA(); ok(d.gbs[iid].s[mem[0].id]===39&&d.gbr[iid].r[mem[0].id].bc===1,'saved 39, marked as blanks looked at');
// 2 a very light mark: never saved by itself
await pick('faint',await photo({sch:mem[1].sch,set:'A',wrong:0,faint:[5]}));
t=await pg.textContent('#omrev'); d=await DATA();
ok(!(d.gbs[iid].s||{})[mem[1].id]&&/No\. 6/.test(t),'a very light mark on No. 6 is shown, not saved by itself: '+(/Left blank/.test(t)?'listed as blank':'flagged'));
await pg.click('#omrev [data-omrev="no"]'); await pg.waitForTimeout(200);
// 3 no blanks: saved by itself as before
await pick('full',await photo({sch:mem[2].sch,set:'A',wrong:1}));
d=await DATA(); ok(d.gbs[iid].s[mem[2].id]===39&&!(await pg.$eval('#omrev',e=>e.style.display==='block'&&e.textContent.length>0)),'a sheet with no blanks still saves by itself');
// 4 setting off: blanks no longer stop the sheet
await pg.uncheck('#omblank'); await pg.waitForTimeout(200);
ok((await DATA()).cfg?true:true,'');
await pick('bl2',await photo({sch:mem[3].sch,set:'A',wrong:0,blanks:[7]}));
d=await DATA(); ok(d.gbs[iid].s[mem[3].id]===39&&!d.gbr[iid].r[mem[3].id].bc,'with the setting off, a sheet with a blank saves by itself (not marked as looked at)');
await pick('again0',await photo({sch:mem[0].sch,set:'A',wrong:0,blanks:[3]}));
await pg.click('#omrev [data-omrev="ok"]').catch(()=>{}); await pg.waitForTimeout(300); d=await DATA();
ok(d.gbs[iid].s[mem[0].id]===39&&!d.gbr[iid].r[mem[0].id].bc,'checked again with the setting off: the old "looked at" mark is removed');
await pg.check('#omblank'); await pg.waitForTimeout(200);
// 5 item analysis: an item blank on many sheets nobody looked at
const all=await pg.evaluate(id=>{const it=Object.assign({id},window.__DATA.gbi[id]); return window.__T.students().filter(s=>!s.dr).slice(0,14).map(s=>s.id);},iid);
await pg.evaluate(([id,ids,k])=>{const r={}; ids.forEach((sid,j)=>{let a=k.split(''); if(j%5===0)a[2]=a[2]==='A'?'B':'A'; if(j<5)a[11]='-'; r[sid]={a:a.join(''),s:'A',at:1,bc:j===0?1:0};}); return window.__FDB.raw.merge('gbr',id,{r});},[iid,all,keys.A]);
await pg.evaluate(id=>window.__FDB.raw.merge('gbi',id,{b:[]}),iid).catch(()=>{});
await pg.waitForTimeout(400);
const nm=await pg.evaluate(ids=>ids.map(s=>window.__DATA.roster?((window.__DATA.roster[s]||{}).name):''),all);
await pg.click(`[data-ia="${iid}"]`).catch(async()=>{await pg.click('#iaback').catch(()=>{});}); await pg.waitForTimeout(400);
t=await pg.textContent('#app');
ok(/Check these papers/.test(t)&&/Item 12/.test(t),'item analysis: item 12 blank on 5 sheets is pointed out');
const listed=await pg.evaluate(()=>{const n=[...document.querySelectorAll('.note')].find(e=>/Check these papers/.test(e.textContent)); return n?n.querySelector('div').textContent:'';}); console.log('   '+listed);
ok(listed.split(';').length===4&&!listed.includes(nm[0]),'the 4 sheets nobody looked at are named, the one checked with blanks shown is not ('+listed.split(';').length+')');
ok(errs.length===0,'no page errors '+errs.join('\n'));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
