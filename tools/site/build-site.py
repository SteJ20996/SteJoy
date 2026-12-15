"""stejoy.com 的五語靜態頁：一份範本、五份文字，產出 index.html（繁中）、zh-hans/、en/、ja/（日文，2026-11-06 加）、vi/（越南文，2026-11-12 全站加）底下的各頁。
用法（在庫的根目錄）：python3 tools/site/build-site.py
字標與寫字動畫從遊戲正式庫抄來（tools/site/logo.html，見 README）；文字改這個檔案的 TEXT。
"""
import json, os, html, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import litou   # 《力透紙背》的介紹頁（tools/site/litou.py）
from head import HEAD_JS   # iPhone Duo 用電腦版排、頁面大小（tools/site/head.py）
import home    # 首頁：長風的「寫意」系列，選一部遊戲（tools/site/home.py）
INK = 'mohuacangsheng/'   # 《墨畫蒼生》的介紹頁搬到這裡（首頁改成選遊戲；五語各一份：mohuacangsheng/、zh-hans/、en/、ja/、vi/ 底下的 mohuacangsheng/）

ROOT = Path(__file__).resolve().parents[2]
SITE = 'https://stejoy.com/'
STEAM_URL = None   # 有了商店頁就填網址，頁上的「即將登上 Steam」會換成「加入願望清單」
CH2_URL = None   # 第二章（DLC）的商店頁（2026-12-15 加第二章的預告）；有了就填網址，預告那一段的「DLC · 敬請期待」換成「在 Steam 取得第二章」
MAIL = 'hello@stejoy.com'
AUTHOR = 'Stephen Jia'   # 作者（使用者定：名字用 Stephen Jia；三種語言都寫這個名字，寫在頁尾）
AUTHOR_URL = 'https://stephenjia.com/'   # 作者的個人主頁（使用者給的）
LOGO = (ROOT / 'tools/site/logo.html').read_text(encoding='utf-8')

LANGS = {
    'zh-Hant': {'dir': '', 'up': '', 'name': '繁體中文', 'short': '繁'},
    'zh-Hans': {'dir': 'zh-hans/', 'up': '../', 'name': '简体中文', 'short': '简'},
    'en': {'dir': 'en/', 'up': '../', 'name': 'English', 'short': 'EN'},
    'ja': {'dir': 'ja/', 'up': '../', 'name': '日本語', 'short': '日本語'},   # 2026-11-06 使用者：整個網頁增加日文版
    'vi': {'dir': 'vi/', 'up': '../', 'name': 'Tiếng Việt', 'short': 'VI'},   # 2026-11-12 使用者：stejoy.com 整站與《墨畫蒼生》加越南文（原本只有《力透紙背》那一頁有）
}

SCENES = ['gather', 'build', 'snow', 'night', 'gaze', 'zi']   # 造字（遊戲 v0.9.69，2026-11-09 加）排最後、佔整排，底下一排拆字
CHAI = [('人', '木', '休'), ('月', '囧', '明'), ('子', '宀', '字')]   # 拆字：照《說文》（休「从人依木」、明「从月从囧」囧是窗、字「从子在宀下」）
FEATURES = ['thunder', 'crops', 'sail', 'gong', 'zimin']   # 字民與遁門（2026-12-12）排最後、佔整排（圖在左、字在右；手機上照舊上下）
FEATURE_WIDE = {'zimin'}
# 完整版那一格放「畫」的插畫用的（2026-11-26 使用者：「網頁上共工那張改成這張吧」，「上不周山」改放 assets/media/art/gong 的循環短片）；
# 2026-12-07 使用者：「完整版這裡不應該用插畫，這裡的上不周山（不影響『畫』那一欄）應該是實機渲染」——改回遊戲畫面 stills/gong*.jpg
# （遊戲 v0.9.199 正式庫打的頁面，tools/capture/feature.mjs 錄的），「畫」那一節的共工插畫照舊。留著這張表：以後哪一格要放插畫再寫進來
FEATURE_ART = {}

