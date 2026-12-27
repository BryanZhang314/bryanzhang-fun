/* The skill each path teaches when the animal grows: what each one does, and that none can break a fight. node tests/learned.js */
const A = require("../engine.js"); let bad = 0;
const ok = (t, y) => { console.log((y ? "ok   " : "BAD  ") + t); if (!y) bad++; };
const own = {}; for (const id in A.PATHS) A.PATHS[id].forEach(P => { own[P.ult] = [id, P.k]; });
function fight(k, foes, l) {
  const [id, path] = own[k], s = A.newRun(5, [id].concat(["cooper", "auditor", "nun", "somm"].filter(x => x !== id).slice(0, 3)));
  const pack = foes || ["hound", "weeper", "hound", "weeper"]; s.fight = { foes: pack.map((f, i) => ({ u: 100 + i, k: f, hp: 60, max: 60, guard: 0, aim: 0, mean: 0, boss: A.FOES[f].boss ? 1 : 0, husk: f === "cask" ? 1 : 0 })), round: 1, swaps: 1, first: 0 }; s.phase = "fight";
  s.party.forEach(p => { Object.assign(p, { hp: 60, max: 60, nerve: 9, nmax: 9, guard: 0, acted: 0, cd: {}, once: {}, press: 0, boost: 0, thorn: 0, root: 0, trod: 0 }); });
  const h = s.party[0]; h.path = path; h.big = 1; h.skills = A.kitOf(h); h.up = { [k]: l || 0 }; s.party.splice(0, 1); s.party.splice(A.PEOPLE[id].home - 1, 0, h); s.fight.pos = {}; s.fight.foes.forEach((f, i) => { s.fight.pos[f.u] = i + 1; });
  return { s, h, F: s.fight.foes, use: t => A.act(s, id, k, t || A.SK[k].t), me: id };
}
const lost = f => f.max - f.hp;
ok("20 skills, two to an animal", Object.keys(own).length === 20);
for (const k in own) { const { h } = fight(k); if (!h.skills.includes(k)) ok(k + " is learned", 0); if (!A.SK[k].from.includes(A.PEOPLE[own[k][0]].home)) ok(k + " works from the starred place", 0); }
let x, a, b;
x = fight("door"); x.use(); a = x.s.party.filter(p => p !== x.h).map(p => p.hp).join(); A.endRound(x.s); ok("Bar the door: only Barley is hit", x.s.party.filter(p => p.id !== "cooper").map(p => p.hp).join() === a);
x = fight("drive"); a = x.F[0]; x.use(a.u); ok("Battering ram: front goes to the back, the rest are hurt", x.s.fight.foes[3] === a && x.s.fight.foes.slice(0, 3).every(f => lost(f) === 5));
x = fight("warrant"); a = x.F[1]; x.use(a.u); A.endRound(x.s); b = a.hp; A.endRound(x.s); ok("Death warrant: nothing this round, half next round", b === 60 && a.hp === 30);
x = fight("carry"); a = x.F[0]; x.use(a.u); A.act(x.s, "cooper", "mallet", a.u); b = lost(a); A.endRound(x.s); const c1 = lost(a); A.endRound(x.s); ok("Carry it forward: half comes back next round", b > 0 && !x.h.acted && c1 === b && lost(a) === b + Math.ceil(b / 2));
x = fight("raise"); ok("Bring them round: barred when nobody fell", !x.use()); b = x.s.party.find(p => p.id === "cooper"); b.items = ["key"]; b.hp = 0; A.settle && 0; x.F.forEach(f => { f.turned = 1; }); A.endRound(x.s); a = x.s.party.length; const bag = x.s.bag.length, lostN = x.s.lost.length; ok("Bring them round: back in the line, with their items and off the list of the lost", a === 3 && x.use() && x.s.party.length === 4 && x.s.lost.length === lostN - 1 && x.s.bag.length === bag - 1 && x.s.party[3].hp === 5); ok("Bring them round: once", !x.use());
x = fight("second"); x.s.bottles = ["brut"]; x.s.str = { brut: 1 }; ok("Second glass: the wine counts twice", A.targets(x.s, x.h, "second").includes("brut") && A.has(x.s, "brut") === 1 && x.use("brut") && A.has(x.s, "brut") === 2);
x = fight("snare"); x.use(x.F[1].u); a = x.F[0]; ok("Snare: nobody hurt where it's set", !lost(x.F[1])); A.act(x.s, "cooper", "mallet", a.u); ok("Snare: whoever steps there is hurt and stuck", x.s.fight.foes[1] === a && lost(a) >= 15 && a.stuck && !x.s.fight.snare);
x = fight("muster"); a = x.F.map(f => f.u).reverse().join(); x.use(); ok("Round them up: the line is turned", x.s.fight.foes.map(f => f.u).join() === a);
x = fight("shake"); x.h.press = 3; x.use(); x.h.acted = 0; ok("Shake it: doubled, no Pop", x.h.press === 8 && A.bar(x.s, x.h, "pop"));
x = fight("spray"); x.use(); a = lost(x.F[3]); x = fight("spray"); x.h.trod = 4; x.use(); ok("Spray: harder after moving", lost(x.F[3]) === a + 4);
x = fight("burnall"); x.s.candle = 6; x.use(); ok("Burn it all: 3 for each candle, and it's dark", x.F.every(f => lost(f) === 18) && !x.s.candle); x.s.door = { gives: [] }; x.s.at = [0, 0]; x.s.fight.foes = []; A.settle(x.s); ok("Burn it all: it comes back after the fight", x.s.candle === 6);
x = fight("relight"); x.s.candle = 2; x.use(); ok("New candle: full", x.s.candle === x.s.wax); x.s.candle = 1; x.h.acted = 0; x.h.once = {}; ok("New candle: not again in this cellar", !x.use()); x.s.floor++; ok("New candle: ready in the next", !A.bar(x.s, x.h, "relight"));
x = fight("hedge"); x.use(); A.endRound(x.s); ok("Hedge: hitting anyone hurts", x.F.some(f => lost(f) >= 4));
x = fight("downline"); x.use(); ok("Down the line: all hit, Hilda in front", x.s.party[0] === x.h && x.F.every(f => lost(f) >= 4));
x = fight("cross", ["hound", "weeper", "hound"]); a = [1, 2].map(p => A.moveOf(x.F[p - 1], p).name); x.use(x.F[0].u); b = [1, 2].map(p => A.moveOf(x.F[p - 1], p).name); ok("Crossed wires: blows swapped, then back", a[0] !== a[1] && b[0] === a[1] && b[1] === a[0]); A.endRound(x.s); ok("Crossed wires: over next round", !x.F.some(f => f.mask));
x = fight("allmine", ["cask", "hound"]); x.F[0].wine = "white"; x.use(100); ok("All for me: everyone's share, and still a turn", x.h.guard === 8 && !x.h.acted && !x.F[0].wine);
x = fight("smash", ["hound", "cask", "hound", "cask"]); x.use(); ok("Smash the lot: no casks left, neighbours hurt by each", !x.s.fight.foes.some(f => f.k === "cask") && lost(x.F[0]) === 6 && lost(x.s.fight.foes.find(f => f.u === 102)) === 12);
x = fight("holdto"); a = x.F[0]; b = A.moveOf(a, 1).name; const aim = A.aimOf(a, 1, x.s).join(); x.use(a.u); A.endRound(x.s); x.s.fight.foes.splice(0, 1); x.s.fight.foes.push(a); ok("Hold to it: same move, same places, from anywhere", A.moveOf(a, 4).name === b && A.aimOf(a, 4, x.s).join() === aim && a.held === 4);
x = fight("again"); A.act(x.s, "auditor", "redpen", 100); A.act(x.s, "cooper", "mallet", 100); a = 0; x.F.forEach(f => { a += lost(f); }); x.use(); b = 0; x.F.forEach(f => { b += lost(f); }); ok("Say that again: the last two again, about half", b > a && b < 2 * a);
x = fight("dose"); a = x.F[0]; a.sour = 3; a.sourN = 4; x.use(a.u); ok("Full dose: all of it now", lost(a) === 16 && !a.sour);
/* a boss, a copy and a mirror for every one of them, and the forecast has to agree with what happens */
const boss = Object.keys(A.FOES).find(k => A.FOES[k].boss && k !== "tun"); let crash = [], lied = [];
for (const k in own) for (const l of [0, 1, 2]) for (const pack of [null, [boss, "hound"], ["cask", "hound", "cask", "weeper"], ["hound"]]) for (const extra of ["", "mirror", "copy"]) {
  try {
    const y = fight(k, pack, l), s = y.s; s.bottles = ["brut"]; s.str = { brut: 1 }; s.fight.foes.forEach(f => { if (f.husk) f.wine = "red"; else { f.sour = 2; f.sourN = 2; } }); y.h.press = 2; s.candle = 5; s.fight.dead = [Object.assign(A.person("sealer"), { hp: 0 })]; if (extra === "mirror") y.h.items = ["mirror"];
    s.fight.said = [{ k: "redpen", l: 0, t: 100 }]; const t = A.targets(s, y.h, k)[0]; if (t === undefined || A.bar(s, y.h, k)) continue; if (!A.act(s, y.me, k, t)) continue; if (extra === "copy" && s.phase === "fight") { const p = A.person("platy"); Object.assign(p, { hp: 30, max: 30, acted: 0, cd: {}, once: {}, guard: 0, press: 0, boost: 0 }); p.skills = ["mimic"]; s.party[3] = p; if (!A.bar(s, p, "mimic")) A.act(s, "platy", "mimic", "self"); }
    for (let r = 0; r < 3 && s.phase === "fight"; r++) { const f = A.forecast(s).after; A.endRound(s); if (s.phase === "fight" && f.fight && f.party.map(p => p.hp).join() !== s.party.map(p => p.hp).join()) lied.push(k + l + extra); if (s.phase === "fight" && s.fight.foes.some(q => !Number.isFinite(q.hp))) crash.push(k + " NaN"); s.party.forEach(p => { if (!Number.isFinite(p.hp + p.guard + p.nerve)) crash.push(k + " NaN"); }); }
  } catch (e) { crash.push(k + l + extra + " " + e.message + " " + String(e.stack).split("\n")[1]); }
}
ok("none of them breaks a fight " + [...new Set(crash)].slice(0, 6).join(" | "), !crash.length); ok("the preview of the round is right " + [...new Set(lied)].slice(0, 8), !lied.length);
/* what's on offer always makes sense, however the shopping goes, and nobody has a skill twice */
{ let off = 0, odd = 0, dup = 0, paths = 0; for (let i = 0; i < 500; i++) { let r = i * 7 + 1; const rnd = n => (r = (r * 16807) % 2147483647) % n, s = A.newRun(i, i % 2 ? A.FIRST : ["cooper", "somm", "hedger", "sealer"]), n = A.next(s)[0]; s.coins = 9999; s.fights = 1; s.map[0][n].t = "shop"; A.enter(s, n);
  for (let k = 0; k < 14; k++) { s.fights = k + 1; if (A.forks(s)) { A.choose(s, rnd(2)); paths++; } else if (A.buds(s)) A.grow(s); s.shop.of.forEach(x => { if (x.k) { off++; if (A.stale(s, x)) odd++; } }); const L = s.shop.of.map((x, j) => j).filter(j => s.shop.of[j].k && !s.shop.of[j].sold); if (L.length) A.buy(s, L[rnd(L.length)]); else A.buy(s, "again"); s.party.forEach(p => { if (new Set(p.skills).size !== p.skills.length) dup++; }); } }
  ok("no offer of something they have, across " + off + " offers and " + paths + " paths", !odd && !dup, [odd, dup]); }
/* every improvement changes the words, so none does nothing */
for (const id in A.PEOPLE) A.PEOPLE[id].kit.concat(A.PATHS[id].map(P => P.ult)).forEach(k => { for (const l of [0, 1]) if (A.SK[k].say(l) === A.SK[k].say(l + 1)) ok(k + " improves", 0); });
console.log("bad " + bad); process.exit(bad ? 1 : 0);
