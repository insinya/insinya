// "Scan cards, type scores" for a whole class: 321 papers in random order, typed on the keypad and on a keyboard, with the
// slips a teacher makes (a score over the highest, a typo fixed with backspace, a paper skipped and done later, the same
// card again, a decimal, a zero, a card of a student whose block did not take the quiz, a card that is not a card).
// At the end every stored score must equal what was meant, and nothing else may change.
const {chromium}=require('playwright'); const D=require('../lib').W;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
const rng=s=>()=>{s=(s*1103515245+12345)&0x7fffffff; return s/0x7fffffff;}; const R=rng(77);
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message.slice(0,200)));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb&big',{timeout:180000}); await pg.waitForTimeout(1500);
const all=await pg.evaluate(()=>window.__T.students().map(s=>({id:s.id,name:s.name,sch:s.sch,blk:s.blk,dr:!!s.dr})));
const blocks=[...new Set(all.map(s=>s.blk))].sort(), mine=blocks.slice(0,14), notMine=blocks.slice(14);
await pg.evaluate(mine=>{const F=window.__FDB.raw; F.set('gbi','qz',{t:'p',c:'q',n:'Quiz 3',mx:30,day:20261205,b:mine,ts:1}); F.set('gbs','qz',{s:{}});},mine);
await pg.waitForTimeout(300);
const before=await pg.evaluate(()=>JSON.stringify(Object.keys(window.__DATA.gbs).filter(k=>k!=='qz').map(k=>[k,window.__DATA.gbs[k]])));
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(300); await pg.click('[data-gbt="p"]'); await pg.waitForTimeout(200);
await pg.click('[data-gbo="qz"]'); await pg.waitForTimeout(400);
await pg.click('[data-gbhw="s"]').catch(()=>{}); await pg.waitForTimeout(150); await pg.click('#gbscan'); await pg.waitForTimeout(400);
const takers=all.filter(s=>mine.includes(s.blk)&&!s.dr), outsiders=all.filter(s=>notMine.includes(s.blk));
const want={}; let n=0, refusedOver=0, typos=0, skipped=[], kb=0, pad=0;
const card=s=>R()<.5?'TMC card #'+s.id:s.sch+' - '+s.name; // QR cards and plain-text cards
const scan=async t=>{await pg.evaluate(t=>window.__T.scHandle(t),t); await pg.waitForTimeout(25);};
const type=async v=>{if(R()<.5){kb++; for(const ch of v)await pg.keyboard.press(ch==='.'?'Period':ch);} else {pad++; for(const ch of v)await pg.click(`[data-kp="${ch}"]`);}};
const save=async()=>{if(R()<.5)await pg.keyboard.press('Enter'); else await pg.click('[data-kp="ok"]'); await pg.waitForTimeout(25);};
const order=takers.slice().sort(()=>R()-.5);
for(const s of order){
  const v=R()<.05?'0':R()<.15?String(Math.floor(R()*30))+'.5':String(Math.floor(R()*31));
  await scan(card(s));
  if(R()<.04){await pg.click('[data-kp="skip"]'); skipped.push([s,v]); continue;}
  if(R()<.06){await type(String(31+Math.floor(R()*60))); await save(); refusedOver++;} // over the highest: refused, typed again
  if(R()<.08){await type('9'); await pg.click('[data-kp="\u232b"]'); typos++;}
  await type(v); await save(); want[s.id]=Number(v); n++;
}
// papers set aside, done at the end
for(const [s,v] of skipped){await scan(s.sch+' - '+s.name); await type(v); await save(); want[s.id]=Number(v);}
// a paper scored again later (the teacher re-checked it): the card says what it has now, the new score replaces it
const re=order[10]; await pg.evaluate(()=>{});
await scan('TMC card #'+re.id+' '); const shown=await pg.textContent('#scres'); await type('7'); await save(); want[re.id]=7;
// the same card read twice in a row by the camera: the second read is ignored, nothing opens over the first
const tw=order[20]; await scan('TMC card #'+tw.id); await type('1'); const v1=await pg.evaluate(()=>document.getElementById('kpv').textContent); await save(); want[tw.id]=1;
await scan('TMC card #'+tw.id); const reopened=await pg.$('#scanov [data-kp="ok"]')&&(await pg.evaluate(()=>document.getElementById('kpv')&&document.getElementById('kpv').textContent.trim()===''));
// a student whose block does not take this quiz; and text that is not a card
await scan('TMC card #'+outsiders[0].id); const outMsg=await pg.textContent('#scres');
await scan('https://example.com/not-a-card'); const junk=await pg.textContent('#scres');
await pg.waitForTimeout(500);
const got=await pg.evaluate(()=>JSON.parse(JSON.stringify((window.__DATA.gbs.qz||{}).s||{})));
const diff=Object.keys(want).filter(k=>got[k]!==want[k]).map(k=>all.find(s=>s.id===k).name+' '+got[k]+'\u2260'+want[k]);
const extra=Object.keys(got).filter(k=>!(k in want));
ok(Object.keys(want).length===takers.length,`all ${takers.length} students of ${mine.length} blocks scored`);
ok(!diff.length&&!extra.length,`every stored score is exactly the one meant (${kb} typed on a keyboard, ${pad} on the keypad, ${refusedOver} over-the-highest refused and retyped, ${typos} typos fixed, ${skipped.length} skipped and done later)`+(diff.length?': '+diff.slice(0,4).join('; '):'')+(extra.length?' extra: '+extra.length:''));
ok(/now \d/.test(shown),'scanning a scored paper again shows its score first ("'+shown.replace(/\s+/g,' ').slice(0,60)+'")');
ok(!reopened,'the same card read twice in a row does not open a second, empty entry');
ok(/not given/.test(outMsg)&&!(outsiders[0].id in got),'a card from a block that did not take the quiz is refused');
ok(/Not a student card/.test(junk),'a QR that is not a card is named as such');
const after=await pg.evaluate(()=>JSON.stringify(Object.keys(window.__DATA.gbs).filter(k=>k!=='qz').map(k=>[k,window.__DATA.gbs[k]])));
ok(after===before,'no other quiz or exam changed');
const listN=await pg.evaluate(()=>document.getElementById('scn').textContent);
ok(/\d+ scored this session/.test(listN),'the session counter shows: '+listN);
// a dropped student's card
const dropped=all.find(s=>s.dr&&mine.includes(s.blk));
if(dropped){await scan('TMC card #'+dropped.id); const m=await pg.textContent('#scres'); console.log('   a dropped student\u2019s card: '+m.replace(/\s+/g,' ').slice(0,120)); await pg.click('[data-kp="skip"]').catch(()=>{});}
ok(!errs.length,'no script errors '+errs.slice(0,3).join(' | '));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
