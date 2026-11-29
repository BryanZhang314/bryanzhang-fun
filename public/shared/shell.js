/* The shared game shell for bryanzhang.fun: title screen, in-game menu, table
   moments, seat faces, icons and end-of-game polish. One file for all three
   games. Each game sets window.SHELL_CFG before this loads; the shell only
   talks to the game through its existing buttons and elements, so a game keeps
   working if this file fails to load. */
(function(){
"use strict";
const C = window.SHELL_CFG;
if (!C) return;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const safe = (fn, fallback) => { try { const v = fn(); return v == null ? fallback : v; } catch(e){ return fallback; } };
const vis = (e) => !!e && !e.classList.contains("hidden") && e.getClientRects().length > 0;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));

/* ---------- icons: one drawn set, used instead of emoji ---------- */
const P = {
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
  spark:'<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16v4M17 18h4"/>',
  play:'<path class="f" d="M8 5l11 7-11 7z"/>',
  music:'<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  sound:'<path d="M4 10v4h3l5 4V6l-5 4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute:'<path d="M4 10v4h3l5 4V6l-5 4z"/><path d="M16 9l5 6M21 9l-5 6"/>',
  chat:'<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>',
  fast:'<path class="f" d="M4 6l7 6-7 6zM13 6l7 6-7 6z"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
  star:'<path class="f" d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6-4.5-4.2 6.1-.8z"/>',
  starO:'<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6-4.5-4.2 6.1-.8z"/>',
  close:'<path d="M6 6l12 12M18 6L6 18"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  up:'<path d="M6 15l6-6 6 6"/>',
  menu:'<path d="M5 7h14M5 12h14M5 17h14"/>',
  bars:'<path d="M6 20v-7M12 20V5M18 20v-10"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  sliders:'<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8M12 17h.01"/>',
  cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  go:'<path d="M9 5l7 7-7 7"/>'
};
const ic = (n, extra) => '<svg class="sh-ic' + (extra ? " " + extra : "") + '" viewBox="0 0 24 24" aria-hidden="true">' + P[n] + "</svg>";
const EMOJI = { "💡":"bulb", "🧩":"spark", "▶":"play", "🎵":"music", "♪":"music", "🔊":"sound", "🔇":"mute", "💬":"chat", "⏩":"fast", "⚙":"gear", "🏆":"trophy", "⭐":"star", "☆":"starO", "✕":"close", "▾":"down", "▴":"up" };
const EMOJI_RE = new RegExp("(" + Object.keys(EMOJI).join("|") + ")\\uFE0F?", "g");
const ICON_SCOPE = "button, summary, h2, h3, .toast, .feltmsg, .statusline, .status";
function iconize(){
  for (const host of $$(ICON_SCOPE)){
    if (host.closest(".card, .tile, .sh-title, .sh-noic")) continue;
    if (!EMOJI_RE.test(host.textContent)) { EMOJI_RE.lastIndex = 0; continue; }
    EMOJI_RE.lastIndex = 0;
    const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    const nodes = []; let n;
    while ((n = walker.nextNode())) if (!n.parentElement.closest(".card, .tile")) nodes.push(n);
    for (const node of nodes){
      const text = node.nodeValue; EMOJI_RE.lastIndex = 0;
      if (!EMOJI_RE.test(text)) continue;
      EMOJI_RE.lastIndex = 0;
      const frag = document.createDocumentFragment(); let last = 0, m;
      while ((m = EMOJI_RE.exec(text))){
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const s = el("span", "sh-icw", ic(EMOJI[m[1]])); frag.appendChild(s);
        last = m.index + m[0].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      node.parentNode.replaceChild(frag, node);
    }
  }
}

/* ---------- words ---------- */
const W = {
  en:{ stats:"stats", ladder:"ladder", beaten:"beaten", next:"next up", locked:"locked", vs:"vs", played:"ladder games", won:"won", close:"close", rotate:"turn your phone upright to play", startHere:"start here", champion:"ladder cleared", play:"play", online:"online", learn:"how to play", options:"options", menu:"menu", resume:"back to the table", home:"all games", ladderHow:"Beat each opponent in a solo game to climb. Rooms and dailies don't count. Progress stays on this device.", reset:"reset ladder", resetSure:"tap again to reset", beat:"beaten", nextUp:"next up", cleared:"ladder cleared", isNew:"new today", done:"done today", history:"what happened", first:"first time?", yourTurn:"your turn", paused:"paused", going:"the table keeps going while the menu is open", nextIn:"next in {t}", hr:"h", min:"m" },
  zh:{ stats:"战绩", ladder:"天梯", beaten:"已击败", next:"下一位", locked:"未解锁", vs:"对战", played:"天梯对局", won:"胜", close:"关闭", rotate:"请把手机竖过来玩", startHere:"从这里开始", champion:"天梯通关", play:"开始", online:"联机", learn:"怎么玩", options:"选项", menu:"菜单", resume:"回到牌桌", home:"全部游戏", ladderHow:"在单人对局中依次击败对手即可晋级。联机和每日一题不计入。进度只保存在这台设备上。", reset:"重置天梯", resetSure:"再点一次确认重置", beat:"已击败", nextUp:"下一位", cleared:"天梯通关", isNew:"今日新题", done:"今日已完成", history:"牌局记录", first:"第一次玩？", yourTurn:"轮到你了", paused:"已暂停", going:"菜单打开时，牌局仍在继续", nextIn:"{t}后更新", hr:" 小时", min:" 分钟" }
};
const lang = () => safe(C.lang, "en") === "zh" ? "zh" : "en";
const w = (k) => W[lang()][k];
const pick = (v) => { if (typeof v === "function") v = safe(v, ""); return v == null ? "" : typeof v === "string" ? v : (v[lang()] || v.en || ""); };
const tap = (sel) => { const b = typeof sel === "string" ? $(sel) : sel; if (b) b.click(); return !!b; };

/* ---------- screens ---------- */
const setup = $(C.setup), game = $(C.game);
if (!setup || !game) return;
const B = document.body;
B.classList.add("sh", "sh-" + C.id);
game.classList.add("sh-table");
if (C.css){ const st = el("style"); st.textContent = C.css; document.head.appendChild(st); }
/* what the shell remembers on this device: ladder progress and whether they have played before */
const SKEY = "sh-" + C.id + "-v1";
const store = safe(() => JSON.parse(localStorage.getItem(SKEY) || "{}"), {}) || {};
store.beaten = store.beaten || {}; store.games = store.games || 0; store.wins = store.wins || 0;
const keep = () => { try { localStorage.setItem(SKEY, JSON.stringify(store)); } catch(e){} };
const L = C.ladder || null;
const rungs = () => L ? L.rungs.map((r, i) => ({ d:r.d, i, name:pick(r.name), beaten:!!store.beaten[r.d] })) : [];
const nextRung = () => { const rs = rungs(); return rs.find((r) => !r.beaten) || rs[rs.length - 1]; };
function startRung(r){ store.pending = r.d; store.played = true; keep(); safe(() => L.start(r.d)); }
const dropPending = () => { if (store.pending || store.last){ store.pending = null; store.last = null; keep(); } };   // any game started outside the ladder forgets the last rung too
let mode = null;
let skipTitle = /[?&](room|daily)\b/.test(location.search);

const title = el("div", "sh-title");
B.appendChild(title);
const menuBtn = el("button", "sh-menubtn sh-noic", ic("menu")); menuBtn.type = "button";
B.appendChild(menuBtn);
const mark = el("div", "sh-mark"); B.appendChild(mark);
const moments = el("div", "sh-moments"); moments.setAttribute("role", "status"); moments.setAttribute("aria-live", "polite"); B.appendChild(moments);

function setMode(m){
  if (m === mode) return;
  mode = m;
  B.classList.toggle("sh-is-title", m === "title");
  B.classList.toggle("sh-is-options", m === "options");
  B.classList.toggle("sh-is-game", m === "game");
  setup.inert = m === "title";                    // the setup screen sits under the title: keep the keyboard out of it
  if (m !== "game" && B.classList.contains("sh-paused")){ B.classList.remove("sh-paused", "sh-held"); if (held) safe(() => C.pause(false)); held = false; game.inert = false; }
  if (m === "title"){ drawTitle(); window.scrollTo(0, 0); }
}
function checkMode(){
  if (vis(game)) return setMode("game");
  if (!vis(setup)) return;                       // something else is up (an overlay over a hidden screen): leave it
  if (mode === "options") return;
  if (skipTitle){ skipTitle = false; return setMode("options"); }
  setMode("title");
}

/* ---------- title screen ---------- */
/* how long until the next daily (local midnight), in the player's language */
function untilNext(){
  const now = new Date(), mins = Math.max(1, Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000));
  const h = Math.floor(mins / 60), m = mins % 60, zh = lang() === "zh";
  const t = (h ? h + w("hr") : "") + (h && m ? " " : "") + (m || !h ? m + w("min") : "");
  return w("nextIn").replace("{t}", zh ? t.trim() : t);
}
setInterval(() => { const n = $(".sh-nextin", title); if (n && mode === "title" && !document.hidden){ const t = untilNext(); if (n.textContent !== t) n.textContent = t; } }, 20000);
document.addEventListener("visibilitychange", () => { const n = $(".sh-nextin", title); if (n && !document.hidden) n.textContent = untilNext(); });
let titleSig = "";
function titleState(){
  const g = (sel) => { const b = sel && $(sel); return b && !b.closest(".hidden") ? b : null; };
  const resume = g(C.resume), daily = g(C.daily), first = C.first && vis($(C.first.wrap)) ? $(C.first.btn) : null;
  const lines = (b) => { if (!b) return ["", ""]; const sub = b.querySelector("span:last-child"); const subT = sub ? sub.textContent.trim() : ""; let main = b.textContent.trim(); if (subT) main = main.slice(0, main.lastIndexOf(subT)).trim(); return [main.replace(EMOJI_RE, "").trim(), subT]; };
  return { resume, daily, first, resumeT:lines(resume), dailyT:lines(daily), firstT:first ? (lines(first)[0] || first.textContent.trim()) : "", done:safe(C.dailyDone, null), word:safe(C.word, document.title), l:lang() };
}
function drawTitle(){
  const s = titleState();
  const sig = JSON.stringify([s.resumeT, s.dailyT, s.firstT, s.done, s.word, s.l, !!s.resume, !!s.daily, store.beaten, !!store.played]);
  if (sig === titleSig && title.firstChild) return;
  titleSig = sig;
  title.innerHTML = "";
  const top = el("div", "sh-top"); title.appendChild(top);
  const home = el("a", "sh-home", ic("back") + "<span>" + w("home") + "</span>"); home.href = "/games/"; top.appendChild(home);
  if (C.setLang){
    const to = s.l === "zh" ? "en" : "zh";
    const lb = el("button", "sh-lang", to === "zh" ? "中文" : "English"); lb.type = "button"; lb.lang = to === "zh" ? "zh-Hans" : "en";
    lb.addEventListener("click", () => { safe(() => C.setLang(to)); try { localStorage.setItem("sh-lang", to); } catch(e){} titleSig = ""; drawTitle(); });
    top.appendChild(lb);
  }
  const hero = el("div", "sh-hero"); title.appendChild(hero);
  for (const node of safe(C.hero, [])) hero.appendChild(node);
  title.appendChild(el("h1", "sh-word", s.word));
  title.appendChild(el("p", "sh-tag", esc(pick(C.tag))));
  const main = el("div", "sh-main"); title.appendChild(main);
  const big = (cls, label, sub, fn) => { const b = el("button", cls, "<b>" + esc(label) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "")); b.type = "button"; b.addEventListener("click", fn); main.appendChild(b); return b; };
  const nr = L ? nextRung() : null, cleared = L && rungs().every((r) => r.beaten);
  const playSub = nr ? (L.plain ? nr.name : w("vs") + " " + nr.name) : pick(C.playSub);
  const play = () => { store.played = true; keep(); if (nr) startRung(nr); else safe(C.play); };
  const firstUp = s.first && !store.played;
  if (s.resume){
    big("sh-play", s.resumeT[0], s.resumeT[1], () => tap(s.resume));
    big("sh-second", w("play"), playSub, play).dataset.act = "play";
  } else if (firstUp){
    big("sh-play", s.firstT, w("first") + " " + w("startHere"), () => { dropPending(); store.played = true; keep(); setMode("options"); tap(s.first); });
    big("sh-second", w("play"), playSub, play).dataset.act = "play";
  } else {
    big("sh-play", w("play"), playSub, play).dataset.act = "play";
  }
  if (L){
    const lad = el("div", "sh-ladder"); main.appendChild(lad);
    lad.appendChild(el("span", "sh-ladlbl", esc(cleared ? w("champion") : w("ladder"))));
    for (const r of rungs()){
      const open = r.beaten || r.i === nr.i;
      const b = el("button", "sh-rung" + (r.beaten ? " beaten" : r.i === nr.i ? " next" : " locked"), (r.beaten ? ic("star") : "<i>" + (r.i + 1) + "</i>") + "<span>" + esc(r.name) + "</span>");
      b.type = "button"; b.disabled = !open; b.setAttribute("aria-label", r.name + " — " + w(r.beaten ? "beaten" : open ? "next" : "locked"));
      if (open) b.addEventListener("click", () => startRung(r));
      lad.appendChild(b);
    }
  }
  if (s.daily){
    const d = big("sh-daily", s.dailyT[0], s.dailyT[1], () => { dropPending(); tap(s.daily); });
    d.insertAdjacentHTML("afterbegin", ic("cal"));
    if (s.done != null) d.insertAdjacentHTML("beforeend", '<i class="sh-pill' + (s.done ? " done" : "") + '">' + esc(w(s.done ? "done" : "isNew")) + "</i>");
    if (s.done) d.insertAdjacentHTML("beforeend", '<small class="sh-nextin">' + esc(untilNext()) + "</small>");
  }
  if (s.first && !firstUp){ const f = el("button", "sh-first", "<span>" + esc(w("first")) + "</span> <b>" + esc(s.firstT) + "</b>" + ic("go")); f.type = "button"; f.addEventListener("click", () => { dropPending(); setMode("options"); tap(s.first); }); main.appendChild(f); }
  const row = el("div", "sh-row"); title.appendChild(row);
  const small = (icon, label, fn) => { const b = el("button", "sh-small", ic(icon) + "<span>" + esc(label) + "</span>"); b.type = "button"; b.addEventListener("click", fn); row.appendChild(b); };
  const toOptions = (tapSel, scrollSel) => { dropPending(); setMode("options"); if (tapSel) tap(tapSel); const at = scrollSel && $(scrollSel); (at && vis(at) ? at : setup).scrollIntoView({ block:at ? "center" : "start" }); };
  if (C.online || C.onlineAt) small("globe", w("online"), () => toOptions(C.online, C.onlineAt));
  if (C.learn) small("help", w("learn"), () => { dropPending(); setMode("options"); tap(C.learn); });
  small("bars", w("stats"), showStats);
  small("sliders", w("options"), () => toOptions(null));
  const credit = C.credit && $(C.credit);
  if (credit) title.appendChild(el("p", "sh-credit", credit.innerHTML));
}

