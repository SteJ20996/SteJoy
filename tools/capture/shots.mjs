// 預告與網站的鏡頭。每個函式都在遊戲頁面裡跑（page.evaluate），所以只能用頁面裡的東西：XIEYI、World、G、U。
// setup(arg) 擺場面；frame({ f, n, fps, arg }) 每一幀先跑，再推進 1/30 息、截圖。

// 每個鏡頭都先跑：關掉真隨機的事件、關 HUD、字放大、人不會死
export const COMMON = ({ tile, lang, bar }) => {
  const g = XIEYI.game, w = g.world, p = g.player;
  // 介面的語言（2026-11-17，第一、二支預告共用）：CAP_LANG 不給是繁體、en 英文、hans 簡體。一律明寫：遊戲 v0.9.86 起非中文系統預設英文，錄影的瀏覽器是英文
  // 2026-12-12 網站的場景與靜圖照新畫風重錄：日文改用遊戲自己的日文介面（CAP_LANG=ja，遊戲 v0.9.93 起有）；預告照舊是英文介面加 CAP_BAR=ja（錄的時候遊戲還沒有日文）
  const ui = lang === 'en' || lang === 'ja' ? lang : '';
  if (window.EN && EN.lang !== ui) EN.set(ui);
  if (window.I18N && !!I18N.hans !== (lang === 'hans')) I18N.set(lang === 'hans' ? 'hans' : 'hant');
  if (g.langChanged) g.langChanged();
  // 日、越（韓暫停）的版本：遊戲沒有這幾種介面，錄英文介面（CAP_LANG=en），再把命條的名字、共工的方框、地上飄的字換成那一種語言（CAP_BAR=ja／vi／ko；叫法跟字幕一樣）。
  // 2026-11-17 使用者：對應語言的怪物血條資訊也要改成相應語言
  const BAR = bar ? ({
    ja: { name: { Fengxi: '封豨', Xiushe: '修蛇', Dafeng: '大風', Gonggong: '共工' }, mode: { Sea: '海', Land: '陸', Sky: '空' }, box: '18px', note: [[/alone/, '独力'], [/seconds? left/, '秒 残り']] },
    vi: { name: { Fengxi: 'Phong Hy', Xiushe: 'Tu Xà', Dafeng: 'Đại Phong', Gonggong: 'Cộng Công' }, mode: { Sea: 'Biển', Land: 'Đất', Sky: 'Trời' }, note: [[/alone/, 'một mình'], [/seconds? left/, 'giây còn lại']], long: '12.5px' },   // long：電腦版的環裡，兩個詞的名字（Cộng Công、Phong Hy、Đại Phong）照原本的字級會折成兩行、壓到時間——不折行、縮到這個字級（2027-01-02）
  
    ko: { name: { Fengxi: '봉희', Xiushe: '수사', Dafeng: '대풍', Gonggong: '공공' }, mode: { Sea: '바다', Land: '땅', Sky: '하늘' }, font: '"Gowun Batang", "LXGW WenKai TC", serif' },
  })[bar] : null;
  // 畫布上的字的對照（英文 → 該語言）：sub 字串裡出現就換（長的先換）；exact 整句一樣才換（方位這種短字）；star 是觀星的「英文 · 漢字」標籤，照漢字換。
  // 照錄英文版時記下的 <鏡頭>.floats.json 補。寫在函式裡：page.evaluate 只帶得走函式本身
  const DIRS = { ja: { N: '北', NE: '北東', E: '東', SE: '南東', S: '南', SW: '南西', W: '西', NW: '北西' }, vi: { N: 'Bắc', NE: 'Đông Bắc', E: 'Đông', SE: 'Đông Nam', S: 'Nam', SW: 'Tây Nam', W: 'Tây', NW: 'Tây Bắc' } };
  const HV = { '北斗': 'Bắc Đẩu', '北河': 'Bắc Hà', '南河': 'Nam Hà', '五諸侯': 'Ngũ Chư Hầu', '天潢': 'Thiên Hoàng', '咸池': 'Hàm Trì', '天關': 'Thiên Quan', '王良': 'Vương Lương', '勾陳': 'Câu Trần', '天船': 'Thiên Thuyền', '五車': 'Ngũ Xa', '軒轅': 'Hiên Viên', '大角': 'Đại Giác', '織女': 'Chức Nữ', '河鼓': 'Hà Cổ', '天津': 'Thiên Tân', '北極': 'Bắc Cực', '紫微': 'Tử Vi', '華蓋': 'Hoa Cái', '文昌': 'Văn Xương', '太微': 'Thái Vi', '天市': 'Thiên Thị', '角宿': 'Giác Tú', '亢宿': 'Cang Tú', '氐宿': 'Đê Tú', '房宿': 'Phòng Tú', '心宿': 'Tâm Tú', '尾宿': 'Vĩ Tú', '箕宿': 'Cơ Tú', '斗宿': 'Đẩu Tú', '牛宿': 'Ngưu Tú', '女宿': 'Nữ Tú', '虛宿': 'Hư Tú', '危宿': 'Nguy Tú', '室宿': 'Thất Tú', '壁宿': 'Bích Tú', '奎宿': 'Khuê Tú', '婁宿': 'Lâu Tú', '胃宿': 'Vị Tú', '昴宿': 'Mão Tú', '畢宿': 'Tất Tú', '觜宿': 'Chủy Tú', '參宿': 'Sâm Tú', '井宿': 'Tỉnh Tú', '鬼宿': 'Quỷ Tú', '柳宿': 'Liễu Tú', '星宿': 'Tinh Tú', '張宿': 'Trương Tú', '翼宿': 'Dực Tú', '軫宿': 'Chẩn Tú',
    // 2026-11-22 星官照 Stellarium 補齊後（遊戲 v0.9.125），預告觀星那一幕新露出來的名字
    '紫微右垣': 'Tử Vi Hữu Viên', '紫微左垣': 'Tử Vi Tả Viên', '太微右垣': 'Thái Vi Hữu Viên', '太微左垣': 'Thái Vi Tả Viên', '天市右垣': 'Thiên Thị Hữu Viên', '天市左垣': 'Thiên Thị Tả Viên', '策': 'Sách', '常陳': 'Thường Trần', '車府': 'Xa Phủ', '傳舍': 'Truyền Xá', '杠': 'Giang', '閣道': 'Các Đạo', '軍南門': 'Quân Nam Môn', '三台': 'Tam Thai', '尚書': 'Thượng Thư', '太陽守': 'Thái Dương Thủ', '太尊': 'Thái Tôn', '螣蛇': 'Đằng Xà', '天廚': 'Thiên Trù', '天大將軍': 'Thiên Đại Tướng Quân', '天鉤': 'Thiên Câu', '天槍': 'Thiên Thương', '天乙': 'Thiên Ất', '御女': 'Ngự Nữ', '造父': 'Tạo Phụ', '輔': 'Phụ', '柱史': 'Trụ Sử', '八穀': 'Bát Cốc', '大陵': 'Đại Lăng', '積屍': 'Tích Thi', '積水': 'Tích Thủy', '卷舌': 'Quyển Thiệt', '附路': 'Phụ Lộ', '天牢': 'Thiên Lao', '柱': 'Trụ', '座旗': 'Tọa Kỳ', '天陰': 'Thiên Âm', '相': 'Tướng', '積薪': 'Tích Tân', '司怪': 'Tư Quái', '天高': 'Thiên Cao', '天樽': 'Thiên Tôn', '月': 'Nguyệt', '郎位': 'Lang Vị', '周鼎': 'Chu Đỉnh', '鉞': 'Việt', '虎賁': 'Hổ Bôn', '太子': 'Thái Tử', '內屏': 'Nội Bình', '天將軍': 'Thiên Tướng Quân', '天苑': 'Thiên Uyển', '天街': 'Thiên Nhai', '天狼': 'Thiên Lang', '弧矢': 'Hồ Thỉ', '老人': 'Lão Nhân', '水府': 'Thủy Phủ', '四瀆': 'Tứ Độc', '水位': 'Thủy Vị', '酒旗': 'Tửu Kỳ', '少微': 'Thiếu Vi', '長垣': 'Trường Viên', '內平': 'Nội Bình', '三師': 'Tam Sư', '天床': 'Thiên Sàng', '內階': 'Nội Giai', '天紀': 'Thiên Kỷ', '七公': 'Thất Công', '貫索': 'Quán Sách', '招搖': 'Chiêu Dao', '玄戈': 'Huyền Qua', '天棓': 'Thiên Bổng', '女床': 'Nữ Sàng', '左樞': 'Tả Xu', '右樞': 'Hữu Xu', '陰德': 'Âm Đức', '天一': 'Thiên Nhất', '太一': 'Thái Nhất', '天柱': 'Thiên Trụ', '大理': 'Đại Lý', '女史': 'Nữ Sử', '四輔': 'Tứ Phụ', '六甲': 'Lục Giáp', '五帝內座': 'Ngũ Đế Nội Tọa', '天皇大帝': 'Thiên Hoàng Đại Đế', '內廚': 'Nội Trù', '靈臺': 'Linh Đài', '漸臺': 'Tiệm Đài' };
  const FLOAT_WORDS = {
    ja: { sub: { boat: '舟', missed: '空振り', claw: '爪痕', '+wood': '+木', 'wraith gone': '魄 消滅', courage: '胆力', 'stars · ease': '星 · 愜意', 'breeze · ease': '風 · 愜意' }, exact: DIRS.ja, star: (en, zh) => zh },
    vi: { sub: { boat: 'thuyền', missed: 'vồ hụt', claw: 'vuốt', '+wood': '+gỗ', 'wraith gone': 'Phách tan', courage: 'can đảm', 'stars · ease': 'sao · thư thái', 'breeze · ease': 'gió nhẹ · thư thái' }, exact: DIRS.vi, star: (en, zh) => HV[zh] ? HV[zh] + ' · ' + zh : zh },
    ko: { sub: {}, exact: {} },   // 韓文版暫停（2026-11-17 使用者）
  };
  const FW = bar ? (FLOAT_WORDS[bar] || { sub: {}, exact: {} }) : null;
  const tl = (t) => { if (!FW) return t; if (FW.exact[t]) return FW.exact[t]; const m = FW.star && t.match(/^(.+) · ([\u3400-\u9fff]+)$/); if (m) return FW.star(m[1], m[2]);
    for (const k of Object.keys(FW.sub).sort((x, y) => y.length - x.length)) if (t.indexOf(k) >= 0) t = t.split(k).join(FW.sub[k]); return t; };
  // 畫布上的字（地上飄的字、觀星的星名……）：記下帶英文字母的（capture.mjs 寫成 <鏡頭>.floats.json），日越版照對照表換
  window.__floats = [];
  { const P = CanvasRenderingContext2D.prototype, fill = P.fillText;
    P.fillText = function (t, ...a) { if (typeof t === 'string' && /[A-Za-z]/.test(t)) { if (window.__floats.length < 4000 && window.__floats.indexOf(t) < 0) window.__floats.push(t); t = tl(t); } return fill.call(this, t, ...a); }; }
  if (BAR) {
    const fix = () => { const nm = document.getElementById('bossbar-name'), md = document.getElementById('bossbar-mode');
      if (nm && BAR.name[nm.textContent]) nm.textContent = BAR.name[nm.textContent];
      if (nm && BAR.long) { nm.style.whiteSpace = 'nowrap'; nm.style.fontSize = nm.textContent.length > 6 ? BAR.long : ''; }
      if (md && BAR.mode[md.textContent]) md.textContent = BAR.mode[md.textContent];
      if (md && BAR.box) md.style.fontSize = BAR.box;
      const nt = document.getElementById('bossbar-note'); if (nt && BAR.note) { const w = document.createTreeWalker(nt, NodeFilter.SHOW_TEXT); for (let q; (q = w.nextNode());) { let t = q.nodeValue; for (const [re, to] of BAR.note) t = t.replace(re, to); if (t !== q.nodeValue) q.nodeValue = t; } }   // 命條下面那行（第一支預告看得到）
      if (BAR.font) for (const el of [nm, md]) if (el) el.style.fontFamily = BAR.font; };
    new MutationObserver(fix).observe(document.getElementById('bossbar'), { subtree: true, childList: true, characterData: true }); fix();   // 遊戲改了命條的字就換回來（截圖前就換好）
    if (BAR.font) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'http://127.0.0.1:8126/extra.css'; document.head.appendChild(l); }   // 韓文字型（8126 要給 CORS，見 README）
  }
  // 2027-01-02 照新介面重錄（遊戲 v0.9.230 起大魔王的血條在左上、電腦版是一個環，v0.9.231 起血少了冒火）：只留 #hud > #bars-top，擺在左上放大；placeBars() 是照五條、衣甲的位置擺的，錄影時那些都藏著，由這裡自己擺
  // rest 是另外要藏的（例如環旁邊的命數）；__hp(k) 把血擺到剩幾成——要拍出火就給五成以下
  window.__ring = (zoom, left, top, rest) => {
    if (g.placeBars) g.placeBars = () => {};
    const t = document.getElementById('bars-top'), b = document.getElementById('bossbar'); t.classList.add('left'); if (b.parentNode !== t) t.prepend(b);
    document.getElementById('cine').textContent = 'body > *:not(#world):not(#sky):not(#hud){display:none!important} #hud > *:not(#bars-top){display:none!important} #minibars{display:none!important}'
      + ' #bars-top{zoom:' + zoom + '!important;left:' + left / zoom + 'px!important;top:' + top / zoom + 'px!important}' + (rest ? ' ' + rest + '{display:none!important}' : '');
  };
  window.__hp = (k) => { const e = g.bossEnt(); if (e) e.hp = Math.round((e.max || G.DB[e.type].hp) * k); };
  // 2027-01-02：遊戲後來加的、會自己跑進鏡頭的也關掉——蠱（v0.9.226，會把旁邊的字弄「惑」、地上一片紫）、第三夜探路的魄（v0.9.223）、先去見玄武與「下一步換了」的字條（v0.9.235）
  g.guOn = false; g.scoutOn = false; g.xuanOn = false; g.nextSayOn = false; g.ents.list = g.ents.list.filter(e => e.type !== '蠱');
  // 第一支都是安靜的場面：走近的兇獸（虎狼豹蛇……）收掉，免得哪一種語言剛好走進鏡頭；魄、蜃、大魔王照舊。第二支要打牠們，EXTRA 裡寫 window.__wild = true
  setInterval(() => { if (window.__wild) return; const q = (e) => e.type !== '魄' && e.type !== '蜃' && !g.bossGlyph(e.type) && g.ents.isHostile(e); if (g.ents.list.some(q)) g.ents.list = g.ents.list.filter(e => !q(e)); }, 100);
  g.ents.seaP = 0; g.ents.toothP = 0; g.ents.harpyP = 0; g.ents.birdP = 0; g.ents.snuffP = 0;
  w.fogP = 0; w.fogStep = 1e9; g.warnEnabled = false; g.visitsOn = false; w.hailP = 0;
  g.swellP = 0; g.billowP = 0; g.waves = [];   // 遊戲 v0.9.91 起海上會自己起湧、濤（真的隨機，各語言錄出來會不一樣、還會推船）；要的鏡頭自己擺
  w.snowP = 0; w.thunderP = 0; w.galeP = 0; w.breezeP = 0; w.galeRuinP = 0; w.galeScareP = 0; g.galePushP = 0;
  w.rainUntil = 0; w.nextRainAt = 1e12;
  p.tut = Object.assign(p.tut || {}, { farm: 1, mouse: 1, pounce: 1, sparrowLocust: 1, roomFit: 1 });
  g.renderer.tile = tile;
  const st = document.createElement('style'); st.id = 'cine';
  st.textContent = 'body > *:not(#world):not(#sky){display:none!important}';
  document.head.appendChild(st);
  setInterval(() => { p.hp = p.maxHp || 100; p.san = 100; p.food = 95; p.warm = 50; p.sta = 100; p.insane = false; p.knock = 0; }, 100);   // 溫（遊戲 v0.9.207 起暖改溫）：50 是舒適，95 已經快熱了
  const DAY = XIEYI.DAY;
  window.__c = {
    DAY,
    at(day, frac) { w.time = DAY * day + DAY * frac; g.sunC = null; },
    dusk(day) { w.time = DAY * day; g.sunC = null; return g.duskT(); },
    key(code, down) { window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true })); },
    put(x, y) { p.x = p.rx = x; p.y = p.ry = y; },
    fill(x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) w.set(x, y, ch); },
    // 一間屋的格子：外框是磚，下面中間一扇門，左右各一扇窗；回傳照砌的順序排好的 [x, y, 字]
    house(cx, cy, hw, hh) {
      const out = [];
      for (let x = cx - hw; x <= cx + hw; x++) out.push([x, cy - hh]);
      for (let y = cy - hh + 1; y <= cy + hh; y++) out.push([cx + hw, y]);
      for (let x = cx + hw - 1; x >= cx - hw; x--) out.push([x, cy + hh]);
      for (let y = cy + hh - 1; y > cy - hh; y--) out.push([cx - hw, y]);
      return out.map(([x, y]) => [x, y, (y === cy + hh && x === cx) ? '門' : (y === cy - hh && Math.abs(x - cx) === Math.ceil(hw / 2)) ? '窗' : (x === cx - hw && y === cy) ? '窗' : '磚']);
    },
    home() {   // 出生點東南方清出一塊地，蓋好屋（各鏡頭共用）
      const cx = p.x + 1, cy = p.y + 1;
      this.fill(cx - 9, cy - 6, cx + 9, cy + 7, '草');
      for (const [x, y, ch] of this.house(cx, cy, 3, 2)) w.set(x, y, ch);
      w.set(cx - 2, cy - 1, '床'); w.set(cx + 2, cy - 1, '灶'); w.set(cx + 2, cy + 1, '櫃'); w.set(cx - 2, cy + 1, '燈');
      w.set(cx + 1, cy + 3, '燈'); w.set(cx - 5, cy + 4, '田'); w.set(cx - 4, cy + 4, '田'); w.set(cx - 3, cy + 4, '田');
      return { cx, cy };
    },
  };
};

