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
Card scans (`static/img/cards/`) and the About photo (`static/img/home-photo.jpg`)
live in this repo. Nothing on the site loads from Wix. To add a year's card, drop
the scan in `static/img/cards/` and add it to `CARD_YEARS` in `build.py`.

## Games
14 Points, Sheng Ji and Mahjong are single files: `static/14-points/index.html`,
`static/sheng-ji/index.html` and `static/mahjong/index.html`. These are now the copies to edit. The older
copies on PythonAnywhere are no longer what the site serves.

### The shared game shell
`static/shared/shell.js` and `shell.css` give all three games the same title
screen, in-game menu, table moments, seat faces, icons and buttons. Each game
file ends with a small `window.SHELL_CFG` block that tells the shell which of
the game's own buttons and elements to use. The shell only clicks and reads
those, so a game still works if the shell fails to load. It also moves cards
and tiles between redraws, adds the landing sounds, runs the opponent ladder
and stats sheet (kept on the device under `sh-<game>-v1`), and handles
swipe-to-play. The
`*.webmanifest` files there let each game be added to a phone's home screen.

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

### Offline copy (`static/sw.js`)
`shell.js` registers `/sw.js` on https. It is network first, so a deploy shows
up on the next load; with no signal the last copy that loaded is served. It
keeps only the three game pages, `/games/`, `site.css`, the files in `/shared/`
and up to 16 web-font files. Each page is kept once under its path, whatever
the query string, so room links don't add entries. Nothing from another site
is kept: calls to the relay always go to the network. To try it on your own
machine, serve `public/` on localhost and open a game with `?sw=1`.

## What still lives elsewhere
- Card sign-up form, and the online-room relay all three games share (`/sj`): bryanzhang.pythonanywhere.com
- Drink Diary: beverage-journal.onrender.com

## Daily board and the home page's "Today" rows
- `server/shengji_relay.py` is the file that runs on PythonAnywhere at `/sj`. It
  passes messages for online rooms and keeps the three daily boards
  (`/sj/board/post`, `/sj/board/top`). This repo holds the copy to edit;
  nothing deploys it automatically (see "Deploying the relay").
- The boards. Every call names its board with `g`, one of three game tags:
  `14p` (14 Points, score is the game's points, 0 to 999), `sj` (the Sheng Ji
  daily puzzle, 1 solved or 0) and `mj` (the Mahjong daily, hands right out of
  three, 0 to 3). The same tags mark which game a room is for.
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
- The home page and `/games` mark each daily "done today" or "new" from what the
  games keep on the device (`14points-daily-v1`, `shengji-daily-v1`,
  `riichi-daily-v1`). If a game renames its key, change `DAILY_STATE` in
  `build.py` too.
- Only the standard daily deal (you against one medium computer) posts to the
  board. A name is typed once and kept on that device. There are no accounts,
  so anyone can post under any name.
- The home page fills in the deal number, one "Yesterday" line for each board
  that has a row (the 14 Points top score, who solved the Sheng Ji daily, the
  best Mahjong daily) and the newest drink (from the journal's
  `/public/latest.json`). A row whose source is empty or can't be reached
  stays hidden.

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