/* ---------- stats: ladder progress plus whatever the game itself keeps ---------- */
const statsBox = el("div", "sh-stats"); B.appendChild(statsBox);
let statsFrom = null;
const hideStats = () => { if (!statsBox.classList.contains("up")) return; statsBox.classList.remove("up"); if (statsFrom && statsFrom.isConnected) statsFrom.focus({ preventScroll:true }); statsFrom = null; };
statsBox.addEventListener("click", (e) => { if (e.target === statsBox || e.target.closest(".sh-statsclose")) hideStats(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideStats(); });
function showStats(){
  let h = '<div class="sh-statscard" role="dialog" aria-label="' + esc(w("stats")) + '"><h2>' + esc(w("stats")) + "</h2>";
  if (L){
    h += '<h3>' + esc(w("ladder")) + '</h3><ul class="sh-statsladder">';
    const nr = nextRung();
    for (const r of rungs()) h += '<li class="' + (r.beaten ? "beaten" : "") + '">' + (r.beaten ? ic("star") : "<i>" + (r.i + 1) + "</i>") + "<span>" + esc(r.name) + "</span><em>" + esc(w(r.beaten ? "beaten" : r.i === nr.i ? "next" : "locked")) + "</em></li>";
    h += '</ul><p class="sh-statsnote">' + esc(w("ladderHow")) + "</p>";
  }
  const rows = (L ? [[w("played"), store.games], [w("won"), store.wins]] : []).concat(safe(C.stats, []) || []);
  h += '<dl class="sh-statsrows">' + rows.map((r) => "<div><dt>" + esc(pick(r[0])) + "</dt><dd>" + esc(r[1]) + "</dd></div>").join("") + "</dl>";
  if (L && Object.keys(store.beaten).length) h += '<button type="button" class="sh-statsreset">' + esc(w("reset")) + "</button>";
  h += '<button type="button" class="sh-statsclose">' + esc(w("close")) + "</button></div>";
  if (!statsBox.classList.contains("up")) statsFrom = document.activeElement;
  statsBox.innerHTML = h; statsBox.classList.add("up");
  $(".sh-statsclose", statsBox).focus({ preventScroll:true });
  const rs = $(".sh-statsreset", statsBox);
  if (rs) rs.addEventListener("click", () => { if (!rs.dataset.armed){ rs.dataset.armed = "1"; rs.textContent = w("resetSure"); return; } store.beaten = {}; store.pending = null; store.last = null; keep(); titleSig = ""; showStats(); if (mode === "title") drawTitle(); });
}

/* a "menu" chip at the top of the full setup screen, to get back to the title */
const optbar = el("div", "sh-optbar");
const optBack = el("button", "sh-optback sh-noic", ic("back") + "<span></span>"); optBack.type = "button";
optBack.addEventListener("click", () => { safe(C.resetSetup); mode = null; setMode("title"); });
optbar.appendChild(optBack);
(setup.querySelector(".wrap") || setup).prepend(optbar);

/* ---------- in-game menu: the old toolbar becomes one sheet behind one button ---------- */
const bar = $(C.topbar || ".topbar", game);
let resumeBtn = null, pauseNote = null, held = false;
/* the menu opens over the table. A game that gives the shell a pause(on) hook
   is really stopped while it is open (the hook returns false when it cannot
   stop, as in a room); otherwise the sheet says the table keeps going. */
function setPaused(on){
  on = !!on && mode === "game";
  if (on === B.classList.contains("sh-paused")) return;
  B.classList.toggle("sh-paused", on);
  if (typeof C.pause === "function"){
    if (on) held = safe(() => C.pause(true), false) !== false;
    else { if (held) safe(() => C.pause(false)); held = false; }
  }
  B.classList.toggle("sh-held", on && held);
  game.inert = on;                                // and out of the table while the menu covers it
  drawPauseNote();
  if (on && resumeBtn) resumeBtn.focus({ preventScroll:true });
}
function drawPauseNote(){ if (pauseNote) pauseNote.textContent = w(held ? "paused" : "going"); }
if (bar){
  B.appendChild(bar);                              // out of the scaled table, so it can cover the screen
  bar.classList.add("sh-sheet");
  resumeBtn = el("button", "sh-resume sh-noic", ""); resumeBtn.type = "button";
  resumeBtn.addEventListener("click", () => setPaused(false));
  bar.prepend(resumeBtn);
  pauseNote = el("p", "sh-pausenote"); resumeBtn.after(pauseNote);
  const logWrap = C.log && $(C.log);
  if (logWrap){ logWrap.classList.add("sh-log"); bar.appendChild(logWrap); if (logWrap.tagName === "DETAILS") logWrap.open = true; }
  bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && C.closeOn && b.matches(C.closeOn)) setPaused(false); });
}
menuBtn.addEventListener("click", () => setPaused(!B.classList.contains("sh-paused")));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setPaused(false); });

