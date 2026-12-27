/* The starter cellar, played many times by a careful, a careless and a random player. node tests/starter.js <runs> */
const A = require("../engine.js"), N = +process.argv[2] || 60;
const sum = (ev, e) => ev.filter(x => x.e === e).reduce((a, x) => a + x.n, 0);
const moves = s => { const out = []; s.party.forEach(h => { if (!h.acted) h.skills.concat(s.starter > 6 ? ["steady", "step"] : []).forEach(k => { if (!A.bar(s, h, k)) A.targets(s, h, k).forEach(t => out.push([h.id, k, t])); }); }); if (s.starter > 3) s.party.slice(1).forEach((p, i) => out.push(["swap", s.party[i].id, p.id])); return out; };
const go = (s, [a, k, t]) => a === "swap" ? A.freeSwap(s, k, t) : A.act(s, a, k, t);
const worth = s => { if (!A.live(s).length || s.phase !== "fight") return 999; const f = A.forecast(s); return -A.live(s).reduce((a, x) => a + x.hp + 5 + 6 * (x.hoops || 0), 0) - 1.6 * sum(f.ev, "hurt") - 15 * f.ev.filter(e => e.e === "fall").length + s.candle * .6 - s.fight.foes.filter(x => x.k === "lock").reduce((a, x) => a + 2 * x.hp + 10, 0); };
const R = {}; let bad = 0; const PLAY = { careful: 0, careless: .35, random: 1 };
for (const who in PLAY) { const L = R[who] = { lost: Array(8).fill(0), rounds: Array(8).fill(0), idle: 0, dark: 0 };
  for (let n = 0; n < N; n++) {
    const s = A.newStarter(); s.r = n * 7919 + 1; let q = n * 31 + 7; const rnd = m => (q = (q * 16807) % 2147483647) % m; let g = 0;
    while (s.phase !== "taught" && g++ < 900) {
      if (s.phase === "map") { const N = A.next(s); if (N.length !== 1 || !A.enter(s, N[0])) { bad++; break; } continue; } if (s.phase === "step") { const c = s.cards[0]; if (!A.step(s, c.t === "lesson" ? rnd(A.pupils(s).length) : rnd(2), s.party[rnd(s.party.length)].id)) { bad++; break; } if (c.t === "broke" && s.phase !== "taught") bad++; continue; }
      if (s.phase === "tale") { A.stay(s); continue; } if (s.phase === "told") { A.on(s); continue; } if (s.phase === "reward") { A.take(s, 0); continue; } if (s.phase === "shop") { const o = rnd(2); if (!A.buy(s, o)) bad++; else A.equip(s, s.shop.of[o].i, s.party[rnd(4)].id); A.buy(s, "mend"); A.leave(s); continue; } if (s.phase === "again") { if (L.lost[s.starter] > 6 * N) break; L.lost[s.starter]++; A.step(s); continue; }
      const at = s.starter; L.rounds[at]++; if (!s.candle) L.dark++; if (JSON.stringify(A.clone(s)).includes("NaN")) bad++;
      for (let z = 0; z < 9 && s.phase === "fight" && A.live(s).length; z++) { const M = moves(s).filter(m => go(A.clone(s), m)); if (!M.length) break; if (rnd(100) < PLAY[who] * 100) { const m = M[rnd(M.length)]; go(s, m); continue; } const now = worth(s), best = M.map(m => { const c = A.clone(s); go(c, m); return [worth(c) + (m[0] === "swap" ? -1 : 0), m]; }).sort((a, b) => b[0] - a[0])[0]; if (best[1][0] === "swap" && best[0] <= now) { const o = M.filter(m => m[0] !== "swap"); if (!o.length) break; go(s, o[0]); } else go(s, best[1]); }
      if (!A.live(s).length) A.settle(s); else { L.idle += s.party.filter(p => !p.acted).length; A.endRound(s); }
    }
    if (g >= 900 && who !== "random") bad++; if (s.phase === "taught" && (s.party.length !== 4 || s.party.map(p => p.skills.length).join() !== "3,3,3,3")) bad++;
  }
  console.log(who.padEnd(9), "rounds", (L.rounds.reduce((a, x) => a + x) / N).toFixed(0), "a fight", L.rounds.slice(1).map((x, i) => (x / (N + L.lost[i + 1])).toFixed(1)).join(" "), "| fights lost per 100", L.lost.slice(1).map((x, i) => Math.round(100 * x / (N + x))).join(" "), "| idle turns a run", (L.idle / N).toFixed(1), "dark rounds", (L.dark / N).toFixed(1));
}
console.log("bad", bad); process.exit(bad ? 1 : 0);
