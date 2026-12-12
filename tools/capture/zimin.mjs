// 介紹頁「完整版 · 字民與遁門」那一張（2026-12-12，使用者「跟著你的建議走」：完整版補一張字民與遁門的卡）。
// 遊戲本身的畫面（測試庫 ch1 v0.9.211 打的桌面頁：字民一律照「字」的大小畫是這一版修的，正式服 v0.9.210 的守信炙析初畫得跟雀鼠一樣小；
// 上線以後照正式庫的頁面重錄也一樣）：本島的村（seed 7 的村井在 (-23,-18)），村西、村北各蓋一間屋，
// 六個字民照遊戲的樣子住在屋裡（字民只在自己那間屋裡走，見 entities.js）：北屋字、守、信，西屋炙、析、初；
// 「人」站在村井南邊，正在隨處遁（站定三息、身旁一圈朱墨畫滿，右上一個「遁」），一圈畫到三分之二。鏡頭定住，不跟著人。
//   GAME_URL=http://127.0.0.1:<埠>/index.html SHOTS=tools/capture/zimin.mjs CAP_PAUSE=1 CAP_RATE=3 node tools/capture/capture.mjs <資料夾> zimin --stills
//   ffmpeg -i <資料夾>/zimin/s0005.png -vf scale=960:540:flags=lanczos -q:v 4 assets/media/stills/zimin<-語言>.jpg
// 五種語言各錄一次（畫面上的字跟著換：簡中轉簡體）：繁中不帶、簡中 CAP_LANG=hans、英文 CAP_LANG=en、日文 CAP_LANG=ja、越南文 CAP_LANG=en CAP_BAR=vi
export { COMMON } from './shots.mjs';
export const PAUSE = true;
export const SHOTS = [{
  name: 'zimin', sec: 0.2, seed: 7, tile: 72, warm: 0.5,
  setup() {
    const c = window.__c, g = XIEYI.game, p = g.player, w = g.world; c.at(20, 0.55);
    const v = g.cunWell(0), wx = v.x, wy = v.y, d = g.day();
    c.fill(wx - 13, wy - 6, wx - 5, wy, '草'); c.fill(wx - 4, wy - 10, wx + 4, wy - 4, '草');   // 兩間屋的地清成草（不動村的墟與村西的寺）
    for (const [x, y, ch] of c.house(wx - 9, wy - 3, 3, 2)) w.set(x, y, ch);   // 西屋
    for (const [x, y, ch] of c.house(wx, wy - 7, 3, 2)) w.set(x, y, ch);       // 北屋：門對著村的北門
    w.set(wx - 11, wy - 4, '床'); w.set(wx - 7, wy - 4, '灶'); w.set(wx - 7, wy - 2, '甕'); w.chests.set(U.key(wx - 7, wy - 2), [{ n: '稷', c: 6, ds: Array(6).fill(d) }]);
    w.set(wx - 2, wy - 8, '床'); w.set(wx + 2, wy - 8, '櫃'); w.chests.set(U.key(wx + 2, wy - 8), [{ n: '黍', c: 6, ds: Array(6).fill(d) }]);
    g.ents.list = g.ents.list.filter(e => e.type === '魚' || U.cheb(e.x, e.y, wx, wy) > 30);
    const at = { min: [wx - 1, wy - 8], shou: [wx + 1, wy - 7], xin: [wx - 1, wy - 6], zhi: [wx - 8, wy - 3], xi: [wx - 10, wy - 3], chu: [wx - 9, wy - 2] };
    const vil = {}, TYPE = { min: '字', shou: '守', xin: '信', zhi: '炙', xi: '析', chu: '初' };
    for (const k of Object.keys(at)) { vil[k] = { x: at[k][0], y: at[k][1], fed: d, roof: d, since: d }; g.ents.add(TYPE[k], at[k][0], at[k][1], { moveT: 1e9, vil: 0 }); }
    p.cun = { wrote: { '休': 1, '明': 1, '囷': 1 }, vil: [vil] }; g.mingNow = true;
    c.put(wx, wy + 1); p.fx = 0; p.fy = -1;
    p.bag = [{ n: '符紙', c: 4 }]; p.sel = 0; g.barSig = '';
    p.gates = p.gates || {}; const home = G.gateNet(g.seed).list.find(o => o.home); if (home && !p.gates['n:' + home.id]) g.lightGate(home, false);
    window.__dun = 'n:' + (home ? home.id : 'n0');
    const R = g.renderer, CX = wx - 3 + 0.5, CY = wy - 2.5 + 0.5;   // 鏡頭定住：畫面中心在村井西北一點，兩間屋、村、寺、東邊的湖邊都在
    Object.defineProperty(R, 'camX', { get: () => CX, set() {}, configurable: true });
    Object.defineProperty(R, 'camY', { get: () => CY, set() {}, configurable: true });
  },
  frame() {
    const g = XIEYI.game, p = g.player;
    p.dun = { key: window.__dun, st: null, t: 1.9, x: p.x, y: p.y };   // 一圈畫到三分之二就停在那裡（每幀拉回去，不讓它真的遁走）
  },
}];
