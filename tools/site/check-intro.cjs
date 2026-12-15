// 介紹頁（墨畫蒼生）的檢查（2026-12-12 寫，README「完整版的五張圖」那一節說的 35 項）：五種語言 × 電腦（1280×900）與手機（390×844）——
// 完整版五張卡、第五張「字民與遁門」佔整排（電腦上圖在左、跟上面一欄一樣寬、字在右；手機上上下排、不左右捲）、頁面指到的每張圖與每段片都在、
// 每種語言用的是自己錄的場景與圖、零報錯。完整版的卡或場景換了，這裡跟著改。
// 2026-12-15 加第二章的預告（README「第二章的預告」），多二十五項，共 60 項：頂欄多一項「第二章」連到那一段（電腦上整排放得下）、完整版與聯絡之間那張黑紙在、標題對、圖載得到、電腦上圖左字右、
// 手機上上下排不左右捲；照遊戲的不劇透規矩，那一段不寫人名、不提土伯、翻紙與結局，整頁也不出現藏著的名字與不再用的那兩句標語。
// 本機：在這個庫的根目錄開 python3 -m http.server 8130，再 NODE_PATH=$(npm root -g) node tools/site/check-intro.cjs；線上加 BASE=https://stejoy.com/
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8130/';
const LANGS = { 'zh-Hant': ['', '字民與遁門'], 'zh-Hans': ['zh-hans/', '字民与遁门'], en: ['en/', 'Character-folk and waygates'], ja: ['ja/', '字民と遁門'], vi: ['vi/', 'Cư dân chữ và Độn môn'] };
const CH2 = { 'zh-Hant': '第二章 · 紙背', 'zh-Hans': '第二章 · 纸背', en: 'Chapter Two · The Back of the Paper', ja: '第二章・紙背', vi: 'Chương hai · Mặt sau trang giấy' };
const CH2_NAV = { 'zh-Hant': '第二章', 'zh-Hans': '第二章', en: 'Chapter Two', ja: '第二章', vi: 'Chương hai' };   // 頂欄那一項（2026-12-15 使用者：「還是加上最好」）
// 預告那一段不能寫的：第二章的人名與魔物、黃獸、翻紙、結局（中英日越）；整頁不能有的：識破前藏著的名字、不再用的標語
const CH2_NO = ['土正', '后土', '句龍', '句龙', '共工之子', '土伯', '噎鳴', '噎鸣', '渾敦', '浑敦', '饕餮', '檮杌', '梼杌', '窮奇', '穷奇', '黃獸', '黄兽', '黄獣', '翻紙', '翻纸', '結局', '结局', '結末',
  'Tuzheng', 'Houtu', 'Goulong', 'Tubo', 'Yeming', 'Hundun', 'Taotie', 'Taowu', 'Qiongqi', 'yellow beast', 'ending', 'Hậu Thổ', 'Câu Long', 'Thổ Bá', 'Hỗn Độn', 'Thao Thiết', 'Đào Ngột', 'Cùng Kỳ', 'kết thúc'];
const PAGE_NO = ['土正', '后土', '句龍', '句龙', '共工之子', 'Goulong', 'Houtu', '字裡行間', '寫木為舟', '一紙之島', '字里行间', '写木为舟', '一纸之岛'];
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
      // 第二章的預告（2026-12-15）：捲到那一段，等圖載好（捲到才載），再量
      await page.evaluate(() => document.getElementById('ch2').scrollIntoView());
      const c2img = await page.waitForFunction(() => { const i = document.querySelector('#ch2 img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 }).then(() => true, () => false);
      const c2 = await page.evaluate(() => {
        const s = document.getElementById('ch2'), box = (el) => { const q = el.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom, w: q.width }; };
        const img = s.querySelector('img'), h2 = s.querySelector('h2'), txt = s.querySelector('.ch2-txt');
        const fs = [...s.querySelectorAll('h2, p, figcaption, .badge, .btn')].map((e) => parseFloat(getComputedStyle(e).fontSize));
        return { order: [...document.querySelectorAll('main > section')].map((e) => e.id).join(' '), h2: h2.textContent, src: img.getAttribute('src'), nw: img.naturalWidth, alt: img.alt,
          img: box(img), txt: box(txt), h2b: box(h2), fs: Math.min(...fs), cta: (s.querySelector('.badge, .btn') || {}).textContent || '', text: s.innerText, page: document.body.innerText, sw: document.documentElement.scrollWidth, vw: innerWidth };
      });
      if (kind === 'desktop') {
        const nav = await page.evaluate(() => { const t = document.querySelector('header.top'), as = [...t.querySelectorAll('.sections a')]; return { tight: t.classList.contains('tight'), hrefs: as.map((a) => a.getAttribute('href')).join(' '), label: (as.find((a) => a.getAttribute('href') === '#ch2') || {}).textContent || '' }; });
        ok(code + ' desktop: the top bar links to the teaser as 「' + CH2_NAV[code] + '」 just before Contact, and the whole bar still fits on one line', nav.label === CH2_NAV[code] && / #ch2 #contact$/.test(nav.hrefs) && !nav.tight, nav);
        ok(code + ' desktop: the Chapter Two teaser sits between 完整版 and 聯絡 with its title 「' + CH2[code] + '」, the back-of-the-paper picture (840 square) loaded with alt text, and a DLC note',
          / features ch2 contact$/.test(c2.order) && c2.h2 === CH2[code] && /media\/ch2\/back\.jpg$/.test(c2.src) && c2img && c2.nw === 840 && c2.alt.length > 8 && /DLC/.test(c2.cta) && c2.fs >= 13, { order: c2.order, h2: c2.h2, src: c2.src, nw: c2.nw, img: c2img, alt: c2.alt, cta: c2.cta, fs: c2.fs });
        ok(code + ' desktop: the teaser puts the picture on the left and the words on the right', c2.img.r <= c2.txt.l && c2.img.w > 300, { img: c2.img, txt: c2.txt });
        const said = CH2_NO.filter((w) => c2.text.toLowerCase().includes(w.toLowerCase())), page_ = PAGE_NO.filter((w) => c2.page.includes(w));
        ok(code + ': no spoilers — the teaser names no one and says nothing of the Tubo, the flip or the endings; the page shows no hidden name and neither retired slogan', !said.length && !page_.length, { said, page_ });
      } else {
        ok(code + ' phone: the teaser stacks — picture above the title, no sideways scroll', c2img && c2.img.b <= c2.h2b.t + 1 && c2.sw <= c2.vw + 1, { img: c2.img, h2: c2.h2b, sw: c2.sw, vw: c2.vw });
      }
      ok(code + ' ' + kind + ': no page or console errors', !errs.length, errs.slice(0, 4));
      await ctx.close();
    }
  }
  await b.close();
  console.log(pass + '/' + (pass + fail) + ' passed');
  process.exit(fail ? 1 : 0);
})();
