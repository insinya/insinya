// v75: every class list follows one order: block, then males first (as in the class record), then surname, first name.
// "A to Z" in Setup -> Class list lists everyone by surname instead. Cards and the codes list carry each student's own code.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/qrcode/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/qrcode-generator/qrcode.js'),contentType:'application/javascript'}); r.abort();});
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
// give everyone a sex, mixed so that A to Z and males-first differ; leave one student unset
await T(()=>{const S=window.__T.students(); S.forEach((s,i)=>{if(i===5)return; window.__T.setRoster(s.id,{sex:i%3===0?'F':'M'});}); window.__T.render();});
await pg.waitForTimeout(300);
const S=await T(()=>window.__T.students().map(s=>({id:s.id,name:s.name,blk:s.blk,sex:s.sex,dr:s.dr})));
const byId={}; S.forEach(s=>byId[s.id]=s);
const last=n=>n.split(',')[0].trim().toLowerCase(), first=n=>(n.split(',')[1]||'').trim().toLowerCase();
const sx=s=>s.sex==='M'?0:s.sex==='F'?1:2;
// the order written out independently of the app
const want=(ids,az,oneBlock)=>ids.slice().sort((x,y)=>{const a=byId[x],c=byId[y];
  return (oneBlock?0:a.blk.localeCompare(c.blk,undefined,{numeric:true}))||(az?0:sx(a)-sx(c))||last(a.name).localeCompare(last(c.name))||first(a.name).localeCompare(first(c.name));});
const same=(got,exp)=>got.length===exp.length&&got.every((x,i)=>x===exp[i]);
const nm=ids=>ids.map(i=>byId[i]?byId[i].name.split(',')[0]+(byId[i].sex?'('+byId[i].sex+')':''):i).join(' ');
const files=async(re)=>{for(let i=0;i<40;i++){const f=await T(re=>{const n=Object.keys(window.__files||{}).find(k=>new RegExp(re).test(k)); return n?window.__files[n]:null;},re); if(f)return f; await pg.waitForTimeout(150);} return null;};

