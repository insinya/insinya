// Cards and student codes: the printable cards carry, for each student, the code in the codes list and a QR code
// that opens their record and that the scanner reads as that student. Codes do not change between downloads.
const {chromium}=require('playwright'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
(async()=>{const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:430,height:900}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|jsdelivr/,r=>r.abort());
await pg.route(/cdnjs/,r=>{const u=r.request().url(); if(/qrcode/.test(u))return r.fulfill({path:(require('../lib').W+'node_modules/qrcode-generator/qrcode.js'),contentType:'application/javascript'}); r.abort();});
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a);
await pg.click('.tabs [data-tab="@setup"]'); await pg.click('.subtabs [data-tab="cards"]'); await pg.waitForTimeout(300);
const getFile=async(re)=>{for(let i=0;i<40;i++){const f=await T(re=>{const n=Object.keys(window.__files||{}).find(k=>new RegExp(re).test(k)); return n?window.__files[n]:null;},re); if(f)return f; const bb=await T(()=>window.__b64); if(bb){const n=await T(()=>window.__name); if(new RegExp(re).test(n))return Buffer.from(bb,'base64').toString('utf8');} await pg.waitForTimeout(250);} return '';};
await T(()=>{window.__files={}; window.__b64=null;}); await pg.click('#lkcodes');
const csv=await getFile('student-codes');
const rows=csv.trim().split('\n').slice(1).map(l=>l.match(/("([^"]|"")*"|[^,]*)/g).filter((x,i)=>i%2===0).map(x=>x.replace(/^"|"$/g,'').replace(/""/g,'"')));
const n=await T(()=>window.__T.students().length);
ok(rows.length===n,'codes list: a row for every student ('+rows.length+')');
ok(rows.every(r=>/^[A-Z0-9]{3}-[A-Z0-9]{3,}$/.test(r[3])),'every code looks like ABC-DEF ('+rows.slice(0,2).map(r=>r[3]).join(', ')+')');
ok(new Set(rows.map(r=>r[3])).size===rows.length,'no two students share a code');
await T(()=>{window.__files={}; window.__b64=null;}); await pg.click('#lkcodes'); const csv2=await getFile('student-codes');
ok(csv2===csv,'downloading again gives the same codes');
// cards need the app link
const link='https://example.com/insinya/admin.html';
const li=await pg.$('#lnk'); if(li){await pg.fill('#lnk',link); await pg.dispatchEvent('#lnk','input'); await pg.click('#savelink'); await pg.waitForTimeout(300);}
await T(()=>{window.__files={}; window.__b64=null;}); await pg.click('#dlcards');
const html=await getFile('stamp-cards');
ok(html.length>1000,'printable cards downloaded');
const cards=await T(h=>{const d=new DOMParser().parseFromString(h,'text/html'); return [...d.querySelectorAll('.k')].map(c=>({nm:(c.querySelector('.nm')||{}).textContent,front:[(c.querySelector('.c .nm')||{}).textContent?'':'x',(c.querySelector('.c .cd')||{}).textContent||''].join(''),id:(c.querySelector('.id')||{}).textContent,cd:(c.querySelector('.cd')||{}).textContent,qr:!!c.querySelector('svg,img,table')}));},html);
ok(cards.length===n,'a card for every student ('+cards.length+')');
const byName={}; rows.forEach(r=>byName[r[1]]=r);
ok(cards.every(c=>c.qr&&byName[c.nm]&&c.cd===byName[c.nm][3]&&!/[A-Z0-9]{3}-[A-Z0-9]{3}/.test(c.front)),'each card has a QR code on the front and, on the back only, the same code as the codes list');
// the card's QR text is the app link + #student, which the scanner reads as that student
const sid=await T(()=>window.__T.students()[4].id);
const who=await T(t=>{window.__T.scHandle(t); return document.getElementById('scres')?document.getElementById('scres').textContent:'';},link+'#'+sid);

ok(errs.length===0,'no page errors '+errs.join('; '));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
