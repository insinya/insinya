const {chromium}=require('playwright'); const D=require('../lib').W;
(async()=>{const b=await chromium.launch();
for(const [tz,iso,want] of [['Asia/Manila','2026-12-21T16:30:00Z',20261222],['Asia/Manila','2026-12-22T15:59:00Z',20261222],['Asia/Manila','2026-12-22T16:01:00Z',20261223],['UTC','2026-12-21T16:30:00Z',20261221]]){
  const ctx=await b.newContext({timezoneId:tz}); const pg=await ctx.newPage(); await pg.clock.install({time:new Date(iso)});
  const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
  await pg.route(/gstatic|googleapis|cdnjs|jsdelivr/,r=>r.abort());
  await pg.goto('file://'+D+'preview.html?terms&gb'); await pg.clock.runFor(2500);
  const r=await pg.evaluate(()=>[window.__T.ymdToday(),window.__T.termNow()]);
  await pg.click('.tabs [data-tab="roll"]'); await pg.clock.runFor(300);
  const txt=(await pg.textContent('#app')).replace(/\s+/g,' ').slice(0,3000);
  console.log(tz,iso,'today',r[0],r[0]===want?'OK':'WRONG (want '+want+')','term',r[1],'| roll call shows:',txt.match(/(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[^|]{0,30}/)?.[0],'| errors',errs.length);
  await ctx.close();}
await b.close();})();
