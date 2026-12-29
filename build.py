#!/usr/bin/env python3
"""Builds bryanzhang.fun as plain static files, plus a one-file preview.

  python3 build.py            -> ./public (the real site) and ./preview.html
  python3 build.py art        -> the icon PNGs and the games-hub pictures in ./static/img
                                 (needs Playwright with Chromium; see "Art" in README.md)

Pages are defined once below. The real site gets one folder per page with
live embeds; the preview swaps embeds and photos for labelled slots, because
the preview host blocks outside frames and images.
"""
import html, os, re, shutil, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")
PREVIEW = os.path.join(os.path.dirname(os.path.abspath(__file__)), "preview.html")
SITE = "Bryan's Cyber-Physiognomy"
ORIGIN = "https://www.bryanzhang.fun"

# page key -> (url path on the real site, hash name in the preview)
ROUTES = {
    "home": ("/", "home"),
    "games": ("/games/", "games"),
    "14-points": ("/14-points/", "fourteen-points"),
    "sheng-ji": ("/sheng-ji/", "sheng-ji"),
    "mahjong": ("/mahjong/", "mahjong"),
    "euchre": ("/euchre/", "euchre"),
    "last-train": ("/last-train/", "last-train"),
    "angels-share": ("/angels-share/", "angels-share"),
    "drink-diary": ("/drink-diary/", "drink-diary"),
    "cards": ("/bryan-xingjia-holiday-card/", "cards"),
    "about": ("/about/", "about"),
    "privacy": ("/privacy/", "privacy"),
}

# These two pages are the game files themselves (static/<name>/index.html), not a
# shell around a frame, so they load fast and their invite links stay short.
GAME_FILES = {"14-points", "sheng-ji", "mahjong", "euchre", "last-train", "angels-share"}

# Last train and Angels' share are written as separate files in games/<name>/ and put together into one page
# each here, so there is no static/last-train/ or static/angels-share/. See their parts of README.md.
SPLIT_GAMES = ["last-train", "angels-share"]


def split_page(game):
    """games/<game>/index.html with its scripts put inside it."""
    def read(name):
        with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "games", game, name), encoding="utf-8") as f:
            return f.read()
    return re.sub(r'<script src="([\w.-]+)"></script>', lambda m: "<script>\n" + read(m[1]) + "\n</script>", read("index.html"))

EMBEDS = {
    "14-points": "https://bryanzhang.pythonanywhere.com/14-points/14-points.html",
    "sheng-ji": "https://bryanzhang.pythonanywhere.com/sheng-ji/Sheng-Ji-80-points.html",
    # Mahjong has no PythonAnywhere copy: the game file in this repo IS
    # the page. This URL is only used by the preview stand-in ("open in a new
    # tab") and by game_page's embed fallback; the live site never frames it.
    "mahjong": "https://www.bryanzhang.fun/mahjong/",
    "euchre": "https://www.bryanzhang.fun/euchre/",   # the game file is the page, as for Mahjong
    "last-train": "https://www.bryanzhang.fun/last-train/",
    "angels-share": "https://www.bryanzhang.fun/angels-share/",
    "drink-diary": "https://beverage-journal.onrender.com/public/",
    "cards": "https://bryanzhang.pythonanywhere.com/",
}

# Poppins is served from this site: static/shared/fonts/ holds the latin subset as woff2 (from the
# npm package @fontsource/poppins, licence beside the files). The site uses three weights; the
# games link /shared/fonts/poppins.css, which has these three and 700 to 900. FONT_FACES goes at
# the top of site.css. The one-file preview can't load files, so it leaves these out and asks
# Google Fonts instead (PREVIEW_FONTS).
FONT_RANGE = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
FONT_FACES = "".join(
    f'@font-face{{font-family:"Poppins";font-style:normal;font-weight:{w};font-display:swap;'
    f'src:url(/shared/fonts/poppins-latin-{w}-normal.woff2) format("woff2");unicode-range:{FONT_RANGE}}}\n' for w in (400, 500, 600))
# Angels' share's title face, used for its name on the home page. The browser only fetches it there.
FONT_FACES += ('@font-face{font-family:"Grenze Gotisch";font-style:normal;font-weight:100 900;font-display:swap;'
               'src:url(/shared/fonts/grenze-gotisch-latin-wght-normal.woff2) format("woff2")}\n')

# Euchre's colour, "bower navy" (Bryan's pick from the Dec sketch, option A). This is the only place
# the site names it: the hub card's label, pill, button and daily link, the darker button edge and the
# light tint the dark theme uses are all worked out from it below. The icon is its own file,
# static/shared/icon-euchre.svg (it carries the same colour). To change Euchre's look: edit this
# constant, replace that SVG, then run `python3 build.py art` and `python3 build.py`.
EUCHRE_ACCENT = "#2F4B7C"


def _mix(hex_colour, toward, amount):
    """hex_colour moved `amount` (0 to 1) of the way toward 0 (black) or 255 (white), as #RRGGBB."""
    rgb = [int(hex_colour.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)]
    return "#" + "".join(f"{round(c + (toward - c) * amount):02X}" for c in rgb)


EUCHRE_EDGE = _mix(EUCHRE_ACCENT, 0, .45)      # the button's hard bottom edge, as dark as the other games' edges
EUCHRE_TINT = _mix(EUCHRE_ACCENT, 255, .6)     # the small label in the dark theme, like the other games' tints

# Last train's colour, the plum of a late night (and of Cal's coat); its edge and tint are worked out the same way.
TRAIN_ACCENT = "#6A3F63"
TRAIN_EDGE = _mix(TRAIN_ACCENT, 0, .45)
TRAIN_TINT = _mix(TRAIN_ACCENT, 255, .6)

# Angels' share's colour, the copper brown of a barrel hoop.
ANGELS_ACCENT = "#8A4B1F"
ANGELS_EDGE = _mix(ANGELS_ACCENT, 0, .45)
ANGELS_TINT = _mix(ANGELS_ACCENT, 255, .6)

