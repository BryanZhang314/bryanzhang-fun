/* going back: plays runs on the page by pressing things. Before each fight it undoes some of the choices since the last one and checks each earlier moment comes back exactly. A round that has ended, a won fight and a lost run must stay. */
const { JSDOM, VirtualConsole } = require("jsdom"), fs = require("fs"), A = require("../engine.js"), D = require("path").join(__dirname, "..") + "/", html = fs.readFileSync(D + "index.html", "utf8").replace(/<script src=.*<\/script>/g, "").replace(/<link rel="stylesheet".*>/, "");
let bad = 0; const ok = (n, c, x) => { if (!c) { bad++; console.log("BAD", n, x === undefined ? "" : JSON.stringify(x).slice(0, 300)); } else console.log("ok  ", n); };
const KEY = "angels-share-rough-v4", SEEN = {}; "places cask left wine corks age pegs light home still kick thirst wound story".split(" ").forEach(k => SEEN["s-" + k] = 1); Object.assign(SEEN, { lesson: 1, order: 9, rules: A.RULES });
function open(store) {
  const vc = new VirtualConsole(); vc.on("jsdomError", e => { bad++; console.log("ERR", (e.detail && e.detail.stack || e.message).slice(0, 400)); });
  const w = new JSDOM(html, { url: "https://example.test/", runScripts: "outside-only", virtualConsole: vc }).window; w.matchMedia = () => ({ matches: true }); w.scrollTo = () => {}; Object.entries(store).forEach(([k, v]) => v && w.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v)));
  w.eval(["engine.js", "sprites.js", "looks.js", "wines.js", "notes.js", "cries.js", "sound.js", "bar.js", "talk.js", "puzzles.js", "words.js", "ui.js"].map(f => fs.readFileSync(D + f, "utf8")).join("\n").replace("const hot = window.claude", "window.__e = c => eval(c); const hot = window.claude")); return w;
}
const all = w => { const o = {}; for (let i = 0; i < w.localStorage.length; i++) { const k = w.localStorage.key(i); o[k] = w.localStorage.getItem(k); } return o; };
const press = (w, rnd) => {
  const d = w.document, q = x => d.querySelector(x), Q = x => [...d.querySelectorAll(x)], pick = L => L[Math.floor(rnd() * L.length)], sheet = Q(".sheet").pop(); if (sheet) { const L = [...sheet.querySelectorAll("button:not([disabled]):not(#pzx)")].filter(b => !/Close/.test(b.textContent)); if (L.length) { pick(L).click(); return; } sheet.remove(); return; }
  if (w.__e('s.phase === "fight"')) { if (rnd() < .12) { w.__e("endRound()"); w.__e("s && s.phase === 'fight' && sure && endRound()"); return; } const L = Q(".who.can:not(.husk),.skill:not(.no):not([disabled]),#use").concat(rnd() < .3 ? Q(".us .who:not(.done)") : []); if (L.length && rnd() < .93) pick(L).click(); else { w.__e("endRound()"); w.__e("s && s.phase === 'fight' && sure && endRound()"); } return; }
  const L = Q("#play button:not([disabled]),#play [data-n]").filter(b => !/^(menu|cellarb|corkc|back1|fbk|again|more1|four2|barb|fell-.)$/.test(b.id) && !b.closest("details,.rack,.sheet")); if (L.length) pick(L).click();
};
/* the page watches itself for new words, and only tidies up after when it gets a moment */
const tick = () => new Promise(r => setTimeout(r, 0));
(async () => {
let steps = 0;
const PARTS = ["phase", "at", "floor", "fights", "r", "candle", "coins", "party", "bag", "bottles", "laid", "offer", "shop", "tale", "fight", "lost", "gone"], state = w => { const o = JSON.parse(w.__e("JSON.stringify(s)")); return JSON.stringify(PARTS.map(k => o[k])); }, HOMES = { corks: 0, boxes: 0, n: 1, open: [] };
let late = 0, fromFight = 0;
for (let n = 0; n < +(process.argv[2] || 4); n++) {
  let g = n * 7919 + 13; const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647, run = A.newRun(300 + n, ["cooper", "auditor", "ratter", "nun"]); run.party.forEach(p => { p.max += 60; p.hp = p.max; });
  let w = open({ [KEY]: { s: run, undo: [] }, "angels-share-seen": SEEN, "angels-share-home": HOMES }); w.document.querySelector("#keep").click(); let miss = 0, m = 0;
  for (let i = 0; i < 400 && w.__e("s && s.phase !== 'end'"); i++) {
    press(w, rnd); await tick(); if (!w.__e("!!s")) { ok("still in the run", 0); break; } if (w.__e("(s.phase === 'told' || s.phase === 'fight' && s.fight.round > 1) && canBack()")) late++;
    /* now and then, go all the way back and forward again: every stop on the way must be one the run was really at */
    if ((i % 9 === 4 || i % 4 === 1 && w.__e("s.phase === 'fight'")) && w.__e("canBack() && !document.querySelector('.sheet')")) { const L = JSON.parse(w.__e("JSON.stringify(past)")).map(o => JSON.stringify(PARTS.map(k => o[k]))).reverse(); if (rnd() < .2) { const w2 = open(all(w)); w.close(); w = w2; w.document.querySelector("#keep").click(); await tick(); }
      for (const x of L) { if (w.__e("s.phase === 'fight'")) { fromFight++; w.__e("undo = []; drawFight()"); w.document.querySelector("#undo").click(); } else if (rnd() < .5 && w.document.querySelector("#back1") && !w.document.querySelector(".sheet")) w.document.querySelector("#back1").click(); else w.__e("goBack()"); await tick(); m++; if (state(w) !== x) { miss++; if (miss < 3) console.log("  differs", x.slice(0, 200), state(w).slice(0, 200)); } if (rnd() < .4) break; } }
  }
  w.close(); steps += m; ok(`run ${n}: ${m} steps back, ${miss} wrong`, m > 3 && !miss);
}
ok(`nothing to go back to after round one (${late})`, !late); ok(`and out of a fight and back to the map ${fromFight} times`, fromFight > 2);
/* a story room: swaps and walking past can be undone, but not once you've seen how it turned out */
for (const k of ["casks", "supper", "well"]) { const run = A.newRun(5, ["cooper", "auditor", "ratter", "nun"]); run.map[0].forEach(n => { n.t = k === "supper" ? "supper" : "tale"; if (k !== "supper") n.k = k; n.q = 0; }); const w = open({ [KEY]: { s: run, undo: [] }, "angels-share-seen": SEEN, "angels-share-home": HOMES }), q = x => w.document.querySelector(x); q("#keep").click(); for (let i = 0; i < 6 && !q("#enter"); i++) { const b = [...w.document.querySelectorAll("#play .btn")].find(x => x.textContent === "Go on"); if (b) b.click(); await tick(); }
  q("#enter").click(); const at0 = w.__e("s.phase + (s.tale && s.tale.k)"), before = w.__e("canBack()"); q(".stand1[data-p]").click(); w.document.querySelectorAll(".stand1[data-p]")[1].click(); const swapped = w.__e("s.party[0].id"); q("#back1").click(); const undone = w.__e("s.phase + s.party[0].id"); q("#pass").click(); const passed = w.__e("s.phase !== 'told' && canBack()"); q("#back1").click(); q("#stay").click(); const told = w.__e("s.phase"), shut = w.__e("!canBack()") && !q("#back1"); if (q("#on")) q("#on").click(); ok(`${k}: final once you've seen it`, at0 === "tale" + k && before && swapped !== "cooper" && undone === "talecooper" && passed && told === "told" && shut && w.__e("!canBack()"), [at0, before, swapped, undone, passed, told, shut]); w.close(); }
/* see the enemies, go back, change the line, go in again: same enemies, new line. Then losing is losing */
{ const run = A.newRun(5, ["cooper", "auditor", "ratter", "nun"]), w = open({ [KEY]: { s: run, undo: [] }, "angels-share-seen": SEEN, "angels-share-home": HOMES }), q = x => w.document.querySelector(x); q("#keep").click(); for (let i = 0; i < 6 && !q("#enter"); i++) { const b = [...w.document.querySelectorAll("#play .btn")].find(x => x.textContent === "Go on"); if (b) b.click(); await tick(); }
  q("#enter").click(); const foes = () => w.__e("JSON.stringify(s.fight.foes.map(f => [f.k, f.hp]))"), F = foes(); q('.skill[data-k="wall"]').click(); q("#use").click(); ok("undo takes back the skill first", q("#undo").textContent === "Undo"); q("#undo").click(); ok("then the button goes back to the map", /Go back/.test(q("#undo").textContent)); q("#undo").click(); ok("on the map", w.__e("s.phase") === "map");
  w.document.querySelectorAll(".camp [data-p]")[0].click(); w.document.querySelectorAll(".camp [data-p]")[1].click(); q("#enter").click(); ok("same enemies, new line", foes() === F && w.__e("s.party[0].id") === "auditor");
  w.__e("sure = true; endRound()"); ok("after round one there's no going back", w.__e("!canBack()") && q("#undo").disabled); let i = 0; while (w.__e("s.phase === 'fight'") && i++ < 60) { w.__e("s.party.forEach(p => { p.hp = 1; }); sure = true; endRound()"); } const R = JSON.parse(w.localStorage.getItem("angels-share-record")); ok("losing ends the run", w.__e("s.phase") === "end" && R.runs === 1 && w.__e("!canBack()"), R.runs); ok("and it's gone from the title page", !open(all(w)).document.querySelector("#keep")); }
console.log(steps, "steps undone"); console.log("bad", bad); process.exit(bad ? 1 : 0);
})();
