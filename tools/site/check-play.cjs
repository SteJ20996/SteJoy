// 網頁版試玩的網站檢查（README「網頁版試玩」那一節說的「同一套 54 項」）：從五種語言的介紹頁點進 /mohuacangsheng/play/，
// 查語言、字型（只走 assets/fonts，不連 Google Fonts）、開局、存檔與匯出、最新介面、手機直拿與橫拿、最小的手機三種字級排得開、零報錯。
// 本機：在這個庫的根目錄開 python3 -m http.server 8130，再 NODE_PATH=$(npm root -g) node tools/site/check-play.cjs
// 線上（部署完）：BASE=https://stejoy.com/ NODE_PATH=$(npm root -g) node tools/site/check-play.cjs
// 截圖寫到第一個參數的資料夾（預設系統暫存的 stejoy-check，不寫進庫）；「最新介面」那項的版號照這個庫的 mohuacangsheng/play/index.html，要另外指定用 VER=v0.9.xxx。
const path = require('path'), fs = require('fs'), os = require('os');
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8130/';
const OUT = process.argv[2] || path.join(os.tmpdir(), 'stejoy-check'); fs.mkdirSync(OUT, { recursive: true });
const VER = process.env.VER || (fs.readFileSync(path.join(__dirname, '..', '..', 'mohuacangsheng', 'play', 'index.html'), 'utf8').match(/GAME_VER = '([^']+)'/) || [])[1];
if (!VER) { console.log('FAIL 讀不到 mohuacangsheng/play/index.html 的 GAME_VER（或用 VER=… 指定）'); process.exit(1); }
(async () => {
  const b = await chromium.launch(); let fail = 0; const ok = (n, c, info) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(info).slice(0, 600))); };
  for (const [site, code, want] of [['mohuacangsheng/', 'zh-Hant', 'hant'], ['zh-hans/mohuacangsheng/', 'zh-Hans', 'hans'], ['en/mohuacangsheng/', 'en', 'en'], ['ja/mohuacangsheng/', 'ja', 'ja'], ['vi/mohuacangsheng/', 'vi', 'en']]) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true, locale: 'en-US' });
    const pg = await ctx.newPage(), errs = [], reqs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    pg.on('request', r => reqs.push(r.url()));
    await pg.goto(BASE + site, { waitUntil: 'load' });
    const hrefs = await pg.$$eval('a[href*="mohuacangsheng/play/"]', as => as.map(a => a.getAttribute('href')));
    ok(code + ': the game page has two play links (top and the demo section) with ?lang=' + code, hrefs.length === 2 && hrefs.every(h => h.endsWith('?lang=' + code)), hrefs);
    if (code === 'en' || code === 'zh-Hant') await pg.screenshot({ path: OUT + '/site-' + code + '.png' });
    await Promise.all([pg.waitForNavigation({ waitUntil: 'load' }), pg.click('.hero a[href*="mohuacangsheng/play/"]')]);
    await pg.waitForFunction(() => window.EN && window.G && document.getElementById('btn-new'), null, { timeout: 30000 });
    await pg.waitForTimeout(1500);
    const st = await pg.evaluate(() => ({ url: location.pathname + location.search, saved: localStorage.getItem('xieyi.lang'), en: EN.lang, hans: !!(window.I18N && I18N.hans), title: document.title, startShown: !document.getElementById('start').classList.contains('hidden'), local: !!document.querySelector('link[data-local-fonts]'), fontOk: document.fonts.check('20px "LXGW WenKai TC"', '墨畫蒼生'), server: (window.XIEYI_SERVER || {}).name, demo: !!(window.XIEYI_SERVER || {}).demo }));
    const lang = st.en === 'en' ? 'en' : st.en === 'ja' ? 'ja' : st.hans ? 'hans' : 'hant';
    ok(code + ': opens on /mohuacangsheng/play/ as the demo, in ' + want + ', with the start page up', st.url.startsWith('/mohuacangsheng/play/') && st.server === '試玩' && st.demo && lang === want && st.startShown, st);
    if (code === 'en' || code === 'zh-Hant') await pg.screenshot({ path: OUT + '/play-' + code + '.png' });
    // 開一局
    await pg.click('#btn-new'); await pg.waitForFunction(() => window.XIEYI && XIEYI.game, null, { timeout: 30000 });
    await pg.waitForTimeout(2500);
    const g = await pg.evaluate(() => { const g = XIEYI.game; for (let i = 0; i < 200; i++) g.update(0.05); return { gen: G.GEN, R: G.WORLD_R, demo: !!g.demo(), day: g.day(), x: g.player.x, y: g.player.y, ver: (g.save(), JSON.parse(localStorage.getItem('xieyi.save.v5') || 'null') || {}).ver }; });
    ok(code + ': a new game starts on the demo paper (gen 6, 600×600) and saves to this browser', g.gen === 6 && g.R === 300 && g.demo && !!g.ver, g);
    await pg.waitForTimeout(800);
    const fonts = await pg.evaluate(() => ({ wenkai: document.fonts.check('20px "LXGW WenKai TC"', '取木'), ui: document.fonts.check('16px "Noto Serif TC"', '取木') }));
    const google = reqs.filter(u => /fonts\.(googleapis|gstatic)\.com/.test(u)), ownFonts = reqs.filter(u => /\/assets\/fonts\/.*\.woff2$/.test(u));
    ok(code + ': fonts come from stejoy.com’s own assets/fonts, never from Google Fonts', !google.length && ownFonts.length > 0 && fonts.wenkai, { google: google.slice(0, 3), own: ownFonts.length, fonts });
    if (code === 'zh-Hant') {   // 匯出這一局：一般網頁上是瀏覽器下載
      const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }).catch(() => null), pg.evaluate(() => XIEYI.Xfer.saveFile('test.json', '{"a":1}'))]);
      ok('zh-Hant: saving a file (export) downloads it in a normal browser', !!dl && dl.suggestedFilename() === 'test.json', dl && dl.suggestedFilename());
      await pg.screenshot({ path: OUT + '/play-ingame.png' });
    }
    { // 最新版介面（v0.9.162）：版號、下一步、改鍵（電腦／手柄）、調整介面
      const u = await pg.evaluate(() => { const g = XIEYI.game; if (!g.paused) g.togglePause(); const row = document.getElementById('pause-keys-row'), kk = document.querySelectorAll('#ks-kind button');
        const r = { ver: window.XIEYI_VER, next: !!document.getElementById('btn-next'), keysRow: row ? row.textContent.slice(0, 40) : null, kind: kk.length, tut: (document.getElementById('pause-tut') || {}).textContent, up: (document.getElementById('fall-up') || {}).textContent, lay: !!document.getElementById('layedit'), pad: !!document.getElementById('ks-how-pad') };
        document.getElementById('pause-keys').click(); r.ksOpen = !document.getElementById('keyset').classList.contains('hidden'); r.rows = document.querySelectorAll('.ks-row').length; window.XIEYI_KEYS.pickKind('pad'); r.padRows = document.querySelectorAll('.ks-row').length; window.XIEYI_KEYS.close(); return r; });
      ok(code + ': the latest interface (' + VER + '): 下一步, 改鍵 with 電腦／手柄 from the pause panel, 調整介面', u.ver === VER && u.next && u.kind === 2 && u.lay && u.pad && u.ksOpen && u.rows >= 28 && u.padRows === 12 && /引路|引路|Tutorial|手引き/.test(u.tut) && /還魂|还魂|Rise where you fell|起き上がる/.test(u.up) && /鍵位|键位|Keys|キー/.test(u.keysRow), u);
      if (code === 'zh-Hant') { await pg.evaluate(() => { const g = XIEYI.game; if (g.paused) g.togglePause(); }); await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + '/play-ingame-162.png' }); }
    }
    { // v0.9.173：提示長在畫面裡（小紙籤、名籤），字橫著寫、數字連著百分號不拆
      const m = await pg.evaluate(async () => { const g = XIEYI.game; if (g.paused) g.togglePause(); const p = g.player;
        g.toast('試一下', '少了 25% 的力氣', 6000); g.toast('鹿', '', 6000, { k: 'meet', at: { x: p.x + 2, y: p.y }, lab: '初見' });
        await new Promise(r => setTimeout(r, 900));
        const slip = [...document.querySelectorAll('#marks .toast.mk-slip')].find(t => /25/.test(t.textContent)), meet = document.querySelector('#marks .toast.mk-meet'), nb = slip && slip.querySelector('span.nobr');
        const col = [...document.querySelectorAll('#toasts .toast')].some(t => /試一下|试一下/.test(t.textContent));
        return { slip: !!slip, meet: !!meet, col, nobr: nb ? nb.textContent : null, wm: slip ? getComputedStyle(slip).writingMode : null, ws: nb ? getComputedStyle(nb).whiteSpace : null }; });
      ok(code + ': toasts sit in the scene (slip and name tag), written left to right, with “25%” kept on one line', m.slip && m.meet && !m.col && m.wm === 'horizontal-tb' && (m.nobr || '').trim() === '25%' && m.ws === 'nowrap', m);
    }
    ok(code + ': no page errors or console errors', !errs.length, errs.slice(0, 5));
    await ctx.close();
  }
  // 玩家選過語言就照玩家的：先選日文，再從英文頁點進來
  { const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage();
    await pg.goto(BASE + 'mohuacangsheng/play/', { waitUntil: 'load' }); await pg.evaluate(() => localStorage.setItem('xieyi.lang', 'ja'));
    await pg.goto(BASE + 'mohuacangsheng/play/?lang=en', { waitUntil: 'load' }); await pg.waitForFunction(() => window.EN); const l = await pg.evaluate(() => EN.lang);
    ok('a language the player picked in the game wins over ?lang=', l === 'ja', l); await ctx.close(); }
  // v0.9.174 手機直拿（整頁轉成橫向）：說話框貼著生靈、小紙籤在畫面裡（原本退回置中、排在正上方）
  { const ctx = await b.newContext({ ...require('playwright').devices['iPhone 13'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => { try { localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.rushTold', '1'); } catch (e) { } });
    await pg.goto(BASE + 'mohuacangsheng/play/?lang=zh-Hant', { waitUntil: 'load' }); await pg.waitForFunction(() => window.EN && window.G && document.getElementById('btn-new'), null, { timeout: 30000 });
    await pg.waitForTimeout(800); await pg.evaluate(() => document.getElementById('btn-new').click());
    await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.meRect && XIEYI.game.meRect(), null, { timeout: 30000 }); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async () => {
      const g = XIEYI.game, p = g.player, RO = window.XIEYI_ROT, [W, H] = RO.size(), sleep = (ms) => new Promise(f => setTimeout(f, ms));
      const inScr = (b) => b.width > 1 && b.left >= -1 && b.top >= -1 && b.right <= W + 1 && b.bottom <= H + 1;
      if (g.paused) g.togglePause();
      g.ents.list = g.ents.list.filter(e => Math.max(Math.abs(e.x - p.x), Math.abs(e.y - p.y)) > 12);
      const deer = g.ents.add('鹿', p.x + 3, p.y - 1, { moveT: 1e9 }); await sleep(100);
      g.talk('鹿', ['甲一段。'], [{ label: '好' }], { who: deer }); await sleep(150);
      const tk = document.getElementById('talk'), tp = RO.rect(tk.querySelector('.panel'));
      const talk = { scene: tk.classList.contains('scene'), inScr: inScr(tp) }; g.talkPick('last'); await sleep(100);
      const long = '天快黑了，屋裡點上燈、門關好，就擋得住魄。'.repeat(6), tx = document.getElementById('talk-text');   // v0.9.175：長的話照實際高度分頁、四個選項排兩欄
      g.talk('鹿', [long, long, long], [{ label: '一' }, { label: '二' }, { label: '三' }, { label: '四' }], { who: deer }); await sleep(150);
      let worst = 0; for (let i = 0; i < g.talking.pages; i++) { g.talkShow(i); await sleep(40); worst = Math.max(worst, tx.scrollHeight - tx.clientHeight); }
      const fit = { pages: g.talking.pages, worst, grid: getComputedStyle(document.getElementById('talk-row')).display === 'grid', inScr: inScr(RO.rect(tk.querySelector('.panel'))) }; g.talkPick('last'); await sleep(100);
      const s = g.toast('試一下', '木 ×3'); await sleep(800);
      return { rot: RO.on(), W, H, talk, fit, slip: { inMarks: s.parentNode === document.getElementById('marks'), inScr: inScr(RO.rect(s)) } }; });
    await pg.screenshot({ path: OUT + '/play-phone-upright.png' });
    ok('iPhone 13 held upright (the page turned sideways): a creature’s talk box stands in the scene and a slip floats up beside you, inside the screen; a long talk is paged so no page needs scrolling and four options sit in two columns (v0.9.177); no errors', r.rot && r.talk.scene && r.talk.inScr && r.fit.pages >= 2 && r.fit.worst <= 2 && r.fit.grid && r.fit.inScr && r.slip.inMarks && r.slip.inScr && !errs.length, { r, errs }); await ctx.close(); }
  // v0.9.177 小手機（iPhone SE 第三代直拿，整頁轉成橫向 667×375；Playwright 的「iPhone SE」是第一代 320×568，不是這個）、英文、用網站自己的字型：任三條命條一起見底的警告不用捲（十種組合）
  { const ctx = await b.newContext({ ...require('playwright').devices['iPhone SE (3rd gen)'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.addInitScript(() => { try { localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.rushTold', '1'); } catch (e) { } });
    await pg.goto(BASE + 'mohuacangsheng/play/?lang=en', { waitUntil: 'load' }); await pg.waitForFunction(() => window.EN && window.G && document.getElementById('btn-new'), null, { timeout: 30000 });
    await pg.waitForTimeout(800); await pg.evaluate(() => document.getElementById('btn-new').click());
    await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.meRect && XIEYI.game.meRect(), null, { timeout: 30000 }); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async () => {
      const g = XIEYI.game, RO = window.XIEYI_ROT, [W, H] = RO.size(), sleep = (ms) => new Promise(f => setTimeout(f, ms));
      const inScr = (b) => b.width > 1 && b.left >= -1 && b.top >= -1 && b.right <= W + 1 && b.bottom <= H + 1, has = (b, x, y) => x > b.left && x < b.right && y > b.top && y < b.bottom;
      if (g.paused) g.togglePause(); g.warnEnabled = false; await document.fonts.ready;
      const B = [['hp', '命'], ['food', '飽'], ['warm', '溫'], ['sta', '力'], ['san', '愜意']], res = [];
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) for (let k = j + 1; k < 5; k++) {
        g.showWarn([B[i], B[j], B[k]]); await sleep(150);
        const wt = document.getElementById('warn-text'), wb = RO.rect(document.querySelector('#warn > .panel')), t = g.meRect(), mx = t.left + t.size / 2, my = t.top + t.size / 2;
        const okEl = document.getElementById('warn-ok'), nx = document.querySelector('#warn .askpager:not(.hidden) .askpg-next'), pages = g.askPg && g.askPg.id === 'warn' ? g.askPg.pages : 1;   // v0.9.179 起裝不下就分頁：不是最後一頁時「確定」收起來，換「下一頁」
        res.push({ k: B[i][0] + '+' + B[j][0] + '+' + B[k][0], over: wt.scrollHeight - wt.clientHeight, inScr: inScr(wb), me: has(wb, mx, my), btn: (!!okEl.getClientRects().length && inScr(RO.rect(okEl))) || (!!nx && inScr(RO.rect(nx))), pages });
        g.closeWarn(); await sleep(60);
      }
      g.showWarn([['food', '飽']]); await sleep(120); const wt = document.getElementById('warn-text'), starve = /Starving costs HP/.test(wt.textContent), font = getComputedStyle(wt).fontFamily.slice(0, 80); g.closeWarn();
      return { rot: RO.on(), W, H, en: EN.lang, starve, font, res }; });
    const bad = r.res.filter(x => !(x.over <= 2 && x.inScr && !x.me && x.btn));
    ok('v0.9.177/v0.9.179: on a small phone (iPhone SE 3rd gen held upright, the page turned sideways to 667×375), in English with stejoy.com’s own fonts, a low warning for any three of the five bars fits without scrolling (a long one is paged), inside the screen and off you, with its OK or next-page button on screen; no errors', r.rot && r.W === 667 && r.H === 375 && r.en === 'en' && r.starve && r.res.length === 10 && !bad.length && !errs.length, { bad, starve: r.starve, worst: Math.max(...r.res.map(x => x.over)), font: r.font, W: r.W, H: r.H, errs });
    console.log('  three-bar warnings (overflow px / pages): ' + r.res.map(x => x.k + ' ' + x.over + '/' + x.pages).join(', '));
    await ctx.close(); }
  // 手機橫拿
  { const ctx = await b.newContext({ ...require('playwright').devices['iPhone 13 landscape'] }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(BASE + 'mohuacangsheng/play/?lang=zh-Hant', { waitUntil: 'load' }); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => ({ w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, start: !document.getElementById('start').classList.contains('hidden') }));
    await pg.screenshot({ path: OUT + '/play-phone.png' });
    ok('iPhone 13 landscape: the start page fits without sideways scrolling, no errors', r.start && r.sw <= r.w + 1 && !errs.length, { r, errs }); await ctx.close(); }
  // v0.9.181：字不小於 13 點（用網站自己的字型量）＋手機橫拿時開局的紙籤整張在畫面裡、不壓在觸控鈕底下
  for (const [name, opt, lang] of [['desktop 1280×720', { viewport: { width: 1280, height: 720 } }, 'zh-Hant'], ['desktop 1280×720', { viewport: { width: 1280, height: 720 } }, 'en'], ['iPhone 13 landscape', require('playwright').devices['iPhone 13 landscape'], 'zh-Hant'], ['iPhone 13 landscape', require('playwright').devices['iPhone 13 landscape'], 'en']]) {
    const ctx = await b.newContext(opt), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => { try { localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.rushTold', '1'); } catch (e) { } });
    await pg.goto(BASE + 'mohuacangsheng/play/?lang=' + lang, { waitUntil: 'load' }); await pg.waitForFunction(() => window.EN && window.G && document.getElementById('btn-new'), null, { timeout: 30000 });
    await pg.waitForTimeout(800); await pg.evaluate(() => document.getElementById('btn-new').click());
    await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.meRect && XIEYI.game.meRect(), null, { timeout: 30000 }); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(async () => {
      const g = XIEYI.game, RO = window.XIEYI_ROT, [W, H] = RO.size(); if (g.paused) g.togglePause(); g.warnEnabled = false; await document.fonts.ready;
      const SKIP = '.slot .cost, .slot .ch.word, #tp-btns button.word, #tp-more button.word, #seal, #soulring, #jingbeads, .sr-only, .hidden';
      let min = 99, at = '', n; const tw = document.createTreeWalker(document.getElementById('hud'), NodeFilter.SHOW_TEXT);
      while ((n = tw.nextNode())) { const t = n.nodeValue.trim(), el = n.parentElement; if (!t || !el || el.closest(SKIP) || !el.getClientRects().length) continue; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const pr = document.createElement('i'); pr.style.cssText = 'position:absolute;width:100px;height:1px;visibility:hidden;display:block'; el.appendChild(pr); const k = RO.rect(pr).width / 100; pr.remove(); const f = parseFloat(cs.fontSize) * k; if (f < min) { min = Math.round(f * 10) / 10; at = (el.id || el.className || el.tagName) + '「' + t.slice(0, 10) + '」'; } }
      const cut = (a, q) => Math.max(0, Math.min(a.right, q.right) - Math.max(a.left, q.left)) * Math.max(0, Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top));
      const slips = (g.marks || []).filter(m => m.k === 'slip' && !m.tel && !m.gone).map(m => RO.rect(m.el)), pads = ['tp-stick', 'tp-btns'].map(id => document.getElementById(id)).filter(e => e && e.getClientRects().length).map(e => RO.rect(e));
      return { min, at, W, H, n: slips.length, on: slips.every(a => a.left >= 0 && a.top >= 0 && a.right <= W + 0.5 && a.bottom <= H + 0.5), pad: Math.round(Math.max(0, ...slips.map(a => pads.reduce((s, q) => s + cut(a, q), 0) / Math.max(1, a.width * a.height))) * 100) / 100, z: getComputedStyle(document.getElementById('marks')).zIndex };
    });
    ok('v0.9.181: ' + name + ' (' + lang + ', stejoy.com fonts): the HUD text is 13 px or more on screen, the opening slips sit fully on screen with at most a sliver under the touch stick and buttons, above the bottom rows; no errors', r.min >= 12.95 && r.n >= 1 && r.on && r.pad <= 0.05 && r.z === '1' && !errs.length, { r, errs });
    console.log('  ' + name + ' ' + lang + ': smallest HUD text ' + r.min + ' px at ' + r.at + ', slips ' + r.n + ', under pads ' + r.pad);
    await ctx.close(); }

  // v0.9.182／v0.9.183：觸控鈕照畫面的空間排；最小的手機情境鈕全亮時，神、彈、艙、餵收進「⋯」（用網站自己的字型量）；v0.9.206 這一回：v0.9.205 多了「扔」（選著囊裡一格、在岸上才亮，不收進「⋯」），照遊戲的冒煙測試十一顆全亮量
  for (const [name, w, h, fs, lang] of [['iPhone SE 1st gen landscape 568×320', 568, 320, 0, 'zh-Hant'], ['iPhone SE held upright 375×553 (turned)', 375, 553, 0, 'zh-Hant'], ['iPhone 14 landscape 844×390', 844, 390, 0, 'zh-Hant'],
    ['iPhone SE 1st gen landscape 568×320 in English', 568, 320, 0, 'en'], ['iPhone SE held upright 375×553 (turned) in English', 375, 553, 0, 'en'],
    ['iPhone SE 1st gen landscape 568×320 with the words at 130%', 568, 320, 130, 'zh-Hant'], ['iPhone SE 1st gen landscape 568×320 in English with the words at 130%', 568, 320, 130, 'en'], ['iPhone SE held upright 375×553 (turned) in English with the words at 115%', 375, 553, 115, 'en'],
    ['iPhone 14 landscape 844×390 with the words at 130%', 844, 390, 130, 'zh-Hant'], ['iPhone 14 landscape 844×390 in English with the words at 130%', 844, 390, 130, 'en']]) {   // v0.9.184 字級 130% 也量；v0.9.185 英文也量（之前只量中文，英文 100% 在 SE 一代就有壓疊），擺不下時四周的介面封頂
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript((fs) => { try { localStorage.setItem('xieyi.tut', 'test'); localStorage.setItem('xieyi.rushTold', '1'); if (fs) localStorage.setItem('xieyi.textsize', String(fs)); } catch (e) { } }, fs);
    await pg.goto(BASE + 'mohuacangsheng/play/?lang=' + lang, { waitUntil: 'load' }); await pg.waitForFunction(() => window.EN && window.G && document.getElementById('btn-new'), null, { timeout: 30000 });
    await pg.waitForTimeout(800); await pg.evaluate(() => document.getElementById('btn-new').click());
    await pg.waitForFunction(() => window.XIEYI && XIEYI.game && XIEYI.game.player && window.FIT && window.TOUCH, null, { timeout: 30000 }); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(async () => {
      const g = XIEYI.game, R = window.XIEYI_ROT, wait = (ms) => new Promise(res => setTimeout(res, ms)); if (g.paused) g.togglePause(); g.warnEnabled = false; await document.fonts.ready;
      document.querySelectorAll('.toast').forEach(e => e.remove()); const tu = document.getElementById('tut'); if (tu) tu.classList.add('hidden'); g.ents.list = [];
      for (const [n, k] of [['木', 9], ['石', 9], ['草', 9], ['果', 5], ['麻', 4], ['竹', 6], ['魚', 3], ['土', 9], ['煤', 4], ['棉', 2]]) if (G.item(n)) g.addItem(n, k);
      g.keysCtx = function () { this.keyFlags = { pet: true, weap: true, farm: true, swap: true, god: true, sling: true, sky: true, hold: true, toss: true }; }; g.keysCtx(); g.hudSig = ''; g.updateHUD();
      TOUCH.tick(); await wait(400); TOUCH.tick(); await wait(400); document.querySelectorAll('.toast').forEach(e => e.remove());
      const [W, H] = R.size(), vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
      const rect = (el) => { const q = R.rect(el); return [q.left, q.top, q.right, q.bottom]; }, P = [], add = (k, el) => { if (vis(el)) { const q = rect(el); if (q[2] - q[0] > 1) P.push([k, q]); } };
      for (const [k, sel] of [['stick', '#tp-stick'], ['msg', '#msg'], ['tool', '#toolbar'], ['bag', '#bagbar'], ['worn', '#worn'], ['status', '#status'], ['hudbtns', '#topright .hudbtns'], ['ring', '#soulring'], ['next', '#btn-next'], ['seal', '#seal']]) add(k, document.querySelector(sel));
      document.querySelectorAll('#tp-btns button').forEach(q => add('btn', q)); document.querySelectorAll('#tp-more > button').forEach(q => add('more', q));
      { let u = null; document.querySelectorAll('#vitals .bar').forEach(el => { if (vis(el)) { const q = rect(el); u = u ? [Math.min(u[0], q[0]), Math.min(u[1], q[1]), Math.max(u[2], q[2]), Math.max(u[3], q[3])] : q; } }); if (u) P.push(['vitals', u]); }   // v0.9.186 五維直排：一欄五條也算進去
      const hits = []; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { if (P[i][0] === P[j][0] && (P[i][0] === 'btn' || P[i][0] === 'more')) continue; const a = P[i][1], c = P[j][1], ow = Math.min(a[2], c[2]) - Math.max(a[0], c[0]), oh = Math.min(a[3], c[3]) - Math.max(a[1], c[1]); if (ow > 2 && oh > 2) hits.push(P[i][0] + '×' + P[j][0] + ' ' + Math.round(ow) + '×' + Math.round(oh)); }
      const off = P.filter(([, a]) => a[0] < -1 || a[1] < -1 || a[2] > W + 1 || a[3] > H + 1).map(([k]) => k);
      return { W, H, hits, off, dir: getComputedStyle(document.getElementById('vitals')).flexDirection, fold: (FIT.last && FIT.last.fold) || null, dots: vis(document.querySelector('#tp-more > .tp-fold')), shown: [...document.querySelectorAll('#tp-more > button')].filter(vis).length, cap: window.XIEYI_TEXT && XIEYI_TEXT.cap ? XIEYI_TEXT.cap() : null };
    });
    // 收不收照實際量的（v0.9.183 只在排完還壓到時才收）：網站自己的字型比遊戲在沙箱裡退回的字型窄，SE 那兩種也許排得開、不必收
    const folded = !!(r.fold && r.fold.length);
    ok('v0.9.182/v0.9.183/v0.9.185/v0.9.186: ' + name + ' (stejoy.com fonts), the five vitals stacked in one column, all eleven context buttons on (v0.9.205 added 扔, never folded) and a full bag: nothing collides or leaves the screen; 神 彈 艙 餵 fold into “⋯” only when the layout needs it (here: ' + (folded ? 'folded' : 'not needed') + ')' + (fs > 100 ? '; where the larger words do not fit, the HUD around the edges stays smaller (here: ' + (r.cap ? r.cap + '%' : 'not needed') + ')' : ''), !r.hits.length && !r.off.length && r.dir === 'column' && (folded ? (r.dots && r.fold.length === 4) : (!r.dots && r.shown === 11)) && !errs.length, { r, errs });
    await pg.screenshot({ path: OUT + '/play-fit-' + w + 'x' + h + '-' + lang + (fs ? '-' + fs : '') + '.png' });
    await ctx.close(); }
  await b.close(); console.log(fail ? 'FAILED ' + fail : 'ALL PASSED'); process.exit(fail ? 1 : 0);
})();