CSS = r"""
:root{
  /* layout: one quiet column on blush; each destination is a plain row, the game of the day gets the only dark block */
  --blush:#F3C6CF; --petal:#F4DCE0; --paper:#FCF4F4; --olive:#4C5327; --ink:#2E3220; --rule:rgba(46,50,32,.22);
  --display:"Poppins","Helvetica Neue",Arial,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  --body:"Poppins","Helvetica Neue",Arial,"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
  color-scheme:light;
}
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--blush);color:var(--ink);font:400 16px/1.6 var(--body);-webkit-text-size-adjust:100%}
a{color:var(--olive);text-underline-offset:.18em}
a:focus-visible,button:focus-visible{outline:3px solid var(--ink);outline-offset:3px;border-radius:4px}
.skip{position:absolute;left:12px;top:-80px;z-index:10;padding:10px 16px;border-radius:8px;background:var(--ink);color:var(--paper);font-weight:600;text-decoration:none}
.skip:focus{top:10px}
main:focus{outline:none}
img{max-width:100%;display:block}
h1,h2,h3{font-family:var(--display);font-weight:500;color:var(--olive);line-height:1.14;text-wrap:balance;margin:0}
h1{font-size:clamp(2rem,5.6vw,3.2rem);letter-spacing:-.015em}
h2{font-size:1.45rem}
h3{font-size:1.1rem}
p{margin:0;max-width:62ch;text-wrap:pretty}
strong{font-weight:600}
.wrap{max-width:1040px;margin:0 auto;padding:0 20px}
.stack{display:flex;flex-direction:column;gap:18px}

/* header */
.top{border-bottom:1.5px solid var(--rule)}
.top .wrap{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 24px;padding-top:14px;padding-bottom:14px}
.brand{font-family:var(--display);font-weight:600;color:var(--olive);text-decoration:none;font-size:1.02rem}
.nav{display:flex;flex-wrap:wrap;gap:4px 18px}
.nav a{text-decoration:none;font-weight:500;font-size:.95rem;padding:4px 0;border-bottom:2px solid transparent}
.nav a:hover,.nav a[aria-current]{border-bottom-color:var(--olive)}

main{padding:44px 0 64px}
.lede{font-size:1.15rem}
/* buttons have the games' character (body.sh .btn in shared/shell.css): the same ink and edge, a 12px corner,
   a hard 3px bottom edge, and a press that sinks onto it. The ghost is the same shape in outline. */
.btn{--btn:#3C432E;--btn-edge:#23281A;--btn-text:#F9DDE3;display:inline-block;font-weight:600;letter-spacing:.005em;text-decoration:none;padding:11px 20px;border-radius:12px;border:2px solid var(--btn);background:var(--btn);color:var(--btn-text);box-shadow:0 3px 0 var(--btn-edge);transition:transform .07s,box-shadow .07s}
.btn.ghost{background:transparent;color:var(--btn);box-shadow:0 3px 0 var(--btn)}
button.btn{font:inherit;font-weight:600;letter-spacing:.005em;cursor:pointer}
.btn:focus-visible{border-radius:12px;outline-offset:5px}
.btn:active{transform:translateY(3px);box-shadow:0 0 0 var(--btn-edge)}
@media (prefers-reduced-motion:reduce){.btn{transition:none}.btn:active{transform:none}}
.row{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.eyebrow{font-weight:600;font-size:.78rem;letter-spacing:.09em;text-transform:uppercase;color:var(--olive)}

/* home: full-width bands, not the 1040px column. The holiday cards lie in a pile that spills onto the
   games table; the table is the games' own baize and rail; the two story games get their own art and
   colours. The bands keep their colours in the dark theme, only the pink ones change. */
.home{--gut:max(clamp(20px,4.4vw,56px),calc((100% - 1240px)/2));overflow-x:clip}
.home .top{border-bottom:0}
.home .top .wrap,.home .foot .wrap{max-width:none;padding-left:var(--gut);padding-right:var(--gut)}
.home main{padding:0}
.home h1,.home h2,.home h3{font-weight:600}
.home .btn{border-radius:4px;box-shadow:none;padding:13px 24px;font-size:1.1rem}
.home .btn:hover{text-decoration:underline;text-underline-offset:.2em}
.home .btn:active{transform:none}
.link{font:inherit;font-weight:500;color:var(--olive);background:none;border:0;padding:0;min-height:44px;cursor:pointer;text-decoration:underline;text-underline-offset:.18em}
.opening{display:flex;flex-wrap:wrap;gap:28px 24px;padding:28px var(--gut) 0}
.opening .say{flex:1 1 340px;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:22px;padding-bottom:32px}
.opening h1{font-size:clamp(2.55rem,5.7vw,4.7rem);line-height:1;letter-spacing:-.04em}
.opening .lede{font-size:1.25rem;line-height:1.45;max-width:25em}
.opening .past,.nb{white-space:nowrap}
.pile{flex:1.35 1 340px;min-width:0;align-self:flex-end;position:relative;z-index:2;margin-bottom:-46px;aspect-ratio:1/.96}
.pile button{position:absolute;left:var(--x);top:var(--y);width:var(--w);padding:0;border:0;background:none;cursor:grab;touch-action:pan-y;
  transform:translate(var(--dx,0px),var(--dy,0px)) rotate(var(--r));filter:drop-shadow(0 8px 10px rgba(46,30,24,.38));-webkit-user-select:none;user-select:none}
.pile button:active{cursor:grabbing}
.pile img{width:100%;height:auto;pointer-events:none}
.table{background:#265C40;color:#FCF4F4;border-top:16px solid #6B4226;border-bottom:16px solid #6B4226;padding:76px var(--gut) 60px}
.table .head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px 28px;margin-bottom:44px}
.table .head p{flex:1 1 340px;max-width:37em}
.table h2,.table h3{color:inherit}
.table h2{font-size:clamp(1.85rem,3.4vw,2.75rem);line-height:1.1;letter-spacing:-.03em}
.table h3{font-size:1.7rem;line-height:1.15;letter-spacing:-.02em}
.table h3 a,.story h2 a{color:inherit;text-decoration:none}
.table h3 a:hover,.story h2 a:hover{text-decoration:underline;text-underline-offset:.12em}
.table a:focus-visible,.story a:focus-visible{outline-color:currentColor}
.seats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:40px 44px}
.seat{display:flex;flex-direction:column;gap:22px}
.seat .laid{height:200px;display:flex;align-items:center}
.seat .laid img{max-height:100%;width:auto;height:auto;filter:drop-shadow(0 5px 5px rgba(8,30,18,.45))}
.seat .words{flex:1;display:flex;flex-direction:column;gap:8px}
.seat .acts{margin-top:auto;padding-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px}
.play{display:inline-block;padding:9px 22px;border-radius:4px;font-weight:600;text-decoration:none;background:#FCF4F4;color:#1F4A34}
.play:hover{text-decoration:underline;text-underline-offset:.2em}
.seat .daily{padding:9px 0;font-weight:600;color:#EFD08A}
.table .dstate,.table .yday .k{color:inherit}
.stories{display:flex;flex-wrap:wrap}
.story{flex:1 1 340px;min-width:0;display:flex;flex-direction:column}
.story .scene{width:100%;height:clamp(250px,37vw,600px);object-fit:cover}
.story .words{padding:32px var(--gut) 48px;display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.story h2{color:inherit}
.story .play{margin-top:10px}
.story.train{background:#3A2336;color:#FCF4F4}
.story.train .words{padding-left:max(clamp(20px,4.4vw,56px),calc((100vw - 1240px)/2))}
.story.train h2{font-size:clamp(2.25rem,4.2vw,3.4rem);line-height:1;letter-spacing:-.04em}
.story.train .play{color:#3A2336}
.story.angels{flex-grow:1.3;background:#2B2013;color:#F5E6C4}
.story.angels .scene{object-position:50% 70%}
.story.angels h2{font-family:"Grenze Gotisch",serif;font-size:clamp(2.9rem,5.2vw,4.25rem);line-height:.95}
.story.angels .play{background:#F5E6C4;color:#2B2013}
.drank{padding:clamp(56px,7vw,92px) var(--gut);display:flex;flex-direction:column;align-items:flex-start;gap:20px}
.drank h2{font-size:1.25rem;font-weight:500;line-height:1.4;color:var(--ink)}
.drank .what{max-width:none;font-weight:600;font-size:clamp(2.25rem,6.4vw,5.3rem);line-height:1.02;letter-spacing:-.04em;text-wrap:balance;overflow-wrap:anywhere}
.drank .what a{text-decoration:none}
.drank .what a:hover{text-decoration:underline;text-decoration-thickness:.05em;text-underline-offset:.1em}
.home .foot{border-top:0;background:#2E3220;color:#F9DDE3}
.home .foot a,.home .foot .theme button{color:inherit}
.home .foot a:focus-visible,.home .foot button:focus-visible{outline-color:currentColor}
@media (max-width:1020px){.seats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:700px){
  .opening{padding-top:14px}
  .pile{margin-left:-8px;margin-right:-8px}
  .seats{grid-template-columns:minmax(0,1fr);row-gap:36px}
  .seat{display:grid;grid-template-columns:116px minmax(0,1fr);gap:20px;align-items:start}
  .seat .laid{height:auto}
}

.yday .k,.dstate{font-weight:600;color:var(--olive)}
.dstate[hidden]{display:none}
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.pill{font-size:.72rem;letter-spacing:.09em;text-transform:uppercase;white-space:nowrap;border:1.5px solid var(--rule);border-radius:999px;padding:1px 9px}

/* photo and card slots */
.slot{margin:0;position:relative;background:var(--petal);border:1.5px solid var(--rule);border-radius:10px;overflow:hidden;display:flex;align-items:flex-end}
.slot img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.slot figcaption{position:relative;z-index:1;width:100%;padding:8px 12px;font-size:.85rem;font-weight:500;background:rgba(252,244,244,.92);border-top:1.5px solid var(--rule)}
.slot.photo{aspect-ratio:4/5}
.slot.card{display:block}
.slot.card img{position:static;width:100%;height:auto}
.slot.card.empty{aspect-ratio:3/4;display:flex}
/* a card scan shows through a window of one fixed shape (--ar), placed over the card's own box in the file
   (--w, --x, --y from scan_box in build.py), so the white paper around the card is out of view. A paired
   card's window is rounded like the card's own corners. */
.slot.card .scan{display:block;position:relative;overflow:hidden;aspect-ratio:var(--ar)}
.slot.card .scan img{position:absolute;left:var(--x);top:var(--y);width:var(--w);max-width:none;height:auto}
.slot.card .scan.round{border-radius:6.8%/4.9%}
.slot .missing{position:absolute;inset:0 0 40px 0;display:grid;place-items:center;text-align:center;padding:12px;font-size:.85rem;color:var(--olive);font-weight:500}

/* embeds */
.stage{position:relative;background:var(--petal);border:1.5px solid var(--rule);border-radius:12px;overflow:hidden}
.stage .wait{position:absolute;inset:0 0 auto 0;max-width:none;padding:64px 24px;text-align:center;color:var(--olive);font-weight:500}
.stage .wait.slow{z-index:1}
.stage.loaded .wait{display:none}
.framed{margin-top:28px}
.own{font-size:.92rem;font-weight:500}
.stage iframe{position:relative;display:block;width:100%;border:0;height:max(720px,calc(100dvh - 150px))}
.stage.tall iframe{height:1650px}
.stage .standin{padding:56px 24px;display:flex;flex-direction:column;gap:14px;align-items:flex-start}
.gamehead{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 24px;margin-bottom:16px}
.gamehead h1{font-size:clamp(1.7rem,4.5vw,2.4rem)}
.gamehead p{font-size:.98rem}

/* games hub */
.games{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;margin-top:28px}
.game{--acc:#3C432E;--acc-edge:#23281A;background:var(--paper);border:1.5px solid var(--rule);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.game .art{width:100%;height:auto;aspect-ratio:3/2;background:#1d4a33;color:#f9dde3;font-size:.85rem}
.game .body{flex:1;padding:20px 22px 24px;display:flex;flex-direction:column;gap:12px}
.game .acts{margin-top:auto;display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.game .quiet{font-size:.92rem;font-weight:500}
[lang="zh-Hans"]{white-space:nowrap}
.game .yday{margin:0;font-size:.95rem}
/* a colour per game, the same three the games' title screens use: the small label, the daily pill, the main
   button and the daily link. Cream on each is at least 6.3:1, and each on the card's paper the same. */
.game.g-p14{--acc:#76541D;--acc-edge:#3A2C18}
.game.g-sj{--acc:#A3322A;--acc-edge:#5E1C17}
.game.g-mj{--acc:#2C5C3B;--acc-edge:#17331F}
.game.g-eu{--acc:__EU_ACC__;--acc-edge:__EU_EDGE__}
.game.g-lt{--acc:__LT_ACC__;--acc-edge:__LT_EDGE__}
.game.g-as{--acc:__AS_ACC__;--acc-edge:__AS_EDGE__}
.game .eyebrow,.game .pill,.game .quiet{color:var(--acc)}
.game .pill{border-color:var(--acc)}
.game .btn{--btn:var(--acc);--btn-edge:var(--acc-edge);--btn-text:var(--paper)}
/* four games: two by two on anything wider than a phone (three across left the fourth alone on a row) */
.games{grid-template-columns:repeat(2,minmax(0,1fr))}
.game h2 a{color:inherit;text-decoration:none}
.game h2 a:hover{text-decoration:underline;text-underline-offset:.15em}
/* /games/: a card for each category, with its games' pictures two by two (two games: side by side, cropped) */
.pics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;aspect-ratio:3/2;overflow:hidden;background:var(--rule)}
.pics img{display:block;width:100%;height:100%;min-height:0;object-fit:cover}
.names{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 20px}
.crumbs{margin-bottom:14px;font-size:.92rem;font-weight:500}
.crumbs ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap}
.crumbs li+li::before{content:"/";margin:0 .5em;color:var(--olive)}
/* a game's own page */
.game.lead h1{font-size:clamp(1.9rem,4.5vw,2.7rem)}
.gameinfo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:36px;margin-top:40px;align-items:start}
.gameinfo ul{margin:12px 0 0;padding-left:1.2em}
.gameinfo li+li{margin-top:6px}
.gameinfo dl{margin:22px 0 0}
.gameinfo dl div{display:grid;grid-template-columns:6rem minmax(0,1fr);gap:12px;padding:10px 0;border-top:1.5px solid var(--rule)}
.gameinfo dt{font-weight:600;color:var(--olive)}
.gameinfo dd{margin:0}
.shot{margin:0}
.shot img{display:block;width:100%;height:auto;border-radius:14px;border:1.5px solid var(--rule)}
.more{margin-top:44px;border-top:1.5px solid var(--rule);padding-top:24px}
.more .names{margin-top:12px}
/* a game's own page: picture beside the words */
.game.wide{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.game.wide .art{height:100%;object-fit:cover}
.aside{margin-top:36px;font-size:.92rem}

/* cards */
.years{display:flex;flex-direction:column;gap:28px;margin-top:20px}
.year{display:grid;grid-template-columns:7rem minmax(0,1fr);gap:8px 24px;align-items:start;border-top:1.5px solid var(--rule);padding-top:18px}
.year .when{font-family:var(--display);font-weight:500;font-size:1.6rem;color:var(--olive);font-variant-numeric:tabular-nums;line-height:1}
.year .where{font-weight:500;font-size:.92rem}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;max-width:640px;align-items:start}
.pair.wide{grid-template-columns:minmax(0,1fr)}
/* "Read the back": the card's message as text, closed until asked for, under the pair so it has the pair's width */
.cardset{min-width:0}
.back{max-width:640px;margin-top:6px}
.back summary{width:fit-content;padding:6px 4px 6px 0;font-size:.92rem;font-weight:500;color:var(--olive);cursor:pointer;text-decoration:underline;text-underline-offset:.18em}
.back summary:focus-visible{outline:3px solid var(--ink);outline-offset:3px;border-radius:4px}
.backtext{display:flex;flex-direction:column;gap:10px;margin:4px 0 6px;padding-left:14px;border-left:3px solid var(--olive);font-size:.95rem}
.prose{display:flex;flex-direction:column;gap:16px}
.prose h2{margin-top:14px}
.split{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:36px;align-items:start}

/* footer */
.foot{border-top:1.5px solid var(--rule);padding:26px 0 40px;font-size:.92rem}
.foot .wrap{display:flex;flex-wrap:wrap;gap:8px 28px;justify-content:space-between;align-items:center}
.foot .links{display:flex;flex-wrap:wrap;gap:6px 20px}
.theme{display:flex;flex-wrap:wrap;align-items:center;gap:0 2px}
.theme button{font:inherit;color:var(--olive);background:none;border:0;border-radius:6px;padding:4px 6px;min-height:32px;cursor:pointer;text-decoration:underline;text-underline-offset:.18em}
.theme button[aria-pressed="true"]{color:var(--ink);font-weight:600;text-decoration:none}

/* olive night: the dark theme (Bryan's pick, Nov 29). The effective theme is on the root element
   as data-theme, set before first paint by the script at the top of every page's head; the
   setting ("sh-theme": auto, light or dark) is shared with the games. Photos, card scans, the
   hub pictures and the framed pages keep their own colours. */
html[data-theme="dark"]{--blush:#23281A;--petal:#343B27;--paper:#343B27;--olive:#F3C6CF;--ink:#F9DDE3;--rule:#4A5238;color-scheme:dark}
html[data-theme="dark"] .btn,html[data-theme="dark"] .game .btn{--btn:#F3C6CF;--btn-edge:#B98894;--btn-text:#23281A}
html[data-theme="dark"] .btn.ghost{--btn:var(--ink)}
html[data-theme="dark"] .skip{background:#F3C6CF;color:#23281A}
html[data-theme="dark"] .slot figcaption{background:rgba(52,59,39,.92)}
html[data-theme="dark"] .foot,html[data-theme="dark"] .aside{color:#D9C3C8}
/* hub cards in the dark theme keep the pink main button; only the small label takes a light tint of the game's colour */
html[data-theme="dark"] .game.g-p14{--acc:#D9B76A}
html[data-theme="dark"] .game.g-sj{--acc:#F0A79F}
html[data-theme="dark"] .game.g-mj{--acc:#9FD3AE}
html[data-theme="dark"] .game.g-eu{--acc:__EU_TINT__}
html[data-theme="dark"] .game.g-lt{--acc:__LT_TINT__}
html[data-theme="dark"] .game.g-as{--acc:__AS_TINT__}
html[data-theme="dark"] .game .pill,html[data-theme="dark"] .game .quiet{color:var(--olive)}
html[data-theme="dark"] .game .pill{border-color:var(--rule)}
/* the two framed pages are light apps: in the dark theme their box is light paper from the start, so the app
   arriving is not a flash from dark to light. Only the live frame (.stage.live), not the preview stand-in. */
html[data-theme="dark"] .stage.live{background:#FCF4F4;border:2px solid #F3C6CF;color-scheme:light}
html[data-theme="dark"] .stage.live .wait,html[data-theme="dark"] .stage.live .wait a{color:#4C5327}
html[data-theme="dark"] .stage.live .wait a:focus-visible{outline-color:#2E3220}

@media (max-width:720px){
  main{padding:28px 0 48px}
  .split,.games,.gameinfo{grid-template-columns:minmax(0,1fr)}
  /* tap targets: 44px tall at least. Links that sit in a line of text get the height as padding, which
     doesn't move the line. */
  .top .wrap{padding-top:4px;padding-bottom:4px;row-gap:0}
  .brand{display:inline-flex;align-items:center;min-height:44px}
  .nav{row-gap:0}
  .nav a{padding:10px 0}
  .foot .wrap{row-gap:0}
  .foot .links{row-gap:0}
  .foot .links>*{display:inline-flex;align-items:center;min-height:44px;gap:.3em}
  .foot .links a,.prose p a{padding:11px 0}
  .theme button{min-height:44px;padding:4px 8px}
  .back summary{padding:11px 4px 11px 0}
  .quiet{display:inline-flex;align-items:center;min-height:44px}
  .game .acts{gap:2px}
  .names a,.crumbs a{display:inline-flex;align-items:center;min-height:44px;gap:.3em}
  .names{gap:0 20px}
  .crumbs{margin:-12px 0 4px}
  .crumbs li{display:flex;align-items:center}
  .crumbs li[aria-current]{display:none}
  .game.wide{display:flex}
  .game.wide .art{height:auto}
  .year{grid-template-columns:minmax(0,1fr)}
  .stage iframe{height:max(640px,calc(100dvh - 120px))}
}
@media (max-width:380px){
  .nav{column-gap:8px}
  .nav a{font-size:.84rem}
}
""".replace("__EU_ACC__", EUCHRE_ACCENT).replace("__EU_EDGE__", EUCHRE_EDGE).replace("__EU_TINT__", EUCHRE_TINT).replace("__LT_ACC__", TRAIN_ACCENT).replace("__LT_EDGE__", TRAIN_EDGE).replace("__LT_TINT__", TRAIN_TINT).replace("__AS_ACC__", ANGELS_ACCENT).replace("__AS_EDGE__", ANGELS_EDGE).replace("__AS_TINT__", ANGELS_TINT)