export const SHOTS = [
  {   // 一、取木：人在林子裡往右走，一路採
    name: 'gather', sec: 6, seed: 7,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player; c.at(2, 0.42);
      p.fx = 1; p.fy = 0;
    },
    frame({ f }) {
      const c = window.__c, g = XIEYI.game, p = g.player;
      const beat = f % 45;
      if (beat === 0) c.key('KeyD', true);
      if (beat === 8) c.key('KeyD', false);
      if (beat === 12) { p.fx = 0; p.fy = 1; const t = g.world.get(p.x, p.y + 1); if (!/[木林]/.test(t)) g.world.set(p.x, p.y + 1, '木'); g.action = null; g.pressGather(); }
    },
  },
  {   // 二、砌屋：一塊一塊砌起來，再擺床灶櫃燈
    name: 'build', sec: 6, seed: 7,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player; c.at(2, 0.47);
      const cx = p.x + 1, cy = p.y + 1; c.fill(cx - 9, cy - 6, cx + 9, cy + 7, '草');
      c.put(cx, cy + 4); p.fx = 0; p.fy = -1;
      window.__plan = c.house(cx, cy, 3, 2).concat([[cx - 2, cy - 1, '床'], [cx + 2, cy - 1, '灶'], [cx + 2, cy + 1, '櫃'], [cx - 2, cy + 1, '燈'], [cx + 1, cy + 3, '燈']]);
    },
    frame({ f }) {
      const plan = window.__plan, i = Math.floor((f - 6) / 4);
      if (f >= 6 && (f - 6) % 4 === 0 && plan[i]) XIEYI.game.world.set(plan[i][0], plan[i][1], plan[i][2]);
    },
  },
  {   // 三、入夜：縮時從日落前快轉到天黑——燈照著的磚甓一起慢慢由墨色變成暗光（遊戲 v0.9.57），照不到的照舊是墨字；天黑透了魄從暗處飄來、在燈外徘徊，最後一隻撲上來被燈燒滅
    name: 'night', sec: 9, seed: 7,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player; const dusk = c.dusk(12); c.at(12, dusk - 0.025);   // 第十三夜（試玩裡就有）；從日落前約三十分起
      const { cx, cy } = c.home(); c.put(cx - 1, cy); p.fx = 1; p.fy = 0;
      g.ents.dashT = 1e9; g.ents.list = g.ents.list.filter(e => e.type !== '狼' && e.type !== '虎');
      // 遊戲裡魄本來就穿得過磚（怕光穿磚），可是鏡頭裡停在磚上看起來像卡在牆裡：錄的時候不讓牠站上人造的東西
      const ents = g.ents, stand = ents.canStand.bind(ents), built = /[磚甓門窗墟扉籬燈灶櫃床鼎甕缸]/;
      ents.canStand = (type, x, y, night) => stand(type, x, y, night) && !(type === '魄' && built.test(g.world.get(x, y)));
      window.__home = { cx, cy, dusk };
    },
    frame({ f }) {
      const c = window.__c, g = XIEYI.game, w = g.world, h = window.__home;
      if (f < 135) w.time += c.DAY * 0.09 / 135;   // 前四息半：日落前三十分快轉到日落後九十多分（燈照著的字在日落後五刻亮足，約第一百一十幀）
      const spots = { 150: [h.cx + 8, h.cy - 3], 168: [h.cx - 8, h.cy + 4], 186: [h.cx + 7, h.cy + 6], 204: [h.cx - 6, h.cy - 5] };
      if (spots[f]) g.ents.add('魄', spots[f][0], spots[f][1], {});
      if (f === 240) g.ents.dashT = 0;
      if (f === 250) g.ents.dashT = 1e9;
    },
  },
  {   // 四、雪：開春的傍晚，屋裡屋外點著燈
    name: 'snow', sec: 6, seed: 7, warm: 1,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; const d = c.dusk(6); c.at(6, d + 0.01);   // 開春頭十天常下雪（試玩裡就有）
      const { cx, cy } = c.home(); c.put(cx + 3, cy + 4); p.fx = -1; p.fy = 0;
      w.set(cx + 5, cy - 3, '燈'); w.set(cx - 6, cy + 5, '燈');
      w.wx = 'snow'; w.rainUntil = w.time + c.DAY;
    },
    frame({ f }) {
      const c = window.__c, p = XIEYI.game.player, ev = window.__events = window.__events || { steps: [] };
      if (ev.at !== undefined && (p.x !== ev.px || p.y !== ev.py)) ev.steps.push(f - 1);   // 上一幀推進時走了一步（配樂的踩雪聲照這個）
      ev.at = f; ev.px = p.x; ev.py = p.y;
      if (f === 60) c.key('KeyA', true); if (f === 66) c.key('KeyA', false);
      if (f === 120) c.key('KeyA', true); if (f === 126) c.key('KeyA', false);
    },
  },
  {   // 五、雷雨：傍晚，雷落在屋外
    name: 'thunder', sec: 6, seed: 7,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; c.at(150, 0.66);
      const { cx, cy } = c.home(); c.put(cx, cy); p.fx = 0; p.fy = 1;
      w.wx = 'thunder'; w.rainUntil = w.time + c.DAY; window.__home = { cx, cy };
      g.boltT = 1e9;   // 不要遊戲自己隨機落的雷，只要下面排好的三道
      // 雷先亮一圈（boltWarn），一息後遊戲自己落下來（boltStrike：閃光、劈痕）；記下落在哪一幀，配樂的雷聲照這個對齊
      const ev = window.__events = { strikes: [] }, strike = g.boltStrike.bind(g);
      g.boltStrike = (x, y) => { ev.strikes.push(window.__frame); return strike(x, y); };
    },
    frame({ f }) {
      const g = XIEYI.game, h = window.__home;
      window.__frame = f; g.boltT = 1e9;
      const plan = { 10: [h.cx + 6, h.cy + 4], 70: [h.cx - 7, h.cy - 3], 120: [h.cx + 2, h.cy + 6] };
      if (plan[f]) g.boltWarn(plan[f][0], plan[f][1]);
    },
  },
  {   // 六、五穀：一塊田，字一組一組長出來（遊戲 v0.9.236）
    name: 'crops', sec: 6, seed: 7,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; c.at(80, 0.45);
      const cx = p.x, cy = p.y; c.fill(cx - 9, cy - 6, cx + 9, cy + 6, '草');
      const kinds = ['黍', '稷', '菽', '黍', '稷'];
      w.onCrop = null; w.catNear = () => true; w.scared = () => true;
      window.__field = [];
      for (let j = -2; j <= 2; j++) for (let i = -6; i <= 6; i++) { const x = cx + i, y = cy + j; w.set(x, y, '田'); w.plant(x, y, kinds[(i + 6) % 5]); const r = w.crops.get(U.key(x, y)); r.pk = 2; r.ms = 2; window.__field.push(U.key(x, y)); }
      c.put(cx, cy + 4); p.fx = 0; p.fy = -1;
      g.ents.list = g.ents.list.filter(e => e.type !== '雀' && e.type !== '鼠');
    },
    frame({ f, n }) {
      const w = XIEYI.game.world, DAY = window.__c.DAY, step = 30 / (n - 30);
      if (f < 15 || f > n - 15) return;
      for (const k of window.__field) { const r = w.crops.get(k); if (r) r.t -= DAY * step; }
      w.cropDay = w.dayIdx() - 1; w.cropTick();
    },
  },
  {   // 六之二、造字（遊戲 v0.9.69 錄）：月夜，廢村井邊二十格內的一間屋，人把偏旁「子」擺進屋裡——「从子在宀下」，第一個字民「字」走出字典；
      // 那一刻天雨粟（身邊飄起「粟」），那一夜鬼夜哭（屋外的魄一隻隻散掉）。全是遊戲自己的 placeZi()，鏡頭只擺場面
    name: 'zi', sec: 6, seed: 7, warm: 0.5,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; const d = c.dusk(12); c.at(12, d + 0.07);   // 第十三夜（試玩裡就有），天黑透、月亮在天上
      const well = g.cunWell(), cx = well.x - 10, cy = well.y - 3;   // seed 7 的廢村東邊是海、西南有寺：屋蓋在村的西北邊，村井與一圈墟留在畫面右邊
      c.fill(cx - 6, cy - 6, well.x - 5, well.y, '草');
      for (const [x, y, ch] of c.house(cx, cy, 3, 2)) w.set(x, y, ch);
      w.set(cx - 2, cy - 1, '燈'); w.set(cx + 2, cy - 1, '櫃'); w.chests.set(U.key(cx + 2, cy - 1), [{ n: '稷', c: 4 }]);   // 屋裡一盞燈、一口櫃裝著穀（字民一天吃一份）
      w.set(well.x + 1, well.y + 2, '燈');
      c.put(cx + 1, cy + 1); p.fx = 0; p.fy = -1;
      p.cun = { wrote: { '休': 1, '明': 1, '囷': 1 } }; g.mingNow = true;   // 只錄「字」這一下：休明囷當作寫過了，屋裡有窗也不再跳「明」
      p.bag = [{ n: '子', c: 1 }]; p.sel = 0; g.barSig = '';
      g.ents.dashT = 1e9; g.ents.list = g.ents.list.filter(e => e.tame || e.type === '魚');
      const ents = g.ents, stand = ents.canStand.bind(ents), built = /[磚甓門窗墟扉籬燈灶櫃床鼎甕缸]/;   // 跟第十三夜那段一樣：錄的時候魄不站上人造的東西
      ents.canStand = (type, x, y, night) => stand(type, x, y, night) && !(type === '魄' && built.test(w.get(x, y)));
      for (const [x, y] of [[cx + 6, cy - 5], [cx - 7, cy + 3], [cx + 4, cy + 5], [cx - 5, cy - 6]]) g.ents.add('魄', x, y, {});
    },
    frame({ f }) {
      if (f === 45) XIEYI.game.placeZi();   // 一息半：擺下子
    },
  },
  {   // 七、觀星：晴夜抬頭，天慢慢轉。抬頭放慢（2026-11-06 使用者：預告第 35 秒抬頭太快）：第 36 幀才抬、走 4 息（遊戲裡是 1.6 息；遊戲自己會照 smoothstep 緩進緩出，這裡只把進度線性推慢），抬完了天才開始轉
    name: 'gaze', sec: 9.6, seed: 7, fresh: true,   // fresh：截到跟上一幀一樣的畫面就重截（capture.mjs）
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player; const d = c.dusk(11); c.at(11, Math.min(0.98, d + 0.12));   // 第十一夜，晴（試玩裡就有）
      const { cx, cy } = c.home(); c.put(cx, cy + 5); p.fx = 0; p.fy = -1;
      g.gazeCulture = 0;
      // 2026-12-12 照新畫風重錄：遊戲 v0.9.128 起觀星時有獸逼近，那一邊的畫面邊上會滲朱墨（觀星安全）——錄的時候先把附近的生靈清掉
      g.ents.list = g.ents.list.filter(e => e.tame || e.type === '魚' || U.cheb(e.x, e.y, p.x, p.y) > 30);
    },
    frame({ f }) {
      const g = XIEYI.game, F0 = 36, RAISE = 120;   // 30 幀一息：1.2 息時抬頭、5.2 息抬完
      { const p = g.player, E = g.ents; E.list = E.list.filter(e => !((E.isHostile(e) || e.type === '魄') && U.cheb(e.x, e.y, p.x, p.y) <= 14)); }   // 夜裡新走近的敵對獸與魄也收掉（不讓畫面邊上滲朱墨；身上沒光時十格內的魄也會滲，2026-12-14 重錄預告時才遇到）
      if (f === F0) g.toggleGaze();
      if (!g.gaze || f < F0) return;
      g.gaze.hit = g.hitN || 0;   // 2026-11-06 使用者：預告第 40 秒觀星有一陣抖動。錄影時命一直補滿，夜裡野獸咬了一口看不出來，可是遊戲記著「挨了打就回過神來低頭」，下面又每幀把頭拉回去，兩邊拉扯、天就上下跳（低多少看那一幀遊戲畫了幾回）。每幀把挨打的數對齊，不讓它低頭
      const u = Math.min(1, (f - F0) / RAISE);
      g.gaze.dir = u < 1 ? 0 : 1; g.gaze.s = u;   // 自己推抬頭的進度，不讓遊戲照 1.6 息走（畫的時候遊戲再照 smoothstep 緩進緩出）
      if (u >= 1) { const k = Math.min(1, (f - F0 - RAISE) / 30); g.gaze.az += 0.0035 * k; g.gaze.alt = Math.min(1.05, g.gaze.alt + 0.0012 * k); }   // 抬完了天才慢慢轉起來
      if (g.sky) g.sky.mwKey = null;   // 銀河每幀都重畫：遊戲為了省力，天在轉時銀河那層每 0.12 息才重畫一次，星每幀動、銀河一格一格跳
    },
    paint() { const g = XIEYI.game; g.renderer.draw(g, 0, g.animT || 0); if (g.gaze) g.gazeTick(0, false); },   // capture.mjs 截圖前叫：照這一幀的視角畫好（dt 0，live false 不判挨打）
  },
  {   // 八、渡海（完整版）：孤帆在外海往東開，海上浮著蜃；先一組湧把船推開一格，再一道濤推開兩格（遊戲 v0.9.91：浪頭是彎的、長的，湧一組兩三道；濤兩排厚、兩格寫一個大字，只在離陸地十五格外的深海起；2026-11-17 使用者：宣傳片要有湧與濤、濤要看得出比湧大，浪不是一根直線、也不會這麼短）
    name: 'sail', sec: 6, seed: 7, full: true, warm: 1.5, tile: 56,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; c.at(40, 0.42);
      const open = (x, y) => { for (let i = -6; i <= 42; i += 6) for (let j = -12; j <= 12; j += 6) if (!w.openSea(x + i, y + j, 16)) return false; return true; };   // 船一路往東開四十來格、上下各被推幾格，整段都要在深海
      const cand = []; for (let y = -90; y <= 90; y += 6) for (let x = 150; x <= 420; x += 6) cand.push([x, y]); cand.sort((a, b) => Math.hypot(a[0] - 200, a[1]) - Math.hypot(b[0] - 200, b[1]));
      const at = cand.find(([x, y]) => open(x, y)) || [260, 0];
      c.put(at[0], at[1]); p.sailing = true; p.ship = World.newShip('孤帆'); g.shipNow(); p.fx = 1; p.fy = 0;
      g.ents.add('蜃', at[0] - 2, at[1] + 4, { moveT: 0, atk: 1e9, fogT: 1e9 });   // 蜃在船後面跟著
      window.__sea = at;
      window.__wave = (kind, cx, cy, dx, dy, opt) => g.addWave(kind, cx, cy, [dx, dy], opt);   // 擺一道浪：長度、幾道、走幾步、形狀的種子都定下來（遊戲起浪時是隨機的，各語言要錄得一樣）
    },
    frame({ f }) {
      const g = XIEYI.game, p = g.player;
      if (f >= 3 && f % 6 === 0) g.shipStep(1, 0, 'h');
      if (f === 14) window.__wave('湧', p.x + 5, p.y + 4, 0, -1, { len: 18, rows: 3, run: 18, seed: 11 });   // 一組三道湧從南邊來（彎的、長的），頭一道打到船推開一格
      if (f === 60) window.__wave('濤', p.x + 5, p.y - 7, 0, 1, { len: 28, run: 24, seed: 5 });   // 一道長長的濤從北邊壓下來，推開兩格
    },
  },
  {   // 九、共工（完整版）：不周山
    name: 'gong', sec: 7, seed: 7, full: true, warm: 1.5, tile: 56, bossbar: true,
    setup() {
      const c = window.__c, g = XIEYI.game, p = g.player; c.at(60, 0.5);
      p.bosses = { '修蛇': { day: 1 }, '封豨': { day: 1 }, '大風': { day: 1 } };
      const z = g.bossZone('共工'); const at = g.nearestTile(z.x + 6, z.y + 4, (x, y) => g.ents.canStand('人', x, y), 20) || [z.x + 6, z.y + 4];
      c.put(at[0], at[1]); p.fx = -1; p.fy = 0;
      g.startFight('共工', 'none');
      const e = g.bossEnt(); if (e) { Object.assign(e, g.ents.gongFresh('land'), { modeT: 999 }); e.x = e.rx = at[0] - 5; e.y = e.ry = at[1] - 1; g.ents.gongSettle && g.ents.gongSettle(e); }
      window.__ring(1.7, 56, 20); window.__hp(0.18);   // 兩成以下：旺火
    },
  },
];

// 開頭：起始頁的字標一筆一筆寫出水（v0.9.50 照使用者手畫的七步：蜃身、浪頂、浪身、船底、桅杆、掛帆、蜃頭）；結尾：字標停住，下面寫網址
// 動畫約 4.1 息、這一段 4.6 息又要淡入下一段，預告裡放快 1.15 倍（3.4 息寫完），寫好的字標停得住
const TITLE_SPEED = 1.15;
const SEEK = ({ f, fps, arg }) => { for (const a of document.getAnimations()) a.currentTime = f * 1000 / fps * (arg || 1); };
SHOTS.unshift({ name: 'title', sec: 4.6, page: 'title.html', arg: TITLE_SPEED, setup() { for (const a of document.getAnimations()) a.pause(); }, frame: SEEK });
SHOTS.push({ name: 'end', sec: 4, page: 'title.html', setup() { document.body.classList.add('end'); for (const a of document.getAnimations()) { a.pause(); a.currentTime = 9000; } } });