TEXT = {
    'zh-Hant': {
        'studio': '長風',   # 工作室的中文名（使用者定）；中文兩頁都寫它，英文頁照舊 SteJoy
        'title': '墨畫蒼生 InkWild｜長風',
        'desc': '一張紙落在海上，紙上的字活了。你是其中一個「人」字：取木、砌磚、點燈，撐過入夜後穿磚而來的魄；照節氣種五穀、垂釣、觀星。膽氣夠了就造船渡海，去找撞歪天地的共工。',
        'nav': ['預告', '故事', '試玩場景', '特色', '聯絡'],
        'soon': '即將登上 Steam', 'wish': '加入 Steam 願望清單', 'watch': '觀看預告',
        'play': '線上試玩', 'play_note': '在瀏覽器裡直接玩，不用安裝。存檔留在這台瀏覽器裡。',   # 2026-11-24 使用者：把試玩版放到 stejoy 裡，玩家點擊就能體驗網頁版試玩（tools/site/play.mjs）
        'trailer_h': '預告', 'trailer_note': '遊戲實機畫面。配樂是暫用的合成樂。',
        'trailer2_h': '戰', 'trailer2_note': '大魔王與共工的實機畫面。配樂是暫用的合成樂。',
        'story_h': '故事',
        'story': [
            '鳥棲於山，是為島。一張紙落在海上，紙上的字活了。你是其中的一個「人」，赤手空拳。紙上每一格都是一個字：木是樹，山是山，水是水，虎就是虎。取下來的字是材料，寫下去的字是你的家。島上有一座廢村，碑上寫著：村裡沒有人，人都在字典裡。',
            '這張紙在歪。共工「怒而觸不周之山」，天柱折，地維絕；紙角翹起來，跑出了修蛇、封豨、大風。青龍、白虎、朱雀、玄武，是壓住四角的鎮紙。撐過一夜，再撐過一夜；膽氣夠了，就造一艘船離開。',
        ],
        'scenes_h': '試玩裡的場景',
        'scenes_intro': '試玩版在本島與一座近島上，玩到魄來的頭一夜過完（看難度：逍遙第十八、初履第十五、人間第十二、宗師第九夜），下面這幾段都在試玩裡。',
        'chai': (['从人依木', '从月从囧', '从子在宀下'], '《說文解字》的說法；囧是窗。'),
        'scenes': {
            'gather': ('取木', '林子裡的每一格都是字，取下來就是材料。'),
            'build': ('砌屋', '一塊磚一塊磚砌起來，再擺床、灶、櫃、燈。'),
            'snow': ('雪', '開春頭幾天常下雪；燈點在屋外也點在屋裡。'),
            'night': ('魄來的夜', '天一黑，燈照著的磚慢慢透出暗光；怕光的魄從暗處飄來，地上的燈燒得滅它們。'),
            'gaze': ('觀星', '晴夜抬頭，認星官，也認星座；歲星、熒惑、太白在星間慢慢走。'),
            'zi': ('造字', '人靠著木就是「休」，月照進窗就是「明」。從村井撈起偏旁「子」，擺進屋裡——子在宀下，第一個字民「字」走出字典。'),
        },
        'feat_h': '完整版',
        'feat_intro': '試玩之後，紙還很大。',
        'features': {
            'thunder': ('照著節氣過日子', '一年三百六十日，照二十四節氣、七十二候走。雨、雪、雷雨、狂風、冰雹；大漠與火山只打乾雷。'),
            'crops': ('五穀一筆一筆長', '種稻、黍、稷、麥、菽，防雀、防鼠、防蝗；用釜甑做五穀的菜，配著吃有增益。'),
            'sail': ('造船渡海', '膽氣夠了就造孤帆、方舟出海。紙上有大陸、群島、大漠、火山、雪原，海上有蜃。'),
            'gong': ('上不周山', '先斃修蛇、封豨、大風，向北方玄武取經，再上不周山，去找撞歪天地的共工。'),
            'zimin': ('字民與遁門', '字之後，還有更多字民走出字典：魄走近村子，守先敲梆子；信每三天捎回一則遠方的傳聞；在村裡烤肉、砍樹、修補衣甲，會寫出炙、析、初。海外另有兩座村。陸上每個地域有一棵遁門，點亮了，就能從大地圖上遁過去。'),   # 2026-12-12 加（使用者「跟著你的建議走」）：試玩只有本島與字，這幾樣是完整版的
        },
        'facts': ['單人、離線', '鍵盤與滑鼠；也能用手柄', '介面：繁體中文（預設）、簡體中文、英文、日文', '四種難度：逍遙、初履、人間、宗師'],
        'ch2': {   # 第二章的預告（2026-12-15 使用者：「SteJoy 介紹頁要放預告」）：照遊戲裡的不劇透規矩——圖只露紙背的黑、燈帽的光與墨痕，字不寫人名，不提土正、土伯、翻紙與結局
            'h': '第二章 · 紙背', 'nav': '第二章', 'tag': 'DLC · 敬請期待', 'get': '在 Steam 取得第二章',   # nav：頂欄的連結（2026-12-15 使用者：「還是加上最好」）
            'p': ['打完共工，你身上多了一截地維；另一截垂在天柱下的地縫裡，往紙的背面去。',
                  '紙背跟地上同一個鐘，卻終日是黑的，看得見的只有頭上燈帽照著的一圈。低頭看紙，地上的墨痕透了過來；地上點亮過的若木，根在底下彼此相通。'],
            'cap': '遊戲畫面：剛下到紙背，地縫透下光來。', 'alt': '紙背：黑紙上一道透光的地縫，「人」頭上點著燈帽。',
        },
        'contact_h': '聯絡',
        'contact': '《墨畫蒼生》是長風「寫意」系列的第一部。想說什麼，寫信給我們：',
        'next': ('「寫意」系列第二部《力透紙背》', '敬請期待'),   # 首頁「聯絡」底下連到第二部的介紹頁（原本的第二部《人間塵世》暫停開發，使用者改定）
        'banner': {'zh-Hans': '有简体中文页面', 'en': 'This page is also in English', 'ja': '日本語のページもあります'},
        'video_off': '你的瀏覽器放不了這段影片。',
        'author': ('作者', '長風工作室', '聯絡', '個人主頁'),
        'bio': ('教數學、做研究，也用互動遊戲探索文字與文學。', '《墨畫蒼生》把《山海經》的山海與二十四節氣，寫成一座用漢字搭起來的島。'),
        'copy': '© 2026 長風。字型：霞鶩文楷、思源宋體（SIL Open Font License 1.1）。',
    },
    'zh-Hans': {
        'studio': '长风',
        'title': '墨画苍生 InkWild｜长风',
        'desc': '一张纸落在海上，纸上的字活了。你是其中一个“人”字：取木、砌砖、点灯，撑过入夜后穿砖而来的魄；照节气种五谷、垂钓、观星。胆气够了就造船渡海，去找撞歪天地的共工。',
        'nav': ['预告', '故事', '试玩场景', '特色', '联系'],
        'soon': '即将登陆 Steam', 'wish': '加入 Steam 愿望单', 'watch': '观看预告',
        'play': '在线试玩', 'play_note': '在浏览器里直接玩，不用安装。存档留在这台浏览器里。',
        'trailer_h': '预告', 'trailer_note': '游戏实机画面。配乐是暂用的合成乐。',
        'trailer2_h': '战', 'trailer2_note': '大魔王与共工的实机画面。配乐是暂用的合成乐。',
        'story_h': '故事',
        'story': [
            '鸟栖于山，是为岛。一张纸落在海上，纸上的字活了。你是其中的一个“人”，赤手空拳。纸上每一格都是一个字：木是树，山是山，水是水，虎就是虎。取下来的字是材料，写下去的字是你的家。岛上有一座废村，碑上写着：村里没有人，人都在字典里。',
            '这张纸在歪。共工“怒而触不周之山”，天柱折，地维绝；纸角翘起来，跑出了修蛇、封豨、大风。青龙、白虎、朱雀、玄武，是压住四角的镇纸。撑过一夜，再撑过一夜；胆气够了，就造一艘船离开。',
        ],
        'scenes_h': '试玩里的场景',
        'scenes_intro': '试玩版在本岛与一座近岛上，玩到魄来的头一夜过完（看难度：逍遥第十八、初履第十五、人间第十二、宗师第九夜），下面这几段都在试玩里。',
        'chai': (['从人依木', '从月从囧', '从子在宀下'], '《说文解字》的说法；囧是窗。'),
        'scenes': {
            'gather': ('取木', '林子里的每一格都是字，取下来就是材料。'),
            'build': ('砌屋', '一块砖一块砖砌起来，再摆床、灶、柜、灯。'),
            'snow': ('雪', '开春头几天常下雪；灯点在屋外也点在屋里。'),
            'night': ('魄来的夜', '天一黑，灯照着的砖慢慢透出暗光；怕光的魄从暗处飘来，地上的灯烧得灭它们。'),
            'gaze': ('观星', '晴夜抬头，认星官，也认星座；岁星、荧惑、太白在星间慢慢走。'),
            'zi': ('造字', '人靠着木就是“休”，月照进窗就是“明”。从村井捞起偏旁“子”，摆进屋里——子在宀下，第一个字民“字”走出字典。'),
        },
        'feat_h': '完整版',
        'feat_intro': '试玩之后，纸还很大。',
        'features': {
            'thunder': ('照着节气过日子', '一年三百六十日，照二十四节气、七十二候走。雨、雪、雷雨、狂风、冰雹；大漠与火山只打干雷。'),
            'crops': ('五谷一笔一笔长', '种稻、黍、稷、麦、菽，防雀、防鼠、防蝗；用釜甑做五谷的菜，搭配着吃有增益。'),
            'sail': ('造船渡海', '胆气够了就造孤帆、方舟出海。纸上有大陆、群岛、大漠、火山、雪原，海上有蜃。'),
            'gong': ('上不周山', '先毙修蛇、封豨、大风，向北方玄武取经，再上不周山，去找撞歪天地的共工。'),
            'zimin': ('字民与遁门', '字之后，还有更多字民走出字典：魄走近村子，守先敲梆子；信每三天捎回一则远方的传闻；在村里烤肉、砍树、修补衣甲，会写出炙、析、初。海外另有两座村。陆上每个地域有一棵遁门，点亮了，就能从大地图上遁过去。'),
        },
        'facts': ['单人、离线', '键盘与鼠标；也能用手柄', '界面：繁体中文（默认）、简体中文、英文、日文', '四种难度：逍遥、初履、人间、宗师'],
        'ch2': {
            'h': '第二章 · 纸背', 'nav': '第二章', 'tag': 'DLC · 敬请期待', 'get': '在 Steam 取得第二章',
            'p': ['打完共工，你身上多了一截地维；另一截垂在天柱下的地缝里，往纸的背面去。',
                  '纸背跟地上同一个钟，却终日是黑的，看得见的只有头上灯帽照着的一圈。低头看纸，地上的墨痕透了过来；地上点亮过的若木，根在底下彼此相通。'],
            'cap': '游戏画面：刚下到纸背，地缝透下光来。', 'alt': '纸背：黑纸上一道透光的地缝，“人”头上点着灯帽。',
        },
        'contact_h': '联系',
        'contact': '《墨画苍生》是长风“写意”系列的第一部。想说什么，写信给我们：',
        'next': ('“写意”系列第二部《力透纸背》', '敬请期待'),
        'banner': {'zh-Hant': '這一頁也有繁體中文', 'en': 'This page is also in English', 'ja': '日本語のページもあります'},
        'video_off': '你的浏览器播放不了这段视频。',
        'author': ('作者', '长风工作室', '联系', '个人主页'),
        'bio': ('教数学、做研究，也用互动游戏探索文字与文学。', '《墨画苍生》把《山海经》的山海与二十四节气，写成一座用汉字搭起来的岛。'),
        'copy': '© 2026 长风。字体：霞鹜文楷、思源宋体（SIL Open Font License 1.1）。',
    },
    'en': {
        'studio': 'SteJoy',
        'title': 'InkWild (墨畫蒼生) | SteJoy',
        'desc': 'A sheet of paper falls on the sea, and the characters on it come alive. You are one of them: 人, "person". Gather wood, lay bricks and light lamps against the spirits that come through walls once the nights draw on. Farm by the solar terms, fish, read the stars, then set sail.',
        'nav': ['Trailer', 'Story', 'Demo', 'Features', 'Contact'],
        'soon': 'Coming to Steam', 'wish': 'Wishlist on Steam', 'watch': 'Watch the trailer',
        'play': 'Play the demo', 'play_note': 'Plays right in your browser, nothing to install. Your save stays in this browser.',
        'trailer_h': 'Trailer', 'trailer_note': 'In-game footage. The music is a placeholder synthesized track.',
        'trailer2_h': 'Battle', 'trailer2_note': 'In-game footage of the great demons and Gonggong. The music is a placeholder synthesized track.',
        'lang_note': '',   # 2026-11-17：英文介面上線（遊戲 v0.9.81 起），原本「只有中文」那句拿掉
        'story_h': 'Story',
        'story': [
            'In Chinese, 島 (island) is written as a bird, 鳥, perched on a mountain, 山. A sheet of paper falls on the sea, and the characters written on it come alive. You are one of them: 人, a person, empty-handed. Every tile on the paper is a character. 木 is a tree, 山 is a mountain, 水 is water, 虎 is a tiger. The characters you take become materials; the characters you set down become your home. On the island stands a ruined village. Its stone reads: "No one lives here. The people are all in the dictionary."',
            'The paper is tilting. Gonggong, in his fury, rammed Buzhou Mountain, as the Huainanzi tells it, and the pillar of heaven broke. The corners curled up and let loose the giant serpent Xiushe, the great boar Fengxi and the Great Wind. The Azure Dragon, White Tiger, Vermilion Bird and Black Tortoise are the paperweights holding the four corners. Survive one night, then the next; when your courage is enough, build a boat and leave.',
        ],
        'scenes_h': 'Scenes from the demo',
        'scenes_intro': 'The demo runs on the home island and one nearby isle until the dawn after the first night the spirits walk (night 18, 15, 12 or 9, by difficulty). Every clip below is in it.',
        'chai': (['person by a tree: rest', 'moon and window: bright', 'child under a roof: character'], 'As the Shuowen Jiezi, a dictionary from about 100 CE, explains them; 囧 is a window.'),
        'scenes': {
            'gather': ('Gathering', 'Every tile in the woods is a character. Take it, and it becomes material.'),
            'build': ('Building', 'Lay the bricks one by one, then a bed, a stove, a chest and a lamp.'),
            'snow': ('Snow', 'Snow often falls in the first days of spring. Lamps burn outside and in.'),
            'night': ('The spirits come', 'As dark falls, the bricks your lamps reach begin to glow. Spirits that fear light drift in; lamps on the ground burn them away.'),
            'gaze': ('Stargazing', 'On a clear night, look up and learn the Chinese asterisms or the Western constellations; the planets wander slowly among them.'),
            'zi': ('Making characters', 'A person (人) leaning on a tree (木) writes 休, "rest"; moonlight through a window writes 明, "bright". Fish the part 子, "child", out of the village well and set it under a roof (宀): the first character-folk, 字, steps out of the dictionary.'),
        },
        'feat_h': 'The full game',
        'feat_intro': 'After the demo, the paper is still large.',
        'features': {
            'thunder': ('Live by the solar terms', 'A 360-day year follows the 24 solar terms and 72 pentads. Rain, snow, thunderstorms, gales and hail; deserts and volcanoes get only dry thunder.'),
            'crops': ('Five grains, stroke by stroke', 'Grow rice, broomcorn millet, foxtail millet, wheat and soybeans. Guard them from sparrows, mice and locusts, and cook them for meal bonuses.'),
            'sail': ('Cross the sea', 'With enough courage, build a sailboat or an ark. The paper holds continents, archipelagos, deserts, volcanoes and snowfields, and the 蜃 haunts the sea.'),
            'gong': ('Climb Buzhou Mountain', 'Defeat Xiushe, Fengxi and the Great Wind, take scrolls from the Black Tortoise, then climb Buzhou Mountain to find Gonggong.'),
            'zimin': ('Character-folk and waygates', 'After 字, more character-folk walk out of the dictionary: 守 beats a clapper when spirits draw near the village; 信 brings back news from afar every three days; roasting, felling and mending in the village write 炙, 析 and 初. Two more villages lie overseas. Every land region has a waygate: light it once, and you can travel there from the big map.'),
        },
        'facts': ['Single-player, offline', 'Keyboard and mouse; gamepads work too', 'Text: English, Japanese, Traditional Chinese and Simplified Chinese', 'Four difficulties'],
        'ch2': {
            'h': 'Chapter Two · The Back of the Paper', 'nav': 'Chapter Two', 'tag': 'DLC · Coming soon', 'get': 'Get Chapter Two on Steam',
            'p': ['Defeat Gonggong and you carry off one length of the cord of the earth; the other length hangs down the rift beneath the pillar of heaven, into the back of the paper.',
                  'The back keeps the same clock as the surface, yet it is dark all day: all you can see is the ring of light from the lamp hat on your head. Look down at the paper and the ink from above shows through; the Ruomu trees you lit above are joined by their roots below.'],
            'cap': 'In the game: just down on the back of the paper, with light falling through the rift.', 'alt': 'The back of the paper: a glowing rift across black paper, and 人 wearing a lit lamp hat.',
        },
        'contact_h': 'Contact',
        'contact': 'InkWild is the first game in SteJoy\'s 寫意 (Xieyi) series. Write to us:',
        'next': ('Part 2 of the Xieyi series: Through the Page', 'coming soon'),
        'banner': {'zh-Hant': '這一頁也有繁體中文', 'zh-Hans': '有简体中文页面', 'ja': '日本語のページもあります'},
        'video_off': 'Your browser cannot play this video.',
        'author': ('Created by', 'SteJoy', 'Contact', 'Homepage'),
        'bio': ('Math teacher and researcher who explores writing and literature through interactive games.', 'InkWild turns the mountains and seas of the Shanhaijing and the 24 solar terms into an island built from Chinese characters.'),
        'copy': '© 2026 SteJoy. Fonts: LXGW WenKai, Noto Serif (SIL Open Font License 1.1).',
    },
    'ja': {
        # 2026-11-07 使用者：膽氣用「胆力」（原本寫胆気，日文少見）；日文頁在「第十三夜」那段解釋魄是什麼（魂升天、魄留在地上的那一半），頁面說明第一次出現標讀音
        'studio': '長風',   # 日文頁也寫「長風」（日本人讀得出：ちょうふう）；英文名 SteJoy 寫在「長風について」與頁尾
        'title': '墨畫蒼生 InkWild｜長風',
        'desc': '一枚の紙が海に落ち、紙の上の漢字が生きはじめた。あなたはその中の一字「人」。木を取り、煉瓦を積み、灯をともして、夜ごとに煉瓦を抜けてくる魄（はく）をしのぐ。節気に合わせて五穀を育て、釣りをし、星を見る。胆力が十分についたら舟を造って海を渡り、天地を傾けた共工を探しに行く。',
        'nav': ['予告編', '物語', '体験版', '特徴', 'お問い合わせ'],
        'soon': '近日 Steam で配信', 'wish': 'Steam でウィッシュリストに追加', 'watch': '予告編を見る',
        'play': '体験版を遊ぶ', 'play_note': 'ブラウザでそのまま遊べます。インストールは要りません。セーブはこのブラウザに残ります。',
        'trailer_h': '予告編', 'trailer_note': 'ゲームの実機映像です。音楽は仮の合成音源です。',
        'trailer2_h': '戦い', 'trailer2_note': '大魔王と共工のゲーム実機映像です。音楽は仮の合成音源です。',
        'lang_note': '',   # 2026-11-17：日文介面上線（遊戲 v0.9.93–v0.9.98），原本「日本語版はありません」那句拿掉
        'story_h': '物語',
        'story': [
            '鳥が山に棲む、それを島という。一枚の紙が海に落ち、紙の上の字が生きはじめた。あなたはその中の一字、素手の「人」。紙の一マス一マスが、どれも一つの字だ。木は木、山は山、水は水、虎はそのまま虎。取った字は材料になり、書き入れた字はあなたの家になる。島には廃村があり、碑にこうある。「村には誰もいない。人はみな字典の中にいる。」',
            'この紙は傾いている。共工が「怒りて不周の山に触れ」、天柱は折れ、地維は絶えた。紙の角はめくれ上がり、修蛇、封豨、大風が放たれた。青龍・白虎・朱雀・玄武は、四隅を押さえる文鎮だ。一夜をしのぎ、また一夜をしのぐ。胆力が十分についたら、舟を一艘造ってこの島を離れる。',
        ],
        'scenes_h': '体験版の場面',
        'scenes_intro': '体験版は本島と近くの島ひとつで、魄が初めて現れる夜が明けるまで（難易度により第十八・十五・十二・九夜）。下の場面は、どれも体験版で遊べます。',
        'chai': (['人が木に依る', '月と窓（囧）', '子が屋根（宀）の下に'], '『説文解字』の説明による。囧は窓のこと。'),
        'scenes': {
            'gather': ('木を取る', '林の一マス一マスが字。取れば材料になる。'),
            'build': ('家を建てる', '煉瓦を一つずつ積み、寝床、竈、櫃、灯を置く。'),
            'snow': ('雪', '春先の数日はよく雪が降る。灯は屋外にも屋内にもともす。'),
            'night': ('魄の来る夜', '日が暮れると、灯に照らされた煉瓦がゆっくりとほの明るく光りだす。人が死ぬと魂は天へ昇り、魄（はく）は地に残るという。その魄が暗がりから漂ってくる。光を嫌い、煉瓦も抜けて近づいては心をむしばむが、地に置いた灯がそれを焼き消す。'),
            'gaze': ('星を見る', '晴れた夜に空を見上げ、中国の星官も西洋の星座も覚えられる。惑星も星々の間をゆっくり動く。'),
            'zi': ('字をつくる', '人が木に寄りかかれば「休」、月が窓から差し込めば「明」。村の井戸から部品「子」をすくい上げ、屋根（宀）の下に置くと、最初の字民「字」が字典から歩み出る。'),
        },
        'feat_h': '製品版',
        'feat_intro': '体験版のあとも、紙はまだ広い。',
        'features': {
            'thunder': ('節気とともに暮らす', '一年は三百六十日、二十四節気と七十二候のとおりに巡る。雨、雪、雷雨、強風、雹。砂漠と火山には乾いた雷だけが落ちる。'),
            'crops': ('五穀は一画ずつ育つ', '稲・黍・稷・麦・菽を育て、雀や鼠や蝗から守る。釜と甑で五穀を料理し、取り合わせて食べれば効き目が増す。'),
            'sail': ('舟を造って海を渡る', '胆力が十分についたら孤帆や方舟を造って海へ。紙の上には大陸、群島、砂漠、火山、雪原があり、海には蜃が潜む。'),
            'gong': ('不周山へ', '修蛇・封豨・大風を倒し、北の玄武から経を授かり、不周山に登って、天地を傾けた共工を探しに行く。'),
            'zimin': ('字民と遁門', '字のあとにも、字民が字典から歩み出る。魄が村に近づけば守が拍子木を打ち、信は三日ごとに遠くの知らせを持ち帰る。村で肉を焼き、木を切り倒し、衣甲を繕えば、炙・析・初が書ける。海の向こうにも村が二つある。陸の地域ごとに遁門が一本あり、灯せば大地図から遁で行ける。'),
        },
        'facts': ['シングルプレイ・オフライン', 'キーボードとマウス（ゲームパッドも使える）', '表示言語：日本語・英語・繁体字中国語・簡体字中国語', '難易度は四段階（逍遙・初履・人間・宗師）'],
        'ch2': {
            'h': '第二章・紙背', 'nav': '第二章', 'tag': 'DLC・乞うご期待', 'get': 'Steam で第二章を入手',
            'p': ['共工を倒すと、地維の片方が手に入る。もう片方は天柱の下の裂け目に垂れて、紙の裏へと続いている。',
                  '紙の裏は表と同じ時計で動くが、一日じゅう暗く、見えるのは頭の上の灯の帽子が照らす輪の中だけ。紙を見下ろせば表の墨の跡が透けて見え、表でともした若木は、根の下でつながっている。'],
            'cap': 'ゲーム画面：紙の裏に下りたところ。裂け目から光が差している。', 'alt': '紙の裏：黒い紙に光る裂け目と、灯の帽子をともした「人」。',
        },
        'contact_h': 'お問い合わせ',
        'contact': '『墨畫蒼生』は長風の「写意」シリーズ第一部です。ご意見・ご感想はメールでどうぞ：',
        'next': ('「写意」シリーズ第二部『力透紙背』', '乞うご期待'),   # 「第○部」照《力透紙背》日文版標題畫面的寫法
        'banner': {'zh-Hant': '這一頁也有繁體中文', 'zh-Hans': '有简体中文页面', 'en': 'This page is also in English'},
        'video_off': 'お使いのブラウザではこの動画を再生できません。',
        'author': ('作者', '長風（SteJoy）', '連絡先', 'ホームページ'),
        'bio': ('数学を教え、研究をしながら、インタラクティブなゲームで文字と文学を探っています。', '『墨畫蒼生』は、『山海経』の山と海、そして二十四節気を、漢字で組み上げた一つの島に描いた作品です。'),
        'copy': '© 2026 長風。フォント：Klee One、霞鶩文楷（いずれも SIL Open Font License 1.1）。',
    },
    'vi': {
        # 2026-11-12 使用者：stejoy.com 整站與《墨畫蒼生》都加越南文（《力透紙背》那一頁 2026-11-10 先有）。
        # 用詞：魄＝phách（「hồn phách」的那個 phách，在「魄來的夜」那段解釋，跟日文頁一樣）、膽氣＝can đảm、節氣＝tiết khí、字典＝tự điển（字 tự）、
        # 寫意＝«Tả ý»（越南畫論本來就叫 tranh tả ý，照《力透紙背》越南文頁）；專名寫漢越音：Cộng Công、núi Bất Chu、Tu Xà、Phong Hy、Đại Phong、
        # Thanh Long／Bạch Hổ／Chu Tước／Huyền Vũ；難度寫漢越音並附原字：Tiêu Dao、Sơ Lý、Nhân Gian、Tông Sư
        'studio': 'SteJoy',
        'title': 'InkWild · Mặc Họa Thương Sinh 墨畫蒼生 | SteJoy',
        'reading': 'Mặc Họa Thương Sinh',   # 字標底下寫漢越讀法（跟《力透紙背》越南文頁的 Lực Thấu Chỉ Bối 同一個做法）
        'desc': 'Một trang giấy rơi xuống biển, và những chữ trên đó sống dậy. Bạn là một trong số ấy: chữ 人 (nhân – người). Lấy gỗ, xây gạch, thắp đèn, cầm cự trước lũ phách (魄) xuyên tường tìm đến mỗi khi đêm xuống; trồng ngũ cốc theo tiết khí, câu cá, ngắm sao. Khi đã đủ can đảm, hãy đóng thuyền vượt biển, đi tìm Cộng Công – kẻ đã húc lệch trời đất.',
        'nav': ['Trailer', 'Câu chuyện', 'Chơi thử', 'Đặc điểm', 'Liên hệ'],
        'soon': 'Sắp ra mắt trên Steam', 'wish': 'Thêm vào danh sách ước muốn trên Steam', 'watch': 'Xem trailer',
        'play': 'Chơi thử', 'play_note': 'Chơi ngay trên trình duyệt, không cần cài đặt. Trò chơi không có tiếng Việt nên bản chơi thử mở bằng tiếng Anh. Bản lưu nằm trong trình duyệt này.',
        'trailer_h': 'Trailer', 'trailer_note': 'Hình ảnh thật trong trò chơi. Nhạc nền là bản tổng hợp tạm thời.',
        'trailer2_h': 'Chiến đấu', 'trailer2_note': 'Hình ảnh thật trong trò chơi: các đại ma vương và Cộng Công. Nhạc nền là bản tổng hợp tạm thời.',
        'lang_note': 'InkWild có giao diện tiếng Anh, tiếng Nhật, tiếng Trung phồn thể và giản thể; chưa có bản tiếng Việt.',   # 遊戲沒有越南文版（先說清楚）；2026-11-17 英文介面上線，加英文；同日日文介面上線，加日文
        'story_h': 'Câu chuyện',
        'story': [
            'Trong chữ Hán, 島 (đảo) là con chim 鳥 (điểu) đậu trên núi 山 (sơn). Một trang giấy rơi xuống biển, và những chữ viết trên đó sống dậy. Bạn là một trong số ấy: chữ 人 (nhân – người), tay không tấc sắt. Mỗi ô trên trang giấy là một chữ: 木 (mộc) là cây, 山 (sơn) là núi, 水 (thủy) là nước, 虎 (hổ) chính là hổ. Chữ bạn lấy xuống thành vật liệu; chữ bạn viết xuống thành ngôi nhà của bạn. Trên đảo có một ngôi làng bỏ hoang, tấm bia ở đó khắc: «Trong làng không có người. Người đều ở trong tự điển.»',
            'Trang giấy đang nghiêng lệch. Sách «Hoài Nam Tử» kể rằng Cộng Công «nổi giận húc vào núi Bất Chu», cột trời gãy, giềng đất đứt; góc giấy cong vểnh lên, thả ra con rắn khổng lồ Tu Xà, con lợn rừng khổng lồ Phong Hy và Đại Phong – ngọn gió lớn. Thanh Long, Bạch Hổ, Chu Tước, Huyền Vũ là bốn cái chặn giấy đè giữ bốn góc. Cầm cự qua một đêm, rồi thêm một đêm nữa; khi đã đủ can đảm, hãy đóng một con thuyền mà rời đi.',
        ],
        'scenes_h': 'Cảnh trong bản chơi thử',
        'scenes_intro': 'Bản chơi thử diễn ra trên hòn đảo khởi đầu và một hòn đảo gần đó, kéo dài đến bình minh sau đêm đầu tiên phách xuất hiện (tùy độ khó: Tiêu Dao đêm thứ 18, Sơ Lý đêm thứ 15, Nhân Gian đêm thứ 12, Tông Sư đêm thứ 9). Mọi cảnh dưới đây đều có trong bản chơi thử.',
        'chai': (['người tựa cây: hưu – nghỉ ngơi', 'trăng bên cửa sổ: minh – sáng', 'con dưới mái nhà: tự – chữ'], 'Theo cách giải thích của «Thuyết văn giải tự», bộ tự điển soạn vào khoảng năm 100; 囧 (quýnh) là cửa sổ.'),
        'scenes': {
            'gather': ('Lấy gỗ', 'Mỗi ô trong rừng đều là một chữ; lấy xuống là thành vật liệu.'),
            'build': ('Dựng nhà', 'Xây từng viên gạch một, rồi kê giường, đặt bếp lò, tủ và đèn.'),
            'snow': ('Tuyết', 'Những ngày đầu xuân thường có tuyết; đèn thắp cả ngoài trời lẫn trong nhà.'),
            'night': ('Đêm phách đến', 'Trời vừa tối, những viên gạch được đèn soi tới dần ửng lên một quầng sáng mờ. Người xưa nói khi người chết, hồn bay về trời, còn phách ở lại dưới đất. Phách sợ ánh sáng, lững lờ trôi tới từ bóng tối, xuyên qua cả tường gạch; nhưng ngọn đèn đặt trên mặt đất có thể thiêu tan chúng.'),
            'gaze': ('Ngắm sao', 'Đêm trời quang, ngẩng đầu nhận mặt các chòm sao theo lối Trung Hoa lẫn các chòm sao phương Tây; Tuế Tinh (sao Mộc), Huỳnh Hoặc (sao Hỏa) và Thái Bạch (sao Kim) chậm rãi dời bước giữa các vì sao.'),
            'zi': ('Tạo chữ', 'Người 人 tựa vào cây 木 thành chữ 休 (hưu – nghỉ ngơi); trăng 月 rọi qua cửa sổ thành chữ 明 (minh – sáng). Vớt bộ 子 (tử – con) lên từ giếng làng, đặt vào trong nhà: 子 ở dưới mái 宀, và cư dân chữ đầu tiên, chữ 字 (tự – chữ), bước ra khỏi tự điển.'),
        },
        'feat_h': 'Bản đầy đủ',
        'feat_intro': 'Sau bản chơi thử, trang giấy vẫn còn rộng lắm.',
        'features': {
            'thunder': ('Sống theo tiết khí', 'Một năm ba trăm sáu mươi ngày, xoay vần theo hai mươi bốn tiết khí và bảy mươi hai hậu (mỗi tiết khí ba hậu). Mưa, tuyết, mưa dông, gió lớn, mưa đá; sa mạc và núi lửa chỉ có sấm khô.'),
            'crops': ('Ngũ cốc mọc lên từng nét', 'Trồng lúa, kê nếp, kê, lúa mì và đậu; canh giữ ruộng trước chim sẻ, chuột và châu chấu. Dùng nồi và chõ nấu ngũ cốc thành món ăn; ăn phối hợp đúng cách thì công hiệu càng tăng.'),
            'sail': ('Đóng thuyền vượt biển', 'Khi đã đủ can đảm, hãy đóng thuyền buồm Cô Phàm hay thuyền lớn Phương Chu mà ra khơi. Trên trang giấy có lục địa, quần đảo, sa mạc, núi lửa, đồng tuyết; dưới biển có 蜃 (thận) rình rập – loài thủy quái phun sương dựng nên ảo ảnh.'),
            'gong': ('Lên núi Bất Chu', 'Hạ gục Tu Xà, Phong Hy và Đại Phong, thỉnh kinh từ Huyền Vũ phương Bắc, rồi lên núi Bất Chu tìm Cộng Công – kẻ đã húc lệch trời đất.'),
            'zimin': ('Cư dân chữ và Độn môn', 'Sau chữ 字, còn nhiều cư dân chữ khác bước ra khỏi tự điển: phách đến gần làng thì 守 (thủ) gõ mõ báo động; 信 (tín) cứ ba ngày lại mang về tin tức từ phương xa; nướng thịt, đốn cây, vá áo giáp trong làng sẽ viết nên 炙 (chích), 析 (tích) và 初 (sơ). Bên kia biển còn hai ngôi làng nữa. Mỗi vùng đất có một cây Độn môn (遁門): thắp sáng một lần, rồi bạn có thể mở bản đồ lớn mà dịch chuyển tới đó.'),
        },
        'facts': ['Chơi đơn, ngoại tuyến', 'Bàn phím và chuột; dùng được cả tay cầm', 'Ngôn ngữ: tiếng Anh, tiếng Nhật, tiếng Trung phồn thể và giản thể', 'Bốn độ khó: Tiêu Dao (逍遙), Sơ Lý (初履), Nhân Gian (人間), Tông Sư (宗師)'],
        'ch2': {
            'h': 'Chương hai · Mặt sau trang giấy', 'nav': 'Chương hai', 'tag': 'DLC · Hãy đón chờ', 'get': 'Nhận chương hai trên Steam',
            'p': ['Hạ gục Cộng Công, bạn có được một đoạn giềng đất; đoạn kia buông xuống khe nứt dưới chân cột trời, dẫn sang mặt sau trang giấy.',
                  'Mặt sau chạy chung một đồng hồ với mặt trên, nhưng tối suốt ngày đêm: thứ duy nhất bạn thấy được là vòng sáng từ chiếc mũ đèn trên đầu. Cúi nhìn trang giấy, vết mực từ mặt trên thấm qua; những cây Nhược Mộc bạn đã thắp sáng ở trên nối liền với nhau bằng rễ ở bên dưới.'],
            'cap': 'Hình ảnh trong trò chơi: vừa xuống tới mặt sau trang giấy, ánh sáng lọt qua khe nứt.', 'alt': 'Mặt sau trang giấy: một khe nứt sáng trên nền giấy đen, và chữ 人 đội chiếc mũ đèn đang sáng.',
        },
        'contact_h': 'Liên hệ',
        'contact': 'InkWild (Mặc Họa Thương Sinh) là trò chơi đầu tiên trong loạt «Tả ý» (寫意) của SteJoy. Có điều gì muốn nói, hãy viết thư cho chúng tôi:',
        'next': ('Phần 2 của loạt «Tả ý»: Lực Thấu Chỉ Bối (力透紙背)', 'Hãy đón chờ'),
        'banner': {'zh-Hant': '這一頁也有繁體中文', 'zh-Hans': '有简体中文页面', 'en': 'This page is also in English', 'ja': '日本語のページもあります'},
        'video_off': 'Trình duyệt của bạn không phát được video này.',
        'author': ('Tác giả', 'SteJoy', 'Liên hệ', 'Trang cá nhân'),
        'bio': ('Giáo viên toán và nhà nghiên cứu, dùng trò chơi tương tác để khám phá chữ viết và văn chương.', 'InkWild đưa núi non, biển cả của «Sơn Hải Kinh» cùng hai mươi bốn tiết khí vào một hòn đảo dựng nên từ chữ Hán.'),
        'copy': '© 2026 SteJoy. Phông chữ: LXGW WenKai, Noto Serif (SIL Open Font License 1.1).',
    },
}
# 畫（2026-11-26，使用者：「把我之前畫的含有 InkWild 長風的幾張標誌性圖片放到網頁上」）：使用者 2026-11-20 交的八張（六張靜圖、兩張動圖；
# 每張都有 InkWild 與「長風」小印），放在「試玩場景」與「完整版」之間（原本在故事後面，同一天使用者定換到試玩場景後面：先看實機畫面）。這些是插畫不是遊戲畫面，開頭一句寫明，免得跟實機畫面搞混。
# 檔案：assets/media/art/<名>.jpg（原寸 1672×941）、<名>-960.jpg（格子裡用）；動圖轉成 <名>.mp4／.webm 循環短片與 <名>.jpg 封面（tools/site/art.sh）
ART = ['night', 'fengxi', 'wind', 'xiushe', 'tiger', 'dragon', 'sail', 'gong']
ART_MOVING = {'sail', 'gong'}   # 原本是動圖
ART_TEXT = {
    'zh-Hant': {
        'nav_art': '畫', 'art_h': '畫',
        'art_intro': '長風畫的山與海：紙上的字，畫回它們原本的樣子。這些是插畫；遊戲畫面請看上面的預告與試玩場景。',
        'art_ui': {'close': '關閉', 'prev': '上一張', 'next': '下一張', 'open': '放大'},
        'art_tag': '插畫',   # 完整版「上不周山」那一格右上角的小籤：這一張是插畫，不是遊戲畫面（2026-11-26，使用者：「改成插畫」）
        'art': {
            'night': ('夜漁', '提一盞燈，到棧邊撒網。'),
            'fengxi': ('封豨', '在桑林裡等著的大豕。'),
            'wind': ('大風', '青丘之澤上，遮住半邊天的大鳥。'),
            'xiushe': ('修蛇', '洞庭的長蛇，盯著一葉孤帆。'),
            'tiger': ('白虎', '鎮住紙的西角，伏在崖頂。'),
            'dragon': ('青龍', '鎮住紙的東角，藏在浪底。'),
            'sail': ('渡海', '天光落在海上，孤帆往外海去。'),
            'gong': ('共工', '朱髮的共工，攀上不周山。'),
        },
    },
    'zh-Hans': {
        'nav_art': '画', 'art_h': '画',
        'art_intro': '长风画的山与海：纸上的字，画回它们原本的样子。这些是插画；游戏画面请看上面的预告与试玩场景。',
        'art_ui': {'close': '关闭', 'prev': '上一张', 'next': '下一张', 'open': '放大'},
        'art_tag': '插画',   # 完整版「上不周山」那一格右上角的小籤：這一張是插畫，不是遊戲畫面（2026-11-26，使用者：「改成插畫」）
        'art': {
            'night': ('夜渔', '提一盏灯，到栈边撒网。'),
            'fengxi': ('封豨', '在桑林里等着的大豕。'),
            'wind': ('大风', '青丘之泽上，遮住半边天的大鸟。'),
            'xiushe': ('修蛇', '洞庭的长蛇，盯着一叶孤帆。'),
            'tiger': ('白虎', '镇住纸的西角，伏在崖顶。'),
            'dragon': ('青龙', '镇住纸的东角，藏在浪底。'),
            'sail': ('渡海', '天光落在海上，孤帆往外海去。'),
            'gong': ('共工', '朱发的共工，攀上不周山。'),
        },
    },
    'en': {
        'nav_art': 'Art', 'art_h': 'Art',
        'art_intro': 'The mountains and seas of InkWild, painted by SteJoy: the characters on the paper, drawn back into the things they name. These are illustrations; for the game itself, see the trailers and demo scenes above.',
        'art_ui': {'close': 'Close', 'prev': 'Previous', 'next': 'Next', 'open': 'Enlarge'},
        'art_tag': 'Illustration',   # 完整版「上不周山」那一格右上角的小籤：這一張是插畫，不是遊戲畫面（2026-11-26，使用者：「改成插畫」）
        'art': {
            'night': ('Night fishing', 'Carrying a lamp down to the jetty to cast a net.'),
            'fengxi': ('Fengxi', 'The great boar, waiting in the Mulberry Forest.'),
            'wind': ('The Great Wind', 'A bird that blots out half the sky over the Marsh of Qingqiu.'),
            'xiushe': ('Xiushe', 'The long serpent of Dongting, watching a lone sail.'),
            'tiger': ('The White Tiger', 'Holding down the paper’s western corner, crouched on the clifftop.'),
            'dragon': ('The Azure Dragon', 'Holding down the eastern corner, hidden beneath the waves.'),
            'sail': ('Crossing the sea', 'Light falls on the water; a lone sail heads for the open sea.'),
            'gong': ('Gonggong', 'Red-haired Gonggong hauls himself up Buzhou Mountain.'),
        },
    },
    'ja': {
        'nav_art': '絵', 'art_h': '絵',
        'art_intro': '長風が描いた山と海。紙の上の字を、もとの姿に描き戻した。これは挿絵です。ゲーム画面は、上の予告編と体験版の場面をご覧ください。',
        'art_ui': {'close': '閉じる', 'prev': '前へ', 'next': '次へ', 'open': '拡大'},
        'art_tag': '挿絵',   # 完整版「上不周山」那一格右上角的小籤：這一張是插畫，不是遊戲畫面（2026-11-26，使用者：「改成插畫」）
        'art': {
            'night': ('夜の漁', '灯りを提げて桟橋へ、網を打ちに。'),
            'fengxi': ('封豨', '桑林で待ち構える大きな猪。'),
            'wind': ('大風', '青丘の沢の上、空の半分を覆う大きな鳥。'),
            'xiushe': ('修蛇', '洞庭の長い蛇が、一艘の孤帆を見つめる。'),
            'tiger': ('白虎', '紙の西の角を鎮め、崖の上に伏せる。'),
            'dragon': ('青龍', '紙の東の角を鎮め、波の下に潜む。'),
            'sail': ('海を渡る', '海に天の光が落ち、孤帆は外海へ向かう。'),
            'gong': ('共工', '朱い髪の共工が、不周山をよじ登る。'),
        },
    },
    'vi': {
        'nav_art': 'Tranh', 'art_h': 'Tranh',
        'art_intro': 'Núi non và biển cả do SteJoy vẽ: những chữ trên trang giấy được vẽ trở lại thành chính vật mà chúng gọi tên. Đây là tranh minh họa; hình ảnh trò chơi thật xin xem các đoạn giới thiệu và những cảnh chơi thử ở trên.',
        'art_ui': {'close': 'Đóng', 'prev': 'Trước', 'next': 'Sau', 'open': 'Phóng to'},
        'art_tag': 'Tranh minh họa',   # 完整版「上不周山」那一格右上角的小籤：這一張是插畫，不是遊戲畫面（2026-11-26，使用者：「改成插畫」）
        'art': {
            'night': ('Đánh cá đêm', 'Xách một ngọn đèn ra bến, quăng lưới.'),
            'fengxi': ('Phong Hy', 'Con lợn rừng khổng lồ chờ sẵn trong rừng dâu.'),
            'wind': ('Đại Phong', 'Con chim lớn che nửa bầu trời trên đầm Thanh Khâu.'),
            'xiushe': ('Tu Xà', 'Con rắn dài ở hồ Động Đình, dõi theo một cánh buồm lẻ loi.'),
            'tiger': ('Bạch Hổ', 'Trấn giữ góc tây của trang giấy, nằm phục trên đỉnh vách đá.'),
            'dragon': ('Thanh Long', 'Trấn giữ góc đông, ẩn mình dưới sóng.'),
            'sail': ('Vượt biển', 'Ánh trời rọi xuống mặt biển; cánh buồm lẻ loi hướng ra khơi xa.'),
            'gong': ('Cộng Công', 'Cộng Công tóc đỏ leo lên núi Bất Chu.'),
        },
    },
}
for _c, _t in ART_TEXT.items():
    TEXT[_c].update(_t)

