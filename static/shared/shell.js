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
  en:{ play:"play", online:"online", learn:"how to play", options:"options", menu:"menu", resume:"back to the table", home:"bryanzhang.fun", isNew:"new today", done:"done today", history:"what happened", first:"first time?" },
  zh:{ play:"开始", online:"联机", learn:"怎么玩", options:"选项", menu:"菜单", resume:"回到牌桌", home:"bryanzhang.fun", isNew:"今日新题", done:"今日已完成", history:"牌局记录", first:"第一次玩？" }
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
if (C.css){ const st = el("style"); st.textContent = C.css; document.head.appendChild(st); }
let mode = null;
let skipTitle = /[?&](room|daily)\b/.test(location.search);

const title = el("div", "sh-title");
B.appendChild(title);
const menuBtn = el("button", "sh-menubtn sh-noic", ic("menu")); menuBtn.type = "button";
B.appendChild(menuBtn);
const mark = el("div", "sh-mark"); B.appendChild(mark);
const moments = el("div", "sh-moments"); moments.setAttribute("aria-hidden", "true"); B.appendChild(moments);

function setMode(m){
  if (m === mode) return;
  mode = m;
  B.classList.toggle("sh-is-title", m === "title");
  B.classList.toggle("sh-is-options", m === "options");
  B.classList.toggle("sh-is-game", m === "game");
  if (m !== "game") B.classList.remove("sh-paused");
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
let titleSig = "";
function titleState(){
  const g = (sel) => { const b = sel && $(sel); return b && !b.closest(".hidden") ? b : null; };
  const resume = g(C.resume), daily = g(C.daily), first = C.first && vis($(C.first.wrap)) ? $(C.first.btn) : null;
  const lines = (b) => { if (!b) return ["", ""]; const sub = b.querySelector("span:last-child"); const subT = sub ? sub.textContent.trim() : ""; let main = b.textContent.trim(); if (subT) main = main.slice(0, main.lastIndexOf(subT)).trim(); return [main.replace(EMOJI_RE, "").trim(), subT]; };
  return { resume, daily, first, resumeT:lines(resume), dailyT:lines(daily), firstT:first ? first.textContent.trim() : "", done:safe(C.dailyDone, null), word:safe(C.word, document.title), l:lang() };
}
function drawTitle(){
  const s = titleState();
  const sig = JSON.stringify([s.resumeT, s.dailyT, s.firstT, s.done, s.word, s.l, !!s.resume, !!s.daily]);
  if (sig === titleSig && title.firstChild) return;
  titleSig = sig;
  title.innerHTML = "";
  const home = el("a", "sh-home", ic("back") + "<span>" + w("home") + "</span>"); home.href = "/"; title.appendChild(home);
  const hero = el("div", "sh-hero"); title.appendChild(hero);
  for (const node of safe(C.hero, [])) hero.appendChild(node);
  title.appendChild(el("h1", "sh-word", s.word));
  title.appendChild(el("p", "sh-tag", esc(pick(C.tag))));
  const main = el("div", "sh-main"); title.appendChild(main);
  const big = (cls, label, sub, fn) => { const b = el("button", cls, "<b>" + esc(label) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "")); b.type = "button"; b.addEventListener("click", fn); main.appendChild(b); return b; };
  if (s.resume){
    big("sh-play", s.resumeT[0], s.resumeT[1], () => tap(s.resume));
    big("sh-second", w("play"), pick(C.playSub), () => safe(C.play));
  } else {
    big("sh-play", w("play"), pick(C.playSub), () => safe(C.play));
  }
  if (s.daily){
    const d = big("sh-daily", s.dailyT[0], s.dailyT[1], () => tap(s.daily));
    d.insertAdjacentHTML("afterbegin", ic("cal"));
    if (s.done != null) d.insertAdjacentHTML("beforeend", '<i class="sh-pill' + (s.done ? " done" : "") + '">' + esc(w(s.done ? "done" : "isNew")) + "</i>");
  }
  if (s.first){ const f = el("button", "sh-first", "<span>" + esc(w("first")) + "</span> <b>" + esc(s.firstT) + "</b>" + ic("go")); f.type = "button"; f.addEventListener("click", () => tap(s.first)); main.appendChild(f); }
  const row = el("div", "sh-row"); title.appendChild(row);
  const small = (icon, label, fn) => { const b = el("button", "sh-small", ic(icon) + "<span>" + esc(label) + "</span>"); b.type = "button"; b.addEventListener("click", fn); row.appendChild(b); };
  const toOptions = (tapSel, scrollSel) => { setMode("options"); if (tapSel) tap(tapSel); const at = scrollSel && $(scrollSel); (at && vis(at) ? at : setup).scrollIntoView({ block:at ? "center" : "start" }); };
  if (C.online || C.onlineAt) small("globe", w("online"), () => toOptions(C.online, C.onlineAt));
  if (C.learn) small("help", w("learn"), () => { setMode("options"); tap(C.learn); });
  small("sliders", w("options"), () => toOptions(null));
  const credit = C.credit && $(C.credit);
  if (credit) title.appendChild(el("p", "sh-credit", credit.innerHTML));
}