/* ---------- moments: the newest log line, shown over the table for a beat ---------- */
let lastLine = null, momentTimer = 0, momentArmed = false;
function logLines(){
  const ul = C.logList && $(C.logList); if (!ul) return [];
  const out = [...ul.children].slice(0, 12).map((li) => li.textContent.trim());   // newest first
  return out;
}
function checkMoment(){
  const lines = logLines(), newest = lines[0] || null;
  if (mode !== "game"){ lastLine = newest; momentArmed = false; return; }
  if (newest === lastLine) return;
  const at = lines.indexOf(lastLine), fresh = (at < 0 ? lines.slice(0, 1) : lines.slice(0, at)).reverse();   // oldest of the new lines first
  lastLine = newest;
  if (!momentArmed){ momentArmed = true; return; }  // the lines already there when the table opens are not news
  let text = null;
  for (const line of fresh){
    if (C.react){ const rs = safe(() => C.react(line, lang()), null); for (const r of [].concat(rs || [])) react(r.name, r.mood, r.say); }
    const t = C.moment ? safe(() => C.moment(line), null) : line;
    if (t) text = t;
  }
  if (!text) return;
  moments.innerHTML = "";
  const pill = el("div", "sh-moment"), words = el("span"); words.textContent = text; pill.appendChild(words); moments.appendChild(pill);
  clearTimeout(momentTimer);
  momentTimer = setTimeout(() => { pill.classList.add("out"); setTimeout(() => pill.remove(), 260); }, Math.min(3200, 1300 + text.length * 28));
}

