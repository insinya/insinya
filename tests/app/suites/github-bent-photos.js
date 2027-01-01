// Photos GitHub's computer made of folded 200-item sheets (v102): those exact pixels stay read.
/* v102: photos GitHub's own computer made in the stress tests, folded 200-item sheets at 4% that v101 refused or marked near the limit.
   Kept so those exact pixels stay read: every answer right or asked about, the ID and set right. */
const {chromium}=require('playwright'); const fs=require('fs');
const DIR=require('../lib').W+'gh-bent/', PREV=process.env.PREVIEW||require('../lib').W+'preview.html';
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
process.on('unhandledRejection',e=>{console.log('FAIL stopped: '+String(e&&e.message||e).split('\n')[0].slice(0,300)); process.exit(1);});
(async()=>{const b=await chromium.launch(); const pg=await b.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|jsdelivr|cdnjs/,r=>r.abort());
await pg.goto('file://'+PREV+'?terms&gb'); await pg.waitForTimeout(1500);
const files=fs.readdirSync(DIR).filter(f=>/\.jpg$/.test(f)).sort();
ok(files.length>=2,'GitHub\'s photos are here ('+files.length+')');
for(const f of files){const meta=JSON.parse(fs.readFileSync(DIR+f.replace(/\.jpg$/,'.json')));
  const r=await pg.evaluate(async([b64,o])=>{const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const x=c.getContext('2d'); x.drawImage(im,0,0);
    const r=window.__T.omRead(x.getImageData(0,0,c.width,c.height),o); return {ok:r.ok,why:r.why,ans:r.ok?r.ans.join(''):'',fli:r.ok?r.fl.map(f=>f.i):[],set:r.set,idd:r.idd,eu:r.edgeU};},[fs.readFileSync(DIR+f).toString('base64'),meta.sheet]);
  let w=0; if(r.ok)for(let i=0;i<meta.answers.length;i++)if(r.ans[i]!==meta.answers[i]&&r.fli.indexOf(i)<0)w++;
  ok(r.ok&&w===0&&r.set===meta.set&&r.idd===String(meta.id).replace(/\D/g,''),`${f}: read, ${w} wrong unasked, ${r.fli.length} asked, set ${r.set}, ID ${r.ok&&r.idd===String(meta.id).replace(/\D/g,'')?'right':r.idd}`+(r.ok?'':' (not read: '+r.why+')'));
  ok(r.ok&&(r.eu||0)<4.5,`${f}: inside the edge limit (${r.eu} of 4.5 mm)`);}
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
console.log(fails?fails+' FAILED':'ALL PASS'); await b.close();})();