# The site's own icon is two files in static/: favicon.svg, and favicon.ico (16, 32 and 48px) for
# whatever asks for /favicon.ico. To change it, edit the SVG and make the .ico from it again.
# static/site.webmanifest names the same mark for a phone's home screen: img/icon-192.png, icon-512.png
# and icon-maskable-512.png (the mark at 72% on a full pink ground) are drawn from favicon.svg too.
# The one-file preview can't load files, so it carries the SVG as a data address.
FAVICON_LINKS = ('<link rel="icon" href="/favicon.ico" sizes="48x48">\n'
                 '<link rel="icon" href="/favicon.svg" type="image/svg+xml">')


def favicon_data():
    import urllib.parse
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "static", "favicon.svg")) as f:
        return "data:image/svg+xml," + urllib.parse.quote(f.read().strip(), safe="/ =:")

# Light or dark. THEME_HEAD is the shared contract's script, character for character: the games
# carry the same one. It goes first in <head> after the charset so the right theme is on the root
# element before anything paints. THEME_META follows the two meta tags and brings them into line;
# THEME_JS (end of body) runs the footer control and follows the setting, other tabs and, on
# "auto", the device.
THEME_HEAD = ('<script>(function(){try{var t=localStorage.getItem("sh-theme"),d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);'
              'document.documentElement.dataset.theme=d?"dark":"light";}catch(e){document.documentElement.dataset.theme="light";}})();</script>')
THEME_META = ('<meta name="color-scheme" content="light">\n<meta name="theme-color" content="#F3C6CF">\n'
              '<script>(function(){if(document.documentElement.dataset.theme!=="dark")return;'
              'document.querySelector(\'meta[name="color-scheme"]\').content="dark";document.querySelector(\'meta[name="theme-color"]\').content="#23281A";})();</script>')
THEME_CONTROL = ('<div class="theme" role="group" aria-label="Theme"><span>Theme:</span>'
                 '<button type="button" data-set-theme="auto" aria-pressed="true">auto</button><span aria-hidden="true">/</span>'
                 '<button type="button" data-set-theme="light" aria-pressed="false">light</button><span aria-hidden="true">/</span>'
                 '<button type="button" data-set-theme="dark" aria-pressed="false">dark</button></div>')
THEME_JS = """<script>
(function(){
  var K="sh-theme",root=document.documentElement,mq=null,mem=null;
  try{mq=matchMedia("(prefers-color-scheme: dark)");}catch(e){}
  function get(){var t=mem;try{t=localStorage.getItem(K);}catch(e){}return t==="dark"||t==="light"?t:"auto";}
  function meta(n,v){var m=document.querySelector('meta[name="'+n+'"]');if(!m){m=document.createElement("meta");m.name=n;document.head.appendChild(m);}if(m.getAttribute("content")!==v)m.setAttribute("content",v);}
  function apply(){
    var t=get(),d=t==="dark"||(t!=="light"&&!!mq&&mq.matches),v=d?"dark":"light";
    if(root.dataset.theme!==v)root.dataset.theme=v;
    meta("theme-color",d?"#23281A":"#F3C6CF");meta("color-scheme",v);
    var bs=document.querySelectorAll("[data-set-theme]");
    for(var i=0;i<bs.length;i++)bs[i].setAttribute("aria-pressed",bs[i].getAttribute("data-set-theme")===t?"true":"false");
  }
  document.addEventListener("click",function(e){
    var b=e.target&&e.target.closest&&e.target.closest("[data-set-theme]");if(!b)return;
    mem=b.getAttribute("data-set-theme");try{localStorage.setItem(K,mem);}catch(x){}
    apply();window.dispatchEvent(new Event("sh-theme"));
  });
  window.addEventListener("sh-theme",apply);
  window.addEventListener("storage",function(e){if(e.key===K||e.key===null)apply();});
  window.addEventListener("pageshow",apply);
  if(mq){var dev=function(){if(get()==="auto")apply();};if(mq.addEventListener)mq.addEventListener("change",dev);else if(mq.addListener)mq.addListener(dev);}
  apply();
})();
</script>"""

NAV = [("cards", "Holiday Card"), ("games", "Games"), ("drink-diary", "Drink Diary"), ("about", "About")]


# The home page and the games pages fill some lines in themselves: yesterday's top score from each
# daily board, and on the home page the newest entry from the Drink Diary. A board line that can't be
# fetched, or a board nobody posted to, stays hidden.
BOARD = "https://bryanzhang.pythonanywhere.com/sj/board"
JOURNAL = "https://beverage-journal.onrender.com"
# Yesterday's top row of each daily board, as one short line a game. Shared by the home page and
# the games pages; each supplies `num` (today's day number) and `show(id, text)`.
YESTERDAY = """  /* 15 seconds, then give up: a line that can't be fetched stays hidden */
  function get(url){
    var ctl=new AbortController(), tm=setTimeout(function(){ctl.abort();},15000), done=function(){clearTimeout(tm);};
    var p=fetch(url,{signal:ctl.signal}).then(function(r){if(!r.ok)throw 0;return r.json();});
    p.then(done,done); return p;
  }
  function board(g,id,line){
    if(!document.getElementById(id))return;   /* a game's own page has only its own line */
    get("%s/top?g="+g+"&day="+(num-1)).then(function(j){
      var top=j.rows&&j.rows[0]; if(!top||!top.name)return;
      show(id,line(top));
    }).catch(function(){});
  }
  function run(top){return top.streak>1?", "+top.streak+" days running":"";}
  board("14p","liveWin",function(top){return top.name+" topped the 14 Points board with "+top.score+" pts.";});
  board("sj","liveSj",function(top){return top.score>=1?top.name+" solved the Sheng Ji daily"+run(top)+".":"No one solved the Sheng Ji daily.";});
  board("mj","liveMj",function(top){return top.name+" got "+top.score+" of 3 on the Mahjong daily"+run(top)+".";});
  board("eu","liveEu",function(top){return top.name+" took "+top.score+" of 20 on the Euchre daily"+run(top)+".";});
""" % BOARD

# One line under each game.
HUB_LIVE = """<script>
(function(){
  var d=new Date(), num=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2025,0,1))/86400000);
  function show(id,text){
    document.getElementById(id).textContent=text;
    document.getElementById(id+"Row").hidden=false;
  }
%s})();
</script>""" % YESTERDAY

# The drink the home page is built with. The page asks the journal for the newest one as it loads and
# swaps it in; this one stands until then, and stays if the journal can't be reached.
LAST_DRINK = dict(name="Domaine Méa — L'Assemblage, Premier Cru", date="2026-12-13", path="/public/entries/47")
MONTHS = "January February March April May June July August September October November December".split()
DRINK_LIVE = """<script>
(function(){
  var M="%s".split(" "), ctl=new AbortController(); setTimeout(function(){ctl.abort();},15000);
  fetch("%s/public/latest.json",{signal:ctl.signal}).then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){
    var e=j.latest, m=/^\\d{4}-(\\d{2})-(\\d{2})/.exec(e&&e.date_tried||""); if(!e||!e.name||!m||!M[m[1]-1])return;
    var a=document.getElementById("liveDrink");
    a.textContent=e.name.replace(/ \u2014 /g,", ");
    a.href=/^\\/public\\/[\\w\\/-]*$/.test(e.path||"")?"%s"+e.path:"/drink-diary/";
    document.getElementById("liveDrinkDate").textContent=M[m[1]-1]+" "+(+m[2]);
  }).catch(function(){});
})();
</script>""" % (" ".join(MONTHS), JOURNAL, JOURNAL)

# The pile of holiday cards: a press or a drag brings a card to the top and the caption names it.
PILE_JS = """<script>
(function(){
  var pile=document.getElementById("pile"), cap=document.getElementById("onTop"), top=10;
  pile.querySelectorAll("button").forEach(function(b){
    var x=0,y=0,from=null;
    function up(){b.style.zIndex=++top;cap.textContent=b.dataset.where;}
    b.addEventListener("click",up);
    b.addEventListener("pointerdown",function(e){
      if(e.button)return; up(); from={x:e.clientX-x,y:e.clientY-y}; try{b.setPointerCapture(e.pointerId);}catch(_){}
    });
    b.addEventListener("pointermove",function(e){
      if(!from)return;
      /* the middle of the card stays inside the pile, so none can be lost off the page */
      var w=pile.clientWidth,h=pile.clientHeight,mx=b.offsetLeft+b.offsetWidth/2,my=b.offsetTop+b.offsetHeight/2;
      x=Math.max(-mx,Math.min(w-mx,e.clientX-from.x)); y=Math.max(-my,Math.min(h-my,e.clientY-from.y));
      b.style.setProperty("--dx",x+"px"); b.style.setProperty("--dy",y+"px");
    });
    ["pointerup","pointercancel","lostpointercapture"].forEach(function(n){b.addEventListener(n,function(){from=null;});});
  });
})();
</script>"""

# "done today" / "new" beside each daily, on the home page and the games hub.
# Each game keeps its own daily record on the device; this reads the same keys
# the games write (14 Points: DAILY_KEY .last is the deal number; Sheng Ji:
# DKEY .results[date]; Mahjong: PZ_KEY .last is the date; Euchre: euchre-daily-v1, read
# as done when .last is today's deal number or date, or .results has today's date). Nothing is sent
# anywhere. If storage can't be read the markers stay hidden.
DAILY_STATE = """<script>
(function(){
  var d=new Date(), p=function(n){return (n<10?"0":"")+n;}, day=d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate());
  var num=Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2025,0,1))/86400000);
  function read(k){try{return JSON.parse(localStorage.getItem(k)||"null")||{};}catch(e){return null;}}
  var done={
    "14-points":function(){var o=read("14points-daily-v1");return o?o.last===num:null;},
    "sheng-ji":function(){var o=read("shengji-daily-v1");return o?!!(o.results&&o.results[day]):null;},
    "mahjong":function(){var o=read("riichi-daily-v1");return o?o.last===day:null;},
    "euchre":function(){var o=read("euchre-daily-v1");return o?(o.last===num||o.last===day||!!(o.results&&o.results[day])):null;}
  };
  function mark(){
    var els=document.querySelectorAll("[data-daily]");
    for(var i=0;i<els.length;i++){
      var el=els[i],v=null; try{v=done[el.getAttribute("data-daily")]();}catch(e){}
      if(v==null||(!v&&el.hasAttribute("data-quiet"))){el.hidden=true;continue;}   /* data-quiet: say so when it's done, nothing when it isn't */
      el.textContent=(el.getAttribute("data-pre")||"")+(v?"done today":"new"); el.hidden=false;
    }
  }
  mark();
  window.addEventListener("pageshow",mark);
})();
</script>"""


def dstate(game, pre, cls=""):
    """An empty marker the DAILY_STATE script fills in."""
    return f'<span class="dstate{" " + cls if cls else ""}" data-daily="{game}" data-pre="{pre}" hidden></span>'



def e(s):
    return html.escape(s, quote=True)


STAGE_JS = ('<script>(function(){var st=document.currentScript.previousElementSibling,w=st.querySelector(".wait");'
            'setTimeout(function(){if(st.classList.contains("loaded"))return;'
            'w.firstElementChild.hidden=true;w.lastElementChild.hidden=false;w.classList.add("slow");},8000);})();</script>')