/* ---------- faces: every seat gets one, drawn from the name ---------- */
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const faceCache = {};
const moods = {};
function face(name, mood){
  mood = mood || "";
  const ck = name + "|" + mood;
  if (faceCache[ck]) return faceCache[ck];
  const h = hash(name), robot = /robo|bot\b|comput|cpu|机器|电脑/i.test(name);
  let s;
  if (robot){
    const visor = /cpa/i.test(name), specs = /dr\.?|wang|博士/i.test(name);
    s = '<path d="M16 3v4" stroke="#3c432e" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="3" r="2" fill="#b23a30"/>' +
        '<rect x="5" y="8" width="22" height="19" rx="6" fill="#f6efdc" stroke="#3c432e" stroke-width="2"/>' +
        (visor ? '<path d="M3.5 13h25l-2.5-5.5h-20z" fill="#4a7a3a" stroke="#3c432e" stroke-width="1.5" stroke-linejoin="round"/>' : "") +
        '<g class="sh-eyes"><circle cx="12" cy="17" r="2.2" fill="#3c432e"/><circle cx="20" cy="17" r="2.2" fill="#3c432e"/></g>' +
        (specs ? '<g fill="none" stroke="#3c432e" stroke-width="1.3"><circle cx="12" cy="17" r="4"/><circle cx="20" cy="17" r="4"/></g>' : "") +
        (mood === "happy" ? '<path d="M11 21.5c1.5 3 8.5 3 10 0z" fill="#3c432e"/>' : mood === "sad" ? '<path d="M12 23.5c2-2 6-2 8 0" fill="none" stroke="#3c432e" stroke-width="2" stroke-linecap="round"/>' : '<path d="M12 22.5h8" stroke="#3c432e" stroke-width="2" stroke-linecap="round"/>');
  } else {
    const skin = ["#f6dfc8", "#f0cfa8", "#e2b48a", "#c9946a"][h % 4], hair = ["#2e2a26", "#5a3b25", "#3c432e", "#8a5a2b"][(h >> 3) % 4], style = (h >> 6) % 3;
    const top = style === 0 ? '<path d="M5.5 15a10.5 10.5 0 0 1 21 0c-3-4.5-7-5.5-10.5-5.5S8.5 10.5 5.5 15z" fill="' + hair + '"/>'
              : style === 1 ? '<path d="M5.5 16a10.5 10.5 0 0 1 21 0v6c-1.5-6-2-9-5-10.5-4 1.5-9 1-11 .5-3 1.5-3.5 5-5 10z" fill="' + hair + '"/>'
              : '<path d="M6 13.5a10.5 10.5 0 0 1 20 0c-2-1.5-4.5-2-6-4.5-3 3.5-9 4.5-14 4.5z" fill="' + hair + '"/><circle cx="16" cy="4.5" r="3" fill="' + hair + '"/>';
    s = '<circle cx="16" cy="17" r="10.5" fill="' + skin + '" stroke="#3c432e" stroke-width="2"/>' + top +
        '<g class="sh-eyes"><circle cx="12.5" cy="18" r="1.5" fill="#3c432e"/><circle cx="19.5" cy="18" r="1.5" fill="#3c432e"/></g>' +
        (mood === "happy" ? '<path d="M12 21.5c1.5 3.2 6.5 3.2 8 0z" fill="#3c432e"/>' : mood === "sad" ? '<path d="M12.5 23.5c2-2 5-2 7 0" fill="none" stroke="#3c432e" stroke-width="1.6" stroke-linecap="round"/>' : '<path d="M12.5 22c2 2 5 2 7 0" fill="none" stroke="#3c432e" stroke-width="1.6" stroke-linecap="round"/>');
  }
  return (faceCache[ck] = '<svg viewBox="0 0 32 32" aria-hidden="true">' + s + "</svg>");
}
function faces(){
  if (!C.names || mode !== "game") return;
  for (const nm of $$(C.names)){
    if (nm.querySelector(".sh-av")) continue;
    const name = safe(() => C.fullName ? C.fullName(nm) : null, null) || nm.textContent.trim();
    if (!name) continue;
    const av = el("span", "sh-av", face(name, moods[name])); av.dataset.n = name;
    nm.prepend(av);
  }
}
/* a seat reacts: its face changes for a moment and it may say a line */
const bubble = el("div", "sh-say"); B.appendChild(bubble);
let sayTimer = 0;
function react(name, mood, line){
  moods[name] = mood;
  const redraw = () => { for (const av of $$(".sh-av")) if (av.dataset.n === name) av.innerHTML = face(name, moods[name]); };
  redraw();
  setTimeout(() => { if (moods[name] === mood){ delete moods[name]; redraw(); } }, 2200);
  const av = $$(".sh-av").find((a) => a.dataset.n === name);
  if (!line || !av) return;
  const r = av.getBoundingClientRect();
  bubble.textContent = line; bubble.className = "sh-say up";
  const bw = bubble.offsetWidth;
  bubble.style.left = Math.max(8, Math.min(window.innerWidth - bw - 8, r.left + r.width / 2 - bw / 2)) + "px";
  bubble.style.top = (r.bottom + 10) + "px";
  bubble.style.setProperty("--tip", (r.left + r.width / 2 - parseFloat(bubble.style.left)) + "px");
  clearTimeout(sayTimer); sayTimer = setTimeout(() => { bubble.className = "sh-say"; }, 2200);
}

