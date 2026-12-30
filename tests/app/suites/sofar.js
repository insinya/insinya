// v74: a grade that is not final shows as # in the student's record (tile, Grades line, totals rows),
// tapping it shows the grade so far, final grades still show as numbers, Consideration keeps numbers.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
await pg.click('.tabs [data-tab="@totalsg"]'); await pg.click('.subtabs [data-tab="totals"]');
const seen={tileHash:0,tileNum:0,rowHash:0,rowNum:0,semHash:0};
for(const term of ['p','m','s','f','']){
  await pg.click('[data-term="'+term+'"]'); await pg.waitForTimeout(250);
  const ids=await pg.$$eval('table.tt tr.clk',e=>e.map(x=>x.getAttribute('data-ex')));
  for(const id of ids.slice(0,12)){
    await pg.click('table.tt tr.clk[data-ex="'+id+'"]'); await pg.waitForTimeout(150);
    const r=await pg.evaluate(([id,term])=>{const T=window.__T, s=T.students().find(x=>x.id===id), g=term?T.gradeOf(s,term):T.finalOf(s), v=term?g.r:g.v;
      const panel=document.querySelector('tr.ttopen + tr')||document.querySelector('.ttdet')||document; const tiles=[...panel.querySelectorAll('.rtiles > div')];
      const gt=tiles.find(d=>/Grade|Final rating|Not final yet/.test(d.querySelector('span').textContent));
      const tot=panel.querySelector('table.gb tr.gtot td:last-child'); const sum=panel.querySelector('details[data-rsec="gr"] > summary');
      return {v:v===null?null:T.fmtR(v),full:g.full,pct:g.pct===undefined?null:g.pct,tileV:gt&&gt.querySelector('b').textContent,tileL:gt&&gt.querySelector('span').textContent,
        tileSf:gt&&gt.querySelector('b').getAttribute('data-sf'),tot:tot&&tot.textContent.trim(),totSf:tot&&tot.querySelector('[data-sf]')&&tot.querySelector('[data-sf]').getAttribute('data-sf'),sum:sum&&sum.textContent};},[id,term]);
    const tag=(term||'sem')+' '+id;
    if(r.v===null){ok(r.tileV==='–',tag+': no grade shows –');}
    else if(r.full){ok(r.tileV===r.v&&!r.tileSf,tag+': final grade '+r.v+' shown as a number'); seen.tileNum++; if(r.tot!==null){ok(r.tot===r.v,tag+': totals row '+r.tot); seen.rowNum++;}}
    else{ok(r.tileV==='#'&&r.tileSf===r.v&&/^Not final yet/.test(r.tileL)&&!r.tileL.includes(r.v),tag+': unfinished shown as # ("'+r.tileL+'"), so far '+r.tileSf); seen.tileHash++;
      if(term&&r.pct!==null)ok(r.tileL.includes(r.pct+'% so far'),tag+': tile gives the % so far');
      if(r.tot!==null){ok(r.tot==='#'&&r.totSf===r.v,tag+': totals row shows # (so far '+r.totSf+')'); term?seen.rowHash++:seen.semHash++;}
      if(r.sum)ok(!r.sum.includes(r.v+' so far')&&r.sum.includes('not final yet'),tag+': Grades line says not final yet');}
    await pg.click('table.tt tr.clk[data-ex="'+id+'"]'); await pg.waitForTimeout(100);
  }
}
console.log('   seen',JSON.stringify(seen));
ok(seen.tileHash>5&&seen.tileNum>0&&seen.rowHash>0,'both kinds of grade were met');
// tapping the tile # shows the grade so far and keeps the record open
const tt=await pg.evaluate(()=>{const T=window.__T; for(const t of ['p','m','s','f'])if(T.students().some(s=>{const g=T.gradeOf(s,t); return g.r!==null&&!g.full;}))return t; return null;});
let id=null; if(tt){await pg.click('[data-term="'+tt+'"]'); await pg.waitForTimeout(250);
id=await pg.evaluate(tt=>{const T=window.__T; const s=T.students().find(s=>{const g=T.gradeOf(s,tt); return g.r!==null&&!g.full&&document.querySelector('table.tt tr.clk[data-ex="'+s.id+'"]');}); return s&&s.id;},tt);}
await pg.evaluate(t=>window.__tt=t,tt); ok(!!id,'a student with an unfinished term ('+tt+')');
if(id){await pg.click('table.tt tr.clk[data-ex="'+id+'"]'); await pg.waitForTimeout(200);
  const want=await pg.evaluate(id=>{const T=window.__T; return T.fmtR(T.gradeOf(T.students().find(x=>x.id===id),window.__tt).r);},id);
  await pg.click('.rtiles b.tsf'); await pg.waitForTimeout(200);
  ok((await pg.textContent('body')).includes('Not final yet · so far '+want),'tap the tile # shows "so far '+want+'"');
  ok(!!(await pg.$('tr.ttopen'))&&!!(await pg.$('.rtiles')),'the record stays open');
  await pg.focus('.rtiles b.tsf'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(150);
  ok((await pg.textContent('body')).includes('so far '+want),'Enter on the tile # also shows it');
  const gs=await pg.$('details[data-rsec="gr"] > summary'); if(gs){await gs.click(); await pg.waitForTimeout(200);}
  const rowHash=await pg.$('table.gb tr.gtot .hash'); ok(!!rowHash,'the totals row shows a # to tap');
  if(rowHash){await rowHash.click(); await pg.waitForTimeout(150); ok(!!(await pg.$('tr.ttopen'))&&!!(await pg.$('details[data-rsec="gr"][open]')),'tap the totals-row # keeps the record and Grades open');}
  // Consideration still shows numbers
  const cs=await pg.$('details[data-rsec="rz"] > summary'); if(cs){await cs.click(); await pg.waitForTimeout(300);}
  const rz=await pg.evaluate(()=>{const t=[...document.querySelectorAll('table.rzt2 tr.gtot')].pop(); return t&&t.innerHTML;});
  ok(rz&&/\d\.\d\d/.test(rz)&&!rz.includes('#'),'Consideration keeps the number: '+(rz||'').replace(/\s+/g,' ').slice(0,80));}
ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