class Ctx:
    """Knows whether we are writing the real site or the one-file preview."""

    def __init__(self, preview):
        self.preview = preview

    def link(self, key):
        path, name = ROUTES[key]
        return "#" + name if self.preview else path

    def daily(self, key):
        """A game's address with ?daily=1, which opens straight on today's deal or puzzle."""
        return self.link(key) if self.preview else ROUTES[key][0] + "?daily=1"

    def embed(self, key, title, tall=False):
        url = EMBEDS[key]
        cls = "stage tall" if tall else "stage"
        if self.preview:
            return (f'<div class="{cls}"><div class="standin"><span class="eyebrow">Preview stand-in</span>'
                    f'<h2>{e(title)} loads here on the live site</h2>'
                    f'<p>This preview can\'t show outside frames. On bryanzhang.fun this box is the real thing, full width.</p>'
                    f'<a class="btn ghost" href="{e(url)}">Open it in a new tab</a></div></div>')
        # "Loading" is a real element so it can go away: the frame's load event marks the stage
        # loaded and the line is hidden (display:none, so a screen reader skips it too). If the
        # frame has said nothing after 8 seconds the line changes to a way out; a late load still
        # hides it. The link to the page itself sits above the frame (own_page), not here.
        return (f'<div class="{cls} live"><p class="wait" role="status"><span>Loading&hellip;</span>'
                f'<span hidden>Still waking up. <a href="{e(url)}">Open it directly.</a></span></p>'
                f'<iframe src="{e(url)}" title="{e(title)}" allow="clipboard-write; fullscreen; web-share" '
                f'onload="this.parentNode.classList.add(\'loaded\')"></iframe></div>{STAGE_JS}')

    def own_page(self, key):
        """The way out of a frame, placed before it so the keyboard reaches it first."""
        if self.preview:
            return ""   # the stand-in carries its own link
        return f'<a class="quiet own" href="{e(EMBEDS[key])}">Open it on its own page</a>'

    def slot(self, kind, src, alt, caption="", w=None, h=None, eager=False, scan=None, rounded=False):
        cap = f'<figcaption>{e(caption)}</figcaption>' if caption else ""
        if self.preview:
            return f'<figure class="slot {kind} empty"><div class="missing">Image goes here</div>{cap}</figure>'
        dims = f' width="{w}" height="{h}"' if w and h else ""
        img = f'<img src="{e(src)}" alt="{e(alt)}"{dims}{"" if eager else ' loading="lazy"'}>'
        if scan:   # a card scan shown through its card box: the style comes from scan_box()
            img = f'<span class="scan{" round" if rounded else ""}" style="{scan}">{img}</span>'
        return f'<figure class="slot {kind}">{img}{cap}</figure>'

# The welcome clip from the old site's header. It starts on its own once per browser
# session. Browsers block sound until the visitor has touched the page, so when the
# first try is refused it starts on their first tap, click or key press instead.
WELCOME = """<button class="link" type="button" id="welcomeBtn">Play the welcome clip</button>
    <audio id="welcomeAudio" src="/audio/welcome.m4a" preload="auto"></audio>
    <script>
    (function(){var b=document.getElementById("welcomeBtn"),a=document.getElementById("welcomeAudio"),KEY="welcome-played";
    function show(on){b.textContent=on?"Pause the welcome clip":"Play the welcome clip";}
    function seen(){try{return sessionStorage.getItem(KEY)==="1";}catch(e){return false;}}
    function mark(){try{sessionStorage.setItem(KEY,"1");}catch(e){}}
    var EV=["pointerdown","keydown"];
    function disarm(){EV.forEach(function(n){document.removeEventListener(n,first,true);});}
    function first(ev){disarm();if(ev.target&&ev.target.closest&&ev.target.closest("#welcomeBtn"))return;a.play().catch(function(){});}
    b.addEventListener("click",function(){disarm();if(a.paused){a.play().catch(function(){show(false);});}else{a.pause();}});
    a.addEventListener("play",function(){mark();show(true);});a.addEventListener("pause",function(){show(false);});
    a.addEventListener("ended",function(){a.currentTime=0;show(false);});
    if(!seen()){a.play().catch(function(){EV.forEach(function(n){document.addEventListener(n,first,true);});});}
    })();
    </script>"""


# One sentence for Mahjong, used on its category's page.
MAHJONG_BLURB = ('Five kinds of mahjong: riichi, race, Hong Kong, Chinese Official and Sichuan. In English or <span lang="zh-Hans">中文</span>. Play solo, or open a room and send friends the link.')


# Euchre's line, on its category's page.
EUCHRE_BLURB = "The Midwest trick-taker: call trump, take three of five, or go alone for four. Play the computers or open a room."


# Last train's line, on the home page and its category's page.
TRAIN_BLURB = "You're the rat with the timetable. Over four nights on the late subway, get your friends home before they walk off, then get yourself home before sunrise."


# Angels' share's line, on the home page and its category's page.
ANGELS_BLURB = "Four animals go down into wine cellars in three countries to win back what the angels drank. You win fights by changing who stands where."


# The pile on the home page, bottom card first: year, where (the caption, after the year), what the
# picture shows, then left, top and width in % of the pile and the tilt in degrees. The pictures are
# static/img/home/card-<year>.webp, made by tools/home_art.py.
HOME_PILE = [
    ("2021", "Harlem", "Bryan drinking by candlelight in a yellow shirt that says Corn", 71, 0, 27, 7),
    ("2022", "New Jersey", "Bryan holding a pumpkin over his head in front of hay bales painted as an American flag", 0, 1, 51, -6),
    ("2023", "a giant Gundam in Tokyo", "Bryan with his arms crossed in front of a giant Gundam", 44, 2, 29, 3),
    ("2025", "the Alhambra", "Bryan and Xingjia under a carved arch, with the words Happy Alhambra-lidays", 1, 44, 34, -8),
    ("2024", "the Harley-Davidson Museum", "Bryan on a motorcycle, with the words Happy Harley days", 67, 45, 32, 7),
    ("2026", "Machu Picchu", "Bryan and Xingjia open-mouthed in front of Machu Picchu, with the words Have an Inca-redible holiday!", 31, 42, 38, -2),
]
# The size of each picture in static/img/home/: width and height, for the space it holds while it loads.
HOME_SIZES = {"card-2021": (560, 715), "card-2022": (900, 574), "card-2023": (554, 772), "card-2024": (554, 772), "card-2025": (560, 779), "card-2026": (560, 778),
              "14-points": (560, 382), "sheng-ji": (560, 483), "mahjong": (560, 173), "euchre": (560, 271)}


def home_pile(c):
    if c.preview:
        return ""   # the preview host blocks images
    cards = ""
    for year, where, alt, x, y, w, tilt in HOME_PILE:
        name = f"card-{year}"
        iw, ih = HOME_SIZES[name]
        cards += (f'<button type="button" data-where="{year}, {e(where)}" style="--x:{x}%;--y:{y}%;--w:{w}%;--r:{tilt}deg">'
                  f'<img src="/img/home/{name}.webp" srcset="/img/home/{name}-sm.webp {iw // 2 if iw > 600 else 280}w, /img/home/{name}.webp {iw}w" '
                  f'sizes="(max-width:760px) {w}vw, {round(w * .55)}vw" width="{iw}" height="{ih}" alt="{year} holiday card: {e(alt)}" draggable="false"></button>')
    return f'<div class="pile" id="pile" role="group" aria-label="Past holiday cards. Pick one to bring it to the top.">{cards}</div>'


def home_seat(c, g, name, line, daily):
    art = "" if c.preview else f'<div class="laid"><img src="/img/home/{g}.webp" width="{HOME_SIZES[g][0]}" height="{HOME_SIZES[g][1]}" alt="" loading="lazy" decoding="async"></div>'
    live = GAMES[g]["live"]
    return f"""
      <div class="seat">{art}
        <div class="words">
          <h3><a href="{c.link(g)}">{name}</a></h3>
          <p>{line}</p>
          <p class="yday" id="{live}Row" hidden><span class="k">Yesterday</span> <span id="{live}"></span></p>
          <div class="acts"><a class="play" href="{c.link(g)}" aria-label="Play {GAMES[g]['plain']}">Play</a><a class="daily" href="{c.daily(g)}" aria-label="{daily}, {GAMES[g]['plain']}">{daily}</a><span class="dstate" data-daily="{g}" data-quiet hidden></span></div>
        </div>
      </div>"""


def home_story(c, g, cls):
    art = "" if c.preview else f'<img class="scene" src="/img/hub/{g}.webp" width="1200" height="800" alt="{e(HUB_ART[g])}" loading="lazy" decoding="async">'
    return f"""
  <section class="story {cls}">{art}
    <div class="words">
      <h2><a href="{c.link(g)}">{GAMES[g]['name']}</a></h2>
      <p>{GAMES[g]['blurb']}</p>
      <a class="play" href="{c.link(g)}" aria-label="Play {GAMES[g]['plain']}">Play</a>
    </div>
  </section>"""


def home(c):
    past = "#past-cards" if c.preview else ROUTES["cards"][0] + "#past-cards"
    if LIST_OPEN:
        card_line, card_year = "This year's cards go out before the year ends.", int(LIST_YEAR)
    else:
        card_line, card_year = f"The {LIST_YEAR} cards are out, and you can sign up for the next one.", int(LIST_YEAR) + 1
    top_year, top_where = HOME_PILE[-1][:2]
    zh = '<span lang="zh-Hans">%s</span>'
    drink = LAST_DRINK
    drink_day = f'{MONTHS[int(drink["date"][5:7]) - 1]} {int(drink["date"][8:])}'
    return f"""
<div class="opening">
  <div class="say">
    <h1>This was supposed to be a holiday card <span class="nb">sign-up</span> page.</h1>
    <p class="lede">Then I added six games and a drink diary. {card_line}</p>
    <a class="btn" href="{c.link('cards')}">Get on the {card_year} card list</a>
    <p><span aria-live="polite">On top: <span id="onTop">{top_year}, {e(top_where)}</span>.</span> <a class="past" href="{past}">See past cards</a></p>
    {"" if c.preview else WELCOME}
  </div>
  {home_pile(c)}
</div>
<section class="table">
  <div class="head">
    <h2>Card and board games</h2>
    <p>Play the computers, or open a room and send friends the link. Each has a new daily at midnight, the same for everyone.</p>
  </div>
  <div class="seats">{home_seat(c, '14-points', '14 Points', 'Make sets that add up to 14. Thank you ' + zh % '小冰块' + ' for teaching us.', "Today's deal")}{home_seat(c, 'sheng-ji', SJ_NAME, 'Also called 80 points. You can play it in English or ' + zh % '中文' + '.', "Today's hand")}{home_seat(c, 'mahjong', GAMES['mahjong']['name'], "Riichi, race, Hong Kong, Chinese Official or Sichuan. If you're new, start with race.", "Today's puzzle")}{home_seat(c, 'euchre', GAMES['euchre']['name'], 'The Midwest trick-taking game. Call trump, then take three of the five tricks.', "Today's deal")}
  </div>
</section>
<div class="stories">{home_story(c, 'last-train', 'train')}{home_story(c, 'angels-share', 'angels')}
</div>
<section class="drank">
  <h2>On <span id="liveDrinkDate">{drink_day}</span> we drank</h2>
  <p class="what"><a id="liveDrink" href="{JOURNAL}{drink['path']}">{e(drink['name'].replace(' — ', ', '))}</a></p>
  <p>Xingjia and I keep notes and ratings in the <a href="{c.link('drink-diary')}">Drink Diary</a>. Thank you {zh % '亚琦'} for the idea.</p>
</section>
{"" if c.preview else PILE_JS + HUB_LIVE + DRINK_LIVE + DAILY_STATE}
"""


# The pictures on the games hub: each is a 1200x800 crop of the game's own cards or tiles on club
# baize, made by `python3 build.py art` from the live game pages (never redrawn by hand).
HUB_ART = {
    "14-points": "A 9 of spades and a 5 of hearts on green baize, making 14.",
    "sheng-ji": "A Sheng Ji trick on green baize: a king of clubs, a 10 of diamonds and a 5 of spades, taken by the big joker.",
    "mahjong": "Mahjong tiles on green baize: east, south, red dragon and green dragon, with one tile face down.",
    "euchre": "The two bowers, the jack of spades and the jack of clubs, beside the ace of hearts turned up on the kitty, on green baize.",
    "last-train": "A heron, a coyote, a raccoon and a pigeon in the open doors of a subway car, looking at a rat in pink headphones.",
    "angels-share": "A sheep, a magpie, a terrier and a bear in a wine cellar, with an angel holding a cup behind them, drawn in ink like an old storybook.",
}


def hub_art(c, key, eager=False):
    if c.preview:
        return ""   # the preview host blocks images
    return (f'<img class="art" src="/img/hub/{key}.webp" width="1200" height="800" alt="{e(HUB_ART[key])}" '
            f'{"" if eager else 'loading="lazy" '}decoding="async">')