BANNER_VI = 'Trang này cũng có bản tiếng Việt'   # 別的語言頁對越南文瀏覽器提的那一句
for _c, _t in TEXT.items():
    if _c != 'vi':
        _t['banner']['vi'] = BANNER_VI

# 越南文的專名是好幾個音節，中間的空白換成不斷行的空白，免得「Tu / Xà」「Huyền / Vũ」被拆到兩行（首頁、兩部遊戲的越南文頁都套）
VI_NAMES = ['Mặc Họa Thương Sinh', 'Lực Thấu Chỉ Bối', 'Cộng Công', 'Bất Chu', 'Tu Xà', 'Phong Hy', 'Đại Phong', 'Thanh Long', 'Bạch Hổ', 'Chu Tước',
            'Huyền Vũ', 'Hoài Nam Tử', 'Sơn Hải Kinh', 'Thuyết văn giải tự', 'Tiêu Dao', 'Sơ Lý', 'Nhân Gian', 'Tông Sư', 'Tuế Tinh', 'Huỳnh Hoặc',
            'Thái Bạch', 'Cô Phàm', 'Phương Chu', 'Lý Bạch', 'Hành lộ nan', 'Trường Phong', 'Vương Hy Chi', 'Vệ phu nhân', 'Bút trận đồ', 'Tả ý',
            'Lô hỏa thuần thanh', 'Nhập mộc tam phân', 'Thông thấu', 'Nhập môn', 'Cửu cửu quy nhất', 'Tiên thiên bát quái', 'Văn Miếu', 'Hùng Vương', 'Nguyên Đán', 'Thanh Khâu', 'Động Đình',
            'Nhược Mộc']   # 若木（第二章的預告，2026-12-15）
