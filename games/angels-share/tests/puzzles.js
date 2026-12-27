/* Each one-round puzzle: is there a way to win it, and is there none with the same animal before its path? Tries every order of play, so it is slow (a few minutes).
   node tests/puzzles.js [key] */
const A = require("../engine.js"), Z = require("../puzzles.js"), slim = s => { const o = Object.assign({}, s); delete o.log; delete o.uid; return JSON.stringify(o); };
function winnable(k, P, lim) {
  const seen = new Set(); let n = 0, out = false;
  const won = s => s.phase === "end" ? !!s.won : !A.live(s).some(f => f.hp > 0);
  (function go(s) {
    if (out || n > lim) return; if (won(s)) return void (out = true); if (s.phase !== "fight") return;
    const key = slim(s); if (seen.has(key)) return; seen.add(key); n++;
    s.party.forEach(h => { if (h.acted || out) return; h.skills.concat("step", "steady").forEach(x => { if (out || !A.SK[x] || A.bar(s, h, x)) return; A.targets(s, h, x).forEach(t => { if (out) return; const c = A.clone(s); if (A.act(c, h.id, x, t)) go(c); }); }); });
    if (s.fight.swaps > 0) for (let i = 0; i < s.party.length - 1 && !out; i++) { const c = A.clone(s); if (A.freeSwap(c, c.party[i].id, c.party[i + 1].id)) go(c); }
    if (!out) { const c = A.clone(s); A.endRound(c); if (won(c)) out = true; }
  })(A.newPuzzle(k, P)); return { out, full: n <= lim };
}
let bad = 0; const all = []; Object.keys(A.PATHS).forEach(id => A.PATHS[id].forEach(x => all.push([id, x])));
all.forEach(([id, x]) => { if (process.argv[2] && process.argv[2] !== x.k) return; const P = Z[x.k]; if (!P) { bad++; return console.log(x.k, "MISSING"); }
  const a = winnable(x.k, P, 400000), Q = Object.assign({}, P, { team: P.team.map(t => t[0] === id ? [id, "", 0, t[3].filter(k => k !== x.ult), t[4]] : t) }), b = winnable(x.k, Q, 150000), ok = a.out && !b.out && b.full; if (!ok) bad++;
  console.log(x.k, a.out ? "can be won" : "CAN'T BE WON", b.out ? "BUT ALSO WITHOUT THE FORM" : b.full ? "and not without the form" : "(gave up looking without the form)"); });
/* the answers behind the hints, and the warm-ups */
for (const k in Z) for (const [w, P] of [["", Z[k]], [" warm-up", Z[k].warm]]) { const s = A.newPuzzle(k, P); let y = !!P && Array.isArray(P.sol); (P.sol || []).forEach(([who, x, to, at]) => { if (who === "swap") { y = A.freeSwap(s, x, to) && y; return; } const f = A.FOES[to] && (at ? s.fight.foes[at - 1] : s.fight.foes.find(q => q.k === to)), T = A.targets(s, s.party.find(p => p.id === who), x); y = !!A.act(s, who, x, f ? f.u : to || T[0]) && y; }); if (s.phase === "fight") A.endRound(s); if (!(y && s.phase === "end" && s.won)) { bad++; console.log("the answer to", k + w, "DOESN'T WORK"); } }
console.log("bad", bad); process.exit(bad ? 1 : 0);
