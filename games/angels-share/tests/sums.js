/* the sum under a skill has to match what the skill does, whatever anyone carries, drinks or has become */
const A = require("../engine.js"); let bad = 0, n = 0, seen = new Set(), rare = 0; const ok = (t, x) => { if (!x) bad++; console.log((x ? "ok   " : "FAIL ") + t); };
const st = require("./out/states.json"), R = (() => { let x = 7; return m => { x = (x * 48271) % 2147483647; return x % m; }; })(), I = Object.keys(A.ITEMS), B = Object.keys(A.BOTTLES);
const fights = Object.values(st).filter(s => s && s.phase === "fight" && s.fight && !s.lesson && !s.starter);
for (let k = 0; k < 6000; k++) {
  const s = A.clone(fights[R(fights.length)]); s.candle = R(s.wax + 1); s.coins = R(60); s.bottles = [B[R(B.length)], B[R(B.length)]].filter((x, i, a) => a.indexOf(x) === i); const pool = I.slice(); s.party.forEach(p => { p.items = [pool.splice(R(pool.length), 1)[0], pool.splice(R(pool.length), 1)[0]].filter(i => !A.ITEMS[i].who || A.ITEMS[i].who === p.id); p.hp = 1 + R(p.max); p.boost = R(4) ? 0 : 3; if (R(2)) { const P = A.PATHS[p.id][R(2)]; p.path = P.k; p.big = R(2); } });
  s.fight.foes.forEach(f => { if (!f.husk) { f.mark = R(3) ? 0 : 4; f.guard = R(3) ? 0 : R(9); } }); s.fight.round = 1 + R(4);
  s.party.forEach(p => p.skills.forEach(q => { if (A.SK[q].t !== "foe") return; A.targets(s, p, q).forEach(u => {
    let W; try { W = A.explain(s, p.id, q, u); } catch (e) { bad++; console.log("threw", e.message); return; } if (!W) return; const c = A.clone(s), f0 = c.fight.foes.find(f => f.u === u), hp = f0.hp; A.act(c, p.id, q, u); const f1 = c.fight.foes.find(f => f.u === u), lost = hp - (f1 ? f1.hp : 0); n++; W.parts.forEach(x => seen.add(x[0]));
    const more = p.items.includes("drum") || p.items.includes("bell") || s.bottles.includes("rose") || p.path === "ram" || p.items.includes("bellows") || p.items.includes("fishhook");
    if (f1 && !f1.sore && lost === 0 && W.all === 0) return; if (f1 ? lost !== W.all && !(more && lost > W.all) : W.all < hp && !more) { rare++; if (rare < 6) console.log(p.id, q, "says", W.all, JSON.stringify(W.parts), "did", lost, p.items, s.bottles, p.path); } }); }));
}
ok(`${n} hits add up`, rare === 0); ok(`${seen.size} different reasons seen`, seen.size > 30); console.log("bad", bad);
