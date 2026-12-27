/* Test players. node bots.js <bot> <runs> <firstSeed> */
const AS = require("../engine.js"); const { clone } = AS;
const line = s => s.party.map(p => p.id);

/* how good things look once the creatures have had their turn */
function score0(s0, o) {
  const s = clone(s0); let v = 0;
  if (o.blind) { /* only counts damage done */ return -AS.live(s0).reduce((a, f) => a + f.hp + 4, 0) + s0.party.reduce((a, p) => a + p.hp * .1, 0); }
  if (!AS.live(s).length) v += 60; else AS.endRound(s, true);
  s.party.forEach(p => { v += 25 + p.hp * 2 + 6 * Math.min(1, p.hp / 6) + p.nerve * .9 + (p.nerve <= 2 ? -3 : 0) + (p.press || 0) * 1.1 + (p.boost || 0) * .9 - (p.bolt ? 6 : 0) - (p.hurt || 0) * 1.5 + (p.path === "wall1" ? p.guard * .7 : 0); });
  AS.live(s).forEach(f => { v -= (5 + f.hp * 1.5) * (o.turtle ? .3 : o.rush ? 2 : 1) + (f.wind || 0) + (f.dry || 0) * 2; if (f.sour) v += f.sour * f.sourN * 1.1; /* what is still owed */ if (f.due) v += Math.min(f.hp, Math.ceil(f.hp / (f.boss ? 5 : 2)) + (f.dueN || 0)) * 1.2; if (f.tab) v += Math.min(f.hp, Math.ceil((f.took || 0) / 2) + f.tab - 1) * 1.4; if (f.vow) v += f.vow; if (f.owe) v += Math.min(f.hp, f.owe) * 1.4; v += (f.seal || 0) * 4; if (f.wine && !f.old && AS.drinker(c, f)) v -= 3; });
  if (!AS.live(s).length && AS.live(s0).length) v += 40;
  if (s.fight && s.fight.snare) v += 5; if (s.fight && s.fight.glass) v += 8;
  v += o.noCandle ? 0 : s.candle * 1.1 - (s.candle < 4 ? (4 - s.candle) * 5 : 0);
  return v;
}
function opts(s, o) {
  const out = [], P = s.party;
  for (const h of P) if (!h.acted) for (const k of h.skills.concat("step", "steady", "share")) {
    if (process.env.NOULT && ULT.includes(k) || process.env.ONLY && ULT.includes(k) && !process.env.ONLY.split(",").includes(k) || o.noMove && MOVES.includes(k) || o.ban && o.ban.includes(k)) continue;
    if (!AS.bar(s, h, k)) for (const t of AS.targets(s, h, k)) out.push([h.id, k, t]);
  }
  if (!o.noMove) for (let i = 0; i < P.length - 1; i++) if (s.fight.swaps) out.push(["swap", P[i].id, P[i + 1].id]);
  return out;
}
const MOVES = ["step", "decant"], ULT = Object.values(AS.PATHS).flat().map(P => P.ult); /* NOULT=1 plays without the skills learned on growing */
const play = (s, a) => a[0] === "swap" ? AS.freeSwap(s, a[1], a[2]) : AS.act(s, a[0], a[1], a[2]);