# The games, by category. Each category has a page at /games/<category>/ and each game a page of its own under it,
# /games/<category>/<game>/, that says what it is and has the button to play. The games themselves stay at
# /<game>/, so old links, room invites and saved games keep working. To add a game: an entry here, plus the
# places ROUTES, GAME_FILES, HUB_ART and OG_CARDS list the others.
#   cls the card's colour; who the small label; name the title; blurb the card's line; live the id of
#   yesterday's line and daily the wording of today's link (None for a game with no daily); more the page's
#   paragraph; facts its short table; list what's in it; shot what the picture of it in play shows
SJ_NAME = 'Sheng Ji <span lang="zh-Hans">升级</span>'
ZH = 'English or <span lang="zh-Hans">中文</span>'
CATEGORIES = [
    dict(key="card-and-board", name="Card and board games", line="Four games for a table, against the computers or with friends in an online room. Each has a new daily.",
         games=["14-points", "sheng-ji", "mahjong", "euchre"]),
    dict(key="other", name="Other games", line="Two one-player games. You play as animals in both.", games=["last-train", "angels-share"]),
]
GAMES = {
    "14-points": dict(cls="g-p14", who="1 to 4 players", name="14 Points", plain="14 Points", live="liveWin", daily="Today's deal",
        blurb="Make sets that add up to 14. Play the daily deal, the same shuffle for everyone, or open a room and send friends the link.",
        more='Make sets that add up to 14: one card from the field plus cards from your hand. The number on a card gets you to 14, and its suit is what it scores: spades 4, hearts 3, clubs 2, diamonds 1. Thank you <span lang="zh-Hans">小冰块</span> for teaching us.',
        facts=[("Players", "1 to 4, on one device or in an online room"), ("Language", ZH)],
        list=["A tutorial that takes two minutes", "A daily deal with the same shuffle for everyone, and a board for the day", "A ladder of three computer opponents", "Our old holiday cards as the card backs"],
        shot="A 14 Points table: cards on the field, the last set made, and four cards in hand."),
    "sheng-ji": dict(cls="g-sj", who="4 players, solo or online", name=SJ_NAME, plain="Sheng Ji", live="liveSj", daily="Today's puzzle",
        blurb="The trick-taking game also known as 80 points. Play the computers, try the daily puzzle, or open a room and send friends the link.",
        more="Two decks and two teams. The attackers need 80 points in tricks to take over as trump host. Win rounds to climb from 2 to ace, then host at ace and win that round to take the match.",
        facts=[("Players", "4 at the table: you, friends, and computers in the empty seats"), ("Language", ZH)],
        list=["Eight short lessons, then a coached hand", "A daily puzzle: one hand, one decision", "A ladder of four tables", "Online rooms, or passing one device around"],
        shot="A Sheng Ji trick in progress, with a hand of cards below the table."),
    "mahjong": dict(cls="g-mj", who="Solo, or online with friends", name='Mahjong <span lang="zh-Hans">麻将</span>', plain="Mahjong", live="liveMj", daily="Today's puzzle",
        blurb=MAHJONG_BLURB,
        more="Five kinds of mahjong at one table: riichi, race, Hong Kong, Chinese Official and Sichuan. Race is the easiest place to start, and riichi is the hardest.",
        facts=[("Players", "4 at the table: you, friends, and computers in the empty seats"), ("Length", "About 10 minutes for race, 30 for riichi"), ("Language", ZH)],
        list=["A tutorial if you've never played", "A daily puzzle with three hands", "A ladder of three tables", "Riichi by Tenhou rules, without red fives"],
        shot="A mahjong table late in a hand, with the discards laid out and a hand of tiles below."),
    "euchre": dict(cls="g-eu", who="4 players, solo or online", name='Euchre <span lang="zh-Hans">尤克牌</span>', plain="Euchre", live="liveEu", daily="Today's deal",
        blurb=EUCHRE_BLURB,
        more="Call trump and take at least three of the five tricks with your partner. Go alone and take all five for four points. Stick the dealer is on unless you turn it off.",
        facts=[("Players", "4 at the table: you, friends, and computers in the empty seats"), ("Language", ZH)],
        list=["Lessons from scratch, then a coached hand", "A daily deal of five hands, the same for everyone", "A ladder of three tables", "House rules you can switch on or off"],
        shot="A Euchre trick in progress, with two cards left in hand."),
    "last-train": dict(cls="g-lt", who="1 player, a story", name="Last train", plain="Last train", live=None, daily=None,
        blurb=TRAIN_BLURB,
        more="You're the rat with the timetable. A pigeon, a raccoon, a heron and a coyote each have their own stop and their own limit for how late they'll stay. How you treat them carries over to the next night.",
        facts=[("Players", "1"), ("Sound", "Play with it on"), ("Language", "English")],
        list=["Real New York lines, stops and overnight times", "Four nights, the last one to the airport", "Secrets that carry over to the next time you play"],
        shot="Rocco the raccoon asleep on the train while his alarm goes off, with three ways to answer."),
    "angels-share": dict(cls="g-as", who="1 player, a new run every time", name="Angels' share", plain="Angels' share", live=None, daily=None,
        blurb=ANGELS_BLURB,
        more="Pick four animals and go down through the cellars of three countries, with an angel at the bottom of each. Where everyone stands decides which skills work and who gets hit. It's hard, and you'll lose some.",
        facts=[("Players", "1"), ("Language", "English")],
        list=["Ten animals, each with two forms to grow into", "44 real wines", "A one-round puzzle for each grown form", "A wine bar for the animals who made it home"],
        shot="A fight in a Portuguese cellar: a rooster, a tin of sardines and a cloud of flies against a bear, a magpie, a terrier and a lamb."),
}
CATEGORY_OF = {g: cat["key"] for cat in CATEGORIES for g in cat["games"]}
for _cat in CATEGORIES:
    ROUTES["games-" + _cat["key"]] = (f'/games/{_cat["key"]}/', "games-" + _cat["key"])
    for _g in _cat["games"]:
        ROUTES["about-" + _g] = (f'/games/{_cat["key"]}/{_g}/', "about-" + _g)


def crumbs(c, here, *keys):
    """Where a page sits: Games / Card and board games /"""
    names = {"games": "Games", **{"games-" + x["key"]: x["name"] for x in CATEGORIES}}
    return ('<nav class="crumbs" aria-label="Breadcrumb"><ol>'
            + "".join(f'<li><a href="{c.link(k)}">{names[k]}</a></li>' for k in keys) + f'<li aria-current="page">{here}</li></ol></nav>')


def live_line(g):
    i = GAMES[g]["live"]
    return f'<p class="yday" id="{i}Row" hidden><span class="k">Yesterday</span> <span id="{i}"></span></p>' if i else ""


def play_links(c, g):
    x = GAMES[g]
    daily = f'<a class="quiet" href="{c.daily(g)}">{x["daily"]}</a>' if x["daily"] else ""
    return f'<a class="btn" href="{c.link(g)}">Play {x["plain"]}</a>{daily}'


def games(c):
    def card(cat):
        pics = "" if c.preview else ('<div class="pics" aria-hidden="true">' + "".join(
            f'<img src="/img/hub/{g}.webp" width="1200" height="800" alt="" decoding="async">' for g in cat["games"]) + '</div>')
        names = "".join(f'<li><a href="{c.link("about-" + g)}">{GAMES[g]["name"]}</a></li>' for g in cat["games"])
        return f"""
  <section class="game">
    {pics}
    <div class="body">
    <h2><a href="{c.link('games-' + cat['key'])}">{cat['name']}</a></h2>
    <p>{cat['line']}</p>
    <ul class="names">{names}</ul>
    <div class="acts"><a class="btn" href="{c.link('games-' + cat['key'])}">See {cat['name'].lower()}</a></div>
    </div>
  </section>"""
    return f"""
<div class="stack">
  <h1>Games</h1>
  <p class="lede">Once you own a website, apparently you have to put games on it.</p>
</div>
<div class="games">{"".join(card(x) for x in CATEGORIES)}
</div>
"""


def category_page(cat):
    def card(c, g, eager):
        x, about_link = GAMES[g], c.link("about-" + g)
        return f"""
  <div class="game {x['cls']}">
    {hub_art(c, g, eager=eager)}
    <div class="body">
    <div class="meta"><span class="eyebrow">{x['who']}</span>{dstate(g, 'daily: ', 'pill') if x['daily'] else ''}</div>
    <h2><a href="{about_link}">{x['name']}</a></h2>
    <p>{x['blurb']}</p>
    {live_line(g)}
    <div class="acts">{play_links(c, g)}<a class="quiet" href="{about_link}">About {x['plain']}</a></div>
    </div>
  </div>"""

    def render(c):
        live = any(GAMES[g]["live"] for g in cat["games"]) and not c.preview
        return f"""
{crumbs(c, cat['name'], 'games')}
<div class="stack">
  <h1>{cat['name']}</h1>
  <p class="lede">{cat['line']}</p>
</div>
<div class="games">{"".join(card(c, g, i < 2) for i, g in enumerate(cat['games']))}
</div>
{HUB_LIVE + DAILY_STATE if live else ""}
"""
    return render


