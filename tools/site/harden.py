#!/usr/bin/env python3
"""stejoy.com 頁面的安全加固（2026-12-15，使用者：「請檢查一下網頁是有沒有問題，確保代碼盡量沒有潛在漏洞」；README「安全」那一節）

每一頁在 <head> 的 <meta charset> 正後面放：
1. 一條 CSP（<meta http-equiv="Content-Security-Policy">）：腳本只認同網域的檔與這一頁自己的行內腳本（照內容算 sha256），
   被塞進頁面的 <script>、onerror= 這類事件屬性、javascript: 連結都不會執行；樣式照舊放行行內（介面與遊戲大量用 style=）；
   圖、影片、字型、連線只認同網域（加上 data:、blob:）。《力透紙背》試玩頁照遊戲從 Google Fonts 載字型（README 記的例外），
   頁面裡有 Google Fonts 的 <link> 才放行那兩個網域。不給別的網站用框架嵌入（frame-ancestors）meta 給不了，寫在 _headers。
2. 兩個試玩頁另放一段網址守門：遊戲讀網址以前，把只給自動測試用的參數（autostart、over、slot、pro、tut）從網址拿掉。
   2026-12-15 在線上實測：打開《墨畫蒼生》試玩頁的 ?autostart=1&over=1、《力透紙背》試玩頁的 ?autostart=1，都會直接開新局、
   蓋掉玩家的存檔——別人丟一個連結就能清掉存檔。

用法：python3 tools/site/harden.py [頁面……]（不給就做全站的頁面）。build-site.py 產生完頁面會自己跑，
tools/site/play.mjs、tools/litou/play.py 包完試玩頁也會跑；同一頁跑幾次結果都一樣（先拿掉舊的再放）。
頁面裡的行內腳本改了（例如手改 HTML）就要重跑，不然那段腳本會被 CSP 擋下來；tools/site/check-sec.cjs 會查。
"""
import base64, hashlib, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TEST_PARAMS = ['autostart', 'over', 'slot', 'pro', 'tut']   # 只給自動測試用的網址參數（遊戲庫的冒煙測試在本機用）
CSP_RE = re.compile(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n?', re.I)
GUARD_RE = re.compile(r'<script data-guard="url">.*?</script>\n?', re.S)
GUARD = ('<script data-guard="url">/* 網址守門（tools/site/harden.py）：只給自動測試用的參數在公開的試玩頁不算數'
         '——?autostart=1&over=1 會直接開新局、蓋掉存檔 */'
         'try{var u=new URL(location.href),s=u.searchParams,x=0;[' + ','.join("'%s'" % p for p in TEST_PARAMS) + ']'
         '.forEach(function(k){if(s.has(k)){s.delete(k);x=1}});'
         "if(x){var q=s.toString();history.replaceState(history.state,'',u.pathname+(q?'?'+q:'')+u.hash)}}catch(e){}</script>")
SCRIPT_RE = re.compile(r'<script\b([^>]*)>(.*?)</script\s*>', re.S | re.I)
JS_TYPES = {'', 'text/javascript', 'application/javascript', 'module'}   # 其他 type（application/json 這類資料）不執行，CSP 不管
GF_RE = re.compile(r'<link\b[^>]*href="https://fonts\.googleapis\.com/', re.I)
# Cloudflare 的網站分析（Web Analytics）：Cloudflare 在邊緣替每一頁自動插一段外部腳本 beacon.min.js，回傳到 cloudflareinsights.com。
# 本機的 http.server 沒有這一段；2026-12-15 第一次上線時線上的檢查抓到它被 CSP 擋下（頁面報錯、統計停了），當天補上這兩個網域
CF_BEACON, CF_RUM = 'https://static.cloudflareinsights.com', 'https://cloudflareinsights.com'


def pages():
    """全站的頁面：首頁、兩部遊戲的介紹頁（五語）、兩個試玩頁"""
    skip = {'tools', 'worker', 'node_modules', '.git', '.wrangler'}
    return sorted(p for p in ROOT.rglob('index.html') if not (set(p.relative_to(ROOT).parts) & skip))


def hashes_of(doc):
    out = []
    for attrs, body in SCRIPT_RE.findall(doc):
        if re.search(r'\bsrc\s*=', attrs):
            continue
        t = re.search(r'\btype\s*=\s*["\']?([^"\'\s>]*)', attrs)
        if (t.group(1).strip().lower() if t else '') not in JS_TYPES:
            continue
        h = 'sha256-' + base64.b64encode(hashlib.sha256(body.encode('utf-8')).digest()).decode()
        if h not in out:
            out.append(h)
    return out


def policy(doc, hashes):
    gf = bool(GF_RE.search(doc))
    join = lambda *xs: ' '.join(x for x in xs if x)
    return '; '.join([
        "default-src 'self'",
        'script-src ' + join("'self'", CF_BEACON, *("'%s'" % h for h in hashes)),
        'style-src ' + join("'self'", "'unsafe-inline'", 'https://fonts.googleapis.com' if gf else ''),
        'font-src ' + join("'self'", 'data:', 'https://fonts.gstatic.com' if gf else ''),
        "img-src 'self' data: blob:",
        "media-src 'self' data: blob:",
        "connect-src 'self' " + CF_RUM,
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "frame-src 'none'",
        "worker-src 'none'",
        'upgrade-insecure-requests',
    ])


def harden(path):
    p = Path(path)
    doc = p.read_text(encoding='utf-8')
    doc = GUARD_RE.sub('', CSP_RE.sub('', doc))
    m = re.search(r'<meta charset="utf-8">\n', doc, re.I)
    if not m:
        sys.exit(f'{p}: 找不到 <meta charset="utf-8"> 那一行，CSP 要放在它後面、所有腳本前面')
    at = m.end()
    if doc.find('<script', 0, at) >= 0:
        sys.exit(f'{p}: <meta charset> 前面就有腳本，CSP 管不到它')
    if p.parent.name == 'play':
        doc = doc[:at] + GUARD + '\n' + doc[at:]
    meta = '<meta http-equiv="Content-Security-Policy" content="' + policy(doc, hashes_of(doc)) + '">\n'
    doc = doc[:at] + meta + doc[at:]
    p.write_text(doc, encoding='utf-8')
    return len(hashes_of(doc))


if __name__ == '__main__':
    todo = [Path(a) for a in sys.argv[1:]] or pages()
    for p in todo:
        n = harden(p)
        print('harden', p.resolve().relative_to(ROOT), f'· 行內腳本 {n} 段')
