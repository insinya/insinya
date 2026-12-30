const {chromium}=require('playwright');
const GRP={classes:"@setup",totals:'@totalsg',recs:'@totalsg',import:'@setup',roster:'@setup',cards:'@setup',terms:'@setup',fix:'@care',backup:'@care',log:'@care'};
async function go(pg,t){ if(GRP[t]){await pg.click(`.tabs [data-tab="${GRP[t]}"]`); await pg.waitForTimeout(80); await pg.click(`.subtabs [data-tab="${t}"]`);} else await pg.click(`.tabs [data-tab="${t}"]`); await pg.waitForTimeout(150);}
(async()=>{const b=await chromium.launch();
for(const q of ['?terms&gb','?big','?noatt','?big&terms&gb']){
 const pg=await b.newPage({viewport:{width:390,height:900}});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load|fonts|ERR_|Fetch API cannot load file:/.test(m.text()))errs.push('console: '+m.text())});
 await pg.route(/cdnjs|gstatic|googleapis|jsdelivr/,r=>r.abort());
 await pg.goto('file://'+require('../lib').W+'preview.html'+q); await pg.waitForTimeout(1500);
 const times={};
 for(const t of ['award','roll','scan','scores','home','totals','recs','classes','import','roster','cards','terms','fix','backup','log']){const t0=Date.now(); await go(pg,t); times[t]=Date.now()-t0;}
 // term chips on totals
 await go(pg,'totals'); for(const k of ['p','m','s','f','']){await pg.click(`[data-term="${k}"]`); await pg.waitForTimeout(60);}
 await go(pg,'home'); for(const k of ['p','']){const e=await pg.$(`[data-term="${k}"]`); if(e)await e.click();}
 for(const k of ['a','p','q','g']){const e=await pg.$(`[data-brk="${k}"]`); if(e){await e.click(); await pg.waitForTimeout(60);}}
 console.log(q,'errors:',errs.length?errs.slice(0,5):'none','| ms:',JSON.stringify(times));
 await pg.close();}
await b.close();})();
