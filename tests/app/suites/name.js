// v84: the app is called Insinya. The wordmark is Lora "nsinya" after a drawn i whose dot is a gold banner.
// It shows in the app and on the students' page; no screen says Class Status or an older name.
const {chromium}=require('playwright'); const fs=require('fs'); const D=require('../lib').W; let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c)fails++;};
const STAGE=process.env.STAGE||require('path').join(__dirname,'..','..','..','admin.html');
(async()=>{
const src=fs.readFileSync(STAGE,'utf8');
const left=src.split('\n').filter(l=>/Class Status/.test(l));
ok(left.length===1&&/CLASS-STATUS-LOADER v2/.test(left[0]),'"Class Status" is left only in the check that recognises old student pages');
if(/var FB_EMAIL='PASTE/.test(src))ok(!/class-status-9b74d/.test(src),'the teachers\u2019 copy carries no class Firebase project'); else ok((src.match(/class-status-9b74d/g)||[]).length===2,'the Firebase project is unchanged (data stays where it is)');
ok(/<title>Insinya \(instructor\)<\/title>/.test(src)&&/<title>Insinya<\/title>\n<link/.test(src),'tab titles say Insinya');
ok(!/tudlo/i.test(src)&&!/Ang libreng/.test(src),'no older name or Filipino tagline is left');
ok(!/free class record/.test(src)&&/Made with Insinya, a class record you can trust/.test(src),'v85: the tagline is "A class record you can trust" everywhere, the QR poster too');
ok(!/assistant/i.test(src),'v85: no message tells a teacher to ask an assistant');
ok(/^<!DOCTYPE html>\n<!--\n  Insinya: a class record you can trust\.\n  Copyright \(C\) 2026 Ryan Greg/.test(src)&&/either version 3 of the License, or\n  \(at your option\) any later version/.test(src)&&/SPDX-License-Identifier: AGPL-3\.0-or-later/.test(src),'v86: admin.html opens with the copyright and AGPL v3-or-later notice');
ok(/<template id="lookup-tpl"><head><!-- Insinya students' page\. Copyright \(C\) 2026 Ryan Greg\. Free software under the GNU AGPL v3 or later\. Source code: https:\/\/github\.com\/insinya\/insinya -->/.test(src),'v86: the students\' page carries a short notice with the source code link');
ok(/Nothing was lost, and Insinya will check again tomorrow/.test(src)&&/too large to publish, so nothing was published. The students\\' page still shows the last version/.test(src),'v85: the two old "assistant" messages now say what happened and what happens next');
ok(!/M4\.5 19\.5V14\.2/.test(src)&&!/M1 15\.5V10\.6/.test(src),'the old hills logo is gone from the app and the tab icons');
const b=await chromium.launch(); const pg=await b.newPage({viewport:{width:1100,height:800}}); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.waitForTimeout(1500);
const txt=async()=>(await pg.evaluate(()=>document.body.innerText)).replace(/\s+/g,' ');
ok(await pg.title()==='Insinya (instructor)','the browser tab says Insinya (instructor)');
ok(await pg.$eval('.sbrand .wm',e=>e.getAttribute('aria-label'))==='Insinya'&&/A class record you can trust/.test(await pg.textContent('.sbrand')),'the side menu shows Insinya with its tagline');
ok(await pg.$eval('.mast .mark .wm',e=>e.getAttribute('aria-label'))==='Insinya','Home shows Insinya');
ok(await pg.$eval('.sbrand .wm .wi',e=>getComputedStyle(e).fill)==='rgb(245, 197, 66)','the banner i is gold on teal');
ok(await pg.$eval('.sbrand .wm',e=>e.getAttribute('role')==='img'&&e.querySelector('svg').getAttribute('aria-hidden')==='true'),'screen readers read it as one word, Insinya');
ok(!(await pg.$('.sbrand svg[width="26"]')),'the side menu shows the wordmark without a second i tile');
let bad=[]; for(const k of ['home','award','roll','scan','scores','@totalsg','@setup','@care']){await pg.click(`.tabs [data-tab="${k}"]`); await pg.waitForTimeout(150); const t=await txt(); if(/Class Status|tudlo/i.test(t))bad.push(k);}
ok(bad.length===0,'no screen says Class Status or an older name'+(bad.length?': '+bad:''));
await pg.click('.tabs [data-tab="award"]'); await pg.waitForTimeout(150);
ok(await pg.$eval('.mast .brand',e=>!!e.querySelector('svg[width="26"]')),'other screens show the i tile beside the screen title');
ok(/return 'insinya'/.test(src)&&/insinya-students-page-qr/.test(src),'downloads are named insinya…');
ok(await pg.$eval('.sbrand .wm',e=>/Lora/.test(getComputedStyle(e).fontFamily)),'the wordmark is set in Lora');
ok(await pg.$eval('.sfoot',e=>getComputedStyle(e).display==='block'&&e.querySelector('a[href="https://insinya.github.io/"]').textContent==='About Insinya'&&e.querySelector('a[href="https://github.com/insinya/insinya"]').textContent==='Source code'&&/Made in Bohol, for teachers/.test(e.textContent)),'v86: on a computer the side menu ends with About Insinya, Source code and Made in Bohol');
await pg.click('.tabs [data-tab="@care"]'); await pg.waitForTimeout(150); await pg.click('[data-tab="guide"]'); await pg.waitForTimeout(150);
ok(await pg.$eval('#hgabout',e=>!!e.querySelector('a[href="https://insinya.github.io/"]')&&!!e.querySelector('a[href="https://github.com/insinya/insinya"]')&&/open source under the GNU AGPL/.test(e.textContent)&&/Version 20\d\d-\d\d-\d\d v\d+/.test(e.textContent)),'v86: Help ends with an About Insinya card: vision, source code, licence and version');
// the students' page
const lk=await pg.evaluate(()=>document.getElementById('lookup-tpl').innerHTML);
const p2=await b.newPage({viewport:{width:390,height:800}}); await p2.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
await p2.setContent('<!DOCTYPE html><html lang="en">'+lk+'</html>'); await p2.waitForTimeout(300);
ok(await p2.title()==='Insinya','the students\' page tab says Insinya');
ok(await p2.$eval('h1.wm [role="img"]',e=>e.getAttribute('aria-label'))==='Insinya','the students\' page shows Insinya');
ok(await p2.$eval('h1.wm .wi',e=>getComputedStyle(e).fill)==='rgb(245, 197, 66)','with the gold banner i there too');
ok(await p2.$eval('h1.wm',e=>/^["']?Lora\b/.test(getComputedStyle(e).fontFamily)),'and in the same serif as the app');
ok(!/Class Status/.test(await p2.textContent('body')),'and never says Class Status');
ok(await p2.$eval('#tt .stmp',e=>e.getAttribute('aria-hidden')==='true'&&e.querySelectorAll('circle').length===2&&getComputedStyle(e).color==='rgb(169, 124, 18)'),'v85: the stamp points tile carries the student stamp in deep gold');
await p2.screenshot({path:D+'t65/lookup_name.png',clip:{x:0,y:0,width:390,height:200}});
await pg.click('.tabs [data-tab="home"]'); await pg.waitForTimeout(200); await pg.screenshot({path:D+'t65/app_name.png',clip:{x:0,y:0,width:1100,height:260}});
await pg.setViewportSize({width:390,height:800}); await pg.waitForTimeout(200); await pg.screenshot({path:D+'t65/app_name_phone.png',clip:{x:0,y:0,width:390,height:220}});
ok(await pg.evaluate(()=>document.documentElement.scrollWidth)<=390,'the name fits on a phone');
ok(await pg.$eval('.sfoot',e=>getComputedStyle(e).display==='none'),'v86: on a phone the side-menu footer stays hidden (the Help card carries it)');
ok(errs.length===0,'no page errors'+(errs.length?': '+errs.join(' | '):''));
await b.close(); console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);})();
