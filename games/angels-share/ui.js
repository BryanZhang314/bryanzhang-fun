/* The page: draws the state, passes presses to the rules in engine.js. */
(() => {
const $ = (q, r) => (r || document).querySelector(q), $$ = (q, r) => [...(r || document).querySelectorAll(q)];
const KEY = "angels-share-rough-v4", DAY = "angels-share-daily-v4", BOOK = "angels-share-record", CREW = "angels-share-crew", FOUND = "angels-share-wines", SEEN = "angels-share-seen", EARLY = "angels-share-starter", { PEOPLE, SK, FOES, BOTTLES, ITEMS, CELLARS } = AS, box = $("#play");
let s = null, truth = null, sel = null, arm = null, info = null, undo = [], busy = false, sure = false, step = 0, saved = null, msg = "", skip = null, after = "", nudge = "", leafEnd = 0, asked = 0;
let team = ["cooper", "auditor", "ratter", "nun"];
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const write = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) {} };
/* Moritz's crates: what's been opened up so far, corks towards the next one, and crates waiting. Records from before there were crates start over (Bryan, Dec 26). The old ones are kept under one key, not thrown away */
const HOME = "angels-share-home", OLDER = "angels-share-before";
if (!read(HOME)) { const o = {}; [KEY, DAY, BOOK, CREW, FOUND, SEEN, EARLY].forEach(k => { const v = read(k); if (v) { o[k] = v; write(k, null); } }); if (Object.keys(o).length) write(OLDER, o); write(HOME, { corks: 0, boxes: 0, n: 0, open: [] }); }
/* for testers. The report is only ever copied, never sent, and they can read it before they paste it */
/* on bryanzhang.fun the page says so, and the bits for testers stay out of sight */
const SITE = document.documentElement.hasAttribute("data-site"), OFF = SITE ? " hidden" : "";
const VERSION = "Alpha 18, 29 December 2026", slips = [];
addEventListener("error", e => { if (slips.length < 5) slips.push(`${e.message} (${String(e.filename || "").split("/").pop()}:${e.lineno})`); }); addEventListener("unhandledrejection", e => { if (slips.length < 5) slips.push("Promise: " + (e.reason && e.reason.message || e.reason)); });
const note = t => { const S = truth || s; if (S) S.trail = (S.trail || []).concat(t).slice(-14); };
const home0 = () => Object.assign({ corks: 0, boxes: 0, n: 0, open: [], orders: [], filled: 0 }, read(HOME) || {}), stillShut = H => AS.locks().filter(x => !H.open.includes(x)).length;
/* ---------- going back. Anything since the last fight can be undone, one choice at a time: a reward, a path, a purchase, a room, and going into a fight until its first round ends, so you can look at the enemies and go back to change your line.
   Bryan, Dec 29: "I don't want it to be fully forgiving, but any mistakes before the start of a fight should be able to be redone". A round that has ended, a won fight, a lost run a story room once you've seen how it turned out, a bottle with no label once it's open and new stock from Moritz stay as they are.
   save() runs after every change, so it's what notices one. past holds how things stood before each ---------- */
const PAST = "angels-share-back", pastKey = x => PAST + (x.daily ? "-day" : ""), DEEP1 = 40; let past = [], prev = null, hush = 0;
const backs = x => !!x && !x.lesson && !x.puzzle && !x.filed, canBack = () => backs(s) && past.length > 0;
const signOf = x => x.phase === "fight" ? `f${x.floor}.${x.fights}.${x.fight.round}` : JSON.stringify([x.phase, x.at, x.floor, x.fights, x.party.map(p => [p.id, p.hp, p.max, p.skills, p.up, p.tw, p.path, p.items]), x.bag, x.bottles, x.str, x.laid, x.coins, x.candle, x.wax, x.offer, x.shop, x.tale, x.pop]);
const keepPast = () => write(pastKey(s), past.length ? { seed: s.seed, L: past } : null), findPast = x => { const o = x && read(pastKey(x)); return backs(x) && o && o.seed === x.seed && Array.isArray(o.L) ? o.L : []; };
/* what can't be undone, because it was a gamble or you now know something you didn't */
const sealed = (a, b) => a.phase === "fight" || b.phase === "told" || b.pop && !a.pop || a.shop && b.shop && a.shop.again !== b.shop.again;
function remember1(t) {
  if (!backs(t)) { prev = null; hush = 0; return; } const at = signOf(t); if (prev && prev.at !== at && sealed(prev.s, t)) { past = []; keepPast(); } else if (prev && prev.at !== at && !hush && prev.phase !== "told") { past = past.concat(prev.s).slice(-DEEP1); keepPast(); }
  hush = 0; prev = { at, phase: t.phase, s: AS.clone(t) };
}
/* put things back as they were before the last choice */
function goBack() {
  if (!canBack() || busy) return; const room = s.phase === "fight" && !s.fight.flee ? s.at : null; s = AS.clone(past[past.length - 1]); past = room ? [] : past.slice(0, -1);
  /* out of a fight, it's only to change the line or what they carry: the same fight is still next, and nothing before it can be changed */
  if (room && s.phase === "map") s.bound = room[1]; keepPast(); $$(".sheet").forEach(n => n.remove());
  undo = []; truth = null; prev = null; skip = null; look = null; picked = ""; held = null; sel = null; arm = null; info = null; sure = false; msg = ""; told = ""; after = ""; paid = ""; SND.play("swap"); draw(); window.scrollTo(0, 0);
}
const pack = () => { const t = truth || s; return t && t.phase !== "end" && !t.lesson ? { s: t, undo: undo.slice(-6) } : null; };
/* the creatures you've met, the skills you've had and the things you've found, for the cellar book. A run you tried costs nothing to remember */
const keepBook = () => { if (!s || s.puzzle) return; let n = 0; const put = (k, L) => { const have = seen[k] = seen[k] || []; L.forEach(x => { if (!have.includes(x)) { have.push(x); n++; } }); };
  if (s.fight) put("foes", s.fight.foes.filter(f => !f.husk).map(f => f.k)); put("skills", s.party.flatMap(p => p.skills)); put("ways", s.party.map(p => p.path).filter(Boolean)); put("things", (s.found || []).concat(s.party.flatMap(p => p.items || []), s.bag || [])); if (n) write(SEEN, seen); };
const keyOf = x => x && x.daily ? DAY : KEY, save = () => { if (s && s.puzzle) return; keepBook(); if (s) remember1(truth || s); if (s && s.starter) write(EARLY, { s: truth || s }); if (s && !s.lesson) write(keyOf(truth || s), pack()); };
/* what you've done so far: runs, wins, the best at each level, and each day's run */
const book0 = () => Object.assign({ runs: 0, wins: 0, top: 0, best: {}, days: {} }, read(BOOK) || {});
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const streak = R => { let n = 0; const d = new Date(); if (!R.days[today()]) d.setDate(d.getDate() - 1); for (;; d.setDate(d.getDate() - 1)) { const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; if (!R.days[k]) return n; n++; } };
/* ---------- Moritz's orders: three small jobs, kept from run to run. What this run adds is worked out from the run itself, less anything it had already done when the order arrived ---------- */
const jobsOn = () => book0().runs > 0 && stillShut(home0()) > 0;
const doneOf = (o, x) => { const d = AS.ORDERS[o.k], live = x && !x.lesson && !x.filed ? Math.max(0, d.of(x) - (!d.once && o.seed === x.seed ? o.base : 0)) : 0; return Math.min(d.n, (d.once ? 0 : o.got) + live); };
const payCorks = (H, n) => { H.corks += n; while (H.corks >= AS.CRATE && stillShut(H) > H.boxes) { H.corks -= AS.CRATE; H.boxes++; } };
/* pays for whatever is finished and hands out new ones. Returns what was filled */
function orders(x) {
  if (!jobsOn()) return []; const H = home0(), out = []; let n = 0; H.orders = H.orders.filter(o => AS.ORDERS[o.k]); const add = () => { for (let i = 0; i < 30 && H.orders.length < 3; i++) { const k = AS.orderFor(H.turn = (H.turn || 0) + 1, H.orders.map(o => o.k).concat(out), [...met]); if (!k) return; const d = AS.ORDERS[k], at = x && !x.lesson ? d.of(x) : 0; if (d.once && at >= d.n) continue; H.orders.push({ k, got: 0, base: at, seed: x ? x.seed : 0 }); n++; } };
  add(); H.orders.slice().forEach(o => { if (doneOf(o, x) < AS.ORDERS[o.k].n) return; H.orders.splice(H.orders.indexOf(o), 1); H.filled++; out.push(o.k); payCorks(H, AS.ORDER_PAY); }); if (out.length) { add(); x.jobs = (x.jobs || []).concat(out); }
  if (n || out.length) write(HOME, H); return out;
}
const bank = x => { const H = home0(); H.orders.forEach(o => { if (!AS.ORDERS[o.k].once) o.got = doneOf(o, x); }); write(HOME, H); };
/* Moritz explains the jobs himself until the first one is done. Not in the menu, where there's no room */
function jobsBox(x, small) {
  if (!jobsOn()) return ""; const H = home0(), old = (x && x.jobs) || []; if (!H.orders.length && !old.length) return "";
  return `<section class="jobs"><h3>Jobs for Moritz</h3>${!small && !H.filled && !old.length ? `<div class="tip1"><span>${ART.svg("moritz")}</span><p><b>Moritz:</b> Do these for me on any run. I pay ${AS.ORDER_PAY} corks each.</p></div>` : `<p class="small">${AS.ORDER_PAY} corks each.</p>`}<ul>${old.map(k => `<li class="done1"><span>${AS.ORDERS[k].say}</span><b>Done</b></li>`).join("")}${H.orders.map(o => { const d = AS.ORDERS[o.k], n = doneOf(o, x); return `<li><span>${d.say}</span><b>${n}/${d.n}</b><i style="--p:${n / d.n}"></i></li>`; }).join("")}</ul></section>`;
}
/* a line that slides in over the page for a few seconds */
function toast(html) { $$(".toast1").forEach(x => x.remove()); const n = document.createElement("div"); n.className = "toast1"; n.setAttribute("role", "status"); n.innerHTML = html; document.body.appendChild(n); setTimeout(() => n.remove(), 4200); }
function checkOrders() { if (!s || s.puzzle || s.lesson || busy || s.phase === "fight" || s.phase === "end" || s.filed) return; const L = orders(s); if (!L.length) return; save(); SND.phrase("best"); toast(`<b>${L.length > 1 ? "Jobs" : "Job"} done for Moritz:</b> ${L.map(k => AS.ORDERS[k].say.replace(/^./, c => c.toLowerCase())).join(", and ")}. <span>You get ${AS.ORDER_PAY * L.length} corks ${gl("cork")}</span>`); }
/* how many runs somebody starts without closing the page: it goes in the feedback, because it's the best sign of whether they want another go */
const sat = add => { let o = { n: 0, at: Date.now() }; try { o = JSON.parse(sessionStorage.getItem("angels-share-sitting")) || o; if (add) { o.n++; sessionStorage.setItem("angels-share-sitting", JSON.stringify(o)); } } catch (e) {} return o; };
/* a finished run goes in the record once */
function file(x) {
  if (!x || x.filed || x.lesson) return; orders(x); bank(x); x.filed = 1; remember(x); const R = book0(); x.bests = []; if (x.won) { const y = AS.vintage(x), L = x.level || 0, Y = R.years = R.years || {}; x.yearWas = Y[L]; if (Y[L] === undefined || y.n > Y[L]) Y[L] = y.n; } const best = (k, v, say) => { const was = R[k] || 0; if (v > was) { if (R.runs && was) x.bests.push(say(v, was)); R[k] = v; } }; best("far", x.fights || 0, (v, was) => `${v} fights won (it was ${was})`); best("hit", x.top || 0, (v, was) => `a ${v}-damage hit (it was ${was})`); { const z = x.score = AS.score(x).sum, was = R.score || 0; x.was = was; if (z > was) R.score = z; } R.runs++; x.news = ""; { const H = home0(); x.corks = AS.corks(x); payCorks(H, x.corks); if (!x.daily) { const D = Object.entries(x.did || {}).sort((a, b) => b[1] - a[1])[0]; H.last = { won: x.won ? 1 : 0, lost: x.lost.map(l => l.id), best: D ? D[0] : "", n: D ? D[1] : 0, fresh: 1 }; } write(HOME, H); }
  if (x.won && !x.daily && !met.has(AS.BEYOND.angel)) { x.prize = AS.BEYOND.angel; meet(x.prize); }
  if (x.won) { R.wins++; const L = x.level || 0, was = R.best[L]; if (!was || x.rounds < was) R.best[L] = x.rounds; if (!x.daily && L === R.top && L < AS.LEVELS.length - 1) { R.top = L + 1; x.news = `Level ${L + 1} is open. ${AS.LEVELS[L + 1]}${!L && !met.has(AS.BEYOND.level) ? ", and somebody new is locked up down there" : ""}.`; } }
  if (x.daily) { R.days[x.daily] = { won: x.won ? 1 : 0, floor: x.floor + 1, rounds: x.rounds || 0, score: x.score }; write(DAY, null); } write(BOOK, R);
}
/* lending the game to someone: your things are put aside under one key, and come back when you ask */
const MINE = "angels-share-mine", ALL_KEYS = [KEY, DAY, BOOK, CREW, FOUND, SEEN, EARLY, HOME, PAST, PAST + "-day"], lent = () => !!read(MINE);
const wipe = () => ALL_KEYS.forEach(k => localStorage.removeItem(k)), again = () => { s = null; truth = null; saved = null; box.innerHTML = '<p class="small" style="padding:40px;text-align:center">One moment.</p>'; location.reload(); };
function lend() { try { const o = {}; ALL_KEYS.forEach(k => { const v = localStorage.getItem(k); if (v !== null) o[k] = v; }); localStorage.setItem(MINE, JSON.stringify(o)); if (!lent()) return; wipe(); } catch (e) { return; } again(); }
function nextGuest() { try { wipe(); } catch (e) { return; } again(); }
function giveMine() { try { const o = read(MINE); if (!o) return; wipe(); Object.keys(o).forEach(k => localStorage.setItem(k, o[k])); localStorage.removeItem(MINE); } catch (e) { return; } again(); }
let level = Math.min(book0().top, (read(BOOK) || {}).level || 0);
/* every wine you've ever opened stays in the cellar book */
const opened = new Set(((read(FOUND) || {}).open || []).filter(b => BOTTLES[b]));
const keepWine = () => { if (!s || s.puzzle || s.lesson) return; const n = opened.size; s.bottles.concat(AS.racked(s).map(x => x.b)).forEach(b => opened.add(b)); if (opened.size > n) write(FOUND, { open: [...opened] }); };
/* who you've met. The first four are always there */
const met = new Set(AS.FIRST.concat(((read(CREW) || {}).open || []).filter(k => PEOPLE[k])));
const meet = k => { met.add(k); write(CREW, { open: [...met] }); };
const gear = h => Math.max(0, Math.min(3, Object.values(h.up || {}).reduce((a, n) => a + n, 0) + Math.max(0, h.skills.length - 3)));
const seen = read(SEEN) || {}, tip = k => { if (seen[k]) return false; seen[k] = 1; write(SEEN, seen); return true; };
const nm = id => id === "moritz" ? "Moritz" : PEOPLE[id].name, full = id => `${PEOPLE[id].name} the ${PEOPLE[id].animal}`, foeName = f => (f.old ? "Old " + FOES[f.k].name.toLowerCase() : FOES[f.k].name);
/* a skill's words with what the animal's path adds to its number */
const asPath = (h, k, t) => { const b = AS.bent(h, k); return b && b.plus && !b.swap ? t.replace(/\d+/, x => +x + b.plus) : t; };
/* what a lesson would make the skill do, with what's new in gold */
const lessonSay = (h, x) => { const k = x.k, say = l => asPath(h, k, SK[k].say(l)), l = AS.lvl(h, k); return x.t === "learn" ? say(0) : x.t === "twist" ? `${say(1).replace(/\d+/, n => n - (AS.TW[k].less || 0))}. <b class="plus">${AS.TW[k].say}</b>` : gold(say(l), say(l + 1)); };
const label = (h, k) => SK[k].name + (AS.twist(h, k) ? "+*" : "+".repeat(AS.lvl(h, k)));
const places = a => a.length === 4 ? "everyone" : a.length === 1 ? "place " + a[0] : "places " + a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const mq = q => typeof matchMedia === "function" && matchMedia(q).matches, still = () => mq("(prefers-reduced-motion: reduce)"), mouse = () => mq("(hover: hover)");
const CANDLE = '<svg viewBox="0 0 18 24" aria-hidden="true"><path d="M5 10h8v13H5z" fill="#fffaf0" stroke="#231a15" stroke-width="1.2"/><path d="M9 .6q5 6 0 9.4q-5-4 0-9.4z" fill="#e9a43a" stroke="#231a15" stroke-width="1.1"/></svg>';
const sum = (ev, e) => ev.filter(x => x.e === e).reduce((a, x) => a + x.n, 0);
const hero = () => s.party.find(p => p.id === sel);

/* ---------- words ---------- */
const blow = (f, m) => AS.blowOf(s, f, m);
function moveText(f, p) {
  const m = AS.moveOf(f, p), at = AS.aimOf(f, p, s), out = [], n = blow(f, m);
  if (m.dmg) out.push(`${n} to ${places(at)}`); if (AS.sayOf(s, m)) out.push(AS.sayOf(s, m));
  return out.join(", ");
}
const dots = a => `<span class="dots">${[1, 2, 3, 4].map(i => `<i class="${a.includes(i) ? "y" : ""}">${i}</i>`).join("")}</span>`;
const own = (h, k) => `${AS.says(h, k)}. <span class="reach">Stand${dots(AS.FROM(h, k))}${SK[k].at ? `Hits${dots(AS.AT(h, k))}` : ""}${AS.cd(h, k) > 1 ? `<i>Rests ${AS.cd(h, k) - 1}</i>` : ""}</span>`;
function skillInfo(k, l) { const d = SK[k]; return `${d.say(l)}. <span class="reach">Stand${dots(d.from)}${d.at ? `Hits${dots(d.at)}` : ""}${d.cd ? `<i>Rests ${d.cd - 1}</i>` : ""}</span>`; }
const LIT = { bright: "Bright", steady: "Steady", dim: "Dim", out: "Out" };
const wax = then => { const n = s.candle, g = AS.glowOf(n); return `<span class="wax ${g}">${CANDLE}<span>${!AS.rule(s, "light") ? "" : `<i class="lit1">${LIT[g]}</i> `}<b>${n}</b>${then !== undefined && then !== n ? `, then ${then}` : ` of ${s.wax}`}</span></span>`; };
/* what the light is doing right now, in words */
const lightSays = () => { const n = AS.pull(s); return { bright: `Bright: your hits do ${n} more.`, steady: `Steady: bright from ${AS.BRIGHT}, dim at ${AS.DIM}.`, dim: `Dim: enemy attacks do ${n} more, and a win pays double.`, out: `Out: enemy attacks do ${n} more, you all lose health, and a win pays double.` }[AS.glowOf(s.candle)]; };
const where = () => s.puzzle ? "Puzzle" : s.starter ? here().land : s.lesson ? "First fight" : s.fight && s.fight && s.fight.boss ? FOES[s.bosses[s.floor]].name : s.fight && s.fight.flee ? FOES.thief.name : s.fight && s.fight.foes.some(f => f.boss) ? `${here().land}, a guardian` : here().land;
const here = () => AS.cellar(s);

/* ---------- what would happen ---------- */
function trial(h, k, t) { const c = AS.clone(s); if (k === "swap" ? !AS.freeSwap(c, h.id, t) : !AS.act(c, h.id, k, t)) return null; return { c, fc: AS.live(c).length ? AS.forecast(c) : null }; }
const loss = fc => fc ? sum(fc.ev, "hurt") : 0;
function saves(now, w) { const a = loss(now) - loss(w.fc); return a > 0 ? `you lose ${a} less` : a < 0 ? `you lose ${-a} more` : ""; }

/* ---------- what a creature is bad for: a small badge with the thing struck through ---------- */
const badOf = (k, f, small) => { const c = AS.COUNTERS[k]; return c ? `<i class="badfor${small ? " s1" : ""}" role="img" aria-label="${c.name}. ${c.say(f)}">${gl(BADGE[c.k])}</i>` : ""; };
const badSay = (k, f) => { const c = AS.COUNTERS[k]; return c ? `<span class="small badline">${badOf(k, f)}<span><b>${c.name}.</b> ${c.say(f)}.</span></span>` : ""; };
const BADGE = { many: "many", big: "sword", guard: "shield", move: "fwd", turns: "all", poison: "poison", mend: "heart", burn: "candle" };
/* ---------- small pictures that stand in for words ---------- */
const GL = {
  many: '<path d="M14 2L16.500 4L9 13L6.500 11ZM19 6L21.500 8L14 17L11.500 15Z" fill="#dfe6e8"/><path d="M5.500 9.500L10.500 14M10.500 13.500L15.500 18M7.500 12L4 16M12.500 16L9 20"/>', poison: '<path d="M12 3C16 8 18.500 11.500 18.500 15A6.500 6.500 0 0 1 5.500 15C5.500 11.500 8 8 12 3Z" fill="#7f9a4b"/><path d="M10 14h.1M14 14h.1M10.500 17.500h3" stroke-width="2"/>',
  cork: '<path d="M7 5Q12 3 17 5L16 20Q12 22 8 20Z" fill="#dcb67c"/><path d="M7 5Q12 7.500 17 5" fill="none"/><path d="M10.500 10h.1M13.500 13h.1M10.500 16h.1" stroke-width="2"/>',
  lock: '<path d="M5 11H19V21H5Z" fill="#e9b04a"/><path d="M8 11V8Q8 4 12 4T16 8V11" fill="none" stroke="#fff4df" stroke-width="2.4"/>', open: '<path d="M4 13L10 19L20 6" fill="none" stroke="#fff4df" stroke-width="3.4"/>',
  all: '<path d="M3 20V15Q3 11 6.500 11M21 20V15Q21 11 17.500 11M8 21V16Q8 12 12 12T16 16V21Z" fill="#d8c08a"/><circle cx="12" cy="7" r="3" fill="#d8c08a"/><circle cx="5.500" cy="8" r="2" fill="#d8c08a"/><circle cx="18.500" cy="8" r="2" fill="#d8c08a"/>',
  heart: '<path d="M12 20C4 14 3 9 6 6.500C8.500 4.500 11 6 12 8C13 6 15.500 4.500 18 6.500C21 9 20 14 12 20Z" fill="#c9584f"/>', wound: '<path d="M12 20C4 14 3 9 6 6.500C8.500 4.500 11 6 12 8C13 6 15.500 4.500 18 6.500C21 9 20 14 12 20Z" fill="#c9584f"/><path d="M12.500 4.500L9.500 10L14 12.500L10.500 20" fill="none" stroke="#fff4df" stroke-width="2.6"/>', candle: '<path d="M9 10h6v11H9Z" fill="#f6ecd2"/><path d="M12 10V8M12 8C9.500 6 11 3.500 12 2C13 3.500 14.500 6 12 8Z" fill="#e9b04a"/>', skill: '<path d="M4 5Q8 3 12 6Q16 3 20 5V18Q16 16 12 19Q8 16 4 18Z" fill="#f6ecd2"/><path d="M12 6V19"/>', bottle: '<path d="M10 2h4v6q3 2 3 5v8H7v-8q0-3 3-5Z" fill="#5f7a4b"/><path d="M8 14h8v4H8Z" fill="#f6ecd2"/>', bag: '<path d="M8 8Q5 12 5 16Q5 21 12 21Q19 21 19 16Q19 12 16 8Z" fill="#b8854a"/><path d="M8 8h8M9 8L7 4h10l-2 4"/>', shield: '<path d="M12 3L20 6Q20 16 12 21Q4 16 4 6Z" fill="#9db0b8"/>', map: '<path d="M4 6l5-2l6 2l5-2v14l-5 2l-6-2l-5 2Z" fill="#f6ecd2"/><path d="M9 4v14M15 6v14"/>', up: '<path d="M12 4L19 12H15V20H9V12H5Z" fill="#e9b04a"/>', sword: '<path d="M18 3L21 6L11 16L8 13Z" fill="#dfe6e8"/><path d="M6 12L12 18M8.500 15.500L4 20"/>', fwd: '<path d="M4 9h9V5l7 7l-7 7v-4H4Z" fill="#e9b04a"/>', purse: '<path d="M8 8Q5 12 5 16Q5 21 12 21Q19 21 19 16Q19 12 16 8Z" fill="#e9b04a"/><path d="M8 8h8M9 8L7 4h10l-2 4"/>'
};
const gl = (k, say) => `<svg class="gl" viewBox="0 0 24 24" ${say ? `role="img" aria-label="${say}"` : 'aria-hidden="true"'}><g fill="none" stroke="#231a15" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round">${GL[k]}</g></svg>`;
/* a number with its picture: +4 and a heart. The word is there for anyone who can't see the picture */
/* anything that lasts the whole run says so in color: red if it hurts you, green if it helps */
const PERM = '<b class="perm">permanently</b>', PERMG = '<b class="perm permg">permanently</b>', plain1 = t => t.replace(/<[^>]*>/g, "");
[ITEMS.bean, BOTTLES.oldvine, BOTTLES.magnum].forEach(x => { x.say = x.say.replace("permanently", PERMG); });
const bit = (k, n, word, bad) => `<span class="bit ${bad ? "bad" : "good"}">${n}${gl(k, word)}</span>`;
/* what each bottle and thing does, as a tiny play: how it goes, how much, when. The sentence comes when you tap */
const ACT = {
  brut: ["hit", 3, "Your first hit each round"], oldvine: ["all", 3, "Everyone, <b class=\"perm permg\">permanently</b>", "heart"], magnum: ["all", 4, "A bigger candle, <b class=\"perm permg\">permanently</b>", "candle"], reserve: ["ward", 3, "Everyone, as a fight starts"], rose: ["push", 2, "On any enemy you push"], table: ["hit", 4, "When a turned enemy hits its own side"], oak: ["back", 3, "When guard stops an attack"], half: ["swap", 1, "Extra free swaps each round"], late: ["kill", 1, "Each enemy finished", "candle"], night: ["all", 2, "Everyone, after a fight", "heart"], growth: ["hit", 2, "From place 1"], missing: ["hit", 2, "All hits in round 1"], own: ["save", 1, "Someone who'd fall stays up, each fight"], blanc: ["hit", 2, "While the candle is 4 or less"], chablis: ["hit", 2, "On places 3 and 4"], gamay: ["swap", 3, "Every free swap", "shield"], malbec: ["kill", 2, "Whoever finishes one", "heart"], sancerre: ["hit", 5, "First hit after a round where nobody is hurt"], fino: ["push", 5, "To the one behind a cask you break"], madeira: ["ward", 0, "The dark can't hurt you"], zin: ["hit", 2, "At half health"], sauv: ["hit", 1, "At full health"], pinot: ["hit", 3, "Second hit on the same enemy"], asti: ["again", 0, "Skills are ready a round sooner"], gruner: ["ward", 0, "Leftover guard stays"], hermit: ["back", 3, "Whoever hits place 1"], ice: ["less", 3, "Enemies' hits in round 1"], comman: ["hit", 0, "Free candle skills each round", "candle"], dorn: ["hit", 1, "For each thirst on an enemy"], alba: ["all", 3, "Each round where nobody is hurt", "purse"], verde: ["swap", 0, "A free step each"], dao: ["hit", 2, "From place 2"], talha: ["hit", 2, "For each wound they have"], bika: ["hit", 1, "For every 4 health you lost last round"], somlo: ["hit", 4, "When you burn"], vill: ["hit", 4, "On an unhurt enemy"], brun: ["hit", 1, "For every 3 wins"], px: ["cleave", 0, "Leftover damage hits the next one"], ribera: ["times", 2, "The last to act each round"], tawny: ["all", 1, "Room for a third thing", "bag"], eszen: ["again", 0, "Everyone acts twice, early in a fight"], szam: ["hit", 2, "For each cask in line"], sap: ["hit", 4, "On angels"], rka: ["all", 0, "Everyone healed when one is badly hurt", "heart"],
  /* the paths, acted out by whoever takes them */
  wall1: ["ward", 0, ""], ram: ["push", 3, ""], exec: ["again", 0, ""], books: ["hit", 4, ""], trap: ["poison", 2, ""], herd: ["push", 0, ""], wild: ["hit", 1, ""], keep: ["all", 2, "", "shield"],
  nurse: ["all", 3, "", "heart"], taste: ["hit", 2, ""], saver: ["ward", 0, ""], shaker: ["cleave", 3, ""], bramble: ["back", 2, ""], roller: ["cleave", 3, ""], trick: ["back", 6, ""], drink: ["hit", 3, ""], breaker: ["hit", 2, ""], notary: ["less", 1, ""], echo: ["hit", 4, ""], sting: ["poison", 2, ""],
  jug: ["ward", 2, "Whenever they guard"], ink: ["hit", 3, "First hit each round"], chalk: ["swap", 1, "One more free swap each round, just theirs"], lamp: ["all", 0, "Their first candle skill each fight is free", "candle"],
  crumbs: ["kill", 5, "After every fight", "purse"], ladle: ["again", 0, "They share wine and still have a turn"], quilt: ["kill", 4, "After every fight", "heart"], sugar: ["all", 2, "Every heal on them", "heart"], nail: ["hit", 6, "First hit in every fight"], darn: ["hit", 0, "Guard doesn't stop their hits"], mat: ["ward", 3, "Every round, on their star"], broom: ["cleave", 4, "Every enemy, when they break a cask"], salt: ["less", 3, "From poisoned enemies"], weather: ["hit", 4, "Next hit after changing places"], fishhook: ["push", 0, "One place forward, first hit each round"], bellows: ["push", 0, "One place back, first hit each round"], watch: ["hit", 4, "From round 3"], pin: ["hit", 3, "On place 1"], spyglass: ["hit", 4, "On places 3 and 4"], stub: ["kill", 1, "After every fight", "candle"], cloth: ["all", 3, "Everyone, after every fight", "heart"], raven: ["all", 0, "Everyone else acts again, once a fight"], club: ["hit", 1, "For every 4 health they have"],
  band: ["back", 4, "First enemy, when Barley guards"], blotter: ["cleave", 0, "Tally marks the one behind too"], rind: ["poison", 3, "Whatever Tess moves"], lantern: ["kill", 3, "Once a fight, when it goes out", "candle"], wire: ["again", 0, "Half the pressure stays after Pop"], skeleton: ["again", 0, "First skill in every fight is free"], trumpet: ["again", 0, "One free Copy a round"], chain: ["hit", 5, "Every hit, but Moritz won't sell"], cat: ["times", 2, "First hit each round. The others do 2 less"], straw: ["kill", 15, "Every fight, for 2 of their health", "purse"],
  walnut: ["ward", 5, "As every fight starts"], ginger: ["kill", 6, "Once, when they're below half", "heart"], thimble: ["less", 1, "Every attack on them"], horn: ["all", 2, "When they finish an enemy", "sword"], glass: ["times", 2, "After a round of hitting nothing"], snow: ["less", 3, "The first one they hit each round"], cudgel: ["cleave", 3, "Every enemy, every round"], cup: ["again", 0, "Whoever Pinot helps first acts again"], hips: ["cleave", 2, "Whenever Hilda is hit"], ring: ["cleave", 1, "Stamp seals the one behind too"], gloves: ["hit", 5, "Every hit, for 1 of their health"], flute: ["hit", 0, "Enemies start at 75%"], coat: ["all", 0, "Double coins, but no healing for them", "purse"],
  spindle: ["hit", 1, "More with every hit"], shoes: ["again", 0, "Finish an enemy, act again"], mirror: ["again", 0, "First skill each round happens twice"], tooth: ["hit", 1, "For every 2 health missing"], boots: ["swap", 0, "Any skill, any place"], goose: ["kill", 1, "Every hit", "purse"], purse: ["hit", 1, "For every 10 coins"], stove: ["ward", 0, "Leftover guard hits the first enemy"], briar: ["back", 4, "Whatever hits them"], bean: ["all", 2, "After every win, <b class=\"perm permg\">permanently</b>", "heart"], snuffer: ["times", 2, "While the candle is out"], drum: ["cleave", 2, "Neighbors hit it too"], thread: ["cleave", 0, "Half to the one behind"], apple: ["poison", 2, "Poison stacks"], bell: ["push", 4, "For each place pushed"], box: ["again", 0, "Skills never rest"], doll: ["save", 3, "Saved once a fight, then all hits"], match: ["hit", 5, "Their hit after anyone burns candle"], stick: ["times", 3, "Every fourth hit"], dance: ["swap", 4, "Whenever they move", "sword"], cauldron: ["poison", 0, "Poison doubles and spreads"], slipper: ["times", 2, "Their hits, and hits on them"], key: ["again", 0, "Acts twice, but thirst grows faster"], crown: ["hit", 4, "All hits, but enemies start thirsty"]
};
/* how big it is, in a few letters. z is how long a bottle has lain */
const size = (k, z) => { if (k === "lamp") return "0"; const [how, n] = ACT[k]; z = z || 1; if (k === "ribera") return "×" + (z + 1); if (k === "half") return "+" + z; if (k === "own") return "×" + z; if (k === "comman" || k === "eszen") return z + ""; if (k === "madeira") return 3 * z + ""; if (k === "px" || k === "gruner") return z > 1 ? "×2" : ""; if (!n) return ""; return (how === "times" ? "×" : how === "less" || how === "push" || how === "back" ? "−" : "+") + n * z; };
/* these say it all in words, so a number beside them would only puzzle */
const WORDY = ["raven", "eszen", "own", "half", "chalk", "madeira", "comman", "lamp"];
function mini(k, z, bare, who) {
  const [how, n, when, pic0] = ACT[k], wordy = WORDY.includes(k), pic = wordy ? "" : pic0, t = wordy ? "" : size(k, z), two = how === "swap" || how === "all" || how === "drum", foes = !["swap", "all"].includes(how);
  return `<span class="mn" data-mini="${k}" data-z="${z || 1}"><span class="when1">${(ITEMS[k] || BOTTLES[k] || {}).say || when}</span><span class="mst"><span class="ma">${ART.svg(who || "auditor")}</span>${two ? `<span class="ma m2">${ART.svg(who === "cooper" ? "auditor" : "cooper")}</span>` : ""}${foes ? `<span class="mb">${ART.svg("hound")}</span>` : ""}${how === "cleave" ? `<span class="mb m2">${ART.svg("corkling")}</span>` : ""}</span>${bare ? (pic || ["hit", "times", "cleave", "push", "back", "poison", "less"].includes(how) ? `<span class="msz">${gl(pic || "sword")}</span>` : how === "ward" ? `<span class="msz">${gl("shield")}</span>` : "") : t || pic ? `<span class="msz">${t}${pic ? gl(pic) : how === "ward" || how === "less" && 0 ? gl("shield") : ["hit", "times", "cleave", "push", "back", "poison", "less"].includes(how) || k === "doll" ? gl("sword", "damage") : ""}</span>` : how === "ward" ? `<span class="msz">${gl("shield")}</span>` : ""}</span>`;
}
function playMini(e) {
  if (still() || !Element.prototype.animate) return; const k = e.dataset.mini, z = +e.dataset.z, [how, n, , pic] = ACT[k], t = size(k, z), a = $(".ma", e), a2 = $(".ma.m2", e), b = $(".mb", e), b2 = $(".mb.m2", e), hop = (x, d, w) => x && x.animate([{ transform: "none" }, { transform: `translateX(${d}px) scale(1.08)` }, { transform: "none" }], { duration: 340, delay: w || 0, easing: "ease-out" }), say = (x, w, c, d) => x && w && setTimeout(() => e.isConnected && float(x, w, c || ""), d || 0), fall = (x, d) => x && x.animate([{ opacity: 1 }, { opacity: 0, offset: .3 }, { opacity: 0, offset: .8 }, { opacity: 1 }], { duration: 1500, delay: d });
  const run = () => {
    if (!e.isConnected) return; const shown = e.getClientRects().length; if (shown) {
      if (["hit", "times", "poison"].includes(how)) { hop(a, 24); say(b, "−4", "", 150); if (t) say(b, t, "gold1", 620); if (how === "poison") { say(b, "−2", "ok", 1000); say(b, "−2", "ok", 1500); } }
      if (how === "cleave") { hop(a, 24); say(b, "−6", "", 150); say(b2, "−" + (n || 3 * z), "gold1", 550); }
      if (how === "again") { hop(a, 24); say(b, "−4", "", 150); hop(a, 24, 700); say(b, "−4", "gold1", 850); }
      if (how === "kill") { hop(a, 24); say(b, "−4", "", 150); if (k !== "goose") fall(b, 350); say(a, t, "ok", 750); }
      if (how === "push") { hop(a, 24); b.animate([{ transform: "none" }, { transform: "translateX(22px)", offset: .4 }, { transform: "translateX(22px)", offset: .8 }, { transform: "none" }], { duration: 1500, delay: 150 }); say(b, t, "gold1", 550); }
      if (how === "back") { hop(b, -24); say(b, t, "gold1", 550); }
      if (how === "less") { hop(b, -24); say(a, "−6", "bad", 200); say(a, z > 1 ? "0" : "−3", "ok", 750); }
      if (how === "ward") { hop(b, -24); say(a, "0", "ok", 200); }
      if (how === "save") { hop(b, -24); a.animate([{ transform: "none" }, { transform: "rotate(-75deg) translateY(8px)", offset: .35 }, { transform: "rotate(-75deg) translateY(8px)", offset: .6 }, { transform: "none" }], { duration: 1500, delay: 200, transformOrigin: "50% 100%" }); say(a, "1", "ok", 1300); }
      if (how === "swap") { const d = a2.offsetLeft - a.offsetLeft; [[a, d], [a2, -d]].forEach(([x, m]) => x.animate([{ transform: "none" }, { transform: `translateX(${m}px)`, offset: .3 }, { transform: `translateX(${m}px)`, offset: .75 }, { transform: "none" }], { duration: 2000 })); if (pic) say(a, t, "gold1", 650); }
      if (how === "all") { say(a, t || "+", "ok", 200); say(a2, t || "+", "ok", 380); }
    } setTimeout(run, 2900); };
  setTimeout(run, 300 + Math.random() * 500);
}
/* ---------- drawing a fight ---------- */
const quiet = () => !!s && s.phase === "fight" && (!s.lesson || !!s.starter);
function hpBar(hp, max, then) { const a = Math.max(0, Math.min(hp, then)); return `<div class="hp"><i class="lose" style="width:${hp / max * 100}%"></i><i class="is" style="width:${a / max * 100}%"></i><span>${quiet() ? hp : `${hp}/${max}`}</span></div>`; }
/* what's left for an animal to learn: 0 nothing at all, 1 only improvements, 2 new skills (or a path still to pick) */
const leftFor = p => AS.PATHS[p.id] && !p.path || AS.kitOf(p).some(k => !p.skills.includes(k)) ? 2 : p.skills.some(k => AS.lvl(p, k) < 2) ? 1 : 0;
const learnLine = p => { if (AS.PATHS[p.id] && !p.path) return "Pick a path to learn more."; const n = AS.kitOf(p).filter(k => !p.skills.includes(k)).length, ult = p.big ? "" : ` One more when ${nm(p.id)} grows.`; return n ? `${n} new ${n > 1 ? "skills" : "skill"} left to learn.${ult}` : `<b class="alls">${leftFor(p) ? "No new skills left." : "Nothing left to learn."}</b>${ult}`; };
function personCard(p, i, o) {
  const a = o.after, t = [], glow = o.glow ? " glow" : "";
  if (p.guard) t.push(p.guard + " guard"); if (p.press) t.push(p.press + " pressure"); if (p.boost) t.push("+" + p.boost + " hit"); if (p.root) t.push("rooted"); if (p.vigil) t.push("can't fall"); if (p.thorn) t.push("spines " + p.thorn); if (p.hurt) t.push("wounded");
  if (o.camp && s && !s.starter && leftFor(p) < 2) t.push(leftFor(p) ? "all learned" : "fully trained");
  if (o.would) t.unshift(...o.would);
  return `<button class="who${sel === p.id && !o.camp ? " sel" : ""}${o.can ? " can" : ""}${p.acted && !o.camp ? " done" : ""}${o.camp && fresh === p.id ? " fresh" : ""}${glow}" data-p="${p.id}" data-key="p${p.id}" data-hp="${p.hp}" data-g="${p.guard}" aria-label="${nm(p.id)}, place ${i + 1}, ${p.hp} of ${p.max} health${p.items && p.items.length ? ", carrying " + p.items.map(x => ITEMS[x].name.toLowerCase()).join(" and ") : ""}${t.length ? ", " + t.join(", ") : ""}${p.acted && !o.camp ? ", has acted" : ""}"><div class="pic">${ART.dressed(p, (o.will || []).filter(x => x.startsWith(p.id + "|")).map(x => x.split("|")[1]))}${p.items && p.items.length && !o.camp ? `<span class="worn">${p.items.map(x => { const g = AS.gauge(s, p, x); return !g ? "" : `<i data-worn="${x}" class="${g && g.on ? "rdy" : g && g.off ? "spent" : ""}${o.will && o.will.includes(p.id + "|" + x) ? " will" : ""}">${ART.item(x)}</i>`; }).join("")}</span>` : ""}</div><b>${nm(p.id)}</b>${hpBar(p.hp, p.max, a ? a.hp : p.hp)}${t.length ? `<div class="tags">${t.map(x => `<span>${x}</span>`).join("")}</div>` : ""}${o.fires || ""}</button>`;
}
/* an angel's eyes open for its second stage */
const artOf = f => FOES[f.k] && FOES[f.k].angel && f.half && !FOES[f.k].stage ? f.k + "2" : f.k;
/* a creature that's getting up sits this round out, so its card shows what it does next round */
function nextUp(f, p) { const g = AS.awake(f), m = AS.moveOf(g, p), n = blow(g, m), t = AS.sayOf(s, m); return `<b>Next round</b>${m.dmg ? `<span>${n}${gl("sword", "damage")}${dots(AS.aimOf(g, p, s))}</span>` : ""}${t ? `<span>${t}</span>` : ""}`; }
function foeCard(f, i, o) {
  const t = [], m = AS.moveOf(f, i + 1), txt = f.husk ? "" : moveText(f, i + 1), aim = m && m.dmg, brief = aim ? [AS.aimOf(f, i + 1, s).some(q => s.party[q - 1]) ? "" : "hits nobody", AS.sayOf(s, m || {})].filter(Boolean).join(", ") : txt;
  if (FOES[f.k].stage && seen["f-first3"]) t.push(`stage ${FOES[f.k].stage} of 3`); if (f.echo) t.push("echo"); if (f.guard) t.push(f.guard + " guard"); if (f.mark) t.push(`marked, +${f.mark}`); if (f.seal) t.push(f.seal + (f.seal > 1 ? " seals" : " seal")); if (f.lure) t.push("dared"); if (f.shift) t.push("fooled"); if (f.sour) t.push(`poison ${f.sourN}, ${f.sour} left`); if (f.held && !f.turned) t.push("−" + f.held + " attack"); if (f.wind) t.push("+" + f.wind + " wound up"); if (f.dry) t.push(`thirst ${f.dry}`); if (f.fizz) t.push(`pressure ${f.fizz}`); if (f.hoops) t.push(f.hoops + (f.hoops > 1 ? " hoops" : " hoop")); if (f.k === "counting" && f.count) t.push("counted " + f.count); if (f.half && !f.echo && !FOES[f.k].stage) t.push("angry"); if (f.k === "lock") t.push(s.fight.lock === 1 ? "last round" : s.fight.lock + " rounds"); if (f.k === "thief") t.push(s.fight.flee === 1 ? "last round" : s.fight.flee + " rounds", `has ${s.fight.took} coins`);
  t.push(...lateTags(f, i));
  if (!f.husk) s.fight.foes.forEach(x => { if (x.wine && x.old && AS.drinker(s, x) === f) t.push(`<i class="dr ${x.wine}"></i>will drink`); });
  const up2 = f.rise && !o.would ? nextUp(f, i + 1) : "";
  const words = up2 ? `<span class="move nextup">${up2}</span>` : o.would ? `<span class="move would"><em>${o.would[0]}</em>${o.would.slice(1).join(", ")}</span>` : f.husk ? `<span class="move off">${f.wine ? wineWord(f) : quiet() ? "" : "Holds its place"}</span>` : `<span class="move${f.turned ? " off" : brief ? "" : " bare"}">${quiet() ? "" : `<em>${m.name}</em>`}${quiet() && aim && !f.turned ? (AS.aimOf(f, i + 1, s).some(q => s.party[q - 1]) ? "" : "hits nobody") : f.turned ? (m.dmg ? "Hits its own side: " + txt : "Turned: does nothing") : brief}</span>`;
  return `<button${f.husk ? "" : ` style="--c:${HUES[hue(f.u)]}"`} class="who${f.k === "lock" ? " cage1" : f.husk ? " husk" : ""}${f.boss ? " boss" : ""}${f.echo ? " echo" : ""}${o.can ? " can" : ""}${info === f.u ? " sel" : ""}${o.glow ? " glow" : ""}" data-f="${f.u}" data-key="f${f.u}" data-hp="${f.hp}" data-g="${f.guard}" aria-label="${foeName(f)}, place ${i + 1}, ${f.hp} of ${f.max} health. ${f.k === "lock" ? nm(f.who) + " is locked in. " + s.fight.lock + " rounds left" : f.husk ? f.wine ? wineWord(f) + ", still in it" : "Holds its place" : m.name + ": " + (f.rise ? `next round, ${AS.moveOf(AS.awake(f), i + 1).name}, ${moveText(AS.awake(f), i + 1)}` : txt)}">${f.husk ? "" : `<i class="ask${seen["f-" + f.k] ? "" : " new1"}" aria-hidden="true">${seen["f-" + f.k] ? "?" : "New"}</i>`}${f.holds ? `<i class="dr hold1 ${f.holds}" role="img" aria-label="Carries ${AS.WINE[f.holds].name.toLowerCase()}"></i>` : ""}${!s.lesson && !f.husk ? badOf(f.k, s.floor, 1) : ""}<div class="pic${f.k === "lock" ? " held1" : ""}"${f.turned ? ' style="transform:scaleX(-1)"' : ""}>${f.k === "lock" ? ART.svg(f.who) : ""}${ART.svg(f.wine ? "c" + f.wine : artOf(f))}${s.fight.snare && s.fight.snare.at === i + 1 ? `<i class="trap1" role="img" aria-label="A trap is set here">${ART.icon("snare", 0)}</i>` : ""}</div><b style="--n:${foeName(f).length}">${foeName(f)}</b>${hpBar(f.hp, f.max, o.hp === undefined ? f.hp : o.hp)}${words}${t.length ? `<div class="tags">${t.map(x => `<span>${x}</span>`).join("")}</div>` : ""}${o.fires || ""}</button>`;
}
/* arrows: every creature has its own color, and its arrows run to the places it will hit */
const HUES = ["#1c5b78", "#8a5600", "#5d3b88", "#2f6b3c"], hues = {};
function hue(u) { if (hues[u] === undefined) { const used = s.fight.foes.filter(f => f.u !== u && hues[f.u] !== undefined).map(f => hues[f.u]); hues[u] = [0, 1, 2, 3].find(i => !used.includes(i)) || 0; } return hues[u]; }
/* things a skill sets up for later: said in the preview, and on a tag until it lands */
function lateWord(f, x, c, q) { if (!x) return ""; const F = s.fight, G = c.fight;
  if (x.due && !f.due) return `loses ${Math.min(x.hp, Math.ceil(x.hp / (x.boss ? 5 : 2)) + (x.dueN || 0))} next round`; if (x.tab && !f.tab) return "half again next round"; if (G.snare && !F.snare && G.snare.at === q) return "a trap set here"; if (x.vow && !f.vow) return "same attack next round"; if (x.mask && !f.mask) return `now does ${AS.moveOf(x, q).name}`; return ""; }
const lateTags = (f, i) => [f.due ? f.due > 1 ? "warrant signed" : "warrant due" : "", f.tab ? "carried forward" : "", f.owe ? `owes ${f.owe}` : "", f.stuck ? "can't move" : "", f.vow ? "held to it" : "", f.mask ? "swapped attack" : ""].filter(Boolean);
/* the wine in a cask, and who's after it */
const theFoe = x => FOES[x.k].who ? FOES[x.k].name : FOES[x.k].name.startsWith("The ") ? "the" + FOES[x.k].name.slice(3) : "the " + FOES[x.k].name.toLowerCase(), wineWord = f => f.wine ? AS.WINE[f.wine].name : "";
function aims(L) {
  const into = [0, 1, 2, 3].map(q => L.filter(a => a.to.includes(q)).sort((x, y) => x.i - y.i));
  return `<div class="aims" aria-hidden="true"><svg>${HUES.map((c, i) => `<marker id="aim${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="${c}"/></marker>`).join("")}${L.map(a => a.to.map(q => { const W = into[q], x = q * 25 + 12.5 + (W.indexOf(a) - (W.length - 1) / 2) * 5; return `<line class="${a.soft.includes(q) ? "soaked" : ""}" data-a="${a.u}" x1="${a.i * 25 + 12.5}%" y1="14" x2="${x}%" y2="97%" stroke="${HUES[a.c]}" stroke-width="3" marker-end="url(#aim${a.c})"/>`; }).join("")).join("")}</svg>${L.map(a => `<b data-a="${a.u}" style="left:${a.i * 25 + 12.5}%;background:${HUES[a.c]}">${a.n || "0"}</b>`).join("")}</div>`;
}
function aimsOf(fc, party, foes) {
  const L = []; let a = null;
  if (fc) fc.ev.forEach(e => {
    if (e.e === "act") { a = null; const i = s.fight.foes.findIndex(f => f.u === e.u), to = e.at.map(q => q - 1).filter(q => party[q]); if (i >= 0 && !e.turned) { a = { u: e.u, i, c: hue(e.u), to, soft: [], n: 0, k: 0 }; const j = foes.findIndex(f => f.u === e.u), g = foes[j], m = g && AS.moveOf(g, j + 1); if (g) a.n = blow(g, m); L.push(a); } }
    if (!a || !e.p) return; const q = party.findIndex(p => p.id === e.p);
    if (e.e === "hurt") a.k = 1; if (e.e === "block") { a.k = 1; if (q >= 0) a.soft.push(q); }
  });
  return L.filter(a => a.k && a.to.length);
}
/* a star on the place where someone is at home */
const atHome = (p, i) => !!p && AS.rule(s, "home") && PEOPLE[p.id].home === i + 1, star = '<i class="hm">★</i>';
const middle = (fc, party, foes) => aims(aimsOf(fc, party, foes)) + `<div class="mid" aria-label="What lands on each place">${spots(fc, party)}</div>`;
function spots(fc, party) {
  const r = {}; if (fc) fc.ev.forEach(e => { if (!e.p) return; const q = r[e.p] = r[e.p] || { hp: 0 }; if (e.e === "hurt") q.hp += e.n; if (e.e === "block") q.bl = 1; if (["fall", "drag", "wound", "kicked"].includes(e.e)) q[e.e] = 1; });
  return [0, 1, 2, 3].map(i => {
    const p = party[i], q = p && r[p.id]; if (!q) return `<div class="spot"><small>${atHome(p, i) ? star : ""}${i + 1}</small><span>${quiet() ? "" : p ? "safe" : "empty"}</span></div>`;
    const more = q.fall ? "falls" : q.wound ? "wound" : q.drag ? "dragged" : q.kicked ? "knocked" : "";
    return `<div class="spot ${q.hp ? "bad" : "held"}"><small>${atHome(p, i) ? star : ""}${i + 1}</small>${more ? `<b class="mo">${more === "wound" && quiet() ? gl("wound", "and a wound") : more}</b>` : ""}<span>${quiet() ? q.hp ? `−${q.hp}${gl("heart", "health")}` : gl("shield", "guarded") : q.hp ? `−${q.hp} health` : "guarded"}</span></div>`;
  }).join("");
}
/* ---------- things that count, or that are ready to go off ---------- */
let chipOn = "";
const nameOf = x => x.startsWith("b:") ? BOTTLES[x.slice(2)].name : ITEMS[x].name, iconOf = x => x.startsWith("b:") ? WINES.draw(x.slice(2), 0, "flask") : ART.item(x);
/* what goes off when something is done: a list of who|thing */
const firesOf = c => [...new Set((c && c.fight && c.fight.zap || []).map(([p, i]) => p + "|" + i))], justThings = L => [...new Set(L.map(x => x.split("|")[1]))];
const firesRow = L => L.length ? `<span class="fires">${justThings(L).map(x => `<i>${iconOf(x)}</i>`).join("")}</span>` : "";
/* the team's things and bottles, then the ones the chosen animal carries */
function counters(h) {
  const L = []; if (s.lesson && !s.starter) return L; const add = (key, who, g, name) => { if (g) L.push({ key, who, g, name }); };
  const st = s.party.find(p => (p.items || []).includes("stick")); if (st) add("stick", st, AS.gauge(s, st, "stick"));
  s.bottles.forEach(b => add("b:" + b, null, AS.gauge(s, null, b))); if (h) (h.items || []).forEach(x => { if (x !== "stick") add(x, h, AS.gauge(s, h, x)); }); return L;
}
const anyCounters = () => (!s.lesson || !!s.starter) && (s.bottles.some(b => AS.gauge(s, null, b)) || s.party.some(p => (p.items || []).some(x => AS.gauge(s, p, x))));
function strip(h, will, then) {
  if (!anyCounters()) return ""; const things = justThings(will || []);
  const shown = counters(h).filter(x => !/^\+0/.test(x.g.t) || x.key === chipOn); if (!shown.length) return ""; return `<div class="strip" id="strip">${shown.map(({ key, who, g }) => { let t = g.t; if (key === "stick" && then) { const n = then.fight.hits || 0, was = s.fight.hits || 0; if (n > was) t = Math.floor(n / 4) > Math.floor(was / 4) ? `${was % 4}/4, goes off` : `${was % 4}/4 → ${n % 4}/4`; } return `<button class="chip${g.on ? " rdy" : g.off ? " spent" : ""}${things.includes(key) ? " will" : ""}" data-chip="${key}" aria-label="${nameOf(key)}. ${g.say}."><i>${iconOf(key)}</i><b>${t}</b></button>`; }).join("")}</div>`;
}
const wentOff = L => { const n = justThings(L).map(nameOf); return n.length ? `${listOf(n)} went off.` : ""; };
/* the ones worth knowing about before you pick a skill */
const TELL = ["stick"];
function tells(h, k) { if (s.lesson || AS.bar(s, h, k)) return ""; const L = AS.targets(s, h, k).flatMap(t => { const c = AS.clone(s); return AS.act(c, h.id, k, t) ? firesOf(c) : []; }).filter(x => TELL.includes(x.split("|")[1])); return firesRow(L); }
function skillButton(h, k) {
  const d = SK[k], why = AS.bar(s, h, k), l = AS.lvl(h, k);
  return `<button class="skill${arm === k ? " on" : ""}${why ? " no" : ""}${lit("k", k) ? " glow" : ""}" data-k="${k}" data-key="k${k}" ${h.skills.includes(k) ? `data-num="${h.skills.indexOf(k) + 1}"` : ""} aria-pressed="${arm === k}" aria-label="${d.name}. ${AS.says(h, k)}.${why ? " " + why : ""}">${ART.icon(k, l)}<b>${label(h, k)}</b><span class="txt">${AS.says(h, k)}</span>${tells(h, k)}${why ? `<span class="why">${why.startsWith("Works from") ? dots(AS.FROM(h, k)) : why}</span>` : ""}</button>`;
}
function detail(k) {
  const h = hero(), F = s.fight, f = info && F.foes.find(x => x.u === info);
  if (chipOn) { const c = counters(h).find(x => x.key === chipOn); if (c) return `<div><b>${nameOf(chipOn)}</b>${c.who ? `, carried by ${nm(c.who.id)}` : ""}<br>${chipOn.startsWith("b:") ? AS.sayAt(chipOn.slice(2), AS.has(s, chipOn.slice(2)) || 1) : ITEMS[chipOn].say}.<br><b style="font-size:inherit">Now:</b> ${c.g.say[0].toLowerCase() + c.g.say.slice(1)}.</div>`; if (ITEMS[chipOn]) return `<div><b>${nameOf(chipOn)}</b>, carried by ${nm(h.id)}${ITEMS[chipOn].frail ? ' <span class="tag2 frail1">Fragile</span>' : ""}<br>${ITEMS[chipOn].say}.</div>`; }
  if (f && !k) {
    const D = FOES[f.k], w = m => [m.dmg ? `${AS.baseOf(f, m)} to ${m.at.map(places).join(" or ")}` : "", AS.sayOf(s, m)].filter(Boolean).join(", ");
    if (D.boss) { const here = F.foes.indexOf(f) + 1, G = D.angel ? AS.gifts(s) : [], next = p => AS.moveOf(AS.awake(f), p), z = m => m.spin ? `${AS.baseOf(f, m)} to ${m.spin.length > 1 ? "two places" : "one place"}` : w(m); const m0 = next(here); return `<div class="bossy"><button class="shutb" id="shutb">Close</button><b>${D.name}</b><br>${f.rise ? "It's getting up, so it won't attack this round.<br>" : ""}${twistOf(f.k, f)}${G.length ? `<br>It has ${G.map(gift).join(", ")}.` : ""}${byPlace(f)}${AS.sayOf(s, m0) ? `<span class="small"><b style="font-size:inherit">${m0.name}</b>: ${AS.sayOf(s, m0)}.</span>` : ""}${FOES[f.k].stage ? FOES[f.k].next && seen["f-" + FOES[f.k].next] ? '<span class="small"> It gets up again.</span>' : "" : f.half ? "" : `<span class="small"> ${D.who ? "Her" : "Its"} moves change at half health.</span>`}</div>`; }
    if (f.k === "lock") return `<div><b>${nm(f.who)} is locked in here</b><br>Break the cask ${s.fight.lock === 1 ? "this round" : `within ${s.fight.lock} rounds`}.</div>`;
    if (f.husk) { const W = AS.WINE[f.wine], x = W && AS.drinker(s, f), no = AS.bar(s, h, "share"); return W ? `<div><b>${W.name}</b><br>Share it: ${W.say}.${x ? ` ${f.old ? "This round" : "Next round"} ${theFoe(x)} drinks it: ${W.foe}.` : ""}<br><button class="btn sh1${lit("share", f.u) ? " glow" : ""}" data-share="${f.u}" ${no ? "disabled" : ""}>Share it <small>${no ? `${nm(h.id)} ${no[0].toLowerCase() + no.slice(1)}` : `uses ${nm(h.id)}'s turn`}</small></button></div>` : `<div><b>Empty cask</b><br>Holds its place until someone breaks it.</div>`; }
    const here = F.foes.indexOf(f) + 1, more = [D.front, D.back].map(m => AS.sayOf(s, m) ? `${m === D.front ? "1, 2" : "3, 4"}: ${AS.sayOf(s, m)}` : "").filter(Boolean);
    return `<div><b>${foeName(f)}</b>${f.holds ? ` <span class="small"><i class="dr ${f.holds}"></i>carries ${AS.WINE[f.holds].name.toLowerCase()}</span>` : ""}${byPlace(f)}${s.lesson ? "" : badSay(f.k, s.floor)}${more.length ? `<span class="small">${more.join(". ")}.</span>` : ""}</div>`;
  }
  k = k || arm; const i = s.party.indexOf(h);
  if (k) {
    const d = SK[k], why = AS.bar(s, h, k), auto = d.t === "self" || d.t === "all";
    return `<div${d.t === "wine" ? ' class="pourw"' : ""}><b>${label(h, k)}</b> <span class="dsay">${AS.says(h, k)}</span>${arm === k && d.t === "wine" ? `<span class="wines2">${AS.targets(s, h, k).map(b => `<button class="opt" data-wine="${b}"><b>${BOTTLES[b].name}</b><small>${gold(AS.sayAt(b, AS.has(s, b)), AS.sayAt(b, 2 * AS.has(s, b)))}</small></button>`).join("")}</span></div>` : `${coach() ? "" : ` <button class="watch" data-skill="${k}">Watch it</button>`}${arm === k && d.t === "foe" ? sumOf(h, k) : ""}<span class="reach1">Stand${dots(AS.FROM(h, k))}${d.at ? `Hits${dots(AS.AT(h, k))}` : ""}</span>${why && !why.startsWith("Works from") ? `<b style="font-size:13px">${why}</b>` : ""}</div>`}${arm === k && auto ? `<button class="btn${lit("use") ? " glow" : ""}" id="use" data-key="use">Use</button>` : ""}`;
  }
  return `<div><b>${full(h.id)}</b>${s.lesson ? "" : ` <button class="watch" data-watch="${h.id}">Watch ${nm(h.id)}'s skills</button>`}<br>${h.acted ? "Has acted." : s.floor > 0 ? "" : i === 0 ? '<span class="wide1">In front: 2 guard a round, hits do 2 more.</span>' : ""}${!AS.rule(s, "home") ? "" : `${h.acted ? "<br>" : s.floor > 0 ? "" : i === 0 ? '<br class="wide1">' : ""}<span class="homel${atHome(h, i) ? " in" : ""}">${star} ${atHome(h, i) ? "At home here" : `At home in place ${PEOPLE[h.id].home}`}: ${PEOPLE[h.id].gift[0].toLowerCase() + PEOPLE[h.id].gift.slice(1)}.</span>`}${h.path ? `<br><b class="it">${AS.pathOf(h).name}.</b> ${AS.ruleOf(h)}.` : ""}${h.items && h.items.length ? `<span class="carry1">${h.items.map(x => `<button class="itb" data-it="${x}">${ART.item(x)}${ITEMS[x].name}</button>`).join("")}</span>` : ""}</div>`;
}
/* where the damage comes from, in the order it adds up */
const WHY = { mark: "marked", boost: "boost", front: "in front", bright: "bright", home: "at home", half: "half", cap: "its limit", guard: "guard", coat: "the coat" }, whyOf = (h, x) => x === "path" ? AS.pathOf(h).name : x.startsWith("b:") ? BOTTLES[x.slice(2)].name : x.startsWith("i:") ? ITEMS[x.slice(2)].name.toLowerCase() : WHY[x];
function sumOf(h, k) {
  const L = AS.targets(s, h, k).map(u => [u, AS.explain(s, h.id, k, u)]).filter(x => x[1] && x[1].parts.length); if (!L.length) return ""; const [u, W] = L.find(x => x[0] === info) || L[0], same = L.every(x => JSON.stringify(x[1]) === JSON.stringify(W)) && L.length === AS.targets(s, h, k).filter(u => { const f = s.fight.foes.find(q => q.u === u); return f && !f.husk; }).length;
  return `<span class="sum1">${same ? "" : `<em>${foeName(s.fight.foes.find(f => f.u === u))}:</em> `}<b>${W.base}</b>${W.parts.map(([x, n]) => ` <i>${n < 0 ? "−" : "+"}</i> <b>${Math.abs(n)}</b> ${whyOf(h, x)}`).join("")} <i>=</i> <b class="tot">${W.all}</b></span>`;
}
const GIFT = { years: "10 more health", memory: "attacks that do 1 more", bottle: "3 guard every round", light: "a breath that puts out 1 more candle every other round" };
const twistOf = (k, f) => { if (k !== "sparkling") return FOES[k].twist; const n = AS.POP[Math.min(2, s.floor)], left = Math.max(0, n - (f && f.took || 0)); return `${FOES[k].twist} ${f ? left ? `(${left} left)` : "(done)" : `(${n} damage)`}`; };
const gift = o => `${GIFT[o.t]} (${o.t === "years" ? nm(o.p) + "'s years" : o.t === "memory" ? nm(o.p) + "'s " + SK[o.k].name.toLowerCase() : o.t === "bottle" ? "your " + BOTTLES[o.b].name : "your light"})`;
const scenes = [], backdrop = () => { const n = s.floor > 2 ? 3 : s.fight.boss ? 4 : here().look; return scenes[n] || (scenes[n] = ART.scene(n)); };
function drawFight(o) {
  o = o || {}; const F = s.fight, play = o.play, h = hero(), G = coach(), fc = play ? null : AS.forecast(s), d = arm && SK[arm];
  const can = arm && h ? AS.targets(s, h, arm) : [], auto = d && (d.t === "self" || d.t === "all"), w = auto && can.length ? trial(h, arm, can[0]) : null, left = s.party.filter(p => !p.acted && (!s.starter || p.skills.some(k => !AS.bar(s, p, k)))).length;
  const shown = w ? w.fc : fc, party = w ? w.c.party : s.party, end = w ? w.fc && w.fc.after : fc && fc.after;
  /* what would go off: with the skill you've picked if it does so whoever you aim at, or else when the round ends */
  const tries = !play && arm && !auto ? can.map(t => trial(h, arm, t)).filter(Boolean) : [], sure1 = tries.length && tries.every(t => (t.c.fight.hits || 0) === (tries[0].c.fight.hits || 0)) ? tries[0].c : null, will = play ? [] : w ? firesOf(w.c) : tries.length ? firesOf(tries[0].c).filter(x => tries.every(t => firesOf(t.c).includes(x))) : [...new Set(fc.ev.filter(e => e.e === "zap").map(e => e.p + "|" + e.i))];
  const foes = F.foes.map((f, i) => {
    const t = !auto && can.includes(f.u) ? trial(h, arm, f.u) : w && d.t === "all" && d.at.includes(i + 1) ? w : null, x = t && t.c.fight.foes.find(y => y.u === f.u), op = { can: !!t, glow: lit("f", f.u) || !!(G && G.mark === f.u) };
    if (t) {
      const up3 = x && x.k !== f.k; /* finished, but it gets up again. That is a surprise (Bryan), so it reads like any other enemy */
      const out = [x && !up3 ? (f.hp - x.hp > 0 ? `−${f.hp - x.hp} health` : "No damage") : f.k === "lock" ? nm(f.who) + " is out" : f.husk ? "Broken" : "Finished"], q = x && t.c.fight.foes.indexOf(x) + 1;
      if (x && !up3 && q !== i + 1 && !x.husk) out.push(`moves to ${q}`); if (x && (x.held || 0) > (f.held || 0) && !f.husk) out.push(`its attack does ${x.held - (f.held || 0)} less`); if (!auto) { const v = saves(fc, t); if (v) out.push(v); }
      { const me = t.c.party.find(p => p.id === h.id); if (AS.COUNTERS[f.k] && AS.COUNTERS[f.k].k === "many" && me && me.hp < h.hp) out.push(`costs ${nm(h.id)} ${h.hp - me.hp}`); } const late = lateWord(f, x, t.c, q); if (late) { if (out[0] === "No damage") out[0] = late; else out.splice(1, 0, late); } if (arm === "allmine" && f.wine) out[0] = `${nm(h.id)} drinks it`; if (out[0] === "No damage" && out.length > 1) out.shift(); op.would = out; if (!auto) op.fires = firesRow(firesOf(t.c).filter(x => !will.includes(x))); op.hp = x && !up3 ? x.hp : 0;
    } else if (!play) { const y = fc.after.fight.foes.find(q => q.u === f.u); op.hp = y && y.k === f.k ? y.hp : 0; }
    return foeCard(f, i, op);
  }).join("");
  const us = s.party.map((p, i) => {
    const t = !auto && can.includes(p.id) ? trial(h, arm, p.id) : null, op = { can: !!t, glow: lit("p", p.id), will, fires: t ? firesRow(firesOf(t.c).filter(x => !will.includes(x))) : "" };
    if (!play) { const c = t || w; op.after = (c ? c.fc && c.fc.after : fc.after) ? ((c ? c.fc.after : fc.after).party.find(x => x.id === p.id) || { hp: 0 }) : null; }
    if (t) { const v = saves(fc, t); op.would = [v || "no change"]; }
    return personCard(p, i, op);
  }).join("");
  if (G && G.scout && !play) scouting(G); const look1 = G && G.scout && !play ? scoutBoard(G) : null;
  const anyone = play ? "" : orderTip(left), line = play ? msg : G ? null : msg || (d ? (d.t === "foe" ? `${sumOf(h, arm)}<span>Tap an enemy.</span>` : d.t === "wine" ? "Pick an open wine." : auto ? "The arrows show what would change." : "Tap an animal.") : s.puzzle ? s.hint ? "" : s.warm ? "A warm-up. Beat them all this round." : "Beat them all this round without losing anyone." : anyone || hint(fc, left));
  document.body.classList.add("infight"); if (arm || play) { const b = $("#line1"); if (b && b.className !== "up") b.remove(); }
  const i = s.party.indexOf(h), sw = by => { const n = s.party[i + by]; return h && n && (F.swaps || AS.shod(h, n)) && !h.root && !n.root; };
  const key = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.key : null;
  box.innerHTML = `<div class="fight${anyone ? " anyone" : ""}"><div class="arena night${s.lesson && !s.starter ? "" : " quiet"}${s.starter ? " named" : ""}${!AS.rule(s, "light") ? "" : " " + AS.glowOf(s.candle)}">${backdrop()}<div class="hud"><button class="menu" id="menu" data-key="menu">Menu</button><b>${where()}</b><span>${s.puzzle ? "One round" : `Round ${F.round}`}</span><span class="r">${s.starter && s.starter < 6 ? "" : wax(play ? undefined : end ? end.candle : s.candle)}</span></div>${play ? "" : hintBox()}${strip(h, will, w ? w.c : sure1)}
    <div class="line foes">${look1 ? look1.foes : foes}</div><div class="aimbox${w ? " would" : ""}">${play ? aims(o.act || []) + `<div class="mid">${[1, 2, 3, 4].map(n => `<div class="spot"><small>${n}</small></div>`).join("")}</div>` : look1 ? look1.mid : middle(shown, party, w ? w.c.fight.foes : F.foes)}</div><div class="line us">${look1 ? look1.us : us}</div>
    ${G && !play ? "" : `<p id="say" role="status">${line || ""}</p>`}</div>
    <div class="dock${G && !play ? G.free ? " free" : " taught" + (G.ok || G.share ? " reads" : "") + (G.swap ? " swaps" : "") + (G.end ? " ends" : "") + (G.show || G.share && info ? " shows" : "") + (auto ? " uses" : "") : ""}">${G && !play ? coachBox(G) : ""}<div class="detail${info && F.foes.some(f => f.u === info && FOES[f.k].boss) ? " over" : ""}">${h ? detail() : ""}</div>${h ? `<div class="skills" style="--n:${Math.max(s.starter ? 2 : 3, h.skills.length)}">${h.skills.map(k => skillButton(h, k)).join("")}</div>
      ${s.starter && s.starter < 4 ? "" : `<div class="tools${s.starter && s.starter < 7 ? " two2" : ""}">${(s.starter && s.starter < 7 ? [] : ["steady", "step"]).map(k => `<button class="tool${arm === k ? " on" : ""}${lit("k", k) ? " glow" : ""}" data-k="${k}" data-key="k${k}" ${AS.bar(s, h, k) ? "disabled" : ""}>${SK[k].name}<small>${k === "steady" ? "3 guard" : "uses the turn"}</small></button>`).join("")}<button class="tool${lit("swap", -1) ? " glow" : ""}" data-swap="-1" data-key="s-" ${sw(-1) ? "" : "disabled"}>Swap forward<small>${F.swaps ? F.swaps > 1 ? "free, twice" : "free" : "used"}</small></button><button class="tool${lit("swap", 1) ? " glow" : ""}" data-swap="1" data-key="s+" ${sw(1) ? "" : "disabled"}>Swap back<small>${F.swaps ? F.swaps > 1 ? "free, twice" : "free" : "used"}</small></button></div>`}` : ""}
      <div class="barr"><button class="btn ghost" id="undo" data-key="undo" ${(undo.length || canBack()) && !play ? "" : "disabled"}>${!undo.length && !play && canBack() ? "Go back<small>to the map</small>" : "Undo"}</button><button class="btn main${play ? "" : sure ? " sure" : left ? " early" : ""}${lit("end") ? " glow" : ""}" id="end" data-key="end">${play ? "Skip" : sure ? `End it with ${left} still to act?` : left ? `End early<small>${left} still to act</small>` : "End round"}</button></div></div></div>`;
  if (key) { const e = $(`[data-key="${key}"]`); if (e && !e.disabled) e.focus({ preventScroll: true }); }
  $("#menu").onclick = menu; pickUp(); $("#end").onclick = () => play ? skip && skip() : endRound(); $("#undo").onclick = back;
  if (!play && !G && h && AS.rule(s, "home") && !arm) mark([PEOPLE[h.id].home], "home1");
  if (!play && !s.lesson) lessonDue(fc);
  if (play) return;
  /* the panel is redrawn as you point at things, so this listens on the panel itself */
  { const D = $(".detail"); if (D) D.onclick = e => { const v = e.target.closest("[data-wine]"); if (v) return perform(v.dataset.wine); const z = e.target.closest("[data-share]"); if (z) { if (!z.disabled && may("share", +z.dataset.share)) { info = null; arm = "share"; perform(+z.dataset.share); } return; } const b = e.target.closest("[data-it]"); if (!b) return; chipOn = b.dataset.it; arm = null; info = null; SND.play("tap"); drawFight(); chipOn = ""; }; }
  $$("[data-chip]").forEach(b => b.onclick = () => { chipOn = b.dataset.chip; arm = null; info = null; SND.play("tap"); drawFight(); chipOn = ""; });
  if (look1) {
    $$("[data-scout]").forEach(b => b.onclick = () => { scoutAt.p = +b.dataset.scout; scoutAt.n = 99; SND.play("tap"); drawFight(); });
    if (!still() && Element.prototype.animate) { const e = $(".foes .who:not(.ghost1) .pic"); if (e) e.animate([{ transform: "translateY(-10px)", opacity: .3 }, { transform: "none", opacity: 1 }], { duration: 240, easing: "ease-out" }); look1.hits.forEach(q => { const v = $$(".us .who")[q - 1], pic = v && $(".pic", v); if (!pic) return; pic.animate([{ transform: "none" }, { transform: "translateX(-6px)", filter: "brightness(1.5)" }, { transform: "translateX(5px)" }, { transform: "none", filter: "none" }], { duration: 320, delay: 420 }); }); }
  }
  $$("[data-p]").forEach(b => b.onclick = () => tapPerson(b.dataset.p)); $$("[data-f]").forEach(b => b.onclick = () => tapFoe(+b.dataset.f));
  $$("[data-k]").forEach(b => { b.onclick = () => tapSkill(b.dataset.k); if (mouse()) { b.onmouseenter = () => { if (!arm) $(".detail").innerHTML = detail(b.dataset.k); }; b.onmouseleave = () => { if (!arm) $(".detail").innerHTML = detail(); }; } });
  $$("[data-swap]").forEach(b => b.onclick = () => swapWith(+b.dataset.swap));
  if ($("#shutb")) $("#shutb").onclick = () => { info = null; drawFight(); };
  if ($("#use")) $("#use").onclick = () => perform(d.t);
  if ($("#ok")) $("#ok").onclick = () => { info = null; clearTimeout(scoutAt.t); const G0 = coach(); passed(); if (G0 && G0.scout) { s.looked = (s.looked || []).concat(s.starter); save(); } drawFight(); }; if ($("#doit")) $("#doit").onclick = doIt; if ($("#skipLesson")) $("#skipLesson").onclick = skipEarly;
  /* point at a creature, or tap it, to see only its own arrows */
  const alone = u => { const X = $(".aimbox"); if (!X) return; const L = $$("[data-a]", X), own = L.filter(e => +e.dataset.a === u); X.classList.toggle("one", own.length > 0); L.forEach(e => e.classList.toggle("on1", own.includes(e))); }; if (info && !arm) alone(info);
  if (mouse() && !arm && !s.lesson) $$(".arena .who").forEach(b => { const D = $(".detail"), was = D && D.innerHTML; if (!D || D.classList.contains("over")) return; b.addEventListener("mouseenter", () => { const i0 = info, s0 = sel; if (b.dataset.f) info = +b.dataset.f; else { info = null; sel = b.dataset.p; } D.innerHTML = detail(); const x = $("#shutb", D); if (x) x.remove(); if (b.dataset.p && b.dataset.p !== s0) peekAt(hero()); info = i0; sel = s0; }); b.addEventListener("mouseleave", () => { D.innerHTML = was; peekAt(); }); });
  if (mouse() && !arm) $$(".arena [data-f]").forEach(b => { b.addEventListener("mouseenter", () => alone(+b.dataset.f)); b.addEventListener("mouseleave", () => alone(info)); });
  /* with a mouse, pointing at a target shows the whole middle row as it would be */
  if (mouse() && arm && !auto) $$(".arena .can").forEach(b => { const t = b.dataset.f ? +b.dataset.f : b.dataset.p, M = $(".aimbox"), was = M.innerHTML; b.onmouseenter = () => { const x = trial(h, arm, t); if (x) { M.innerHTML = middle(x.fc, x.c.party, x.c.fight.foes); M.classList.add("would"); } }; b.onmouseleave = () => { M.innerHTML = was; M.classList.remove("would"); }; });
}
/* somebody else's skills, to read and not to press, for as long as the mouse is on them */
function peekAt(h) {
  const K = $(".dock .skills:not(.peek)"), old = $(".dock .peek"), dock = $(".dock"); if (old) old.remove(); if (!K) return; dock.classList.toggle("peeking", !!h); if (!h) return;
  const n = document.createElement("div"); n.className = "skills peek"; n.style.cssText = `--n:${Math.max(3, h.skills.length)};min-height:${K.offsetHeight}px`; n.innerHTML = h.skills.map(k => skillButton(h, k)).join(""); $$("button", n).forEach(b => { b.tabIndex = -1; b.removeAttribute("data-k"); b.removeAttribute("data-key"); }); K.after(n);
}
/* one line of help, the first time each thing comes up */
let told = "";
/* after a turn the next animal in line is picked for you, which looks like a fixed order. So this says it isn't, for the first few rounds
   or until somebody goes out of line */
function orderTip(left) {
  if (!s || s.lesson && !s.starter || s.puzzle || busy || seen.order || left < 2 || coach()) return ""; const F = s.fight, at = (s.fights || 0) + "." + (s.starter || 0) + "." + F.round;
  if (seen.orderAt !== at) { if ((seen.orderN || 0) > 3) return ""; seen.orderN = (seen.orderN || 0) + 1; seen.orderAt = at; write(SEEN, seen); }
  return `They can act in any order. Tap who goes ${s.party.some(p => p.acted) ? "next" : "first"}.`;
}
function hint(fc, left) {
  const F = s.fight, at = s.floor + "." + s.step + "." + F.round; if (told.startsWith(at + "|")) return told.slice(at.length + 1);
  let t = after; after = ""; if (!t && F.foes.some(f => f.k === "lock") && F.foes.every(f => f.husk)) return `Only the cask is left. ${F.lock === 1 ? "This is the last round." : F.lock + " rounds to break it open."}`; if (s.starter) return t || (s.starter === 7 && F.round === 1 ? "Tap the big one to read how it fights." : "");
  if (!t && !s.lesson && F.round === 1 && F.foes.some(f => !f.husk && !seen["f-" + f.k]) && tip("read")) t = "Tap an enemy to read it.";
  else if (!t && !s.lesson && F.foes.some(f => f.husk) && !seen["s-cask"] && tip("s-cask")) t = "A cask holds its place until someone breaks it.";
  else if (!t && !seen.lesson && F.round === 1 && tip("mid")) t = "Arrows show who gets hit. Pick a skill to see it change.";
  else if (!t && F.foes.some(f => f.boss) && tip("boss")) t = "Tap the big one to read how it fights.";
  if (t) { told = at + "|" + t; return t; }
  return "";
}

/* ---------- the first fight ---------- */
const U = k => { const f = s.fight.foes.find(x => x.k === k); return f && f.u; };
const LESSON = {
  1: [() => ({ by: "auditor", scout: s.fight.foes[0].u, t: ["The arrow shows who it hits.", "Back here, it hits nobody."], ok: "Got it" }), () => ({ by: "cooper", t: "I'll take the one in front.", act: ["cooper", "mallet", s.fight.foes[0].u] }), () => ({ by: "auditor", t: "", act: ["auditor", "redpen", s.fight.foes[1].u] }), () => ({ by: "auditor", t: "It left some wine.", look: U("cask") }), () => ({ by: "auditor", t: "", end: 1, show: !!info }), () => ({ by: "cooper", t: "That one will drink it at the end of this round. Let's have it first.", share: ["cooper", U("cask")] })],
  2: [() => ({ by: "cooper", scout: U("hound"), t: ["Up front, it bites.", "Back here, it can't."], ok: "Got it" }), () => ({ by: "cooper", t: "I'll knock it back.", act: ["cooper", "mallet", U("hound")] })],
  3: [() => ({ by: "auditor", t: "Tess is in there. We've got 3 rounds to break it open.", ok: "Got it" }), () => ({ by: "auditor", t: "I'll go first this time. We can go in any order.", act: ["auditor", "redpen", U("lock")] })],
  4: [() => ({ by: "cooper", t: "They're both after Maud. Swap us.", swap: ["cooper", "auditor"] })],
  5: [() => ({ by: "ratter", t: "That's Lucy at the back. I'll drag her out here.", act: ["ratter", "hook", U("lock")] })],
  6: [() => ({ by: "nun", scout: U("weeper"), t: ["Up front, it spits.", "Here, it drips on the candle."], ok: "Got it" }), () => ({ by: "nun", t: "Burning uses the candle too.", act: ["nun", "burn", U("weeper")] })]
};
const lines1 = () => s && s.starter && LESSON[s.starter] || [], coach = () => { if (!s || !s.starter || s.phase !== "fight" || !lines1()[step]) return null; const G = lines1()[step]();
  /* going back in after losing doesn't start with the same look again */
  if (G.scout && (s.looked || []).includes(s.starter)) { step++; return coach(); } return G; };
/* ---------- a first look at a creature: it walks through the four places, and the board shows what it would do in each.
   It goes round twice and stops at the front. Tapping a place puts it there ---------- */
let scoutAt = { u: 0, p: 1, n: 0, t: 0 };
function scouting(G) {
  if (scoutAt.u !== G.scout) { clearTimeout(scoutAt.t); scoutAt = { u: G.scout, p: 1, n: 0, t: 0 }; }
  clearTimeout(scoutAt.t); if (still() || scoutAt.n >= 8) return; const u = G.scout;
  scoutAt.t = setTimeout(() => { const g = coach(); if (!g || g.scout !== u || busy) return; if ($(".sheet") || document.hidden || $("#play").hidden) return scouting(g); scoutAt.n++; scoutAt.p = scoutAt.p % 4 + 1; drawFight(); }, scoutAt.p === 2 || scoutAt.p === 4 ? 1500 : 1150);
}
function scoutBoard(G) {
  const real = s, c = AS.clone(s), f = c.fight.foes.find(x => x.u === G.scout), p = scoutAt.p; f.holds = ""; c.fight.foes = [1, 2, 3, 4].map(i => i === p ? f : { u: -i, k: "cask", husk: 1, hp: 6, max: 6, guard: 0, aim: 0 });
  s = c; const fc = AS.forecast(c), m = AS.moveOf(f, p), hits = m.at ? AS.aimOf(f, p, c).filter(q => c.party[q - 1]) : [], after = fc && fc.after, foes = [1, 2, 3, 4].map(i => i === p ? foeCard(f, i - 1, { glow: 0 }) : `<button class="who ghost1" data-scout="${i}" data-key="sc${i}" aria-label="Show it in place ${i}"><div class="pic">${ART.svg(f.k)}</div><i class="n1">${i}</i></button>`).join("");
  const us = c.party.map((q, i) => personCard(q, i, { after: after ? after.party.find(x => x.id === q.id) : null })).join(""), mid = middle(fc, c.party, c.fight.foes); s = real; return { foes, us, mid, hits };
}
/* each step is a short list of presses. The one to do now lights up, and every other press just says what to press */
function todo(G) {
  if (G.act) { const [who, k, to] = G.act, f = s.fight.foes.find(x => x.u === to); return [{ t: "Tap " + nm(who), done: sel === who, kind: "p", v: who }, { t: "Tap " + SK[k].name, done: sel === who && arm === k, kind: "k", v: k }, f ? { t: "Tap the " + foeName(f).toLowerCase(), kind: "f", v: to } : { t: "Press Use", kind: "use" }]; }
  if (G.share) return [{ t: "Tap " + nm(G.share[0]), done: sel === G.share[0], kind: "p", v: G.share[0] }, { t: "Tap the cask", done: sel === G.share[0] && info === G.share[1], kind: "f", v: G.share[1] }, { t: "Press Share it", kind: "share", v: G.share[1] }];
  if (G.look) return [{ t: "Tap the " + foeName(s.fight.foes.find(x => x.u === G.look)).toLowerCase(), kind: "f", v: G.look }];
  if (G.swap) return [{ t: "Tap " + nm(G.swap[0]), done: sel === G.swap[0], kind: "p", v: G.swap[0] }, { t: "Press Swap back", kind: "swap", v: 1 }];
  return [G.end ? { t: "Press End round", kind: "end" } : { t: "Press " + G.ok, kind: "ok" }];
}
const now = () => { const G = coach(); return G ? todo(G).find(x => !x.done) : hintStep(); };
/* a puzzle's hint, one move at a time: the move to make now is written at the top and its buttons light up. at is how many of the answer's moves have been made, or -1 if you've gone another way */
const hintAt = () => { const L = thisPuzzle().sol || [], n = undo.length; if (n > L.length) return -1; const c = AS.newPuzzle(s.puzzle, thisPuzzle()), pic = x => JSON.stringify([x.party, x.fight && x.fight.foes]); for (const m of L.slice(0, n)) { if (m[0] === "swap") AS.freeSwap(c, m[1], m[2]); else AS.act(c, m[0], m[1], solTo(c, m)); } return pic(c) === pic(s) ? n : -1; };
const solTo = (c, [who, k, to, at]) => { const f = FOES[to] && (at ? c.fight.foes[at - 1] : c.fight.foes.find(q => q.k === to)); return f ? f.u : to || AS.targets(c, c.party.find(p => p.id === who), k)[0]; };
function hintStep() {
  if (!s || !s.puzzle || !s.hint || s.phase !== "fight" || busy) return null; const L = thisPuzzle().sol || [], n = hintAt(); if (n < 0 || n >= s.hint) return null; if (n === L.length) return { kind: "end" }; const m = L[n];
  if (m[0] === "swap") { const i = s.party.findIndex(p => p.id === m[1]), j = s.party.findIndex(p => p.id === m[2]); return sel === m[1] ? { kind: "swap", v: j - i } : { kind: "p", v: m[1] }; }
  if (sel !== m[0]) return { kind: "p", v: m[0] }; if (arm !== m[1]) return { kind: "k", v: m[1] }; const t = solTo(s, m); return typeof t === "number" ? { kind: "f", v: t } : PEOPLE[t] ? { kind: "p", v: t } : { kind: "use" };
}
function hintBox() {
  if (!s.puzzle || !s.hint || s.phase !== "fight") return ""; const L = thisPuzzle().sol || [], n = hintAt(), up = t => t.replace(/^./, c => c.toUpperCase());
  return `<div class="hintbox" role="status">${n < 0 ? "That isn't the move from the hint. <b>Undo</b> to follow it." : n >= L.length ? "That's every move. <b>End the round.</b>" : n < s.hint ? `<small>Move ${n + 1} of ${L.length}</small><b>${up(solLine(L[n]))}</b>` : "The next move is yours. The Menu can show you one more."}</div>`;
}
const lit = (kind, v) => { if (busy) return false; const n = now(); return !!n && n.kind === kind && (v === undefined || n.v === v); };
/* true when this press may go ahead */
function may(kind, v) {
  const G = coach(); if (!G || busy) return true; if (G.free) { step = 99; nudge = ""; return true; }
  if (lit(kind, v)) { nudge = ""; return true; }
  const was = todo(G).find(x => x.kind === kind && x.v === v); nudge = was && was.done ? "" : "Not that one yet."; drawFight(); return false;
}
const passed = () => { if (coach()) step++; nudge = ""; };
function doIt() { const n = now(); if (!n || busy) return; if (n.kind === "p") tapPerson(n.v); else if (n.kind === "k") tapSkill(n.v); else if (n.kind === "f") tapFoe(n.v); else if (n.kind === "share") { info = null; arm = "share"; perform(n.v); } else if (n.kind === "use") perform(SK[arm].t); else if (n.kind === "swap") swapWith(n.v); else if (n.kind === "end") endRound(); }
function coachBox(G) {
  const L = todo(G), n = L.find(x => !x.done);
  return `<div id="say" class="coach${G.scout ? " scout1" : ""}"${G.scout ? "" : ' role="status"'}><span class="who1">${ART.svg(G.by)}</span>${G.t ? `<p><b>${nm(G.by)}:</b> ${Array.isArray(G.t) ? still() ? G.t.join(" ") : G.t[scoutAt.p > 2 ? 1 : 0] : G.t}</p>` : `<p>${n.t}.</p>`}${G.ok ? "" : `<ol class="do sr">${L.map(x => `<li class="${x.done ? "done" : x === n ? "now" : ""}">${x.t}</li>`).join("")}</ol>`}${nudge ? `<p class="nudge">${nudge} ${n.t}.</p>` : ""}<div class="cb">${G.ok ? `<button id="ok" data-key="ok">${G.ok}</button>` : '<button class="no" id="doit" data-key="doit">Do it for me</button>'}<button class="no" id="skipLesson">Skip this cellar</button></div></div>`;
}

/* ---------- presses ---------- */
function tapPerson(id) { if (busy || !may("p", id)) return; const h = hero(); sure = false; if (!coach() && arm && h && AS.targets(s, h, arm).includes(id)) return perform(id); sel = id; arm = null; info = null; msg = ""; SND.call(id); drawFight(); }
function tapFoe(u) { if (busy || !may("f", u)) return; const h = hero(); sure = false; if (arm && h && AS.targets(s, h, arm).includes(u)) return perform(u); arm = null; info = info === u ? null : u; if (info) { const f = s.fight.foes.find(x => x.u === u); if (f && !seen["f-" + f.k]) { seen["f-" + f.k] = 1; write(SEEN, seen); } } if (coach() && coach().look) passed(); msg = ""; SND.play("tap"); drawFight(); }
/* the four places, and what this creature does in each. The one it's in now is lit */
function byPlace(f, alone) {
  const d = FOES[f.k], at = alone ? 0 : s.fight.foes.indexOf(f) + 1, one = p => { const m = AS.moveOf(AS.awake(f), p); if (!m || !m.name) return ""; const n = m.dmg ? AS.baseOf(f, m) : 0, L = []; if (n) L.push(`<b>${n}</b>${gl("sword", "damage")}`); if (m.go) L.push(`<span class="mv">${gl("fwd", "moves forward")}</span>`); if (m.cover || m.armour) L.push(gl("shield", "guard")); if (m.wick) L.push(gl("candle", "puts out candle")); if (m.purse) L.push('<span class="coin" role="img" aria-label="takes coins"></span>'); if (m.feed || m.self) L.push(gl("heart", "heals")); if (m.wind || m.more) L.push(gl("up", "its next attack is bigger")); const w = m.at ? [...new Set(m.at.flat())].sort() : []; return `<span class="pm">${L.join("") || "–"}</span>${n && w.length ? dots(w) : ""}`; };
  return `<span class="byp">${[1, 2, 3, 4].map(p => `<span class="${p === at ? "here1" : ""}"><small>${p}</small>${one(p)}</span>`).join("")}</span>`;
}
/* light up places on the board */
const mark = (L, c) => $$(".mid .spot").forEach((e, i) => e.classList.toggle(c, L.includes(i + 1)));
function tapSkill(k) { if (busy || !may("k", k)) return; const h = hero(), why = AS.bar(s, h, k); sure = false; info = null; msg = ""; if (why) { arm = null; drawFight(); $(".detail").innerHTML = detail(k); if (why.startsWith("Works from")) mark(AS.FROM(h, k), "from1"); return; } arm = arm === k ? null : k; SND.play("tap"); drawFight(); }
function back() { if (busy || s.lesson && coach()) return; if (!undo.length) return goBack(); const b = shot(); s = undo.pop(); arm = null; info = null; msg = ""; sure = false; if (!hero()) sel = s.party[0].id; save(); drawFight(); react(b, { quiet: 1 }); }
function swapWith(by) {
  const o = s.party[s.party.indexOf(hero()) + by]; if (busy || !o || !may("swap", by)) return; const was = AS.clone(s), b = shot();
  if (AS.freeSwap(s, sel, o.id)) { SND.play("swap"); passed(); undo.push(was); arm = null; msg = ""; sure = false; save(); drawFight(); react(b, {}); flash(s.fight.zap); }
}
function perform(t) {
  if (busy) return; { const L = s.party.filter(p => !p.acted); if (!coach() && !s.puzzle && L.length > 1 && L[0].id !== sel) { seen.order = 1; write(SEEN, seen); } } const was = AS.clone(s), b = shot(), who = sel, k = arm, go = landing(b, who, k, t), lv = AS.lvl(hero(), k); if (!AS.act(s, sel, arm, t)) return; note(`${nm(who)} ${SK[k].name}${typeof t === "number" ? " on " + (was.fight.foes.findIndex(f => f.u === t) + 1) : PEOPLE[t] ? " on " + nm(t) : ""}`); passed(); hear(k, was); const plus = extra(was, who, k, t, lv);
  undo.push(was); arm = null; sure = false; msg = wentOff(firesOf(s)); if (k === "share") { seen["s-wine"] = 1; write(SEEN, seen); } if (k === "second") msg = `${BOTTLES[t].name} counts twice until the fight ends.`; if (k === "raise") msg = `${nm(s.party[s.party.length - 1].id)} is back.`; if (s.fight && s.fight.led) msg = `Whoever goes next hits for ${s.party.some(p => p.big && p.path === "books") ? 7 : 4} more.`; if (hero().path === "exec" && !hero().acted && was.fight.foes.some(f => (f.mark || hero().big) && !f.husk && !s.fight.foes.some(x => x.u === f.u))) msg = `${nm(who)} can act again.`; if (s.fight && s.fight.freed && !was.fight.freed) { msg = `${nm(s.fight.captive)} is out.`; SND.play("glass"); } if (hero().acted) { const n = s.party.find(p => !p.acted); if (n) sel = n.id; }
  const up1 = AS.live(s).find(f => FOES[f.k].of && was.fight.foes.some(x => x.u === f.u && x.k !== f.k)); if (up1) { msg = riseSay(up1.k) + "."; seen["f-" + up1.k] = 1; write(SEEN, seen); setTimeout(() => SND.play("half"), 300); }
  if (AS.live(s).length) { save(); drawFight(); { const w = fx($(".arena"), go.from, go.to, k, lv); react(b, { actor: "p" + who, wait: w, plus }); flash(s.fight.zap, w); land1(was, w); if (up1) angelSays(up1, "rise", w + 700); else if (!halfway(was) && was.fight.foes.some(f => !f.husk && f.k !== "lock" && !s.fight.foes.some(x => x.u === f.u && !x.husk))) speak(who, "kill", .3, w + 480); } return; }
  /* that was the last one: let the blow land before moving on */
  const next = AS.clone(s); undo = []; AS.settle(next); truth = next; save(); busy = true; msg = [wentOff(firesOf(s)), s.fight.flee ? "You caught her." : "That was the last of them."].filter(Boolean).join(" ");
  const left1 = s.fight.foes.some(f => f.wine), new1 = left1 && !seen["s-left"]; if (new1) { seen["s-left"] = 1; write(SEEN, seen); }
  const cheer = !left1 && speak(s.party[Math.floor(Math.random() * s.party.length)].id, "win", .3, 900);
  drawFight({ play: 1 }); if (left1) setTimeout(pourOut, still() ? 0 : 620); { const w = fx($(".arena"), go.from, go.to, k, lv); react(b, { actor: "p" + who, wait: w, plus }); flash(s.fight.zap, w); land1(was, w); setTimeout(() => SND.phrase("win"), still() ? 0 : w + 380); } hold(next, still() ? new1 ? 2500 : 0 : new1 ? 4200 : left1 ? 2500 : cheer ? 3600 : 1250);
}
/* wine nobody drank goes round to everyone when the fight ends: it runs from the cask to each of them */
function pourOut() {
  if (!s || s.phase !== "fight") return; const A = $(".arena"), K = $(".aimbox"), W = s.fight.foes.filter(f => f.wine); if (!A || !W.length) return;
  if (K) { const n = document.createElement("div"); n.className = "left1"; n.setAttribute("role", "status"); n.innerHTML = "Wine left over? <b>Everyone shares it.</b>"; K.appendChild(n); }
  SND.play("cork"); const R = A.getBoundingClientRect(), us = $$(".arena .who[data-p]");
  W.forEach((f, i) => { const c = $(`.arena [data-key="f${f.u}"]`), from = c && c.getBoundingClientRect(); us.forEach((e, j) => { const say = { red: "+2", white: "+3 guard", fizz: "+2 hit" }[f.wine]; if (still() || !from || !e.animate) return float(e, say, "ok"); const to = e.getBoundingClientRect(), at = i * 320 + j * 90;
    for (let q = 0; q < 4; q++) { const d = document.createElement("i"); d.className = "dr drop1 " + f.wine; d.setAttribute("aria-hidden", "true"); Object.assign(d.style, { left: from.left + from.width / 2 - R.left + A.scrollLeft + "px", top: from.top + from.height * .45 - R.top + A.scrollTop + "px" }); A.appendChild(d); const dx = to.left + to.width / 2 - from.left - from.width / 2, dy = to.top + to.height * .45 - from.top - from.height * .45; d.animate([{ transform: "translate(0,0) rotate(45deg) scale(.5)", opacity: 0 }, { transform: `translate(${dx * .35}px,-34px) rotate(45deg) scale(1.2)`, opacity: 1, offset: .3 }, { transform: `translate(${dx}px,${dy}px) rotate(45deg) scale(1)`, opacity: 1, offset: .92 }, { transform: `translate(${dx}px,${dy}px) rotate(45deg) scale(.3)`, opacity: 0 }], { duration: 760, delay: at + q * 70, easing: "ease-in", fill: "both" }); setTimeout(() => d.remove(), 1200 + at + q * 70); }
    float(e, say, "ok", at + 780); setTimeout(() => SND.note(j, .7), at + 760); });
    if (c && c.animate && !still()) $(".pic", c).animate([{ transform: "none" }, { transform: "rotate(-9deg) scale(1.06)", offset: .3 }, { transform: "none" }], { duration: 700, delay: i * 320 }); });
}
/* what a skill sounds like, and what it did */
const NOISE = { swing: "big", sweep: "hit", throw: "hit", pull: "push", stamp: "hit", raise: "ward" }, NOISE2 = { fire: "fire", glass: "glass", leaves: "heal", ward: "ward", puff: "push", stars: "ward", thorns: "ward" };
function hear(k, was) { const [how, what] = (FX[k] || "raise ward").split(" "), n = x => x.fight ? AS.live(x).length : 0, pos = x => x.fight.foes.filter(f => !f.husk).map(f => f.u).join(), wait = still() ? 0 : 240; const dealt1 = was.fight.foes.reduce((a, f) => { const x = s.fight && s.fight.foes.find(q => q.u === f.u); return f.husk ? a : a + Math.max(0, f.hp - (x && !x.husk ? x.hp : 0)); }, 0), loud = dealt1 ? Math.min(1.25, .45 + dealt1 * .07) : 1, go = (z, ms) => ms && !still() ? setTimeout(() => SND.play(z, loud), ms) : SND.play(z, loud); go(k === "charge" || k === "pop" ? "big" : NOISE2[what] || NOISE[how], how === "raise" ? 60 : wait); if (n(s) < n(was)) go("fall", wait + 160); else if (pos(s) !== pos(was)) go("push", wait + 120); }
/* how much of what just happened is down to upgrades: the same move again, as it was before any */
function extra(was, who, k, t, lv) {
  const out = {}; if (!lv) return out; const c = AS.clone(was), h = c.party.find(p => p.id === who); h.up[k] = 0; h.tw = {}; const ok = AS.act(c, who, k, t), hp = (z, u) => { const f = z.fight.foes.find(x => x.u === u); return f && !(f.husk && !was.fight.foes.find(x => x.u === u).husk) ? f.hp : 0; };
  was.fight.foes.forEach(f => { const d = hp(ok ? c : was, f.u) - hp(s, f.u); if (d > 0) out["f" + f.u] = `+${d}`; });
  s.party.forEach(p => { const q = (ok ? c : was).party.find(x => x.id === p.id); if (!q) return; const d = [["hp", "health"], ["guard", "guard"], ["boost", "damage"], ["press", "pressure"], ["thorn", "spines"]].map(([a, w]) => [(p[a] || 0) - (q[a] || 0), w]).filter(x => x[0] > 0)[0]; if (d) out["p" + p.id] = `+${d[0]} ${d[1]}`; });
  if (!Object.keys(out).length && s.candle > c.candle) out["p" + who] = `+${s.candle - c.candle} candle`; return out;
}
function hold(next, ms) { let done = false; const go = () => { if (done) return; done = true; clearTimeout(timer); busy = false; skip = null; truth = null; s = next; sel = null; msg = ""; draw(); window.scrollTo(0, 0); }; const timer = setTimeout(go, ms); skip = go; if (!ms) go(); }

/* ---------- skills in the air: the skill's own drawing goes to where it lands, and leaves a mark. Upgraded ones are bigger, gilded, and leave more ---------- */
const FX = { mallet: "swing burst", wall: "raise ward", hoop: "throw stop", roll: "sweep burst", plug: "raise ward", tally: "stamp stars", redpen: "throw slash", writeoff: "stamp slash", recount: "raise stars", balance: "raise leaves", corkscrew: "stamp splash", pour: "raise leaves", decant: "raise ward", goodyear: "raise stars", salts: "raise puff", terrier: "throw claws", hook: "pull slash", whistle: "throw stop", bait: "throw puff", flush: "sweep puff", quarter: "raise stars", pop: "throw burst", corkshot: "throw burst", shards: "sweep glass", rack: "sweep glass", burn: "throw fire", trim: "raise fire", psalm: "raise leaves", snuff: "sweep puff", vigil: "raise ward", step: "raise puff", steady: "raise ward", share: "raise splash", door: "raise ward", drive: "swing burst", warrant: "stamp slash", carry: "stamp stars", raise: "raise leaves", second: "raise splash", snare: "throw claws", muster: "sweep puff", shake: "raise stars", spray: "sweep splash", burnall: "sweep fire", relight: "raise fire", hedge: "raise thorns", downline: "sweep burst", cross: "throw stars", allmine: "pull splash", smash: "sweep glass", holdto: "stamp stop", again: "raise stars", dose: "throw splash", bristle: "raise thorns", charge: "throw burst", dare: "throw stop", pincushion: "raise thorns", quills: "sweep thorns", misdirect: "throw stars", siphon: "pull splash", shell: "swing puff", pocket: "pull stars", slip: "raise puff", stamp: "stamp splash", crack: "sweep burst", slide: "sweep splash", melt: "raise fire", hush: "sweep stop", spur: "throw claws", mimic: "raise stars", bill: "throw burst", egg: "raise stars", sense: "sweep stars" };
/* root: the box to draw in. from, to: places on the page, as rectangles. Returns how long until it lands */
function fx(root, from, to, k, lv) {
  if (still() || !Element.prototype.animate || !root || !from || !to.length || !FX[k]) return 0;
  const [how, what] = FX[k].split(" "), R = root.getBoundingClientRect(), z = Math.max(34, Math.min(76, from.width * .5)) * (1 + lv * .22), mid = q => [q.left + q.width / 2 - R.left + root.scrollLeft, q.top + q.height * .4 - R.top + root.scrollTop];
  const put = (html, [x, y], size) => { const n = document.createElement("div"); n.className = "fx"; n.setAttribute("aria-hidden", "true"); n.innerHTML = html; Object.assign(n.style, { left: x - size / 2 + "px", top: y - size / 2 + "px", width: size + "px", height: size + "px" }); root.appendChild(n); setTimeout(() => n.remove(), 1500); return n; };
  const A = mid(from), T = to.map(mid), way = ([x, y], [u, v]) => `translate(${x - u}px,${y - v}px)`, opt = (duration, delay, easing) => ({ duration: duration * 1.25, delay: (delay || 0) * 1.25, easing: easing || "ease-out", fill: "both" });
  const land = (p, at) => { for (let i = 0; i <= lv; i++) { const o = i ? [p[0] + (i % 2 ? z * .55 : -z * .55), p[1] - z * .35] : p, m = put(ART.mark(what), o, z * (i ? .8 : 1.25)); m.animate([{ transform: "scale(.2) rotate(-20deg)", opacity: 0 }, { transform: "scale(1.15) rotate(4deg)", opacity: 1, offset: .35 }, { transform: "scale(1.25) rotate(8deg)", opacity: 0 }], opt(520, at + i * 90)); } };
  let wait = 230;
  if (how === "sweep") { wait = 160; const a = T[0], b = T[T.length - 1], n = put(ART.icon(k, lv), a, z), dx = b[0] - a[0]; n.animate([{ transform: `translate(${-z}px,0) rotate(0)`, opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { transform: `translate(${dx + z}px,0) rotate(360deg)`, opacity: 0 }], opt(260 + T.length * 90, 0, "linear")); T.forEach((p, i) => land(p, 130 + i * 90)); return wait * 1.25; }
  T.forEach((p, i) => {
    const n = put(ART.icon(k, lv), p, z);
    if (how === "throw") n.animate([{ transform: `${way(A, p)} scale(.6) rotate(-90deg)`, opacity: 1 }, { transform: "none", opacity: 1, offset: .55 }, { transform: "scale(1.2)", opacity: 0 }], opt(420, 0, "ease-in"));
    if (how === "pull") { const q = [T[0][0] - A[0], T[0][1] - A[1]]; n.animate([{ transform: `${way(A, p)} scale(.6)`, opacity: 1 }, { transform: "none", opacity: 1, offset: .4 }, { transform: "none", opacity: 1, offset: .5 }, { transform: `translate(${-q[0] * .5 - z * .4}px,${-q[1] * .35}px)`, opacity: 0 }], opt(620, 0)); }
    if (how === "swing") { n.style.transformOrigin = "50% 100%"; n.animate([{ transform: `translateY(${-z * .5}px) rotate(-80deg)`, opacity: 0 }, { transform: `translateY(${-z * .5}px) rotate(-95deg)`, opacity: 1, offset: .3 }, { transform: "translateY(0) rotate(25deg)", opacity: 1, offset: .55 }, { transform: "translateY(0) rotate(15deg)", opacity: 0 }], opt(460, 0, "ease-in")); wait = 250; }
    if (how === "stamp") n.animate([{ transform: "scale(2.4) rotate(-14deg)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: .5 }, { transform: "scale(1)", opacity: 1, offset: .8 }, { transform: "scale(1)", opacity: 0 }], opt(460, 0, "ease-in"));
    if (how === "raise") n.animate([{ transform: "translateY(26px) scale(.5)", opacity: 0 }, { transform: "translateY(-4px) scale(1.1)", opacity: 1, offset: .4 }, { transform: "translateY(-10px)", opacity: 1, offset: .75 }, { transform: "translateY(-26px)", opacity: 0 }], opt(760, i * 60));
    land(p, how === "raise" ? 150 + i * 60 : wait - 20);
  });
  return (how === "raise" ? 120 : wait) * 1.25;
}
/* where a skill lands, worked out before anything moves */
function landing(b, who, k, t) {
  const d = SK[k], i = s.party.findIndex(p => p.id === who), R = q => b[q] && b[q].r; let to;
  if (d.t === "all") to = d.at.slice().sort().map(n => s.fight.foes[n - 1]).filter(Boolean).map(f => "f" + f.u); else if (k === "psalm" || k === "hedge" || k === "relight") to = s.party.map(p => "p" + p.id); else if (k === "wall" && s.party.some(p => p.path === "wall1") || k === "pour" && s.party.some(p => p.path === "nurse")) to = s.party.map(p => "p" + p.id); else if (k === "wall") to = ["p" + who].concat(s.party[i + 1] ? ["p" + s.party[i + 1].id] : []); else to = [d.t === "self" ? "p" + who : typeof t === "number" ? "f" + t : d.t === "wine" ? "p" + who : "p" + t];
  return { from: R("p" + who), to: to.map(R).filter(Boolean) };
}

/* ---------- making it felt: people and creatures slide, lunge, shake and show what they lost ---------- */
function shot() { const m = {}; $$(".arena .who[data-key]").forEach(e => { m[e.dataset.key] = { r: e.getBoundingClientRect(), hp: +e.dataset.hp, g: +e.dataset.g, w: ($(".is", e) || { style: {} }).style.width, el: e }; }); return m; }
function float(e, t, c, w, z) { const n = document.createElement("span"); n.className = "fl " + c; n.textContent = t; if (z) n.style.fontSize = z + "px"; n.setAttribute("aria-hidden", "true"); if (w) n.style.animationDelay = w + "ms"; e.appendChild(n); }
function flash(L, w) {
  if (still() || !Element.prototype.animate || !L) return; const done = {};
  L.forEach(([p, i]) => { if (done[p + i]) return; done[p + i] = 1; [$(`.arena [data-key="p${p}"] [data-worn="${i}"]`), $(`#strip [data-chip="${i}"] i`)].filter(Boolean).forEach(e => { const big = e.tagName === "g" ? "translateY(-7px) scale(1.4)" : "translateY(-9px) scale(2.1)"; e.animate([{ transform: "none", filter: "none" }, { transform: big, filter: "drop-shadow(0 0 5px #e9b04a) brightness(1.2)", offset: .3 }, { transform: big, filter: "drop-shadow(0 0 5px #e9b04a) brightness(1.2)", offset: .7 }, { transform: "none", filter: "none" }], { duration: 1100, delay: (w || 0) + 60, easing: "ease-out" }); }); });
}
/* a big number for a big hit, a small one for a small hit */
const sized = n => Math.round(Math.min(46, 19 + n * 1.25));
/* a finished creature comes apart into staves and drops */
function splinter(L, r, q, w) {
  for (let i = 0; i < 9; i++) { const n = document.createElement("i"), a = (i / 9) * 6.28 + .4, d = 26 + (i * 37 % 23), wet = i % 3 === 0; n.className = "bit3" + (wet ? " wet" : ""); n.setAttribute("aria-hidden", "true"); Object.assign(n.style, { left: r.left - q.left + r.width / 2 + "px", top: r.top - q.top + r.height * .5 + "px" }); L.appendChild(n);
    n.animate([{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { opacity: 1, offset: .12 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .8 - 14}px) rotate(${i * 50}deg)`, opacity: 1, offset: .5 }, { transform: `translate(${Math.cos(a) * d * 1.3}px,${Math.sin(a) * d + 26}px) rotate(${i * 90}deg)`, opacity: 0 }], { duration: 640, delay: w + 60, easing: "ease-out", fill: "both" }); setTimeout(() => n.remove(), 900 + w); }
}
/* what your side just did, added up: a note for each hit, climbing as the round goes on, and something more for finishing several at once.
   Only what was earned makes a noise, so a small hit stays small */
function land1(was, w) {
  const F = s.fight, L = was.fight.foes.filter(f => !f.husk).map(f => { const x = F.foes.find(q => q.u === f.u); return f.hp - (x && !x.husk ? x.hp : 0); }).filter(d => d > 0), sum = L.reduce((a, d) => a + d, 0), c = F.chain = F.chain && F.chain.r === F.round ? { r: F.round, n: F.chain.n, d: F.chain.d } : { r: F.round, n: 0, d: 0 }, from = c.n, haul = (F.haul || 0) - (was.fight.haul || 0);
  c.n += L.length; c.d += sum; const slow = still() ? 0 : w; tune(); if (!L.length) return;
  L.forEach((d, i) => setTimeout(() => SND.note(from + i, Math.min(1.5, .55 + d * .06)), slow + i * 80));
  const A = $(".arena"), box1 = $(".arena .hud"); if (haul) setTimeout(() => SND.phrase("spree"), slow + 200);
  if (box1 && !s.lesson && (haul || c.n > 1)) { const n = document.createElement("div"); n.className = "sofar" + (haul ? " haul" : ""); n.setAttribute(haul ? "role" : "aria-hidden", haul ? "status" : "true"); n.innerHTML = haul ? `${F.down} at once <b>+${haul} ${gl("purse", "coins")}</b>` : `${c.n} hits, <b>${c.d}</b> damage`; n.style.animationDelay = slow + 120 + "ms"; box1.appendChild(n); }
  if (still() || !A || !A.animate) return; if (sum > 8) { const q = Math.min(7, sum / 4); A.animate([{ transform: "none" }, { transform: `translate(${q}px,${-q * .5}px)` }, { transform: `translate(${-q}px,${q * .4}px)` }, { transform: `translate(${q * .4}px,0)` }, { transform: "none" }], { duration: 240, delay: w }); if (SND.on && navigator.vibrate && sum > 11) try { setTimeout(() => navigator.vibrate(Math.min(30, 8 + sum)), w); } catch (e) {} }
}
function react(b, o) {
  if (still() || !Element.prototype.animate) return; const w = o.wait || 0;
  $$(".arena .who").forEach(e => {
    const k = e.dataset.key; if (!k) return; const a = b[k], pic = $(".pic", e), foe = k[0] === "f"; if (!pic) return;
    if (!a) { pic.animate([{ transform: "translateY(-24px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 300, easing: "ease-in" }); return; }
    const r = e.getBoundingClientRect(), dx = a.r.left - r.left; if (Math.abs(dx) > 2) e.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], { duration: 280, delay: w, easing: "ease-out", fill: "backwards" });
    if (o.quiet) return;
    const hp = +e.dataset.hp - a.hp, g = +e.dataset.g - a.g, bar = $(".is", e);
    if (hp < 0) { const q = Math.min(13, 3 + -hp * .6); float(e, "−" + -hp, foe ? "" : "bad", w, sized(-hp)); pic.animate([{ transform: `translateX(${-q}px)`, filter: "brightness(1.7)" }, { transform: `translateX(${-q}px)`, filter: "brightness(1.4)", offset: -hp > 7 ? .22 : .08 }, { transform: `translateX(${q}px)`, offset: .5 }, { transform: `translateX(${-q * .5}px)`, offset: .75 }, { transform: "none", filter: "none" }], { duration: 300 + Math.min(140, -hp * 8), delay: w || 90 }); }
    if (hp > 0) float(e, "+" + hp, "ok", w); if (g > 0) float(e, `+${g} guard`, "ok small2", w);
    if (hp && bar) bar.animate([{ width: a.w }, { width: bar.style.width }], { duration: 420, delay: w, easing: "ease-out", fill: "backwards" });
    if (o.actor === k) pic.animate([{ transform: "none" }, { transform: `translateY(${foe ? 16 : -16}px) scale(1.08)` }, { transform: "none" }], { duration: 300, easing: "ease-out" });
    if (o.claw && hp < 0 && !foe) { const m = document.createElement("div"), z = Math.min(70, r.width * .6); m.className = "fx"; m.innerHTML = ART.mark("claws"); Object.assign(m.style, { left: `calc(50% - ${z / 2}px)`, top: "18%", width: z + "px", height: z + "px" }); e.appendChild(m); m.animate([{ transform: "translate(-14px,-14px) scale(.7)", opacity: 0 }, { transform: "none", opacity: 1, offset: .3 }, { transform: "none", opacity: 0 }], { duration: 480, fill: "both" }); }
    if (o.plus && o.plus[k]) float(e, o.plus[k] + " upgrade", "gold", w + 120);
    if (o.miss && o.miss.includes(k)) float(e, "guarded", "ok small2");
  });
  Object.keys(b).forEach(k => { /* whoever is gone fades where they stood */
    if ($(`.arena [data-key="${k}"]`)) return; const L = $(k[0] === "f" ? ".foes" : ".us"); if (!L) return; const g = b[k].el.cloneNode(true), q = L.getBoundingClientRect(), r = b[k].r;
    g.classList.remove("glow", "can", "sel"); g.classList.add("faller"); g.removeAttribute("data-key"); g.removeAttribute("data-f"); g.removeAttribute("data-p"); g.tabIndex = -1; g.setAttribute("aria-hidden", "true"); $$(".fl,.hp,.move,.tags,b", g).forEach(x => x.style.visibility = "hidden");
    Object.assign(g.style, { left: r.left - q.left + "px", top: r.top - q.top + "px", width: r.width + "px", height: r.height + "px" }); L.appendChild(g); if (o.plus && o.plus[k]) float(g, o.plus[k] + " upgrade", "gold", w + 120); float(g, k[0] === "f" ? "−" + b[k].hp : "falls", k[0] === "f" ? "" : "bad", w, k[0] === "f" ? sized(b[k].hp) : 0); if (k[0] === "f") splinter(L, r, q, w);
    $(".pic", g).animate([{ transform: "none", opacity: 1, filter: "brightness(1.7)" }, { transform: "translateY(14px) rotate(9deg)", opacity: 0 }], { duration: 620, delay: w, fill: "both" }); setTimeout(() => g.remove(), 900 + w);
  });
}

/* ---------- the creatures' turn, one blow at a time ---------- */
const riseSay = k => k === "first3" ? "The original angel gets up again, and calls back every angel you've beaten" : "The original angel gets up again, and its eyes are open";
function steps(ev) {
  const out = [], names = {}, dry = []; s.fight.foes.forEach(f => names[f.u] = foeName(f)); let cur = { x: [], miss: [] };
  ev.forEach(e => {
    const add = t => cur.x.push(t); if (e.e === "zap") { (cur.zap = cur.zap || []).push([e.p, e.i]); if (e.i !== "goose") { const z = `${nameOf(e.i)} goes off`; if (!cur.x.includes(z)) add(z); } }
    if (e.e === "snap") { e.foes.forEach(f => { if (!names[f.u]) names[f.u] = foeName(f); }); cur.snap = e; out.push(cur); cur = { x: [], miss: [] }; }
    if (e.e === "act") { cur.actor = "f" + e.u; if (!e.turned && e.at.length) cur.go = { u: e.u, at: e.at }; cur.t = `${names[e.u]}: ${e.name}`; cur.aim = e.at.length && !e.turned; if (e.turned) cur.t += ", on its own side"; }
    if (e.e === "hurt") { add(`${nm(e.p)} loses ${e.n}`); cur.hit = 1; } if (e.e === "block") { add(`${nm(e.p)}'s guard holds`); cur.miss.push("p" + e.p); cur.hit = 1; }
    if (e.e === "rise") { out.push(cur); cur = { x: [], miss: [], big: 1, t: riseSay(e.k) }; out.push(cur); cur = { x: [], miss: [] }; }
    if (e.e === "thorn") add(`${nm(e.p)}'s spines bite back`); if (e.e === "wound") add(`${nm(e.p)} is wounded`); if (e.e === "fall") add(`${nm(e.p)} falls`); if (e.e === "drag") add(`${nm(e.p)} is pulled to the front`); if (e.e === "kicked") add(`${nm(e.p)} is pushed back 1`); if (e.e === "sent") add(`${nm(e.p)} is sent to the back`); if (e.e === "flip") add("Your line is reversed"); if (e.e === "nick") add(`She takes ${e.n} coins`); if (e.e === "fled") { cur.t = "Wanda runs off with your coins"; cur.big = 1; out.push(cur); cur = { x: [], miss: [] }; } if (e.e === "half") { { const x = s.fight.foes.find(q => q.u === e.u); cur.t = x && FOES[x.k].angel ? `${names[e.u]} opens its eyes, and its moves change` : `${names[e.u] || "It"} is down to half its health, and its moves change`; } cur.big = 1; out.push(cur); cur = { x: [], miss: [] }; } if (e.e === "wick") add("The candle burns lower");
    if (e.e === "foehit" && e.n) { add(`${names[e.u] || "It"} takes ${e.n}`); cur.hit = 1; } if (e.e === "foedown") add(e.k === "cask" ? "The cask breaks" : `${names[e.u] || "It"} is finished`); if (e.e === "thirst") dry.push(names[e.u]); if (e.e === "flat") { cur.t = `${names[e.u]} goes flat and loses its pressure`; out.push(cur); cur = { x: [], miss: [] }; } if (e.e === "ate") add(`eats the ${FOES[e.k].name.toLowerCase()} in front of it and heals 10`); if (e.e === "hatch") { cur.t = "The egg hatches. Everyone acts twice this round"; out.push(cur); cur = { x: [], miss: [] }; } if (e.e === "swig") cur.t = `${names[e.u] || "It"} drinks the ${AS.WINE[e.w].name.toLowerCase()} and ${AS.WINE[e.w].foe}`; if (e.e === "snared") add(`${names[e.u] || "It"} steps in the trap`); if (e.e === "owed") cur.t = `${names[e.u]}: carried forward from last round`; if (e.e === "due") cur.t = `${names[e.u]}: the warrant is due`; if (e.e === "cudgel") cur.t = "The cudgel jumps out of the sack"; if (e.e === "stove") cur.t = `${nm(e.p)}'s iron stove`; if (e.e === "poison") cur.t = "Poison"; if (e.e === "dark") { cur.t = "The candle is out"; cur.dim = 1; } if (e.e === "call") { cur.t = "Something comes to help it"; out.push(cur); cur = { x: [], miss: [] }; }
  });
  if (dry.length) out.push({ x: [], miss: [], t: `Nobody hurt ${listOf([...new Set(dry)].map(x => x === FOES.thief.name ? x : x ? "the " + x.toLowerCase().replace(/^the /, "") : "one of them"))}, so thirst goes up` });
  out.forEach(c => { if (c.aim && !c.hit) c.x.push("hits nobody"); c.t = [c.t, c.x.join(", ")].filter(Boolean).join(". ").replace(/\. ([a-z])/g, (m, a) => ". " + a.toUpperCase()) + "."; }); return out;
}
/* the arrow for the creature that is acting right now */
function oneAim(x) {
  const g = x.go && x.hit ? s.fight.foes.findIndex(f => f.u === x.go.u) : -1; if (g < 0) return [];
  const f = s.fight.foes[g], m = AS.moveOf(f, g + 1), n = blow(f, m); return [{ u: f.u, i: g, c: hue(f.u), to: x.go.at.map(q => q - 1).filter(q => s.party[q]), soft: [], n }];
}
/* ---------- what they say in a fight: one short line now and then, under whoever says it, so it never covers a number ---------- */
let spoke = -9, began = null, lastSaid = {};
/* one of the things this animal says at a moment, never the same one twice running. x is another animal */
function lineFor(id, kind, x) {
  const one = TALK.when[id] && TALK.when[id][kind], L = one ? [one] : [].concat((NOTES.lines[id] || {})[kind] || [], (TALK.more[id] || {})[kind] || []), k = id + kind; if (!L.length) return "";
  let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === lastSaid[k]) i = (i + 1) % L.length; lastSaid[k] = i; return L[i].replace(/\{x\}/g, x ? nm(x) : "");
}
function bubble(key, who, t, wait, up) {
  setTimeout(() => { const old = $("#line1"); if (old) old.remove(); const w = $(`[data-key="${key}"]`); if (!w || $(".sheet") || !s || s.phase !== "fight" || arm && !up) return; /* never over the sum */ const r = w.getBoundingClientRect(), n = document.createElement("div"), W = Math.min(290, innerWidth - 20, (who + t).length * 8.500 + 50), low = r.bottom + 76 > innerHeight, x = r.left + r.width / 2, R = ($(".arena") || document.body).getBoundingClientRect(), l = Math.max(R.left + 10, Math.min(R.right - W - 10, x - W / 2)); n.id = "line1"; n.setAttribute("role", "status"); n.style.cssText = `width:${W}px;left:${l + scrollX}px;top:${(low ? innerHeight - 70 : r.bottom + 9) + scrollY}px;--tail:${Math.max(16, Math.min(W - 16, x - l))}px`; n.innerHTML = `<b>${who}:</b> ${t}`; if (low) n.className = "low"; document.body.appendChild(n); if (up) { /* over a creature, so its blow and where it lands stay in view */ const q = ($(".pic", w) || w).getBoundingClientRect(); n.className = "up"; n.style.top = Math.max(($(".hud") || w).getBoundingClientRect().bottom + 2, q.top - n.offsetHeight - 8) + scrollY + "px"; } setTimeout(() => n.remove(), 1700 + t.length * 45); }, wait || 0);
}
const mute = () => !s || !s.fight || s.puzzle || s.lesson || s.starter;
function speak(id, kind, odds, wait, x) {
  if (mute()) return false; const at = (s.fights || 0) * 40 + s.fight.round; if (!["lost", "dear", "gap"].includes(kind) && (at - spoke < 3 && at >= spoke) || Math.random() > odds) return false; const t = lineFor(id, kind, x); if (!t) return false; spoke = at; bubble("p" + id, nm(id), t, wait); return true;
}
/* the angels talk too, and know if you've met */
const saidIt = t => `"${t.replace(/\.$/, ",")}" it said`;
const angelIn = x => x && x.fight && x.fight.foes.find(f => FOES[f.k].angel && f.hp > 0 && !f.husk && !f.echo), rootOf = k => FOES[k].of || k;
function angelSays(f, kind, wait) { const L = kind === "rise" ? { rise: TALK.rise[f.k] } : TALK.angels[rootOf(f.k)]; if (mute() || !L) return false; spoke = (s.fights || 0) * 40 + s.fight.round; bubble("f" + f.u, FOES[f.k].name, L[kind], wait, 1); return true; }
/* the first thing said in a fight */
function opening() {
  if (mute()) return; const any1 = L => L[Math.floor(Math.random() * L.length)], P = s.party, A = angelIn(s), id = any1(P).id, last = s.lost[s.lost.length - 1];
  if (A) { const m = (home0().angels || {})[A.k]; angelSays(A, m === "l" ? "again" : m === "w" ? "beat" : "hi", 900); if (Math.random() < .6) { const u = s.fight; setTimeout(() => { if (s && s.fight === u && !busy && !s.party.some(p => p.acted) && !$(".sheet")) bubble("p" + id, nm(id), lineFor(id, "angel")); }, 4300); } return; }
  if (last && (s.missed || 0) < s.lost.length) { s.missed = s.lost.length; const w = P.slice().sort((a, b) => stage(b.id, last.id) - stage(a.id, last.id))[0]; if (speak(w.id, "gap", 1, 900, last.id)) return; }
  const g = P.find(p => p.big && !(s.felt || []).includes(p.id)); if (g) { s.felt = (s.felt || []).concat(g.id); if (speak(g.id, "grown", .8, 900)) return; }
  if (s.fight.flee) { const w = s.fight.foes.find(f => f.k === "thief"); if (w) { spoke = (s.fights || 0) * 40 + 1; bubble("f" + w.u, "Wanda", TALK.caught, 700, 1); } return; }
  speak(id, "start", .35, 900);
}
/* ---------- who's friends with whom: runs finished together, won or lost. It only changes how they talk ---------- */
const FRIENDS = [3, 7], bond = (a, b) => [a, b].sort().join("|"), stage = (a, b) => { const n = (home0().pals || {})[bond(a, b)] || 0; return FRIENDS.filter(x => n >= x).length; };
const pairKey = (a, b) => TALK.pairs[a + "|" + b] ? [a, b] : TALK.pairs[b + "|" + a] ? [b, a] : null;
/* a talk between two of them, as [who, line] in turn. The newest one comes up most */
function chat(a, b) {
  const K = pairKey(a, b); if (!K) return null; const L = TALK.pairs[K.join("|")], n = stage(a, b), i = Math.random() < .6 ? n : Math.floor(Math.random() * (n + 1)), t = L[i] || NOTES.lines[K[0]].pal.slice(1); return t.map((x, j) => [K[j % 2], x]);
}
/* a run is over: count it for everyone who was on it, and remember how it went with each angel */
function remember(x) {
  const H = home0(), ids = x.party.map(p => p.id).concat(x.lost.map(l => l.id)).filter((k, i, A) => A.indexOf(k) === i), P = H.pals = H.pals || {}, G = H.angels = H.angels || {}; x.closer = [];
  if ((x.fights || 0) >= 3) ids.forEach((a, i) => ids.slice(i + 1).forEach(b => { const k = bond(a, b), n = P[k] = (P[k] || 0) + 1, at = FRIENDS.indexOf(n); if (at >= 0) x.closer.push([a, b, at]); }));
  x.beat.forEach(k => { if (TALK.angels[k]) G[k] = "w"; }); if (!x.won && angelIn(x)) G[rootOf(angelIn(x).k)] = "l"; write(HOME, H);
}
const closerLine = x => [0, 1].map(at => { const L = (x.closer || []).filter(c => c[2] === at), who = Object.keys(PEOPLE).filter(k => L.some(c => c.includes(k))); return !L.length ? "" : L.length > 1 && L.length < who.length * (who.length - 1) / 2 ? L.map((c, i) => i ? `So are ${nm(c[0])} and ${nm(c[1])}.` : `${nm(c[0])} and ${nm(c[1])} are ${at ? "close" : "friends"} now.`).join(" ") : `${listOf(who.map(nm))} are ${at ? "close" : "friends"} now.`; }).filter(Boolean).join(" ");
const friendLine = k => { const f = n => Object.keys(PEOPLE).filter(q => q !== k && stage(k, q) === n).map(nm), a = f(2), b = f(1); return a.length || b.length ? `<p><b>Friends:</b> ${[a.length ? `close to ${listOf(a)}` : "", b.length ? `${a.length ? "and " : ""}friends with ${listOf(b)}` : ""].filter(Boolean).join(", ").replace(/^./, c => c.toUpperCase())}.</p>` : ""; };
/* a letter home at the end of a run, written from what happened on it. The same run always gives the same letter */
function letter(x) {
  if ((x.fights || 0) < 1) return ""; let q = Math.abs(x.seed || 1) % 2147483646 + 1; const r = n => (q = q * 16807 % 2147483647) % n, ids = x.party.map(p => p.id), out = x.lost.map(l => l.id), all = x.won ? ids : ids.concat(out).filter((k, i, A) => A.indexOf(k) === i), by = all[(r(9), r(all.length))], T = TALK.letters[by]; if (!T) return "";
  const put = (t, who, n) => t.replace(/\{x\}/g, who ? nm(who) : "").replace(/\{n\}/g, n || "").replace(/\{land\}/g, CELLARS[x.route[Math.min(x.floor, x.route.length - 1)]].land), /* after a win, someone still down there isn't written about as if they were home */ other = L => L.filter(k => k !== by && !(x.won && out.includes(k))), grown = (x.grew || []).includes(by) && T.next1 ? [] : other(x.grew || []), met1 = other((x.friends || []));
  const L = [x.won ? !out.length ? T.won : out.length > 1 ? "We won, but some of us are still down there. Moritz has gone to look." : put(T.gone, out[0]) : T.fell], more = [put(T.land)]; if ((x.top || 0) >= 12) more.push(put(T.big, "", x.top)); if (grown.length) more.push(put(T.grew, grown[r(grown.length)])); if (met1.length) more.unshift(put(T.met, met1[0]));
  const a = met1.length ? 0 : r(more.length); L.push(more[a]); more.splice(a, 1); if (more.length) L.push(more[r(more.length)]);
  return `<section class="letter"><span class="stamp1">${ART.svg(by)}</span><p class="small">${x.won ? "A letter home" : "A letter, four days later"}</p><p>${T.to}</p><p>${L.join(" ")}</p><p class="sig">${T.bye}</p>${T.draw ? `<p class="doodle" aria-hidden="true">${T.draw}</p>` : ""}</section>`;
}
addEventListener("pointerdown", () => { const n = $("#line1"); if (n) n.remove(); }, true);
/* after the creatures have had their turn: somebody has fallen, or been hit hard */
function aftermath(was) {
  if (!s || s.phase !== "fight") return; { const x = angelIn(s), y = x && was.fight.foes.find(q => q.u === x.u); if (y && y.k !== x.k) { seen["f-" + x.k] = 1; write(SEEN, seen); angelSays(x, "rise", 500); return; } } if (s.lost.length > was.lost.length) { const x = s.lost[s.lost.length - 1].id, w = s.party.slice().sort((a, b) => stage(b.id, x) - stage(a.id, x) || Math.random() - .5)[0]; if (w) speak(w.id, stage(w.id, x) ? "dear" : "lost", 1, 500, x); return; }
  if (halfway(was)) return; if (AS.glowOf(s.candle) !== AS.glowOf(was.candle) && /dim|out/.test(AS.glowOf(s.candle)) && speak(s.party[Math.floor(Math.random() * s.party.length)].id, "dim", .5, 350)) return;
  const h = s.party.find(p => { const q = was.party.find(x => x.id === p.id); return q && q.hp - p.hp >= 5; }); if (!h) return;
  const w = s.party.filter(p => p !== h).sort((a, b) => stage(b.id, h.id) - stage(a.id, h.id) || Math.random() - .5)[0]; if (h.hp <= 3) speak(h.id, "low", .6, 350); else if (w && Math.random() < .5) speak(w.id, "care", .4, 350, h.id); else speak(h.id, "hurt", .4, 350);
}
/* an angel says something when it drops below half */
const halfway = was => { const A = angelIn(s), B = A && was.fight.foes.find(f => f.u === A.u); return !!(A && B && B.hp > A.max / 2 && A.hp <= A.max / 2 && angelSays(A, "half", 700)); };
function endRound() {
  if (busy) return; const left = s.party.filter(p => !p.acted).length; if (!may("end")) return;
  if (left && !sure && !s.lesson) { sure = true; arm = null; return drawFight(); }
  note(`end of round ${s.fight.round}`); const gone0 = s.fight.gone; passed(); sure = false; arm = null; info = null; msg = ""; before1 = undo.concat([AS.clone(s)]); undo = [];
  const s0 = AS.clone(s), lit0 = AS.glowOf(s.candle), next = AS.clone(s), ev0 = AS.endRound(next), L = steps(ev0), fell = next.lost.length > s.lost.length; let i = 0, timer = 0; { let by = ""; ev0.forEach(e => { if (e.e === "act") { const f = s.fight.foes.find(q => q.u === e.u); by = f ? `${FOES[f.k].name}|${e.name}` : ""; } if (["poison", "cudgel", "stove", "thirst"].includes(e.e)) by = ""; if (e.e === "dark") by = "dark"; if (e.e === "fall") next.felled = { p: e.p, by }; }); } truth = next; save(); busy = true;
  const finish = () => { const was9 = s0; clearTimeout(timer); busy = false; skip = null; truth = null; s = next; if (!s.lesson && s.phase === "fight" && AS.glowOf(s.candle) !== lit0 && /dim|out/.test(AS.glowOf(s.candle))) SND.play("dark"); const rolled = s.fight && s.fight.gone && !gone0 ? `They rolled ${nm(s.fight.gone)} away.` : ""; after = rolled ? rolled : still() ? L.map(x => x.t).join(" ") : fell ? `${nm(s.lost[s.lost.length - 1].id)} has fallen.` : ""; told = ""; if (s.phase === "fight") sel = (s.party.find(p => !p.acted) || s.party[0]).id; else sel = null; const b = $(".arena") ? shot() : null; draw(); if (s.phase === "fight" && b) { react(b, { quiet: 1 }); aftermath(was9); } else window.scrollTo(0, 0); };
  if (still() || !L.length) return finish();
  const view = AS.clone(s); skip = finish;
  const show = () => {
    if (i >= L.length) return finish(); const x = L[i++], b = shot(), act = oneAim(x); if (x.snap) s = Object.assign(AS.clone(view), { party: x.snap.party, candle: x.snap.candle, fight: Object.assign(AS.clone(view.fight), { foes: x.snap.foes }) });
    if (!hero()) sel = s.party.length ? s.party[0].id : null; msg = x.t; SND.play(x.big ? "half" : x.dim ? "dark" : x.x.some(t => /health|loses \d+$/.test(t)) ? "hurt" : x.miss.length ? "guard" : x.x.some(t => /takes|finished/.test(t)) ? "hit" : "tap"); drawFight({ play: 1, act }); react(b, { actor: x.actor, miss: x.miss, claw: 1 }); flash(x.zap); msg = ""; timer = setTimeout(show, x.hit ? 720 : 490);
  };
  drawFight({ play: 1 }); timer = setTimeout(show, 150);
}
let before1 = [];
/* ---------- puzzles: one round to beat everyone, one for each grown form. They open when that form has been reached, and pay corks the first time ---------- */
const PAYS = 2, solved = () => home0().solved || [], leavePuzzle = list => { const k = read(KEY); s = null; truth = null; busy = false; skip = null; undo = []; saved = good(k) ? k : null; draw(); window.scrollTo(0, 0); if (list) puzzles(); };
const formOf = k => { for (const id in AS.PATHS) { const P = AS.PATHS[id].find(x => x.k === k); if (P) return { id, P }; } }, openPuzzles = () => Object.keys(PUZZLES).filter(knows), warmed = () => home0().warm || [],
  /* each puzzle has a small one before it, with only what's new in it. hint is how many moves of the answer to show */
  playPuzzle = (k, cold, hint) => { $$(".sheet").forEach(n => n.remove()); const warm = !cold && !solved().includes(k) && !warmed().includes(k) && !!PUZZLES[k].warm; start(AS.newPuzzle(k, warm ? PUZZLES[k].warm : PUZZLES[k])); if (warm) s.warm = 1; s.hint = hint || 0; drawFight(); };
const thisPuzzle = () => s.warm ? PUZZLES[s.puzzle].warm : PUZZLES[s.puzzle], tryKey = () => s.puzzle + (s.warm ? "w" : ""), triesOf = () => (home0().tries || {})[tryKey()] || 0, missed1 = () => { const H = home0(); H.tries = H.tries || {}; H.tries[tryKey()] = (H.tries[tryKey()] || 0) + 1; write(HOME, H); };
const solLine = ([who, k, to, at]) => who === "swap" ? `swap ${nm(k)} and ${nm(to)}` : `${SK[k].name.toLowerCase()}${FOES[to] ? ` on the ${FOES[to].name.toLowerCase()}${at ? ` in place ${at}` : ""}` : PEOPLE[to] ? to === who ? ` on ${nm(to)}` : ` on ${nm(to)}` : ""} with ${nm(who)}`;
const moreHint = () => triesOf() > 1 && s.hint < (thisPuzzle().sol || []).length;
function puzzles() {
  const S = solved(), n = sheet(`<h2>Puzzles</h2><p>Beat everyone in one round without losing anyone. Each puzzle pays ${PAYS} corks, once.</p>${Object.keys(PEOPLE).map(id => `<div class="pzr">${AS.PATHS[id].map(P => { const k = P.k, on = knows(k), art = ART.dressed({ id, path: k, big: 1 }); return on ? `<button class="pz${S.includes(k) ? " done1" : ""}" data-pz="${k}"><span>${art}</span><b>${P.name}</b><small>${S.includes(k) ? "Solved" : `${PAYS} ${gl("cork", "corks")}`}</small></button>` : `<div class="pz no1"><span aria-hidden="true">${art}</span><b>${met.has(id) ? nm(id) : "Not found yet"}</b><small>${met.has(id) ? "Hasn't grown this way" : ""}</small></div>`; }).join("")}</div>`).join("")}<button class="btn" id="pzx">Close</button>`, "Puzzles"); n.classList.add("wide2");
  $("#pzx").onclick = () => n.remove(); n.onclick = e => { if (e.target === n) n.remove(); }; $$("[data-pz]", n).forEach(b => b.onclick = () => playPuzzle(b.dataset.pz)); $("[role=dialog]", n).scrollTop = 0;
}
function puzzleEnd() {
  const k = s.puzzle, { id, P } = formOf(k), won = s.phase === "end" && s.won; if (!won) missed1(); if (s.warm && won) { const H = home0(); H.warm = warmed().concat(k); write(HOME, H); SND.phrase("best"); const n = sheet(`<h2>That's the idea</h2><div class="big2">${ART.dressed({ id, path: k, big: 1 })}</div><p>The next one is the real puzzle, for ${PAYS} corks.</p><button class="btn" id="pzr">Go on</button><button class="btn ghost" id="pzl">Leave it for now</button>`, "Warm-up done"); s.phase = "fight"; $("#pzr").onclick = () => playPuzzle(k, 1); $("#pzl").onclick = () => { n.remove(); leavePuzzle(1); }; return; } const S = solved(), first = won && !S.includes(k), back1 = before1; if (first) { const H = home0(); H.solved = S.concat(k); payCorks(H, PAYS); write(HOME, H); }
  if (won) SND.phrase("best"); else SND.play("lost"); const left = won ? 0 : AS.live(s).length, next = openPuzzles().find(x => x !== k && !solved().includes(x)); fell = thisPuzzle().team.map(t => t[0]).filter(x => !s.party.some(p => p.id === x)).map(nm); s.phase = "fight"; if (!s.party.length) s.party = AS.clone(back1[back1.length - 1].party); 
  const n = sheet(`<h2>${won ? "Solved" : "Not this time"}</h2><div class="big2">${ART.dressed({ id, path: k, big: 1 })}</div><p>${won ? first ? `Moritz pays you ${PAYS} corks.` : "You've been paid for this one already." : left ? `${left} of them ${left > 1 ? "were" : "was"} still standing when the round ended.` : fell.length ? `You beat them, but ${fell.join(" and ")} fell.` : "They got you first."}</p>${won ? next ? `<button class="btn" id="pzn">Next puzzle</button>` : "" : `<button class="btn" id="pzb">Take back the last move</button>${moreHint() ? `<button class="btn ghost" id="pzh">${s.hint ? "Show me one more move" : "Show me the first move"}</button>` : ""}<button class="btn ghost" id="pza">Start again</button>`}<button class="btn ghost" id="pzl">${won ? "Back to the puzzles" : "Leave it for now"}</button>`, won ? "Solved" : "Not this time");
  if ($("#pzn")) $("#pzn").onclick = () => playPuzzle(next); const cold = s.warm ? 0 : 1, more = s.hint; if ($("#pza")) $("#pza").onclick = () => playPuzzle(k, cold, more); if ($("#pzh")) $("#pzh").onclick = () => playPuzzle(k, cold, more + 1); if ($("#pzb")) $("#pzb").onclick = () => { n.remove(); undo = back1.slice(); s = undo.pop(); if (undo.length) s = undo.pop(); sel = (s.party.find(p => !p.acted) || s.party[0]).id; arm = null; info = null; msg = ""; draw(); };
  $("#pzl").onclick = () => { n.remove(); leavePuzzle(1); };
}
function puzzleMenu() {
  const n = sheet(`<h2>${s.warm ? "Warm-up" : "Menu"}</h2><button class="btn" id="pm-go">Keep trying</button><button class="btn ghost" id="pm-again">Start again</button>${moreHint() ? `<button class="btn ghost" id="pm-hint">${s.hint ? "Show me one more move" : "Show me the first move"}</button>` : ""}${s.warm ? '<button class="btn ghost" id="pm-skip">Skip the warm-up</button>' : ""}<button class="btn ghost" id="pm-book">Cellar book</button><button class="btn ghost" id="pm-out">Leave the puzzle</button>`, "Menu");
  $("#pm-go").onclick = () => n.remove(); n.onclick = e => { if (e.target === n) n.remove(); }; const cold = s.warm ? 0 : 1, more = s.hint; $("#pm-again").onclick = () => { if (skip) skip(); playPuzzle(s.puzzle, cold, more); }; if ($("#pm-hint")) $("#pm-hint").onclick = () => { if (skip) skip(); playPuzzle(s.puzzle, cold, more + 1); }; if ($("#pm-skip")) $("#pm-skip").onclick = () => { if (skip) skip(); playPuzzle(s.puzzle, 1); }; $("#pm-book").onclick = () => { n.remove(); cellar(); }; $("#pm-out").onclick = () => { if (skip) skip(); $$(".sheet").forEach(x => x.remove()); leavePuzzle(1); };
}
const puzzleTile = () => { const L = openPuzzles(), S = solved(), fresh = L.filter(k => !S.includes(k)); if (!L.length) return ""; return `<button class="tile1 wide1p${fresh.length ? " new1" : ""}" id="pzt"><span class="tilep" aria-hidden="true"><span>${(fresh.length ? fresh : L).slice(0, 4).map(k => ART.dressed({ id: formOf(k).id, path: k, big: 1 })).join("")}</span></span><b>Puzzles</b><small>${fresh.length ? `${fresh.length} to solve, for ${PAYS} corks each` : `${S.length} of ${Object.keys(PUZZLES).length} solved`}</small></button>`; };
function menu() {
  if ($(".sheet")) return; if (s && s.puzzle) return puzzleMenu(); const n = document.createElement("div"); n.className = "sheet"; let quit = false; n.innerHTML = `<div role="dialog" aria-label="Menu"><h2>Menu</h2>${s && !s.starter && !s.lesson ? jobsBox(s, 1) : ""}<button class="btn" id="m-go">Keep playing</button><button class="btn ghost" id="m-cellar">Cellar book</button><button class="btn ghost" id="m-rules">Rules</button><button class="btn ghost" id="m-sound">Sound: ${SND.on ? "on" : "off"}</button><button class="btn ghost" id="m-music">Music: ${SND.tune ? "on" : "off"}</button><button class="btn ghost" id="m-fb"${OFF}>Send feedback</button><button class="btn ghost" id="m-title">Save and go to the title page</button><button class="btn ghost" id="m-quit">${s && s.starter ? "Skip this cellar" : "Give up this run"}</button><p class="small">Your ${s && s.starter ? "place" : "run"} is saved as you go.</p></div>`;
  box.appendChild(n); const shut = () => n.remove(); n.onclick = e => { if (e.target === n) shut(); }; $("#m-go").onclick = shut; $("#m-go").focus(); $("#m-cellar").onclick = () => { shut(); cellar(); }; $("#m-rules").onclick = () => { shut(); location.hash = "rules"; tab(); };
  $("#m-sound").onclick = () => { SND.set(!SND.on); $("#m-sound").textContent = `Sound: ${SND.on ? "on" : "off"}`; }; $("#m-music").onclick = () => { SND.setTune(!SND.tune); $("#m-music").textContent = `Music: ${SND.tune ? "on" : "off"}`; };
  $("#m-fb").onclick = feedback;
  $("#m-title").onclick = () => { if (skip) skip(); shut(); save(); s = null; saved = null; undo = []; draw(); window.scrollTo(0, 0); };
  $("#m-quit").onclick = () => { if (s && s.starter) { if (skip) skip(); shut(); return skipEarly(); } if (!quit) { quit = true; $("#m-quit").textContent = "Give up? This can't be undone"; return; } if (skip) skip(); shut(); const gone = s; truth = null; if (gone && !gone.lesson) { file(gone); write(keyOf(gone), null); } s = null; saved = null; undo = []; busy = false; draw(); window.scrollTo(0, 0); };
}
/* with a skill picked, the arrows go from target to target and Enter uses it. Enter works because the target has the focus */
const aimKey = by => { if (!arm) return; const L = $$(".arena .can"), use = $("#use"); if (!L.length) { if (use) use.focus({ preventScroll: true }); return; } const at = L.indexOf(document.activeElement); L[at < 0 ? 0 : (at + by + L.length) % L.length].focus({ preventScroll: true }); };
document.addEventListener("keydown", e => {
  if (!s || s.phase !== "fight" || $("#play").hidden || coach() || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === "Escape") { if ($(".sheet")) $(".sheet").remove(); else { arm = null; info = null; sure = false; if (!busy) drawFight(); } return; } if ($(".sheet") || busy) return;
  const h = hero(), i = s.party.indexOf(h); if (/^[1-9]$/.test(e.key) && h.skills[e.key - 1]) { tapSkill(h.skills[e.key - 1]); aimKey(0); }
  else if (e.key === "s" || e.key === "m") { tapSkill(e.key === "s" ? "steady" : "step"); aimKey(0); } else if (e.key === "[" || e.key === "]") swapWith(e.key === "[" ? -1 : 1);
  else if (arm && (e.key === "ArrowRight" || e.key === "ArrowLeft") && $$(".arena .can").length) aimKey(e.key === "ArrowRight" ? 1 : -1);
  else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const n = s.party[i + (e.key === "ArrowRight" ? 1 : -1)]; if (n) { sel = n.id; arm = null; info = null; drawFight(); } } else if (e.key === "u") back(); else if (e.key === "e") endRound(); else return; e.preventDefault();
});

/* ---------- between fights ---------- */
const GIVES = { item: "something to carry", rare: "a rare bottle", lesson: "a skill", bottle: "a bottle", purse: "a full purse" };
const ROOM = { fight: "A fight", hard: "A hard fight", shop: "Moritz the mole, peddler", rack: "A dusty rack", dark: "Too dark to see" };
/* going into a fight with next to no candle is what ends most runs, so the card says so first */
const lowLight = () => { const n = Math.max(0, s.candle - AS.WALK); if (n > 1 || s.starter || !AS.rule(s, "light")) return ""; const dark = s.bottles.includes("madeira") ? "" : "you all lose health every round", hits = `Enemy attacks do ${AS.pull(s)} more`; return `<span class="low2">${gl("candle")}<span><b>You'll go in with ${n || "no"} candle.</b> ${n ? `${hits}, and it goes out after round 2.${dark ? ` Then ${dark}.` : ""}` : `${hits}${dark ? `, and ${dark}` : ""}.`}</span></span>`; };
const ROOMSAY = { shop: "Bottles, lessons, mending and wax.", rack: "A bottle. Wines you've laid down age by 1.", dark: "More candle would show you." };
const roomName = (n, y) => n.save ? `${nm(n.save)} is in here` : AS.dark(s, y) ? ROOM.dark : n.guard ? FOES[n.pack[1]].name : AS.TALES[n.k || n.t] ? AS.TALES[n.k || n.t].name : ROOM[n.t];
const coins = n => `<span class="coin">${n === undefined ? s.coins : n}</span>`;
let look = null, fresh = null, paid = "";
/* what the last room paid, on the first screen after it */
/* the wine left over when a fight ended */
const drankLine = () => { const L = s.drank || []; if (!L.length) return ""; const n = w => L.filter(x => x === w).length, G = []; if (n("red")) G.push(bit("heart", "+" + 2 * n("red"), "health")); if (n("white")) G.push(`<span class="bit good">+${3 * n("white")}${gl("shield", "guard")}</span><small>next fight</small>`); if (n("fizz")) G.push(`<span class="bit good">+${2 * n("fizz")}${gl("sword", "damage")}</span><small>first hits next fight</small>`); return `<p class="got drank">Everyone shares the wine that's left ${G.join(" ")}</p>`; };
/* the first run says what it is, and says when it has shown everything */
const guideLine = () => !s.guide || s.guide === 2 ? "" : !s.at && !s.floor ? '<p class="small">Most fights on this run add a rule.</p>' : !s.known ? (s.guide = 2, '<p class="small">That\'s every rule. You can look them up under Rules.</p>') : "";
const payLine = () => { const k = s.floor + "." + (s.been || []).length; if (!s.got || paid.startsWith(k + "|") && paid !== k + "|" + s.phase) return ""; paid = k + "|" + s.phase; const cork1 = corkChip() ? s.beat.length > s.floor && !s.starter ? 4 : 1 : 0; return `<p class="got">You pick up <span data-count="${s.got}">${coins(s.got)}</span>${s.gloom ? ", double for winning in the dim," : ""}${s.hauled ? `, ${coins(s.hauled)} more for finishing several at once,` : ""}${cork1 ? ` and <span class="ck1">${cork1 > 1 ? cork1 + " corks" : "a cork"} ${gl("cork")}</span>` : ""}</p>${drankLine()}`; };
function camp() { return `<div class="camp"><div class="hud" style="padding-top:0">${s.starter && !s.party.some(p => p.id === "nun") ? "" : `<span>${wax()}</span>`}<span>${coins()}</span></div><div class="line us">${s.party.map((p, i) => personCard(p, i, { camp: 1, can: sel === p.id })).join("")}</div></div>`; }
const onShelf = b => `<button class="bott" data-wine="${b}">${WINES.draw(b, 0, "flask")}<span>${BOTTLES[b].name}${s && s.str && s.str[b] > 1 && s.bottles.includes(b) ? ` <b>${strong(b, s.str[b])}</b>` : ""}</span></button>`;
function shelf() { return s.bottles.length ? `<h3 class="shelfh sr">Your bottles</h3><div class="rack">${s.bottles.map(onShelf).join("")}</div>` : ""; }
/* what everyone is carrying. Tap a thing, then tap who should have it */
let held = null;
function kitBox() {
  const some = s.bag.length || s.party.some(p => (p.items || []).length); if (!some || s.phase === "reward") return "";
  const one = i => `<button class="thing tr${ITEMS[i].frail ? 1 : AS.tierOf(i)}${held === i ? " on1" : ""}${ITEMS[i].curse ? " curse" : ""}" data-thing="${i}" aria-pressed="${held === i}" aria-label="${ITEMS[i].name}. ${plain1(ITEMS[i].say)}">${ART.item(i)}<span>${ITEMS[i].name}</span></button>`, n = AS.SLOTS + (AS.has(s, "tawny") ? 1 : 0);
  return `<h3 class="shelfh sr">Things you carry</h3><p class="small">${held ? `<b>${ITEMS[held].name}.</b>${tierTag(held)} ${ITEMS[held].say}. ${stuckOn(held) ? "It's cursed, so it can't come off." : `${ITEMS[held].curse ? `<b class="cursed1">Cursed.</b> ${CURSED} ` : ""}Tap who should have it.`}` : "Tap a thing to read or move it."}</p><div class="kits">${s.party.map(p => `<div class="kit1${held && !stuckOn(held) ? " to1" : ""}"><button class="who2" data-give="${p.id}" ${held && !stuckOn(held) && (!fullUp(p) || loose(p).length || p.items.includes(held)) && (!ITEMS[held].who || ITEMS[held].who === p.id) ? "" : "disabled"}>${nm(p.id)}</button><div>${(p.items || []).map(one).join("")}${[...Array(Math.max(0, n - (p.items || []).length))].map(() => '<span class="slot0"></span>').join("")}</div></div>`).join("")}${s.bag.length || held ? `<div class="kit1${held && !stuckOn(held) ? " to1" : ""}"><button class="who2" data-give="" ${held && !stuckOn(held) ? "" : "disabled"}>Bag</button><div>${s.bag.map(one).join("")}</div></div>` : ""}</div>`;
}
function kitTaps() { const re = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); }; $$("#play [data-thing]").forEach(b => b.onclick = () => { held = held === b.dataset.thing ? null : b.dataset.thing; SND.play("tap"); re(); }); $$("#play [data-give]").forEach(b => b.onclick = () => { const p = s.party.find(q => q.id === b.dataset.give); if (held && p && fullUp(p) && !p.items.includes(held)) { const x = held; held = null; re(); giveTo = p.id; giveOff = ""; giveSheet(x, "g" + p.id); return; } if (held && AS.equip(s, held, b.dataset.give)) SND.play("swap"); held = null; re(); }); }
let openBag = "";
function rackRow() {
  const L = AS.racked(s); if (!L.length) return ""; return `<div class="lying"><h3 class="sr">Laid down</h3>${L.map((x, i) => { const z = AS.stage(x.b, x.age), K = AS.KEEP[x.b], nx = K.find(w => w > x.age), T = AS.turns(x.b), left = T - x.age; return `<button class="lie${left <= 0 ? " gone3" : !nx && left === 1 ? " last1" : ""}" data-lie="${i}" aria-label="${BOTTLES[x.b].name}, laid down. Open it?">${lies(x.b, left <= 0 ? "x" : z)}<span><b>${BOTTLES[x.b].name}</b><span class="pips">${[1].concat(K).map((w, j) => `<i class="${j < z ? "on" : ""}"></i>`).join("")}<small>${left <= 0 ? "oxidized" : nx ? `${nx - x.age} ${nx - x.age === 1 ? "win" : "wins"}` : left === Infinity ? "at its best" : left === 1 ? "last chance" : `at its best, ${left} wins left`}</small></span></span></button>`; }).join("")}</div>`;
}
function openSheet(i) {
  const x = AS.racked(s)[i]; if (!x) return; const z = AS.stage(x.b, x.age), n = sheet(`<h2>${BOTTLES[x.b].name}</h2>${ages(x.b, z, x.age)}${inWords(x.b, z, x.age)}<p class="row"><button class="btn" id="popit">${x.age >= AS.turns(x.b) ? "Pour it away" : "Open it now"}</button><button class="btn ghost" id="shutit">Leave it</button></p>`, BOTTLES[x.b].name);
  $("#shutit").onclick = () => n.remove(); $("#popit").onclick = () => { AS.open(s, i); SND.play("coin"); n.remove(); const y = window.scrollY; draw(); window.scrollTo(0, y); };
}
/* what sets the two apart. Some things help everyone, so neither line says who gets the effect */
const ABOUT = { things: "One animal carries each thing, two at most. You can swap them between fights.", bottles: "Nobody carries a bottle. Once it's open, it works until the run ends." };
WORDS.ask.about = e => {
  const d = e.dataset, end = t => t.replace(/\.?$/, "."); if (d.about) return [d.about === "things" ? "Things" : "Bottles", ABOUT[d.about]];
  if (d.lie !== undefined) { const x = s && AS.racked(s)[+d.lie], z = x && AS.stage(x.b, x.age); return x ? [BOTTLES[x.b].name, z ? `Not open yet. ${end(AS.sayAt(x.b, z))}` : "Laid down too long. It's worth nothing."] : null; }
  const k = d.it || d.thing || d.worn || d.chip || d.wine; if (ITEMS[k]) return [ITEMS[k].name, `${ITEMS[k].curse ? '<b class="cursed1">Cursed.</b> ' : ""}${end(ITEMS[k].say)}`]; if (BOTTLES[k]) return [BOTTLES[k].name, end(AS.sayAt(k, s && s.str && s.bottles.includes(k) && s.str[k] || 1))]; return null;
};
/* the first time a thing or a bottle is offered, the page says what sets it apart */
function firstOf(L) { if (s.starter) return ""; const id = `${s.seed}.${s.floor}.${s.fights || 0}`, out = [["item", "things"], ["bottle", "bottles"]].filter(([t, k]) => L.some(x => x.t === t) && (!seen["a-" + k] || seen["a-" + k] === id)); if (out.some(([, k]) => !seen["a-" + k])) { out.forEach(([, k]) => { seen["a-" + k] = id; }); write(SEEN, seen); } return out.map(([, k]) => ABOUT[k]).join(" "); }
function bag() { const held1 = s.bag.length + s.party.reduce((a, p) => a + (p.items || []).length, 0), fold = (k, t, n, html) => html ? `<details class="has fold" data-fold="${k}"${openBag === k || held && k === "things" ? " open" : ""}><summary>${t}${n ? ` <span class="count">${n}</span>` : ""}${ABOUT[k] ? `<i class="about1" data-about="${k}" role="button" tabindex="0" aria-label="What are ${t.toLowerCase()}?">?</i>` : ""}</summary>${html}</details>` : ""; return fold("things", "Things", held1, kitBox()) + fold("bottles", "Bottles", s.bottles.length, shelf()) + `<details class="has fold" data-fold="skills"${openBag === "skills" ? " open" : ""}><summary>Skills</summary>${s.party.map(p => `<p style="margin-top:8px"><b>${nm(p.id)}</b>${p.path ? `<br><span class="small">${pathLine(p)}</span>` : ""}${s.starter ? "" : `<br><span class="small">${learnLine(p)}</span>`}</p><ul class="shelf">${p.skills.map(k => `<li>${ART.icon(k, AS.lvl(p, k))}<span><b>${label(p, k)}</b>: ${own(p, k)}</span></li>`).join("")}</ul>`).join("")}</details>`; }
/* corks, at the top of every page between fights. What this run has won counts straight away. Before the first crate, Heidelberg's corks are the ones that count */
const introOn = () => !!s && !!s.starter && home0().n + home0().boxes === 0 && !home0().intro;
const corkNow = () => { const H = home0(); return s && s.starter ? introOn() ? s.fights || 0 : H.corks : H.corks + (s && !s.lesson && !s.puzzle && !s.filed ? AS.corks(s) : 0); };
const corkChip = () => { const H = home0(), n = corkNow(), more = Math.floor(n / AS.CRATE), box1 = H.boxes + (s && s.starter ? 0 : more); if (!stillShut(H) || s && s.starter && !introOn()) return ""; return `<button class="corkc${box1 ? " full1" : ""}" id="corkc" aria-label="${s && s.starter ? Math.min(n, AS.CRATE) : n % AS.CRATE} of ${AS.CRATE} corks${box1 ? `, and ${box1 > 1 ? box1 + " crates" : "a crate"}` : ""}. What are corks?">${box1 ? `<span class="cr1">${ART.crate(1)}</span>${box1 > 1 ? `<b>${box1}</b>` : ""}` : ""}${gl("cork")}<span class="of6"><b>${s && s.starter ? Math.min(n, AS.CRATE) : n % AS.CRATE}</b>&#8202;/&#8202;${AS.CRATE}</span></button>`; };
const corkTap = () => { if ($("#corkc")) $("#corkc").onclick = corkInfo; };
function corkInfo() {
  seen["s-corks"] = 1; write(SEEN, seen); const H = home0(), idle = !s || s.phase === "end"; const n = sheet(`<h2>Corks</h2>${scene("corks")}<p class="scap">${SCENES.corks.say}</p>${!idle && !s.starter && H.boxes + Math.floor(corkNow() / AS.CRATE) ? '<p class="small">Moritz opens crates between runs.</p>' : ""}${idle && H.boxes ? '<button class="btn" id="crate2">Open a crate</button>' : ""}<button class="btn${idle && H.boxes ? " ghost" : ""}" id="gotit">${idle && H.boxes ? "Later" : "Got it"}</button>`, "Corks");
  $("#gotit").onclick = () => n.remove(); if ($("#crate2")) $("#crate2").onclick = () => { n.remove(); openCrate(); };
}
const head = () => `<p class="small top"><button class="menu" id="menu" style="background:var(--soft);color:var(--ink);border-color:var(--edge)">Menu</button>${canBack() ? `<button class="menu" id="back1" style="background:var(--soft);color:var(--ink);border-color:var(--edge)">Undo</button>` : ""}${s.starter ? "" : `<button class="menu" id="cellarb" style="background:var(--soft);color:var(--ink);border-color:var(--edge)">Cellar book</button>`}<span>${s.starter ? "" : s.floor > 2 ? "The last cellar. " : `Cellar ${s.floor + 1} of 3. `}${here().land}</span>${corkChip()}</p>`;
function crewTaps() { $$(".camp [data-p], .stands [data-p]").forEach(b => b.onclick = () => { const id = b.dataset.p; if (sel && sel !== id) { AS.reorder(s, sel, id); sel = null; if (s.starter) s.moved = 1; SND.play("swap"); } else { sel = sel === id ? null : id; SND.call(id); } const y = window.scrollY; draw(); window.scrollTo(0, y); }); }
function page(title, sub, opts, o) {
  
  const pay = payLine();
  box.innerHTML = `<div class="wrap"><div class="pad">${head()}${o.art || ""}<h2 style="font-size:36px;margin:8px 0 4px">${title}</h2>${pay}<p>${sub}</p>${o.top || ""}<div class="pick${opts.length === 0 ? " none" : ""}${opts.length === 3 ? " three" : ""}${o.cls || ""}">${opts.map((x, i) => typeof x === "string" ? `<button class="opt" data-o="${i}">${x}</button>` : `${x.open !== undefined && picked === x.key ? `<div class="opt open2"><button class="shut2" data-shut aria-label="Close">×</button>${x.html}${x.open}</div>` : `<button class="opt${x.cls ? " " + x.cls : ""}" ${x.open !== undefined ? `data-pick="${x.key}" aria-expanded="false" aria-label="${x.say || ""}"` : `data-o="${i}"`} ${x.no ? "disabled" : ""}>${x.html}</button>`}`).join("")}</div>${o.foot || ""}${rackRow()}${o.nocamp ? "" : camp()}${bag()}</div></div>`;
  const stay0 = f => { const y = window.scrollY; f(); draw(); window.scrollTo(0, y); };
  $$("[data-pick]").forEach(b => b.onclick = () => stay0(() => { picked = b.dataset.pick; SND.play("tap"); })); $$("[data-shut]").forEach(b => b.onclick = () => stay0(() => { picked = ""; }));
  $$("[data-go],[data-down]", box).forEach(b => b.onclick = () => { const d = b.dataset.down !== undefined, i = +(d ? b.dataset.down : b.dataset.go); picked = ""; sel = null; SND.play(d ? "swap" : "coin"); o.pick(i, d); draw(); if (!o.stay) window.scrollTo(0, 0); });
  $("#menu").onclick = menu; pickUp(); $$("[data-o]").forEach(b => b.onclick = () => { sel = null; const was = s.party.map(p => [p.id, gear(p)]); o.pick(+b.dataset.o); const up = s.party && was.find(([id, g]) => { const p = s.party.find(q => q.id === id); return p && gear(p) > g; }); fresh = up ? up[0] : null; draw(); fresh = null; if (!o.stay) window.scrollTo(0, 0); });
  crewTaps(); demo(); $$(".mn").forEach(playMini);
}
/* ---------- what an upgrade buys you: the same skill used twice on the same creature, before and after.
   The numbers come from the rules themselves (AS.sample), and the creature has just enough health that the better one finishes it ---------- */
const SHOW = [];
function plan(id, k, l, ref, solo) {
  const o = AS.sample(id, k, l), q = AS.sample(id, k, ref), more = solo ? 4 : 0, left = (m, n) => m - n > 0 ? `${m - n} health left` : "finished", foe = (m, n) => ({ max: m, to: Math.max(0, m - n), n }), me = (m, n) => ({ max: m, to: m - n, n: -n });
  if (k === "writeoff") { const m = q.top + (solo ? 0 : 0), ok = o.top >= m; return { how: "hit", b: foe(m, ok ? m : 0), out: ok ? `${m} health is low enough, so it's finished` : `${m} health is too much, so nothing happens` }; }
  if (k === "egg") return { how: "then", with: "redpen", b: foe(10 + 0 * l, 8), badge: l ? `${2 * l} guard` : "", out: `Next round ${nm(o.pal || "cooper")} hits twice for 4, and everyone else acts twice too${l ? `, with ${2 * l} guard` : ""}` };
  if (k === "tally") { const n = 6 + l, m = 6 + (ref || 0) + more; return { how: "then", with: "redpen", b: foe(m, n), badge: `+${2 + l}`, out: `Then a 4 damage hit does ${n}, ${left(m, n)}` }; }
  if (k === "sense") return { how: "then", with: "redpen", b: foe(6 + ref, 6 + l), badge: "marked", out: `Then a 4 damage hit does 6${l ? `, after ${l} each` : ""}` };
  if (k === "bill" && !o.hurt) return { how: "hit", b: foe(6, 6), out: "6 damage to a poisoned enemy" };
  if (o.sour) return { how: "tick", b: foe(q.sour * 3 + more, o.sour * 3), each: o.sour, out: `${o.sour} damage a round for 3 rounds, ${left(q.sour * 3 + more, o.sour * 3)}` };
  if (o.turned) { const n = 4 + o.plus, m = 4 + q.plus + more; return { how: "hit", b: foe(m, n), out: `It bites its neighbor for ${n}, ${left(m, n)}` }; }
  if (o.boost) { const n = 4 + o.boost, m = 4 + q.boost + more; return { how: "then", with: "redpen", b: foe(m, n), badge: `+${o.boost}`, out: `Then a 4 damage hit does ${n}, ${left(m, n)}` }; }
  if (o.press && !o.hurt) { const n = 2 + 3 * o.press, m = 2 + 3 * q.press + more; return { how: "then", with: "pop", b: foe(m, n), badge: `${o.press} pressure`, out: `Then ${SK.pop.name} does ${n}, ${left(m, n)}` }; }
  if (o.held || q.held) { const n = 8 - (o.held || 0); return { how: "guard", a: me(10, n), badge: o.held ? `−${o.held}` : "", blow: 8, out: k === "misdirect" ? `An attack for 8 lands one place back and does ${n}` : `An attack for 8 only does ${n}` }; }
  if (o.hurt) { const m = q.hurt + more, xs = [o.mend ? `${nm(id)} heals ${o.mend}` : "", o.candle > 0 ? `${o.candle} candle back` : ""].filter(Boolean); return { how: "hit", all: o.all, b: foe(m, o.hurt), out: `${o.hurt} damage${o.all ? " each" : ""}, ${left(m, o.hurt)}${xs.length ? ". " + xs.join(", ") : ""}` }; }
  if (o.mend) { const m = q.mend + 3 + more; return { how: "mend", a: { max: m, was: 3, to: 3 + o.mend, n: o.mend }, badge: o.guard ? `${o.guard} guard` : "", out: `${o.mend} health back${o.mend >= q.mend && !solo ? ", all of it" : ""}${o.guard ? `, and ${o.guard} guard` : ""}` }; }
  if (o.guard || q.guard || o.thorn || o.vigil) { const blow = Math.max(q.guard, 3) + (solo ? 2 : 0), n = Math.max(0, blow - o.guard); return { how: "guard", a: me(Math.max(8, blow + 2), n), b: o.thorn ? foe(q.thorn + more, o.thorn) : null, badge: o.guard ? `${o.guard} guard` : "", blow, out: `${k === "recount" ? "Acts again. " : k === "vigil" ? "Can't fall. " : ""}An attack for ${blow} does ${n || "nothing"}${o.thorn ? `, and the attacker takes ${o.thorn}` : ""}` }; }
  if (o.candle > 0) { const m = q.candle + 1 + more; return { how: "mend", wax: 1, a: { max: m, was: 1, to: 1 + o.candle, n: o.candle }, out: `${o.candle} candle back` }; }
  if (k === "recount") return { how: "then", with: "redpen", b: foe(8, 4), badge: "again", out: `${nm(o.pal || "cooper")} gets a second turn, and hits again for 4` };
  return { how: "guard", a: me(10, 8), blow: 8, out: "The attack lands one place further back, on somebody else" };
}
/* words and numbers in b that weren't in a, in gold */
function gold(a, b) {
  const cut = t => t.match(/[^\s.,]+|[.,]/g) || [], A = cut(a), B = cut(b), L = A.concat(0).map(() => Array(B.length + 1).fill(0)), stop = x => /^[.,]$/.test(x);
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0; const out = []; while (j < B.length) { if (i < A.length && A[i] === B[j]) { out.push([B[j++], 0]); i++; } else if (i < A.length && L[i + 1][j] >= L[i][j + 1]) i++; else out.push([B[j], stop(B[j++]) ? 0 : 1]); }
  /* neighbours share one highlight */
  let html = "", on = 0; out.forEach(([w, n], q) => { const gap = q && !stop(w) ? " " : ""; if (n && !on) html += gap + '<b class="plus">' + w; else if (!n && on) html += "</b>" + gap + w; else html += gap + w; on = n; }); return html + (on ? "</b>" : "");
}
const sizeOf = d => { const x = d.a && (d.wax || d.how === "mend") ? `+${d.a.n} ${gl(d.wax ? "candle" : "heart", d.wax ? "candle" : "health")}` : d.b && (d.how === "hit" || d.how === "then") ? `${d.b.n} ${gl("sword", "damage")}` : d.how === "tick" ? `${d.each} ${gl("sword", "damage")} a round` : ""; return x || d.badge || ""; };
function duel(id, k, l, ref, label, before, lean) {
  if (ULTS.includes(k) || !label) return stage2(id, k, l);
  const solo = !label, d = plan(id, k, l, ref, solo), t = SK[k].t, pal = AS.sample(id, k, l), other = pal ? pal.pal : "nun", whoA = d.how === "then" && t !== "self" || d.a && ["friend", "other", "acted", "ready"].includes(t) ? other : id; Object.assign(d, { k, l }); const n = SHOW.push(d) - 1;
  const bar = (x, c) => x ? `<span class="dbar ${c}"><i style="width:${x.to / x.max * 100}%"></i><em>${x.to}/${x.max}</em></span>` : "", foes = d.b || d.how === "guard";
  return `<span class="duel${label === "Better" ? " better" : ""}${lean ? " lean" : ""}${solo ? " solo" : ""}" data-duel="${n}"><span class="when">${label ? `<b>${label}</b>${sizeOf(d) ? ` <b class="sz">${sizeOf(d)}</b>` : ""}` : ""}<span class="${lean ? "sr" : ""}"> ${before ? gold(before.out, d.out) : d.out}.</span></span><span class="ring"><span class="du a">${ART.svg(whoA, 0)}${bar(d.a, d.wax ? "wx" : "us")}${d.badge ? `<span class="badge">${d.badge}</span>` : ""}</span>${foes ? `<span class="du b${d.b && !d.b.to ? " fell" : ""}">${ART.svg("hound")}${bar(d.b, "th")}</span>` : ""}${d.all ? `<span class="du b2${d.b && !d.b.to ? " fell" : ""}">${ART.svg("corkling")}</span>` : ""}</span></span>`;
}
/* ---------- the skills learned on growing, played on a small stage. The rules move everything, so it can't show something the skill doesn't do ---------- */
const ULTS = Object.values(AS.PATHS).flat().map(P => P.ult), DOES = {
  door: { do: ["use", "end"], blows: 1, keen: 1, line: ["weeper", "corkling", "corkling"] }, drive: { do: ["use"] }, warrant: { do: ["use", "end", "end"], at: 1 }, carry: { do: ["use", "hit", "end", "end"] },
  raise: { do: ["use"], set: (S, h) => { S.fight.dead = S.party.splice(S.party.findIndex(p => p !== h), 1); } }, second: { do: ["use"], glass: 1, set: S => { S.bottles = ["brut"]; } }, snare: { do: ["use", "push"], at: 1 }, muster: { do: ["use"] },
  shake: { do: ["use"], press: 1, set: (S, h) => { h.press = 3; } }, spray: { do: ["use"], set: (S, h) => { h.trod = 3; } }, burnall: { do: ["use"], candle: 1 }, relight: { do: ["use"], candle: 1, set: S => { S.candle = 2; } }, hedge: { do: ["use", "end"], keen: 1 }, downline: { do: ["use"], set: (S, h) => { S.party.push(S.party.splice(S.party.indexOf(h), 1)[0]); } },
  cross: { do: ["use"], blows: 1, line: ["hound", "weeper", "corkling"], set: S => { S.fight.foes[0].mean = 6; } }, allmine: { do: ["use"], line: ["cask", "hound", "corkling"], set: S => { S.fight.foes[0].wine = "white"; } }, smash: { do: ["use"], line: ["hound", "cask", "corkling", "cask"] },
  holdto: { do: ["use", "end"], blows: 1, names: 1 }, again: { do: ["hit", "hit2", "use"] }, dose: { do: ["use"], set: S => { Object.assign(S.fight.foes[0], { sour: 3, sourN: 3 }); } } };
/* the same for every other skill. hit: Maud hits after it, so you see what it was for. The rest is set up so there's something to see */
const near = (S, h) => S.party[S.party.indexOf(h) + 1] || S.party[S.party.indexOf(h) - 1], hurtOne = n => (S, h) => { near(S, h).hp = n; }, GUARDS1 = { do: ["use", "end"], keen: 1, st: 1 }, SEALED = S => { S.fight.foes[0].seal = 2; S.fight.foes[2].seal = 1; };
Object.assign(DOES, {
  mallet: { do: ["use"], at: 0 }, wall: GUARDS1, hoop: GUARDS1, plug: GUARDS1, psalm: GUARDS1, bristle: GUARDS1, dare: GUARDS1, pincushion: GUARDS1, misdirect: GUARDS1, whistle: { do: ["use", "end"], keen: 1, st: 1, line: ["hound", "corkling", "weeper"] }, steady: GUARDS1, snuff: Object.assign({ candle: 1 }, GUARDS1), vigil: Object.assign({ set: hurtOne(3) }, GUARDS1),
  tally: { do: ["use", "hit"] }, sense: { do: ["use", "hit"] }, writeoff: { do: ["use"], set: S => { S.fight.foes[0].hp = 5; } }, recount: { do: ["hit2", "use", "hit2"], to: "cooper" }, balance: { do: ["use"], set: hurtOne(4) }, pour: { do: ["use"], set: hurtOne(4) }, salts: { do: ["use"], set: hurtOne(5) }, corkscrew: { do: ["use"], set: S => { S.fight.foes[0].guard = 6; } },
  goodyear: { do: ["use", "hit"], to: "auditor" }, slip: { do: ["use", "hit"], to: "auditor" }, hook: { do: ["use"], at: 2 }, terrier: { do: ["use"], at: 2 }, bait: { do: ["use", "end", "end"] }, spur: { do: ["use", "end", "end"] }, pop: { do: ["use"], set: (S, h) => { h.press = 3; } }, rack: { do: ["use"], set: (S, h) => { h.press = 3; } },
  burn: { do: ["use"], candle: 1, at: 2 }, trim: { do: ["use"], candle: 1, set: S => { S.candle = 2; } }, pocket: { do: ["use"], candle: 1 }, siphon: { do: ["use"], set: (S, h) => { h.hp = 6; } }, crack: { do: ["use"], set: SEALED }, melt: { do: ["use"], candle: 1, set: SEALED }, hush: { do: ["use", "end"], keen: 1, set: SEALED },
  mimic: { do: ["hit", "use"] }, bill: { do: ["use"], set: S => { Object.assign(S.fight.foes[0], { mark: 2, seal: 1 }); } }, egg: { do: ["use", "end", "hit", "hit"] }, share: { do: ["use"], line: ["cask", "hound", "corkling"], set: S => { S.fight.foes[0].wine = "red"; S.party.forEach(p => { p.hp = 9; }); } }
});
/* what's on somebody at the moment, in a word or two */
const onFoe = f => f.husk ? "" : [f.held && !f.turned && f.held < 50 && `weak ${f.held}`, f.mark && `mark ${f.mark}`, f.seal && `${f.seal} ${f.seal > 1 ? "seals" : "seal"}`, f.sour && `poison ${f.sourN}`, f.turned && "turned", f.lure && "at Hilda", f.shift && "moved", f.guard && `${f.guard} guard`].filter(Boolean)[0] || "", onUs = p => [p.vigil && "can't fall", p.boost && `+${p.boost} hit`, p.press && `${p.press} pressure`, p.thorn && `${p.thorn} spines`, p.guard && `${p.guard} guard`].filter(Boolean).slice(0, 2).join(", ");
const WHEN = { hit: "First, a hit", hit2: "Then a push", push: "Then an enemy is pushed there", end: "The end of the round" };
function played(id, k, l) {
  const D = DOES[k] || { do: ["use"] }, S = AS.newLesson(), mates = ["cooper", "auditor", "nun"].filter(x => x !== id).slice(0, 2), h = AS.person(id); S.party = mates.map(AS.person); S.party.splice(Math.min(2, PEOPLE[id].home - 1), 0, h); if (id !== "cooper" && id !== "auditor") S.party.sort((a, b) => (a.id === "auditor") - (b.id === "auditor"));
  if (ULTS.includes(k)) h.path = AS.PATHS[id].find(P => P.ult === k).k; else { const F = SK[k].from, i = S.party.indexOf(h); if (!F.includes(i + 1) || !i && F.some(n => n > 1 && n < 4)) { S.party.splice(i, 1); S.party.splice(F.find(n => n > 1 && n < 4) - 1 || 0, 0, h); } } h.skills = [k]; h.up = { [k]: l }; S.party.forEach(p => Object.assign(p, { hp: 12, max: 16, guard: 0, acted: 0, cd: {}, once: {}, press: 0, boost: 0, thorn: 0 }));
  const line = D.line || ["hound", "weeper", "corkling"], proto = S.fight.foes[0]; S.fight.foes = line.map((x, i) => Object.assign({}, proto, { u: 900 + i, k: x, husk: x === "cask" ? 1 : 0, hp: 20, max: 20, guard: 0, mean: 2, aim: i % 2, boss: 0 })); S.candle = 5; S.wax = 10; S.bottles = []; S.str = {}; S.fight.pos = {}; S.fight.foes.forEach((f, i) => { S.fight.pos[f.u] = i + 1; }); if (D.set) D.set(S, h);
  const shotOf = t => ({ t, us: S.party.map(p => ({ id: p.id, hp: p.hp, guard: p.guard, press: p.press || 0, say: onUs(p) })), them: S.fight.foes.map((f, i) => { const m = f.husk ? null : AS.moveOf(f, i + 1); return { u: f.u, k: f.wine ? "c" + f.wine : f.k, husk: f.husk, say: onFoe(f), hp: f.hp, blow: m && m.dmg ? AS.blowOf(S, f, m) : 0, name: m ? m.name : "" }; }), candle: S.candle, trap: S.fight.snare ? S.fight.snare.at : 0, glass: S.fight.glass ? 1 : 0 }), out = [shotOf("")];
  let ends = 0; D.do.forEach(x => { const f = S.fight.foes[D.at || 0]; if (x === "use") { h.acted = 0; const T = AS.targets(S, h, k); AS.act(S, id, k, SK[k].t === "foe" ? T.includes(f.u) ? f.u : T[0] : D.to && T.includes(D.to) ? D.to : T.includes((near(S, h) || {}).id) ? near(S, h).id : T[0]); }
    if (x === "hit" || x === "hit2" || x === "push") { const y = x === "hit" ? "redpen" : "mallet", w = x === "hit" ? "auditor" : "cooper"; let p = S.party.find(q => q.id === w); if (!p) return; p.acted = 0; if (!p.skills.includes(y)) p.skills.push(y); AS.act(S, w, y, S.fight.foes[0].u); }
    if (x === "end") { if (!D.keen) S.fight.foes.forEach(q => { q.held = 99; }); AS.endRound(S); ends++; } out.push(shotOf(x === "end" ? ends > 1 ? "The end of next round" : D.do.filter(q => q === "end").length > 1 ? "The end of this round" : k === "holdto" ? "Next round" : WHEN.end : x === "use" ? SK[k].name : x === "hit" && D.do.indexOf("use") < D.do.indexOf("hit") ? "Then a hit" : WHEN[x])); });
  return out;
}
const PLAYS = [];
function stage2(id, k, l) {
  const F = played(id, k, l), D = DOES[k] || { do: ["use"] }, base = !ULTS.includes(k), n = PLAYS.push({ F, D }) - 1, all = {}; F.forEach(f => f.them.forEach(x => { all["t" + x.u] = all["t" + x.u] || x; })); const us = {}; F.forEach(f => f.us.forEach(p => { us[p.id] = p; }));
  return `<span class="play2${base ? " base2" : ""}" data-play="${n}" role="img" aria-label="${SK[k].name}, acted out"><b class="cue"></b>${D.candle ? `<span class="cnd">${gl("candle")}<i></i></span>` : ""}${D.glass ? `<span class="cnd">${gl("bottle")}<i></i></span>` : ""}${Object.keys(all).map(u => `<span class="p2 th" data-u="${u}">${ART.svg(all[u].k)}<em></em>${D.blows || base ? "<small></small>" : ""}</span>`).join("")}<i class="trap2">${ART.icon("snare", 0)}</i>${Object.keys(us).map(u => `<span class="p2 us2" data-u="${u}">${u === id && !base ? ART.dressed({ id, path: AS.PATHS[id].find(P => P.ult === k).k, big: 1 }) : ART.svg(u)}${D.press || base ? "<small></small>" : ""}</span>`).join("")}</span>`;
}
function playStages(root) {
  $$(".play2", root || document).forEach(e => { if (e.dataset.on) return; e.dataset.on = 1; const { F, D } = PLAYS[+e.dataset.play], q = u => $(`[data-u="${u}"]`, e), calm = still() || !Element.prototype.animate;
    const put = (f, was) => {
      $(".cue", e).textContent = f.t; const seenU = {}; [["t", f.them, x => x.u], ["", f.us, x => x.id]].forEach(([pre, L, idOf]) => L.forEach((x, i) => { const u = pre + idOf(x), el = q(u); seenU[u] = 1; if (!el) return; el.style.left = 6 + i * 23 + "%"; el.classList.remove("out2");
        const small = $("small", el); if (small) small.textContent = !D.blows && !D.press && !D.names ? x.say || "" : pre ? x.husk ? "" : D.names ? `${x.name} ${x.blow || ""}` : x.blow || "0" : x.press || "0"; const o = was && was[pre ? "them" : "us"].find(y => idOf(y) === idOf(x)); if (pre) $("em", el).style.width = x.husk ? 0 : x.hp / 20 * 100 + "%";
        if (o && was) { if (o.hp > x.hp) { float(el, "−" + (o.hp - x.hp), pre ? "" : "bad"); if (!calm) el.animate([{ transform: "translateX(6px)" }, { transform: "translateX(-5px)" }, { transform: "none" }], { duration: 260 }); } if (o.hp < x.hp && !pre) float(el, "+" + (x.hp - o.hp), "ok"); if (!pre && x.guard > o.guard) float(el, `${x.guard - o.guard} guard`, "ok"); } if (pre) { const sv = x.k !== el.dataset.k && el.dataset.k; if (sv) { const y = $("svg", el); if (y) y.outerHTML = ART.svg(x.k); } el.dataset.k = x.k; } }));
      $$(".p2", e).forEach(x => { if (!seenU[x.dataset.u]) x.classList.add("out2"); }); const c = $(".cnd i", e); if (c) c.textContent = D.glass ? "×" + (f.glass ? 2 : 1) : f.candle; const tr = $(".trap2", e); tr.style.opacity = f.trap ? 1 : 0; if (f.trap) tr.style.left = 8 + (f.trap - 1) * 23 + "%"; };
    if (calm) return put(F[F.length - 1]); let i = 0; const go = () => { if (!e.isConnected) return; $$(".fl", e).forEach(x => x.remove()); put(F[i], i ? F[i - 1] : null); const last = i === F.length - 1; i = last ? 0 : i + 1; setTimeout(go, last ? 2600 : i === 1 ? 1100 : 1700); }; go(); });
}
const versus = (id, k, l, lean) => { if (ULTS.includes(k)) return `<span class="duo two2"><span><b>Now</b><span class="when3">${SK[k].say(l)}.</span></span><span><b>Better</b><span class="when3">${gold(SK[k].say(l), SK[k].say(l + 1))}.</span></span></span>${stage2(id, k, l + 1)}`; const a = plan(id, k, l, l + 1); const h = duel(id, k, l, l + 1, "Now", 0, lean) + duel(id, k, l + 1, l + 1, "Better", a, lean); return lean ? `<span class="duo">${h}</span>` : h; };
function showDuel(e) {
  const d = SHOW[+e.dataset.duel], R = $(".ring", e), a = $(".a", e), b = $(".b", e), b2 = $(".b2", e), rect = x => x.getBoundingClientRect(), later = (f, ms) => demos.push(setTimeout(() => { if (e.isConnected) f(); }, ms));
  const set = (el, x, v) => { const q = el && $(".dbar", el); if (!q || !x) return; $("i", q).style.width = v / x.max * 100 + "%"; $("em", q).textContent = `${v}/${x.max}`; }, was = x => x.was === undefined ? x.max : x.was, pop = (el, t, c) => float(el, t, c || ""), badge = $(".badge", e);
  const hurt = n => { if (!d.b) return; set(b, d.b, d.b.to); if (n) [b, b2].forEach(x => { if (!x) return; pop(x, "−" + n); x.classList.toggle("fell", !d.b.to); x.animate([{ transform: "translateX(7px)" }, { transform: "translateX(-5px)" }, { transform: "none" }], { duration: 260 }); }); else pop(b, "no"); };
  /* back to the start, then the skill, then what it did */
  e.classList.add("reset"); set(a, d.a, d.a && was(d.a)); set(b, d.b, d.b && d.b.max); [b, b2].forEach(x => x && x.classList.remove("fell")); if (badge) badge.style.opacity = 0; void e.offsetWidth; e.classList.remove("reset");
  later(() => {
    const on = d.how === "hit" || d.how === "tick" ? [b, b2].filter(Boolean) : [a], w = fx(R, rect(a), on.map(rect), d.k, d.l);
    if (d.how === "hit") later(() => hurt(d.b.n), w);
    if (d.how === "tick") [1, 2, 3].forEach(i => later(() => { set(b, d.b, Math.max(0, d.b.max - d.each * i)); pop(b, "−" + d.each); if (i === 3) b.classList.toggle("fell", !d.b.to); }, w + i * 480));
    if (d.how === "mend") later(() => { set(a, d.a, d.a.to); pop(a, "+" + d.a.n, "ok"); if (badge) badge.style.opacity = 1; }, w);
    if (d.how === "guard" || d.how === "then") later(() => { if (badge) badge.style.opacity = 1; }, w);
    if (d.how === "then") later(() => { const v = fx(R, rect(a), [rect(b)], d.with, d.l); later(() => hurt(d.b.n), v); }, w + 650);
    if (d.how === "guard" && b) later(() => { b.animate([{ transform: "none" }, { transform: "translateX(-26px) scale(1.08)" }, { transform: "none" }], { duration: 380 }); const m = document.createElement("div"); m.className = "fx"; m.innerHTML = ART.mark("claws"); Object.assign(m.style, { left: "18%", top: "12%", width: "44px", height: "44px" }); a.appendChild(m); m.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 0 }], { duration: 520, fill: "both" }); setTimeout(() => m.remove(), 700);
      later(() => { if (d.a) { set(a, d.a, d.a.to); pop(a, d.a.n ? "−" + -d.a.n : "blocked", d.a.n ? "bad" : "ok"); } if (d.b) hurt(d.b.n); }, 170); }, w + 750);
  }, 350);
}
let demos = []; function demo(root) { playStages(root); demos.forEach(clearTimeout); demos = []; const L = $$(".duel", root || document); if (still() || !Element.prototype.animate || !L.length) return; const go = () => { L.forEach(e => e.isConnected && showDuel(e)); demos.push(setTimeout(go, 4600)); }; demos.push(setTimeout(go, 250)); }
/* a bottle at each strength, side by side. on is how strong it is now */
const lies = (b, z) => `<span class="flask1 d${z}">${WINES.draw(b, 0, "flask")}</span>`;
function ages(b, on, age) {
  const K = AS.KEEP[b]; if (!K) return ""; age = age || 0; const T = AS.turns(b), past = age >= T, wins = n => `${n} ${n === 1 ? "win" : "wins"}`, cell = (c, art, w, t) => `<span class="${c}">${art}<b>${w}</b><small>${t}</small></span>`;
  return `<span class="ages">${stagesOf(b).map(z => cell(past ? "was1" : z === on ? "now1" : z < on ? "was1" : "", lies(b, z), strong(b, z), past || z < on ? "" : z === on ? "now" : wins(K[z - 2] - age))).concat(T < Infinity ? cell(past ? "now1" : "", lies(b, "x"), "nothing", past ? "oxidized" : wins(T - age)) : []).join('<i class="to" aria-hidden="true"></i>')}</span>`;
}
/* how strong it is at each stage, in a word or two */
const STAGE = { eszen: ["1 round", "2 rounds", "3 rounds"], own: ["once", "twice", "3 times"], half: ["+1", "+2", "+3"], comman: ["1 free", "2 free", "3 free"], madeira: ["3 rounds", "6 rounds", "9 rounds"], gruner: ["half", "all"], px: ["×1", "×2"] };
const small1 = t => t.replace(/^(\d+) ([a-z]+)$/, "$1<em>$2</em>"), strong = (b, z) => STAGE[b] ? STAGE[b][z - 1] : size(b, z) || "×" + z, after1 = (b, z) => { const n = AS.KEEP[b][z - 2]; return `${n} ${n === 1 ? "win" : "wins"}`; }, stagesOf = b => [1].concat((AS.KEEP[b] || []).map((x, i) => i + 2));
/* on the card: what it's worth now, and what it will be if you wait */
const grows = b => AS.KEEP[b] ? `<span class="grow1">${stagesOf(b).map(z => `<span><b>${small1(String(strong(b, z)))}</b><small>${z === 1 ? "now" : after1(b, z)}</small></span>`).concat(AS.turns(b) < Infinity ? `<span class="ox1"><b>nothing</b><small>${AS.turns(b)} wins</small></span>` : []).join('<i class="to" aria-hidden="true"></i>')}</span>` : "";
/* opened up: the same in full sentences */
const inWords = (b, on, age) => { age = age || 0; const T = AS.turns(b), past = age >= T, after = n => `After ${n} ${n === 1 ? "win" : "wins"}`, row = (h, t) => `<span><b>${h}</b><span>${t}</span></span>`; return `<span class="grow2">${past ? row("Oxidized", "You left it too long.") : stagesOf(b).filter(z => z >= on).map(z => row(z === on ? "Now" : after(AS.KEEP[b][z - 2] - age), AS.sayAt(b, z) + ".")).join("") + (T < Infinity ? row(after(T - age), "It oxidizes and is worth nothing.") : row("Any later", "It keeps for good."))}</span>`; };
let picked = "";
const TIERS = ["", "Common", "Fine", "Rare"], tierTag = i => { if (ITEMS[i].who) return `<span class="tag2 tier3">Only ${nm(ITEMS[i].who)}</span>`; if (ITEMS[i].frail || ITEMS[i].curse) return ""; const n = Math.max(1, Math.min(3, AS.tierOf(i))); return `<span class="tag2 tier${n}"><i class="gems" aria-hidden="true">${"◆".repeat(n)}</i>${TIERS[n]}</span>`; };
const opens = x => x.t === "item" || x.t === "bottle";
/* the opened card: the whole sentence, and what you can do */
function opened1(x, i, price) {
  const c = price === undefined ? "" : ` ${coins(price)}`, no = price !== undefined && s.coins < price ? " disabled" : "";
  if (x.t === "item") return `<span class="row acts"><button class="btn" data-go="${i}"${no}>Take it${c}</button></span>`;
  return `${AS.KEEP[x.b] ? inWords(x.b, 1, 0) + '<span class="small">Laid down, it does nothing until you open it.</span>' : '<span class="small">It won\'t age.</span>'}<span class="row acts"><button class="btn" data-go="${i}"${no}>Open it${c}</button>${AS.canLay(s, x.b) ? `<button class="btn ghost" data-down="${i}"${no}>Lay it down${c}</button>` : ""}</span>`;
}
/* what it costs, as a button, or how many coins short you are */
const buyTag = n => s.coins < n ? `<span class="buy1 no1">${coins(n)}<small>${n - s.coins} short</small></span>` : `<span class="buy1">Buy ${coins(n)}</span>`;
function prize(x, price) {
  if (x.n && x.t !== "purse") return prize(Object.assign({}, x, { n: 0 }), price) + `<span class="gives pays with1">and ${coins(x.n)}</span>`;
  if (x.t === "purse") return `<span class="get">${ART.node("shop")}<b>A purse of coins</b></span><span class="gives pays">${coins(x.n)}</span><span class="small">To spend with Moritz.</span>`;
  const tag = price === undefined ? "" : buyTag(price);
  const cheap = price !== undefined;
  if (x.t === "dusty") return `<span class="get bot1"><span class="flask1 blank1">${NOLABEL}</span><b>A bottle with no label</b></span><span>Some of these are corked. The rest are rare.</span>${tag}`;
  if (x.t === "back") { const o = x.o, w = o.p ? nm(o.p) : "", d = { years: [`${w}'s lost years`, `${w} has 4 more health ${PERMG}.`], memory: o.k ? [`${w}'s ${SK[o.k].name.toLowerCase()}`, `${w} remembers how. ${SK[o.k].say(Math.min(o.n || 0, o.tw ? 1 : 2))}.`] : 0, bottle: o.b ? [BOTTLES[o.b].name, `${BOTTLES[o.b].say}.`] : 0, light: ["Your missing wax", `The candle holds 2 more ${PERMG}.`] }[o.t]; return `<span class="crew flask">${o.t === "bottle" ? WINES.draw(o.b, 0, "flask") : o.t === "memory" ? ART.icon(o.k, o.n || 0) : o.p ? `<span>${ART.svg(o.p)}</span>` : ART.node(o.t === "light" ? "supper" : "share")}</span><b>${d[0]}</b><span class="gives">The angel has it</span><span>${d[1]}</span>${tag}`; }
  if (x.t === "item") { const o = ITEMS[x.i]; return `<span class="get">${ART.item(x.i)}<b>${o.name}</b>${tierTag(x.i)}${o.frail ? '<span class="tag2 frail1">Fragile</span>' : ""}${o.curse ? '<span class="tag2 curse">Cursed</span>' : ""}</span>${mini(x.i, 0, 0, o.who)}${tag}`; }
  if (x.t === "wear") { const h = s.party.find(p => p.id === x.p); return h ? `<span class="get"><span class="mini">${ART.dressed(h)}</span><b>${nm(h.id)}</b></span><span class="small">${h.items && h.items.length ? `Carrying ${listOf(h.items.map(i => ITEMS[i].name.toLowerCase()))}${h.items.length >= AS.SLOTS + (AS.has(s, "tawny") ? 1 : 0) ? `. The ${ITEMS[h.items[0]].name.toLowerCase()} goes in the bag` : ""}.` : "Carrying nothing."}</span>` : "<b>Put it in the bag</b>"; }
  if (x.t === "bottle") return `<span class="get bot1">${lies(x.b, 1)}<b>${BOTTLES[x.b].name}</b>${AS.KEEP[x.b] ? '<span class="tag2 keep1">Ages well</span>' : '<span class="tag2 young1">Best young</span>'}</span>${mini(x.b, 1, !!AS.KEEP[x.b])}${grows(x.b)}${tag}`;
  const h = s.party.find(p => p.id === x.p); if (!h) return "";
  if (x.t === "path") return `<span class="get"><b>${nm(x.p)} picks a path</b></span><span class="evo way2">${AS.PATHS[x.p].map(P => `<span>${ART.dressed({ id: x.p, path: P.k, items: h.items })}<small>${P.name}</small></span>`).join("<i>or</i>")}</span><span class="gives">and improves one skill</span>${tag}`;
  if (x.t === "twist") return `<span class="get">${ART.icon(x.k, 1)}<i class="to" aria-hidden="true"></i>${ART.icon(x.k, 2)}<b>${SK[x.k].name}+*</b></span><span class="gives">${nm(x.p)} changes it${(q => q && q.path && !q.big && AS.ups(q) === AS.GROWS - 1 ? ", then grows" : "")(s.party.find(q => q.id === x.p))}</span><span>${asPath(h, x.k, SK[x.k].say(1)).replace(/\d+/, n => n - (AS.TW[x.k].less || 0))}. <b class="plus">${AS.TW[x.k].say}.</b></span>${tag}`;
  const l = AS.lvl(h, x.k), up = x.t === "hone", n = up ? l + 1 : 0;
  return `<span class="get">${up ? ART.icon(x.k, l) + '<i class="to" aria-hidden="true"></i>' : ""}${ART.icon(x.k, n)}<b>${SK[x.k].name}${"+".repeat(n)}</b></span><span class="gives">${up ? `${nm(x.p)} improves` : `New for ${nm(x.p)}${!s.starter && x.t === "learn" && AS.kitOf(h).filter(k => !h.skills.includes(k)).length === 1 ? ", the last one to learn" : ""}`}${up && h.path && !h.big && AS.ups(h) === AS.GROWS - 1 ? ", then grows" : ""}</span>${cheap ? "" : up ? versus(x.p, x.k, l, 1) : duel(x.p, x.k, 0, 0, "", 0, 1)}<span>${up ? (ULTS.includes(x.k) ? skillInfo(x.k, n).slice(SK[x.k].say(n).length + 2) : gold(asPath(h, x.k, SK[x.k].say(l)), asPath(h, x.k, SK[x.k].say(n))) + skillInfo(x.k, n).slice(SK[x.k].say(n).length)) : skillInfo(x.k, n)}</span>${tag}`;
}

/* ---------- the story: a picture book at the front, and a page before each floor ---------- */
const moleSays = S => { const L = NOTES.lines.moritz; return s.floor > 2 ? L.last : !S.of.some(x => !x.sold && x.cost <= s.coins) ? L.poor : L.shop[(s.floor + (s.fights || 0)) % L.shop.length]; };
const STORY = [
  ["hill", "There's an angel at the bottom of every wine cellar. Each year it drinks a little from every cask. People call this the angels' share, and nobody minds."],
  ["empty", "One autumn, in every country at once, the angels drank it all. That night the empty casks got up and walked."],
  ["four", "The people sent down to ask for it never came back. Then four more said they would go."],
  ["gate", "Moritz the mole had dug tunnels from each cellar to the next. He gave them one candle and wished them luck."],
  ["growl", "Twelve steps down they heard a dog growling. It was made of barrel staves."]
];
const LAND = {
  germany: ["hall", "Germany: the cask hall", ["The cellar was under a hill above the Mosel, and cold enough to see your breath. One of the casks was crying."]],
  france: ["racks", "France: the chalk galleries", ["The tunnel came out in Champagne, in a gallery cut into the chalk. A cloak and a pair of gloves waved from the far end, with nobody inside."]],
  italy: ["press", "Italy: the old press", ["The tunnel came out in Piedmont, beside a wine press nobody had used for a hundred years. The handle was turning."]],
  spain: ["hall", "Spain: the bodega", ["In Jerez the casks are stacked three high. The angel had started at the top and drunk its way down, and the floor was warm."]],
  portugal: ["racks", "Portugal: the port lodge", ["The lodge was by the river in Gaia. Every bottle had been opened, and the corks were lined up on the floor."]],
  hungary: ["press", "Hungary: the labyrinth", ["The cellars at Tokaj are tunnels in the rock, black with mold. Somewhere further in, somebody was counting."]],
  georgia: ["jars", "Georgia: the oldest cellar", ["The last tunnel came out in Georgia, where wine was made in clay jars eight thousand years ago. The original angel had moved in then."]]
};
const MEET = {
  frost: ["angel", "The frozen angel", ["It sat at the foot of the last stair with ice on its wings. It breathed out, and the candle nearly went."]],
  sparkling: ["angel", "The sparkling angel", ["It had drunk every bubble in Champagne, and it couldn't keep still. It began to shake."]],
  feasting: ["angel", "The feasting angel", ["When the wine ran out it had started on the food. \"Sit down,\" it said. \"There's room.\""]],
  angel: ["angel", "The thirsty angel", ["It had drunk the whole lodge, and it was still holding its cup. \"Have you brought any more?\" it asked."]],
  burning: ["angel", "The burning angel", ["It had finished the brandy, and it was on fire. \"Is that a candle?\" it asked."]],
  counting: ["angel", "The counting angel", ["It had written down everything it drank. It turned to a new page. \"How many of you are there?\" it asked."]],
  first: ["jars", "The original angel", ["It climbed out of the largest jar, on four wings. \"I showed the others how,\" it said. \"I can show you too.\""]]
};
const cap = w => w[0] === '"' ? `<span class="cap">${w[1]}</span>${w.slice(2)}` : `<span class="cap">${w[0]}</span>${w.slice(1)}`;
const partNow = () => !s || s.lesson || !s.map ? 0 : s.phase === "fight" && s.fight.boss ? s.fight.round === 1 && !s.party.some(p => p.acted) ? s.floor * 2 + 2 : 0 : (s.phase === "map" || s.phase === "shop" && s.floor > 2) && !s.at ? s.floor * 2 + 1 : 0;
function leafPage(pic, title, says, go, more, who) {
  document.body.classList.remove("infight");
  box.innerHTML = `<div class="wrap"><div class="pad"><div class="tome"><div class="tomepic">${ART.story(pic, who)}</div><div class="says">${title ? `<h2>${title}</h2>` : ""}${says.map((x, i) => `<p>${i || title ? x : cap(x)}</p>`).join("")}</div></div>${more || ""}${go ? `<p class="row" style="margin:18px 0"><button class="btn" id="on1">${go}</button></p>` : ""}</div></div>`;
}
/* the leaf that's being left lifts at the spine and falls over */
function flip(old, fwd) {
  const T = $(".tome"); if (!T || still() || !Element.prototype.animate) return; const wide = window.innerWidth >= 760, n = document.createElement("div"); n.className = "tome turning"; n.setAttribute("aria-hidden", "true"); n.innerHTML = old; T.appendChild(n);
  n.animate(wide ? [{ clipPath: fwd ? "inset(0 0 0 0)" : "inset(0 0 0 0)", opacity: 1 }, { clipPath: fwd ? "inset(0 100% 0 0)" : "inset(0 0 0 100%)", opacity: 1 }] : [{ transform: "rotateY(0)", opacity: 1 }, { transform: `rotateY(${fwd ? -95 : 95}deg)`, opacity: 1 }], { duration: wide ? 460 : 420, easing: "ease-in-out", fill: "forwards" }); setTimeout(() => n.remove(), 480);
}
let leafAt = null;
function drawStory(from) {
  const old = $(".tome") && !$(".turning") ? $(".tome").innerHTML : "", [pic, says] = STORY[leafAt], last = leafAt === STORY.length - 1;
  leafPage(pic, "", [says], "", `<p class="row" style="margin:18px 0 4px"><button class="btn ghost" id="backLeaf"${leafAt ? "" : " disabled"}>Back</button><button class="btn" id="turn">${last ? "Stand in line" : "Turn the page"}</button></p><p class="small folio"><span>Page ${leafAt + 1} of ${STORY.length}</span><button class="more" id="skipStory">Skip the story</button></p>`);
  const go = d => { const to = leafAt + d; if (to < 0) return; SND.play("page"); const was = leafAt; leafAt = to; if (to >= STORY.length) return fight(); drawStory(was); $(d > 0 ? "#turn" : leafAt ? "#backLeaf" : "#turn").focus({ preventScroll: true }); }, fight = () => { leafAt = null; start(AS.newStarter()); };
  $("#turn").onclick = () => go(1); $("#backLeaf").onclick = () => go(-1); $("#skipStory").onclick = fight; turnLeaf = go;
  let x0 = null; const T = $(".tome"); T.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true }); T.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
  if (old && from !== undefined) flip(old, leafAt > from); if (from === undefined) window.scrollTo(0, 0);
}
let turnLeaf = null;
addEventListener("keydown", e => { if (leafAt === null || e.altKey || e.metaKey || e.ctrlKey || $("#play").hidden) return; if (e.key === "ArrowRight") turnLeaf(1); if (e.key === "ArrowLeft") turnLeaf(-1); });
/* the whole way, with where you are now: the cellars behind you, this one, the ones you haven't chosen yet, and the last */
function journey() {
  const L = (s.from ? [[s.from, "done"]] : []).concat([0, 1, 2].map(i => i < s.floor ? [CELLARS[s.route[i]].land, "done"] : i === s.floor ? [CELLARS[s.route[i]].land, "now"] : ["?", ""]), [["Georgia", s.floor > 2 ? "now" : ""]]);
  return `<ol class="journey" aria-label="Your way">${L.map(([n, c], i) => `<li class="${c}"${c === "now" ? ' aria-current="step"' : ""}><i>${c === "done" ? '<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13L10 18L19 7" fill="none" stroke="#231a15" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' : i === L.length - 1 ? ART.face ? ART.svg("first") : "" : ""}</i><span>${n === "?" ? '<span class="sr">Not chosen yet</span><span aria-hidden="true">?</span>' : n}</span></li>`).join("")}</ol>`;
}
function drawPart() {
  const n = partNow(), who = n % 2 ? null : s.bosses[n / 2 - 1], [pic, title, says] = who ? MEET[who] : LAND[s.route[(n - 1) / 2]], first = n === 1 && s.first;
  if (asked !== s.seed + "." + n) { asked = s.seed + "." + n; SND.play(who ? "boss" : "page"); }
  leafPage(pic, title, says, who ? "Stand in line" : "Go on", who ? "" : journey(), who);
  if (!who && !seen["l-" + s.route[(n - 1) / 2]]) { seen["l-" + s.route[(n - 1) / 2]] = 1; write(SEEN, seen); }
  $("#on1").onclick = () => { s.part = n; s.first = 0; draw(); window.scrollTo(0, 0); };
}

/* ---------- the map ---------- */
const jig = (y, x, n) => { const q = Math.sin((s.seed % 997) + s.floor * 31 + y * 12.9 + x * 78.2 + n * 3.7) * 43758.5; return (q - Math.floor(q)) * 2 - 1; };
const XY = (y, x) => { const n = s.map[y][x], c = n.c === undefined ? x * 2 + .5 : n.c; return [9 + c * 16.4 + jig(y, x, 1) * 1.6, 92 + y * 80 + jig(y, x, 2) * 7]; };
function drawMap() {
  const go = AS.next(s), row = s.at ? s.at[0] + 1 : 0, N = s.map.length, H = 92 + N * 80 + 26, been = s.been || []; if (!look || look.f !== s.floor || look.r !== row) look = { f: s.floor, r: row, y: row, x: go[Math.floor((go.length - 1) / 2)] };
  const n = s.map[look.y][look.x], B = FOES[s.bosses[s.floor]], bk = s.bosses[s.floor], can = !look.end && look.y === row && go.includes(look.x), was = (y, x) => been.some(b => b[0] === y && b[1] === x);
  let P = ""; const dim = y => AS.dark(s, y); const path = (a, b, c) => { const m = (a[1] + b[1]) / 2; P += `<path class="${c}" d="M${a[0]} ${a[1]}C${a[0]} ${m} ${b[0]} ${m} ${b[0]} ${b[1]}"/>`; };
  /* every line is always drawn. The candle only decides whether you can see what's in a room */
  const end = [50, H - 44], here0 = s.at ? XY(s.at[0], s.at[1]) : [50, 6];
  s.map.forEach((R, y) => R.forEach((q, x) => { if (y === N - 1) return path(XY(y, x), end, was(y, x) ? "done" : ""); q.to.forEach(z => { const now = was(y, x) && y === row - 1; if (!now) path(XY(y, x), XY(y + 1, z), was(y, x) && was(y + 1, z) ? "done" : y < row ? "gone" : ""); }); }));
  s.map[0].forEach((q, x) => { if (s.at) path([50, 6], XY(0, x), was(0, x) ? "done" : "gone"); });
  if (row < N) go.forEach(z => path(here0, XY(row, z), "open"));
  const way = q => q.way && AS.WAYS[q.way], signs = s.at ? "" : s.map[0].map((q, x) => way(q) ? `<span class="sign" style="left:${XY(0, x)[0]}%">${way(q).name}</span>` : "").join("");
  const spots = s.map.map((R, y) => R.map((q, x) => { const [a, b] = XY(y, x), on = y === row && go.includes(x), w = was(y, x), b0 = dim(y) && !w && !q.save; return `<button class="node${on ? " on" : ""}${w ? " been" : ""}${look.y === y && look.x === x ? " look" : ""}${y < row && !w ? " past" : ""}${q.save ? " save" : ""}${b0 ? " dark" : ""}" ${on || look.y === y && look.x === x ? "" : ' tabindex="-1"'} style="left:${a}%;top:${(b / H * 100).toFixed(2)}%" data-n="${y},${x}" aria-label="Row ${y + 1}, ${roomName(q, y)}${w ? ", you've been here" : on ? ", open to you" : ""}">${b0 ? "" : q.save && !(w && s.freed !== q.save && s.captive !== q.save && !s.starter && 0) ? ART.face(q.save) + `<i class="lock1">${gl(w && !(s.captive === q.save) ? "open" : "lock")}</i>` : ART.node(q.t)}</button>`; }).join("")).join("");
  const shut = dim(look.y) && !n.save, tale = !shut && AS.TALES[n.k || n.t], body = shut ? `<span>${ROOMSAY.dark}</span>` : tale ? `<span class="crew view">${ART.plate(n.k || "table")}</span>${n.t === "supper" ? `<span class="gives pays">${[["heart", "health"], ["up", "a better skill"], ["candle", "candle"]].map(([g, w]) => `<span class="pay1">${gl(g)}${w}</span>`).join("")}</span>` : ""}` : n.t === "fight" || n.t === "hard" ? `<span class="crew">${n.pack.map(k => `<span>${ART.svg(k)}${s.starter ? "" : badOf(k, s.floor, 1)}</span>`).join("")}${n.save ? `<span class="held1">${ART.svg(n.save)}${ART.svg("lock")}</span>` : ""}</span>${n.save ? `<span>Break the cask open within ${AS.HOLD} rounds.</span>` : ""}${s.starter ? "" : [...new Map(n.pack.filter(k => AS.COUNTERS[k]).map(k => [AS.COUNTERS[k].name, k])).values()].map(k => badSay(k, s.floor)).join("")}<span class="gives pays">${s.starter ? coins(10) : coins((n.t === "hard" ? 20 : 11) + 3 * s.floor)}${n.gives.map(g => `<span class="pay1">${gl({ item: "bag", rare: "bottle", lesson: "skill", bottle: "bottle", purse: "purse" }[g])}${GIVES[g]}</span>`).join("")}</span>${n.guard ? `<span class="small old">${FOES[n.pack[1]].twist}</span>` : n.t === "hard" ? '' : ""}` : `<span class="gives" style="color:inherit">${ROOMSAY[n.t]}</span>`;
  box.innerHTML = `<div class="wrap"><div class="pad mapped"><div class="chartbox"><div class="chart"><svg class="ways" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">${P}</svg>${signs}${spots}<button class="node end${look.end ? " look" : ""}" id="endnode" aria-label="At the bottom: ${B.name}" style="left:50%;top:${((H - 44) / H * 100).toFixed(2)}%">${ART.svg(bk)}</button><span class="endsay" style="top:${((H - 44) / H * 100).toFixed(2)}%">${B.name}</span></div><button class="endpin" id="endpin">${ART.svg(bk)}<b>${B.name}</b></button></div>
    <div class="side">${head()}<h2 style="font-size:36px;margin:8px 0 4px">${s.starter ? s.at ? "Go on" : here().say : s.at ? "Which way?" : here().say}</h2>${payLine()}${guideLine()}
    <div class="opt still" id="roomcard">${look.end ? `<b>${B.name}</b><span class="crew"><span>${ART.svg(bk)}</span></span><span>${s.floor > 1 ? "At the bottom. " : "At the bottom. "}${twistOf(bk)}</span>` : `<b>${roomName(n, look.y)}</b>${way(n) && (!s.at || s.map[s.at[0]][s.at[1]].way !== n.way) ? `<span class="small way1"><b>${way(n).name}.</b> ${way(n).say}.</span>` : ""}${body}`}${!look.end && can && !shut && (n.t === "fight" || n.t === "hard") ? lowLight() : ""}${look.end ? "" : can ? `<button class="btn" id="enter">${s.starter ? "Go in" : "Go in (1 candle)"}</button>` : `<span class="small">${was(look.y, look.x) ? "You've been here." : look.y < row ? "You went past this one." : look.y === row ? s.bound !== undefined ? "You've already picked a fight." : "Your path doesn't reach this one." : "Further down."}</span>`}</div>${rackRow()}${camp()}${bag()}${jobsBox(s)}</div></div></div>`;
  $("#menu").onclick = menu; pickUp(); { const C = $(".chartbox"), e = $(".node.look") || $(".node.on"); if (C && e && C.scrollHeight > C.clientHeight + 4) C.scrollTop = look.keep !== undefined ? look.keep : e.offsetTop - C.clientHeight * .4; }
  $("#endpin").onclick = () => $("#endnode").click(); $("#endnode").onclick = () => { const top = window.scrollY, C = $(".chartbox"); look.keep = C ? C.scrollTop : undefined; look.end = 1; SND.play("tap"); draw(); window.scrollTo(0, top); };
  $$("[data-n]").forEach(b => b.onclick = () => { look.end = 0; look.keep = $(".chartbox") ? $(".chartbox").scrollTop : undefined; SND.play("tap"); const [y, x] = b.dataset.n.split(",").map(Number), top = window.scrollY; look.y = y; look.x = x; draw(); window.scrollTo(0, top); const e = $(`[data-n="${y},${x}"]`); if (e) e.focus({ preventScroll: true }); });
  if ($("#enter")) $("#enter").onclick = () => { const x = look.x; look = null; AS.enter(s, x); bringIn(); step = 0; after = ""; sel = null; undo = []; msg = ""; told = ""; info = null; draw(); window.scrollTo(0, 0); }; crewTaps();
}
function drawShop() {
  const S = s.shop, poor = n => s.coins < n || s.party.some(p => (p.items || []).includes("chain"));
  const svc = (k, say, n, no) => ({ cls: "svc", no: poor(n) || no, html: `<b class="sr">${say}</b>${k}<span class="price">${coins(n)}</span>` });
  page(s.floor > 2 ? "Moritz, one last time" : "Moritz the mole, peddler", s.party.some(p => (p.items || []).includes("chain")) ? `${coins()} Moritz sees the miser's chain and won't sell you anything.` : coins(), S.of.map((x, i) => { if (x.sold) return { no: 1, cls: "sold1", html: `<span class="get"><b>${x.i ? ITEMS[x.i].name : x.b ? BOTTLES[x.b].name : x.k && x.t !== "path" ? SK[x.k].name : x.t === "dusty" ? "A bottle with no label" : x.p ? nm(x.p) : ""}</b></span><b class="stamp2">Sold</b>` }; const key = "s" + i + (x.i || x.b || x.k || "back"), op = picked === key; if (x.t === "back" || x.t === "dusty") return { no: poor(x.cost), html: prize(x, x.cost) }; if (opens(x)) return { key, open: opened1(x, i, x.cost), say: (x.i ? ITEMS[x.i] : BOTTLES[x.b]).name, html: op ? prize(x) : prize(x, x.cost) };
    if (x.t === "path") return { no: poor(x.cost), html: prize(x, x.cost) };
    const h = s.party.find(p => p.id === x.p), l = h ? AS.lvl(h, x.k) + (x.t === "learn" ? 0 : 1) : 0; return { key, cls: "slim", open: `<span class="row acts"><button class="btn" data-go="${i}"${poor(x.cost) ? " disabled" : ""}>${x.t === "learn" ? "Learn it" : "Improve it"} ${coins(x.cost)}</button></span>`, say: SK[x.k].name + (h ? " for " + nm(x.p) : ""), html: op ? prize(x) : h ? `<span class="get">${ART.icon(x.k, l)}<b>${SK[x.k].name}${x.t === "twist" ? "+*" : "+".repeat(l)}</b></span><span class="gives">${x.t === "learn" ? "New for" : x.t === "twist" ? "A change for" : "Better for"} ${nm(x.p)}</span><span class="lsay">${lessonSay(h, x)}.</span>${buyTag(x.cost)}` : "" }; }).concat([
    svc(bit("heart", "+4", "health for everyone") + "<small>everyone</small>", "Mending", S.mend), svc(bit("candle", "+4", "candle"), "Wax", S.wax, s.candle >= s.wax), ].concat(s.starter ? [] : [svc('<span class="bit">↻</span><small>new goods</small>', "New goods", S.again)])),
    { cls: " shop three", stay: 1, top: s.starter ? tip1("moritz", "Tap one to see what it does.") : tip1("moritz", moleSays(S)), art: `<div class="night plateau low1">${ART.svg("moritz")}</div>`, foot: '<p class="row"><button class="btn" id="leave">Move on</button></p>', pick: (i, d) => { SND.play("coin"); const it = i < S.of.length && S.of[i].t === "item" && !d ? S.of[i].i : ""; const ok = AS.buy(s, i < S.of.length ? i : ["mend", "wax", "again"][i - S.of.length], d); if (ok && it) handTo = it; return ok; } });
  if (handTo) { const x = handTo; handTo = ""; giveSheet(x); }
  $("#leave").onclick = () => { AS.leave(s); sel = null; draw(); window.scrollTo(0, 0); };
  if (s && s.phase === "shop" && s.starter) introCrate();
}

/* which cellar next */
function drawRoad() {
  const L = s.roads; page("Where does the tunnel go?", `<span class="fxs">${gl("all")}${bit("heart", "+6", "health")}${bit("candle", "full", "candle")}</span>`, L.map(k => { const C = CELLARS[k], x0 = 0; return `<span class="crew view road">${ART.svg(C.angel)}</span><b>${C.land}</b>${themeRow(C)}<span class="cost">${FOES[C.angel].name}</span><span class="small">${FOES[C.angel].twist}</span><span class="crew view">${(C.folk || []).map(k => `<span>${ART.svg(k)}${badOf(k, s.floor + 1, 1)}</span>`).join("")}</span>`; }),
    { art: `<div class="tomepic roadpic">${ART.story("tunnel")}</div>`, pick: i => { SND.play("page"); look = null; return AS.travel(s, i); } });
}

/* you've bought a thing: who has it? */
let handTo = "";
/* who carries it: what everybody has, and for whoever you pick, what goes, what stays and what's new. With both places full you choose what goes in the bag */
let giveTo = "", giveOff = "";
const roomFor = () => AS.SLOTS + (AS.has(s, "tawny") ? 1 : 0), fullUp = p => (p.items || []).length >= roomFor(), loose = p => (p.items || []).filter(i => !ITEMS[i].curse), stuckOn = i => !!ITEMS[i].curse && s.party.some(p => (p.items || []).includes(i)), CURSED = "Once it's on, it can't come off.";
function givers(x) {
  const slot = (q, c, w) => `<span class="gs ${c || ""}">${w ? `<em>${w}</em>` : ""}${q ? ART.item(q) : ""}<small>${q ? ITEMS[q].name : "Empty"}</small></span>`, P = s.party.filter(p => p.id === giveTo)[0];
  return `<div class="newit">${ART.item(x)}<div><b>${ITEMS[x].name}</b> ${tierTag(x)}<span>${ITEMS[x].say}.</span>${ITEMS[x].curse ? `<span class="cursed1"><b>Cursed.</b> ${CURSED}</span>` : ""}</div></div><div class="givers">${s.party.map(p => { const L = p.items || [], on = P === p, shut = fullUp(p) && !loose(p).length, no = shut || ITEMS[x].who && ITEMS[x].who !== p.id, off = on && fullUp(p) && !shut ? loose(p).includes(giveOff) ? giveOff : loose(p)[0] : "";
    return `<div class="giver${on ? " on" : ""}"><button class="gh" data-whom="${p.id}" data-key="g${p.id}" aria-pressed="${on}"${no ? " disabled" : ""}><span class="mini">${ART.dressed(p)}</span><span class="gn"><b>${nm(p.id)}</b><small>${shut ? "Full of cursed things" : no ? `Only for ${nm(ITEMS[x].who)}` : on && off ? "Tap what goes in the bag" : fullUp(p) ? "Both places full" : `Room for ${roomFor() - L.length}`}</small></span>${on ? "" : `<span class="gss">${Array.from({ length: roomFor() }, (_, i) => slot(L[i], L[i] ? "" : "mt")).join("")}</span>`}</button>${on ? `<div class="gss">${L.map(q => off && ITEMS[q].curse ? slot(q, "", "cursed") : off ? `<button class="gs ${q === off ? "out" : ""}" data-off="${q}" data-key="o${q}" aria-pressed="${q === off}"><em>${q === off ? "to the bag" : "stays"}</em>${ART.item(q)}<small>${ITEMS[q].name}</small></button>` : slot(q, "", "stays")).join("")}${slot(x, "in", "new")}</div>` : ""}</div>`; }).join("")}</div>${P ? `<button class="btn" data-to="${P.id}">Give it to ${nm(P.id)}</button>` : ""}<button class="btn ghost" data-to="" data-shut="1">${s.party.some(p => (p.items || []).includes(x)) ? "Leave it" : "Put it in the bag"}</button>`;
}
/* again draws it once more after a tap. done gets who, and what goes in the bag */
function giveTaps(n, again, done) {
  $$("[data-whom]", n).forEach(b => b.onclick = () => { giveTo = b.dataset.whom; giveOff = ""; SND.play("tap"); again("g" + giveTo); });
  $$("[data-off]", n).forEach(b => b.onclick = () => { giveOff = b.dataset.off; SND.play("tap"); again("o" + giveOff); });
  $$("[data-to]", n).forEach(b => b.onclick = () => { const who = b.dataset.to, p = s.party.find(q => q.id === who), off = p && fullUp(p) ? (loose(p).includes(giveOff) ? giveOff : loose(p)[0]) : ""; giveTo = giveOff = ""; done(who, off); });
}
function giveSheet(x, key) {
  const n = sheet(`<h2>Who carries it?</h2>${givers(x)}`, "Who carries it?"); if (key) { const b = $(`[data-key="${key}"]`, n); if (b) b.focus({ preventScroll: true }); }
  giveTaps(n, key => { n.remove(); giveSheet(x, key); }, (who, off) => { if (who) AS.equip(s, x, who, off); SND.play("swap"); n.remove(); const y = window.scrollY; draw(); window.scrollTo(0, y); });
}
/* somebody explains a room, the first time */
const tip1 = (who, t) => `<div class="tip1"><span>${ART.svg(who)}</span><p><b>${nm(who)}:</b> ${t}</p></div>`;
/* ---------- a room with four spots: whoever stands in place 1 does the first thing, and so on ---------- */
const plateOf = k => k === "supper" ? "table" : k;
const gets = (id, [k, n]) => { const pm = (n > 0 ? "+" : "−") + Math.abs(n), p = s.party.find(q => q.id === id), q = p && AS.kitOf(p).find(x => !p.skills.includes(x)), all = x => `<span class="allof">${x}<small>all</small></span>`; return `<span class="one1">${({ hp: () => bit("heart", pm, "health", n < 0), cure: () => bit("wound", "✓", "wounds heal") + "<small>wounds heal</small>", coins: () => n < 0 ? bit("purse", pm, "coins", 1) : coins("+" + n), candle: () => bit("candle", pm, "candle", n < 0), wax: () => bit("candle", "max +" + n, "candle holds more") + `<small>${PERMG}</small>`, bottle: () => bit("bottle", "+1", "a bottle"), hone: () => bit("up", "", "one skill gets better") + "<small>a skill</small>", learn: () => q ? `<span class="bit good">${ART.icon(q, 0)}</span><small>${SK[q].name}</small>` : bit("up", "", "one skill gets better") + "<small>a skill</small>", wound: () => bit("wound", "", "a wound", 1) + "<small>a wound</small>", max: () => bit("heart", "max " + pm, "health", n < 0) + `<small>${n < 0 ? PERM : PERMG}</small>`, feather: () => all(bit("shield", "+4", "guard for everyone, next fight")) + "<small>next fight</small>", map: () => bit("map", "", "shows the whole floor, and any room is open next"), allhp: () => all(bit("heart", pm, "health for everyone", n < 0)) })[k]()}</span>`; };
/* the health somebody would have after this spot, out of the most they can have. A spot that hides what it does only says where they are now */
let taleAfter = null;
const hpThen = (p, o) => { const q = !o.hide && taleAfter && taleAfter.party.find(x => x.id === p.id), h = gl("heart", "health"); return !q || q.hp === p.hp && q.max === p.max ? `<b>${p.hp}/${p.max}</b>${h}` : `${p.hp} → <b>${q.hp}/${q.max}</b>${h}`; };
const wasted = (p, o) => { const q = !o.hide && taleAfter && p && taleAfter.party.find(x => x.id === p.id); if (!q) return ""; const n = o.x.reduce((a, [k, v]) => a + (k === "hp" && v > 0 ? v : 0), 0), over = p.hp + n - q.max; return n && over > 0 ? `<span class="waste">${over >= n ? "All" : over} wasted</span>` : ""; };
function drawTale() {
  const T = AS.TALES[s.tale.k], S = AS.spots(s), C = AS.chairs(s); taleAfter = AS.clone(s); AS.stay(taleAfter);
  const row = S.map((o, i) => { const p = s.party[i], fx = o.hide ? `${bit("bottle", "+1", "a bottle")}${bit("heart", "+4", "health")}<small>or</small>${bit("heart", "−3", "health", 1)}${bit("wound", "", "a wound", 1)}<small>a wound</small>` : o.x.map(x => gets(p && p.id, x)).join(""), say = `<span class="does"><i>${i + 1}</i> ${p ? `<b>${nm(p.id)}</b> ` : ""}${p ? o.t : `Nobody ${o.t}`}</span>${o.says ? `<span class="small">It says: "${o.says}"</span>` : ""}<span class="fxs">${fx}${wasted(p, o)}</span>${o.good ? `<span class="knack">★ ${o.why}</span>` : o.could ? `<span class="knack"><span class="mini" title="${nm(o.could.id)}">${ART.svg(o.could.id)}</span><span class="sr">${nm(o.could.id)} would get </span>${o.could.x.map(x => gets(o.could.id, x)).join("")}</span>` : ""}`; return p ? `<button class="stand1${sel === p.id ? " sel" : ""}" data-p="${p.id}" aria-pressed="${sel === p.id}"><span class="pic">${ART.dressed(p)}<span class="small two1">${hpThen(p, o)}</span></span><span class="txt">${say}</span></button>` : `<div class="stand1 none"><span class="pic"></span><span class="txt">${say}</span></div>`; }).join("");
  page(T.name, T.say, [], { nocamp: 1, room: 1, cls: "", art: `<div class="night plateau">${ART.plate(plateOf(s.tale.k))}</div>`, top: `${s.starter && !s.moved ? tip1("cooper", "Where you stand decides what you get. Tap two of us to swap.") : ""}<p class="small swap">${sel ? `Now tap who to swap ${nm(sel)} with.` : "Tap two to swap."} <span>${wax()} ${coins()}</span></p><div class="stands${s.starter && !s.moved ? " teach1" : ""}">${row}</div>`,
    foot: `${s.starter && s.moved ? tip1("cooper", "You can swap on the map too.") : ""}${C.length ? `<div class="opt still"><b>There's an empty chair</b><span>Someone you've met can join you.</span><p class="row lay">${C.map(k => `<button class="btn ghost" data-join="${k}">${full(k)}, ${PEOPLE[k].job}</button>`).join("")}</p></div>` : ""}<p class="row" style="margin:14px 0"><button class="btn" id="stay">Go ahead</button><button class="btn ghost" id="pass">Walk past</button></p>`, pick() {} });
  $("#stay").onclick = () => { sel = null; AS.stay(s); draw(); window.scrollTo(0, 0); }; $("#pass").onclick = () => { sel = null; AS.pass(s); undo = []; told = ""; msg = ""; draw(); window.scrollTo(0, 0); };
  $$("[data-join]").forEach(b => b.onclick = () => { AS.join(s, b.dataset.join); sel = null; const y = window.scrollY; draw(); window.scrollTo(0, y); });
}

/* ---------- the crew: who you've met, and a closer look at each ---------- */
/* Tab stays inside a pop-up. Escape shuts it, if it can be left without choosing */
document.addEventListener("keydown", e => {
  const n = [...document.querySelectorAll(".sheet")].pop(); if (!n || e.key !== "Tab" && e.key !== "Escape") return; const L = [...n.querySelectorAll("button,a[href],input,textarea,summary,[tabindex='0']")].filter(x => !x.disabled && x.getClientRects().length);
  if (e.key === "Tab") { const i = L.indexOf(document.activeElement); if (!L.length) return; if (i < 0 || (e.shiftKey ? i === 0 : i === L.length - 1)) { e.preventDefault(); L[e.shiftKey ? L.length - 1 : 0].focus(); } return; }
  const out = n.querySelector("[data-shut]") || L.find(x => /^(Close|Leave it|Leave it for now|Got it|Back|Back to the shelf|Put it back|Not now|Keep playing|Cancel)$/.test(x.textContent.trim())); if (!out) return; e.preventDefault(); e.stopImmediatePropagation(); const back = n.back; out.click(); if (back && back.isConnected && !document.querySelector(".sheet")) back.focus({ preventScroll: true });
}, true);
function sheet(html, label) { const n = document.createElement("div"); n.className = "sheet"; n.back = document.activeElement; n.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${label}">${html}</div>`; box.appendChild(n); const b = $("button", n); if (b) b.focus({ preventScroll: true }); return n; }
/* ---------- each rule, acted out by the animals ----------
   us and foe say who stands where. Each step then changes something: a place, a number, a star. The numbers are the game's own */
const SCENES = {
  corks: { t: "Corks", say: "1 for each fight won, 3 for an angel. 6 buy a crate with something new to find on later runs.", html: () => `<span class="ck2">${[...Array(6)].map((_, i) => `<i style="animation-delay:${i * .3}s">${gl("cork")}</i>`).join("")}</span><i class="to" aria-hidden="true"></i><span class="ck3">${ART.crate(1)}</span><i class="to" aria-hidden="true"></i><span class="ck4">${["spindle", "horn", "mirror"].map(k => ART.item(k)).join("")}</span>` },
  places: { t: "Places", say: "Where an enemy stands decides what it does.", us: { cooper: 1, auditor: 2 }, foe: { hound: 1 }, steps: [{ ar: [1, 2, 5], ms: 1500 }, { foe: { hound: 3 }, tag: ["hound", "can't bite"], ms: 1500 }, { foe: { hound: 2 }, tag: ["hound", "runs forward"], ms: 1300 }, { ar: [2, 1, 5], ms: 1300 }] },
  push: { t: "Push", say: "Push it back and it can't bite.", us: { cooper: 1, nun: 2 }, foe: { hound: 2, corkling: 3 }, steps: [{ ar: [2, 1, 5], ms: 1500 }, { go: "cooper", pop: ["hound", "−4"], foe: { hound: 3, corkling: 2 }, ms: 1900 }] },
  swap: { t: "Swap", say: "One free swap a round.", us: { cooper: 1, auditor: 2 }, foe: { hound: 1 }, steps: [{ ar: [1, 2, 5], ms: 1500 }, { us: { cooper: 2, auditor: 1 }, ar: [1, 2, 5], ms: 1300 }, { go: "hound", pop: ["cooper", "−5"], ms: 1300 }] },
  cask: { t: "Casks", say: "A finished enemy leaves a cask that holds its place.", us: { auditor: 2 }, foe: { corkling: 1, hound: 2, cask: 1 }, hide: ["cask"], steps: [{ ms: 700 }, { go: "auditor", pop: ["corkling", "−8"], hide: ["corkling"], ms: 2000 }] },
  wine: { t: "What they leave", say: "A drop means it carries wine. Share it before its neighbor drinks it.", us: { auditor: 2, cooper: 1 }, foe: { hound: 1, corkling: 2, cred: 1 }, hide: ["cred"], steps: [{ go: "auditor", pop: ["hound", "−8"], hide: ["hound"], ms: 1500 }, { go: "corkling", pop: ["corkling", "+6", "ok"], tag: ["cred", "gone"], hide: ["hound"], ms: 1700 }, { hide: ["hound"], ms: 700 }, { go: "cooper", pop: ["cooper", "+2", "ok"], tag: ["auditor", "+2"], hide: ["hound"], ms: 1900 }] },
  home: { t: "Home", say: "A star shows the one place where an animal gets a bonus.", us: { nun: 3, auditor: 2 }, foe: { hound: 1 }, steps: [{ go: "auditor", pop: ["hound", "−4"], ms: 1500 }, { us: { auditor: 3, nun: 2 }, star: 3, ms: 1100 }, { go: "auditor", star: 3, pop: ["hound", "−6"], ms: 1700 }] },
  still: { t: "Standing still", say: "Some attacks do more if you stood still.", us: { cooper: 1, auditor: 2 }, foe: { hound: 1 }, steps: [{ ar: [1, 1, 5], ms: 1200 }, { go: "hound", pop: ["cooper", "−8"], ms: 1500 }, { us: { cooper: 2, auditor: 1 }, ar: [1, 1, 5], ms: 1200 }, { go: "hound", pop: ["auditor", "−5"], ms: 1500 }] },
  kick: { t: "Pushed back", say: "Some attacks push you back 1.", us: { thief: 1, nun: 2 }, foe: { hollow: 1 }, steps: [{ ar: [1, 1, 7], ms: 1300 }, { go: "hollow", pop: ["thief", "−7"], us: { thief: 2, nun: 1 }, ms: 1900 }] },
  thirst: { t: "Thirst", say: "Enemies you don't hurt hit harder every round.", us: { cooper: 1, ratter: 2 }, foe: { hound: 1, corkling: 2 }, steps: [{ ar: [1, 1, 5], ms: 1100 }, { go: "ratter", pop: ["corkling", "−3"], ms: 1000 }, { ar: [1, 1, 6], tag: ["hound", "thirst 1"], ms: 1300 }, { ar: [1, 1, 7], tag: ["hound", "thirst 2"], ms: 1700 }] },
  light: { t: "The candle", say: "Bright: you hit harder. Dim: enemies do.", us: { nun: 1, auditor: 2 }, foe: { hound: 1 }, wax: 8, steps: [{ go: "auditor", wax: 8, pop: ["hound", "−5"], ms: 1700 }, { wax: 2, ar: [1, 1, 6], ms: 1200 }, { wax: 2, go: "hound", pop: ["nun", "−6"], ms: 1600 }] },
  wound: { t: "Wounds", say: "Lose 6 or more in one round and you get a wound.", us: { cooper: 1 }, foe: { hollow: 1 }, hp: { cooper: [1, 0] }, steps: [{ hp: { cooper: [1, 0] }, ar: [1, 1, 7], ms: 1100 }, { go: "hollow", pop: ["cooper", "−7"], hp: { cooper: [.55, .13] }, tag: ["cooper", "wounded"], ms: 1500 }, { hp: { cooper: [.87, .13] }, tag: ["cooper", "wounded"], pop: ["cooper", "+5", "ok"], ms: 1800 }] },
  save: { t: "Saving someone", say: "A face on the map is someone locked in a cask. You get 3 rounds to break it.", us: { auditor: 1, cooper: 2 }, foe: { corkling: 1, hound: 2, lock: 3 }, steps: [{ ms: 800 }, { go: "auditor", pop: ["lock", "−8"], ms: 1100 }, { go: "cooper", pop: ["lock", "−6"], hide: ["lock"], ms: 1900 }] },
  age: { t: "Aging", say: "Some wines get stronger as you win fights, until they oxidize.", html: () => ages("oak", 1, 0) }
};
function scene(id) {
  const C = SCENES[id]; if (C.html) return `<div class="stg ${id === "corks" ? "corks1" : "aged1"}" data-scene="${id}" role="img" aria-label="${C.say}">${C.html()}</div>`; const one = (k, col, side) => `<span class="ac ${side}" data-a="${k}" style="left:${(col - 1) * 25}%"><span class="ap">${ART.svg(k)}</span>${C.hp && C.hp[k] ? '<span class="abar"><i></i><u></u></span>' : ""}<em></em></span>`;
  return `<div class="stg" data-scene="${id}" role="img" aria-label="${C.say}">${C.wax ? `<span class="swax">${CANDLE}<b>${C.wax}</b></span>` : ""}${Object.entries(C.foe).map(([k, c]) => one(k, c, "th")).join("")}<svg class="sar" viewBox="0 0 400 34" preserveAspectRatio="none" aria-hidden="true"><path/></svg><i class="shead" style="display:none"></i><b class="snum"></b><div class="tls">${[1, 2, 3, 4].map(n => `<i><b>★</b>${n}</i>`).join("")}</div>${Object.entries(C.us).map(([k, c]) => one(k, c, "us")).join("")}</div>`;
}
function playScene(e) {
  if (SCENES[e.dataset.scene].html) return; const C = SCENES[e.dataset.scene], calm = still() || !Element.prototype.animate, act = k => $(`[data-a="${k}"]`, e); let n = 0;
  const show = f => {
    Object.entries(Object.assign({}, f.us, f.foe)).forEach(([k, c]) => { act(k).style.left = (c - 1) * 25 + "%"; }); $$("em", e).forEach(x => { x.textContent = ""; }); if (f.tag) $("em", act(f.tag[0])).textContent = f.tag[1];
    if (f.hide) $$(".ac", e).forEach(x => x.classList.toggle("off", f.hide.includes(x.dataset.a))); $$(".tls i", e).forEach((x, i) => { x.classList.toggle("st", f.star === i + 1); x.classList.toggle("hot", !!f.ar && f.ar[1] === i + 1); });
    const a = f.ar, P = $(".sar path", e), N = $(".snum", e); { const x0 = a ? a[0] * 25 - 12.5 : 0, x1 = a ? a[1] * 25 - 12.5 : 0; P.setAttribute("d", a ? `M${x0 * 4} 0L${x1 * 4} 22` : ""); $(".shead", e).style.cssText = a ? `left:${x1}%` : "display:none"; } N.innerHTML = a ? `<span>${a[2]}</span>` : ""; if (a) N.style.left = (a[0] + a[1]) * 12.5 - 25 + "%";
    if (f.wax) { $(".swax b", e).textContent = f.wax; e.classList.toggle("dark1", f.wax < 4); } if (f.hp) Object.entries(f.hp).forEach(([k, [v, w]]) => { $(".abar i", act(k)).style.width = v * 100 + "%"; $(".abar u", act(k)).style.width = w * 100 + "%"; });
    if (f.pop) { if (calm) $("em", act(f.pop[0])).textContent = f.pop[1]; else float(act(f.pop[0]), f.pop[1], f.pop[2] || "", 160); }
    if (f.go && !calm) $(".ap", act(f.go)).animate([{ transform: "none" }, { transform: `translateY(${act(f.go).classList.contains("us") ? -14 : 14}px) scale(1.08)` }, { transform: "none" }], { duration: 380, easing: "ease-out" });
  };
  const reset = () => { $$(".fl", e).forEach(x => x.remove()); show({ us: C.us, foe: C.foe, hide: C.hide || [], wax: C.wax, hp: C.hp }); };
  if (calm) { reset(); C.steps.forEach(show); return; }
  const tick = () => { if (!e.isConnected) return; if (!e.offsetParent && e.getClientRects().length === 0) return void setTimeout(tick, 900); if (n === 0) reset(); const f = C.steps[n]; setTimeout(() => e.isConnected && show(f), n ? 0 : 450); n = (n + 1) % C.steps.length; setTimeout(tick, f.ms + (n === 1 || C.steps.length === 1 ? 450 : 0) + (n === 0 ? 700 : 0)); };
  tick();
}
const playScenes = root => $$(".stg", root).forEach(e => { if (!e.dataset.on) { e.dataset.on = 1; playScene(e); } });
/* switch the next rule on as a fight begins, and remember to show it */
function bringIn() {
  if (s.phase !== "fight" || !s.known) return; if (!s.fights && !s.known.length) return; const k = AS.nextRule(s); if (!k) return;
  AS.learn(s, k); seen.rules = [...new Set((seen.rules || []).concat(k))]; write(SEEN, seen); s.teach = k;
}
/* a scene somebody sees once, the first time it matters */
const popOk = () => { const L = s && s.pops || []; return !s || (s.guide || L.length < 4) && !L.includes(s.fights || 0); }, popped1 = () => { if (s) s.pops = (s.pops || []).concat(s.fights || 0); };
function once(k) { if (seen["s-" + k] || $(".sheet") || !popOk()) return; popped1(); const n = sheet(`<h2>${SCENES[k].t}</h2>${scene(k)}<p class="scap">${SCENES[k].say}</p><button class="btn" id="gotit">Got it</button>`, SCENES[k].t); playScenes(n); $("#gotit").onclick = () => { seen["s-" + k] = 1; write(SEEN, seen); n.remove(); }; }
function lessonDue(fc) {
  if ($(".sheet")) return;
  /* a new rule always gets its picture. The rest wait their turn: one in a fight, four in a run, so a first cellar isn't all reading */
  let k = s.teach; if (!k && popOk()) { if (!seen["s-wine"] && s.fight.foes.some(f => f.wine)) k = "wine"; else if (!seen["s-places"]) k = "places"; } if (!k || !SCENES[k]) return; popped1();
  const n = sheet(`<h2>${SCENES[k].t}</h2>${scene(k)}<p class="scap">${SCENES[k].say}</p><button class="btn" id="gotit">Got it</button>`, SCENES[k].t); playScenes(n);
  $("#gotit").onclick = () => { delete s.teach; seen["s-" + k] = 1; write(SEEN, seen); save(); n.remove(); };
}
const NOLABEL = '<svg class="flask" viewBox="0 0 44 126" aria-hidden="true"><path d="M17 4H27V40Q38 50 38 64V118Q38 123 33 123H11Q6 123 6 118V64Q6 50 17 40Z" fill="#3c4433" stroke="#231a15" stroke-width="2.4"/><path d="M16 3H28V22H16Z" fill="#7a6a4a" stroke="#231a15" stroke-width="2"/><path d="M12 66V112" stroke="#6f7a5e" stroke-width="3" fill="none"/></svg>';
/* somebody has got good enough at something to choose what they're for */
const pathLine = p => { const P = AS.pathOf(p); return P ? `<b>${P.name}.</b> ${SK[P.skill].name}: ${P.does[0].toLowerCase() + P.does.slice(1)}. ${AS.ruleOf(p)}.` : ""; };
function forkCard() {
  if (!s || busy || $(".sheet") || s.pop || s.freed || partNow() > (s.part || 0)) return; const p = AS.forks(s); if (!p) return; const L = AS.PATHS[p.id];
  const n = sheet(`<h2>${nm(p.id)} picks a path</h2><p class="small">It lasts for the run.</p><div class="forks">${L.map((P, i) => `<button class="opt" data-path="${i}"><b class="pname">${P.name}</b><span class="evo"><span>${ART.dressed({ id: p.id, path: P.k, items: p.items })}</span><i class="to" aria-hidden="true"></i><span class="${knows(P.k) ? "" : "dim1"}" role="img" aria-label="${knows(P.k) ? "How it looks when it has grown" : "You haven't seen this one yet"}">${ART.dressed({ id: p.id, path: P.k, big: 1 })}</span></span><span class="pk">${ART.icon(P.skill, p.due ? Math.min(2, AS.lvl(p, P.skill) + 1) : AS.lvl(p, P.skill))}<span><b>${SK[P.skill].name}${"+".repeat(p.due ? Math.min(2, AS.lvl(p, P.skill) + 1) : AS.lvl(p, P.skill))}</b>${!p.skills.includes(P.skill) ? ' <span class="tag2">New</span>' : ""}<br>${bentSay(p, P)}.</span></span><span>${P.say}.</span>${pathKit(p, P)}</button>`).join("")}</div>`, `${nm(p.id)} picks a path`); n.classList.add("wide2"); $$(".mn", n).forEach(playMini);
  $$("[data-path]", n).forEach(b => b.onclick = () => { AS.choose(s, +b.dataset.path); SND.play("coin"); n.remove(); const y = window.scrollY; draw(); window.scrollTo(0, y); });
}
/* a path's own skill in full, with what the path adds in gold */
const bentSay = (p, P) => gold(SK[P.skill].say(AS.power(p, P.skill)), AS.says(Object.assign({}, p, { path: P.k }), P.skill));
/* what a path teaches and what it closes off */
const pathKit = (p, P) => { const have = k => p.skills.includes(k), all = PEOPLE[p.id].kit, shut = AS.shutBy(p.id, P), moved = shut.reduce((a, k) => a + AS.lvl(p, k), 0), one = (k, c) => `<span class="ks ${c}">${ART.icon(k, AS.lvl(p, k))}<span>${SK[k].name}${c === "new" ? '<b class="tag2">New</b>' : ""}</span></span>`;
  return `<span class="kits2"><small>${nm(p.id)}'s skills from now on</small><span class="ksr">${all.filter(k => !shut.includes(k)).map(k => one(k, have(k) ? "" : "new")).join("")}</span><small><b class="perm">Closed off: ${shut.map(k => SK[k].name).join(" and ")}.</b>${moved ? ` ${moved === 1 ? "The improvement there moves" : "The improvements there move"} to a skill above.` : ""}</small></span>`; };
/* the grown forms you've seen stay in the animal's book */
const knows = k => (seen.forms || []).includes(k);
function growCard() {
  if (!s || busy || $(".sheet") || s.pop || s.freed || partNow() > (s.part || 0) || AS.forks(s)) return; const p = AS.buds(s); if (!p) return; const P = AS.pathOf(p), now = Object.assign({}, p, { big: 1 });
  const n = sheet(`<h2 style="text-align:center">${nm(p.id)} has grown</h2><div class="grown short"><span class="g0">${ART.dressed(p)}</span><span class="g1">${ART.dressed(now)}</span></div><p class="scap"><b>${P.name}.</b> ${gold(P.say, P.more)}.</p><div class="learnt"><span class="get">${ART.icon(P.ult, 0)}<b>${SK[P.ult].name}</b><span class="tag2">New</span></span><p>${SK[P.ult].say(0)}.</p>${stage2(p.id, P.ult, 0)}</div>${solved().includes(P.k) || knows(P.k) || !PUZZLES[P.k] ? "" : `<p class="scap">There's a new puzzle for ${nm(p.id)} on the title page.</p>`}<button class="btn" id="hi">Go on</button>`, `${nm(p.id)} has grown`);
  if (!still() && Element.prototype.animate) {
    const a = $(".g0", n), b = $(".g1", n), on = "brightness(0) drop-shadow(0 0 0 #e9b04a)", T = 2400; b.style.opacity = 0; SND.play("ward");
    /* old and new trade places as shadows a few times. Slow on purpose: more than three flashes a second can hurt people */
    const cut = [0, .28, .52, .72, .88], F = who => [{ opacity: who ? 0 : 1, filter: who ? on : "none", offset: 0 }].concat(cut.slice(1).flatMap((t, i) => [{ opacity: (i % 2 ? 1 : 0) === who ? 0 : 1, filter: on, offset: t }, { opacity: (i % 2 ? 1 : 0) === who ? 0 : 1, filter: on, offset: t + .1 }]), [{ opacity: who, filter: who ? "brightness(1.5) drop-shadow(0 0 16px #e9b04a)" : on, offset: 1 }]);
    a.animate(F(0), { duration: T, fill: "forwards" }); b.animate(F(1), { duration: T, fill: "forwards" }).onfinish = () => { if (!b.isConnected) return; b.style.opacity = 1; b.getAnimations().forEach(x => x.cancel()); b.animate([{ transform: "scale(1.12)", filter: "brightness(1.6) drop-shadow(0 0 18px #e9b04a)" }, { transform: "none", filter: "none" }], { duration: 700, easing: "ease-out" }); SND.play("glass"); };
  } else $(".g0", n).style.display = "none"; playStages(n);
  /* it only counts once you've seen it, so a page that's closed halfway shows it again */
  $("#hi").onclick = () => { s.grew = (s.grew || []).concat(p.id); AS.grow(s); hush = 1; if (!knows(P.k)) { seen.forms = (seen.forms || []).concat(P.k); write(SEEN, seen); } n.remove(); const y = window.scrollY; draw(); window.scrollTo(0, y); };
}
/* the bottle with no label, once you've paid for it */
function popCard() {
  if (!s || !s.pop || busy || $(".sheet")) return; const b = s.pop.b, done = d => { AS.popped(s, d); SND.play(d ? "swap" : "coin"); n.remove(); const y = window.scrollY; draw(); window.scrollTo(0, y); };
  const n = sheet(b ? `<h2>${BOTTLES[b].name}</h2><div class="big2">${WINES.draw(b, 0)}</div><p class="scap">You wipe off the dust, and it's a good one.</p>${AS.KEEP[b] ? inWords(b, 1, 0) : `<p>${BOTTLES[b].say}.</p>`}<p class="row"><button class="btn" data-pop="0">Open it</button>${AS.canLay(s, b) ? '<button class="btn ghost" data-pop="1">Lay it down</button>' : ""}</p>` : `<h2>It's corked</h2><div class="big2"><span class="flask1 dx">${NOLABEL}</span></div><p class="scap">It smells of wet cardboard. You pour it down the drain.</p><button class="btn" data-pop="0">Never mind</button>`, b ? BOTTLES[b].name : "It's corked"); if (!b) SND.play("glass");
  $$("[data-pop]", n).forEach(x => x.onclick = () => done(x.dataset.pop === "1"));
}
/* somebody has been let out of a cask */
function savedCard() {
  if (!s || !s.freed || busy || s.phase === "fight" || $(".sheet")) return; const k = s.freed, d = PEOPLE[k], here1 = s.party.some(p => p.id === k); if (!met.has(k)) meet(k); if (!(s.friends || []).includes(k)) s.friends = (s.friends || []).concat(k); SND.play("coin"); setTimeout(() => SND.call(k), 420);
  const n = sheet(`<h2 style="text-align:center">You ${k === AS.BEYOND.coins ? "caught" : "saved"} ${full(k)}</h2><div class="big1 out1"><span>${ART.svg(k)}</span>${k === AS.BEYOND.coins ? "" : `<i aria-hidden="true">${ART.svg("cask")}</i>`}</div><p class="scap">${s.starter ? HELLO[k] : k === AS.BEYOND.coins ? `You got your ${s.nicked || AS.THEFT} coins back. ${here1 ? "She takes the empty place in your line." : "She can come on your next run."}` : here1 ? `${d.name} takes the empty place in your line.` : `${d.name} is safe, and can come on your next run.`}</p><div class="pair1">${d.kit.slice(0, AS.START).map(x => `<div><span class="newsk">${ART.icon(x, 0)}<b>${SK[x].name}</b></span>${duel(k, x, 0, 0)}</div>`).join("")}</div><button class="btn" id="hi">${here1 ? "Come with us" : `See you later, ${d.name}`}</button>`, k === AS.BEYOND.coins ? `You caught ${d.name}` : `You saved ${d.name}`); n.classList.add("saved1"); demo(n);
  if (!still() && Element.prototype.animate) $(".out1 span", n).animate([{ filter: "brightness(0)", transform: "translateY(30px) scale(.8)" }, { filter: "none", transform: "none" }], { duration: 900, easing: "ease-out" });
  $("#hi").onclick = () => { delete s.freed; n.remove(); draw(); };
}
/* Wanda is in your coins: fight her for them, or let her go this time */
function robCard() {
  if (!s || busy || s.phase === "fight" || $(".sheet") || partNow() > (s.part || 0)) return;
  if (s.fled) { const c = s.fled, n = sheet(`<h2 style="text-align:center">Wanda got away</h2><div class="big1"><span>${ART.svg("thief")}</span></div><p class="scap">She took ${c} coins. She'll be back when you carry ${AS.PLENTY} again.</p><button class="btn" id="fled1">Go on</button>`, "Wanda got away"); $("#fled1").onclick = () => { delete s.fled; save(); n.remove(); draw(); }; return; }
  if (!AS.robbed(s)) return; SND.call("thief");
  const n = sheet(`<h2 style="text-align:center">${full("thief")} is taking your coins</h2><div class="big1"><span>${ART.svg("thief")}</span></div><p class="scap">She has ${AS.THEFT} already. Beat her within ${AS.CATCH} rounds to get them back, and she'll join you.</p><p class="row" style="justify-content:center"><button class="btn" id="rob1">Fight her</button><button class="btn ghost" id="rob0">Let her take ${AS.THEFT} coins</button></p>`, "Wanda is taking your coins");
  $("#rob1").onclick = () => { AS.rob(s, 1); sel = null; undo = []; save(); n.remove(); draw(); window.scrollTo(0, 0); }; $("#rob0").onclick = () => { AS.rob(s, 0); save(); n.remove(); draw(); };
}
function book(k) {
  let on = PEOPLE[k].kit[0], lv = 0; const d = PEOPLE[k], n = sheet("", d.name), D = $("[role=dialog]", n);
  const fill = () => {
    
    D.innerHTML = `<h2>${full(k)}</h2><p>${d.job[0].toUpperCase() + d.job.slice(1)}. ${d.hp} health. ${d.say}</p>${friendLine(k)}${AS.PATHS[k] ? `<div class="tree"><figure>${ART.svg(k)}<figcaption>${d.name}</figcaption></figure><div>${AS.PATHS[k].map(P => `<div class="line1"><figure>${ART.dressed({ id: k, path: P.k })}</figure><i class="to" aria-hidden="true"></i><figure class="${knows(P.k) ? "" : "dim1"}">${ART.dressed({ id: k, path: P.k, big: 1 })}</figure><p><b>${P.name}.</b> ${SK[P.skill].name}: ${P.does[0].toLowerCase() + P.does.slice(1)}. ${P.say}. <b>Its own skills:</b> ${P.own.map(x => SK[x].name).join(" and ")}.${knows(P.k) ? ` <b>Grown:</b> ${P.more[0].toLowerCase() + P.more.slice(1)}. <b>${SK[P.ult].name}:</b> ${SK[P.ult].say(0)[0].toLowerCase() + SK[P.ult].say(0).slice(1)}.` : ""}</p></div>`).join("")}</div></div><p class="small">Picks a path at the first improvement and grows at the third.${AS.PATHS[k].every(P => knows(P.k)) ? "" : ""}</p>` : ""}
      <ul class="shelf kitlist">${d.kit.map((x, i) => `<li class="${on === x ? "open1" : ""}"><button class="see" data-see="${x}" aria-expanded="${on === x}">${ART.icon(x, on === x ? lv : 0)}</button><span><b>${SK[x].name}${on === x ? "+".repeat(lv) : ""}</b>${i > 2 ? ' <span class="tag2" style="margin:0">Learned later</span>' : ""}<br>${on === x && lv ? gold(SK[x].say(lv - 1), SK[x].say(lv)) + skillInfo(x, lv).slice(SK[x].say(lv).length) : skillInfo(x, on === x ? lv : 0)}</span>${on === x ? `<span class="demo1"><span class="lv" role="group" aria-label="Improve it">${["As it starts", "Improved once", "Improved twice"].map((w, z) => `<button data-l="${z}" aria-pressed="${lv === z}">${w}</button>`).join("")}</span>${lv ? versus(k, x, lv - 1) : duel(k, x, 0, 0)}</span>` : ""}</li>`).join("")}</ul><p class="small">Tap a skill to watch it.</p><button class="btn" id="shut">Close</button>`;
    $("#shut").onclick = () => n.remove(); $$("[data-see]", D).forEach(b => b.onclick = () => { const y = D.scrollTop; on = b.dataset.see; lv = 0; fill(); D.scrollTop = y; const q = $(`[data-see="${on}"]`, D); if (q) q.focus({ preventScroll: true }); }); $$("[data-l]", D).forEach(b => b.onclick = () => { const y = D.scrollTop; lv = +b.dataset.l; fill(); D.scrollTop = y; const q = $(`[data-l="${lv}"]`, D); if (q) q.focus({ preventScroll: true }); });
    demo(D);
  };
  n.onclick = e => { if (e.target === n) n.remove(); }; fill();
}
/* ---------- the cellar book: pick a bottle up, turn it round, read what it is ---------- */
function pickUp() { kitTaps(); corkTap(); if ($("#back1")) $("#back1").onclick = () => goBack(); $$("#play [data-lie]").forEach(b => b.onclick = () => openSheet(+b.dataset.lie)); $$("#play [data-fold]").forEach(d => d.ontoggle = () => { if (d.open) { openBag = d.dataset.fold; $$("#play [data-fold]").forEach(x => { if (x !== d) x.open = false; }); } else if (openBag === d.dataset.fold) openBag = ""; }); $$("#play [data-wine]").forEach(b => { if (!b.closest(".sheet")) b.onclick = () => cellar(b.dataset.wine); }); if ($("#cellarb")) $("#cellarb").onclick = () => cellar(); }
function cellar(first) {
  keepWine(); keepBook(); let tabAt = "wines", at = first || null, turned = 0; const n = sheet("", "Cellar book"), D = $("[role=dialog]", n), direct = !!first; D.classList.add("wide"); const shut = () => n.remove(), was = document.activeElement;
  const pips = x => { const i = { None: 0, Dry: 1, Low: 1, Light: 1, Medium: 2, High: 3, Full: 3, Sweet: 3 }[x]; return `<span class="pips" aria-hidden="true">${[1, 2, 3].map(z => `<i class="${z <= i ? "on1" : ""}"></i>`).join("")}</span>${x}`; };
  const list = () => {
    const mine = s && !s.lesson ? s.bottles.concat(AS.racked(s).map(x => x.b)) : [];
    if (tabAt !== "wines") return more(); D.innerHTML = `<h2>Cellar book</h2>${tabs()}${mine.length ? `<h3 class="shelfh">On this run</h3><div class="rack">${mine.map(onShelf).join("")}</div>` : ""}<h3 class="shelfh">Wines you've found: ${opened.size} of ${Object.keys(WINES.all).length}</h3>${Object.values(CELLARS).map(C => `<h3 class="shelfh">${C.land}: ${C.wines.filter(b => opened.has(b)).length} of ${C.wines.length}</h3><div class="rack all">${C.wines.map(b => opened.has(b) ? onShelf(b) : `<div class="bott unknown">${WINES.draw(b, 0, "flask")}<span>Not found yet</span></div>`).join("")}</div>`).join("")}<button class="btn" id="shut">Close</button>`;
    $("#shut").onclick = shut; $$("[data-wine]", D).forEach(b => b.onclick = () => { at = b.dataset.wine; turned = 0; one(); }); turnTo();
  };
  /* the other three parts: creatures, skills, things. A shadow stands for whatever you haven't come across */
  const TABS = { wines: "Wines", animals: "Animals", foes: "Enemies", skills: "Skills", things: "Things" }, tabs = () => `<div class="tabs3" role="tablist">${Object.keys(TABS).map(k => `<button role="tab" data-part="${k}" aria-selected="${k === tabAt}" class="${k === tabAt ? "on1" : ""}">${TABS[k]}</button>`).join("")}</div>`, turnTo = () => $$("[data-part]", D).forEach(b => b.onclick = () => { tabAt = b.dataset.part; at = null; SND.play("page"); list(); D.scrollTop = 0; });
  const cell = (k, art, name, got) => got ? `<button class="bcell" data-e="${k}"><span class="bart">${art}</span><span>${name}</span></button>` : `<div class="bcell no1"><span class="bart" aria-hidden="true">${art}</span><span>${name === "" ? "" : "Not seen yet"}</span></div>`;
  const group = (t, L, got, f, under) => `<h3 class="shelfh">${t}: ${L.filter(got).length} of ${L.length}</h3>${under || ""}<div class="bgrid">${L.map(f).join("")}</div>`;
  const more = () => {
    const had = new Set(seen[tabAt] || []); let h = "";
    if (tabAt === "foes") { const all = Object.keys(FOES).filter(k => !["cask", "lock"].includes(k) && !FOES[k].of), got = k => had.has(k) || !!seen["f-" + k], G = {}, home = k => Object.keys(CELLARS).find(c => (CELLARS[c].folk || []).includes(k)); all.forEach(k => { const t = FOES[k].angel ? "Angels" : FOES[k].boss ? "Guardians" : home(k) ? CELLARS[home(k)].land : "In every country"; (G[t] = G[t] || []).push(k); });
      const order = Object.keys(G).sort((a, b) => ["In every country", "Guardians", "Angels"].indexOf(a) * (a === "In every country" ? -9 : 1) - ["In every country", "Guardians", "Angels"].indexOf(b) * (b === "In every country" ? -9 : 1)); const first = order.filter(t => t === "In every country"), last = order.filter(t => t === "Guardians" || t === "Angels"), mid = order.filter(t => !first.includes(t) && !last.includes(t));
      const land = t => Object.values(CELLARS).find(C => C.land === t);
      h = `<h3 class="shelfh">What each country is bad for</h3><div class="wheres">${Object.keys(BADWORD).map(w => `<span><i class="badfor">${gl(BADGE[w])}</i><b>${BADWORD[w][0].toUpperCase() + BADWORD[w].slice(1)}</b><small>${landsOf(w)}</small></span>`).join("")}</div>` + first.concat(mid, last).map(t => group(t, G[t], got, k => cell(k, ART.svg(k) + badOf(k, 0, 1), FOES[k].name, got(k)), land(t) ? themeRow(land(t)) : "")).join(""); }
    if (tabAt === "animals") h = Object.keys(PEOPLE).map(id => { const L = [""].concat(AS.PATHS[id].flatMap(P => [P.k + ":0", P.k + ":1"])), got = f => { const [w, big] = f.split(":"); return met.has(id) && (!f || (big === "1" ? knows(w) : knows(w) || (seen.ways || []).includes(w))); }; return group(met.has(id) ? full(id) : "Someone you haven't met", L, got, f => { const [w, big] = f.split(":"), P = AS.PATHS[id].find(x => x.k === w); return cell(id + "/" + f, ART.dressed({ id, path: w || "", big: big === "1" ? 1 : 0 }), P ? P.name + (big === "1" ? ", grown" : "") : nm(id), got(f)); }); }).join("");
    if (tabAt === "skills") h = Object.keys(PEOPLE).map(id => { const L = PEOPLE[id].kit.concat((AS.PATHS[id] || []).map(P => P.ult)), got = k => had.has(k); return group(met.has(id) ? nm(id) : "Someone you haven't met", L, got, k => cell(k, ART.icon(k, 0), SK[k].name, got(k))); }).join("");
    if (tabAt === "things") h = [[3, "Rare"], [2, "Fine"], [1, "Plain"], [4, "Cursed"]].map(([n, t]) => group(t, Object.keys(ITEMS).filter(i => !ITEMS[i].frail && AS.tierOf(i) === n), i => had.has(i), i => cell(i, ART.item(i), ITEMS[i].name, had.has(i)))).join("") + '<p class="small">Some of these only turn up once you\'ve taken them from a crate.</p>';
    D.innerHTML = `<h2>Cellar book</h2>${tabs()}${h}<button class="btn" id="shut">Close</button>`; $("#shut").onclick = shut; turnTo(); $$("[data-e]", D).forEach(b => b.onclick = () => entry(b.dataset.e));
  };
  const entry = k => {
    const y = D.scrollTop; let h = "";
    if (tabAt === "foes") { const f = FOES[k], g = { k, soft: f.boss ? 1 : .65, ease: 1, aim: 0 }, L = f.moves ? [1, 2, 3, 4].map(p => [p + "", AS.moveOf(g, p)]) : [["1, 2", f.front], ["3, 4", f.back]], lines = L.map(([p, m]) => { const t = m && AS.sayOf(s || { level: 9, floor: 2 }, m); return t ? `<li><b>${p}:</b> ${m.name}, ${t}</li>` : ""; }).join("");
      h = `<div class="big2 foe2">${ART.svg(k)}${FOES[k].angel ? (k === "first" ? ["first2", "first3"].filter(q => seen["f-" + q]) : [k + "2"]).map(q => ART.svg(q)).join("") : ""}</div><h2>${f.name}</h2>${f.twist ? `<p>${f.twist}</p>` : ""}${k === "first" && seen["f-first2"] ? `<p>Finish it and it gets up again with its eyes open.${seen["f-first3"] ? " The third time, it calls back every angel you've beaten." : ""}</p>` : ""}<p class="small">What it does from each place.</p>${byPlace(g, 1)}<p><b>Where:</b> ${livesIn(k)}.</p>${AS.COUNTERS[k] ? `<div class="buff">${badSay(k, s ? s.floor : 0)}<span class="small">Bad for ${BADWORD[AS.COUNTERS[k].k]}.</span></div>` : ""}${lines ? `<ul class="plain1">${lines}</ul>` : ""}${f.boss ? "" : `<p><i class="dr ${AS.wineOf(k)}"></i>When it carries wine, it's ${AS.WINE[AS.wineOf(k)].name.toLowerCase()}.</p>`}`; }
    if (tabAt === "skills") { const id = Object.keys(PEOPLE).find(q => PEOPLE[q].kit.includes(k) || AS.PATHS[q].some(P => P.ult === k)), P = AS.PATHS[id].find(P => P.ult === k || P.own.includes(k)), w = AS.twist({ tw: { [k]: 1 }, up: {} }, k);
      h = `<div class="get">${ART.icon(k, 0)}<h2>${SK[k].name}</h2></div><p class="small">${nm(id)}${P ? P.ult === k ? `, when grown on the ${P.name} path` : `, on the ${P.name} path or before picking one` : ", on either path"}</p><p>${skillInfo(k, 0)}</p><p><b>Improved once:</b> ${gold(SK[k].say(0), SK[k].say(1))}.</p><p><b>Twice:</b> ${gold(SK[k].say(1), SK[k].say(2))}.</p>${w ? `<p><b>Or changed:</b> ${w.say}.</p>` : ""}${duel(id, k, 0, 0)}`; }
    if (tabAt === "animals") { const [id, f] = k.split("/"), [w, big] = f.split(":"), P = AS.PATHS[id].find(x => x.k === w), d = PEOPLE[id]; SND.call(id);
      h = `<div class="big2 form2">${ART.dressed({ id, path: w || "", big: big === "1" ? 1 : 0 })}</div><h2>${P ? `${nm(id)}, ${P.name}${big === "1" ? ", grown" : ""}` : full(id)}</h2>` + (P ? `<p><b>${SK[P.skill].name}.</b> ${bentSay(AS.person(id), P)}.</p><p>${big === "1" ? P.more : P.say}.</p>${big === "1" ? `<div class="get">${ART.icon(P.ult, 0)}<b>${SK[P.ult].name}</b></div><p>${SK[P.ult].say(0)}.</p>${!s && PUZZLES[w] ? `<button class="btn ghost" data-pz="${w}">${solved().includes(w) ? "Play the puzzle again" : "Try the puzzle"}</button>` : ""}` : ""}` : `<p>${bit("heart", d.hp, "health")}</p><p>${star} <b>Place ${d.home}.</b> ${d.gift}.</p><ul class="plain1">${NOTES.animals[id].slice(0, 1).map(x => `<li>${x}</li>`).join("")}</ul>`); }
    if (tabAt === "things") h = `<div class="get">${ART.item(k)}<h2>${ITEMS[k].name}</h2>${tierTag(k)}${ITEMS[k].curse ? '<span class="tag2 curse">Cursed</span>' : ""}</div>${mini(k, 0, 0, ITEMS[k].who)}`;
    D.innerHTML = `${h}<p class="row"><button class="btn ghost" id="shelfb">Back</button><button class="btn" id="shut">Close</button></p>`; $$("[data-pz]", D).forEach(b => b.onclick = () => playPuzzle(b.dataset.pz)); $("#shut").onclick = shut; $("#shelfb").onclick = () => { list(); D.scrollTop = y; }; D.scrollTop = 0; demo(D); $$(".mn", D).forEach(playMini);
  };
  const one = () => {
    const w = WINES.all[at], y = w.year === "NV" ? "No single year" : w.year;
    D.innerHTML = `<div class="tasting"><button class="turnb" id="turnb" aria-label="Turn the bottle round">${WINES.draw(at, turned)}<span class="small">Turn it round</span></button><div class="note"><h2>${BOTTLES[at].name}</h2><p>${w.grape}. ${w.place}. ${y}, ${w.size} cl, ${w.abv}%.</p>
      <p class="does1"><b>In a fight:</b> ${BOTTLES[at].say}.${w.why ? " " + w.why : ""}</p><div class="pour"><svg viewBox="0 0 60 84" aria-hidden="true"><path d="M12 6Q6 40 30 44Q54 40 48 6Z" fill="#fbf6e6" stroke="#231a15" stroke-width="1.6"/><path d="M10.500 22Q11 42 30 43Q49 42 49.500 22Q30 27 10.500 22Z" fill="${w.juice}"/><path d="M30 44V74M16 78Q30 70 44 78Z" fill="#fbf6e6" stroke="#231a15" stroke-width="1.8"/></svg><p><b>It smells of</b> ${w.nose[0].toLowerCase() + w.nose.slice(1)}.</p></div>
      <dl class="taste">${["Sweetness", "Acidity", "Tannin", "Alcohol", "Body"].map((x, i) => `<div><dt>${x}</dt><dd>${pips(w.taste[i])}</dd></div>`).join("")}<div><dt>Serve at</dt><dd>${w.serve}</dd></div></dl><p>${w.fact}</p></div></div><p class="row">${direct ? "" : '<button class="btn ghost" id="shelfb">Back to the shelf</button>'}<button class="btn" id="shut">Put it back</button></p>`;
    $("#shut").onclick = shut; if ($("#shelfb")) $("#shelfb").onclick = list; $("#turnb").onclick = () => { turned = 1 - turned; const g = $("#turnb svg"), swap = () => { const q = $("#turnb"); if (q) { q.innerHTML = WINES.draw(at, turned) + '<span class="small">Turn it round</span>'; const z = $("svg", q); if (!still() && z.animate) z.animate([{ transform: "scaleX(.05)" }, { transform: "scaleX(1)" }], { duration: 200, easing: "ease-out" }); } }; if (still() || !g.animate) return swap(); g.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(.05)" }], { duration: 170, easing: "ease-in" }); setTimeout(swap, 165); };
    D.scrollTop = 0; $("#turnb").focus({ preventScroll: true });
  };
  n.onclick = e => { if (e.target === n) shut(); }; at ? one() : list(); if (was && !at) $("#shut").focus({ preventScroll: true });
}
/* what you give, an arrow, what the angel does with it */
/* the first thing comes back if you win. Anything after that doesn't, and says so in red */
function toll(x, perm) {
  const who = x.p ? `<span class="mini">${ART.svg(x.p)}</span>` : "", ang = `<span class="mini">${ART.svg(s.bosses[s.floor])}</span>`;
  const [name, give, gets, say] = {
    years: ["Years", who + bit("heart", "−4", "health", 1), bit("heart", "+10", "health"), x.p && `${nm(x.p)} has less health`],
    memory: ["A memory", x.k ? `${who}<span class="gone1">${ART.icon(x.k, 0)}</span>` : "", bit("sword", "+1", "on every attack"), x.k && `${nm(x.p)} forgets ${SK[x.k].name}`],
    bottle: ["A bottle", x.b ? `<span class="gone1">${lies(x.b, 1)}</span>` : "", `${bit("shield", "+3", "guard")}<small>a round</small>`, x.b && `You lose the ${BOTTLES[x.b].name}`],
    light: ["Light", bit("candle", "−2", "candle", 1), `${bit("candle", "−1", "candle")}<small>every other round</small>`, "Your candle is smaller"]
  }[x.t];
  return `<b>${name}</b><span class="deal">${give}<i class="to" aria-hidden="true"></i>${ang}${gets}</span><span class="small">${say} ${perm ? PERM : "until you win"}</span>`;
}
/* ---------- the starter cellar, between its fights ---------- */
const HELLO = { ratter: "\"They've got Lucy too,\" said Tess. \"She has the candle.\"", nun: "\"I kept it lit in there,\" said Lucy. \"There isn't much left.\"" };
/* skipping Heidelberg mustn't cost anyone the first crate: it comes with the first fight they win */
const fairCorks = () => { const H = home0(); if (H.intro || H.n || H.boxes || H.corks) return; H.intro = 1; H.corks = AS.CRATE - 1; write(HOME, H); };
function skipEarly() { fairCorks(); const first = !seen.lesson; seen.lesson = 1; seen["s-places"] = 1; write(SEEN, seen); write(EARLY, null); if (first && !good(read(KEY))) { start(AS.newRun(Math.floor(Math.random() * 2e9), AS.FIRST, { from: "Heidelberg", save: AS.seek([...met], AS.FIRST), met: [...met], open: home0().open })); s.first = 1; s.guide = 1; save(); } else s = null; busy = false; undo = []; draw(); window.scrollTo(0, 0); }
const passCard = (i, who) => { if (!AS.step(s, i, who)) return; const c = s.cards; if (s.phase === "fight") { step = 0; sel = null; } picked = ""; after = ""; msg = ""; undo = []; SND.play("page"); draw(); window.scrollTo(0, 0); };
function drawStep() {
  const c = s.phase === "again" ? { t: "again" } : s.cards[0], skipB = '<p class="small" style="text-align:center"><button class="more" id="skipLesson">Skip this cellar</button></p>', go = t => `<p class="row"><button class="btn" id="on1">${t}</button></p>`;
  if (["fell", "again", "boss"].includes(c.t)) { const [pic, title, say, b] = c.t === "boss" ? ["tun", "The great tun", "It was as big as a house, with a dance floor on its lid. The angel had drunk it dry and left. Now it was sitting against the only door.", "Stand in line"] : c.t === "fell" ? ["hall", "Heidelberg: the castle cellar", "The stairs under the castle broke, and they fell. When Barley and Maud got up, Tess and Lucy were gone.", "Look around"] : s.fight && s.fight.gone ? ["hall", "They rolled the cask away", `The others ran after ${nm(s.fight.gone)} and got in front of the cask again.`, "Try again"] : ["gate", "Back up the stairs", "They got out, sat down for a bit and went back in.", "Try again"]; leafPage(pic, title, [say], "", go(b) + skipB); }
  else {
    document.body.classList.remove("infight"); let html = "";
    if (c.t === "lesson") { const L = AS.pupils(s); html = `<h2>${L.length > 1 ? "Who learns something?" : `${nm(L[0].p)} has learned something`}</h2><div class="pick">${L.map((x, i) => `<button class="opt" data-learn="${i}">${prize(x)}</button>`).join("")}</div>`; }
    if (c.t === "frail") html = `<h2>${picked ? "Who carries it?" : "Take one"}</h2><p class="scap small">It breaks after this cellar.</p><div class="pick">${c.of.map((x, i) => `<button class="opt${picked === x ? " on" : ""}" data-frail="${x}" aria-label="${ITEMS[x].name}, fragile. ${ITEMS[x].say}" aria-pressed="${picked === x}"><span class="get">${ART.item(x)}<b>${ITEMS[x].name}</b><span class="tag2 frail1">Fragile</span></span>${mini(x)}</button>`).join("")}</div>${picked ? `<div class="takers">${s.party.map((p, i) => `<button class="opt" data-taker="${p.id}"><span class="mini">${ART.dressed(p)}</span><b>${nm(p.id)}</b>${(p.items || []).map(x => `<i class="has1">${ART.item(x)}</i>`).join("")}</button>`).join("")}</div>` : ""}`;
    const two = b => `<p class="row two1"><button class="btn" data-bot="0">Open it</button><button class="btn ghost" data-bot="1">${b}</button></p>`;
    if (c.t === "wine") { seen["s-age"] = 1; write(SEEN, seen); html = `<h2>They found a bottle</h2><p class="scap">Wine from a cask is drunk once. An open bottle works in every fight from then on.</p><div class="opt still found1">${prize({ t: "bottle", b: c.b })}</div><p class="scap">Or lay it down. It gets stronger as you win fights, but leave it too long and it's worth nothing.</p>${two("Lay it down")}`; }
    if (c.t === "ripe") { const x = AS.racked(s)[0], z = AS.stage(x.b, x.age); html = `<h2>${c.last ? "Open the bottle?" : "The bottle got stronger"}</h2>${c.last ? '<p class="scap">The great tun is the last fight in Heidelberg.</p>' : ""}<div class="opt still found1"><b>${BOTTLES[x.b].name}</b>${ages(x.b, z, x.age)}<span>${AS.sayAt(x.b, z)}.</span></div>${two("Leave it")}`; }
    if (c.t === "broke") { const L = s.party.flatMap(p => (p.items || []).map(x => [p.id, x])).concat(s.bag.map(x => ["", x])), wine = s.bottles.concat(AS.racked(s).map(x => x.b))[0]; html = `<h2>The way down is open</h2><div class="breaks">${L.map(([p, x]) => `<span class="brk"><i class="itm">${ART.item(x)}</i><i class="bits" aria-hidden="true">${ART.mark("glass")}</i><b>${ITEMS[x].name}</b></span>`).join("")}${wine ? `<span class="brk"><i class="itm">${lies(wine, 1)}</i><i class="bits" aria-hidden="true">${ART.mark("glass")}</i><b>${BOTTLES[wine].name}</b></span>` : ""}</div><p class="scap">The great tun rolled over ${listOf(L.map(([, x]) => "the " + ITEMS[x].name.toLowerCase()).concat(wine ? "the bottle" : []))} on its way down. Behind it was a door, and Moritz's first tunnel.</p>${go("Go through")}`; }
    box.innerHTML = `<div class="wrap"><div class="pad"><p class="small top"><span>${here().land}</span>${corkChip()}</p><div class="early">${html}</div>${c.t === "broke" ? "" : skipB}</div></div>`; demo(); corkTap(); $$(".mn").forEach(playMini);
  }
  if ($("#on1")) { $("#on1").onclick = () => passCard(); } if ($("#skipLesson")) $("#skipLesson").onclick = skipEarly; $$("[data-bot]").forEach(b => b.onclick = () => { SND.play(+b.dataset.bot ? "swap" : "coin"); passCard(+b.dataset.bot); });
  $$("[data-learn]").forEach(b => b.onclick = () => passCard(+b.dataset.learn));
  $$("[data-frail]").forEach(b => b.onclick = () => { picked = b.dataset.frail; SND.play("tap"); const y = window.scrollY; draw(); window.scrollTo(0, y); const t = $(".takers"); if (t && t.scrollIntoView) t.scrollIntoView({ block: "nearest", behavior: "smooth" }); }); $$("[data-taker]").forEach(b => b.onclick = () => passCard(c.of.indexOf(picked), b.dataset.taker));
  if (c.t === "broke") setTimeout(() => { if ($(".breaks")) { $(".breaks").classList.add("gone2"); SND.play("glass"); } }, still() ? 0 : 900);
}
function start(ns) {
  /* saves from before Dec 27 had nerve, which the angels could take */
  ["share", "taken"].forEach(k => { if (ns[k]) ns[k] = ns[k].filter(o => o.t !== "courage"); }); if (ns.shop) ns.shop.of = ns.shop.of.filter(x => !(x.t === "back" && x.o.t === "courage")); if (ns.teach === "nerve") delete ns.teach;
  if (!ns.lesson && !ns.puzzle && !(ns.fights || ns.at)) sat(1);
  if (!ns.lesson && !ns.puzzle && !ns.daily && !ns.level && !(ns.fights || ns.at)) { const L = seen.rules || []; if (!AS.RULES.every(k => L.includes(k))) ns.known = L.slice(); } look = null; paid = ""; past = findPast(ns); prev = null; s = ns; saved = null; undo = []; truth = null; busy = false; sel = null; arm = null; info = null; step = 0; nudge = ""; msg = ""; told = ""; after = ""; draw(); window.scrollTo(0, 0); }
/* which tune, and how it's played */
function tune() {
  if (!s) return SND.music("title", "calm"); if (s.phase === "end") return SND.music(s.won ? "title" : null, "calm"); const land = s.lesson || !s.route ? "title" : s.route[s.floor];
  SND.music(land, s.phase !== "fight" ? "calm" : s.fight.foes.some(f => f.boss) ? "angel" : "fight", !s.lesson && /dim|out/.test(AS.glowOf(s.candle)));
  const F = s.phase === "fight" && s.fight; if (!F) return SND.heat(0); const L = AS.live(s), big = L.find(f => f.boss), c = F.chain && F.chain.r === F.round ? F.chain.n : 0; SND.heat(big && big.hp <= big.max / 2 || c > 4 ? 2 : c > 2 || L.length === 1 && !big && F.round > 1 ? 1 : 0);
}
/* a number that counts up, with a tick for each step */
let paidOut = "";
function countUp() {
  if (s && s.phase === "end") { if (s.counted) return $$("[data-count]").forEach(e => { delete e.dataset.count; }); if ($("[data-count]")) s.counted = 1; }
  /* once for each fight, however often the page is drawn again while you look at the cards */
  else if (s && $("[data-count]")) { const k = `${s.seed}.${s.fights}`; if (paidOut === k) return $$("[data-count]").forEach(e => { delete e.dataset.count; }); paidOut = k; }
  $$("[data-count]").forEach(e => { const to = +e.dataset.count, n = [...e.querySelectorAll("*"), e].flatMap(x => [...x.childNodes]).find(x => x.nodeType === 3 && x.textContent.trim() === String(to)); delete e.dataset.count; if (!n || still() || to < 2) return; const steps = Math.min(9, to); let i = 0; n.textContent = "0"; const go = () => { i++; n.textContent = Math.round(to * i / steps); SND.count(i / steps); if (i < steps && n.isConnected) setTimeout(go, 55); }; setTimeout(go, 160); });
}
/* new things on the table are dealt out one at a time, and a rare one says so */
let dealt = "";
function deal() {
  if (!s || s.phase !== "reward" || !s.offer || s.offer.t === "wear") return; const k = [s.seed, s.floor, (s.been || []).length, s.offer.t, s.offer.of.map(x => x.i || x.b || x.k || x.t).join("-")].join("."); if (k === dealt) return; dealt = k; const rare = x => x.t === "item" && AS.tierOf(x.i) === 3 || x.t === "bottle" && BOTTLES[x.b].rare; if (s.offer.of.some(rare)) setTimeout(() => SND.phrase("rare"), still() ? 0 : 320); if (still() || !Element.prototype.animate) return;
  $$(".pick>.opt").forEach((e, i) => { e.animate([{ transform: "translateY(18px) rotate(-1.2deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, delay: i * 90, easing: "ease-out", fill: "backwards" }); if (s.offer.of[i] && rare(s.offer.of[i])) e.animate([{ boxShadow: "0 0 0 0 rgba(233,176,74,0)" }, { boxShadow: "0 0 0 5px rgba(233,176,74,.75), 0 0 26px 6px rgba(233,176,74,.55)", offset: .35 }, { boxShadow: "0 0 0 0 rgba(233,176,74,0)" }], { duration: 1500, delay: 300 + i * 90 }); });
}
function draw() { if ((!s || s.phase !== "fight") && $("#line1")) $("#line1").remove(); checkOrders(); draw1(); countUp(); deal(); savedCard(); popCard(); forkCard(); growCard(); robCard(); if (s && s.phase === "fight" && s.fight && s.fight.round === 1 && !s.party.some(p => p.acted)) { const at = s.floor + "/" + s.fights; if (began !== at) { began = at; opening(); } } }
function draw1() {
  if (s && s.puzzle && (s.phase !== "fight" || s.fight.round > 1)) { if (!$(".sheet")) puzzleEnd(); return; }
  tune();
  keepWine();
  save(); if (!s) { if (!saved) { const k = read(KEY); if (good(k)) saved = k; } document.body.classList.remove("infight"); return drawTitle(); }
  if (s.phase === "fight" && partNow() <= (s.part || 0)) { if (!hero()) sel = (s.party.find(p => !p.acted) || s.party[0]).id; drawFight(); return; }
  document.body.classList.remove("infight");
  if (s.phase === "step" || s.phase === "again") return drawStep();
  if (s.phase === "taught") {
    fairCorks();
    const first = !seen.lesson && !good(read(KEY)); if (first) { const H = home0(); if (H.n === 1 && !H.corks) { H.corks = 1; write(HOME, H); } } seen.lesson = 1; seen["s-places"] = 1; seen["s-cask"] = 1; write(SEEN, seen); write(EARLY, null);
    if (first) { start(AS.bring(AS.newRun(Math.floor(Math.random() * 2e9), AS.FIRST, { from: "Heidelberg", save: AS.seek([...met], AS.FIRST), met: [...met], open: home0().open }), s)); s.first = 1; s.guide = 1; save(); return draw(); } s = null; return draw();
  }
  if (partNow() > (s.part || 0)) return drawPart();
  if (s.phase === "map") { drawMap(); return; }
  if (s.phase === "road") { drawRoad(); return; }
  if (s.phase === "shop") { drawShop(); return; }
  if (s.phase === "tale") { drawTale(); return; }
  if (s.phase === "told") { page(AS.TALES[s.tale.k].name, s.told, [], { art: `<div class="night plateau">${ART.plate(plateOf(s.tale.k))}</div>`, foot: '<p class="row" style="margin:14px 0"><button class="btn" id="on">Go on</button></p>', pick() {} }); $("#on").onclick = () => { AS.on(s); undo = []; told = ""; msg = ""; draw(); window.scrollTo(0, 0); }; return; }
  if (s.phase === "reward") {
    const k = s.offer.t;
    if (k === "wear") { const x = s.offer.i, show = key => { page("Who carries it?", "", [], { top: `<div class="wear1">${givers(x)}</div>`, pick() {} }); giveTaps($(".wear1"), show, (who, off) => { const i = s.offer.of.findIndex(o => o.p === who); SND.play("swap"); AS.take(s, i, 0, off); draw(); window.scrollTo(0, 0); }); if (key) { const b = $(`.wear1 [data-key="${key}"]`); if (b) b.focus({ preventScroll: true }); } }; show(); return; }
    page(k === "wear" ? `Who carries the ${ITEMS[s.offer.i].name.toLowerCase()}?` : { item: "Something to carry", lesson: "Someone has learned something", hone: s.offer.p ? `What will ${nm(s.offer.p)} practice?` : "What will you practice?", rare: "A rare bottle", gift: "Something for the way down", spoils: s.beat.length > s.floor ? "The angel had kept the best ones" : "It was guarding the rare ones", rack: "Three bottles behind the rack" }[k] || "Take one bottle", k === "gift" ? "Moritz will give you one of these." : k === "spoils" && s.beat.length > s.floor && TALK.angels[s.beat[s.beat.length - 1]] ? `${saidIt(TALK.angels[s.beat[s.beat.length - 1]].lost)}.` : firstOf(s.offer.of), s.offer.of.map((x, i) => opens(x) ? { key: k + i + (x.i || x.b), open: opened1(x, i), say: (x.i ? ITEMS[x.i] : BOTTLES[x.b]).name, html: prize(x) } : prize(x)), { pick: (i, d) => AS.take(s, i, d) });
    if (s.offer && s.offer.of.some(x => x.t === "bottle" && AS.KEEP[x.b])) once("age"); if (!s.starter && AS.corks(s) > 0 && stillShut(home0())) once("corks");
    return;
  }
  if (s.phase === "share") {
    const who = s.bosses[s.floor], G = AS.gifts(s), intro = `<div class="angelbox"><span class="face">${ART.svg(who)}</span><p><b>${FOES[who].name}.</b> ${twistOf(who)}${G.length ? ` So far it has ${G.map(gift).join(", ")}.` : ""}</p></div>`;
    if (!AS.settled(s)) return page(s.paid ? "It wants something else too" : "The angel wants its share", `It uses what you give. Win to get ${(s.level || 0) >= 6 ? "both things" : "it"} back.`, s.share.map(x => toll(x)), { top: intro, pick: i => AS.pay(s, i) });
    page("Paid", "You can go down now.", s.share.map(x => toll(x, 1).replace("<b>", "<b>Also give: ")), { top: intro + '<p style="margin-top:14px"><button class="btn" id="down">Go down</button></p><p style="margin-top:18px">Give something else ' + PERM + ' for a rare bottle.</p>', pick: i => AS.pay(s, i) });
    $("#down").onclick = () => { AS.go(s); sel = null; told = ""; look = null; draw(); window.scrollTo(0, 0); }; return;
  }
  if (s.phase === "end") return drawEnd();
}
const listOf = a => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
/* the last pages of the book */
function ending() {
  const lost = s.lost.map(l => nm(l.id)), lands = s.route.map(k => CELLARS[k].land);
  if (!s.won) return [["pegs", "", ["Nobody came back. Moritz waited at the mouth of the tunnel for three days. Then he went home and put up four more pegs by the door. On the fourth day he took a spade and went back down for them."]]];
  return [
    ["asleep", "", [`The original angel sat down on the edge of its jar. ${saidIt(TALK.angels.first.lost)}, and went to sleep. In every other cellar in the world, the angels put down their cups and slept too.`], "first"],
    ["climb", "", [`They walked home through Moritz's tunnels, by way of ${listOf(lands.slice(0, 3).reverse())}. In each cellar they found the people who had been sent down before them, asleep behind the casks, and woke them. ${lost.length ? `${listOf(lost)} did not come home with them, so Moritz took a spade and went back down.` : "Everyone came home."}`].concat(s.party.map(p => `<b>${nm(p.id)}:</b> "${[NOTES.lines[p.id].home].concat(TALK.more[p.id].home)[Math.abs(s.seed + p.id.length) % 2]}"`)), s.party],
    ["hill", "", ["The next autumn the casks were filled again. By spring there was a little missing from each one, and nobody minded."]]
  ];
}
/* where the next run goes is settled before you choose your four, so you can choose them for it. It stays the same until a run starts */
const nextSeed = () => { const H = home0(); if (!H.seed) { H.seed = 1 + Math.floor(Math.random() * 2e9); write(HOME, H); } return H.seed; };
const useSeed = () => { const n = nextSeed(), H = home0(); delete H.seed; write(HOME, H); return n; };
function ahead() {
  const q = AS.newRun(nextSeed(), AS.FIRST, {}), C = CELLARS[q.route[0]], B = FOES[q.bosses[0]];
  return `<button class="ahead" data-ahead="${q.route[0]}"><span class="abig">${ART.svg(q.bosses[0])}</span><span><small>This way starts in</small><b>${C.land}</b>${themeRow(C)}</span></button>`;
}
/* what a country is bad for, in a picture and a word or two */
const BADWORD = { many: "many hits", big: "big hits", guard: "guarding", move: "moving", turns: "more than four skills", poison: "poison", mend: "healing", burn: "burning candle" };
const landsOf = w => listOf(Object.values(CELLARS).filter(C => AS.themes(C).includes(w)).map(C => C.land)), NTH1 = ["first", "second", "third"];
/* where a creature turns up, for the cellar book */
const livesIn = k => { const own = Object.values(CELLARS).filter(C => C.angel === k || (C.folk || []).includes(k)).map(C => C.land); if (own.length) return own[0] + (FOES[k].angel ? ", at the bottom" : ", in any cellar"); const g = AS.GUARDS.map((L, i) => L.includes(k) ? NTH1[i] : "").filter(Boolean); if (g.length) return `${k === "tun" ? "Heidelberg, and " : ""}the loud way, in the ${listOf(g)} cellar${g.length > 1 ? "s" : ""}`; const w = AS.COUNTERS[k], from = AS.KIN[k]; return w ? `mostly ${landsOf(w.k)}${from ? `, from the ${NTH1[from]} cellar on` : ""}` : k === "coat" ? "with the coat stand" : "every country"; };
const themeRow = C => { const T = AS.themes(C); return T.length ? `<span class="themes"><small>Bad for</small>${T.map(k => `<span><i class="badfor">${gl(BADGE[k])}</i>${BADWORD[k]}</span>`).join("")}</span>` : ""; };
function aheadSheet(k) {
  const C = CELLARS[k], B = FOES[C.angel], n = sheet(`<h2>${C.land}</h2><div class="things2">${[C.angel].concat(C.folk || []).map(f => `<div class="aline"><span class="abig">${ART.svg(f)}</span><span><b>${FOES[f].name}</b>${f === C.angel ? `<span class="small">${B.twist}</span>` : badSay(f, 0)}</span></div>`).join("")}</div><button class="btn" id="ahx">Close</button>`, C.land);
  $("#ahx").onclick = () => n.remove(); n.onclick = e => { if (e.target === n) n.remove(); };
}
/* the bar gets everybody's lines in one place */
const barLines = () => { const L = {}; Object.keys(NOTES.lines).forEach(k => { const b = NOTES.lines[k], m = TALK.more[k]; L[k] = m ? Object.assign({}, b, { bar: b.bar.concat(m.bar) }) : b; if (m) Object.defineProperty(L[k], "back", { get: () => Math.random() < .5 ? b.back : m.back[0] }); }); return L; };
/* the way into the bar, with a word about what's going on in there */
function barTile() {
  const H = home0(), L = H.last, who = Object.keys(PEOPLE).filter(k => met.has(k)), show = (L && (L.lost.length ? L.lost : [L.best]).filter(k => met.has(k)) || []).concat(who).filter((k, i, A) => A.indexOf(k) === i).slice(0, 3), W = Object.keys(BOTTLES).filter(b => opened.has(b)).slice(-3), names = L ? listOf(L.lost.map(nm)) : "";
  const news = !L || !L.fresh ? `${who.length} animals, ${opened.size} wines` : L.won ? "There's a party on" : !L.lost.length ? "Everyone's back early" : L.lost.length > 3 ? "Moritz dug everyone out" : `${names} ${L.lost.length > 1 ? "are" : "is"} resting`;
  return `<button class="tile1${L && L.fresh ? " new1" : ""}" id="barb"><span class="tilep bar1" aria-hidden="true"><span>${W.map(b => WINES.draw(b, 0, "flask")).join("")}</span><span>${show.map(k => ART.svg(k)).join("")}</span></span><b>The wine bar</b><small>${news}</small></button>`;
}
const bookTile = () => { const W = Object.keys(BOTTLES).filter(b => opened.has(b)), F = Object.keys(FOES).filter(k => !FOES[k].of).filter(k => seen["f-" + k] || (seen.foes || []).includes(k)).slice(-1)[0] || "corkling"; return `<button class="tile1" id="cellarb"><span class="tilep" aria-hidden="true"><span>${W.slice(0, 3).map(b => WINES.draw(b, 0, "flask")).join("")}</span><span>${ART.svg(F)}</span></span><b>Cellar book</b><small>${W.length} of ${Object.keys(BOTTLES).length} wines</small></button>`; };
/* who's next to find, and where to look. On level 1 and up it's Plonk first, then the chain, then Pinot behind the first angel */
function joinNext() {
  const all = [...met], B = AS.BEYOND, k = level > 0 && !met.has(B.level) ? B.level : AS.nextJoin(all) || (!met.has(B.coins) ? B.coins : !met.has(B.angel) ? B.angel : !met.has(B.level) ? B.level : ""); if (!k) return null;
  return { k, how: howFind(k) };
}
const howFind = k => k === AS.BEYOND.coins ? `Carry ${AS.PLENTY} coins and she'll try to take some. Then you have to beat her` : k === AS.BEYOND.angel ? "Beat the original angel" : k === AS.BEYOND.level ? level > 0 ? "Look for the face on the map" : "Locked up somewhere on level 1" : !AS.guide(k) || team.includes(AS.guide(k)) ? "Look for the face on the map" : `Only ${nm(AS.guide(k))} knows where. Put ${nm(AS.guide(k))} in your four.`;
/* corks towards the next crate, and a button when there's one to open */
function crateBar(got) {
  const H = home0(); if (!stillShut(H)) return ""; return `<div class="crates"><span class="cratep">${ART.crate(H.boxes > 0)}</span><div><b>${H.boxes ? H.boxes > 1 ? `Moritz found ${H.boxes} crates` : "Moritz found a crate" : "Moritz's next crate"}</b><span class="corks" role="img" aria-label="${H.corks} of ${AS.CRATE} corks">${[...Array(AS.CRATE)].map((_, i) => `<i class="${i < H.corks ? "on1" : ""}"></i>`).join("")}</span><small>${got ? `${got} corks from this run. ` : ""}1 cork for each fight won, 3 for an angel.</small>${H.boxes ? '<button class="btn" id="crate">Open it</button>' : ""}</div></div>`;
}
function openCrate(intro) {
  const H = home0(), L = AS.crate(H.open, H.n, [...met]); if (!H.boxes || !L.length) return draw(); SND.play("glass");
  const n = sheet(`${intro === 1 ? `<h2>Moritz counts your corks</h2><p class="ck2 six">${gl("cork").repeat(AS.CRATE)}</p><p>"Six corks buys a crate," said Moritz. Take one thing. You can find it on any run from now on.</p>` : `<h2>${H.boxes > 1 ? `One of ${H.boxes} crates` : "Moritz found a crate"}</h2><p>Take one. You can find it on any run from now on.</p>`}<div class="pick crated">${L.map(x => `<button class="opt" data-crate="${x}">${ITEMS[x] ? `${prize({ t: "item", i: x })}` : `${prize({ t: "bottle", b: x })}<span class="small">From ${Object.values(CELLARS).find(C => C.wines.includes(x)).land}.</span>`}</button>`).join("")}</div>`, "Moritz found a crate");
  $$(".mn", n).forEach(playMini); $$("[data-crate]", n).forEach(b => b.onclick = () => { const G = home0(); G.open.push(b.dataset.crate); G.boxes--; G.n++; if (intro === 1) { G.intro = 1; seen["s-corks"] = 1; write(SEEN, seen); } write(HOME, G); SND.play("coin"); n.remove(); if (G.boxes && intro !== 1) return openCrate(); const y = window.scrollY; draw(); window.scrollTo(0, y); });
}
/* he opens the first one the moment you walk into his shop in Heidelberg. If the page is closed before you pick, it waits on the title page */
const introCrate = () => { if (!introOn() || (s.fights || 0) < AS.CRATE || $(".sheet")) return; const H = home0(); H.boxes = 1; write(HOME, H); openCrate(1); };
const crateTap = () => { if ($("#crate")) $("#crate").onclick = openCrate; };
/* how close a lost run came, from what was really left standing */
function howClose() {
  const F = s.fight, L = F ? AS.live(s) : [], f = s.felled, by = f && f.by && f.by !== "dark" ? f.by.split("|") : 0; if (!L.length) return ""; const big = L.find(x => x.boss), hp = L.reduce((a, x) => a + x.hp, 0), max = L.reduce((a, x) => a + x.max, 0), a = big ? big.hp : hp, m = big ? big.max : max, name = big ? FOES[big.k].name : L.length > 1 ? `The ${L.length} enemies left` : `The ${foeName(L[0]).toLowerCase()}`;
  return `<div class="close1"><p>${name} had <b>${a}</b> of ${m} health left${!big && L.length > 1 ? " between them" : ""}.</p><span class="hp"><i style="width:${Math.round(100 * a / m)}%"></i></span>${f ? `<p class="small">${nm(f.p)} was the last to fall${by ? `, to the ${by[0].toLowerCase().replace(/^the /, "")}'s ${by[1].toLowerCase()}` : f.by === "dark" ? ", in the dark" : ""}.</p>` : ""}</div>`;
}
/* how good a win it was, and what the next mark up would take */
function yearBox() {
  const y = AS.vintage(s), was = s.yearWas; return `<section class="year1"><p class="yr">${y.name}</p><p class="small">${was !== undefined && y.n > was ? `Your best at this level was ${AS.YEARS[was].name.toLowerCase()}.` : y.next ? `${y.next.at - y.got} more ${y.next.at - y.got > 1 ? "medals" : "medal"} for ${y.next.name.toLowerCase()}.` : "It doesn't get better than this."}</p><ul>${y.L.map(x => `<li><span>${x.say}: <b>${x.v}</b></span><span class="mk" role="img" aria-label="${x.got} of 3 medals">${[0, 1, 2].map(i => `<i class="${i < x.got ? "on1" : ""}"></i>`).join("")}</span><small>${x.next === null ? "All 3 medals" : `Next medal at ${x.next}${x.next ? x.less ? " or fewer" : "" : ""}`}</small></li>`).join("")}</ul></section>`;
}
/* the score, counted up, with what earned it */
function scoreBox() {
  const was = s.was || 0, n = AS.score(s).sum; return `<section class="score1"><h3>Score</h3><p class="total" data-count="${n}">${n}</p><p class="small">${n > was ? was ? `Your best yet. It was ${was} before.` : "Your first score to beat." : `Your best is ${was}${was - n ? `, ${was - n} more than this` : ". You matched it"}.`}</p></section>`;
}
/* what's waiting between runs, in one card: the crate, then the orders */
const nextBox = () => { const a = crateBar(s.corks), b = jobsBox(s); return a || b ? `<div class="next2">${a}${b}</div>` : ""; };
function earned() {
  const Z = AS.score(s); return `<section class="score1"><details class="has fold"><summary>What earned your score</summary><table>${Z.rows.map(x => `<tr><td>${x.say}${x.n > 1 ? ` <span class="small">x${x.n}</span>` : ""}</td><td>${x.pts}</td></tr>`).join("")}</table><p class="small">${s.rounds || 0} rounds at level ${s.level || 0}.${book0().best[s.level || 0] ? ` Your quickest win took ${book0().best[s.level || 0]}.` : ""} ${s.daily ? `Daily streak: ${streak(book0())}.` : `${book0().wins} of ${book0().runs} runs won.`}</p></details></section>`;
}
/* straight into another run with the same four. Pages of the story you've already read are skipped */
function goAgain() {
  const four = (seen.team && seen.team.length === 4 ? seen.team : AS.FIRST).filter(k => met.has(k)), ids = four.length === 4 ? four : AS.FIRST, L = Math.min(s.level || 0, book0().top); leafEnd = 0; SND.play("page"); start(AS.newRun(useSeed(), ids, { level: L, gift: 1, save: AS.seek([...met], ids, L), met: [...met], open: home0().open })); if (seen["l-" + s.route[0]]) s.part = 1; save();
}
function drawEnd() {
  file(s); const L = !s.won && seen["s-pegs"] ? [] : ending(), R = book0(); if (!L.length && asked !== "end" + s.seed) { asked = "end" + s.seed; SND.play("lost"); }
  if (leafEnd < L.length) {
    const [pic, title, says, who] = L[leafEnd], old = leafEnd && $(".tome") && !$(".turning") ? $(".tome").innerHTML : ""; if (!leafEnd && asked !== "end" + s.seed) { asked = "end" + s.seed; SND.play(s.won ? "won" : "lost"); }
    leafPage(pic, title, says, "", `<p class="row" style="margin:18px 0"><button class="btn" id="endturn">${leafEnd < L.length - 1 ? "Turn the page" : "The end"}</button></p>`, who); if (old) flip(old, true);
    $("#endturn").onclick = () => { leafEnd++; if (!s.won && !seen["s-pegs"]) { seen["s-pegs"] = 1; write(SEEN, seen); leafEnd = 9; } SND.play("page"); draw(); window.scrollTo(0, 0); }; return;
  }
  const at = s.fight && s.fight.boss ? FOES[s.bosses[s.floor]].name.toLowerCase() : `${here().name.toLowerCase()} in ${here().land}`, L0 = s.level || 0;
  box.innerHTML = `<div class="night${s.won ? "" : " low"}">${ART.title(s.won ? s.party.map(p => p.id) : [], null)}</div><div class="wrap"><div class="pad"><p class="lead">${s.won ? "You won the wine back" : "Nobody came back"}</p>${ART.vineRule()}
    <p style="margin:10px 0;text-align:center">${s.won ? `${listOf(s.party.map(p => nm(p.id)))} came home.` : `You got as far as ${at}.`}${!s.won && angelIn(s) ? ` ${saidIt(TALK.angels[rootOf(angelIn(s).k)].won)}.` : ""}${s.news ? ` <b>${s.news}</b>` : ""}</p>${s.won ? yearBox() : howClose()}${scoreBox()}${(s.bests || []).length ? `<p class="best1">New bests: ${s.bests.join(" and ")}.</p>` : ""}${s.daily ? "" : `<p class="row" style="margin:14px 0"><button class="btn" id="more1" style="font-size:18px;min-height:52px;padding:8px 26px">Go again</button></p>${ahead()}<p class="small" style="text-align:center"><button class="more" id="four2">Change your four first</button></p>${letter(s)}${closerLine(s) ? `<p class="best1">${closerLine(s)}</p>` : ""}<div class="tiles one">${barTile()}</div>`}
    ${nextBox()}${earned()}${s.found.length || s.bottles.length ? `<details class="has fold score1"><summary>What you found</summary>${s.found.length ? `<div class="things">${s.found.map(i => `<span class="thing tr${AS.tierOf(i)}${ITEMS[i].curse ? " curse" : ""}">${ART.item(i)}<span>${ITEMS[i].name}</span></span>`).join("")}</div>` : ""}${s.bottles.length ? `<div class="rack">${s.bottles.map(onShelf).join("")}</div>` : ""}</details>` : ""}<p class="row" style="margin-top:18px"><button class="btn${s.daily ? "" : " ghost"}" id="again">Back to the title page</button><button class="btn ghost" id="fbk"${OFF}>Send feedback</button></p></div></div>`;
  if (s.prize) { s.freed = s.prize; delete s.prize; }
  if (s.bests && s.bests.length && !s.cheered) { s.cheered = 1; setTimeout(() => SND.phrase("best"), 1500); }
  if (!s.corked) { s.corked = 1; if (!still()) $$(".crates .corks i.on1").forEach((e, i) => { if (e.animate) e.animate([{ transform: "translateY(-16px)", opacity: 0 }, { transform: "translateY(2px)", opacity: 1, offset: .8 }, { transform: "none" }], { duration: 260, delay: 900 + i * 110, fill: "backwards", easing: "ease-in" }); setTimeout(() => SND.count((i + 1) / 6), 1100 + i * 110); }); }
  $$("[data-ahead]").forEach(b => b.onclick = () => aheadSheet(b.dataset.ahead)); if ($("#barb")) $("#barb").onclick = wineBar; if ($("#more1")) $("#more1").onclick = goAgain; if ($("#four2")) $("#four2").onclick = () => $("#again").click(); pickUp(); crateTap(); $("#fbk").onclick = feedback; $("#again").onclick = () => { leafEnd = 0; s = null; saved = null; draw(); window.scrollTo(0, 0); };
}
/* today's run: the same party, map and bosses for everyone, and one try */
function daily() {
  const d = today(), R = book0(), done = R.days[d], mine = read(DAY), going = good(mine) && mine.s.daily === d, r = AS.dailyRun(d), n = sheet(`<h2>Today's run</h2><p>The same four and the same map for everyone. One try.</p><div class="camp"><div class="line us">${r.party.map((p, i) => personCard(p, i, { camp: 1 })).join("")}</div></div><p class="small">It starts in ${CELLARS[r.route[0]].land}, with ${FOES[r.bosses[0]].name.toLowerCase()} at the bottom.</p>${done ? `<p><b>${done.won ? `You won today, in ${done.rounds} rounds${done.score ? `, and scored ${done.score}` : ""}.` : `You got to ${done.floor > 3 ? "the last cellar" : "cellar " + done.floor} today${done.score ? ` and scored ${done.score}` : ""}.`}</b> There's a new one tomorrow.</p>` : `<button class="btn" id="d-go">${going ? "Keep going" : "Start today's run"}</button>`}<button class="btn ghost" id="d-shut">Close</button>`, "Today's run");
  $("#d-shut").onclick = () => n.remove(); if ($("#d-go")) $("#d-go").onclick = () => { n.remove(); if (going) { start(mine.s); undo = mine.undo || []; draw(); } else start(r); };
}
let pickOpen = false;
/* your four, in the order they'll stand. Tap a place to change who's in it */
const placeName = i => i === 0 ? "1, front" : i === 3 ? "4, back" : i + 1 + "";
const fourBox = () => `<section class="fours" aria-labelledby="fourh"><h2 id="fourh">Choose your four</h2><p class="small">Tap a place to change it.</p><div class="four">${team.map((k, i) => `<button class="slot4" data-slot="${i}" aria-label="Place ${placeName(i)}: ${full(k)}. Change"><small>${placeName(i)}</small>${ART.svg(k)}<b>${nm(k)}</b><span class="hm${PEOPLE[k].home === i + 1 ? " in" : ""}">${star}${PEOPLE[k].home === i + 1 ? "home" : PEOPLE[k].home}</span></button>`).join("")}</div></section>`;
function pickFor(i) {
  SND.call(team[i]); const now = team[i], all = Object.keys(PEOPLE).filter(k => met.has(k)), n = sheet(`<h2>Who stands in place ${placeName(i)}?</h2><p class="small">${star} is where an animal gets its bonus.</p><div class="whos">${all.sort((a, b) => (team.includes(a) ? 1 : 0) - (team.includes(b) ? 1 : 0)).map(k => { const d = PEOPLE[k], at = team.indexOf(k); return `<button class="opt${at === i ? " on" : ""}" data-who="${k}" aria-pressed="${at === i}"><span class="wp">${ART.svg(k)}</span><span><b>${full(k)}</b>${at === i ? '<span class="tag2">Here now</span>' : at >= 0 ? `<span class="tag2">In place ${at + 1}, swaps with ${nm(now)}</span>` : ""}<br>${d.say}<br><span class="small">${bit("heart", d.hp, "health")} ${star} ${d.home}: ${d.gift[0].toLowerCase() + d.gift.slice(1)}</span></span></button>`; }).join("")}</div>${met.size < Object.keys(PEOPLE).length ? `<p class="small">${Object.keys(PEOPLE).length - met.size} more to save on your way down.</p>` : ""}<button class="btn ghost" id="nowho">Close</button>`, "Choose who stands here"); n.classList.add("wide2");
  $("#nowho").onclick = () => n.remove(); n.onclick = e => { if (e.target === n) n.remove(); };
  $$("[data-who]", n).forEach(b => b.onclick = () => { const k = b.dataset.who, at = team.indexOf(k); if (at >= 0) team[at] = now; team[i] = k; seen.team = team.slice(); write(SEEN, seen); SND.play(at === i ? "tap" : "swap"); n.remove(); const y = window.scrollY; drawTitle(); window.scrollTo(0, y); const q = $(`[data-slot="${i}"]`); if (q) q.focus({ preventScroll: true }); });
}
const early0 = () => { const o = read(EARLY); try { return o && o.s && o.s.v === 4 && o.s.starter && o.s.map && o.s.party.every(p => PEOPLE[p.id] && p.skills.every(k => SK[k])) && (o.s.phase !== "fight" || !!AS.forecast(o.s)) ? o.s : null; } catch (e) { return null; } };
box.addEventListener("click", e => { const w = e.target.closest && e.target.closest("[data-watch],[data-skill]"); if (w) { if (w.dataset.skill) watchSkill(hero(), w.dataset.skill); else book(w.dataset.watch); } });
/* one skill, acted out by the rules */
function watchSkill(h, k) { if (!h || $(".sheet")) return; const n = sheet(`<div class="get">${ART.icon(k, AS.lvl(h, k))}<h2>${label(h, k)}</h2></div>${stage2(h.id, k, AS.power(h, k))}<p class="scap">${AS.says(h, k)}.</p><button class="btn" id="wsx">Close</button>`, SK[k].name); playStages(n); const shut = () => n.remove(); $("#wsx").onclick = shut; n.onclick = e => { if (e.target === n) shut(); }; }
{ let hold1 = 0, held2 = 0; const stop = () => clearTimeout(hold1); box.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest(".skill[data-k]"); held2 = 0; stop(); if (!b || busy || coach()) return; hold1 = setTimeout(() => { held2 = 1; watchSkill(hero(), b.dataset.k); }, 480); }); ["pointerup", "pointercancel", "pointerleave"].forEach(x => box.addEventListener(x, stop)); box.addEventListener("pointermove", e => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 8) stop(); }); box.addEventListener("click", e => { if (held2) { held2 = 0; e.stopPropagation(); e.preventDefault(); } }, true); box.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest(".skill[data-k]")) e.preventDefault(); }); }
function report(said) {
  const S = truth || s, H = home0(), R = book0(), who = p => `${nm(p.id)} ${p.hp}/${p.max}${p.path ? ", " + AS.pathOf(p).name + (p.big ? " (grown)" : "") : ""}: ${p.skills.map(k => label(p, k)).join(", ")}${p.items && p.items.length ? ". Carrying " + p.items.map(i => ITEMS[i].name).join(", ") : ""}`;
  return [`Angels' share, ${VERSION}`, "", said || "(nothing written)", "", "---", S && S.phase ? `Where: ${S.starter ? "Heidelberg" : `cellar ${S.floor + 1}, ${CELLARS[S.route[S.floor]].land}`}, ${S.phase}${S.at ? `, room ${S.at.join(".")}` : ""}${S.fight ? `, round ${S.fight.round}` : ""}. Level ${S.level || 0}, seed ${S.seed}, ${S.fights || 0} fights won, ${S.coins} coins, candle ${S.candle}/${S.wax}` : "Where: title page",
    ...(S && S.party ? S.party.map(who) : []), S && S.bottles && S.bottles.length ? "Wines: " + S.bottles.map(b => BOTTLES[b].name).join(", ") : "", S && S.fight ? "Enemies: " + S.fight.foes.map((f, i) => `${i + 1} ${foeName(f)} ${f.hp}/${f.max}`).join(", ") : "", S && S.trail ? "Last moves: " + S.trail.join("; ") : "",
    `This sitting: ${sat().n} runs started in ${Math.round((Date.now() - sat().at) / 60000)} minutes`, `Record: ${R.runs} runs, ${R.wins} won, best score ${R.score || 0}, ${H.n} crates opened`, slips.length ? "Errors: " + slips.join(" | ") : "Errors: none", `Screen: ${innerWidth}x${innerHeight}${matchMedia("(prefers-color-scheme: dark)").matches ? ", dark" : ""}`, `Browser: ${navigator.userAgent}`].filter((x, i) => x !== "" || i < 5).join("\n");
}
/* ---------- tips, from the front page ---------- */
function tips() {
  const L = Object.keys(PEOPLE).filter(k => met.has(k)), n = sheet(`<h2>Tips</h2><ul class="tipl">${NOTES.tips.slice(0, 3).map(x => `<li>${x}</li>`).join("")}</ul><h3>Your animals</h3><div class="tipa">${L.map(k => `<div><button class="tipp" data-say="${k}" aria-label="Hear ${nm(k)}">${ART.svg(k)}</button><div><b>${full(k)}</b> <span class="small">${star}${PEOPLE[k].home}</span><p>${NOTES.animals[k][0]}</p></div></div>`).join("")}</div><button class="btn" id="tipx">Close</button>`, "Tips"); n.classList.add("wide2");
  $("#tipx").onclick = () => n.remove(); n.onclick = e => { if (e.target === n) n.remove(); }; $$("[data-say]", n).forEach(b => b.onclick = () => SND.call(b.dataset.say)); $("[role=dialog]", n).scrollTop = 0;
}
/* ---------- the wine bar. The room itself is in bar.js ---------- */
function wineBar() {
  SND.play("page"); keepWine(); const H = home0(), last = H.last ? Object.assign({}, H.last) : null, sore = k => !!last && last.lost.includes(k); if (H.last && H.last.fresh) { H.last.fresh = 0; write(HOME, H); } const all = Object.values(CELLARS).flatMap(C => C.wines), wine = b => ({ b, name: BOTTLES[b].name, juice: WINES.all[b].juice, sparkling: WINES.all[b].shape === "champagne", get svg() { return WINES.draw(b, 0, "flask"); } }), L = Object.keys(PEOPLE).filter(k => met.has(k)), day = new Date().getDate();
  const form = (k, i) => { const F = AS.PATHS[k].filter(P => knows(P.k)), P = F.length && (i + day) % 2 ? F[(i + day) % F.length] : null; return ART.dressed({ id: k, path: P && !sore(k) ? P.k : "", big: P && !sore(k) ? 1 : 0 }); }, shelf = all.map(b => opened.has(b) ? wine(b) : null);
  return BAR.open({ pets: L.map((k, i) => ({ k, name: full(k), svg: form(k, i) })), shelf, wines: shelf.filter(Boolean), all: all.length, keeper: ART.svg("moritz"), sound: k => SND.call(k), still: still(), lines: barLines(), chat, stage, last, cheer: () => SND.phrase("best"), done: () => { const b = $("#barb"); if (b) { b.outerHTML = barTile(); $("#barb").onclick = wineBar; } }, note: b => cellar(b) });
}
function feedback() {
  $$(".sheet").forEach(x => x.remove()); const n = sheet(`<h2>Send feedback</h2><label for="fb">What happened, or what did you think?</label><textarea id="fb" rows="5"></textarea><p class="small">This copies your words, where you are in the run and your browser. Nothing is sent until you paste it.</p><details class="has fold"><summary>See what gets copied</summary><pre id="fbsee"></pre></details><p id="fbok" role="status"></p><button class="btn" id="fbcopy">Copy it</button><button class="btn ghost" id="fbshut">Close</button>`, "Send feedback");
  const T = $("#fb"), see = () => { $("#fbsee").textContent = report(T.value.trim()); }; T.oninput = see; see(); T.focus({ preventScroll: true }); $("#fbshut").onclick = () => n.remove();
  $("#fbcopy").onclick = async () => { const t = report(T.value.trim()); let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { const a = document.createElement("textarea"); a.value = t; n.appendChild(a); a.select(); try { ok = document.execCommand("copy"); } catch (e2) {} a.remove(); } if (!ok) { $("details", n).open = true; getSelection().selectAllChildren($("#fbsee")); } $("#fbok").textContent = ok ? "Copied. Paste it into a message." : "Your browser wouldn't copy it. Copy the text below yourself."; };
}
function drawTitle() {
  if (seen.team && seen.team.length === 4 && new Set(seen.team).size === 4 && seen.team.every(k => PEOPLE[k] && met.has(k))) team = seen.team.slice(); else if (!team.every(k => met.has(k))) team = AS.FIRST.slice();
  const big = 'style="font-size:18px;min-height:52px;padding:8px 26px"', four = team.length === 4, R = book0(), day = R.days[today()], old = seen.lesson || saved, early = early0(); leafEnd = 0; level = Math.min(level, R.top);
  box.innerHTML = `<div class="night${old ? " low lower" : ""}">${ART.title(four ? team.slice().reverse() : undefined)}</div><div class="wrap"><div class="pad">${old ? "" : `<p class="lead">The angels have drunk everything</p>`}${old ? "" : `<p class="tale" style="text-align:center">Take four animals through three countries and win the wine back.</p>`}${old && home0().boxes ? crateBar() : ""}${saved ? `<p class="row"><button class="btn" id="keep" ${big}>Keep going</button></p>` : ""}${old && R.runs ? ahead() : ""}${old ? fourBox() : ""}<p class="row">${"" ? `<button class="btn" id="keep" ${big}>Keep going</button>` : ""}${old ? `<button class="btn${saved ? " ghost" : ""}" id="start" ${saved ? "" : big} ${four ? "" : "disabled"}>${four ? (saved ? "New run" : "Go down") : `Pick ${4 - team.length} more`}</button><button class="btn ghost" id="daily">Today's run${day ? (day.won ? ": won" : ": lost") : ""}</button>` : `${early ? `<button class="btn" id="early" ${big}>Keep going</button>` : ""}<button class="btn${early ? " ghost" : ""}" id="learn" ${early ? "" : big}>${early ? "Start again" : "Open the book"}</button><button class="btn ghost" id="start" ${four ? "" : "disabled"}>${four ? "Skip the story" : `Pick ${4 - team.length} more`}</button>`}</p>${old ? `<div class="tiles">${barTile()}${bookTile()}${puzzleTile()}</div>` : ""}
    ${R.top ? `<div class="levels"><p class="small"><b>Level ${level}.</b> ${level > 1 ? `Everything in level ${level - 1}, plus: ${AS.LEVELS[level].replace(/^(?!Moritz)./, c => c.toLowerCase())}` : AS.LEVELS[level]}.${R.years && R.years[level] !== undefined ? ` Best so far: ${AS.YEARS[R.years[level]].name.toLowerCase()}.` : ""}</p><div class="lv" role="group" aria-label="Level">${AS.LEVELS.map((w, i) => i <= R.top ? `<button data-level="${i}" aria-pressed="${i === level}" aria-label="Level ${i}">${i}</button>` : "").join("")}</div></div>` : ""}
    <p class="row">${old ? '<button class="more" id="learn">Play the beginning again</button>' + (early ? '<button class="more" id="early">Keep going in Heidelberg</button>' : "") + '' : ""}<button class="more" id="tipsb">Tips</button><button class="more" id="snd">Sound: ${SND.on ? "on" : "off"}</button><button class="more" id="mus">Music: ${SND.tune ? "on" : "off"}</button>${lent() ? '<button class="more" id="mine">Bring back my progress</button><button class="more" id="next1">Start over for the next person</button>' : old ? '<button class="more" id="lend">Let someone else play</button>' : ""}</p>${R.runs ? `<p class="small" style="text-align:center">${R.wins} of ${R.runs} runs won.${R.score ? ` Best score: ${R.score}.` : ""}</p>` : ""}<p class="small" style="text-align:center"><button class="more" id="fbk"${OFF}>Send feedback</button> ${SITE ? "" : VERSION}</p>
    ${old && !home0().boxes ? crateBar() : ""}${old ? (orders(null), jobsBox(null)) : ""}${(N => old && N ? `<div class="goal"><span class="held1">${ART.svg(N.k)}${ART.svg("lock")}</span><span><small>Next to save</small><b>${full(N.k)}</b><small>${N.how}</small></span></div>` : "")(joinNext())}${!old ? "" : `<details class="has fold" id="pickd"${pickOpen ? " open" : ""}><summary>All the animals</summary>
    <div class="pick three">${Object.keys(PEOPLE).map(k => { const d = PEOPLE[k]; return met.has(k) ? `<div class="card"><button class="opt p" data-book="${k}"><span class="crew"><span>${ART.svg(k)}</span></span><span><b>${full(k)}</b><span class="small" style="display:block">${bit("heart", d.hp, "health")} ${star}${dots([d.home])}</span>${d.say}</span></button></div>` : `<div class="card"><div class="opt p locked"><span class="crew"><span>${ART.svg(k)}</span></span><span><b>${k === AS.nextJoin([...met]) ? "Next to save" : "Not found yet"}</b>${Object.values(AS.BEYOND).includes(k) ? `<span class="small" style="display:block">${howFind(k)}</span>` : ""}</span></div></div>`; }).join("")}</div>${!SITE && (!seen.full || met.size < Object.keys(PEOPLE).length || R.top < AS.LEVELS.length - 1) ? '<p class="small" style="text-align:center"><button class="more" id="all">Unlock everything, for testing</button></p>' : ""}</details>`}</div></div>`;
  if ($("#pickd")) $("#pickd").ontoggle = e => { pickOpen = e.currentTarget.open; };
  $$("[data-book]").forEach(b => b.onclick = () => book(b.dataset.book)); if ($("#all")) $("#all").onclick = () => { Object.keys(PEOPLE).forEach(meet); seen.forms = Object.values(AS.PATHS).flat().map(P => P.k); seen.ways = seen.forms.slice(); seen.foes = Object.keys(FOES).filter(k => !["cask", "lock"].includes(k)); seen.skills = Object.keys(SK); seen.things = Object.keys(ITEMS).filter(i => !ITEMS[i].frail); seen.full = 1; write(SEEN, seen); Object.keys(BOTTLES).forEach(b => opened.add(b)); write(FOUND, { open: [...opened] }); write(HOME, Object.assign(home0(), { open: AS.locks(), boxes: 0 })); const q = book0(); q.top = AS.LEVELS.length - 1; write(BOOK, q); const y = window.scrollY; drawTitle(); window.scrollTo(0, y); };
  $$("[data-slot]").forEach(b => b.onclick = () => pickFor(+b.dataset.slot));
  $$("[data-level]").forEach(b => b.onclick = () => { level = +b.dataset.level; const q = book0(); q.level = level; write(BOOK, q); const y = window.scrollY; SND.play("tap"); drawTitle(); window.scrollTo(0, y); });
  if ($("#daily")) $("#daily").onclick = daily; $("#mus").onclick = () => { SND.setTune(!SND.tune); $("#mus").textContent = `Music: ${SND.tune ? "on" : "off"}`; }; $("#snd").onclick = () => { SND.set(!SND.on); $("#snd").textContent = `Sound: ${SND.on ? "on" : "off"}`; };
  $$("[data-ahead]").forEach(b => b.onclick = () => aheadSheet(b.dataset.ahead)); $("#tipsb").onclick = tips; if ($("#barb")) $("#barb").onclick = wineBar; if ($("#pzt")) $("#pzt").onclick = puzzles;
  $("#fbk").onclick = feedback; crateTap(); $("#start").onclick = () => start(AS.newRun(useSeed(), team, { level, gift: R.runs ? 1 : 0, save: AS.seek([...met], team, level), met: [...met], open: home0().open })); if ($("#early")) $("#early").onclick = () => { const o = early; start(o); if (s.phase === "fight" && (s.fight.round > 1 || s.party.some(p => p.acted) || s.fight.swaps !== 1)) step = 99; draw(); }; $("#learn").onclick = () => { leafAt = 0; SND.play("page"); drawStory(); }; pickUp();
  /* each of these asks once more before it does anything */
  const twice = (id, words, f) => { const b = $(id); let sure2 = 0; if (b) b.onclick = () => { if (sure2) return f(); sure2 = 1; b.textContent = words; }; };
  twice("#lend", "Put your progress away and start fresh? Tap again", lend); twice("#next1", "Erase this person's progress? Tap again", nextGuest); twice("#mine", "Erase this person's progress and bring yours back? Tap again", giveMine);
  if (saved) $("#keep").onclick = () => { const o = saved; start(o.s); undo = o.undo || []; draw(); };
}

function tab() { const t = ["rules", "plan"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "play"; ["play", "rules", "plan"].forEach(k => { $("#" + k).hidden = k !== t; if (k === t) $("#t-" + k).setAttribute("aria-current", "page"); else $("#t-" + k).removeAttribute("aria-current"); }); document.body.classList.toggle("infight", t === "play" && !!s && s.phase === "fight"); window.scrollTo(0, 0); }
["play", "rules", "plan"].forEach(k => $("#t-" + k).onclick = () => { location.hash = k; tab(); });
addEventListener("hashchange", tab);
$("#rulesText").innerHTML = `<h2>Rules</h2><ul class="gist">${NOTES.gist.map(([k, x]) => `<li>${gl(k)}<span>${x}</span></li>`).join("")}</ul>${NOTES.rules.map((r, i) => `<details class="rule" id="r-${r.k}"><summary><h3><i>${i + 1}</i>${r.t}</h3></summary>${r.pics.length ? `<div class="guide">${r.pics.map(k => `<figure>${scene(k)}<figcaption><b>${SCENES[k].t}.</b> ${SCENES[k].say}</figcaption></figure>`).join("")}</div>` : ""}${r.more}</details>`).join("")}`; playScenes($("#rulesText")); $("#planText").innerHTML = SITE ? NOTES.about : NOTES.plan;

/* a save that no longer fits the rules is dropped, never shown */
const good = o => { try { if (!o || !o.s || o.s.v !== 4 || !o.s.map || !o.s.route || !o.s.party.length) return false; o.s.party.forEach(p => { if (!PEOPLE[p.id] || p.skills.some(k => !SK[k])) throw 0; p.skills = [...new Set(p.skills)]; if (p.big && p.path && !p.ult) { p.ult = 1; const k = AS.pathOf(p).ult; if (!p.skills.includes(k)) p.skills.push(k); } }); if (o.s.fight) { o.s.fight.foes.forEach(f => { if (!FOES[f.k]) throw 0; }); AS.forecast(o.s); } return true; } catch (e) { return false; } };
function boot(d) {
  const live = d && good(d) ? d : null, kept = read(KEY);
  if (live) { s = live.s; undo = live.undo || []; past = findPast(s); } else if (good(kept)) saved = kept; else if (kept) write(KEY, null);
  tab(); try { draw(); } catch (e) { s = null; saved = null; write(KEY, null); draw(); }
}
/* the pen strokes every drawing shares */
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${ART.defs()}</svg>`);
if (typeof WORDS !== "undefined") WORDS.start();
boot();
})();