async function screens(az){
  const tag=az?'A to Z':'males first';
  // class list
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]'); await pg.waitForTimeout(250);
  let got=await pg.$$eval('[data-rman]',e=>e.map(x=>x.getAttribute('data-rman')));
  ok(same(got,want(got,az)),tag+': class list in order\n    '+nm(got));
  ok(got.length===S.length,tag+': class list shows everyone ('+got.length+')');
  // totals
  await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]'); await pg.click('[data-term=""]'); await pg.waitForTimeout(250);
  got=await pg.$$eval('table.tt tr.clk',e=>e.map(x=>x.getAttribute('data-ex')));
  ok(got.length>10&&same(got,want(got,az)),tag+': Totals table in order');
  // score sheet, each block
  await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(250);
  const terms=['p','m','s','f']; let sheets=0;
  for(const t of terms){await pg.click('[data-gbt="'+t+'"]').catch(()=>{}); await pg.waitForTimeout(150);
    const it=await pg.$('.row.clk[data-gbo]'); if(!it)continue; await it.click(); await pg.waitForTimeout(200);
    const bl=await pg.$$eval('#gbb option',e=>e.map(x=>x.value)).catch(()=>['']);
    for(const bb of (bl.length?bl:[''])){if(bl.length){await pg.selectOption('#gbb',bb); await pg.waitForTimeout(150);}
      got=await pg.$$eval('[data-gs]',e=>e.map(x=>x.getAttribute('data-gs'))); if(!got.length)continue; sheets++;
      ok(same(got,want(got,az,true)),tag+': score sheet '+t+' '+bb+' in order ('+got.length+')');}
    const back=await pg.$('#gbback'); if(back){await back.click(); await pg.waitForTimeout(150);}}
  ok(sheets>=2,tag+': score sheets checked ('+sheets+')');
  // roll call (list mode)
  await pg.click('.tabs [data-tab="roll"]'); await pg.waitForTimeout(200);
  for(const bb of ['BSIT 1A','BSIT 1B']){
    await pg.selectOption('#rcb',bb).catch(()=>{}); await pg.waitForTimeout(150); await pg.click('#rcallgo'); await pg.waitForTimeout(250);
    got=await pg.$$eval('[data-rcs$="|p"]',e=>e.map(x=>x.getAttribute('data-rcs').split('|')[0]));
    ok(got.length>5&&same(got,want(got,az,true)),tag+': roll call '+bb+' in order');
    const hd=await pg.$$eval('.rcg',e=>e.map(x=>x.textContent));
    ok(az?hd.length===0:(hd[0]==='Male'&&hd.includes('Female')),tag+': roll call headings '+JSON.stringify(hd));
    const c=await pg.$('#rccancel')||await pg.$('#rcback2')||null; await pg.evaluate(()=>{window.__T.rcClear(); window.__T.render();}); await pg.waitForTimeout(150);}
  // codes list and cards
  await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(250);
  await T(()=>{window.__files={}; window.__b64=null;}); await pg.click('#lkcodes'); const csv=await files('student-codes');
  const rows=csv.trim().split('\n').slice(1).map(l=>l.match(/("([^"]|"")*"|[^,]*)/g).filter((x,i)=>i%2===0).map(x=>x.replace(/^"|"$/g,'').replace(/""/g,'"')));
  const sch2id={}; S.forEach(s=>sch2id[(byId[s.id]&&s.id)]=s.id);
  const csvIds=await T(sch=>sch.map(x=>{const s=window.__T.students().find(s=>(s.sch||s.id)===x); return s?s.id:x;}),rows.map(r=>r[0]));
  ok(same(csvIds,want(csvIds,az)),tag+': codes list in order');
  const own=await T(ids=>Promise.all(ids.map(id=>window.__T.lkCodes([window.__T.students().find(s=>s.id===id)]).then(c=>c[0]))),csvIds);
  ok(rows.every((r,i)=>r[3]===own[i].slice(0,3)+'-'+own[i].slice(3)),tag+': every code in the list is that student\'s own code (worked out one by one)');
  const li=await pg.$('#lnk'); if(li){await pg.fill('#lnk','https://example.com/insinya/admin.html'); await pg.dispatchEvent('#lnk','input'); await pg.click('#savelink'); await pg.waitForTimeout(300);}
  await T(()=>{window.__files={}; window.__b64=null;}); await pg.click('#dlcards'); const html=await files('stamp-cards');
  const cards=await T(h=>{const d=new DOMParser().parseFromString(h,'text/html'); return [...d.querySelectorAll('.c')].map(c=>({nm:(c.querySelector('.nm')||{}).textContent,cd:(c.querySelector('.cd')||{}).textContent}));},html||'');
  const cardIds=await T(cs=>cs.map(c=>{const s=window.__T.students().find(s=>s.name===c.nm); return s?s.id:'?';}),cards);
  const ownC=await T(ids=>Promise.all(ids.map(id=>window.__T.lkCodes([window.__T.students().find(s=>s.id===id)]).then(c=>c[0]))),cardIds);
  ok(cards.length>10&&cards.every((c,i)=>c.cd==='Code: '+ownC[i].slice(0,3)+'-'+ownC[i].slice(3)),tag+': every card carries its own student\'s code ('+cards.length+' cards)');
  ok(same(cardIds,want(cardIds,az)),tag+': cards in order');
}
await screens(false);
// the student with no sex set comes last in their block
const unset=S.find(s=>!s.sex); const blkIds=S.filter(s=>s.blk===unset.blk&&!s.dr).map(s=>s.id);
const lst=await T(b=>window.__T.clsSort(window.__T.students().filter(s=>s.blk===b&&!s.dr),true).map(s=>s.id),unset.blk);
ok(lst[lst.length-1]===unset.id,'a student without M/F set is last in their block');
// switch to A to Z
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]'); await pg.waitForTimeout(250);
await pg.selectOption('#ordsel','a'); await pg.waitForTimeout(400);
ok(await T(()=>window.__T.cfg().ord==='a'),'the switch is saved');
await screens(true);
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="roster"]'); await pg.waitForTimeout(250);
await pg.selectOption('#ordsel','m'); await pg.waitForTimeout(300);
ok(await T(()=>window.__T.cfg().ord==='m'),'switched back to males first');
// nothing in the data changed because of sorting
const after=await T(()=>window.__T.students().map(s=>s.id+':'+s.blk+':'+s.sex).join(','));
ok(after===S.map(s=>s.id+':'+s.blk+':'+s.sex).join(','),'students, blocks and M/F unchanged by sorting');
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
