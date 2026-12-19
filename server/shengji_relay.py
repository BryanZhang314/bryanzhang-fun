"""Sheng Ji online rooms: a tiny relay for bryanzhang.pythonanywhere.com.

The host's phone runs the whole game. This relay only passes messages:
  - guests -> host: joins, declares, answers (a queue the host reads)
  - host -> each guest: the latest view of the table (each guest only ever
    receives their own hand)

Phones poll about once a second. Plain HTTP, so it runs on any
PythonAnywhere plan; no WebSockets. Rooms live in a small SQLite file
next to this module and are cleaned up after 12 hours.

Add it to the existing Flask app (holiday_cards or any other):

    from shengji_relay import relay
    app.register_blueprint(relay)          # serves /sj/...

then reload the web app. Nothing else on the site changes.

Daily board (added Nov 22): the same file also keeps the 14 Points daily
board at /sj/board/post and /sj/board/top. A score is a name someone typed
plus their points for that day's deal; the first score a name posts for a
day is the one that stands. No accounts, so treat it as a board for friends.

Rooms, round 3 (Nov 28). All optional, so the pages already out keep working:
  - POST /sj/leave  {code, token}       a guest gives their seat back
  - POST /sj/kick   {code, token, pid}  the host removes a guest
  - /sj/create takes "g" (which game the room is for); /sj/join returns it and
    refuses with "game" when the joiner sends a different "g"
  - old rooms are swept now and then from /sj/poll as well as from /sj/create

Boards, round 5 (Nov 29). Also optional:
  - three boards: "14p", "sj" (the daily puzzle, 1 right or 0) and "mj" (hands
    right out of three). Order: score, then daily streak, then who posted first.
  - a posted streak is cut to the number of days the games have existed
  - a new row's answer carries "edit", a token only that phone gets. Sending it
    back with a later post for the same game, day and name replaces the row's
    score and streak. Only a hash of it is stored. Without it the first post
    for a name still stands, as before.

Euchre, Dec 19: a fourth board, "eu" (the Euchre daily: your team's points over five
hands, 0 to 20, 4 a hand at most). Euchre rooms are tagged "eu" like the others;
rooms needed no change, clean_game already takes any short tag.
"""
import hashlib
import hmac
import re
import json
import os
import random
import secrets
import sqlite3
import time
import unicodedata

from flask import Blueprint, Response, request

relay = Blueprint("shengji_relay", __name__, url_prefix="/sj")

DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), "shengji_rooms.sqlite3")
CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"   # no 0/O, 1/I/L
ROOM_TTL = 12 * 3600
MAX_GUESTS = 7          # 3 players + up to 4 watchers (Nov 21)
MAX_BODY = 96 * 1024
SWEEP_ONE_IN = 500      # how often a poll also sweeps old rooms
BOARD_GAMES = {"14p": 999, "sj": 1, "mj": 3, "eu": 20}   # game -> highest score accepted
# 14p: the game's points. sj: the daily puzzle, 1 right or 0. mj: hands right out of three.
# eu: the team's points over the five daily hands (a loner march is 4, so 4 x 5 = 20).
# The puzzle boards are mostly ties, so a row also carries the player's daily streak:
# the order is score, then streak, then who posted first.
BOARD_MAX_STREAK = 3650      # and never more than the days since BOARD_DAY_ZERO (see board_streak)
BOARD_DAY_ZERO = 1735689600  # 2025-01-01 UTC, the day the games count from
BOARD_MAX_ROWS = 300         # per game per day


_migrated = set()


def migrate(con):
    """Bring a database made by an older copy of this file up to date. Once per
    process per file; safe to run against a table that already has the column,
    and when two workers start at the same moment."""
    if DB in _migrated:
        return
    cols = [r[1] for r in con.execute("PRAGMA table_info(rooms)")]
    if "game" not in cols:
        try:
            con.execute("ALTER TABLE rooms ADD COLUMN game TEXT")
            con.commit()
        except sqlite3.OperationalError as e:      # another worker added it first
            if "duplicate column" not in str(e).lower():
                raise
    for col, kind in (("streak", "INTEGER DEFAULT 0"), ("edit", "TEXT")):
        if col not in [r[1] for r in con.execute("PRAGMA table_info(board)")]:
            try:
                con.execute("ALTER TABLE board ADD COLUMN %s %s" % (col, kind))
                con.commit()
            except sqlite3.OperationalError as e:
                if "duplicate column" not in str(e).lower():
                    raise
    _migrated.add(DB)