/* ---------- numbers that change get a small pop ---------- */
let scoreMemo = [], scoreEls = [], counts = [], counting = false;
/* 14 Points already counts its own score up (measured: it writes the steps into
   the same element), so the shell leaves it alone unless asked with countUp:true.
   Any game seen writing a number into a live score element is left alone too. */
const COUNT_OFF = { p14:true };
let tween = C.countUp != null ? !!C.countUp : !COUNT_OFF[C.id];
const NUM = /-?\d+/g;
const shown = (e) => e.dataset.shTo != null ? e.dataset.shTo : e.textContent;      // while a number is counting, what it is counting to
const plainText = (e) => e.childNodes.length === 1 && e.firstChild.nodeType === 3;
/* a number that changed counts from the old value to the new one over half a
   second. Only when the element is one piece of text with one whole number in
   it and nothing else changed; anything else just pops. The games redraw their
   score rows from scratch, so the count is kept per row and carries on in
   whichever element is showing that row now. */
function countFrom(i, was, to){
  counts[i] = null;
  if (calm || !tween) return;
  const a = was.match(NUM), b = to.match(NUM);
  if (!a || !b || a.length !== 1 || b.length !== 1 || was.replace(NUM, "#") !== to.replace(NUM, "#") || +a[0] === +b[0]) return;
  counts[i] = { to, from:+a[0], end:+b[0], t0:performance.now(), last:null };
  if (!counting){ counting = true; requestAnimationFrame(countStep); }
}
function countStep(now){
  const els = mode === "game" && C.score ? $$(C.score) : []; let live = false;
  counts.forEach((c, i) => {
    if (!c) return;
    const e = els[i], k = Math.max(0, Math.min(1, (now - c.t0) / 500));
    const ours = e && e.dataset.shTo === c.to && plainText(e) && e.firstChild.nodeValue === c.last;     // this element is showing our count
    const fresh = e && e.dataset.shTo == null && plainText(e) && e.textContent === c.to;                // a redraw: the row again, at its final number
    if (k >= 1 || !(ours || fresh)){
      counts[i] = null;
      if (e && e.dataset.shTo === c.to){ delete e.dataset.shTo; if (ours) e.firstChild.nodeValue = c.to; }
      return;
    }
    c.last = c.to.replace(NUM, String(Math.round(c.from + (c.end - c.from) * (1 - Math.pow(1 - k, 3)))));
    e.dataset.shTo = c.to;
    if (e.firstChild.nodeValue !== c.last) e.firstChild.nodeValue = c.last;
    live = true;
  });
  counting = live;
  if (live) requestAnimationFrame(countStep);
}
function scorePop(){
  if (!C.score || mode !== "game"){ scoreMemo = []; scoreEls = []; counts = []; return; }
  const now = $$(C.score);
  now.forEach((e, i) => {
    const c = counts[i];
    if (c && e.dataset.shTo === c.to && plainText(e) && e.firstChild.nodeValue !== c.last){ delete e.dataset.shTo; counts[i] = null; tween = false; }   // the game wrote a new number into a counting element
    const t = shown(e);
    if (scoreMemo[i] != null && scoreMemo[i] !== t){ if (scoreEls[i] === e && C.countUp == null) tween = false; countFrom(i, scoreMemo[i], t); if (!e.classList.contains("sh-pop")){ e.classList.add("sh-pop"); setTimeout(() => e.classList.remove("sh-pop"), 520); } }
  });
  scoreMemo = now.map(shown); scoreEls = now;
}

