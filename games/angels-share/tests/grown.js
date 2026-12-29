/* growing: does each path do more once the animal has grown, and by what its card says? Every pair is [first form, grown] */
const A = require("../engine.js"), fs = require("fs"); let bad = 0; const ok = (n, c, x) => { console.log(c ? "ok  " : "BAD ", n, x === undefined ? "" : JSON.stringify(x)); if (!c) bad++; };
const who = (s, id) => s.party.find(p => p.id === id), at = (s, i) => s.fight.foes[i], T = ["cooper", "auditor", "ratter", "nun"];
/* a fight with this animal on path i, grown or not. set changes things before anyone acts */
function Q(id, i, g, k, set) {
  const team = T.includes(id) ? T.slice() : ["cooper", "auditor", "nun"]; if (!T.includes(id)) team.splice(A.PEOPLE[id].home - 1, 0, id);
  const s = A.newRun(5, team), h = who(s, id); s.phase = "map"; s.fights = 1; h.up[h.skills[0]] = 1; A.choose(s, i); h.up = {}; h.big = g; s.candle = 5;
  const n = A.next(s)[0]; s.map[0][n].t = "fight"; s.map[0][n].pack = ["weeper", "weeper", "weeper", "weeper"]; A.enter(s, n); s.candle = 5;
  s.fight.foes.forEach(f => { f.hp = f.max = 90; f.guard = 0; f.mean = 0; f.soft = 1; f.ease = 1; }); s.party.forEach(p => { p.guard = 0; p.max = p.hp = 30; p.items = []; }); if (k && !h.skills.includes(k)) h.skills.push(k); if (set) set(s, h); return s;
}
const lost = (s, u) => 90 - (s.fight.foes.find(f => f.u === u) || { hp: 0 }).hp, hold = s => s.fight.foes.forEach(f => { f.held = 99; });
const two = (n, f, more, base) => { const a = f(0), b = f(1); ok(n, b === a + more && (base === undefined || a === base), [a, b]); };
/* when */
{ const s = A.newRun(5, T), h = who(s, "nun"); s.fights = 1; h.up = { burn: 2, trim: 1 }; A.choose(s, 0); ok("not in the same moment as the pick", !A.buds(s)); s.fights = 2; ok("after the next fight", A.buds(s) === h); }
{ const s = A.newRun(5, T), h = who(s, "nun"); s.fights = 1; h.up.burn = 1; A.choose(s, 0); h.up.burn = 2; ok("not at two improvements", !A.buds(s)); h.up.trim = 1; ok("at three, straight away", A.buds(s) === h); A.grow(s); ok("only once", h.big === 1 && !A.buds(s)); ok("and the words change", A.ruleOf(h) !== A.pathOf(h).say); ok("a saved game keeps it", JSON.parse(JSON.stringify(s)).party.find(p => p.id === "nun").big === 1); }
/* what */
const strike = (id, k, by) => (i, g, set) => { const s = Q(id, i, g, k, set), u = at(s, 0).u; A.act(s, id, k, u); return lost(s, u); };
two("Ram: 5 a place", g => strike("cooper", "mallet")(1, g), 4);
two("Wall: 1 for every guard", g => strike("cooper", "mallet")(0, g, (s, h) => { h.guard = 8; }), 4);
{ const f = g => { const s = Q("auditor", 0, g, 0, s => { at(s, 0).hp = 1; }); A.act(s, "auditor", "redpen", at(s, 0).u); return !!who(s, "auditor").acted; }; ok("Executioner: any creature", f(0) && !f(1)); }
two("Bookkeeper: 7", g => { const s = Q("auditor", 1, g), v = at(s, 1).u; A.act(s, "auditor", "redpen", at(s, 0).u); A.act(s, "nun", "burn", v); return lost(s, v); }, 3);
two("Nurse: twice the guard", g => { const s = Q("somm", 0, g, "pour", s => { s.party.forEach(p => { p.hp = 28; }); }); A.act(s, "somm", "pour", "cooper"); return who(s, "cooper").guard; }, 5, 5);
two("Taster: 5", g => { const s = Q("somm", 1, g, "pour"); A.act(s, "somm", "pour", "cooper"); return who(s, "cooper").boost; }, 2, 3);
two("Trapper: all the others", g => { const s = Q("ratter", 0, g, 0, s => { Object.assign(at(s, 0), { hp: 1, sour: 3, sourN: 4 }); }); A.act(s, "nun", "burn", at(s, 0).u); return s.fight.foes.filter(f => f.sour).length; }, 2, 1);
two("Herder: 5 less", g => { const s = Q("ratter", 1, g), u = at(s, 0).u; A.act(s, "ratter", "terrier", u); return s.fight.foes.find(f => f.u === u).held; }, 2, 3);
two("Saver: 2 a pressure", g => { const s = Q("turner", 0, g, 0, (s, h) => { h.press = 3; hold(s); }); A.endRound(s); return who(s, "turner").guard; }, 5, 5);
two("Shaker: 4", g => { const s = Q("turner", 1, g, 0, (s, h) => { h.press = 0; }); A.freeSwap(s, s.party[2].id, "turner"); return who(s, "turner").press; }, 2, 2);
two("Wildfire: 2 candle", g => { const s = Q("nun", 0, g, 0, s => { at(s, 0).hp = 1; }); A.act(s, "nun", "burn", at(s, 0).u); return s.candle; }, 1);
two("Keeper: 4 guard", g => { const s = Q("nun", 1, g, 0, s => { s.fight.foes.splice(2); s.candle = 8; hold(s); }); A.endRound(s); return s.party[3].guard; }, 2, 2);
two("Bramble: 4 guard a blow", g => { const s = Q("hedger", 0, g, 0, s => { s.fight.foes.splice(2); s.fight.foes.forEach(f => Object.assign(f, { k: "corkling", mean: 5, lure: "hedger", aim: 0 })); }), h = who(s, "hedger"); A.endRound(s, true); return h.hp; }, 2);
two("Roller: 5", g => strike("hedger", "charge")(1, g, s => { s.party.push(s.party.shift()); s.fight.stood = s.party.map(p => p.id); }), 3);
two("Trickster: 12", g => { const s = Q("thief", 0, g, 0, s => { s.fight.foes.splice(1); const f = Object.assign(at(s, 0), { k: "racker", aim: 0 }); s.fight.foes.unshift({ ...f, u: 901, k: "cask", husk: 1 }, { ...f, u: 902, k: "cask", husk: 1 }); }), u = at(s, 2).u; A.act(s, "thief", "misdirect", u); A.endRound(s, true); return lost(s, u); }, 6, 6);
two("Drinker: 6", g => strike("thief", "siphon")(1, g), 3);
two("Breaker: both", g => { const s = Q("sealer", 0, g, 0, s => { Object.assign(at(s, 1), { seal: 2, hp: 1 }); }); A.act(s, "nun", "burn", at(s, 1).u); return s.fight.foes.reduce((x, f) => x + (f.seal || 0), 0); }, 2, 2);
const blow = (id, i, x) => g => { const s = Q(id, i, g, 0, s => Object.assign(at(s, 0), { k: "racker", mean: 9 }, x)); return A.blowOf(s, at(s, 0), A.moveOf(at(s, 0), 1)); };
two("Notary: 2 a seal", blow("sealer", 1, { seal: 2 }), -2); two("Stinger: 4 less", blow("platy", 1, { sour: 2, sourN: 1 }), -2);
two("Echo: 6 guard", g => { const s = Q("platy", 0, g, "mimic"); A.act(s, "cooper", "hoop", at(s, 1).u); A.act(s, "platy", "mimic", "self"); return who(s, "platy").guard; }, 3, 3);
/* every form is whole, and everything can be worn */
{ const D = __dirname + "/../", ART = new Function(fs.readFileSync(D + "sprites.js", "utf8").replace(/if \(typeof module.*$/m, "") + ";\n" + fs.readFileSync(D + "looks.js", "utf8") + ";return ART;")(); let n = 0;
  for (const k in A.ITEMS) if (!ART.wearable(k)) { n++; console.log("no drawing for", k); }
  for (const id in A.PATHS) A.PATHS[id].forEach(P => { if (ART.form(id, P.k, 1).lost) { n++; console.log("a piece is missing from", P.k); } for (const big of [0, 1]) for (const k in A.ITEMS) if (/undefined|NaN/.test(ART.dressed({ id, path: P.k, big, items: [k, "crown", "boots"] }))) { n++; console.log("bad drawing", P.k, k); } }); ok("every form and everything carried is drawn", !n); }
console.log("bad", bad); process.exit(bad ? 1 : 0);