/* a "menu" chip at the top of the full setup screen, to get back to the title */
const optbar = el("div", "sh-optbar");
const optBack = el("button", "sh-optback sh-noic", ic("back") + "<span></span>"); optBack.type = "button";
optBack.addEventListener("click", () => { safe(C.resetSetup); mode = null; setMode("title"); });
optbar.appendChild(optBack);
(setup.querySelector(".wrap") || setup).prepend(optbar);

/* ---------- in-game menu: the old toolbar becomes one sheet behind one button ---------- */
const bar = $(C.topbar || ".topbar", game);
let resumeBtn = null;
if (bar){
  B.appendChild(bar);                              // out of the scaled table, so it can cover the screen
  bar.classList.add("sh-sheet");
  resumeBtn = el("button", "sh-resume sh-noic", ""); resumeBtn.type = "button";
  resumeBtn.addEventListener("click", () => B.classList.remove("sh-paused"));
  bar.prepend(resumeBtn);
  const logWrap = C.log && $(C.log);
  if (logWrap){ logWrap.classList.add("sh-log"); bar.appendChild(logWrap); if (logWrap.tagName === "DETAILS") logWrap.open = true; }
  bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && C.closeOn && b.matches(C.closeOn)) B.classList.remove("sh-paused"); });
}
menuBtn.addEventListener("click", () => B.classList.toggle("sh-paused"));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") B.classList.remove("sh-paused"); });

/* ---------- moments: the newest log line, shown over the table for a beat ---------- */
let lastLine = null, momentTimer = 0, momentArmed = false;
function newestLine(){
  const ul = C.logList && $(C.logList); if (!ul) return null;
  const li = C.logNewest === "last" ? ul.lastElementChild : ul.firstElementChild;
  return li ? li.textContent.trim() : null;
}
function checkMoment(){
  if (mode !== "game") { lastLine = newestLine(); momentArmed = false; return; }
  const line = newestLine();
  if (line === lastLine) return;
  lastLine = line;
  if (!momentArmed){ momentArmed = true; return; }  // the lines already there when the table opens are not news
  if (!line) return;
  const text = C.moment ? safe(() => C.moment(line), null) : line;
  if (!text) return;
  moments.innerHTML = "";
  const pill = el("div", "sh-moment"); pill.textContent = text; moments.appendChild(pill);
  clearTimeout(momentTimer);
  momentTimer = setTimeout(() => { pill.classList.add("out"); setTimeout(() => pill.remove(), 260); }, Math.min(3200, 1300 + text.length * 28));
}

