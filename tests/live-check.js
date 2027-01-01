// Checks a live Insinya site, the pages students and teachers actually open. It only reads public pages: it never
// signs in and never touches class data.
//   node tests/live-check.js https://insinya.github.io/class/ [--expect version.txt] [--wait 600]
// 1 admin.html, index.html, sw.js and version.txt load
// 2 with --expect: the site shows the version just uploaded (GitHub Pages takes a minute or two; it waits up to --wait s)
// 3 the versions agree: version.txt, the app's own version, and the offline copy's version (a mismatch can leave
//   students on an old copy)
// 4 every outside file the app loads still loads (Firebase, the Excel and QR code libraries, the fonts)
// 5 with Playwright installed: both pages open in Chrome without a script error
const fs = require('fs');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : null; };
const SITE = (args.find(a => /^https?:\/\//.test(a)) || '').replace(/\/?$/, '/');
if (!SITE || SITE === '/') { console.log('Usage: node tests/live-check.js https://insinya.github.io/class/ [--expect version.txt] [--wait 600]'); process.exit(2); }
const EXPECT = opt('expect') ? fs.readFileSync(opt('expect'), 'utf8').trim() : null, WAIT = Number(opt('wait') || 600);
const problems = [], notes = [];
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36' };
const get = async (url, tries = 3) => { for (let i = 1; ; i++) { try { const r = await fetch(url, { headers: UA, redirect: 'follow', cache: 'no-store' }); return { status: r.status, text: await r.text() }; } catch (e) { if (i >= tries) return { status: 0, text: '', err: e.message }; await new Promise(r => setTimeout(r, 3000)); } } };
const fresh = f => SITE + f + '?live-check=' + Date.now();
const vnum = s => { const m = /\bv(\d+)\b/.exec(s || ''); return m ? Number(m[1]) : null; };

(async () => {
  // 2 wait for the upload to reach the site
  let ver = await get(fresh('version.txt'));
  if (EXPECT) {
    const t0 = Date.now();
    while ((ver.text || '').trim() !== EXPECT && Date.now() - t0 < WAIT * 1000) { await new Promise(r => setTimeout(r, 30000)); ver = await get(fresh('version.txt')); }
    if ((ver.text || '').trim() !== EXPECT) problems.push(`After ${Math.round(WAIT / 60)} minutes the site still shows "${(ver.text || '').trim() || '(nothing)'}", not the uploaded "${EXPECT}". GitHub Pages may not have published it: look at the "pages build and deployment" run on the Actions tab.`);
    else notes.push(`the site shows the uploaded version, ${EXPECT}`);
  }
  // 1 the four files
  const page = {};
  for (const f of ['admin.html', 'index.html', 'sw.js', 'version.txt']) {
    const r = f === 'version.txt' ? ver : await get(fresh(f)); page[f] = r.text;
    if (r.status !== 200) problems.push(`${SITE}${f} did not load (${r.status ? 'HTTP ' + r.status : r.err}).`);
  }
  // 3 the versions agree
  const v = (page['version.txt'] || '').trim(), app = (/var APP_VER='([^']+)'/.exec(page['admin.html'] || '') || [])[1], cache = (/var CACHE='([^']+)'/.exec(page['sw.js'] || '') || [])[1];
  if (v && app && v !== app) problems.push(`version.txt says "${v}" but the app says "${app}": upload admin.html, sw.js and version.txt together.`);
  if (v && cache && vnum(cache) !== vnum(v)) problems.push(`The offline copy (sw.js) is "${cache}" but the app is ${v}: phones may keep the old copy. Upload the sw.js that came with this version.`);
  if (v && app && cache && v === app && vnum(cache) === vnum(v)) notes.push(`version ${v}; the app and its offline copy (${cache}) agree`);
  // 4 the outside files
  const rx = /https:\/\/(?:cdnjs\.cloudflare\.com\/ajax\/libs|www\.gstatic\.com\/firebasejs|fonts\.googleapis\.com\/css2)[^'"\s)<>`]*/g;
  const urls = [...new Set(['admin.html', 'index.html', 'sw.js'].flatMap(f => (page[f] || '').match(rx) || []).map(u => u.replace(/&amp;/g, '&')))].filter(u => !/\$\{|\+$/.test(u));
  const badUrls = [];
  for (const u of urls) { const r = await get(u); if (r.status !== 200) badUrls.push(`${u} (${r.status ? 'HTTP ' + r.status : r.err})`); }
  if (badUrls.length) problems.push(`${badUrls.length} outside file(s) the app loads did not load, so the app may not work for anyone until they are fixed: ${badUrls.join('; ')}`);
  else notes.push(`all ${urls.length} outside files load (Firebase, the libraries, the fonts)`);
  // 5 in a real browser
  let pw = null; try { pw = require('playwright'); } catch (e) {}
  if (!pw) notes.push('browser check skipped (Playwright is not installed here)');
  else {
    const b = await pw.chromium.launch();
    for (const f of ['index.html', 'admin.html']) {
      const pg = await b.newPage(), errs = [];
      pg.on('pageerror', e => errs.push(String(e.message || e).split('\n')[0].slice(0, 200)));
      try { await pg.goto(SITE + f, { waitUntil: 'load', timeout: 60000 }); await pg.waitForTimeout(5000); }
      catch (e) { errs.push('did not finish loading: ' + String(e.message).split('\n')[0].slice(0, 160)); }
      const blank = await pg.evaluate(() => document.body ? document.body.innerText.trim().length : 0).catch(() => 0);
      if (!blank) errs.push('the page is blank');
      if (errs.length) problems.push(`${SITE}${f} in Chrome: ${errs.slice(0, 3).join(' | ')}`); else notes.push(`${f} opens in Chrome without a script error`);
      await pg.close();
    }
    await b.close();
  }
  const ok = !problems.length;
  console.log(`Live check of ${SITE}: ${ok ? 'OK' : 'PROBLEMS'}\n` + problems.map(p => '- ' + p).join('\n') + (problems.length ? '\n' : '') + notes.map(n => '  ' + n).join('\n'));
  if (process.env.GITHUB_ACTIONS) problems.forEach(p => console.log('::error title=Live site ' + SITE + '::' + p));
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${ok ? '✅' : '❌'} Live site: ${SITE}\n` + problems.map(p => '- ❌ ' + p).join('\n') + (problems.length ? '\n' : '') + notes.map(n => '- ' + n).join('\n') + '\n\n');
  process.exit(ok ? 0 : 1);
})();