def db():
    con = sqlite3.connect(DB, timeout=10)
    con.executescript(
        """
        CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, created REAL);
        CREATE TABLE IF NOT EXISTS players (code TEXT, pid INTEGER, token TEXT, name TEXT, last_seen REAL,
                                            PRIMARY KEY (code, pid));
        CREATE TABLE IF NOT EXISTS msgs (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, to_pid INTEGER,
                                         from_pid INTEGER, body TEXT, ts REAL);
        CREATE TABLE IF NOT EXISTS states (code TEXT, pid INTEGER, v INTEGER, body TEXT, PRIMARY KEY (code, pid));
        CREATE INDEX IF NOT EXISTS msgs_to ON msgs (code, to_pid, id);
        CREATE TABLE IF NOT EXISTS board (game TEXT, day INTEGER, key TEXT, name TEXT, score INTEGER,
                                          won INTEGER, steals INTEGER, ts REAL, PRIMARY KEY (game, day, key));
        CREATE TABLE IF NOT EXISTS gone (code TEXT, token TEXT, pid INTEGER, seq INTEGER, told INTEGER, ts REAL,
                                         PRIMARY KEY (code, token));
        """
    )
    migrate(con)
    return con


def reply(obj, status=200):
    return Response(json.dumps(obj), status=status, mimetype="application/json")


@relay.after_request
def cors(resp):
    # the game page may be served from another site (e.g. embedded on Wix)
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    resp.headers["Cache-Control"] = "no-store"
    return resp


def body():
    raw = request.get_data(cache=False, as_text=True) or "{}"
    if len(raw) > MAX_BODY:
        raise ValueError("too big")
    out = json.loads(raw)
    if not isinstance(out, dict):
        raise ValueError("not an object")
    return out


@relay.errorhandler(ValueError)
@relay.errorhandler(TypeError)
@relay.errorhandler(AttributeError)
@relay.errorhandler(OverflowError)
def bad_input(_e):
    # a malformed body or a non-numeric field is the caller's mistake, not a server error
    return reply({"error": "bad"}, 400)


def caller():
    """The address a request came from. PythonAnywhere's proxy sets X-Real-IP itself and
    appends to X-Forwarded-For, so the first X-Forwarded-For entry can be typed by the
    caller and is never used."""
    xff = request.headers.get("X-Forwarded-For", "")
    return (request.headers.get("X-Real-IP", "").strip() or xff.split(",")[-1].strip()
            or request.remote_addr or "?")


# Opening and joining rooms: generous for a household on one address, tight
# enough that guessing four-letter codes or filling seats is slow. In memory
# only; no address is stored.
_room_recent = {}
ROOM_LIMITS = {"create": (12, 600), "join": (40, 600)}


def room_too_fast(kind):
    limit, window = ROOM_LIMITS[kind]
    key, now = (kind, caller()), time.time()
    hits = [t for t in _room_recent.get(key, []) if now - t < window]
    if len(hits) >= limit:
        _room_recent[key] = hits
        return True
    hits.append(now)
    _room_recent[key] = hits
    if len(_room_recent) > 5000:
        for k in [k for k, ts in _room_recent.items() if not ts or now - ts[-1] > 600]:
            del _room_recent[k]
    return False


def clean_name(raw):
    """A typed name with control characters and extra spaces removed, 20 long at most."""
    name = "".join(ch for ch in str(raw or "") if unicodedata.category(ch)[0] != "C")
    return " ".join(name.split())[:20]


def who(con, code, token):
    row = con.execute("SELECT pid FROM players WHERE code=? AND token=?", (code, token)).fetchone()
    if row:
        now = time.time()
        con.execute("UPDATE players SET last_seen=? WHERE code=? AND pid=?", (now, code, row[0]))
        if row[0] == 0:   # a room lives 12 hours from the host's last visit, not from when it opened
            con.execute("UPDATE rooms SET created=? WHERE code=? AND created<?", (now, code, now - 300))
    return row[0] if row else None


def cleanup(con):
    old = time.time() - ROOM_TTL
    codes = [r[0] for r in con.execute("SELECT code FROM rooms WHERE created < ?", (old,))]
    for c in codes:
        for t in ("rooms", "players", "msgs", "states", "gone"):
            con.execute("DELETE FROM %s WHERE code=?" % t, (c,))
    con.execute("DELETE FROM msgs WHERE ts < ?", (time.time() - 3600,))
    con.execute("DELETE FROM gone WHERE ts < ?", (old,))


def clean_game(raw):
    """Which game a room is for: a short lower-case tag such as "sj", or "" when the page didn't say."""
    return re.sub(r"[^a-z0-9-]", "", str(raw or "").lower())[:12]