def about_game(g):
    x = GAMES[g]
    cat = next(k for k in CATEGORIES if k["key"] == CATEGORY_OF[g])

    def render(c):
        facts = "".join(f"<div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in x["facts"])
        shot = "" if c.preview else (f'<figure class="shot"><img src="/img/play/{g}.webp" width="1200" height="750" alt="{e(x["shot"])}" '
                                     'loading="lazy" decoding="async"></figure>')
        rest = "".join(f'<li><a href="{c.link("about-" + o)}">{GAMES[o]["name"]}</a></li>' for o in cat["games"] if o != g)
        return f"""
{crumbs(c, x['plain'], 'games', 'games-' + cat['key'])}
<div class="game wide {x['cls']} lead">
  {hub_art(c, g, eager=True)}
  <div class="body">
    <div class="meta"><span class="eyebrow">{x['who']}</span>{dstate(g, 'daily: ', 'pill') if x['daily'] else ''}</div>
    <h1>{x['name']}</h1>
    <p>{x['more']}</p>
    {live_line(g)}
    <div class="acts">{play_links(c, g)}</div>
  </div>
</div>
<div class="gameinfo">
  <div>
    <h2>What's in it</h2>
    <ul>{"".join(f"<li>{i}</li>" for i in x["list"])}</ul>
    <dl>{facts}</dl>
  </div>
  {shot}
</div>
<div class="more"><h2>More games</h2><ul class="names">{rest}</ul></div>
{HUB_LIVE + DAILY_STATE if x["live"] and not c.preview else ""}
"""
    return render


def game_page(key, title, blurb):
    def render(c):
        return f"""
<div class="gamehead">
  <h1>{title}</h1>
  <p>{blurb}</p>
</div>
{c.embed(key, PAGES[key]['embed_title'])}
"""
    return render


def drink(c):
    return f"""
<div class="stack">
  <h1>Drink Diary</h1>
  <p class="lede">What Xingjia and I have been drinking, with notes and ratings from both of us.</p>
  {c.own_page('drink-diary')}
</div>
<div class="framed">{c.embed('drink-diary', 'The Drink Diary', tall=True)}</div>
"""


# Card scans and the About photo live in static/img (copied in from Wix, November 2026).
CARDS = "/img/cards/"
CARD_YEARS = [
    ("2026", "Machu Picchu", [("2026-front.webp", 720, 1000, (0, 0, 719, 999)), ("2026-back.webp", 720, 1000, (0, 0, 719, 999))]),
    ("2025", "Alhambra", [("2025-front.webp", 620, 838, (7, 0, 610, 837)), ("2025-back.webp", 624, 855, (12, 7, 615, 845))]),
    ("2024", "HD Museum", [("2024-front.webp", 593, 804, (17, 11, 576, 788)), ("2024-back.webp", 614, 806, (34, 12, 592, 789))]),
    ("2023", "Tokyo", [("2023-front.webp", 606, 798, (26, 10, 585, 787)), ("2023-back.webp", 594, 791, (21, 6, 580, 783))]),
    ("2022", "New Jersey", [("2022.webp", 1300, 831, (0, 0, 1299, 830))]),
    ("2021", "Harlem", [("2021.webp", 695, 884, (1, 0, 691, 880))]),
]
# Each scan is (file, width, height, card box). The scans are photos of the card on white paper,
# each with a different margin, so the box says where the card itself sits in the file: left,
# top, right, bottom, in the file's own pixels (the first and last column and row that are card
# rather than paper). The page shows only that box, so a front and its back come out the same
# shape and no white paper shows in the dark theme. The files are never cropped. For a new scan,
# measure the box in any image editor; (0, 0, width - 1, height - 1) shows the whole file.
# What the back of a card says, as text, for anyone who can't read it off the scan (a screen
# reader, a small phone, the dark theme). Keyed by year; shown under that year's pair as a closed
# "Read the back". The card's own wording and spelling, kept as printed. A list inside the list is
# lines that stay together (a recipe). The phone number and email on the cards are left out on
# purpose: they stay in the scan only.
CARD_BACKS = {
    "2026": [
        "This picture was taken at Machu Picchu, an Incan Citadel built on a mountain over 2 km high in Peru",
        "Hello- you are the recipient of our sixth annual holiday card!",
        "News: Xingjia and Bryan have both gotten new jobs this year!",
        "This year's cocktail comes from the same creator as last year's:",
        ["The Old Cuban:",
         "Materials: (a) fresh mint leaves; (b) 22.5ml fresh lime juice; (c) 30ml simple syrup; (d) 45ml AGED Cuban rum; (e) Angostura bitters; (f) 60ml Champagne, (g) mint sprig; (h) Coupe glass.",
         "Preparation: (i) muddle (a) thru (c) in a shaker; (ii) add rum, Angostura, and ice; (iii) shake well and strain into a glass; (iv) top with Champagne and garnish with mint; (v) enjoy!"],
        "Please continue to keep in touch with us about your lives as well.",
        "-- Bryan & Xingjia",
    ],
    "2025": [
        "This picture was taken at the Alhambra in Grenada, Spain, a stunning example of Islamic and Renaissance architecture.",
        "Hello- you are the recipient of our fifth annual holiday card!",
        "News: Dr. Xingjia Wang is now a Ph.D. in Statistics!",
        "As we continue drinking around the world, we share another cocktail we've loved this year:",
        ["Dreamy Dorini Smoking Martini:",
         "Materials: (a) 60 ml Vodka; (b) 15 ml Islay Whiskey; (c) A dash of Pernod; (d) Lemon peel; (e) Martini glass",
         "Preparation: (i) Stir (a) - (c) in a glass with ice; (ii) Strain and pour into glass; (iii) Express a lemon twist and garnish. (iv) enjoy!"],
        "Please continue to keep in touch with us about your lives as well.",
        "-- Bryan & Xingjia",
    ],
    "2024": [
        "This picture was taken in the Harley-Davidson Museum in Milwaukee, Wisconsin. Did you know that Harley-Davidson invented the first motorcycles?",
        "Hello- you are the recipient of my fourth annual holiday card!",
        'In addition to my regular travels, I have been enjoying beer, wine, spirits, and cocktails around the world! See below for a recipe from an "off the beaten path" cocktail I really enjoyed in Beijing and Tokyo.',
        "Please continue to keep in touch with me about your lives as well.",
        ["Kildalton Cross:",
         "Materials: (i) Your favorite Islay Whisky; (ii) Your favorite chocolate liqueur (i.e. Mozart or Godiva); (iii) Whipping Cream; (iv) Sherry/Grappa glass",
         "Preparation: (i) Stir 25ml of Whisky with 25 ml of chocolate liqueur in a glass with ice; (ii) strain and pour into your glass; (iii) float with 10ml of heavy cream using a bar spoon. (iv) enjoy! - Bryan"],
    ],
    "2023": [   # the card is set in capitals; here it is in sentence case
        "Howdy",
        "You are the recipient of my third annual holiday card!",
        "As my mailing list increases, I've decided to start doing a QR code sign up for the following year's card instead of hunting down recipients that move around every year. Please sign up so that we can stay in contact!",
        "This is a picture I had taken during my trip to Japan in May in front of a giant Unicorn Gundam statue. For those of you unfamiliar, Gundam assembly is like the Japanese equivalent of model train enthusiasts; I thought it would be a cute joke for my pun this year (I promise it's better than the one I was going to do about shitake mushrooms).",
        "Tell me about your adventures this past year!",
        "Wishing you a (Gun)dam good holidays,",
    ],
}


def card_back(year):
    """The closed "Read the back" under a year's pair, or nothing for a year with no text."""
    text = CARD_BACKS.get(year)
    if not text:
        return ""
    paras = "".join(f'<p>{"<br>".join(e(line) for line in (p if isinstance(p, list) else [p]))}</p>' for p in text)
    return f'<details class="back"><summary>Read the back</summary><div class="backtext">{paras}</div></details>'


CARD_SHAPE = (18, 25)   # the printed cards are all this shape (the six paired scans measure 0.718 to 0.721)
CARD_TRIM = 3           # pixels shaved inside the box, so no sliver of paper is left at an edge


def scan_box(w, h, box, paired):
    """The inline style that places a scan so only its card box shows (see .scan in CSS)."""
    x0, y0, x1, y1 = box
    bx, by = x0 + CARD_TRIM, y0 + CARD_TRIM
    bw, bh = x1 - x0 + 1 - 2 * CARD_TRIM, y1 - y0 + 1 - 2 * CARD_TRIM
    ar = f"{CARD_SHAPE[0]}/{CARD_SHAPE[1]}" if paired else f"{bw}/{bh}"
    return f"--ar:{ar};--w:{w / bw * 100:.3f}%;--x:{-bx / bw * 100:.3f}%;--y:{-by / bh * 100:.3f}%"
# The card list's year and whether it is taking names. These two are the only place to change
# when the year turns: the home page's dark block reads both. Add the new year at the top of
# CARD_YEARS and LIST_YEAR follows; set LIST_OPEN to False once the cards are out.
LIST_YEAR = CARD_YEARS[0][0]
LIST_OPEN = False
FIRST_CARD_YEAR = CARD_YEARS[-1][0]
HOME_PHOTO = "/img/home-photo.webp"


def cards(c):
    rows = []
    for year, where, imgs in CARD_YEARS:
        if imgs:
            if len(imgs) == 2:   # a front and a back, in that order
                back_alt = f"{where} holiday card, {year}, back" + (". The text is below." if year in CARD_BACKS else "")
                figs = "".join(c.slot("card", CARDS + n, back_alt if side == "Back" else f"{where} holiday card, {year}, front", side, w, h, scan=scan_box(w, h, box, True), rounded=True)
                               for (n, w, h, box), side in zip(imgs, ("Front", "Back")))
            else:
                figs = "".join(c.slot("card", CARDS + n, f"{where} holiday card, {year}", f"{where}, {year}", w, h, scan=scan_box(w, h, box, False)) for n, w, h, box in imgs)
            body = f'<div class="cardset"><div class="pair{" wide" if len(imgs) == 1 and imgs[0][1] > imgs[0][2] else ""}">{figs}</div>{card_back(year)}</div>'
        else:
            body = "<p>This year's card goes out before the year ends. It shows up here once it has landed in mailboxes.</p>"
        rows.append(f'<div class="year"><div><h3 class="when">{year}</h3><div class="where">{e(where)}</div></div>{body}</div>')
    return f"""
<div class="stack">
  <h1>Bryan &amp; Xingjia's Holiday Card</h1>
  <div class="row"><a class="btn ghost" href="#past-cards">See past cards</a>{c.own_page('cards')}</div>
</div>
<div class="framed">{c.embed('cards', 'Holiday card sign-up form', tall=True)}</div>
<div class="stack" style="margin-top:48px" id="past-cards">
  <h2>Past cards</h2>
  <p>Thank you Shannon for the digital holiday cards suggestion. I'm still finding the backs of the older cards, so some years only show the front.</p>
</div>
<div class="years">{''.join(rows)}</div>
"""


def about(c):
    return f"""
<div class="split">
  <div class="prose">
    <h1>About</h1>
    <p class="lede">Hi, I'm Bryan Zhang.</p>
    <p>Every year I send holiday cards to friends and family, and Xingjia has since joined in. This site started as the card sign-up. Then I added games, and then a drink diary. Nothing here is for sale.</p>
    <div class="row"><a class="btn" href="{c.link('cards')}">Get on the card list</a></div>
  </div>
  {c.slot('photo', HOME_PHOTO, 'A person in a pink hat and sunglasses standing in a field of pink flowers', '', 800, 1000, eager=True)}
</div>
"""


def privacy(c):
    return """
<div class="prose">
  <h1>Privacy policy</h1>
  <p class="lede">No accounts, no ads.</p>
  <p>This site exists so Xingjia and I can mail you a holiday card, and so you can play a few games.</p>
  <p><strong>What we collect:</strong> the name, mailing address, and optional email, phone and notes you enter on the card sign-up form.</p>
  <p><strong>What we use it for:</strong> mailing you a card, and checking once a year that your address is still right.</p>
  <p><strong>What stays on your device:</strong> the games keep your settings, card back, saved games, stats and daily results in your own browser. Once you've opened a game, your browser also keeps a copy so it works with no signal.</p>
  <p><strong>What the games send:</strong> nothing, unless you post a daily score or play in an online room. A score is the name you typed plus your result. Anyone can see the board, and I keep the scores. A room passes names and moves through a small relay I run at bryanzhang.pythonanywhere.com, and it is deleted after 12 hours. The relay does not save your IP address.</p>
  <p><strong>Who else sees a page load:</strong> the hosts (Render and PythonAnywhere) see your IP address, as with any website. The pages and games here load their font from this site, not from Google Fonts.</p>
  <p><strong>Want off the list, or want your info deleted?</strong> Use the personal link we sent you, or email <a href="mailto:bryanzhang314@gmail.com">bryanzhang314@gmail.com</a> and we'll take care of it.</p>
</div>
"""


PAGES = {
    "home": dict(title=SITE, desc="Bryan Zhang's site: a yearly holiday card, six games and a drink diary.", body=home),
    "games": dict(title="Games", desc="14 Points, Sheng Ji, Mahjong, Euchre, Last train and Angels' share, playable in the browser.", body=games),
    "14-points": dict(title="14 Points", desc="Make sets that add up to 14. Play today's deal, the same shuffle for everyone.", embed_title="14 Points"),
    "sheng-ji": dict(title="Sheng Ji 升级", desc="Sheng Ji (80 points) in the browser, in English or Chinese. Play solo or send a friend the link.", embed_title="Sheng Ji"),
    "mahjong": dict(title="Mahjong 麻将", desc="Five kinds of mahjong in the browser: riichi (Tenhou rules, no red fives), race, Hong Kong, Chinese Official and Sichuan. In English or Chinese. Play solo or send friends the link.", embed_title="Mahjong"),
    "euchre": dict(title="Euchre 尤克牌", desc="Euchre in the browser: call trump, take three of five, or go alone. Play solo against three computers, online with friends, or try the daily deal.", embed_title="Euchre"),
    "last-train": dict(title="Last train", desc="Four nights on the late subway, five New York animals, and one last train. Get your friends home.", embed_title="Last train"),
    "angels-share": dict(title="Angels' share", desc="Four animals go down three countries' wine cellars to win back what the angels drank.", embed_title="Angels' share"),
    "drink-diary": dict(title="Drink Diary", desc="What Bryan and Xingjia have been drinking, with notes and ratings.", body=drink),
    "cards": dict(title="Holiday Card", desc=f"Get on Bryan and Xingjia's holiday card list, and see every card since {FIRST_CARD_YEAR}.", body=cards),
    "about": dict(title="About", desc="Bryan Zhang's personal site: who runs it and why.", body=about),
    "privacy": dict(title="Privacy", desc="What this site collects and why. It's short.", body=privacy),
}
PAGES["14-points"]["body"] = game_page("14-points", "14 Points", "Make sets that add up to 14. Today's deal is the same shuffle for everyone.")
PAGES["sheng-ji"]["body"] = game_page("sheng-ji", 'Sheng Ji <span lang="zh-Hans">升级</span>', "80 points. Two to four players, or solo against the computers.")
PAGES["euchre"]["body"] = game_page("euchre", 'Euchre <span lang="zh-Hans">尤克牌</span>', "Standard American Euchre, stick the dealer on. Solo against the computers, or online with friends.")
PAGES["last-train"]["body"] = game_page("last-train", "Last train", "Four nights on the late subway. Get your friends home.")
PAGES["angels-share"]["body"] = game_page("angels-share", "Angels' share", "Four animals, three countries, and the wine the angels drank.")
PAGES["mahjong"]["body"] = game_page("mahjong", 'Mahjong <span lang="zh-Hans">麻将</span>', "Riichi (Tenhou rules, no red fives), race, Hong Kong, Chinese Official and Sichuan. Solo against the computers, or online with friends.")


for _cat in CATEGORIES:
    PAGES["games-" + _cat["key"]] = dict(title=_cat["name"], desc=_cat["line"], og="games", body=category_page(_cat))
    for _g in _cat["games"]:
        PAGES["about-" + _g] = dict(title="About " + PAGES[_g]["title"], desc=PAGES[_g]["desc"], og=_g, body=about_game(_g))


SKIP = '<a class="skip" href="#main">Skip to content</a>'


def header(c, current):
    def here(k):
        # a page under Games keeps Games marked: "true" there, "page" on the page itself
        if k == current:
            return ' aria-current="page"'
        return ' aria-current="true"' if k == "games" and current.startswith(("games-", "about-")) else ""
    items = "".join(
        f'<a href="{c.link(k)}"{here(k)} data-nav="{ROUTES[k][1]}">{label}</a>'
        for k, label in NAV)
    return (f'<header class="top"><div class="wrap"><a class="brand" href="{c.link("home")}">{e(SITE)}</a>'
            f'<nav class="nav" aria-label="Site">{items}</nav></div></header>')


def footer(c):
    return (f'<footer class="foot"><div class="wrap"><div class="links">'
            f'<span>Say hello: <a href="mailto:bryanzhang314@gmail.com">bryanzhang314@gmail.com</a></span>'
            f'<a href="{c.link("privacy")}">Privacy policy (it\'s short)</a></div>'
            f'{THEME_CONTROL}'
            f'<span>&copy; 2666 by {e(SITE)}</span></div></footer>{THEME_JS}')


# The body weight is fetched early, alongside the stylesheet that names it. (A font preload needs
# "crossorigin" even from the same site, or the browser fetches the file twice.)
FONTS = '<link rel="preload" href="/shared/fonts/poppins-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>'
PREVIEW_FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
                 '<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">')