def vi_nbsp(x):
    if isinstance(x, str):
        for n in VI_NAMES:
            x = x.replace(n, n.replace(' ', '\u00a0'))
        return x
    if isinstance(x, (list, tuple)):
        return type(x)(vi_nbsp(y) for y in x)
    if isinstance(x, dict):
        return {k: vi_nbsp(v) for k, v in x.items()}
    return x



def esc(s):
    return html.escape(s, quote=True)

def page(code):
    L, T, up = LANGS[code], TEXT[code], '../' + LANGS[code]['up']   # 比首頁深一層
    a = up + 'assets/'
    alts = '\n'.join(f'<link rel="alternate" hreflang="{c}" href="{SITE}{LANGS[c]["dir"]}{INK}">' for c in LANGS) + f'\n<link rel="alternate" hreflang="x-default" href="{SITE}{INK}">'
    langnav = ''.join(f'<a href="{up}{LANGS[c]["dir"]}{INK}" lang="{c}"{" aria-current=\"page\"" if c == code else ""}>{LANGS[c]["short"]}</a>' for c in LANGS)
    navs = list(zip(['trailer', 'story', 'demo', 'features', 'contact'], T['nav'])); navs.insert(3, ('art', T['nav_art'])); navs.insert(len(navs) - 1, ('ch2', T['ch2']['nav']))   # 畫（2026-11-26）排在試玩場景後面、完整版前面（使用者 2026-11-26 定：先看實機畫面）
    # 第二章的預告（2026-12-15 使用者：「還是加上最好」）：頂欄多一項，排在聯絡前面；放不下一行時照舊整排收起（site.js 量）
    nav = ''.join(f'<a href="#{h}">{esc(n)}</a>' for h, n in navs)
    cta = f'<a class="btn primary" href="{STEAM_URL}">{esc(T["wish"])}</a>' if STEAM_URL else f'<span class="badge">{esc(T["soon"])}</span>'
    play = f'{up}mohuacangsheng/play/?lang={code}'   # 網頁版試玩（tools/site/play.mjs 產生）；?lang= 讓第一次開就是這一頁的語言
    play_btn = f'<a class="btn{"" if STEAM_URL else " primary"}" href="{play}">{esc(T["play"])}</a>'
    # 每種語言用自己那份介面錄的影片與圖（2026-11-17：英文介面上線；繁中照舊是不帶語言的那份）：assets/media/<名>-<語言>.<副檔名> 有就用
    def lm(rel):
        stem, ext = rel.rsplit('.', 1)
        return f'{a}media/{stem}-{code}.{ext}' if code != 'zh-Hant' and (ROOT / 'assets/media' / f'{stem}-{code}.{ext}').exists() else f'{a}media/{rel}'
    tm, tw = lm('trailer.mp4'), lm('trailer.webm')
    webm = '' if ('-' + code + '.') in tm and ('-' + code + '.') not in tw else f'\n      <source src="{tw}" type="video/webm">'   # 這種語言只壓了 MP4（省庫的大小）就不給別種語言的 WebM
    tracks = ''.join(f'<track kind="subtitles" srclang="{c}" label="{LANGS[c]["name"]}" src="{a}media/trailer.{c}.vtt"{" default" if c == code else ""}>' for c in LANGS)
    tracks2 = ''.join(f'<track kind="subtitles" srclang="{c}" label="{LANGS[c]["name"]}" src="{a}media/trailer2.{c}.vtt"{" default" if c == code else ""}>' for c in LANGS)   # 第二支（打鬥，2026-11-17 使用者定放上介紹頁）
    fight = (ROOT / 'assets/media/trailer2.mp4').exists()
    gl, cn = T['chai']
    chai = '<div class="chai">' + ''.join(f'<p class="eq"><span class="g" lang="zh-Hant">{p}<i>＋</i>{q}<i>＝</i><b>{r}</b></span><small>{esc(gl[k])}</small></p>' for k, (p, q, r) in enumerate(CHAI)) + f'</div><p class="chai-note">{esc(cn)}</p>'
    scenes = ''.join(f'''
      <figure class="clip{' wide' if s == 'zi' else ''}">
        <video muted loop playsinline preload="none" poster="{lm(f'scenes/{s}.jpg')}" data-src="{lm(f'scenes/{s}.mp4')}" data-webm="{lm(f'scenes/{s}.webm')}" aria-label="{esc(T['scenes'][s][0])}"></video>
        <figcaption><b>{esc(T['scenes'][s][0])}</b>{esc(T['scenes'][s][1])}{chai if s == 'zi' else ''}</figcaption>
      </figure>''' for s in SCENES)
    def feat_pic(s):
        if s in FEATURE_ART:
            m = f'{a}media/art/{FEATURE_ART[s]}'
            return f'<div class="feat-pic"><video muted loop playsinline preload="none" poster="{m}.jpg" data-src="{m}.mp4" data-webm="{m}.webm" aria-hidden="true" width="960" height="540"></video><span class="feat-tag">{esc(T["art_tag"])}</span></div>'
        return f'<img src="{lm(f"stills/{s}.jpg")}" alt="" loading="lazy" width="960" height="540">'
    feats = ''.join(f'''
      <article class="feat{' wide' if s in FEATURE_WIDE else ''}">
        {feat_pic(s)}
        <h3>{esc(T['features'][s][0])}</h3>
        <p>{esc(T['features'][s][1])}</p>
      </article>''' for s in FEATURES)
    def art_item(k, i):
        t, d = T['art'][k]
        m = f'{a}media/art/{k}'
        if k in ART_MOVING:   # 原本是動圖：循環短片，捲到才載（site.js 的 video[data-src]）
            pic = f'<video muted loop playsinline preload="none" poster="{m}.jpg" data-src="{m}.mp4" data-webm="{m}.webm" aria-hidden="true"></video>'
            href, kind = f'{m}.mp4', 'video'
        else:
            pic = f'<img src="{m}-960.jpg" srcset="{m}-960.jpg 960w, {m}.jpg 1672w" sizes="(max-width: 760px) 100vw, 660px" alt="" loading="lazy" width="960" height="540">'
            href, kind = f'{m}.jpg', 'img'
        extra = f' data-webm="{m}.webm" data-poster="{m}.jpg"' if kind == 'video' else ''
        return f'''
      <figure class="art-item">
        <a class="pic" href="{href}" data-kind="{kind}" data-i="{i}"{extra} aria-label="{esc(T['art_ui']['open'] + ('：' if code in ('zh-Hant', 'zh-Hans', 'ja') else ': ') + t)}">{pic}</a>
        <figcaption><b>{esc(t)}</b>{esc(d)}</figcaption>
      </figure>'''
    art = ''.join(art_item(k, i) for i, k in enumerate(ART))
    art_ui = esc(json.dumps(T['art_ui'], ensure_ascii=False))
    facts = ''.join(f'<li>{esc(x)}</li>' for x in T['facts'])
    story = ''.join(f'<p>{esc(p)}</p>' for p in T['story'])
    lang_note = f'<p class="lang-note">{esc(T["lang_note"])}</p>' if T.get('lang_note') else ''
    reading = f'\n  <p class="reading">{esc(T["reading"])}</p>' if T.get('reading') else ''   # 字標底下的漢越讀法（越南文頁）
    c2 = T['ch2']   # 第二章的預告（2026-12-15）：完整版與聯絡之間一張黑紙；DLC 的商店頁有了（CH2_URL）就換成取得的鈕
    ch2_cta = f'<a class="btn primary" href="{CH2_URL}">{esc(c2["get"])} ▸</a>' if CH2_URL else f'<span class="badge">{esc(c2["tag"])}</span>'
    ch2_p = ''.join(f'<p>{esc(x)}</p>' for x in c2['p'])
    banner = json.dumps({c: [t, up + LANGS[c]['dir'] + INK] for c, t in T['banner'].items()}, ensure_ascii=False)
    return f'''<!doctype html>
<html lang="{code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{HEAD_JS}
<title>{esc(T['title'])}</title>
<meta name="description" content="{esc(T['desc'])}">
<meta name="author" content="{AUTHOR}">
<link rel="canonical" href="{SITE}{L['dir']}{INK}">
{alts}
<meta property="og:type" content="website">
<meta property="og:site_name" content="{esc(T['studio'])}">
<meta property="og:title" content="{esc(T['title'])}">
<meta property="og:description" content="{esc(T['desc'])}">
<meta property="og:image" content="{SITE}assets/img/og.jpg">
<meta property="og:url" content="{SITE}{L['dir']}{INK}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f4eee2">
<link rel="icon" href="{up}favicon.ico" sizes="any">
<link rel="icon" href="{a}img/icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{a}img/icon-180.png">
<link rel="stylesheet" href="{a}fonts/fonts.css">
<link rel="stylesheet" href="{a}css/site.css">
<script defer src="{a}js/site.js"></script>
</head>
<body class="lang-{code} mohua" data-banner='{esc(banner)}'>
<header class="top">
  <a class="studio" href="{up}{L['dir']}"><img src="{a}img/icon.svg" alt="" width="34" height="34"><span>{esc(T['studio'])}</span></a>
  <nav class="sections" aria-label="sections">{nav}</nav>
  <nav class="langs" aria-label="language">{langnav}</nav>
</header>
<div id="lang-banner" hidden></div>

<main>
<section class="hero">
  <h1><span class="sr-only">{esc('墨畫蒼生 InkWild')}</span>{LOGO}</h1>{reading}
  <div class="cta">{cta}{play_btn}<a class="btn" href="#trailer">{esc(T['watch'])}</a></div>
  {lang_note}
</section>

<section id="trailer" class="trailer">
  <h2>{esc(T['trailer_h'])}</h2>
  <div class="frame">
    <video controls preload="metadata" playsinline poster="{lm('trailer.jpg')}">
      <source src="{lm('trailer.mp4')}" type="video/mp4">{webm}{tracks}
      {esc(T['video_off'])}
    </video>
  </div>
  <p class="note">{esc(T['trailer_note'])}</p>{f'''
  <h3 class="trailer2">{esc(T['trailer2_h'])}</h3>
  <div class="frame">
    <video controls preload="metadata" playsinline poster="{lm('trailer2.jpg')}">
      <source src="{lm('trailer2.mp4')}" type="video/mp4">{tracks2}
      {esc(T['video_off'])}
    </video>
  </div>
  <p class="note">{esc(T['trailer2_note'])}</p>''' if fight else ''}
</section>

<section id="story" class="story">
  <h2>{esc(T['story_h'])}</h2>
  {story}
</section>

<section id="demo" class="scenes">
  <h2>{esc(T['scenes_h'])}</h2>
  <p class="lead">{esc(T['scenes_intro'])}</p>
  <p class="play"><a class="btn primary" href="{play}">{esc(T['play'])}</a><span>{esc(T['play_note'])}</span></p>
  <div class="grid">{scenes}
  </div>
</section>

<section id="art" class="art" data-ui='{art_ui}'>
  <h2>{esc(T['art_h'])}</h2>
  <p class="lead">{esc(T['art_intro'])}</p>
  <div class="gallery">{art}
  </div>
</section>

<section id="features" class="features">
  <h2>{esc(T['feat_h'])}</h2>
  <p class="lead">{esc(T['feat_intro'])}</p>
  <div class="feats">{feats}
  </div>
  <ul class="facts">{facts}</ul>
</section>

<section id="ch2" class="ch2">
  <div class="ch2-card">
    <figure class="ch2-pic"><img src="{a}media/ch2/back.jpg" alt="{esc(c2['alt'])}" loading="lazy" width="840" height="840"><figcaption>{esc(c2['cap'])}</figcaption></figure>
    <div class="ch2-txt">
      <h2>{esc(c2['h'])}</h2>
      {ch2_p}
      <p class="ch2-cta">{ch2_cta}</p>
    </div>
  </div>
</section>

<section id="contact" class="contact">
  <h2>{esc(T['contact_h'])}</h2>
  <p>{esc(T['contact'])} <a href="mailto:{MAIL}">{MAIL}</a></p>
  <p class="next-game"><a href="{up}{L['dir']}litouzhibei/">{esc(T['next'][0])} →</a><span>{esc(T['next'][1])}</span></p>
</section>
</main>

<footer>
  <div class="author">
    <p class="author-name"><span>{esc(T['author'][0])}</span> {AUTHOR}</p>
    <p class="author-bio">{' '.join(f'<span>{esc(x)}</span>' for x in T['bio'])}</p>
    <p class="author-meta">{esc(T['author'][3])} <a href="{AUTHOR_URL}" rel="me">stephenjia.com</a> · {esc(T['author'][1])} · {esc(T['author'][2])} <a href="mailto:{MAIL}">{MAIL}</a></p>
  </div>
  <p class="copy">{esc(T['copy'])}</p>
</footer>
</body>
</html>
'''

