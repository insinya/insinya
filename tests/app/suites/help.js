// v81: the Help tab. Every guide opens, reads cleanly and leads to the right screen; every button it names exists;
// the ? opens help for the screen you are on; search, the Getting started list, feedback, phone layout.
const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const STAGE=process.env.STAGE||require('path').join(__dirname,'..','..','..','admin.html');
(async()=>{
// 1. every button label named in a guide exists in the app (static: outside the help text itself)
const src=fs.readFileSync(STAGE,'utf8'), HGline=src.split('\n').find(l=>l.startsWith('var HG=')), rest=src.split('\n').filter(l=>!l.startsWith('var HG=')).join('\n');
const HG=JSON.parse(HGline.match(/^var HG=(\[.*?\]), HGL=/)[1]);
const labs=new Set(); HG.forEach(g=>[...(g.steps||[]),...(g.body||[]),g.tip||''].forEach(x=>(x.match(/\[\[(.+?)\]\]/g)||[]).forEach(m=>labs.add(m.slice(2,-2)))));
const u=s=>s.replace(/\u2019/g,'\\u2019'), DYN={'Add a quiz':/'Add '\+|Add a(n)?'/,'Give them back':/>Give '\+\(L\.back===1\?'it':'them'\)\+' back/};
const miss=[...labs].filter(l=>{if(DYN[l])return !DYN[l].test(rest); return !['>'+l+'<',"'"+l+"'",'"'+l+'"',"'"+l+'<','>'+l+"'",'>'+u(l)+'<',"'"+u(l),"'"+l+' ','>'+l+' '].some(p=>rest.includes(p));});
ok(labs.size>=40&&miss.length===0,labs.size+' button names in the guides all exist in the app'+(miss.length?' MISSING: '+miss.join(', '):''));
const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:390,height:844}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const T=(f,a)=>pg.evaluate(f,a), txt=async()=>(await pg.textContent('#app')).replace(/\s+/g,' ');
// 2. Tools: Help comes first
await pg.click('.tabs [data-tab="@care"]'); await pg.waitForTimeout(250);
ok(await T(()=>window.__T.tab())==='guide','Tools opens on Help first');
let t=await txt(); ok(/I want to…/.test(t)&&/Something’s wrong\?/.test(t)&&/How it works/.test(t)&&/Words used in the app/.test(t),'Help shows I want to…, Something’s wrong?, How it works and the words list');
ok(!(await pg.$('.hq')),'no ? button on the Help screen itself');
// 3. every guide opens, reads cleanly, and Take me there lands on its screen
let bad=[], land=[], rel=0;
for(const g of HG){
  await pg.click('.tabs [data-tab="@care"]'); await pg.waitForTimeout(60); await pg.click('[data-tab="guide"]'); await pg.waitForTimeout(80);
  if(await pg.$('#hgback')){await pg.click('#hgback'); await pg.waitForTimeout(60);}
  await pg.click(`[data-hg="${g.id}"]`); await pg.waitForTimeout(80);
  const h=await pg.textContent('.hguide h2'), body=await pg.textContent('.hguide');
  if(h!==g.t||/\[\[|\]\]|\*\*|undefined|NaN/.test(body))bad.push(g.id);
  const chips=await pg.$$eval('.hguide .hchip',e=>e.length), want=[...(g.steps||[]),...(g.body||[]),g.tip||''].join(' ').split('[[').length-1;
  if(chips!==want)bad.push(g.id+' chips '+chips+'/'+want);
  rel+=await pg.$$eval('.hguide .hrow',e=>e.length);
  if(g.go){await pg.click('#hggo'); await pg.waitForTimeout(120); const at=await T(()=>window.__T.tab()); if(at!==g.go)land.push(g.id+'→'+at);
    else if(!(await pg.$('.hq')))land.push(g.id+' no ?');}
}
ok(bad.length===0,'all '+HG.length+' guides open with their title and no leftover marks or blanks'+(bad.length?' BAD: '+bad.join(', '):''));
ok(land.length===0,'every “Take me there” lands on its screen ('+HG.filter(g=>g.go).length+' checked)'+(land.length?' BAD: '+land.join(', '):''));
ok(rel===HG.reduce((n,g)=>n+(g.rel||[]).length,0),'every related link shows ('+rel+')');
// 4. the ? on a screen opens help for that screen
await pg.click('.tabs [data-tab="scores"]'); await pg.waitForTimeout(250);
await pg.click('.hq'); await pg.waitForTimeout(150);
t=await txt(); ok(await T(()=>window.__T.tab())==='guide'&&/For the Scores screen/.test(t),'? on Scores opens “For the Scores screen”');
const sc=await pg.$$eval('.hctx [data-hg]',e=>e.map(x=>x.getAttribute('data-hg')));
ok(sc.includes('quiz')&&sc.includes('importrec')&&sc.includes('f_wrongscore')&&sc.includes('h_grade'),'it lists recording scores, bringing in a class record, a wrong score and how grades work');
const ctxs=[...new Set(HG.flatMap(g=>g.ctx||[]))], nohelp=[];
for(const c of ['home','award','roll','scan','scores','totals','roster','terms','cards','backup']){if(!HG.some(g=>(g.ctx||[]).includes(c)))nohelp.push(c);}
ok(nohelp.length===0,'every main screen has help of its own'+(nohelp.length?' NONE for: '+nohelp:''));
// the ? is on every top screen
const noq=[]; for(const k of ['home','award','roll','scan','scores','@totalsg','@setup']){await pg.click(`.tabs [data-tab="${k}"]`); await pg.waitForTimeout(120); if(!(await pg.$('.hq')))noq.push(k);}
ok(noq.length===0,'the ? is on every screen'+(noq.length?' MISSING: '+noq:''));
// the screen help goes away once you leave: opening Help from Tools later shows the plain index
await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(100); await pg.click('.tabs [data-tab="@care"]'); await pg.waitForTimeout(60); await pg.click('[data-tab="guide"]'); await pg.waitForTimeout(100);
ok(!(await pg.$('.hctx')),'after leaving, Help from Tools no longer shows the Scores list');
// 5. search
await pg.click('.tabs [data-tab="@care"]'); await pg.waitForTimeout(100); await pg.click('[data-tab="guide"]'); await pg.waitForTimeout(100); if(await pg.$('#hgback')){await pg.click('#hgback'); await pg.waitForTimeout(80);}
await pg.click('#hgq'); await pg.keyboard.type('points',{delay:20}); await pg.waitForTimeout(150);
ok(await T(()=>document.activeElement&&document.activeElement.id)==='hgq'&&await pg.inputValue('#hgq')==='points','typing keeps the cursor in the search box');
let found=await pg.$$eval('[data-hg]',e=>e.map(x=>x.getAttribute('data-hg'))); ok(found.includes('usepts')&&found.includes('h_stamps')&&!found.includes('roll'),'“points” finds Use points and Stamp points, not Roll call');
await pg.fill('#hgq','wrong block'); await pg.dispatchEvent('#hgq','input'); await pg.waitForTimeout(120);
found=await pg.$$eval('[data-hg]',e=>e.map(x=>x.getAttribute('data-hg'))); ok(found.includes('h_block')&&found.includes('move'),'“wrong block” finds the block guides');
await pg.fill('#hgq','zzqx'); await pg.dispatchEvent('#hgq','input'); await pg.waitForTimeout(120);
ok(/Nothing matches “zzqx”/.test(await txt()),'no match says so');
await pg.fill('#hgq',''); await pg.dispatchEvent('#hgq','input'); await pg.waitForTimeout(120);
// 6. Getting started list
const ck=await T(()=>window.__T.hgChecks()); ok(ck.length===5&&ck[0].ok===true,'Getting started: class list ticked when students exist');
const shown=!!(await pg.$('.hstart'));
ok(shown===(ck.some(c=>!c.ok)),'the list shows only while something is left ('+ck.filter(c=>c.ok).length+' of 5 done)');
if(shown){ok(await pg.$$eval('.hstart [data-hg]',e=>e.length)===ck.filter(c=>!c.ok).length,'each step not done has a Show me');
  await pg.click('#hgckhide'); await pg.waitForTimeout(120); ok(!(await pg.$('.hstart')),'Hide this list hides it');
  await T(()=>localStorage.removeItem('hgck'));}
await T(()=>{const f=window.__FDB.raw.merge; f('config','f',{pub:1,bk:Date.now()});}); await pg.waitForTimeout(400);
await T(()=>window.__T.render()); await pg.waitForTimeout(150);
const ck2=await T(()=>window.__T.hgChecks()); ok(ck2[3].ok&&ck2[4].ok,'publishing and backups tick their steps');
// 7. feedback: hidden in your own copy, shown in a teacher's copy
await pg.click('[data-hg="roll"]'); await pg.waitForTimeout(80);
if(/var FB_EMAIL='PASTE/.test(require('fs').readFileSync(require('path').join(__dirname,'..','..','..','admin.html'),'utf8')))ok(!!(await pg.$('[data-hgfb]')),'the teachers\u2019 copy: \u201cDid this help?\u201d shows');
else ok(!(await pg.$('[data-hgfb]')),'your copy: no “Did this help?” (you are the developer)');
await T(()=>{window.__T.setHA(false); window.__T.render();}); await pg.waitForTimeout(120);
ok(!!(await pg.$('[data-hgfb="n"]')),'a teacher’s copy: “Did this help?” shows');
await pg.click('[data-hgfb="n"]'); await pg.waitForTimeout(200);
ok(await T(()=>window.__T.tab())==='help'&&/Take roll call|Take today’s roll call/.test(await pg.textContent('#toast')),'“No, I’m still stuck” opens Messages, naming the guide');
await T(()=>{window.__T.setHA(true); window.__T.render();});
// 8. phone layout: nothing wider than the screen
await pg.click('.tabs [data-tab="@care"]'); await pg.waitForTimeout(100); await pg.click('[data-tab="guide"]'); await pg.waitForTimeout(100); if(await pg.$('#hgback')){await pg.click('#hgback'); await pg.waitForTimeout(80);}
let w=await T(()=>document.documentElement.scrollWidth); ok(w<=390,'Help fits a 390 px phone ('+w+' px)');
await T(()=>{const x=document.getElementById('toast'); if(x)x.className='';}); await pg.screenshot({path:D+'t65/help_390.png',fullPage:true});
await pg.click('[data-hg="usepts"]'); await pg.waitForTimeout(100); w=await T(()=>document.documentElement.scrollWidth); ok(w<=390,'a guide fits too ('+w+' px)');
await pg.screenshot({path:D+'t65/guide_390.png',fullPage:true});
await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(150); w=await T(()=>document.documentElement.scrollWidth); ok(w<=390,'the header with ? still fits ('+w+' px)');
await pg.screenshot({path:D+'t65/home_390.png'});
await pg.setViewportSize({width:320,height:700}); await pg.waitForTimeout(150); w=await T(()=>document.documentElement.scrollWidth); ok(w<=320,'and on a small 320 px phone ('+w+' px)');
await pg.screenshot({path:D+'t65/home_320.png'});
// 9. a new teacher: the list shows what is left, and Show me opens the right guide
await pg.setViewportSize({width:390,height:844}); await pg.goto('file://'+D+'preview.html?noatt'); await pg.waitForTimeout(1500);
await pg.click('.tabs [data-tab="@care"]'); await pg.waitForTimeout(150);
t=await txt(); ok(/Getting started\s*3 of 5 done/.test(t),'no term dates and no roll call yet: “Getting started, 3 of 5 done”');
ok(JSON.stringify(await pg.$$eval('.hstart [data-hg]',e=>e.map(x=>x.getAttribute('data-hg'))))==='["terms","roll"]','Show me for exactly the two steps left');
await pg.click('.hstart [data-hg="terms"]'); await pg.waitForTimeout(100); ok(await pg.textContent('.hguide h2')==='Set the term dates','Show me opens “Set the term dates”');
await pg.click('#hggo'); await pg.waitForTimeout(150); ok(await T(()=>window.__T.tab())==='terms'&&!!(await pg.$('#tssave')),'and Take me there opens Terms, where Save the dates is');
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