def not_found(c):
    return f"""
<div class="prose">
  <h1>Nothing here.</h1>
  <p class="lede">That page doesn't exist, or it didn't survive the move off Wix.</p>
  <div class="row"><a class="btn" href="{c.link('home')}">Go home</a><a class="btn ghost" href="{c.link('games')}">Play a game</a></div>
</div>
"""


# The page a host serves for an address that isn't there (public/404.html). It is not in
# ROUTES or PAGES, so it stays out of the nav, the preview and the sitemap. Every address
# in it starts with "/", so it works at any depth.
OG_FILES = {"home": "home.jpg"}   # the home picture is photographs, so it is a JPEG; the rest are <page>.png

NOT_FOUND = dict(title="Not found", desc="That page doesn't exist.", body=not_found)


def real_page(key):
    c = Ctx(False)
    missing = key == "404"
    p = NOT_FOUND if missing else PAGES[key]
    full = p["title"] if key == "home" else f'{p["title"]} · {SITE}'
    if missing:
        share = '<meta name="robots" content="noindex">'
    else:
        path = ROUTES[key][0]
        og_img = f"{ORIGIN}/img/og/{OG_FILES.get(key, p.get("og", key) + ".png")}"
        og_alt = "Six of Bryan's holiday cards in a pile, beside the words: Holiday cards, six games and a drink diary" if key == "home" else f'{p["title"]}, on {SITE}'
        share = f"""<link rel="canonical" href="{ORIGIN}{path}">
<meta property="og:site_name" content="{e(SITE)}">
<meta property="og:title" content="{e(full)}">
<meta property="og:description" content="{e(p['desc'])}">
<meta property="og:type" content="website">
<meta property="og:url" content="{ORIGIN}{path}">
<meta property="og:image" content="{og_img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(og_alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{og_img}">"""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
{THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1">
{THEME_META}
<title>{e(full)}</title>
<meta name="description" content="{e(p['desc'])}">
{share}
{FAVICON_LINKS}
<link rel="apple-touch-icon" href="/img/icon-180.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="apple-mobile-web-app-title" content="Bryan's site">
{FONTS}
<link rel="stylesheet" href="/site.css">
</head>
<body{' class="home"' if key == "home" else ""}>
{SKIP}
{header(c, key)}
<main id="main" tabindex="-1">{p['body'](c) if key == "home" else f'<div class="wrap">{p["body"](c)}</div>'}</main>
{footer(c)}
</body>
</html>
"""


def redirect_page(to):
    return (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Moved</title>'
            f'<meta http-equiv="refresh" content="0; url={to}"><link rel="canonical" href="{ORIGIN}{to}"></head>'
            f'<body><p>This page moved to <a href="{to}">{to}</a>.</p></body></html>\n')


def redirect_page_qs(to):
    # Same shape as redirect_page, but a plain meta refresh drops the query
    # string, and invite links carry the room code in it (?room=XXXX). The
    # script runs first and carries the query (and hash) over; the refresh
    # is only the no-JavaScript fallback.
    return (f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Moved</title>'
            f'<meta http-equiv="refresh" content="0; url={to}"><link rel="canonical" href="{ORIGIN}{to}">'
            f'<script>location.replace("{to}" + location.search + location.hash);</script></head>'
            f'<body><p>This page moved to <a href="{to}">{to}</a>.</p></body></html>\n')


def build_site():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    with open(os.path.join(OUT, "site.css"), "w") as f:
        f.write(FONT_FACES + CSS.strip() + "\n")
    for key in PAGES:
        if key in GAME_FILES:
            continue  # the game's own file in static/ is the page
        d = os.path.join(OUT, ROUTES[key][0].strip("/"))
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w") as f:
            f.write(real_page(key))
    with open(os.path.join(OUT, "404.html"), "w") as f:
        f.write(real_page("404"))
    # the old Wix address for About
    os.makedirs(os.path.join(OUT, "about-1"))
    with open(os.path.join(OUT, "about-1", "index.html"), "w") as f:
        f.write(redirect_page("/about/"))
    # the old address for Mahjong (was Riichi Mahjong); invite links carry
    # the room code in the query, so this redirect preserves it
    os.makedirs(os.path.join(OUT, "riichi-mahjong"))
    with open(os.path.join(OUT, "riichi-mahjong", "index.html"), "w") as f:
        f.write(redirect_page_qs("/mahjong/"))
    # photos, card scans and link-preview images live in ./static and are copied as-is
    static = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
    if os.path.isdir(static):
        shutil.copytree(static, OUT, dirs_exist_ok=True)
    for game in SPLIT_GAMES:
        os.makedirs(os.path.join(OUT, game), exist_ok=True)
        with open(os.path.join(OUT, game, "index.html"), "w", encoding="utf-8") as f:
            f.write(split_page(game))


def build_preview():
    c = Ctx(True)
    sections = "".join(
        f'<section data-page="{ROUTES[k][1]}" hidden><div class="wrap">{PAGES[k]["body"](c)}</div></section>' for k in PAGES)
    js = """
const pages=[...document.querySelectorAll('section[data-page]')];
function show(){
  let name=location.hash.slice(1), target=null;
  if(name==='past-cards'){ name='cards'; target='past-cards'; }
  if(!pages.some(p=>p.dataset.page===name)) name='home';
  pages.forEach(p=>p.hidden=p.dataset.page!==name);
  document.querySelectorAll('[data-nav]').forEach(a=>{ if(a.dataset.nav===name) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
  if(target){ const el=document.getElementById(target); if(el) el.scrollIntoView(); } else window.scrollTo(0,0);
}
addEventListener('hashchange',show); show();
"""
    doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
{THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1">
{THEME_META}
<title>bryanzhang.fun rebuild preview</title>
<link rel="icon" href="{favicon_data()}">
{PREVIEW_FONTS}
<style>{CSS}
section[hidden]{{display:none}}
</style>
</head>
<body>
{SKIP}
{header(c, 'home')}
<main id="main" tabindex="-1">{sections}</main>
{footer(c)}
<script>{js}</script>
</body>
</html>
"""
    with open(PREVIEW, "w") as f:
        f.write(doc)


# ---------------------------------------------------------------------------
# Art: `python3 build.py art` renders the icon PNGs and the games-hub pictures
# into ./static/img with headless Chromium (pip install playwright; playwright
# install chromium). It is not part of the normal build. Run a normal build
# first, because it drives the pages in ./public.
#   icons: static/shared/icon-<game>.svg -> static/img/icon-<game>-{180,192,512}.png
#          and icon-<game>-maskable-512.png (the same drawing at 86% so it sits
#          inside the round mask's safe zone). The machine needs a CJK font for
#          the two Chinese characters (fc-list | grep -i cjk).
#   hub:   opens each game, builds the scene out of the game's own elements
#          (14 Points cardEl on its felt; a Sheng Ji trick drawn by renderFelt;
#          Mahjong tileEl on the club baize; Euchre's bowers and turned-up card
#          made by Sheng Ji's cardEl and backEl, see ART_PAGE) and saves a 375x250 crop at 3.2x,
#          i.e. 1200x800, as static/img/hub/<game>.webp. Needs Pillow for WebP.
#          It reaches into the games by name (cardEl, CARDS, R, G, renderFelt,
#          tileEl): if a game renames one, change it here.
ART_GAMES = ["14-points", "sheng-ji", "mahjong", "euchre", "last-train", "angels-share"]
# The page a game's hub picture is made on, when it is not the game's own. Euchre's table uses the same
# club baize and card faces as Sheng Ji (the Dec sketch), so its picture is built from Sheng Ji's cardEl
# and backEl: the same white faces, Georgia ranks and card back the game shows.
ART_PAGE = {"euchre": "sheng-ji"}
ART_QUALITY = {"angels-share": 50}   # all pen lines, so it is a big file at the usual 86
ART_BAIZE = "background:radial-gradient(at 50% 30%,#2f7350 0%,#1d4a33 100%);border:9px solid #6b4426;border-radius:22px;box-shadow:inset 0 0 0 2px #d9b76a;"
ART_STAGE = """(parent, cls, css)=>{
  document.querySelectorAll('.overlay').forEach(o=>o.classList.add('hidden'));
  document.querySelectorAll('.sh-menubtn,.sh-mark,.sh-moments,.sh-say,.sh-title').forEach(e=>e.style.display='none');
  const wood=document.createElement('div');
  wood.style.cssText='position:fixed;left:0;top:0;width:375px;height:250px;background:#6b4426;z-index:99998';
  document.body.appendChild(wood);
  const st=document.createElement('div'); st.id='hubStage'; if(cls) st.className=cls;
  st.style.cssText='position:fixed;left:0;top:0;width:375px;height:250px;box-sizing:border-box;margin:0;padding:0;z-index:99999;overflow:hidden;min-height:0;flex:none;'+(css||'');
  st.style.setProperty('box-shadow','inset 0 0 0 2px #d9b76a','important');
  (parent?document.querySelector(parent):document.body).appendChild(st);
  return st;
}"""
ART_SCENES = {
    # a 9 of spades and a 5 of hearts, the game's own cards with their point badges, on its felt
    "14-points": ("""()=>{
  const st=(%s)('#gameScreen .table-grid','felt','');
  const put=(c,l,t,r)=>{const e=cardEl(c);e.style.cssText+=';--w:74px;position:absolute;left:'+l+'px;top:'+t+'px;transform:rotate('+r+'deg);margin:0';st.appendChild(e);};
  put({id:-1,suit:'spades',value:9,pts:4,label:'9'},96,54,-14); put({id:-2,suit:'hearts',value:5,pts:3,label:'5'},176,44,9);
  const eq=document.createElement('div'); eq.textContent='= 14';
  eq.style.cssText='position:absolute;right:30px;bottom:22px;font:italic 700 34px Georgia,"Times New Roman",serif;color:#d9b76a;line-height:1';
  st.appendChild(eq);
}""" % ART_STAGE, 900, True),
    # the engine's current trick, drawn by the game's renderFelt: 5 of spades led, the big joker takes it
    "sheng-ji": ("""()=>{
  document.querySelectorAll('.overlay').forEach(o=>o.classList.add('hidden'));
  document.querySelectorAll('.sh-menubtn,.sh-mark,.sh-moments,.sh-say').forEach(e=>e.style.display='none');
  window.SH_PAUSED=true;
  const r=R(), me=G.viewer, find=(s,k)=>CARDS.find(c=>c.s===s&&c.r===k); G.dealing=false; G.feltMsg='';
  r.trick=[{seat:(me+1)%4,cards:[find('S',5)]},{seat:(me+2)%4,cards:[find('C',13)]},{seat:(me+3)%4,cards:[find('D',10)]},{seat:me,cards:[find('J',16)]}];
  document.documentElement.style.setProperty('--tw','52px');
  renderFelt();
  window.renderFelt=()=>{};   // the deal still running behind must not draw over the scene
  const felt=document.getElementById('felt');
  if(!felt.querySelector('.slot.p0.win')||felt.querySelectorAll('.slot .card').length!==4) throw new Error('the trick did not draw as expected');
  for(const e of felt.children) if(!e.classList.contains('slot')) e.style.display='none';
  const wood=document.createElement('div'); wood.id='hubStage';
  wood.style.cssText='position:fixed;left:0;top:0;width:375px;height:250px;background:#6b4426;z-index:99998'; document.body.appendChild(wood);
  felt.style.cssText+=';position:fixed;left:0;top:0;width:375px;box-sizing:border-box;margin:0;z-index:99999;transform:none;min-height:0;max-height:none';
  felt.style.setProperty('height','250px','important'); felt.style.setProperty('box-shadow','inset 0 0 0 2px #d9b76a','important');
  for(const s of felt.querySelectorAll('.slot')){ if(s.classList.contains('p2')) s.style.top='12px'; if(s.classList.contains('p0')) s.style.bottom='12px'; if(s.classList.contains('p1')) s.style.right='58px'; if(s.classList.contains('p3')) s.style.left='58px'; }
}""", 375, True),
    # winds and dragons and one tile face down, the game's own tiles
    "mahjong": ("""()=>{
  const st=(%s)(null,'',%r+'display:flex;align-items:center;justify-content:center;gap:5px');
  [27,28,33,32,null].forEach((k)=>{const e=tileEl(k);e.style.setProperty('--tw','52px');if(k==null){e.style.marginLeft='12px';e.style.transform='translateY(-10px)';}st.appendChild(e);});
}""" % (ART_STAGE, ART_BAIZE), 900, False),
    # the two bowers crossed, and the ace of hearts turned up on the kitty (three cards face down under it)
    "euchre": ("""()=>{
  window.SH_PAUSED=true;
  const st=(%s)(null,'',%r);
  const find=(s,k)=>CARDS.find(c=>c.s===s&&c.r===k);
  const put=(e,l,t,r)=>{e.style.cssText+=';--w:76px;position:absolute;left:'+l+'px;top:'+t+'px;transform:rotate('+r+'deg);margin:0';st.appendChild(e);};
  put(cardEl(find('S',11),{plain:true,noTrump:true}),58,62,-13);
  put(cardEl(find('C',11),{plain:true,noTrump:true}),112,52,9);
  [0,1,2].forEach(i=>put(backEl(),236+i*3,70-i*3,0));
  put(cardEl(find('H',14),{plain:true,noTrump:true}),222,58,-4);
  if(st.querySelectorAll('.card').length!==6||st.querySelector('.pts,.trump')) throw new Error('the euchre scene did not draw as expected');
}""" % (ART_STAGE, ART_BAIZE), 375, True),
    # the game's own title picture, cropped to the doors
    "last-train": ("""()=>{
  const st=document.createElement('div'); st.id='hubStage';
  st.style.cssText='position:fixed;left:0;top:0;width:375px;height:250px;z-index:99999;overflow:hidden';
  st.innerHTML=SCENES.scene('title',{here:NITE.ALL,night:1}).replace('viewBox="0 0 640 300"','viewBox="95 0 450 300" style="display:block;width:375px;height:250px"');
  document.body.appendChild(st);
  if(!st.querySelector('svg')) throw new Error('the title picture did not draw as expected');
}""", 900, False),
    # the game's own title picture, cropped to the four animals
    "angels-share": ("""()=>{
  const st=document.createElement('div'); st.id='hubStage';
  st.style.cssText='position:fixed;left:0;top:0;width:375px;height:250px;z-index:99999;overflow:hidden;background:#efe2c3';
  st.innerHTML=ART.title(); document.body.appendChild(st);
  const v=st.querySelector('svg'); if(!v) throw new Error('the title picture did not draw as expected');
  const b=v.viewBox.baseVal, w=b.height*1.5; v.setAttribute('viewBox',`${b.x+(b.width-w)/2} ${b.y} ${w} ${b.height}`);
  v.style.cssText='display:block;width:375px;height:250px;max-width:none;max-height:none;margin:0';
}""", 900, False),
}


# Share images: the ten link-preview pictures, static/img/og/<page>.png, 1200x630. Each is a
# small page (OG_PAGE) drawn with the site's own stylesheet, so the colours and Poppins are the
# site's, and photographed by the art step. The four game cards carry that game's hub picture.
# (title, line under it); a "\n" in a title is a line break.
OG_CARDS = {
    "home": ("Holiday cards, six games and a drink diary", "bryanzhang.fun"),
    "games": ("Games", "Cards, tiles, a subway and a wine cellar"),
    "14-points": ("14 Points", "Play today's deal. Same shuffle for everyone."),
    "sheng-ji": ("Sheng Ji ·\n80 points", "Play solo, or send a friend the link."),
    "mahjong": ("Mahjong ·\nfive games", "Play solo, or send friends the link."),
    "euchre": ("Euchre", "Call trump, take three of five, or go alone."),
    "last-train": ("Last train", "Get your friends home."),
    "angels-share": ("Angels' share", "Win the wine back."),
    "drink-diary": ("Drink Diary", "What we've been drinking"),
    "cards": ("Holiday Card", "Get on the list"),
    "about": ("About", "One website, and a holiday card habit"),
    "privacy": ("Privacy", "It's short"),
}
OG_COLOURS = 96   # palette size for the three cards with a picture
OG_CSS = """
html,body{width:1200px;height:630px;overflow:hidden}
body{background:var(--blush);font-family:var(--body)}
.og{position:absolute;inset:60px;background:var(--paper);border:4px solid var(--ink);border-radius:30px;padding:52px 56px 44px;display:flex;gap:44px}
.og .txt{flex:1;min-width:0;display:flex;flex-direction:column}
.og h1{font-size:104px;line-height:1.08;letter-spacing:-.02em;font-weight:600;white-space:pre-line;text-wrap:initial}
.og.long h1{font-size:80px}
.og.pic h1{font-size:68px}
.og .sub{margin-top:auto;font-size:38px;line-height:1.25;color:var(--ink);max-width:none}
.og.pic .sub{font-size:32px}
.og .site{margin-top:12px;font-size:26px;font-weight:600;color:var(--olive)}
.og img{align-self:center;width:456px;height:304px;border-radius:20px;flex:none}
"""


OG_HOME_CSS = """
.ogh{position:absolute;inset:0;overflow:hidden}
.ogh img{position:absolute;height:auto;filter:drop-shadow(0 8px 10px rgba(46,30,24,.38))}
.ogh .rail{position:absolute;left:0;right:0;bottom:0;height:26px;background:#6B4226}
.ogh .txt{position:absolute;left:56px;top:0;bottom:26px;width:410px;display:flex;flex-direction:column;justify-content:center;gap:28px}
.ogh h1{font-size:58px;line-height:1.02;letter-spacing:-.04em;font-weight:600}
.ogh p{font-size:30px;font-weight:500}
"""


def og_page(key, picture=""):
    """The page behind one share image. `picture` is a data address for a game's hub picture."""
    title, sub = OG_CARDS[key]
    if key == "home":   # the pile of holiday cards, as on the page itself
        spots = {"2022": (500, 20, 400, -6), "2021": (945, -20, 235, 7), "2023": (748, 120, 235, 3), "2025": (490, 285, 250, -8), "2024": (945, 290, 240, 7), "2026": (690, 215, 300, -2)}
        pile = "".join(f'<img src="/img/home/card-{y}.webp" alt="" style="left:{l}px;top:{t}px;width:{w}px;transform:rotate({a}deg)">' for y, (l, t, w, a) in spots.items())
        return (f'<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><link rel="stylesheet" href="/site.css">'
                f'<style>{OG_CSS}{OG_HOME_CSS}</style></head><body><div class="ogh">{pile}<div class="rail"></div><div class="txt"><h1>{e(title)}</h1><p>{e(sub)}</p></div></div></body></html>')
    cls = "og" + (" pic" if picture else " long" if len(title) > 12 else "")
    pic = f'<img src="{picture}" alt="">' if picture else ""
    return (f'<!DOCTYPE html><html lang="en" data-theme="light"><head><meta charset="utf-8"><link rel="stylesheet" href="/site.css">'
            f'<style>{OG_CSS}</style></head><body><div class="{cls}"><div class="txt"><h1>{e(title)}</h1>'
            f'<p class="sub">{e(sub)}</p><p class="site">{e(SITE)}</p></div>{pic}</div></body></html>')


def build_art(only_og=False):
    import asyncio, base64, functools, http.server, io, threading
    from playwright.async_api import async_playwright
    from PIL import Image
    here = os.path.dirname(os.path.abspath(__file__))
    img = os.path.join(here, "static", "img")
    os.makedirs(os.path.join(img, "hub"), exist_ok=True)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=OUT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}"

    async def run():
        async with async_playwright() as pw:
            b = await pw.chromium.launch()
            for g in ([] if only_og else ART_GAMES):
                with open(os.path.join(here, "static", "shared", f"icon-{g}.svg")) as f:
                    svg = f.read()
                for size, scale, name in [(180, 1, f"icon-{g}-180.png"), (192, 1, f"icon-{g}-192.png"), (512, 1, f"icon-{g}-512.png"), (512, .86, f"icon-{g}-maskable-512.png")]:
                    p = await b.new_page(viewport={"width": size, "height": size})
                    await p.set_content(f'<!doctype html><html lang="zh-Hans"><body style="margin:0;background:#f3c6cf;width:{size}px;height:{size}px;overflow:hidden">'
                                        f'<div style="width:{size}px;height:{size}px;transform:scale({scale})">{svg.replace("<svg ", f"<svg width={size} height={size} style=display:block ", 1)}</div></body></html>')
                    await p.evaluate("document.fonts.ready.then(()=>1)")
                    await p.screenshot(path=os.path.join(img, name), clip={"x": 0, "y": 0, "width": size, "height": size})
                    await p.close()
                js, width, play = ART_SCENES[g]
                ctx = await b.new_context(viewport={"width": width, "height": 800}, device_scale_factor=3.2, color_scheme="light", reduced_motion="reduce")
                await ctx.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
                await ctx.add_init_script('try{localStorage.setItem("sh-theme","light");localStorage.setItem("sh-sj-v1",\'{"played":true}\')}catch(e){}')
                p = await ctx.new_page()
                await p.goto(f"{base}/{ART_PAGE.get(g, g)}/")
                await p.wait_for_timeout(900)
                if play:
                    await p.click("[data-act=play]")
                    await p.wait_for_timeout(1500)
                await p.evaluate(js)
                await p.wait_for_timeout(300)
                shot = Image.open(io.BytesIO(await p.screenshot(clip={"x": 0, "y": 0, "width": 375, "height": 250}))).convert("RGB")
                assert shot.size == (1200, 800), shot.size
                shot.save(os.path.join(img, "hub", f"{g}.webp"), "WEBP", quality=ART_QUALITY.get(g, 86), method=6)
                await ctx.close()
                print("art:", g)
            # the share images, after the hub pictures because the game cards use them
            os.makedirs(os.path.join(img, "og"), exist_ok=True)
            ctx = await b.new_context(viewport={"width": 1200, "height": 630}, device_scale_factor=1, color_scheme="light")
            await ctx.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
            for key in OG_CARDS:
                picture = ""
                if key in ART_GAMES:
                    with open(os.path.join(img, "hub", f"{key}.webp"), "rb") as f:
                        picture = "data:image/webp;base64," + base64.b64encode(f.read()).decode()
                doc = og_page(key, picture)
                p = await ctx.new_page()
                async def serve(route, doc=doc):
                    await route.fulfill(content_type="text/html; charset=utf-8", body=doc)
                await p.route("**/__og", lambda route: serve(route))
                await p.goto(f"{base}/__og")
                await p.evaluate("document.fonts.ready.then(()=>Promise.all([...document.images].map(i=>i.decode())))")
                if await p.evaluate("(()=>{const o=document.querySelector('.og')||document.querySelector('.ogh .txt');return o.scrollWidth>o.clientWidth||o.scrollHeight>o.clientHeight})()"):
                    raise SystemExit(f"share image {key}: the words don't fit; shorten OG_CARDS or change OG_CSS")
                shot = Image.open(io.BytesIO(await p.screenshot(clip={"x": 0, "y": 0, "width": 1200, "height": 630}))).convert("RGB")
                if key in OG_FILES:
                    out = os.path.join(img, "og", OG_FILES[key])
                    shot.save(out, "JPEG", quality=84, optimize=True, progressive=True)
                    print("art: og", key, os.path.getsize(out), "bytes")
                    await p.close()
                    continue
                # a fixed palette keeps the file small (a card with a picture would be about 300 KB otherwise)
                shot = shot.quantize(colors=OG_COLOURS if picture else 32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
                out = os.path.join(img, "og", f"{key}.png")
                shot.save(out, "PNG", optimize=True)
                print("art: og", key, os.path.getsize(out), "bytes,", await p.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily.split(',')[0]+' '+(document.fonts.check('600 20px Poppins')?'ready':'NOT LOADED')"))
                await p.close()
            await ctx.close()
            await b.close()
    asyncio.run(run())
    srv.shutdown()
    print("icons, hub pictures and share images written to static/img; run `python3 build.py` to copy them into public/")


if __name__ == "__main__":
    if sys.argv[1:] in (["art"], ["art", "og"]):   # "art og" makes only the share images
        build_art(only_og=sys.argv[1:] == ["art", "og"])
        sys.exit(0)
    build_site()
    build_preview()
    n = sum(len(fs) for _, _, fs in os.walk(OUT))
    print(f"site: {n} files in {OUT}\npreview: {PREVIEW} ({os.path.getsize(PREVIEW)} bytes)")