/* ---------- faces: every seat gets one, drawn from the name ---------- */
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const faceCache = {};
function face(name){
  if (faceCache[name]) return faceCache[name];
  const h = hash(name), robot = /robo|bot\b|comput|cpu|机器|电脑/i.test(name);
  let s;
  if (robot){
    const visor = /cpa/i.test(name), specs = /dr\.?|wang|博士/i.test(name);
    s = '<path d="M16 3v4" stroke="#3c432e" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="3" r="2" fill="#b23a30"/>' +
        '<rect x="5" y="8" width="22" height="19" rx="6" fill="#f6efdc" stroke="#3c432e" stroke-width="2"/>' +
        (visor ? '<path d="M3.5 13h25l-2.5-5.5h-20z" fill="#4a7a3a" stroke="#3c432e" stroke-width="1.5" stroke-linejoin="round"/>' : "") +
        '<g class="sh-eyes"><circle cx="12" cy="17" r="2.2" fill="#3c432e"/><circle cx="20" cy="17" r="2.2" fill="#3c432e"/></g>' +
        (specs ? '<g fill="none" stroke="#3c432e" stroke-width="1.3"><circle cx="12" cy="17" r="4"/><circle cx="20" cy="17" r="4"/></g>' : "") +
        '<path d="M12 22.5h8" stroke="#3c432e" stroke-width="2" stroke-linecap="round"/>';
  } else {
    const skin = ["#f6dfc8", "#f0cfa8", "#e2b48a", "#c9946a"][h % 4], hair = ["#2e2a26", "#5a3b25", "#3c432e", "#8a5a2b"][(h >> 3) % 4], style = (h >> 6) % 3;
    const top = style === 0 ? '<path d="M5.5 15a10.5 10.5 0 0 1 21 0c-3-4.5-7-5.5-10.5-5.5S8.5 10.5 5.5 15z" fill="' + hair + '"/>'
              : style === 1 ? '<path d="M5.5 16a10.5 10.5 0 0 1 21 0v6c-1.5-6-2-9-5-10.5-4 1.5-9 1-11 .5-3 1.5-3.5 5-5 10z" fill="' + hair + '"/>'
              : '<path d="M6 13.5a10.5 10.5 0 0 1 20 0c-2-1.5-4.5-2-6-4.5-3 3.5-9 4.5-14 4.5z" fill="' + hair + '"/><circle cx="16" cy="4.5" r="3" fill="' + hair + '"/>';
    s = '<circle cx="16" cy="17" r="10.5" fill="' + skin + '" stroke="#3c432e" stroke-width="2"/>' + top +
        '<g class="sh-eyes"><circle cx="12.5" cy="18" r="1.5" fill="#3c432e"/><circle cx="19.5" cy="18" r="1.5" fill="#3c432e"/></g>' +
        '<path d="M12.5 22c2 2 5 2 7 0" fill="none" stroke="#3c432e" stroke-width="1.6" stroke-linecap="round"/>';
  }
  return (faceCache[name] = '<svg viewBox="0 0 32 32" aria-hidden="true">' + s + "</svg>");
}
function faces(){
  if (!C.names || mode !== "game") return;
  for (const nm of $$(C.names)){
    if (nm.querySelector(".sh-av")) continue;
    const name = safe(() => C.fullName ? C.fullName(nm) : null, null) || nm.textContent.trim();
    if (!name) continue;
    nm.prepend(el("span", "sh-av", face(name)));
  }
}

/* ---------- numbers that change get a small pop ---------- */
let scoreMemo = [];
function scorePop(){
  if (!C.score || mode !== "game") return;
  const now = $$(C.score);
  now.forEach((e, i) => { const t = e.textContent; if (scoreMemo[i] != null && scoreMemo[i] !== t && !e.classList.contains("sh-pop")) e.classList.add("sh-pop"); });
  scoreMemo = now.map((e) => e.textContent);
}

/* ---------- once-only entrances for things the game redraws every frame ---------- */
const onceMemo = {};
function once(){
  if (!C.once || mode !== "game") return;
  for (const o of C.once){
    const e = $(o.sel), sig = e ? safe(() => o.sig(e), "") : "";
    if (e && sig !== onceMemo[o.sel] && onceMemo[o.sel] !== undefined) e.classList.add(o.cls);
    onceMemo[o.sel] = sig;
  }
}

/* ---------- end of game ---------- */
let endUp = false;
function confetti(){
  const box = el("div", "sh-confetti"); B.appendChild(box);
  const cols = ["#4a7a3a", "#b23a30", "#b07d2b", "#f6efdc", "#3c432e"];
  for (let i = 0; i < 70; i++){ const p = el("i"); p.style.cssText = "left:" + Math.random() * 100 + "%;background:" + cols[i % cols.length] + ";animation-delay:" + (Math.random() * .6).toFixed(2) + "s;animation-duration:" + (1.8 + Math.random() * 1.4).toFixed(2) + "s;transform:rotate(" + Math.round(Math.random() * 360) + "deg)"; box.appendChild(p); }
  setTimeout(() => box.remove(), 3800);
}
function checkEnd(){
  const ov = C.end && $(C.end); const up = vis(ov);
  if (up && !endUp){ ov.classList.add("sh-end"); B.classList.remove("sh-paused"); if (C.endWon && safe(C.endWon, false)) confetti(); buzz([18, 40, 18]); }
  endUp = up;
}

/* ---------- touch ---------- */
function buzz(p){ try { if (navigator.vibrate) navigator.vibrate(p); } catch(e){} }
document.addEventListener("pointerdown", (e) => { if (e.target.closest("button, .card, .tile")) buzz(8); }, { passive:true });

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
      optBack.lastChild.textContent = w("menu"); menuBtn.setAttribute("aria-label", w("menu")); mark.textContent = pick(C.mark);
    }
    if (C.labels) for (const sel in C.labels){ const b = $(sel), t = pick(C.labels[sel]); if (b && b.dataset.shLabel !== t) b.dataset.shLabel = t; }
    iconize(); faces(); scorePop(); once(); checkMoment(); checkEnd();
    if (C.tick) safe(C.tick);
  } finally { busy = false; }
}
new MutationObserver(pass).observe(B, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:["class", "lang", "open"] });
pass();
})();