/* ---------- movement: every card and tile travels from where it was to where it is ----------
   The games redraw their tables from scratch. The shell remembers where each
   card (by its id) was after the last redraw and slides the new copy in from
   there. A card with no earlier position comes from where the game says it
   came from (the deck, a seat), and lands with a snap. */
const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
let where = null, cardsDirty = true, lastSnap = 0, actx = null;
window.addEventListener("resize", () => { where = null; });
function audio(){ if (!actx){ try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){} } if (actx && actx.state === "suspended") actx.resume(); return actx; }
function snap(){
  const a = actx; if (!a || a.state !== "running") return;
  const t = a.currentTime, len = Math.floor(a.sampleRate * .05), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = C.clack ? 3100 : 1700; f.Q.value = C.clack ? 2.2 : .9;
  const g = a.createGain(); g.gain.value = C.clack ? .5 : .32;
  src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
  if (C.clack){ const o = a.createOscillator(), og = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(520, t + .045); og.gain.setValueAtTime(.16, t); og.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(og); og.connect(a.destination); o.start(t); o.stop(t + .07); }
}
/* the landing snap. Mahjong already knocks for every tile it draws or discards
   (measured: its own sound and the shell's land on top of each other), so the
   shell stays quiet there unless the game asks for it with landSound:true.
   landSound:false silences it for any game. */