function round(s, o, rng) {
  if (o.random) { for (let g = 0; g < 8 && AS.live(s).length; g++) { const a = opts(s, o); if (!a.length) break; play(s, a[Math.floor(rng() * a.length)]); } return; }
  const score = (c, q) => score0(c, q) - (q.leave || !c.fight || c.phase !== "fight" || !c.fight.captive ? 0 : c.fight.foes.filter(f => f.k === "lock").reduce((t, f) => t + 12 + 1.2 * f.hp, 0));
  let beam = [{ s, v: -1e9, seq: [] }], best = { v: score(s, o), seq: [] };
  for (let d = 0; d < 7; d++) {
    const next = new Map();
    for (const b of beam) for (const a of opts(b.s, o)) {
      const c = clone(b.s); if (!play(c, a)) continue; const v = score(c, o), key = JSON.stringify([c.party, c.fight.foes, c.candle]);
      if (!next.has(key)) next.set(key, { s: c, v, seq: b.seq.concat([a]) });
    }
    if (!next.size) break; beam = [...next.values()].sort((x, y) => y.v - x.v).slice(0, o.beam || 10);
    if (beam[0].v > best.v) best = beam[0]; if (o.greedy) break;
  }
  best.seq.forEach(a => { play(s, a); if (o.count) o.count(a); });
  if (o.greedy && AS.live(s).length && best.seq.length) round(s, o, rng);
}
/* choices between fights */
const GOOD = { spindle: 8, shoes: 7, mirror: 9, tooth: 5, boots: 5, goose: 5, purse: 7, stove: 5, briar: 5, bean: 5, snuffer: 2, drum: 6, thread: 7, apple: 8, bell: 5, box: 4, doll: 6, match: 5, stick: 7, dance: 4, cauldron: 4, slipper: 7, key: 8, crown: 6, crumbs: 3, ladle: 3, quilt: 5, sugar: 3, nail: 5, darn: 3, mat: 5, broom: 3, salt: 3, weather: 5, fishhook: 4, bellows: 5, watch: 6, pin: 6, spyglass: 6, stub: 5, cloth: 8, raven: 8, club: 8, band: 8, blotter: 7, rind: 7, lantern: 6, wire: 7, skeleton: 7, trumpet: 7, chain: 5, cat: 4, straw: 5, walnut: 5, ginger: 5, thimble: 5, horn: 7, glass: 4, snow: 6, cudgel: 9, cup: 8, hips: 8, ring: 8, gloves: 6, flute: 6, coat: 4 };
const STRIKE = { cooper: 2, auditor: 4, somm: 1, ratter: 5, turner: 4, nun: 5, hedger: 3, thief: 3, sealer: 4, platy: 4 };
/* who a thing suits: hitters get the hitting things, the front gets the rest, and nobody carries a third */
function fit(i, h) { if (/walnut|ginger|thimble|coat/.test(i)) return 10 - (h.items || []).length * 4 + (/cooper|hedger/.test(h.id) ? 4 : 0); const n = (h.items || []).length, fr = /cooper|hedger/.test(h.id) ? 4 : 0; return 10 - n * 4 + (/stove|briar|bean|doll|bell/.test(i) ? fr : /drum/.test(i) ? 3 : i === "box" ? (h.id === "turner" ? 5 : 1) : STRIKE[h.id]); }
const LIKE = { roll: 5, recount: 6, balance: 5, goodyear: 5, salts: 2, plug: 3, bait: 4, flush: 3, shards: 5, rack: 6, snuff: 3, vigil: 2, pop: 6, mallet: 5, wall: 5, burn: 6, terrier: 4, redpen: 4, pour: 5, hook: 2, tally: 3, quarter: 5, corkshot: 2, corkscrew: 3, whistle: 2, decant: 2, psalm: 4, trim: 3, writeoff: 4, hoop: 3, dare: 4, bristle: 5, charge: 5, quills: 5, pincushion: 4, misdirect: 4, siphon: 4, shell: 4, pocket: 4, slip: 3, stamp: 5, crack: 6, slide: 4, melt: 3, hush: 4, spur: 5, mimic: 7, bill: 5, egg: 7, sense: 5, door: 5, drive: 6, warrant: 5, carry: 5, raise: 3, second: 2, snare: 4, muster: 3, shake: 4, spray: 7, burnall: 5, relight: 3, hedge: 5, downline: 6, cross: 4, allmine: 4, smash: 5, holdto: 3, again: 6, dose: 4 };
const BOT = { brut: 7, oldvine: 7, magnum: 5, reserve: 8, rose: 3, table: 2, oak: 5, half: 4, late: 4, night: 6, growth: 6, missing: 5, own: 7, blanc: 4, chablis: 5, gamay: 6, malbec: 5, sancerre: 4, fino: 3, madeira: 3, zin: 4, sauv: 5, pinot: 6, asti: 3, gruner: 6, hermit: 6, ice: 5, comman: 4, dorn: 6, alba: 3, verde: 5, dao: 6, talha: 4, bika: 5, somlo: 4, vill: 6, brun: 8, px: 7, ribera: 7, tawny: 5, eszen: 7, szam: 6, sap: 9, rka: 5 };
function between(s, o, rng) {
  if (s.pop) AS.popped(s, s.floor < 1);
  /* PATH1=wall1,exec picks those. NOPATH=1 picks none. Otherwise it is a coin toss */
  if (!process.env.NOGROW) while (AS.grow(s));
  if (!process.env.NOPATH) for (let p; p = AS.forks(s);) { const want = (process.env.PATH1 || "").split(","), i = AS.PATHS[p.id].findIndex(x => want.includes(x.k)); AS.choose(s, i < 0 ? Math.floor(rng() * 2) : i); }
  const r = n => Math.floor(rng() * n), hurtN = s.party.reduce((a, p) => a + p.max - p.hp, 0), bad = s.party.reduce((a, p) => a + p.nmax - p.nerve, 0);
  if (!o.drinker) for (let j = 2; j >= 0; j--) { const x = AS.racked(s)[j]; if (x && (AS.stage(x.b, x.age) > AS.KEEP[x.b].length || s.floor > 2 || s.floor === 2 && s.at && s.at[0] > 2)) AS.open(s, j); }
  const down = x => !o.drinker && x && x.t === "bottle" && (o.layer ? s.floor < 2 : s.floor < 1 || s.floor < 2 && (AS.KEEP[x.b] || [9])[0] < 4);
  if (s.phase === "reward") { const of = s.offer.of; if (o.randomRun) return AS.take(s, r(of.length)); if (s.offer.t === "wear") return AS.take(s, of.map((x, i) => [x.p ? fit(s.offer.i, s.party.find(p => p.id === x.p)) : 0, i]).sort((a, b) => b[0] - a[0])[0][1]); const v = x => x.t === "item" ? GOOD[x.i] : x.t === "bottle" ? BOT[x.b] : x.t === "purse" ? 2.2 : x.t === "path" ? 6.500 : LIKE[x.k] + (x.t === "hone" ? .5 : x.t === "twist" ? .9 : 0); { const z = of.map((x, i) => [v(x), i]).sort((a, b) => b[0] - a[0])[0][1]; return AS.take(s, z, down(of[z])); } }
  const weak = hurtN / s.party.reduce((a, p) => a + p.max, 0);
  if (s.phase === "map") {
    const go = AS.next(s); if (o.randomRun) return AS.enter(s, go[r(go.length)]);
    const v = n => n && n.save && !o.leave ? 40 : n === 0 ? 5 : n.t === "fight" ? 7 - weak * 14 - n.pack.length * .5 : n.t === "hard" ? (o.brave ? 30 : o.timid ? -20 : 12 - weak * 45) : n.t === "supper" ? 4 + weak * 34 + (s.party.length < 4 ? 20 : 0) : n.t === "shop" ? Math.min(13, s.coins / 4) + weak * 6 : n.t === "rack" ? 8 : 6 + weak * 10;
    const from = s.at ? s.at[0] + 1 : 0, best = (y, x) => v(AS.dark(s, y) ? 0 : s.map[y][x]) + (y < s.map.length - 1 ? .8 * Math.max(...s.map[y][x].to.map(q => best(y + 1, q))) : 0);
    if (o.way) { const w = go.filter(x => s.map[from][x].way === o.way); if (w.length) return AS.enter(s, w.map(x => [best(from, x), x]).sort((a, b) => b[0] - a[0])[0][1]); }
    return AS.enter(s, go.map(x => [best(from, x), x]).sort((a, b) => b[0] - a[0])[0][1]);
  }
  if (s.phase === "shop") {
    if (o.noShop) return AS.leave(s);
    if (o.randomRun) { for (let g = 0; g < 3; g++) AS.buy(s, r(s.shop.of.length)); return AS.leave(s); }
    for (let g = 0; g < 12; g++) { const v = x => x.sold || x.cost > s.coins ? -1 : x.t === "item" ? GOOD[x.i] : x.t === "dusty" ? 5 : x.t === "back" ? (x.o.t === "bottle" ? BOT[x.o.b] * 1.2 : x.o.t === "memory" ? 5 : 6) : x.t === "bottle" ? BOT[x.b] * 1.2 : x.t === "path" ? 6 : LIKE[x.k] + .3, best = s.shop.of.map((x, i) => [v(x), i]).sort((a, b) => b[0] - a[0])[0]; if (weak > .3 && AS.buy(s, "mend")) continue; if (s.candle < s.wax - 4 && AS.buy(s, "wax")) continue; if (best && best[0] >= 4.5) { AS.buy(s, best[1], down(s.shop.of[best[1]])); continue; } if (s.coins > 34 && AS.buy(s, "again")) continue; break; }
    return AS.leave(s);
  }
  if (s.phase === "tale") {
    const c = AS.chairs(s); if (c.length) return AS.join(s, c[0]); if (o.randomRun) return rng() < .8 ? AS.stay(s) : AS.pass(s);
    const was = s.party.map(p => p.id), val = (p, [k, n]) => { const gap = p.max + (p.hurt || 0) - p.hp; return k === "hp" ? (n > 0 ? Math.min(n, gap) : p.hp + n < 4 ? -9 : n * 1.2) : k === "cure" ? (p.hurt || 0) * 1.6 : k === "nerve" ? (n > 0 ? Math.min(n, p.nmax - p.nerve) * .8 : p.nerve + n < 2 ? -6 : n * .9) : k === "coins" ? n * .35 : k === "candle" ? (n > 0 ? Math.min(n, s.wax - s.candle) * 1.3 : n) : k === "wax" ? n * 2.5 : k === "bottle" ? 9 : k === "hone" ? 6 : k === "learn" ? 6 : k === "wound" ? -4 : k === "max" ? n * 1.8 : k === "feather" ? 5 : k === "map" ? 2 : k === "allhp" ? n * 2 : n * 1.5; };
    const perms = L => L.length < 2 ? [L] : L.flatMap((x, i) => perms(L.filter((_, j) => j !== i)).map(q => [x].concat(q))); let top = [-1e9];
    for (const L of o.stiff ? [was] : perms(was)) { s.party.sort((a, b) => L.indexOf(a.id) - L.indexOf(b.id)); const v = AS.spots(s).reduce((a, q, i) => a + (s.party[i] ? q.x.reduce((c, x) => c + val(s.party[i], x), 0) : 0), 0); if (v > top[0]) top = [v, L]; }
    s.party.sort((a, b) => top[1].indexOf(a.id) - top[1].indexOf(b.id)); const ok = top[0] > 0 ? AS.stay(s) : AS.pass(s); s.party.sort((a, b) => was.indexOf(a.id) - was.indexOf(b.id)); return ok;
  }
  if (s.phase === "told") return AS.on(s);
  if (s.phase === "road") return AS.travel(s, r(s.roads.length));
  if (s.phase === "share") {
    if (!AS.settled(s)) { if (o.randomRun) return AS.pay(s, r(s.share.length)); const v = x => x.t === "light" ? 5 : x.t === "courage" ? 5 : x.t === "years" ? 9 : x.t === "bottle" ? BOT[x.b] * 1.4 : LIKE[x.k] * (1.2 + AS.lvl(s.party.find(p => p.id === x.p), x.k)); return AS.pay(s, s.share.map((x, i) => [v(x), i]).sort((a, b) => a[0] - b[0])[0][1]); }
    if (o.gamble) return AS.pay(s, 0); return AS.go(s);
  }
}
const TEAMS = { seal: ["cooper", "sealer", "ratter", "nun"], plat: ["cooper", "platy", "auditor", "nun"], new2: ["hedger", "sealer", "platy", "auditor"], new3: ["cooper", "sealer", "platy", "thief"], std: ["cooper", "auditor", "ratter", "nun"], t: ["cooper", "auditor", "ratter", "turner"], b: ["cooper", "somm", "auditor", "nun"], c: ["cooper", "ratter", "somm", "turner"], d: ["cooper", "auditor", "turner", "nun"], e: ["somm", "auditor", "ratter", "nun"], hil: ["hedger", "auditor", "ratter", "nun"], wan: ["cooper", "thief", "ratter", "nun"], both: ["hedger", "thief", "auditor", "nun"], two: ["cooper", "hedger", "ratter", "nun"], hb: ["hedger", "auditor", "somm", "turner"], wb: ["cooper", "thief", "somm", "turner"], nf2: ["thief", "auditor", "ratter", "nun"], nf3: ["somm", "thief", "auditor", "nun"], nofront: ["auditor", "ratter", "turner", "nun"] };
const BOTS = {
  planner: {}, brave: { brave: 1 }, timid: { timid: 1 }, noshop: { noShop: 1 }, stiff: { stiff: 1 }, layer: { layer: 1 }, drinker: { drinker: 1 }, gamble: { gamble: 1 }, greedy: { greedy: 1 }, leaver: { leave: 1 }, blind: { blind: 1 }, noswap: { noMove: 1 }, nopush: { still: 1 }, still: { noMove: 1, still: 1 }, loud: { way: "loud" }, quiet: { way: "quiet" }, wine: { way: "wine" }, pinbright: { pin: 7 }, pindim: { pin: 2 }, turtle: { turtle: 1 }, rush: { rush: 1 }, nowhistle: { ban: ["whistle"] }, nocandle: { noCandle: 1 }, randomrun: { randomRun: 1 }, random: { random: 1, randomRun: 1 }
};
function run(seed, bot, team, hook) {
  const o = BOTS[bot]; AS.test.still = o.still ? 1 : 0; let q = seed * 7919 + 13; const rng = () => (q = (q * 16807) % 2147483647) / 2147483647;
  let bossHp; const s = AS.newRun(seed, TEAMS[team || "std"], { level: +process.env.LV || 0, gift: process.env.GIFT ? 1 : 0, save: process.env.SAVE || "", open: process.env.OPEN === undefined ? undefined : process.env.OPEN.split(",") }); /* SAVE=somm puts Pinot on the map to be saved */
  for (let g = 0; g < 400 && s.phase !== "end"; g++) {
    if (o.pin !== undefined) s.candle = Math.min(o.pin, s.wax);
    if (hook) hook(s); if (s.phase === "fight") { if (s.fight.boss && s.fight.round === 1 && bossHp === undefined) bossHp = s.party.reduce((a, p) => a + p.hp, 0) / s.party.reduce((a, p) => a + p.max + (p.hurt || 0), 0) * s.party.length / 4; }
    if (s.phase === "fight") { round(s, o, rng); if (!AS.live(s).length) AS.settle(s); else { if (s.fight.round > 40) { s.phase = "end"; s.won = 0; s.stuck = 1; break; } AS.endRound(s); } }
    else if (!between(s, o, rng)) throw Error("stuck in " + s.phase);
  }
  s.bossHp = bossHp; return s;
}
module.exports = { run, BOTS, TEAMS };
if (require.main === module) {
  const [, , bot, n, from, team] = process.argv; let bh = 0, bn = 0, w = 0, fl = [0, 0, 0, 0], by = {}, r = 0, lost = 0, f = 0, stuck = 0; const t = Date.now();
  for (let i = 0; i < +n; i++) { const s = run(+from + i, bot, team); w += s.won || 0; if (s.bossHp) { bh += s.bossHp; bn++; } (s.beat || []).forEach(k => { by[k] = by[k] || [0, 0]; by[k][0]++; }); if (!s.won && s.fight && s.fight.boss) { const k = s.bosses[s.floor]; by[k] = by[k] || [0, 0]; by[k][1]++; } if (!s.won) fl[s.floor]++; else lost += s.lost.length; r += s.rounds || 0; f += s.fights || 0; stuck += s.stuck || 0; }
  console.log(JSON.stringify({ bot, team: team || "std", runs: +n, wins: w, diedOn: fl, stuck, roundsPerRun: +(r / n).toFixed(1), fights: +(f / n).toFixed(1), bossHp: +(bh / bn).toFixed(2), lostPerWin: +(lost / (w || 1)).toFixed(2), bosses: by, sec: Math.round((Date.now() - t) / 1000) }));
}
