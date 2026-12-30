const {chromium}=require('playwright');
const GRP={classes:'@setup',totals:'@totalsg',import:'@setup',roster:'@setup',cards:'@setup',terms:'@setup',fix:'@care',backup:'@care',log:'@care'};
async function go(pg,t){if(GRP[t]){await pg.click(`[data-tab="${GRP[t]}"]`);await pg.waitForTimeout(150);} await pg.click(`[data-tab="${t}"]`);}

(async()=>{const b=await chromium.launch();
const pg=await b.newPage({viewport:{width:430,height:950},deviceScaleFactor:2});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.route('**/jszip.min.js',r=>r.fulfill({path:(require('../lib').W+'node_modules/jszip/dist/jszip.min.js'),contentType:'application/javascript'}));
await pg.goto('file://'+require('../lib').W+'preview.html?terms&gb'); await pg.waitForTimeout(1500); await pg.evaluate(()=>{const S=window.__T.students(); window.__T.award(S[0].id,3); window.__T.award(S[1].id,1);}); await pg.waitForTimeout(200); console.log('day records before closing:',await pg.evaluate(()=>Object.keys(window.__DATA.awd||{}).length));
await pg.waitForTimeout(2500);
await go(pg,'backup'); await pg.waitForTimeout(600);
const T=()=>pg.evaluate(()=>document.getElementById('toast').textContent);
// 1. save a copy now
await pg.click('#snapnow'); await pg.waitForTimeout(1200);
console.log('after Save a copy now:', await T());
let n=await pg.evaluate(()=>document.querySelectorAll('[data-snr]').length);
console.log('copies listed:',n);
// 2. open a copy -> should load it as a pending restore
await pg.click('[data-snr]'); await pg.waitForTimeout(900);
console.log('after Open:', await T());
const pending=await pg.evaluate(()=>!!document.getElementById('bkgo'));
console.log('restore ready:',pending);
await pg.click('#bkcancel'); await pg.waitForTimeout(400); await go(pg,'terms'); await pg.waitForTimeout(400);
// 3. name the term, then close it
await pg.fill('#pnm','2026-2027 1st Sem'); await pg.click('#psave'); await pg.waitForTimeout(600);
console.log('after naming:', await T());
await pg.fill('#pnew','2026-2027 2nd Sem');
await pg.click('#tclose'); await pg.waitForTimeout(300); await pg.click('#tclose');
await pg.waitForTimeout(2500);
console.log('after closing the term:', await T());
const st=await pg.evaluate(()=>({period:document.querySelector('.tag')?document.querySelector('.tag').textContent:'',
  periodsListed:document.body.textContent.indexOf('1st Sem')>=0,
  awards:document.querySelectorAll('[data-snr]').length}));
console.log(st);
console.log('closed term list:',await pg.evaluate(()=>[...document.querySelectorAll('[data-snr]')].map(e=>e.closest('div').textContent.slice(0,40))));
console.log('collections left:',await pg.evaluate(()=>['awards','awd','att2','gbi','gbs','attsum'].map(k=>k+'='+Object.keys(window.__DATA[k]||{}).length).join(' ')),'| terms:',JSON.stringify(await pg.evaluate(()=>window.__DATA.config.f&&window.__DATA.config.f.terms)));
await go(pg,'totals'); await pg.waitForTimeout(600);
const cleared=await pg.evaluate(()=>document.body.textContent.indexOf('Nothing to show yet')>=0||document.body.textContent.indexOf('No students yet')>=0);
console.log('term data cleared in Totals:',cleared);
console.log('errors:',errs.length?errs.slice(0,4):'none');
await pg.screenshot({path:'term.png',fullPage:false});
await b.close();})();