def kicked(con, code, token):
    """The seat number a removed guest had, if this token was removed by the host."""
    if not token:
        return None
    row = con.execute("SELECT pid FROM gone WHERE code=? AND token=?", (code, str(token))).fetchone()
    return row[0] if row else None


def denied(con, code, token):
    """The answer for a token that isn't in the room. Still "auth", which the pages
    already out understand; "kicked" is added when the host removed them."""
    out = {"error": "auth"}
    if kicked(con, code, token) is not None:
        out["kicked"] = True
    return reply(out, 403)


def free_seat(con, code, pid):
    """Take a guest out of the room and clear what was waiting for them, so the
    next person in that seat never receives the last one's cards."""
    con.execute("DELETE FROM players WHERE code=? AND pid=?", (code, pid))
    con.execute("DELETE FROM states WHERE code=? AND pid=?", (code, pid))
    con.execute("DELETE FROM msgs WHERE code=? AND to_pid=?", (code, pid))


@relay.route("/<path:_any>", methods=["OPTIONS"])
def options(_any):
    return reply({})


@relay.route("/create", methods=["POST"])
def create():
    if room_too_fast("create"):
        return reply({"error": "slow"}, 429)
    b = body()
    con = db()
    with con:
        cleanup(con)
        for _ in range(20):
            code = "".join(random.choice(CODE_CHARS) for _ in range(4))
            if not con.execute("SELECT 1 FROM rooms WHERE code=?", (code,)).fetchone():
                break
        token, game = secrets.token_hex(12), clean_game(b.get("g"))
        con.execute("INSERT INTO rooms (code, created, game) VALUES (?, ?, ?)", (code, time.time(), game))
        con.execute("INSERT INTO players VALUES (?, 0, ?, ?, ?)", (code, token, clean_name(b.get("name")), time.time()))
    return reply({"code": code, "token": token, "pid": 0, "g": game})


@relay.route("/join", methods=["POST"])
def join():
    if room_too_fast("join"):
        return reply({"error": "slow"}, 429)
    b = body()
    code = str(b.get("code", "")).upper().strip()
    con = db()
    with con:
        room = con.execute("SELECT game FROM rooms WHERE code=?", (code,)).fetchone()
        if not room:
            return reply({"error": "noroom"}, 404)
        game, want = room[0] or "", clean_game(b.get("g"))
        tok = b.get("token")
        if tok:   # rejoin after a reload
            pid = who(con, code, tok)
            if pid is not None:
                con.execute("INSERT INTO msgs (code, to_pid, from_pid, body, ts) VALUES (?, 0, ?, ?, ?)",
                            (code, pid, json.dumps({"t": "rejoin"}), time.time()))
                return reply({"code": code, "token": tok, "pid": pid, "g": game})
            if kicked(con, code, tok) is not None:   # the host removed them: the old seat is not theirs to walk back into
                return denied(con, code, tok)
        if game and want and game != want:   # a room for another game: say so before taking a seat
            return reply({"error": "game", "g": game}, 409)
        taken = [r[0] for r in con.execute("SELECT pid FROM players WHERE code=?", (code,))]
        free = [p for p in range(1, MAX_GUESTS + 1) if p not in taken]
        if not free:
            return reply({"error": "full"}, 409)
        pid, token, name = free[0], secrets.token_hex(12), clean_name(b.get("name"))
        free_seat(con, code, pid)   # nothing left over from whoever sat here before
        con.execute("INSERT INTO players VALUES (?, ?, ?, ?, ?)", (code, pid, token, name, time.time()))
        con.execute("INSERT INTO msgs (code, to_pid, from_pid, body, ts) VALUES (?, 0, ?, ?, ?)",
                    (code, pid, json.dumps({"t": "join", "name": name}), time.time()))
    return reply({"code": code, "token": token, "pid": pid, "g": game})


@relay.route("/leave", methods=["POST"])
def leave():
    """A guest closes the room on their phone: the seat is free again and the host is told {"t": "left"}."""
    b = body()
    code = str(b.get("code", "")).upper().strip()
    con = db()
    with con:
        pid = who(con, code, b.get("token"))
        if pid is None:
            return denied(con, code, b.get("token"))
        if pid == 0:   # the host's seat is the room; it ends 12 hours after their last visit
            return reply({"error": "host"}, 400)
        free_seat(con, code, pid)
        con.execute("INSERT INTO msgs (code, to_pid, from_pid, body, ts) VALUES (?, 0, ?, ?, ?)",
                    (code, pid, json.dumps({"t": "left"}), time.time()))
    return reply({"ok": True})


