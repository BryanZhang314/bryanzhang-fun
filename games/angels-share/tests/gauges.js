/* Do the counters tell the truth? Every hit in real runs is checked against what the counter said just before it. */
const A = require("../engine.js"), B = require("./bots.js"); let n = 0, bad = {}; const seen = {};
const say = (k, c) => { n++; seen[k] = (seen[k] || 0) + 1; if (!c) bad[k] = (bad[k] || 0) + 1; };
for (let i = 0; i < 14; i++) B.run(730001 + i, "greedy", ["std", "both", "plat", "seal"][i % 4], s => {
  if (s.phase !== "fight" || s.lesson) return; const c = A.clone(s); if (!c.party.length) return;
  c.party.forEach(p => { p.items = []; }); c.party[0].items = ["stick", "mirror"]; if (c.party[1]) c.party[1].items = ["spindle", "tooth"]; c.bottles = ["brut", "ribera", "sancerre"];
  for (let g = 0; g < 6; g++) {
    const h = c.party.find(p => !p.acted); if (!h || !A.live(c).length) break; const k = h.skills.find(k => !A.bar(c, h, k) && A.targets(c, h, k).length); if (!k) { h.acted = 1; continue; }
    const st = A.gauge(c, h, "stick"), mi = A.gauge(c, h, "mirror"), br = A.gauge(c, null, "brut"), sa = A.gauge(c, null, "sancerre"), was = c.fight.hits || 0; if (!A.act(c, h.id, k, A.targets(c, h, k)[0])) break;
    const z = (c.fight.zap || []).map(x => x[1]), hits = (c.fight.hits || 0) - was;
    if (hits) { say("stick", !st.on || z.includes("stick")); if (hits === 1) say("stick quiet", st.on === z.includes("stick")); say("brut", !!br.on === z.includes("b:brut")); say("sancerre", !!sa.on === z.includes("b:sancerre")); }
    if (h === c.party.find(p => p.items.includes("mirror")) && mi.off) say("mirror used", !z.includes("mirror"));
  }
});
console.log("checked", n, JSON.stringify(seen), "wrong", JSON.stringify(bad));