const QUIET = { mj:true };
const landOn = C.landSound != null ? !!C.landSound : !QUIET[C.id];
function land(after){
  if (!landOn || !safe(C.soundOn, true)) return;
  const now = performance.now(); if (now - lastSnap < 70) return; lastSnap = now;
  setTimeout(snap, after * .8);
}
function fly(e, from, to, loud){
  const dx = from.x - to.x, dy = from.y - to.y, sc = from.w && to.w ? from.w / to.w : 1, dist = Math.hypot(dx, dy);
  if (dist < 6 && Math.abs(sc - 1) < .05) return;
  const dur = Math.max(170, Math.min(420, 150 + dist * .45));
  if (!calm && e.animate){ const a = e.animate([{ transform:"translate(" + dx + "px," + dy + "px) scale(" + sc + ")", transformOrigin:"0 0" }, { transform:"none", transformOrigin:"0 0" }], { duration:dur, easing:"cubic-bezier(.2,.8,.2,1)" }); a.id = "sh-fly"; }
  if (loud && dist > 40) land(calm ? 0 : dur);
}
const box = (r) => ({ x:r.left, y:r.top, w:r.width, h:r.height });
function move(){
  if (!C.cards || mode !== "game"){ where = null; return; }
  if (!cardsDirty) return; cardsDirty = false;
  const cur = new Map();
  for (const e of $$(C.cards)){ const k = safe(() => C.cardKey(e), null); if (!k || cur.has(k)) continue;
    if (e.getAnimations) for (const a of e.getAnimations()) if (a.id === "sh-fly") a.cancel();   // measure where the card rests, not where an earlier flight has it
    const r = e.getBoundingClientRect(); if (r.width) cur.set(k, { e, b:box(r) }); }
  if (where){
    const gone = []; for (const [k, b] of where) if (!cur.has(k)) gone.push(b);
    for (const [k, c] of cur){
      const was = where.get(k);
      if (was) fly(c.e, was, c.b, Math.hypot(was.x - c.b.x, was.y - c.b.y) > 90);
      else { const o = C.origin ? safe(() => C.origin(c.e, gone), null) : null; if (o) fly(c.e, o.left != null ? box(o) : o, c.b, true); }
    }
  }
  where = new Map(); for (const [k, c] of cur) where.set(k, c.b);
}

/* ---------- swipe a card or tile up to play it ---------- */
if (C.swipe){
  let down = null, eat = false;
  /* the card follows the finger upward while it is being swiped, and goes back if let go early */
  const lift = (d, dy) => { d.c.style.transition = "none"; d.c.style.translate = "0 " + dy + "px"; d.c.classList.add("sh-drag"); d.moved = true; };
  const settle = (d, slow) => {
    if (!d || !d.moved) return; const c = d.c; d.moved = false;
    c.classList.remove("sh-drag");
    if (!slow || calm){ c.style.transition = ""; c.style.translate = ""; return; }
    c.style.transition = "translate .16s cubic-bezier(.2,.8,.2,1)"; c.style.translate = "0 0";
    setTimeout(() => { c.style.transition = ""; c.style.translate = ""; }, 190);
  };
  document.addEventListener("pointerdown", (e) => { settle(down, false); const c = mode === "game" ? e.target.closest(C.swipe.cards) : null; down = c ? { c, x:e.clientX, y:e.clientY, t:performance.now(), moved:false } : null; }, { passive:true });
  document.addEventListener("pointermove", (e) => {
    const d = down; if (!d) return;
    const up = d.y - e.clientY, side = Math.abs(e.clientX - d.x);
    if (side > 70 || !d.c.isConnected){ settle(d, true); return; }
    if (up > 6 || d.moved) lift(d, -Math.max(0, Math.min(96, up)));
  }, { passive:true });
  document.addEventListener("pointercancel", () => { settle(down, true); down = null; }, { passive:true });
  document.addEventListener("pointerup", (e) => {
    const d = down; down = null;
    if (!d || mode !== "game") return settle(d, false);
    if (d.y - e.clientY < 38 || Math.abs(e.clientX - d.x) > 70 || performance.now() - d.t > 700) return settle(d, true);
    settle(d, false);
    eat = true; setTimeout(() => { eat = false; }, 60);
    safe(() => C.swipe.play(d.c));
  }, { passive:true });
  document.addEventListener("click", (e) => { if (eat && e.isTrusted){ e.stopPropagation(); e.preventDefault(); eat = false; } }, true);
}

/* ---------- end of game ---------- */
let endUp = false, endLadder = false;
function confetti(){
  if (safe(() => matchMedia("(prefers-reduced-motion: reduce)").matches, false)) return;
  const box = el("div", "sh-confetti"); B.appendChild(box);
  const cols = ["#4a7a3a", "#b23a30", "#b07d2b", "#f6efdc", "#3c432e"];
  for (let i = 0; i < 70; i++){ const p = el("i"); p.style.cssText = "left:" + Math.random() * 100 + "%;background:" + cols[i % cols.length] + ";animation-delay:" + (Math.random() * .6).toFixed(2) + "s;animation-duration:" + (1.8 + Math.random() * 1.4).toFixed(2) + "s;transform:rotate(" + Math.round(Math.random() * 360) + "deg)"; box.appendChild(p); }
  setTimeout(() => box.remove(), 3800);
}
function checkEnd(){
  const ov = C.end && $(C.end); const up = vis(ov);
  if (up && !endUp){
    ov.classList.add("sh-end"); setPaused(false); buzz([18, 40, 18]);
    let fresh = false;
    const res = L && store.pending ? safe(L.result, null) : null;
    endLadder = !!res;
    if (res){
      store.games++; store.last = store.pending;
      if (res === "win"){ store.wins++; fresh = !store.beaten[store.pending]; store.beaten[store.pending] = 1; }
      const was = rungs().find((r) => r.d === store.pending), nx = nextRung(), all = rungs().every((r) => r.beaten);
      store.pending = null; keep(); titleSig = "";
      if (res === "win" && was){
        const note = el("p", "sh-rungnote", ic("star") + "<span><b>" + esc(was.name) + "</b> " + esc(w("beat")) + (all ? " · " + esc(w("cleared")) : fresh && nx ? " · " + esc(w("nextUp")) + " <b>" + esc(nx.name) + "</b>" : "") + "</span>");
        (ov.querySelector(".box") || ov).prepend(note);
      }
    }
    if (fresh || (C.endWon && safe(C.endWon, false))) confetti();
  }
  if (!up && endUp && mode === "game" && L && endLadder && store.last && !store.pending){ store.pending = store.last; keep(); }   // "play again" straight after a ladder game still counts; after any other game it does not
  if (!up){ endLadder = false; if (endUp && ov) for (const n of $$(".sh-rungnote", ov)) n.remove(); }
  endUp = up;
}

