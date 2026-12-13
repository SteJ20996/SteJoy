// 介紹頁（墨畫蒼生）的檢查（2026-12-12 寫，README「完整版的五張圖」那一節說的 35 項）：五種語言 × 電腦（1280×900）與手機（390×844）——
// 完整版五張卡、第五張「字民與遁門」佔整排（電腦上圖在左、跟上面一欄一樣寬、字在右；手機上上下排、不左右捲）、頁面指到的每張圖與每段片都在、
// 每種語言用的是自己錄的場景與圖、零報錯。完整版的卡或場景換了，這裡跟著改。
// 本機：在這個庫的根目錄開 python3 -m http.server 8130，再 NODE_PATH=$(npm root -g) node tools/site/check-intro.cjs；線上加 BASE=https://stejoy.com/
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8130/';
const LANGS = { 'zh-Hant': ['', '字民與遁門'], 'zh-Hans': ['zh-hans/', '字民与遁门'], en: ['en/', 'Character-folk and waygates'], ja: ['ja/', '字民と遁門'], vi: ['vi/', 'Cư dân chữ và Độn môn'] };
let pass = 0, fail = 0; const ok = (name, cond, info) => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, JSON.stringify(info || '').slice(0, 600)); } };
(async () => {
  const b = await chromium.launch();
  for (const [code, [dir, title]] of Object.entries(LANGS)) {
    for (const [vw, vh, kind] of [[1280, 900, 'desktop'], [390, 844, 'phone']]) {
      const ctx = await b.newContext({ viewport: { width: vw, height: vh } }), page = await ctx.newPage(), errs = [];
      page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await page.goto(BASE + dir + 'mohuacangsheng/', { waitUntil: 'load' });
      await page.evaluate(() => document.getElementById('features').scrollIntoView());
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => {
        const box = (el) => { const q = el.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width }; };
        const cards = [...document.querySelectorAll('#features .feat')], last = cards[cards.length - 1];
        const img = last && last.querySelector('img'), h3 = last && last.querySelector('h3'), p = last && last.querySelector('p');
        const first = cards[0] && cards[0].querySelector('img');
        const media = [...document.querySelectorAll('img[src], video[poster], video[data-src], video[data-webm]')].flatMap(e => [e.getAttribute('src'), e.getAttribute('poster'), e.getAttribute('data-src'), e.getAttribute('data-webm')]).filter(Boolean).filter(u => /media\//.test(u));
        return { n: cards.length, wide: !!last && last.classList.contains('wide'), h3: h3 && h3.textContent, src: img && img.getAttribute('src'), img: img && box(img), first: first && box(first), t: h3 && box(h3), p: p && box(p), loaded: !!img && img.complete && img.naturalWidth > 0, media: [...new Set(media)], sw: document.documentElement.scrollWidth, vw: innerWidth };
      });
      // 捲到才載的圖：等一下再看
      if (!r.loaded) { await page.waitForTimeout(800); r.loaded = await page.evaluate(() => { const i = [...document.querySelectorAll('#features .feat')].pop().querySelector('img'); return i.complete && i.naturalWidth > 0; }); }
      if (kind === 'desktop') {
        ok(code + ' desktop: 完整版 has five cards and the fifth (wide) is 「' + title + '」 with its still loaded', r.n === 5 && r.wide && r.h3 === title && /stills\/zimin/.test(r.src) && r.loaded, r);
        ok(code + ' desktop: the wide card puts the still on the left at the width of one column and the text on the right', r.img.r <= r.t.l && r.img.r <= r.p.l && Math.abs(r.img.w - r.first.w) <= 2 && r.t.b <= r.p.t + 1, { img: r.img, first: r.first, t: r.t, p: r.p });
        const bad = [];
        for (const u of r.media) { const res = await page.request.get(new URL(u, page.url()).href); if (res.status() !== 200) bad.push([u, res.status()]); }
        ok(code + ': every picture and clip the page points at is there (' + r.media.length + ')', !bad.length && r.media.length >= 15, bad);
        const own = r.media.filter(u => code === 'zh-Hant' ? !/-(zh-Hans|en|ja|vi)\./.test(u) : new RegExp('-' + code + '\\.').test(u));
        ok(code + ': the scenes and stills are this language’s own recordings', own.filter(u => /scenes\/|stills\//.test(u)).length >= 15, own);
      } else {
        ok(code + ' phone: the wide card stacks — still above the title, full width, no sideways scroll', r.img.b <= r.t.t + 1 && Math.abs(r.img.w - r.first.w) <= 2 && r.sw <= r.vw + 1, { img: r.img, t: r.t, first: r.first, sw: r.sw, vw: r.vw });
      }
      ok(code + ' ' + kind + ': no page or console errors', !errs.length, errs.slice(0, 4));
      await ctx.close();
    }
  }
  await b.close();
  console.log(pass + '/' + (pass + fail) + ' passed');
  process.exit(fail ? 1 : 0);
})();