TEXT['vi'] = vi_nbsp(TEXT['vi']); home.TEXT['vi'] = vi_nbsp(home.TEXT['vi']); litou.TEXT['vi'] = vi_nbsp(litou.TEXT['vi'])

for code, L in LANGS.items():
    out = ROOT / L['dir'] / INK / 'index.html'   # 《墨畫蒼生》
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page(code), encoding='utf-8')
    print(out.relative_to(ROOT), out.stat().st_size)

home.build(LANGS, TEXT, SITE, AUTHOR, AUTHOR_URL, MAIL, LOGO)   # 首頁：選一部遊戲（index.html 與 zh-hans/、en/、ja/、vi/ 的 index.html）

litou.build(LANGS, TEXT, SITE, AUTHOR, AUTHOR_URL, MAIL)   # 《力透紙背》：litouzhibei/ 與 zh-hans/、en/、ja/、vi/ 的 litouzhibei/

# sitemap：首頁、《墨畫蒼生》、《力透紙背》各五語，各組互相標成同一頁的不同語言
groups = [('', LANGS), (INK, LANGS), (litou.SLUG, LANGS)]
(ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + ''.join(
    f'  <url><loc>{SITE}{L["dir"]}{g}</loc>' + ''.join(f'<xhtml:link rel="alternate" hreflang="{c}" href="{SITE}{LL[c]["dir"]}{g}"/>' for c in LL) + '</url>\n' for g, LL in groups for L in LL.values()) + '</urlset>\n', encoding='utf-8')
(ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {SITE}sitemap.xml\n', encoding='utf-8')

# 安全加固（2026-12-15）：全站每一頁的 CSP、兩個試玩頁的網址守門（tools/site/harden.py，README「安全」）
import harden
for p in harden.pages():
    harden.harden(p)