@relay.route("/kick", methods=["POST"])
def kick():
    """The host removes a guest. The guest's next poll carries {"t": "kicked"} once; after
    that their token is refused (403 "auth" with "kicked": true)."""
    b = body()
    code = str(b.get("code", "")).upper().strip()
    con = db()
    with con:
        pid = who(con, code, b.get("token"))
        if pid is None:
            return denied(con, code, b.get("token"))
        if pid != 0:
            return reply({"error": "host"}, 403)
        target = int(b.get("pid"))
        row = con.execute("SELECT token FROM players WHERE code=? AND pid=? AND pid>0", (code, target)).fetchone()
        if not row:
            return reply({"error": "noplayer"}, 404)
        free_seat(con, code, target)
        # the message gets a real place in the room's sequence, but is kept apart so
        # whoever takes the seat next can never read it
        seq = con.execute("INSERT INTO msgs (code, to_pid, from_pid, body, ts) VALUES (?, -1, 0, ?, ?)",
                          (code, json.dumps({"t": "kicked"}), time.time())).lastrowid
        con.execute("INSERT OR REPLACE INTO gone VALUES (?, ?, ?, ?, 0, ?)", (code, row[0], target, seq, time.time()))
    return reply({"ok": True, "pid": target})


@relay.route("/send", methods=["POST"])
def send():
    """msgs: [{to: pid, body}] queued in order; states: {pid: body} replace that player's view (host only)."""
    b = body()
    code = str(b.get("code", "")).upper()
    con = db()
    with con:
        pid = who(con, code, b.get("token"))
        if pid is None:
            return denied(con, code, b.get("token"))
        now = time.time()
        for m in b.get("msgs", [])[:50]:
            to = 0 if pid != 0 else int(m.get("to", 0))   # guests can only write to the host
            con.execute("INSERT INTO msgs (code, to_pid, from_pid, body, ts) VALUES (?, ?, ?, ?, ?)",
                        (code, to, pid, json.dumps(m.get("body")), now))
        if pid == 0:
            for k, v in (b.get("states") or {}).items():
                row = con.execute("SELECT v FROM states WHERE code=? AND pid=?", (code, int(k))).fetchone()
                ver = (row[0] if row else 0) + 1
                con.execute("INSERT OR REPLACE INTO states VALUES (?, ?, ?, ?)", (code, int(k), ver, json.dumps(v)))
    return reply({"ok": True})


@relay.route("/poll", methods=["GET"])
def poll():
    code = request.args.get("code", "").upper()
    con = db()
    with con:
        if random.randrange(SWEEP_ONE_IN) == 0:   # rooms are swept even on a day nobody opens a new one
            cleanup(con)
        token = request.args.get("token")
        pid = who(con, code, token)
        if pid is None:
            note = con.execute("SELECT seq FROM gone WHERE code=? AND token=? AND told=0", (code, token or "")).fetchone()
            if note:   # removed by the host: told once, in the same shape as any other message
                con.execute("UPDATE gone SET told=1 WHERE code=? AND token=?", (code, token))
                return reply({"msgs": [{"seq": note[0], "from": 0, "body": {"t": "kicked"}}], "kicked": True})
            return denied(con, code, token)
        after = int(request.args.get("after", 0) or 0)
        rows = con.execute("SELECT id, from_pid, body FROM msgs WHERE code=? AND to_pid=? AND id>? ORDER BY id LIMIT 200",
                           (code, pid, after)).fetchall()
        out = {"msgs": [{"seq": r[0], "from": r[1], "body": json.loads(r[2])} for r in rows]}
        v = int(request.args.get("v", 0) or 0)
        st = con.execute("SELECT v, body FROM states WHERE code=? AND pid=?", (code, pid)).fetchone()
        if st and st[0] > v:
            out["state"] = {"v": st[0], "body": json.loads(st[1])}
        if pid == 0:
            now = time.time()
            out["peers"] = {str(r[0]): {"name": r[1], "age": round(now - r[2], 1)}
                            for r in con.execute("SELECT pid, name, last_seen FROM players WHERE code=? AND pid>0", (code,))}
    return reply(out)


# ---------------------------------------------------------------------------
# Daily board
# ---------------------------------------------------------------------------
def board_name(raw):
    """A typed name, trimmed to something safe to show: no control characters, 20 long at most."""
    return clean_name(raw)


def board_rows(con, game, day):
    rows = con.execute("SELECT name, score, won, steals, COALESCE(streak, 0) FROM board WHERE game=? AND day=? "
                       "ORDER BY score DESC, COALESCE(streak, 0) DESC, ts ASC LIMIT 50", (game, day)).fetchall()
    return [{"name": r[0], "score": r[1], "won": bool(r[2]), "steals": r[3], "streak": r[4]} for r in rows]


