// 介紹頁「完整版 · 上不周山」那一張（2026-12-07，使用者：「完整版這裡不應該用插畫，這裡的上不周山（不影響『畫』那一欄）應該是實機渲染」）。
// 遊戲本身的畫面：借第二支預告的 EXTRA（定住亂數、開仗的小工具），疊上去的光影那幾層藏起來；介面只留大魔王的命條（照遊戲自己的位置）。
// 不周山是一圈「山」圍著礫石台地（地界中心往外約四十一格起是山）：人放在台地北邊、離中心三十八格，山那一圈佔畫面上面四五排；
// 共工（陸）在人左邊四格，召下的三顆隕石「◎」正圍著人。取第 42 幀。
//   SHOTS=tools/capture/feature.mjs STILL_EVERY=42 node tools/capture/capture.mjs <資料夾> gongfeat --stills
//   ffmpeg -i <資料夾>/gongfeat/s0042.png -vf scale=960:540:flags=lanczos -q:v 4 assets/media/stills/gong<-語言>.jpg
// 五種語言各錄一次（命條上的字跟著換）：繁中不帶、簡中 CAP_LANG=hans、英文 CAP_LANG=en、日文與越南文 CAP_LANG=en CAP_BAR=ja／vi
export { COMMON } from './shots.mjs';
export { EXTRA } from '../fight/shots.mjs';
export const PAUSE = true;
export const SHOTS = [{
  name: 'gongfeat', sec: 2.4, seed: 7, tile: 64, rand: 15, fx: { storm: false, shadows: 0, rays: 0, vig: 0, flash: 0 },
  setup() {
    const c = window.__c, f = window.__f, g = XIEYI.game; c.at(60, 0.5);
    g.player.bosses = { '修蛇': { day: 1 }, '封豨': { day: 1 }, '大風': { day: 1 } }; f.arm(['九閽鳴雷', '燭龍焚溟', '青冥落羽'], '九閽鳴雷');
    const e = f.fight('共工', 0, -38, -4, 0, Object.assign(g.ents.gongFresh('land'), { modeT: 999, meteorCD: 0.6, buttCD: 9 }));
    if (f.faceTo) f.faceTo(e); else f.face(-1, 0);
    for (const cv of document.querySelectorAll('.cinefx')) cv.style.display = 'none';
    document.getElementById('cine').textContent = 'body > *:not(#world):not(#sky):not(#hud){display:none!important} #hud > *:not(#bottom){display:none!important} #bottom > *:not(#bars){display:none!important}';
  },
}];