/* ---------- your turn ----------
   When the turn comes round to the player after at least four seconds of
   someone else's, a short two-note chime and one buzz. If the tab is hidden the
   page title carries a marker until they come back. The shell reads the turn
   from what each game already draws (a game can give its own myTurn()). */
const TURN = {
  p14:() => $$("#actions button, #gameScreen .stack-primary").some(vis),            // the action buttons are only drawn on the player's own turn
  sj:() => !!$("#felt .seatlbl.me.turn"),
  mj:() => !!$("#seat0 .plate.turn") || $$("#actions .btn").some(vis)                // their turn, or a call they are being offered
};
const isMine = typeof C.myTurn === "function" ? () => !!safe(C.myTurn, false) : TURN[C.id] ? () => !!safe(TURN[C.id], false) : null;
let mine = false, othersSince = 0, marked = null;
function chime(){
  const a = actx; if (!a || a.state !== "running" || !safe(C.soundOn, true)) return;
  const t = a.currentTime;
  [[740, 0], [988, .13]].forEach(([f, at]) => { const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(.14, t + at + .015); g.gain.exponentialRampToValueAtTime(.001, t + at + .22); o.connect(g); g.connect(a.destination); o.start(t + at); o.stop(t + at + .25); });
}
/* the marker in the page title: up while the tab is hidden and it is their turn */
function titleMark(on){
  if (marked && document.title === marked.now) document.title = marked.was;      // only undo our own title, never one the game has since set
  marked = null;
  if (!on) return;
  const was = document.title, now = "\u25CF " + w("yourTurn") + " \u00B7 " + was;
  marked = { was, now }; document.title = now;
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && marked){ titleMark(false); } });
function checkTurn(){
  if (!isMine) return;
  if (mode !== "game" || endUp){ mine = false; othersSince = 0; if (marked) titleMark(false); return; }
  const now = Date.now(), m = isMine();
  if (m && !mine && othersSince && now - othersSince >= 4000){
    chime(); buzz(60);
    if (document.hidden) titleMark(true);
    B.dispatchEvent(new CustomEvent("sh-turn"));
  }
  if (!m && (mine || !othersSince)) othersSince = now;
  if (!m && marked) titleMark(false);
  mine = m;
}

/* ---------- leaving a live game ---------- */
window.addEventListener("beforeunload", (e) => {
  if (mode !== "game" || endUp) return;
  if (!safe(C.guard, true)) return;            // a game that saves itself says so
  e.preventDefault(); e.returnValue = "";
});
/* ---------- offline: keep the last good copy of the game on the device ---------- */
if ("serviceWorker" in navigator && /^https:$/.test(location.protocol)) window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });

/* ---------- touch ---------- */
function buzz(p){ try { if (navigator.vibrate) navigator.vibrate(p); } catch(e){} }
document.addEventListener("pointerdown", (e) => { audio(); if (e.target.closest("button, .card, .tile")) buzz(8); }, { passive:true });
const rotate = el("div", "sh-rotate"); B.appendChild(rotate);

/* ---------- one pass after every change the game makes ---------- */
let busy = false;
function pass(){
  if (busy) return; busy = true;
  try {
    checkMode();
    if (mode === "title") drawTitle();
    if (B.dataset.shLang !== lang()){
      B.dataset.shLang = lang();
      if (resumeBtn) resumeBtn.innerHTML = ic("back") + "<span>" + esc(w("resume")) + "</span>";
      drawPauseNote();
      rotate.textContent = w("rotate"); optBack.lastChild.textContent = w("menu"); menuBtn.setAttribute("aria-label", w("menu")); mark.textContent = pick(C.mark);
    }
    if (C.labels) for (const sel in C.labels){ const b = $(sel), t = pick(C.labels[sel]); if (b && b.dataset.shLabel !== t) b.dataset.shLabel = t; }
    iconize(); faces(); scorePop(); move(); checkMoment(); checkEnd(); checkTurn();
    if (C.tick) safe(C.tick);
  } finally { busy = false; }
}
new MutationObserver((recs) => { for (const r of recs) if (r.type === "childList" && !(r.target.closest && r.target.closest(".sh-title, .sh-moments, .sh-av, .sh-say, .sh-stats"))){ cardsDirty = true; break; } pass(); }).observe(B, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:["class", "lang", "open"] });
pass();
})();
