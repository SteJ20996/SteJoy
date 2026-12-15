// 安全的檢查（2026-12-15，使用者：「請檢查一下網頁是有沒有問題，確保代碼盡量沒有潛在漏洞」；README「安全」）。全站 17 頁：
// 1. 每一頁的 CSP 在第一段腳本以前；載入、捲到底、試玩頁開一局玩幾秒，都沒有被 CSP 擋下的東西，也沒有報錯；
// 2. CSP 真的擋得住：往頁面裡塞 <img src=x onerror=…>，不會執行，違規有記下來；
// 3. 兩個試玩頁的網址守門：先存一局，再開帶 ?autostart=1&over=1&slot=1（力透紙背 ?autostart=1）的網址——存檔不變、
//    那幾個參數從網址拿掉了、?lang= 照舊留著（2026-12-15 線上實測過：沒守門時兩個試玩頁都會蓋掉存檔）；
// 4. 線上（BASE=https://stejoy.com/）另查回應標頭：頁面有 _headers 那幾條，影片（經過 worker）有 nosniff。
// 本機：在這個庫的根目錄開 python3 -m http.server 8130，再 NODE_PATH=$(npm root -g) node tools/site/check-sec.cjs；線上加 BASE=https://stejoy.com/
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8130/', LIVE = /^https:/.test(BASE);
const LANGS = ['', 'zh-hans/', 'en/', 'ja/', 'vi/'];
const PAGES = LANGS.flatMap((l) => [l, l + 'mohuacangsheng/', l + 'litouzhibei/']).concat(['mohuacangsheng/play/', 'litouzhibei/play/']);
let pass = 0, fail = 0; const ok = (name, cond, info) => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, JSON.stringify(info === undefined ? '' : info).slice(0, 700)); } };
const watch = (ctx) => ctx.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + (e.blockedURI || '') + ' @' + (e.sourceFile || '').split('/').pop() + ':' + e.lineNumber)); });
(async () => {
  const b = await chromium.launch();
  for (const path of PAGES) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await watch(ctx);
    const page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const res = await page.goto(BASE + path, { waitUntil: 'load' }), html = await res.text();
    const at = html.indexOf('http-equiv="Content-Security-Policy"'), first = html.indexOf('<script');
    const csp = (/http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html) || [])[1] || '';
    // 捲到底，讓捲到才載的圖與影片都載一次
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
    if (path === 'mohuacangsheng/play/') {   // 開一局、玩幾秒、開暫停與生存之道
      await page.click('#btn-new'); await page.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 30000 });
      await page.waitForTimeout(1500); await page.keyboard.press('Escape'); await page.waitForTimeout(400); await page.keyboard.press('h'); await page.waitForTimeout(600);
    } else if (path === 'litouzhibei/play/') {
      await page.click('#btn-new'); await page.waitForFunction(() => window.ZHAN && ZHAN.game && ZHAN.game.run, null, { timeout: 30000 }); await page.waitForTimeout(2500);
    } else await page.waitForTimeout(500);
    const v = await page.evaluate(() => window.__csp.slice());
    ok(path + ': the CSP sits before the first script and nothing was blocked; no page or console errors', at > 0 && at < first && /script-src 'self'/.test(csp) && !/'unsafe-inline'/.test(csp.split(';').find((d) => /script-src/.test(d)) || '') && !v.length && !errs.length, { at, first, v: v.slice(0, 3), errs: errs.slice(0, 3) });
    // CSP 擋得住被塞進頁面的事件屬性
    const pwn = await page.evaluate(async () => { window.__pwn = 0; const n = window.__csp.length; document.body.insertAdjacentHTML('beforeend', '<img id="csp-probe" src="data:," onerror="window.__pwn=1" onload="window.__pwn=1">'); await new Promise((r) => setTimeout(r, 300)); document.getElementById('csp-probe').remove(); return { ran: window.__pwn, blocked: window.__csp.length - n }; });
    ok(path + ': an injected onerror/onload handler does not run (the CSP blocks it)', pwn.ran === 0 && pwn.blocked >= 1, pwn);
    if (LIVE) {
      const h = res.headers();
      ok(path + ': response headers — nosniff, no framing, referrer policy, permissions policy, HSTS', h['x-content-type-options'] === 'nosniff' && h['x-frame-options'] === 'DENY' && /frame-ancestors 'none'/.test(h['content-security-policy'] || '') && !!h['referrer-policy'] && /camera=\(\)/.test(h['permissions-policy'] || '') && /max-age=\d+/.test(h['strict-transport-security'] || ''), h);
    }
    await ctx.close();
  }
  // 網址守門：先存一局，再開只給自動測試用的網址
  for (const [path, q, key] of [['mohuacangsheng/play/', '?autostart=1&over=1&slot=1&lang=en', /^xieyi\.(live|save)/], ['litouzhibei/play/', '?autostart=1&lang=en', /^xieyi\.zhan\.run/]]) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE + path, { waitUntil: 'load' });
    if (path === 'mohuacangsheng/play/') { await page.click('#btn-new'); await page.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player, null, { timeout: 30000 }); await page.waitForTimeout(800); await page.evaluate(() => XIEYI.game.save()); }
    else { await page.click('#btn-new'); await page.waitForFunction(() => window.ZHAN && ZHAN.game && ZHAN.game.run, null, { timeout: 30000 }); await page.evaluate(() => { const g = ZHAN.game; g.run.kills = 77; g.saveRun && g.saveRun(); }); }
    // 比「是不是同一局」：墨畫蒼生看存檔的局號 gid（離開遊戲頁時會自動再存一次，原文本來就會變）；力透紙背看放進去的 kills 與走到哪
    const snap = () => page.evaluate((src) => { const re = new RegExp(src), o = {}; for (const k of Object.keys(localStorage)) if (re.test(k)) { try { const s = JSON.parse(localStorage.getItem(k)); o[k] = s.gid || [s.kills, s.dim, s.page].join('/'); } catch (e) { o[k] = '?'; } } return o; }, key.source);
    const before = await snap();
    await page.goto(BASE + path + q, { waitUntil: 'load' }); await page.waitForTimeout(2500);
    const after = await snap(), url = page.url();
    const same = Object.keys(before).length > 0 && Object.keys(before).every((k) => before[k] === after[k]);
    // ?lang= 墨畫蒼生留著（遊戲第一次開照它選語言）；力透紙背的遊戲讀完自己會從網址拿掉
    ok(path + ': a link with the test-only parameters (' + q + ') no longer starts a new game over the save; they are taken off the address', same && !/[?&](autostart|over|slot)=/.test(url) && (path !== 'mohuacangsheng/play/' || /[?&]lang=en/.test(url)) && !errs.length, { same, before, after, url, errs: errs.slice(0, 3) });
    await ctx.close();
  }
  if (LIVE) {   // 影片經過 worker：_headers 不套，worker 自己加 nosniff；也還切得了 Range
    const ctx = await b.newContext(), page = await ctx.newPage();
    const r = await page.request.get(BASE + 'assets/media/trailer.mp4', { headers: { Range: 'bytes=0-99' } });
    ok('media through the worker: 206 with Content-Range and nosniff', r.status() === 206 && /^bytes 0-99\//.test(r.headers()['content-range'] || '') && r.headers()['x-content-type-options'] === 'nosniff', { status: r.status(), h: r.headers() });
    await ctx.close();
  }
  await b.close();
  console.log(pass + '/' + (pass + fail) + ' passed');
  process.exit(fail ? 1 : 0);
})();
