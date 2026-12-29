# bryanzhang.fun

Plain static site. `python3 build.py` writes `public/` (the site) and `preview.html`.
Edit copy and pages in `build.py`; never edit `public/` by hand.

## Hosting (Render static site)
- Build command: leave empty
- Publish directory: `public`
- Auto-deploy: on push to main

`public/` is committed, so the host serves it as-is. Run `python3 build.py` before
committing any change to `build.py` or `static/`.

## Images
Card scans (`static/img/cards/`) and the About photo (`static/img/home-photo.webp`)
live in this repo. Nothing on the site loads from Wix. To add a year's card, drop
the scan in `static/img/cards/` and add it to `CARD_YEARS` in `build.py`, with its size and
its card box (where the card sits inside the scan; the page shows only that, so fronts and backs
line up and no white paper shows). What a back says goes in `CARD_BACKS` beside it, as text, and
appears under the pair as a closed "Read the back". Leave phone numbers and email out of it.
The first entry in `CARD_YEARS` is the year the home page names ("Get on the 2026 card list").
Set `LIST_OPEN = False` beside it once the cards are out: the home page then says so, and the button
asks for next year's list.

The pile on the home page uses its own cut-out copies, `static/img/home/`. After adding a card, run
`python3 tools/home_art.py` (it needs Pillow, numpy and scipy), then give the card a line in `HOME_PILE`
and its size in `HOME_SIZES`, both in `build.py`. The same command makes the four table games' cut-outs
from the hub pictures, so run it again when those change.

The site's icon is `static/favicon.svg`, with `static/favicon.ico` (16, 32 and 48px, made
from the SVG) for anything that asks for `/favicon.ico`. The link-preview pictures are
`static/img/og/<page>.png`, 1200x630, made by the art step (see "Art"). `public/404.html` is the page for an address that
isn't there; it is built like the others but is not in the nav.