def board_day_ok(day):
    """Days are counted on each phone's own calendar, so allow one either side of the server's."""
    today = int((time.time() - BOARD_DAY_ZERO) // 86400)
    return abs(day - today) <= 1


def board_streak(raw, day):
    """A daily streak as the phone reports it, cut to what is possible: one day played
    for every day the games have counted (day 0 is 2025-01-01), so at most day + 1."""
    return max(0, min(BOARD_MAX_STREAK, max(0, day) + 1, int(raw or 0)))


def edit_hash(token):
    """What is stored for a row's edit token: a hash, so the database never holds the token itself."""
    return hashlib.sha256(("sj-board-edit:" + str(token)).encode("utf-8")).hexdigest()


@relay.route("/board/top", methods=["GET"])
def board_top():
    game = request.args.get("g", "")
    try:
        day = int(request.args.get("day", ""))
        if abs(day) > 10 ** 9:   # more than SQLite's integer holds is not a day
            raise ValueError
    except ValueError:
        return reply({"error": "day"}, 400)
    if game not in BOARD_GAMES:
        return reply({"error": "game"}, 400)
    con = db()
    with con:
        return reply({"game": game, "day": day, "rows": board_rows(con, game, day)})


# One phone posts one score a day, so anything faster than a few posts in ten
# minutes from one address is someone filling the board. The counts live in
# memory only: no address is written to the database, and a reload clears them.
BOARD_POSTS_PER_WINDOW = 4
BOARD_WINDOW_SECONDS = 600
_board_recent = {}


def board_too_fast():
    addr = caller()
    now = time.time()
    hits = [t for t in _board_recent.get(addr, []) if now - t < BOARD_WINDOW_SECONDS]
    if len(hits) >= BOARD_POSTS_PER_WINDOW:
        _board_recent[addr] = hits
        return True
    hits.append(now)
    _board_recent[addr] = hits
    if len(_board_recent) > 5000:   # keep the table small: drop addresses with nothing recent
        for a in [a for a, ts in _board_recent.items() if not ts or now - ts[-1] > BOARD_WINDOW_SECONDS]:
            del _board_recent[a]
    return False


@relay.route("/board/post", methods=["POST"])
def board_post():
    if board_too_fast():
        return reply({"error": "slow"}, 429)
    try:
        b = body()
        game, day, score = str(b.get("g", "")), int(b.get("day")), int(b.get("score"))
        steals = max(0, min(99, int(b.get("steals", 0) or 0)))
        streak = board_streak(b.get("streak", 0), day)
    except (TypeError, ValueError, OverflowError):
        return reply({"error": "bad"}, 400)
    name = board_name(b.get("name"))
    if game not in BOARD_GAMES or not name:
        return reply({"error": "bad"}, 400)
    if not board_day_ok(day):
        return reply({"error": "day"}, 400)
    if not 0 <= score <= BOARD_GAMES[game]:
        return reply({"error": "score"}, 400)
    key = unicodedata.normalize("NFKC", name).casefold()
    won = 1 if b.get("won") else 0
    sent = b.get("edit")
    sent = sent if isinstance(sent, str) and 0 < len(sent) <= 80 else None
    con = db()
    with con:
        kept = con.execute("SELECT score, edit FROM board WHERE game=? AND day=? AND key=?", (game, day, key)).fetchone()
        out = {"game": game, "day": day, "name": name, "new": kept is None}
        if kept is None:
            count = con.execute("SELECT COUNT(*) FROM board WHERE game=? AND day=?", (game, day)).fetchone()[0]
            if count >= BOARD_MAX_ROWS:
                return reply({"error": "full"}, 409)
            token = secrets.token_urlsafe(18)
            con.execute("INSERT INTO board (game, day, key, name, score, won, steals, ts, streak, edit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        (game, day, key, name, score, won, steals, time.time(), streak, edit_hash(token)))
            out.update(score=score, edit=token)
        elif sent and kept[1] and hmac.compare_digest(kept[1], edit_hash(sent)):
            # the phone that made the row corrects it. The time of the first post stays, so a tie is not won by editing.
            con.execute("UPDATE board SET score=?, streak=?, won=?, steals=? WHERE game=? AND day=? AND key=?",
                        (score, streak, won, steals, game, day, key))
            out.update(score=score, updated=True)
        else:
            out.update(score=kept[0])
        out["rows"] = board_rows(con, game, day)
        return reply(out)


if __name__ == "__main__":   # local test: python shengji_relay.py
    from flask import Flask
    app = Flask(__name__)
    app.register_blueprint(relay)
    app.run(port=int(os.environ.get("PORT", 5055)), threaded=True)
