/* The shared game shell for bryanzhang.fun: title screen, in-game menu, table
   moments, seat faces, icons and end-of-game polish. One file for all three
   games. Each game sets window.SHELL_CFG before this loads; the shell only
   talks to the game through its existing buttons and elements, so a game keeps
   working if this file fails to load. */
(function(){
"use strict";
/* ---------- window.SHELL: the few things a game may ask the shell for ----------
   SHELL.qr(text, sizePx) -> an <svg> holding a QR code for text, or null when
   the text is too long. SHELL.options() -> leave the title for the game's own
   setup screen. Both are safe to call at any time. */
const SHELL = window.SHELL = window.SHELL || {};
SHELL.options = () => false;                       // replaced below once the title exists

/* ---------- theme: light or dark ("olive night") ----------
   The setting lives under "sh-theme" ("auto" when missing, "light" or "dark"),
   shared by the three games and the site. The effective theme goes on the root
   element as data-theme, and every dark style is scoped under
   html[data-theme="dark"]. Each page sets it before first paint with an inline
   script in its head; this is the same rule for a page that lacks the script,
   plus the two meta tags and the live changes (the setting, another tab, the
   device on "auto"). SHELL.theme() reads the setting; SHELL.setTheme(v) changes it. */
const THEME_KEY = "sh-theme";
const darkMQ = (() => { try { return window.matchMedia("(prefers-color-scheme: dark)"); } catch(e){ return null; } })();
function themeSetting(){ try { const t = localStorage.getItem(THEME_KEY); return t === "dark" || t === "light" ? t : "auto"; } catch(e){ return "auto"; } }
function themeMeta(name, value){
  let m = document.querySelector('meta[name="' + name + '"]');
  if (!m){ m = document.createElement("meta"); m.name = name; document.head.appendChild(m); }
  if ((m.getAttribute("content") || "").toLowerCase() !== value.toLowerCase()) m.setAttribute("content", value);
}
function applyTheme(onlyIfUnset){
  const root = document.documentElement;
  let v = root.dataset.theme;
  if (!(onlyIfUnset === true && (v === "dark" || v === "light"))){
    const t = themeSetting();
    v = t === "dark" || (t !== "light" && !!darkMQ && darkMQ.matches) ? "dark" : "light";
    if (root.dataset.theme !== v) root.dataset.theme = v;
  }
  themeMeta("theme-color", v === "dark" ? "#23281A" : "#F3C6CF"); themeMeta("color-scheme", v);
}
applyTheme(true);
window.addEventListener("sh-theme", () => applyTheme());
window.addEventListener("storage", (e) => { if (e.key === THEME_KEY || e.key === null) applyTheme(); });
window.addEventListener("pageshow", (e) => { if (e.persisted) applyTheme(); });   // back from the hub, where the setting may have changed
if (darkMQ){ const onDevice = () => { if (themeSetting() === "auto") applyTheme(); }; if (darkMQ.addEventListener) darkMQ.addEventListener("change", onDevice); else if (darkMQ.addListener) darkMQ.addListener(onDevice); }
SHELL.theme = themeSetting;
SHELL.setTheme = (v) => {
  v = v === "dark" || v === "light" ? v : "auto";
  try { localStorage.setItem(THEME_KEY, v); } catch(e){}
  applyTheme();
  window.dispatchEvent(new Event("sh-theme"));
  return v;
};

/* A QR encoder: byte mode, error correction M, versions 1 to 10 (213 bytes),
   all eight masks scored by the standard's four penalty rules. */
const QR = (() => {
  /* per version: [ec codewords per block, blocks, data codewords per block, (longer blocks, their data codewords)] */
  const EC = [null, [10,1,16], [16,1,28], [26,1,44], [18,2,32], [24,2,43], [16,4,27], [18,4,31], [22,2,38,2,39], [22,3,36,2,37], [26,4,43,1,44]];
  const ALIGN = [null, [], [6,18], [6,22], [6,26], [6,30], [6,34], [6,22,38], [6,24,42], [6,26,46], [6,28,50]];
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
  function ecBytes(data, n){
    let gen = [1];
    for (let i = 0; i < n; i++){ const next = new Array(gen.length + 1).fill(0); for (let j = 0; j < gen.length; j++){ next[j] ^= gen[j]; next[j + 1] ^= mul(gen[j], EXP[i]); } gen = next; }
    const rem = new Array(n).fill(0);
    for (const d of data){ const f = d ^ rem.shift(); rem.push(0); for (let j = 0; j < n; j++) rem[j] ^= mul(gen[j + 1], f); }
    return rem;
  }
  const dataBytes = (v) => { const e = EC[v]; return e[1] * e[2] + (e[3] || 0) * (e[4] || 0); };
  const room = (v) => Math.floor((dataBytes(v) * 8 - 4 - (v < 10 ? 8 : 16)) / 8);
  function codewords(bytes, v){
    const e = EC[v], total = dataBytes(v), bits = [];
    const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    put(4, 4); put(bytes.length, v < 10 ? 8 : 16);
    for (const b of bytes) put(b, 8);
    put(0, Math.min(4, total * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8){ let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
    for (let pad = 0xEC; data.length < total; pad ^= 0xEC ^ 0x11) data.push(pad);
    const blocks = []; let at = 0;
    for (let g = 0; g < 2; g++) for (let i = 0; i < (e[1 + g * 2] || 0); i++){ const d = data.slice(at, at + e[2 + g * 2]); at += d.length; blocks.push({ d, e:ecBytes(d, e[0]) }); }
    const out = [];
    for (let i = 0; i < (e[4] || e[2]); i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
    for (let i = 0; i < e[0]; i++) for (const b of blocks) out.push(b.e[i]);
    return out;
  }
  const MASK = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
    (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0
  ];
  function build(cw, v, mask){
    const n = v * 4 + 17, m = [], fn = [];
    for (let y = 0; y < n; y++){ m.push(new Uint8Array(n)); fn.push(new Uint8Array(n)); }
    const set = (x, y, on) => { m[y][x] = on ? 1 : 0; fn[y][x] = 1; };
    for (let i = 0; i < n; i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }                      // timing
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){ const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    const al = ALIGN[v];
    for (let i = 0; i < al.length; i++) for (let j = 0; j < al.length; j++){
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue;   // the three finder corners
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    /* format information: level M (00) and the mask, BCH(15,5), written twice */
    const fdata = mask; let rem = fdata;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const fbits = ((fdata << 10) | rem) ^ 0x5412, fb = (i) => (fbits >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, fb(i));
    set(8, 7, fb(6)); set(8, 8, fb(7)); set(7, 8, fb(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, fb(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, fb(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, fb(i));
    set(8, n - 8, 1);                                                                                   // the module that is always dark
    if (v >= 7){                                                                                        // version information, BCH(18,6), written twice
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const vbits = (v << 12) | r;
      for (let i = 0; i < 18; i++){ const a = n - 11 + i % 3, b = Math.floor(i / 3), on = (vbits >>> i) & 1; set(a, b, on); set(b, a, on); }
    }
    /* the codewords, in the two-column zigzag from the bottom right, masked as they go down */
    let k = 0; const bitsN = cw.length * 8;
    for (let right = n - 1; right >= 1; right -= 2){
      if (right === 6) right = 5;
      for (let vert = 0; vert < n; vert++) for (let j = 0; j < 2; j++){
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - vert : vert;
        if (fn[y][x]) continue;
        const bit = k < bitsN ? (cw[k >>> 3] >>> (7 - (k & 7))) & 1 : 0; k++;
        m[y][x] = bit ^ (MASK[mask](x, y) ? 1 : 0);
      }
    }
    return m;
  }
  function penalty(m){
    const n = m.length; let p = 0, dark = 0;
    const line = (get) => {
      let run = 0, col = -1, hist = 0;
      for (let i = 0; i < n; i++){
        const c = get(i);
        if (c === col) run++; else { if (run >= 5) p += run - 2; col = c; run = 1; }
        hist = ((hist << 1) | c) & 0x7FF;
        if (i >= 10 && (hist === 0x5D0 || hist === 0x05D)) p += 40;                                     // 1011101 with four light modules on one side
      }
      if (run >= 5) p += run - 2;
    };
    for (let y = 0; y < n; y++){ line((i) => m[y][i]); line((i) => m[i][y]); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++){
      dark += m[y][x];
      if (x < n - 1 && y < n - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
    }
    return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
  }
  /* text -> { version, mask, size, rows } or null. forceMask is for tests. */
  return function(text, forceMask){
    const bytes = [...new TextEncoder().encode(String(text))];
    let v = 1; while (v <= 10 && room(v) < bytes.length) v++;
    if (v > 10) return null;
    const cw = codewords(bytes, v);
    let best = null;
    for (let mask = 0; mask < 8; mask++){
      if (forceMask != null && mask !== forceMask) continue;
      const rows = build(cw, v, mask), score = penalty(rows);
      if (!best || score < best.score) best = { version:v, mask, size:rows.length, rows, score };
    }
    return best;
  };
})();
SHELL.qrMatrix = (text, mask) => { try { const q = QR(text, mask); return q && { version:q.version, mask:q.mask, size:q.size, rows:q.rows.map((r) => [...r].join("")) }; } catch(e){ return null; } };
SHELL.qr = (text, sizePx) => {
  let q = null; try { q = QR(text); } catch(e){}
  if (!q) return null;
  const NS = "http://www.w3.org/2000/svg", quiet = 4, n = q.size + quiet * 2, px = Math.max(1, Math.round(+sizePx || 180));
  let d = "";
  for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++){
    if (!q.rows[y][x]) continue;
    let run = 1; while (x + run < q.size && q.rows[y][x + run]) run++;
    d += "M" + (x + quiet) + " " + (y + quiet) + "h" + run + "v1h-" + run + "z"; x += run - 1;
  }
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "sh-qr"); svg.setAttribute("viewBox", "0 0 " + n + " " + n); svg.setAttribute("width", px); svg.setAttribute("height", px);
  svg.setAttribute("role", "img"); const cfg = window.SHELL_CFG; let zh = /^zh/i.test(document.documentElement.lang || ""); try { if (cfg && typeof cfg.lang === "function") zh = cfg.lang() === "zh"; } catch(e){}
  svg.setAttribute("aria-label", (zh ? "二维码：" : "QR code: ") + text);
  svg.setAttribute("shape-rendering", "crispEdges");
  const bg = document.createElementNS(NS, "rect"); bg.setAttribute("width", n); bg.setAttribute("height", n); bg.setAttribute("style", "fill:var(--sh-qr-bg,#fcf4f4)"); svg.appendChild(bg);
  const fg = document.createElementNS(NS, "path"); fg.setAttribute("d", d); fg.setAttribute("style", "fill:var(--sh-qr-fg,#3c432e)"); svg.appendChild(fg);
  return svg;
};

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
  gear:'<circle cx="12" cy="12" r="2.6"/><circle cx="12" cy="12" r="6.6"/><path stroke-width="3" stroke-linecap="butt" d="M12 2.4v3M12 18.6v3M2.4 12h3M18.6 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M5.2 18.8l2.1-2.1M16.7 7.3l2.1-2.1"/>',   // a cog: ring, hub and eight square teeth (the plain rays read as a sun)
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
  en:{ stats:"stats", ladder:"ladder", beaten:"beaten", next:"next up", locked:"locked", vs:"vs", played:"ladder games", won:"won", close:"close", rotate:"turn your phone upright to play", startHere:"start here", champion:"ladder cleared", play:"play", online:"online", learn:"how to play", options:"options", menu:"menu", resume:"back to the table", home:"all games", ladderHow:"Beat each opponent in a solo game to climb. Rooms and dailies don't count. Progress stays on this device.", reset:"reset ladder", resetSure:"tap again to reset", beat:"beaten", nextUp:"next up", cleared:"ladder cleared", isNew:"new today", done:"done today", history:"what happened", first:"first time?", yourTurn:"your turn", paused:"paused", going:"the table keeps going while the menu is open", nextIn:"next in {t}", hr:"h", min:"m", allLadders:"every ladder", quick:"quick start", resumeGame:"resume", newGame:"new game", newSure:"tap again: the saved game is replaced", setupGame:"set up game", multi:"multiplayer", tutorial:"tutorial", newHere:"new here?", settings:"settings" },
  zh:{ stats:"战绩", ladder:"天梯", beaten:"已击败", next:"下一位", locked:"未解锁", vs:"对战", played:"天梯对局", won:"胜", close:"关闭", rotate:"请把手机竖过来玩", startHere:"从这里开始", champion:"天梯通关", play:"开始", online:"联机", learn:"怎么玩", options:"选项", menu:"菜单", resume:"回到牌桌", home:"全部游戏", ladderHow:"在单人对局中依次击败对手即可晋级。联机和每日一题不计入。进度只保存在这台设备上。", reset:"重置天梯", resetSure:"再点一次确认重置", beat:"已击败", nextUp:"下一位", cleared:"天梯通关", isNew:"今日新题", done:"今日已完成", history:"牌局记录", first:"第一次玩？", yourTurn:"轮到你了", paused:"已暂停", going:"菜单打开时，牌局仍在继续", nextIn:"{t}后更新", hr:" 小时", min:" 分钟", allLadders:"全部天梯", quick:"快速开始", resumeGame:"继续", newGame:"新开一局", newSure:"再点一次：已保存的对局会被替换", setupGame:"设置对局", multi:"多人联机", tutorial:"教程", newHere:"第一次玩？", settings:"设置" }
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
/* rung names that all begin with the same "riichi · " say it once: [the shared part, the names without it] */
const SEP = " \u00B7 ";
function splitNames(names){
  if (names.length < 2) return ["", names];
  let pre = names[0]; for (const n of names) while (pre && n.indexOf(pre) !== 0) pre = pre.slice(0, -1);
  const cut = pre.lastIndexOf(SEP);
  if (cut < 1 || names.some((n) => n.length <= cut + SEP.length)) return ["", names];
  return [pre.slice(0, cut), names.map((n) => n.slice(cut + SEP.length))];
}
/* every ladder the game has, when it has more than the one on the title (ladder.groups()) */
function ladderGroups(){
  const gs = L && typeof L.groups === "function" ? safe(() => L.groups(), null) : null;
  if (!Array.isArray(gs) || !gs.length) return null;
  return gs.map((g) => { const label = pick(g.label); return { label, rungs:(g.rungs || []).map((r, i) => { let name = pick(r.name); if (label && name.indexOf(label + SEP) === 0) name = name.slice(label.length + SEP.length); return { d:r.d, i, name, beaten:!!store.beaten[r.d] }; }) }; }).filter((g) => g.rungs.length);
}
function startRung(r){ store.pending = r.d; store.played = true; keep(); safe(() => L.start(r.d)); }
const dropPending = () => { if (store.pending || store.last){ store.pending = null; store.last = null; keep(); } };   // any game started outside the ladder forgets the last rung too
let mode = null;
let skipTitle = typeof C.skipTitle === "function" ? !!safe(C.skipTitle, false) : /[?&](room|daily)\b/.test(location.search);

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
/* leave the title for the game's own setup screen, optionally pressing or scrolling to something there */
function toOptions(tapSel, scrollSel){ dropPending(); setMode("options"); if (tapSel) tap(tapSel); const at = scrollSel && $(scrollSel); (at && vis(at) ? at : setup).scrollIntoView({ block:at ? "center" : "start" }); }
SHELL.options = () => { if (mode === "game" || !vis(setup)) return false; if (mode !== "options") toOptions(null); return true; };
/* SHELL.title() -> back to the title from the game's setup screen (not from a table) */
SHELL.title = () => { if (mode === "game" || !vis(setup)) return false; mode = null; setMode("title"); return true; };
const overlayUp = () => $$(".overlay").some(vis);
/* one of the game's own entries, started from the title. It may deal a table, put
   one of the game's overlays up over the title (closing it shows the title again),
   or change the game's setup screen, in which case the title steps aside for it. */
function act(x){
  dropPending();
  setup.inert = false;                                 // a game's own button is pressed for it
  if (typeof x === "function") safe(x); else tap(x);
  if (vis(game)) return checkMode();
  if (overlayUp()){ setup.inert = mode === "title"; return; }
  setMode("options"); window.scrollTo(0, 0); wentAway();
}
/* a step of the game's own setup screen reached straight from the title (its daily, its rooms): when the game
   says it is back at its first step (atHome()), the title comes back instead of the old options page */
let away = false;
function wentAway(){ away = typeof C.atHome === "function" && mode === "options" && !safe(C.atHome, true); }
function checkAway(){ if (!away) return; if (mode !== "options"){ away = false; return; } if (safe(C.atHome, false)){ away = false; mode = null; setMode("title"); } }
/* a screen of the game's own, reached from a row: a hook when the game has one, else its setup screen */
function screen(hook, tapSel, scrollSel){
  away = false;
  if (typeof hook !== "function"){ toOptions(tapSel, scrollSel); if (tapSel) wentAway(); return; }
  dropPending(); setMode("options"); safe(hook); window.scrollTo(0, 0);
}
const btnLines = (b) => { if (!b) return ["", ""]; const sub = b.querySelector("span:last-child"); const subT = sub ? sub.textContent.trim() : ""; let main = b.textContent.trim(); if (subT) main = main.slice(0, main.lastIndexOf(subT)).trim(); return [main.replace(EMOJI_RE, "").trim(), subT]; };
/* resume and daily: { label, sub, go } from the game (an object, or a function that returns one or null), or one of its buttons by selector */
function entry(v){
  if (typeof v === "function") v = safe(v, null);
  if (!v) return null;
  if (typeof v === "string"){ const b = $(v); if (!b || b.closest(".hidden")) return null; const t = btnLines(b); return { label:t[0], sub:t[1], go:() => tap(b) }; }
  return { label:pick(v.label), sub:pick(v.sub), go:v.go };
}
/* quick start: the game's quick hook ({ sub, go, warn }), else its play() with playSub under it. It deals the setup
   last played and is never a ladder game: those are started from the ladder sheet only. */
function quick(){
  const Q = C.quick || {};
  return {
    sub:pick(Q.sub != null ? Q.sub : C.playSub),
    warn:Q.warn ? pick(Q.warn) : "",
    go:() => { store.played = true; keep(); dropPending(); setup.inert = false; safe(Q.go || C.play); if (mode === "title" && !vis(game)) setup.inert = true; checkMode(); }
  };
}
/* the tutorial row says "new here?" until the tutorial has been opened once, or the game's own first-visit prompt was answered */
if (store.tut == null) store.tut = store.played || store.games ? 1 : 0;
const tutSeen = () => { if (!store.tut){ store.tut = 1; keep(); titleSig = ""; } };
let firstWas = false;
function watchFirst(){ if (!C.first || store.tut) return; const up = vis($(C.first.wrap)); if (firstWas && !up) tutSeen(); firstWas = up; }
/* where the ladder stands, for its row: "table 2 of 3" */
function ladderLine(){
  const rs = rungs(); if (!rs.length) return "";
  const [pre] = splitNames(rs.map((r) => r.name)), head = pre ? pre + SEP : "";
  if (rs.every((r) => r.beaten)) return head + w("cleared");
  const u = pick(L.unit), n = nextRung().i + 1;
  return head + (lang() === "zh" ? (u ? "第 " + n + " " + u + "，共 " + rs.length + " " + u : n + " / " + rs.length) : (u ? u + " " : "") + n + " of " + rs.length);
}
function titleState(){
  const resume = entry(C.resume), daily = entry(C.daily), q = quick();
  const tut = C.tutorial || (C.first && C.first.btn) || null, learn = C.howTo || C.learn || null;
  return { resume, daily, q, tut, learn:learn && learn !== tut ? learn : tut ? null : learn, multi:!!(C.multi || C.online || C.onlineAt), done:safe(C.dailyDone, null), word:safe(C.word, document.title), l:lang() };
}
let newArmed = 0;
function drawTitle(){
  const s = titleState();
  const sig = JSON.stringify([s.resume && [s.resume.label, s.resume.sub], s.daily && [s.daily.label, s.daily.sub], s.q.sub, s.q.warn, s.done, s.word, s.l, !!s.tut, !!s.learn, s.multi, store.beaten, store.tut, L ? ladderLine() : ""]);
  if (sig === titleSig && title.firstChild) return;
  const had = document.activeElement && title.contains(document.activeElement) ? document.activeElement.dataset.act : null;
  titleSig = sig; newArmed = 0;
  title.innerHTML = "";
  const btn = (cls, html, actName, fn) => { const b = el("button", cls, html); b.type = "button"; b.dataset.act = actName; b.addEventListener("click", fn); return b; };
  const top = el("div", "sh-top"); title.appendChild(top);
  const home = el("a", "sh-home", ic("back") + "<span>" + w("home") + "</span>"); home.href = "/games/"; top.appendChild(home);
  const tools = el("div", "sh-tools"); top.appendChild(tools);
  const gear = btn("sh-gear", ic("gear"), "settings", () => screen(C.settings, null, C.settingsAt)); gear.setAttribute("aria-label", w("settings")); gear.title = w("settings"); tools.appendChild(gear);
  if (C.setLang){
    const to = s.l === "zh" ? "en" : "zh";
    const lb = btn("sh-lang", to === "zh" ? "中文" : "English", "lang", () => { safe(() => C.setLang(to)); try { localStorage.setItem("sh-lang", to); } catch(e){} titleSig = ""; drawTitle(); const again = $(".sh-lang", title); if (again) again.focus({ preventScroll:true }); });
    lb.lang = to === "zh" ? "zh-Hans" : "en";
    tools.appendChild(lb);
  }
  const cols = el("div", "sh-cols"); title.appendChild(cols);
  const lead = el("div", "sh-lead"); cols.appendChild(lead);
  const hero = el("div", "sh-hero"); hero.setAttribute("aria-hidden", "true"); lead.appendChild(hero);
  for (const node of safe(C.hero, [])) hero.appendChild(node);
  lead.appendChild(el("h1", "sh-word", s.word));
  lead.appendChild(el("p", "sh-tag", esc(pick(C.tag))));
  /* 1. quick start, the only big button: one tap deals. With a saved game it is "resume", and "new game" sits under it */
  const main = el("div", "sh-main"); lead.appendChild(main);
  const bigHtml = (label, sub) => "<b>" + esc(label) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "");
  if (s.resume){
    main.appendChild(btn("sh-play", bigHtml(w("resumeGame"), [s.resume.sub && s.resume.label.toLowerCase().indexOf(w("resumeGame")) === 0 ? "" : s.resume.label, s.resume.sub].filter(Boolean).join(SEP)), "resume", () => { safe(s.resume.go); checkMode(); }));
    const ng = btn("sh-new", "<span>" + esc(w("newGame")) + "</span>" + (s.q.sub ? "<small>" + esc(s.q.sub) + "</small>" : ""), "play", () => {
      if (Date.now() - newArmed > 5000){ newArmed = Date.now(); ng.classList.add("armed"); ng.innerHTML = "<span>" + esc(s.q.warn || w("newSure")) + "</span>"; setTimeout(() => { if (ng.isConnected && Date.now() - newArmed >= 4900){ titleSig = ""; drawTitle(); } }, 5000); return; }
      s.q.go();
    });
    main.appendChild(ng);
  } else main.appendChild(btn("sh-play", bigHtml(w("quick"), s.q.sub), "play", s.q.go));
  /* 2 to 6. the rows */
  const nav = el("nav", "sh-rows"); nav.setAttribute("aria-label", pick(C.mark) || w("menu")); cols.appendChild(nav);
  const row = (actName, label, side, fn) => { const b = btn("sh-rowbtn", "<span class=\"sh-rl\">" + esc(label) + "</span>" + (side || "") + ic("go"), actName, fn); nav.appendChild(b); return b; };
  row("setup", w("setupGame"), "", () => screen(C.setupGame));
  if (s.multi) row("multi", w("multi"), "", () => screen(C.multi, C.online, C.onlineAt));
  if (s.tut) row("tutorial", w("tutorial"), store.tut ? "" : '<i class="sh-pill sh-newhere">' + esc(w("newHere")) + "</i>", () => { tutSeen(); act(s.tut); });
  if (L) row("ladder", w("ladder"), '<span class="sh-rs">' + esc(ladderLine()) + "</span>", showLadder);
  if (s.daily){
    const side = (s.done ? '<small class="sh-nextin">' + esc(untilNext()) + "</small>" : "") + (s.done != null ? '<i class="sh-pill' + (s.done ? " done" : "") + '">' + esc(w(s.done ? "done" : "isNew")) + "</i>" : "");
    row("daily", s.daily.label, side, () => act(s.daily.go));
  }
  /* quiet, at the bottom */
  const foot = el("div", "sh-foot"); title.appendChild(foot);
  if (s.learn) foot.appendChild(btn("sh-quiet", esc(w("learn")), "learn", () => act(s.learn)));
  foot.appendChild(btn("sh-quiet", esc(w("stats")), "stats", showStats));
  const credit = C.credit && $(C.credit);
  if (credit) title.appendChild(el("p", "sh-credit", credit.innerHTML));
  if (had){ const again = $('[data-act="' + had + '"]', title); if (again) again.focus({ preventScroll:true }); }
}

/* ---------- the ladder: its rungs, which is next, tap one to play it ----------
   A game with one ladder per variant (ladder.groups()) gets a switch across the
   top. Switching only changes which ladder is shown; nothing in the game changes
   until a rung is played. */
const ladBox = el("div", "sh-stats sh-ladview"); B.appendChild(ladBox);
let ladFrom = null, ladAt = null;
const hideLadder = () => { if (!ladBox.classList.contains("up")) return; ladBox.classList.remove("up"); ladBox.innerHTML = ""; if (!overlayUp()) title.inert = false; if (ladFrom && ladFrom.isConnected) ladFrom.focus({ preventScroll:true }); ladFrom = null; };
ladBox.addEventListener("click", (e) => { if (e.target === ladBox || e.target.closest(".sh-statsclose")) hideLadder(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideLadder(); });
function showLadder(){
  if (!L) return;
  const rs = rungs(), groups = ladderGroups();
  const here = groups ? groups.findIndex((g) => g.rungs.length === rs.length && g.rungs.every((r, i) => r.d === rs[i].d)) : -1;
  if (!ladBox.classList.contains("up")){ ladFrom = document.activeElement; ladAt = here < 0 ? 0 : here; }
  const g = groups ? groups[Math.max(0, Math.min(groups.length - 1, ladAt))] : null;
  const list = g ? g.rungs : rs, names = g ? list.map((r) => r.name) : splitNames(rs.map((r) => r.name))[1];
  const nextI = list.findIndex((r) => !r.beaten), all = nextI < 0;
  let h = '<div class="sh-statscard" role="dialog" aria-modal="true" aria-label="' + esc(w("ladder")) + '"><h2>' + esc(w("ladder")) + "</h2>";
  if (groups) h += '<div class="sh-ladtabs" role="group" aria-label="' + esc(w("allLadders")) + '">' + groups.map((x, i) => '<button type="button" data-g="' + i + '" aria-pressed="' + (x === g) + '">' + esc(x.label) + (x.rungs.every((r) => r.beaten) ? ic("star") : "") + "</button>").join("") + "</div>";
  h += '<p class="sh-ladline">' + esc(all ? w("cleared") : w("nextUp") + SEP + names[nextI]) + '</p><ol class="sh-ladlist">';
  list.forEach((r, i) => {
    const open = r.beaten || i === nextI, state = r.beaten ? "beaten" : open ? "next" : "locked";
    h += '<li><button type="button" class="sh-ladrow ' + state + '" data-i="' + i + '"' + (open ? "" : " disabled") + ">" + (r.beaten ? ic("star") : "<i>" + (i + 1) + "</i>") + "<span>" + esc(names[i]) + "</span><em>" + esc(w(state)) + "</em>" + (open ? ic("go") : "") + "</button></li>";
  });
  h += '</ol><p class="sh-statsnote">' + esc(w("ladderHow")) + '</p><button type="button" class="sh-statsclose">' + esc(w("close")) + "</button></div>";
  const keepFocus = ladBox.classList.contains("up") && document.activeElement && document.activeElement.dataset.g;
  ladBox.innerHTML = h; ladBox.classList.add("up");
  for (const b of $$(".sh-ladtabs button", ladBox)) b.addEventListener("click", () => { ladAt = +b.dataset.g; showLadder(); });
  for (const b of $$(".sh-ladrow:not(:disabled)", ladBox)) b.addEventListener("click", () => { const r = list[+b.dataset.i]; ladFrom = null; hideLadder(); startRung(r); checkMode(); });
  const to = keepFocus != null && keepFocus !== false ? $('.sh-ladtabs [data-g="' + keepFocus + '"]', ladBox) : $(".sh-ladrow.next", ladBox) || $(".sh-statsclose", ladBox);
  if (to) to.focus({ preventScroll:true });
}

/* ---------- stats: ladder progress plus whatever the game itself keeps ---------- */
const statsBox = el("div", "sh-stats"); B.appendChild(statsBox);
let statsFrom = null;
const hideStats = () => { if (!statsBox.classList.contains("up")) return; statsBox.classList.remove("up"); if (!overlayUp()) title.inert = false; if (statsFrom && statsFrom.isConnected) statsFrom.focus({ preventScroll:true }); statsFrom = null; };
statsBox.addEventListener("click", (e) => { if (e.target === statsBox || e.target.closest(".sh-statsclose")) hideStats(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hideStats(); });
function showStats(){
  let h = '<div class="sh-statscard" role="dialog" aria-label="' + esc(w("stats")) + '"><h2>' + esc(w("stats")) + "</h2>";
  if (L){
    const nr = nextRung(), rs = rungs(), [pre, shortNames] = splitNames(rs.map((r) => r.name)), groups = ladderGroups();
    h += '<h3>' + esc(w("ladder") + (pre ? SEP + pre : "")) + '</h3><ul class="sh-statsladder">';
    for (const r of rs) h += '<li class="' + (r.beaten ? "beaten" : "") + '">' + (r.beaten ? ic("star") : "<i>" + (r.i + 1) + "</i>") + "<span>" + esc(shortNames[r.i]) + "</span><em>" + esc(w(r.beaten ? "beaten" : r.i === nr.i ? "next" : "locked")) + "</em></li>";
    h += "</ul>";
    if (groups){                                   // one line per ladder: its name, a mark per rung, how many are beaten
      h += '<h3>' + esc(w("allLadders")) + '</h3><ul class="sh-statsladder sh-statsgroups">';
      for (const g of groups){
        const done = g.rungs.filter((r) => r.beaten).length, here = g.rungs.length === rs.length && g.rungs.every((r, i) => r.d === rs[i].d);
        h += '<li class="' + (done === g.rungs.length ? "beaten" : "") + (here ? " here" : "") + '" aria-label="' + esc(g.label + " — " + done + "/" + g.rungs.length + " " + w("beaten")) + '"><span>' + esc(g.label) + '</span><b aria-hidden="true">' + g.rungs.map((r) => r.beaten ? ic("star") : "<i>" + (r.i + 1) + "</i>").join("") + "</b><em>" + done + "/" + g.rungs.length + "</em></li>";
      }
      h += "</ul>";
    }
    h += '<p class="sh-statsnote">' + esc(w("ladderHow")) + "</p>";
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
/* how loud the shell's own sounds are: the game's sound level (0..1) when it gives one */
const level = () => { const v = Number(safe(C.soundLevel, 1)); return v >= 0 && v <= 1 ? v : 1; };
function snap(){
  const a = actx, lv = level(); if (!a || a.state !== "running" || !lv) return;
  const t = a.currentTime, len = Math.floor(a.sampleRate * .05), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = C.clack ? 3100 : 1700; f.Q.value = C.clack ? 2.2 : .9;
  const g = a.createGain(); g.gain.value = (C.clack ? .5 : .32) * lv;
  src.connect(f); f.connect(g); g.connect(a.destination); src.start(t);
  if (C.clack){ const o = a.createOscillator(), og = a.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(520, t + .045); og.gain.setValueAtTime(.16 * lv, t); og.gain.exponentialRampToValueAtTime(.001, t + .06); o.connect(og); og.connect(a.destination); o.start(t); o.stop(t + .07); }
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
  const a = actx, lv = level(); if (!a || a.state !== "running" || !safe(C.soundOn, true) || !lv) return;
  const t = a.currentTime;
  [[740, 0], [988, .13]].forEach(([f, at]) => { const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, .14 * lv), t + at + .015); g.gain.exponentialRampToValueAtTime(.001, t + at + .22); o.connect(g); g.connect(a.destination); o.start(t + at); o.stop(t + at + .25); });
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
/* https only. On a developer's own machine (localhost) it registers when the address carries ?sw=1, so it can be tested. */
const swOK = location.protocol === "https:" || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]sw=1(&|$)/.test(location.search));
if ("serviceWorker" in navigator && swOK) window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });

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
    watchFirst(); checkAway();
    if (mode === "title") drawTitle();
    { const over = mode === "title" && (overlayUp() || statsBox.classList.contains("up") || ladBox.classList.contains("up")); if (title.inert !== over) title.inert = over; }   // an overlay or a sheet over the title: keep the keyboard in it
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
