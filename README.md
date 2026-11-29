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

## What still lives elsewhere
- Card sign-up form, and the online-room relay both games share (`/sj`): bryanzhang.pythonanywhere.com
- Drink Diary: beverage-journal.onrender.com

## Daily board and the home page's "Today" rows
- `server/shengji_relay.py` is the file that runs on PythonAnywhere at `/sj`. It
  passes messages for online rooms and keeps the 14 Points daily board
  (`/sj/board/post`, `/sj/board/top`). This repo holds the copy to edit; to
  release a change, upload it over the one on PythonAnywhere and reload the
  web app. Nothing deploys it automatically.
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
  - The `rooms` table gains a `game` column the first time the new file runs
    against the existing database (`ALTER TABLE`, nothing is dropped).
- The home page and `/games` mark each daily "done today" or "new" from what the
  games keep on the device (`14points-daily-v1`, `shengji-daily-v1`,
  `riichi-daily-v1`). If a game renames its key, change `DAILY_STATE` in
  `build.py` too.
- Only the standard daily deal (you against one medium computer) posts to the
  board. A name is typed once and kept on that device. There are no accounts,
  so anyone can post under any name.
- The home page fills in the deal number, yesterday's top score (from the
  board) and the newest drink (from the journal's `/public/latest.json`). A row
  whose source can't be reached stays hidden.