## Fonts
Poppins is served from this site, not from Google Fonts. `static/shared/fonts/` holds the
latin subset as woff2, weights 400 to 900 and italics at 400 and 500 (Last train's gold lines), from the npm package `@fontsource/poppins`
(5.3.0), with its licence (`OFL.txt`). The site pages use 400, 500 and 600: the
`@font-face` rules are `FONT_FACES` in `build.py`, written at the top of `site.css`, and
every page preloads the 400 file. 14 Points and Sheng Ji link
`/shared/fonts/poppins.css`, which lists all of them. Mahjong carries its own font
inside its file. Only `preview.html` still asks Google Fonts, because it can't load files.
To add a weight or a subset, copy the file from the package and add a rule in both places.

## Games

`/games/` has a card for each category. Each category has a page (`/games/card-and-board/`, `/games/other/`), and each
game has a page under it, such as `/games/other/last-train/`, that says what it is and has the button to play. The
games themselves stay at `/<game>/`, so old links, room invites and saved games keep working. It all comes from
`CATEGORIES` and `GAMES` in `build.py`. A new page's address also goes in `PAGES` in `static/sw.js`, and a game's picture
in play is `static/img/play/<game>.webp`, 1200x750 (a screenshot, made by hand).
14 Points, Sheng Ji, Mahjong and Euchre are single files: `static/14-points/index.html`,
`static/sheng-ji/index.html`, `static/mahjong/index.html` and `static/euchre/index.html`. These are now the copies to edit.
Euchre (Dec 2026) never had a PythonAnywhere copy. The older
copies on PythonAnywhere are no longer what the site serves.

### Last train
A one-player story game, not a card game, so it doesn't use the shared shell: it has its own title
screen, menus and saves (`lasttrain-four-v1`, `lasttrain-known-v1`, `lasttrain-sound`). It follows the
site's light or dark setting on its title, Friends and Rules pages; the story itself is always dark.

The copy to edit is `games/last-train/`, as separate files. `python3 build.py` puts them into one page
at `public/last-train/index.html`; there is no `static/last-train/`.

- `engine.js` rules and most of the words, `story.js` how the story is told, `ui.js` the screens,
  `scenes.js`, `party.js` and `art.js` the drawings (all SVG made in code), `sound.js` the sound (all
  made in code), `notes.js` the Friends and Rules pages, `net.js` and `netdata.js` the subway.
- `bots.js` and `tools/` are for testing and aren't on the site. `cd games/last-train/tools && npm install`,
  then `node play.js` plays it at random, `node text.js` checks the words, and `node phrases.js` checks
  that every highlighted phrase still exists (it prints how many, and any it can't find).
- It's a fan project with no connection to the MTA. Keep our own map and the square letter tiles: the
  MTA's map, logo and round route symbols are licensed.

### Angels' share
A one-player run-based game (a roguelike), also without the shared shell: it has its own title screen, menus
and saves (every key starts `angels-share-`). It follows the site's light or dark setting. English only.

The copy to edit is `games/angels-share/`, as separate files, put into one page by `python3 build.py` the same
way as Last train.

- `engine.js` the rules, creatures, skills and things to find; `ui.js` the screens; `bar.js` the wine bar;
  `puzzles.js` the one-round puzzles; `talk.js` what everyone says; `notes.js` the rules, tips, wines, characters' lines and About page;
  `sprites.js`, `looks.js` and `wines.js` the drawings (SVG made in code); `sound.js` and `cries.js` the music,
  sounds and animal calls (made in code).
- `<html data-site>` in its `index.html` hides the buttons meant for testers (feedback, unlock everything).
- Tests aren't on the site. `cd games/angels-share/tests && npm install`, then `npm run screens` first (it saves what `rounds` uses), then `npm run paths`, `grown`, `load`,
  `rounds`, `lesson`, `starter`, `book`, `wine`, `press`, `motion`, `puzzles`, `talk`, `last`. `bots.js` plays whole runs, for balance.
- Its fonts are Grenze Gotisch and Vollkorn (npm `@fontsource-variable`, 6.0.0), in `static/shared/fonts/` with
  their licences and listed in `angels-share.css`.
- The wines are real; no producer is named and no label is copied. Keep it that way.

### The shared game shell
`static/shared/shell.js` and `shell.css` give the four card and board games the same title
screen, in-game menu, table moments, seat faces, icons and buttons. Each game
file ends with a small `window.SHELL_CFG` block that tells the shell which of
the game's own buttons and elements to use. The shell only clicks and reads
those, so a game still works if the shell fails to load. It also moves cards
and tiles between redraws, adds the landing sounds, runs the opponent ladder
and stats sheet (kept on the device under `sh-<game>-v1`), and handles
swipe-to-play. The
`*.webmanifest` files there let each game be added to a phone's home screen.

The title screen is the same in every game: "all games", a settings gear and
the language switch across the top; the game's art and name; one big button; five
rows (set up game, multiplayer, tutorial, ladder, the daily); and how to play and
stats at the bottom. The big button is quick start: one tap deals the setup last
played. With a saved game it reads "resume" and "new game" sits under it (two taps,
the first says what is replaced). Quick start is never a ladder game: those start
from the ladder sheet, which lists the rungs and has a switch per variant when the
game gives `ladder.groups()`. The `SHELL_CFG` keys behind it, all optional:

- `quick:{ sub, go, warn }` — the line under quick start, what it does, and what
  "new game" says before it replaces a save. Without it: `play()` and `playSub`.
- `resume`, `daily` — a selector of the game's own button (its two lines are read
  from it), or a function returning `{ label, sub, go }` or `null`.
- `setupGame`, `multi`, `settings` — functions that draw that screen on the game's
  setup section. Without them: the setup section as it is, `online`/`onlineAt`
  pressed or scrolled to for multiplayer, `settingsAt` scrolled to for the gear.
- `tutorial`, `howTo` — a selector or a function. Without them: `first.btn` and
  `learn`. The tutorial row says "new here?" until it is opened once or the game's
  own first-visit prompt (`first.wrap`) is answered.
- `atHome()` — true when the setup section is back at its first step. A step
  opened from the title (a daily, rooms) then closes back to the title.
- `resetSetup()` — called by "menu" on the setup section, before the title returns.
- `skipTitle()` — true when the page should open on the setup section (an invite
  link). Without it: any `?room` or `?daily` address.
- `ladder.unit` — the word for a rung on the ladder row ("table 2 of 3").

One of the game's `.overlay` elements opened from the title sits over it and closes
back to it. `SHELL.title()` returns to the title from the setup section.

Things the shell does on its own, and the optional `SHELL_CFG` keys that change
them (a game that sets none of these keeps working):

- **Your turn.** After four seconds or more of someone else's turn, a two-note
  chime (if the game's sound is on), one buzz, and a marker in the tab title
  while the tab is hidden. The shell reads the turn from each game's own markup
  (`TURN` in `shell.js`); `myTurn:() => boolean` replaces that.
- **Menu.** Opening the menu calls `pause(true)` and closing it calls
  `pause(false)`. Return `false` from `pause(true)` when the table can't stop
  (a room). With no hook, or a `false`, the menu says the table keeps going.
- **Landing snap.** Off for Mahjong, which knocks for its own tiles; on for the
  other two. `landSound:true` / `landSound:false` overrides.
- **Score count-up.** A `score` element whose one number changes counts to the
  new value over half a second. Off for 14 Points, which counts its own;
  `countUp:true` / `countUp:false` overrides. Skipped under reduced motion.
- **Daily countdown.** When `dailyDone()` is true the daily button adds the time
  to local midnight.

- **Ladder names.** When every rung name starts with the same words and
  ` · ` (Mahjong's "riichi · Bo's table"), the title and the stats sheet say
  the shared part once, beside "ladder", and the chips carry the rest.
- **Every ladder in the stats sheet.** A game whose `ladder.rungs` changes
  (Mahjong, by variant) can add `ladder.groups:() => [{label, rungs:[{d, name}]}]`
  listing all of them. The stats sheet then adds one line per group with a mark
  per rung and how many are beaten. Without the hook the sheet is as before.

What a game can ask the shell for, through `window.SHELL` (always guard the
call: `window.SHELL && SHELL.qr(...)`):

- `SHELL.qr(text, sizePx)` returns an `<svg>` holding a QR code for `text`
  (ink on paper with a quiet zone, `role="img"` and a label), or `null` when
  the text is over 213 bytes. Byte mode, error correction M, versions 1 to 10,
  written in `shell.js` with no library. `SHELL.qrMatrix(text, mask)` returns
  the bare modules for tests.
- `SHELL.options()` leaves the title for the game's setup screen, as the
  title's "options" button does. Returns `false` during a game.

### Light and dark ("olive night")
One setting for the games and the site pages.

- **The setting** is the `localStorage` key `sh-theme`: `"auto"` (also when
  missing), `"light"` or `"dark"`. On auto the device decides.
- **The theme in force** is on the root element:
  `document.documentElement.dataset.theme` is `"dark"` or `"light"`. Every dark
  style, in every file, is scoped under `html[data-theme="dark"]`. No stylesheet
  uses a `prefers-color-scheme` media query.
- **Before first paint** each page runs the same one-line inline script, first in
  `<head>` after the charset. For the site pages it is `THEME_HEAD` in
  `build.py`; each game file carries its own copy. Keep them identical. A page
  without it still gets the theme from `shell.js`, a moment later.
- **Changing it:** write `sh-theme`, set the dataset by the same rule, set
  `<meta name="theme-color">` (`#23281A` dark, `#F3C6CF` light) and
  `<meta name="color-scheme">`, then `window.dispatchEvent(new Event("sh-theme"))`.
  `SHELL.setTheme("auto" | "light" | "dark")` does all of that in a game;
  `SHELL.theme()` returns the setting. The site's control is in the footer
  (`THEME_CONTROL` and `THEME_JS` in `build.py`).
- **Who listens:** `shell.js` and the footer script both follow the `sh-theme`
  event, a change made in another tab, and the device while the setting is auto.
- **Colours:** ground `#23281A`, panels `#343B27`, text `#F9DDE3`, secondary
  text `#D9C3C8`, lines `#4A5238`, main button `#F3C6CF` with `#23281A` text and
  a `#B98894` edge, gold `#D9B76A`. The shell's are at the end of `shell.css`,
  the site's at the end of `CSS` in `build.py`. Baize, card faces, tiles,
  photos and QR codes keep their light-theme colours; the two framed pages
  (card sign-up, Drink Diary) are other sites and stay light.
- **A colour per game** on the title screen (main button, the "next" ladder
  mark, the "new today" pill): 14 Points gilt `#76541D`, Sheng Ji red `#A3322A`,
  Mahjong jade `#2C5C3B`, Euchre bower navy `#2F4B7C`, set as `--sh-acc` on `body.sh-p14` / `.sh-sj` /
  `.sh-mj` in `shell.css`. In the dark theme the main button is pink for all
  three and only the ladder mark keeps the colour.
- **Euchre's colour** on the site is one constant, `EUCHRE_ACCENT` in `build.py`;
  the hub card's button edge and its dark-theme label tint are worked out from
  it. Its icon is `static/shared/icon-euchre.svg` (two crossed bowers). To
  change the look: edit the constant, replace the SVG, run `python3 build.py art`
  and `python3 build.py`. The game file sets its own title accent.

### Art: icons, the hub pictures and the share images
`python3 build.py art` makes these again (it needs Playwright with Chromium,
Pillow, and a CJK font on the machine; run a normal build first, and one after).

- **Icons.** The drawings are `static/shared/icon-<game>.svg` (512 box, pink
  ground, text set in fonts the device has). The command renders each to
  `static/img/icon-<game>-180.png`, `-192.png`, `-512.png`, and
  `icon-<game>-maskable-512.png`, which is the same drawing at 86% so nothing is
  cut by a round mask. The webmanifests list the SVG, the 192, the 512 and the
  maskable one; each game's `apple-touch-icon` is its 180.
- **Hub groups.** The games page and the home page both split the games into "Card and board games" and
  "Other games". A game alone in its group gets one card across (`.game.wide`).
- **Hub pictures.** `static/img/hub/<game>.webp`, 1200x800. The command opens
  each game page and builds the scene from the game's own elements, so the
  pictures change when the cards or tiles do: 14 Points `cardEl` cards on its
  felt, a Sheng Ji trick drawn by the game's `renderFelt`, Mahjong `tileEl`
  tiles on the club baize, and Euchre's two bowers beside the ace of hearts
  turned up on the kitty, made with Sheng Ji's `cardEl` and `backEl` on the
  Sheng Ji page (Euchre uses the same card faces; `ART_PAGE` says which page a
  game's picture is made on). It screenshots a 375x250 box at 3.2x. The scenes are
  `ART_SCENES` in `build.py`; the alt text is `HUB_ART`.
- **Share images.** `static/img/og/<page>.png`, the eleven link-preview pictures,
  1200x630. Each is a small page drawn with the site's own `site.css` (its
  colours, its Poppins) and photographed. The words are `OG_CARDS` in
  `build.py` and the layout is `OG_CSS`; the six game cards carry that game's
  hub picture, so they are made after it. They are saved with a small fixed
  palette (32 colours, 96 with a picture). The home page's is the pile of holiday
  cards, so it is a JPEG, `home.jpg` (`OG_FILES`). The command
  stops if a card's words don't fit. `python3 build.py art og` makes only these.

### Offline copy (`static/sw.js`)
`shell.js` registers `/sw.js` on https. It is network first, so a deploy shows
up on the next load; with no signal the last copy that loaded is served. It
keeps only the six game pages, `/games/` and the pages under it, `site.css`, the files in `/shared/`,
the hub's six pictures, the home page's pictures and the font files in `/shared/fonts/`. Each page is kept once under its path, whatever
the query string, so room links don't add entries. Nothing from another site
is kept: calls to the relay always go to the network. To try it on your own
machine, serve `public/` on localhost and open a game with `?sw=1`.

## What still lives elsewhere
- Card sign-up form, and the online-room relay all four games share (`/sj`): bryanzhang.pythonanywhere.com
- Drink Diary: beverage-journal.onrender.com

## Daily boards and the home page's live lines
- `server/shengji_relay.py` is the file that runs on PythonAnywhere at `/sj`. It
  passes messages for online rooms and keeps the four daily boards
  (`/sj/board/post`, `/sj/board/top`). This repo holds the copy to edit;
  nothing deploys it automatically (see "Deploying the relay").
- The boards. Every call names its board with `g`, one of four game tags:
  `14p` (14 Points, score is the game's points, 0 to 999), `sj` (the Sheng Ji
  daily puzzle, 1 solved or 0) and `mj` (the Mahjong daily, hands right out of
  three, 0 to 3) and `eu` (the Euchre daily, your team's points over five
  hands, 0 to 20). The same tags mark which game a room is for.
  - `GET /sj/board/top?g=<tag>&day=<n>` returns
    `{"rows":[{"name","score","won","steals","streak"}]}`, at most 50, already
    in order: score, then streak, then who posted first.
  - `POST /sj/board/post` takes `g`, `day` (days since 2025-01-01 on the
    phone's calendar; the server allows one day either side of its own),
    `score` and `name` (20 characters at most), and optionally `won` (true or
    false), `steals` (0 to 99, 14 Points only) and `streak` (the player's
    current daily streak). A streak larger than the number of days since
    2025-01-01 is cut to that number. The answer is the same rows plus `new`
    and the `score` that stands.
  - The first post for a name on a board on a day stands. A new row's answer
    also carries `edit`, a token for the phone that made it. Sending that
    `edit` back with a later post for the same `g`, `day` and `name` replaces
    the row's score, streak, `won` and `steals` (the answer has
    `"updated":true`); the row keeps its place in the posting order. A missing
    or wrong token changes nothing and is answered as a second post always
    was. Only a hash of the token is stored. Rows made before this change have
    no token and can't be edited.
  - Errors: 400 `bad`, `day`, `score` or `game`; 409 `full` (300 rows a board a
    day); 429 `slow` (four posts in ten minutes from one address).
  - A page that sends none of the optional fields is answered as before.
- Rooms (`/sj/create`, `/sj/join`, `/sj/send`, `/sj/poll`) also have, since
  round 3, the calls below. None is required: the game pages already out don't
  send them and are answered exactly as before.
  - `POST /sj/create` takes an optional `"g"` (a short tag for the game, e.g.
    `"sj"`, `"mj"`, `"14p"`), kept with the room. `create` and `join` both
    return it as `"g"` (`""` for a room made without one).
  - `POST /sj/join` with a `"g"` that differs from the room's is refused with
    409 `{"error":"game","g":"<the room's>"}` before a seat is taken. A joiner
    or a room without a tag is let in as before.
  - `POST /sj/leave` `{code, token}`: a guest gives the seat back. Their waiting
    messages and view are cleared, the host gets `{"t":"left"}` from that pid
    and the seat can be taken again. The host can't leave (400 `host`).
  - `POST /sj/kick` `{code, token, pid}`, host token only: removes that guest.
    Their next poll returns `{"msgs":[{"body":{"t":"kicked"}}],"kicked":true}`
    once; after that their token gets 403 `{"error":"auth","kicked":true}` on
    poll, send and join. They can still join again as a new guest with the code.
  - Old rooms are swept on about one poll in 500 as well as on every create.
  - The `rooms` table gains a `game` column, and the `board` table `streak`
    and `edit`, the first time the new file runs against the existing database
    (`ALTER TABLE`, nothing is dropped).
  - `GET /sj/poll` with an `after` or `v` that is not a whole number is
    answered 400 `{"error":"bad"}`.
- The home page, a category's page and a game's own page mark each daily "done today" or "new" from what the
  games keep on the device (`14points-daily-v1`, `shengji-daily-v1`,
  `riichi-daily-v1`, `euchre-daily-v1`; Euchre's counts as done when its
  `last` is today's deal number or date, or its `results` has today's date). If a game renames its key, change `DAILY_STATE` in
  `build.py` too.
- Only the standard daily deal (you against one medium computer) posts to the
  board. A name is typed once and kept on that device. There are no accounts,
  so anyone can post under any name.
- Under each game the home page shows a "Yesterday" line when its board has a
  row (the 14 Points top score, who solved the Sheng Ji daily, the best Mahjong
  daily, the best Euchre daily). A board that is empty or can't be reached
  shows nothing. It says "done today" beside a finished daily and nothing
  beside an unplayed one.
- The drink headline is built from `LAST_DRINK` in `build.py`, then replaced by
  the newest one from the journal's `/public/latest.json`. If the journal can't
  be reached, `LAST_DRINK` stays, so update it now and then.

## Deploying the relay
- The file is `server/shengji_relay.py`. On PythonAnywhere (account
  BryanZhang) the web app lives at `/home/BryanZhang/holiday_cards`; its
  `app.py` registers the blueprints (`from shengji_relay import relay`,
  `app.register_blueprint(relay)`).
- To release: upload this repo's `shengji_relay.py` over the copy in that
  folder (Files tab), then press Reload on the Web tab.
- The database (`shengji_rooms.sqlite3`, beside the file) migrates itself the
  first time the new file handles a request: missing columns are added,
  nothing is dropped. Open rooms and posted scores carry over.
- `/mj` (`mahjong_relay.py`, which is not in this repo) is being retired:
  Mahjong rooms move to `/sj`. Leave `/mj` registered until the Mahjong page
  that uses `/sj` is live and rooms opened on the old one have run out
  (12 hours), then remove it from `app.py` and reload.
