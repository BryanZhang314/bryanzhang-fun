/* Angels' share: the rules. No page code in here, so the test players can run the same file. */
var AS = (() => {
  const clone = o => JSON.parse(JSON.stringify(o));
  const ALL = [1, 2, 3, 4];
  const WAX = 8; /* how much candle a cellar starts with */
  /* how the light changes a fight. bright: your hits do more. dim: their blows do more, and a win pays double.
     Walking into a room burns 1, and it only fills up again in the next cellar */
  const BRIGHT = 6, DIM = 3, WALK = 1;
  const pull = s => Math.min(3, s.floor + 1); /* 1 in the first cellar, 2 in the second, 3 after that */
  const glowOf = n => n >= BRIGHT ? "bright" : n > DIM ? "steady" : n > 0 ? "dim" : "out";
  const START = 2; /* how many skills each animal has in the starter cellar. They learn the third there, and a real run begins with all three */
  const LEAD = 2; /* guard that whoever stands in place 1 starts each round with */

  /* every roll comes from s.r, so a run with the same number plays out the same way */
  function rnd(s) { s.r = (s.r + 0x6D2B79F5) | 0; let t = Math.imul(s.r ^ (s.r >>> 15), 1 | s.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
  function shuffle(s, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  /* ---------- the crew, animals all. kit: the first three are known at the start, the other two can be taught ---------- */
  const PEOPLE = {
    cooper:  { name: "Barley", animal: "bear", job: "cooper",        hp: 16, nerve: 6, home: 2, gift: "Whoever is in place 1 takes 2 less from every blow", best: "Front", say: "Guards the others and knocks creatures back.", kit: ["mallet", "wall", "hoop", "roll", "plug"] },
    auditor: { name: "Maud", animal: "magpie", job: "auditor",       hp: 11, nerve: 7, home: 3, gift: "Her hits do 2 more", best: "Middle", say: "Marks a creature so it takes more damage, then finishes it.", kit: ["tally", "redpen", "writeoff", "recount", "balance"] },
    somm:    { name: "Pinot", animal: "pig", job: "sommelier",     hp: 16, nerve: 7, home: 3, gift: "Whatever he pours gives back 3 more", best: "Anywhere", say: "Mends the others and moves them around.", kit: ["corkscrew", "pour", "decant", "goodyear", "salts"] },
    ratter:  { name: "Tess", animal: "terrier", job: "ratcatcher",    hp: 12, nerve: 6, home: 2, gift: "Her hits poison for 2 a round", best: "Middle", say: "Drags creatures out of place and poisons them.", kit: ["terrier", "hook", "bait", "whistle", "flush"] },
    turner:  { name: "Fizz", animal: "frog", job: "bottle turner", hp: 12, nerve: 6, home: 4, gift: "He gains 1 pressure every round", best: "Back", say: "Saves up pressure for one big hit.", kit: ["quarter", "pop", "corkshot", "shards", "rack"] },
    nun:     { name: "Lucy", animal: "lamb", job: "lamp sister",   hp: 11, nerve: 8, home: 3, gift: "Burn doesn't use any candle", best: "Back", say: "Burns candle to hurt creatures, and can win some back.", kit: ["burn", "psalm", "trim", "snuff", "vigil"] },
    hedger:  { name: "Hilda", animal: "hedgehog", job: "hedge keeper", hp: 17, nerve: 6, home: 1, gift: "Anything that hits her takes 2", best: "Front", say: "Draws attacks, and hurts whatever hits.", kit: ["dare", "bristle", "charge", "quills", "pincushion"] },
    thief:   { name: "Wanda", animal: "weasel", job: "wine thief", hp: 10, nerve: 7, home: 2, gift: "The first blow on her each round only does half", best: "Middle", say: "Makes blows land in the wrong place.", kit: ["misdirect", "siphon", "shell", "pocket", "slip"] },
    sealer:  { name: "Selma", animal: "seal", job: "wax sealer", hp: 14, nerve: 7, home: 1, gift: "Stamp puts on 1 more seal", best: "Middle", say: "Stamps wax seals on creatures, then cracks them all at once.", kit: ["stamp", "crack", "slide", "melt", "hush"] },
    platy:   { name: "Plonk", animal: "platypus", job: "cellar hand", hp: 13, nerve: 6, home: 4, gift: "His hits do 2 more", best: "Anywhere", say: "Copies whatever the last animal did, and has a venomous spur.", kit: ["spur", "mimic", "bill", "egg", "sense"] }
  };

  /* ---------- skills. from: where they must stand. at: which creature places it reaches. n(l): the main number at level l ---------- */
  const SK = {
    /* cooper */
    mallet:   { name: "Mallet", from: [1, 2], t: "foe", at: [1, 2], n: l => 4 + 2 * l, say: l => `${4 + 2 * l} damage and knock it back a place`, fx(s, h, f, l) { hit(s, h, f, 4 + 2 * l); shove(s, f, h.path === "ram" ? 2 : 1); } },
    wall:     { name: "Stave wall", from: [1, 2], t: "self", say: l => `${5 + 2 * l} guard for Barley and whoever stands behind`, fx(s, h, _, l) { if (h.path === "wall1") { s.party.forEach(p => { p.guard += 5 + 2 * l; }); return; } h.guard += 5 + 2 * l; const b = s.party[s.party.indexOf(h) + 1]; if (b) b.guard += 5 + 2 * l; } },
    hoop:     { name: "Hoop", from: [1, 2, 3], t: "foe", at: [1, 2, 3], say: l => `2 damage, and its blow this round does ${3 + 2 * l} less. Hoops add up`, fx(s, h, f, l) { f.held = (f.held || 0) + 3 + 2 * l; hit(s, h, f, 2); } },
    roll:     { name: "Barrel roll", from: [1, 2, 3], t: "all", at: [1, 2, 3], cd: 2, say: l => `${3 + l} damage to places 1, 2 and 3`, fx(s, h, _, l) { foesAt(s, [1, 2, 3]).forEach(f => hit(s, h, f, 3 + l)); } },
    plug:     { name: "Plug the leak", from: ALL, t: "friend", say: l => `${6 + 2 * l} guard for one of you`, fx(s, h, p, l) { p.guard += 6 + 2 * l; } },
    /* auditor */
    tally:    { name: "Tally", from: [2, 3, 4], t: "foe", at: ALL, say: l => `${2 + l} damage, then every hit on it does ${2 + l} more this round`, fx(s, h, f, l) { hit(s, h, f, 2 + l); f.mark = Math.max(f.mark || 0, 2 + l); } },
    redpen:   { name: "Red pen", from: [1, 2, 3], t: "foe", at: [1, 2, 3], say: l => `${4 + 2 * l} damage`, fx(s, h, f, l) { hit(s, h, f, 4 + 2 * l); } },
    writeoff: { name: "Write off", from: ALL, t: "foe", at: ALL, ok: (f, l) => f.hp <= 5 + 2 * l && !f.boss && !f.husk, no: "Nobody weak enough", say: l => `Strike off a creature with ${5 + 2 * l} health or less, whatever its guard`, fx(s, h, f) { f.hp = 0; sweep(s); } },
    recount:  { name: "Recount", from: [2, 3, 4], t: "acted", cd: 2, say: l => `Someone who has acted acts again, and their next hit does 3 more${l ? `. They get ${3 * l} guard` : ""}`, fx(s, h, p, l) { p.acted = 0; p.boost = (p.boost || 0) + 3; p.guard += 3 * l; } },
    balance:  { name: "Balance", from: [2, 3, 4], t: "friend", once: 1, free: 1, say: l => `Give back ${l ? "all" : "half"} the health someone is missing${l > 1 ? ", and 5 guard" : ""}. Once a fight, and it doesn't use Maud's turn`, fx(s, h, p, l) { heal(p, Math.ceil((p.max - p.hp) / (l ? 1 : 2))); if (l > 1) p.guard += 5; } },
    /* sommelier */
    corkscrew:{ name: "Corkscrew", from: [1, 2, 3], t: "foe", at: [1, 2], say: l => `${5 + 2 * l} damage, ignoring guard, and 3 guard for Pinot`, fx(s, h, f, l) { h.guard += 3; f.guard = 0; hit(s, h, f, 5 + 2 * l); } },
    pour:     { name: "Pour", from: [2, 3, 4], t: "friend", say: l => `Give back ${4 + 2 * l} health`, fx(s, h, p, l) { const n = 4 + 2 * l + (h.id === "somm" && home(s, h) ? 3 : 0); mends(s, h, p, n); if (h.path === "nurse") rest(s, p, q => mends(s, h, q, Math.ceil(n / 2))); } },
    decant:   { name: "Decant", from: ALL, t: "other", say: l => `Trade places with anyone. You both get ${3 + 2 * l} guard`, move: 1, fx(s, h, p, l) { swap(s.party, h, p); h.guard += 3 + 2 * l; p.guard += 3 + 2 * l; } },
    goodyear: { name: "Good year", from: [2, 3, 4], t: "ready", say: l => `Their next hit this round does ${6 + 2 * l} more`, fx(s, h, p, l) { p.boost = (p.boost || 0) + 6 + 2 * l; } },
    salts:    { name: "Smelling salts", from: [2, 3, 4], t: "friend", say: l => `Give back ${4 + 2 * l} nerve and ${3 + l} health`, fx(s, h, p, l) { calm(p, 4 + 2 * l); mends(s, h, p, 3 + l); } },
    /* ratcatcher */
    terrier:  { name: "Dash in", from: [2, 3, 4], t: "foe", at: ALL, say: l => `${3 + 2 * l} damage, anywhere`, fx(s, h, f, l) { hit(s, h, f, 3 + 2 * l); if (h.path === "herd") shove(s, f, 1); } },
    hook:     { name: "Long hook", from: [2, 3, 4], t: "foe", at: [2, 3, 4], say: l => `${4 + 2 * l} damage and drag it to the front`, fx(s, h, f, l) { hit(s, h, f, 4 + 2 * l); shove(s, f, -9); } },
    whistle:  { name: "Whistle", from: [2, 3], t: "foe", at: [1, 2, 3], ok: f => !f.boss && !f.husk, cd: 2, say: l => `Turn it around. Its blow this round lands on its own line${l ? `, and does ${2 * l} more` : ""}`, fx(s, h, f, l) { f.turned = 1; f.plus = (f.plus || 0) + 2 * l; } },
    bait:     { name: "Bait", from: [2, 3, 4], t: "foe", at: [1, 2], say: l => `Poison it for ${3 + l} a round, for 3 rounds. It adds to any poison already there`, fx(s, h, f, l) { f.sourN = (f.sour ? f.sourN : 0) + 3 + l; f.sour = 3; } },
    flush:    { name: "Flush out", from: ALL, t: "all", at: ALL, cd: 2, say: l => `Turn their whole line back to front, ${2 + 2 * l} damage each. The angel only moves one place`, fx(s, h, _, l) { const F = s.fight, b = F.foes.find(f => f.boss), i = F.foes.indexOf(b); F.foes.reverse(); if (b) { const j = F.foes.indexOf(b); F.foes.splice(j, 1); F.foes.splice(i + Math.sign(j - i), 0, b); } F.foes.slice().forEach(f => { bump(s, f); hit(s, h, f, 2 + 2 * l); }); } },
    /* bottle turner */
    quarter:  { name: "Quarter turn", from: ALL, t: "self", say: l => `${3 + l} pressure and 3 guard. Pressure keeps until the fight ends`, fx(s, h, _, l) { h.press = (h.press || 0) + 3 + l + (h.path === "saver" ? 2 : 0); h.guard += 3; } },
    pop:      { name: "Pop", from: [2, 3, 4], t: "foe", at: ALL, say: (l, h) => `${2 + l} damage, plus 3 for each pressure. Uses it all${h ? ` (now ${2 + l + 3 * (h.press || 0)})` : ""}`, fx(s, h, f, l) { const n = 2 + l + 3 * (h.press || 0); h.press = 0; hit(s, h, f, n); } },
    corkshot: { name: "Cork shot", from: ALL, t: "foe", at: [1, 2, 3], say: l => `${4 + l} damage, knock it back a place, 2 pressure`, fx(s, h, f, l) { const near = h.path === "shaker" ? kin(s, f) : []; hit(s, h, f, 4 + l); near.forEach(x => { if (alive(s, x)) wound(s, x, 3); }); shove(s, f, 1); h.press = (h.press || 0) + 2; } },
    shards:   { name: "Shards", from: [2, 3, 4], t: "all", at: [1, 2], say: l => `${3 + l} damage to places 1 and 2`, fx(s, h, _, l) { foesAt(s, [1, 2]).forEach(f => hit(s, h, f, 3 + l)); } },
    rack:     { name: "Blow the rack", from: [4, 3], t: "all", at: ALL, say: (l, h) => `${1 + l} damage to them all, plus 1 for each pressure. Uses it all${h ? ` (now ${1 + l + (h.press || 0)})` : ""}`, fx(s, h, _, l) { const n = 1 + l + (h.press || 0); h.press = 0; s.fight.foes.slice().forEach(f => hit(s, h, f, n)); } },
    /* lamp sister */
    burn:     { name: "Burn", from: [2, 3, 4], t: "foe", at: ALL, wick: 1, cd: 2, say: l => `${7 + 2 * l} damage, anywhere. Uses 1 candle`, fx(s, h, f, l) { hit(s, h, f, 7 + 2 * l); } },
    trim:     { name: "Trim the wick", from: [3, 4], t: "self", once: 1, say: l => `${2 + l} candle back. Once a fight`, fx(s, h, _, l) { s.candle = Math.max(s.candle, Math.min(s.wax, s.candle + 2 + l)); } },
    psalm:    { name: "Psalm", from: [2, 3, 4], t: "self", say: l => `${1 + l} nerve and ${2 + l} guard for everyone`, fx(s, h, _, l) { s.party.forEach(p => { calm(p, 1 + l); p.guard += 2 + l; }); } },
    snuff:    { name: "Shade the light", from: ALL, t: "all", at: ALL, wick: 1, say: l => `All their blows do ${4 + l} less this round. Uses 1 candle`, fx(s, h, _, l) { s.fight.foes.forEach(f => f.held = (f.held || 0) + 4 + l); } },
    vigil:    { name: "Vigil", from: ALL, t: "friend", cd: 2, say: l => `Someone can't fall this round, and gets ${5 + 3 * l} guard`, fx(s, h, p, l) { p.vigil = 1; p.guard += 5 + 3 * l; } },
    /* hedge keeper. thorn: what a creature takes each time it hits them this round */
    dare:     { name: "Dare", from: [1, 2], t: "foe", at: ALL, say: l => `${2 + l} damage, and its blow this round lands only on Hilda`, fx(s, h, f, l) { if (h.path === "bramble") kin(s, f).forEach(x => { x.lure = h.id; }); f.lure = h.id; hit(s, h, f, 2 + l); } },
    bristle:  { name: "Bristle", from: [1, 2, 3], t: "self", say: l => `${3 + l} guard, and anything that hits Hilda this round takes ${4 + 2 * l}`, fx(s, h, _, l) { h.guard += 3 + l; h.thorn = (h.thorn || 0) + 4 + 2 * l; } },
    charge:   { name: "Roll in", from: ALL, t: "foe", at: [1, 2], move: 1, say: l => `${6 + 2 * l} damage, and Hilda rolls to the front`, fx(s, h, f, l) { const n = s.fight.foes[s.fight.foes.indexOf(f) + 1]; hit(s, h, f, 6 + 2 * l); if (h.path === "roller" && n && alive(s, n)) wound(s, n, 3 + l); const P = s.party; P.splice(P.indexOf(h), 1); P.unshift(h); } },
    quills:   { name: "Loose quills", from: [1, 2, 3], t: "all", at: [1, 2], cd: 2, say: l => `${3 + l} damage to places 1 and 2, and 2 guard`, fx(s, h, _, l) { h.guard += 2; foesAt(s, [1, 2]).forEach(f => hit(s, h, f, 3 + l)); } },
    pincushion:{ name: "Pincushion", from: ALL, t: "other", say: l => `Someone else gets ${3 + l} guard, and anything that hits them takes ${3 + l}`, fx(s, h, p, l) { p.guard += 3 + l; p.thorn = (p.thorn || 0) + 3 + l; } },
    /* wine thief */
    misdirect:{ name: "Misdirect", from: ALL, t: "foe", at: ALL, ok: (f, l) => !f.husk && !f.shift, no: "Nobody to fool", say: l => `Its blow lands one place further back, and past place 4 it hits nobody${l ? `. It also does ${2 * l} less` : ""}`, fx(s, h, f, l) { f.shift = h.path === "trick" ? 2 : 1; f.held = (f.held || 0) + 2 * l; } },
    siphon:   { name: "Siphon", from: [1, 2, 3], t: "foe", at: [1, 2, 3], say: l => `${3 + l} damage, and Wanda gets back ${2 + l} health`, fx(s, h, f, l) { hit(s, h, f, 3 + l); heal(h, (2 + l) * (h.path === "drink" ? 2 : 1)); } },
    shell:    { name: "Shell game", from: [2, 3, 4], t: "foe", at: [1, 2], say: l => `${2 + 2 * l} damage and send it to the very back`, fx(s, h, f, l) { hit(s, h, f, 2 + 2 * l); shove(s, f, 9); } },
    pocket:   { name: "Pick a pocket", from: [2, 3, 4], t: "foe", at: ALL, cd: 2, say: l => `${2 + l} damage and take back ${1 + l} candle`, fx(s, h, f, l) { f.guard = 0; hit(s, h, f, 2 + l); s.candle = Math.max(s.candle, Math.min(s.wax, s.candle + 1 + l)); } },
    slip:     { name: "Slip past", from: ALL, t: "other", move: 1, say: l => `Trade places with anyone, and their next hit this round does ${3 + 2 * l} more`, fx(s, h, p, l) { swap(s.party, h, p); p.boost = (p.boost || 0) + 3 + 2 * l; } },
    /* wax sealer. A seal stays on until it's cracked or melted, and they add up */
    stamp:    { name: "Stamp", from: [1, 2, 3], t: "foe", at: [1, 2, 3], say: l => `${3 + 2 * l} damage, and it gets a wax seal. Seals stay on and add up`, fx(s, h, f, l) { hit(s, h, f, 3 + 2 * l); if (h.path === "notary") f.held = (f.held || 0) + 2; seal(s, f, h.id === "sealer" && home(s, h) ? 2 : 1); } },
    crack:    { name: "Crack the seals", from: ALL, t: "all", at: ALL, say: l => `Break every seal. Each one does ${3 + 2 * l} to the creature it's on`, fx(s, h, _, l) { s.fight.foes.slice().forEach(f => { const n = f.seal || 0; if (!n) return; f.seal = twist(h, "crack") ? 1 : 0; hit(s, h, f, (3 + 2 * l + (h.path === "breaker" ? 2 : 0)) * n); }); } },
    slide:    { name: "Belly slide", from: ALL, t: "all", at: [1, 2], move: 1, say: l => `${2 + l} damage and a seal for places 1 and 2, and Selma slides to the front`, fx(s, h, _, l) { foesAt(s, [1, 2]).forEach(f => { hit(s, h, f, 2 + l); seal(s, f, 1); }); const P = s.party; P.splice(P.indexOf(h), 1); P.unshift(h); } },
    melt:     { name: "Melt down", from: ALL, t: "all", at: ALL, cd: 2, say: l => `Take every seal off. You get 1 candle for each${l ? `, and ${l} more` : ""}`, fx(s, h, _, l) { let n = l; s.fight.foes.forEach(f => { n += f.seal || 0; f.seal = 0; }); wax(s, n); } },
    hush:     { name: "Seal their lips", from: ALL, t: "all", at: ALL, cd: 2, say: l => `Every blow does ${2 + l} less for each seal on the creature. The seals stay on`, fx(s, h, _, l) { s.fight.foes.forEach(f => { f.held = (f.held || 0) + (2 + l) * (f.seal || 0); }); } },
    /* cellar hand */
    spur:     { name: "Venom spur", from: ALL, t: "foe", at: [1, 2], say: l => `2 damage, and poison for ${2 + l} a round. It adds to any poison already there`, fx(s, h, f, l) { hit(s, h, f, 2); if (alive(s, f) && !f.husk) { f.sourN = (f.sour ? f.sourN : 0) + 2 + l; f.sour = 3; } } },
    mimic:    { name: "Copy", from: ALL, t: "self", say: (l, h) => `Do what the last animal did, to the same target, from any place and for no candle${l ? `. The first hit does ${2 * l} more` : ""}${h && h.copy ? ` (now: ${h.copy})` : ""}`, fx(s, h, _, l) { const L = s.fight.last; for (let i = 0; i < (twist(h, "mimic") ? 2 : 1); i++) { if (!copyable(s, h)) return; const d = SK[L.k]; if (d.at) h.boost = (h.boost || 0) + 2 * l + (h.path === "echo" ? 4 : 0); d.fx(s, h, L.t === "all" || L.t === "self" ? null : typeof L.t === "number" ? s.fight.foes.find(f => f.u === L.t) : s.party.find(p => p.id === L.t), L.l); } } },
    bill:     { name: "Rummage", from: ALL, t: "foe", at: ALL, say: l => `3 damage, and ${3 + l} more for each thing already on it: a mark, a seal, poison, thirst, guard, a dare or a smaller blow`, fx(s, h, f, l) { hit(s, h, f, 3 + (3 + l) * [f.mark, f.seal, f.sour, f.dry, f.guard, f.lure || f.shift || f.turned, f.held].filter(Boolean).length); } },
    egg:      { name: "Lay an egg", from: ALL, t: "self", once: 1, say: l => `It hatches next round, and then everyone acts twice${l ? ` and gets ${2 * l} guard` : ""}. Once a fight`, fx(s, h, _, l) { s.fight.egg = 1 + l; } },
    sense:    { name: "Feel them out", from: [2, 3, 4], t: "all", at: ALL, cd: 2, say: l => `Mark every creature, so every hit on them does 2 more this round${l ? `. ${l} damage to each` : ""}`, fx(s, h, _, l) { s.fight.foes.slice().forEach(f => { if (l) hit(s, h, f, l); if (f.hp > 0) f.mark = f.mark || 2; }); } },
    /* everyone */
    share:    { name: "Share it", from: ALL, t: "foe", at: ALL, ok: f => !!f.wine, no: "No wine to share", say: () => "Everyone drinks from a cask the creatures left", fx(s, h, f) { const w = f.wine; if (!w) return; f.wine = ""; WINE[w].us(s, h); } },
    /* one for each path, learned when the animal grows */
    door:     { name: "Bar the door", from: ALL, t: "self", cd: 2, say: l => `Every blow this round lands on Barley, and he gets ${6 + 3 * l} guard`, fx(s, h, _, l) { live(s).forEach(f => { f.lure = h.id; }); h.guard += 6 + 3 * l; } },
    drive:    { name: "Battering ram", from: ALL, t: "foe", at: [1], ok: f => !f.husk, no: "Only a cask in front", cd: 2, say: l => `Drive the front creature to the back. Everything it passes takes ${5 + 2 * l}`, fx(s, h, f, l) { const L = s.fight.foes, past = f.boss ? [L[1]] : L.slice(1); shove(s, f, 9); past.forEach(x => { if (x && alive(s, x)) wound(s, x, 5 + 2 * l); }); } },
    warrant:  { name: "Death warrant", from: ALL, t: "foe", at: ALL, ok: f => !f.husk && !f.due, no: "Already signed", cd: 3, say: l => `At the end of next round it loses half the health it has left${l ? `, and ${5 * l} more` : ""}. A big one loses a fifth`, fx(s, h, f, l) { f.due = 2; f.dueN = 5 * l; } },
    carry:    { name: "Carry it forward", from: ALL, t: "foe", at: ALL, ok: f => !f.husk && !f.tab, free: 1, cd: 2, say: l => `Half of all the damage it takes this round hits it again at the end of the next${l ? `, and ${2 * l} more` : ""}. It doesn't use Maud's turn`, fx(s, h, f, l) { f.tab = 1 + 2 * l; } },
    raise:    { name: "Bring them round", from: ALL, t: "self", once: 1, solo: 1, say: l => `Bring back someone who fell in this fight, with ${5 + 3 * l} health. Once a fight`, fx(s, h, _, l) { const q = (s.fight.dead || []).pop(); if (!q) return; Object.assign(q, { hp: Math.min(q.max, 5 + 3 * l), nerve: Math.max(q.nerve, Math.ceil(q.nmax / 2)), guard: 0, acted: 1, bolt: 0, root: 0 }); s.party.push(q); const i = s.lost.map(o => o.id).lastIndexOf(q.id); if (i >= 0) s.lost.splice(i, 1); (q.items || []).forEach(x => { const j = s.bag.indexOf(x); if (j >= 0) s.bag.splice(j, 1); }); } },
    second:   { name: "Second glass", from: ALL, t: "wine", once: 1, solo: 1, free: 1, say: l => `One of your open wines counts twice until the fight ends${l ? `. Everyone gets back ${2 * l} health` : ""}. Once a fight, and it doesn't use Pinot's turn`, fx(s, h, b, l) { s.fight.glass = b; if (l) s.party.forEach(p => heal(p, 2 * l)); } },
    snare:    { name: "Snare", from: ALL, t: "foe", at: ALL, cd: 2, say: l => `Set a trap where it stands. The next creature to step there takes ${9 + 3 * l} and can't move for a round`, fx(s, h, f, l) { s.fight.snare = { at: place(s.fight.foes, f), n: 9 + 3 * l }; } },
    muster:   { name: "Round them up", from: ALL, t: "all", at: ALL, cd: 3, solo: 1, say: l => `Turn their whole line back to front. Everything that moved takes ${2 + 2 * l}`, fx(s, h, _, l) { const L = s.fight.foes, was = L.slice(); L.reverse(); was.forEach((f, i) => { if (f.husk || L[i] === f) return; log(s, { e: "foemove", u: f.u }); if (h.path === "herd") f.held = (f.held || 0) + amt(h); }); const now = L.slice(); was.forEach((f, i) => { if (!f.husk && now[i] !== f && alive(s, f)) wound(s, f, 2 + 2 * l); }); } },
    shake:    { name: "Shake it", from: ALL, t: "self", cd: 2, say: l => `Double Fizz's pressure, and ${2 + 2 * l} more. No Pop this round`, fx(s, h, _, l) { h.press = 2 * (h.press || 0) + 2 + 2 * l; h.cd.pop = Math.max(1, h.cd.pop || 0); } },
    spray:    { name: "Spray", from: ALL, t: "all", at: ALL, cd: 2, say: (l, h) => `${3 + l} damage to every creature, and 1 more for each time Fizz has moved this fight, up to 6${h && h.trod ? ` (now: ${3 + l + Math.min(6, h.trod)})` : ""}`, fx(s, h, _, l) { const n = 3 + l + Math.min(6, h.trod || 0); foesAt(s, ALL).forEach(f => hit(s, h, f, n)); } },
    burnall:  { name: "Burn it all", from: ALL, t: "all", at: ALL, once: 1, solo: 1, say: l => `Use all the candle that's left. Every creature takes 3 for each${l ? `, and ${6 * l} more` : ""}. The candle comes back after the fight. Once a fight`, fx(s, h, _, l) { const n = 3 * s.candle + 6 * l; s.fight.ash = (s.fight.ash || 0) + s.candle; s.candle = 0; s.fight.lit = 1; foesAt(s, ALL).forEach(f => { if (alive(s, f)) wound(s, f, n); }); } },
    relight:  { name: "New candle", from: ALL, t: "self", cellar: 1, solo: 1, say: l => `Fill the candle back up${l ? `. Everyone gets ${l} nerve and ${2 * l} guard` : ""}. Once a cellar`, fx(s, h, _, l) { s.candle = Math.max(s.candle, s.wax); if (l) s.party.forEach(p => { calm(p, l); p.guard += 2 * l; }); } },
    hedge:    { name: "Hedge", from: ALL, t: "self", cd: 2, say: l => `Anything that hits any of you this round takes ${4 + l}`, fx(s, h, _, l) { s.party.forEach(p => { p.thorn = (p.thorn || 0) + 4 + l; }); } },
    downline: { name: "Down the line", from: ALL, t: "all", at: ALL, move: 1, cd: 2, say: l => `${4 + l} damage to every creature, and Hilda ends up at the front`, fx(s, h, _, l) { foesAt(s, ALL).forEach(f => hit(s, h, f, 4 + l)); const P = s.party; P.splice(P.indexOf(h), 1); P.unshift(h); } },
    cross:    { name: "Crossed wires", from: ALL, t: "foe", at: ALL, no: "Nobody to swap with", cd: 2, solo: 1, say: l => `It swaps blows with the creature beside it this round. Both do ${3 + 2 * l} less. Not with a big one`, fx(s, h, f, l) { const x = mate(s, f), L = s.fight.foes; if (!x) return; const m = y => ({ k: y.k, half: y.half, kit: y.kit, p: place(L, y) }), a = m(f), b = m(x); f.mask = b; x.mask = a; [f, x].forEach(y => { y.held = (y.held || 0) + 3 + 2 * l; }); } },
    allmine:  { name: "All for me", from: ALL, t: "foe", at: ALL, ok: f => !!f.wine, no: "No wine to drink", free: 1, cd: 1, say: l => `Drink a cask alone and get everyone's share${l ? `, and ${2 * l} guard` : ""}. It doesn't use Wanda's turn`, fx(s, h, f, l) { const w = f.wine, n = s.party.length; if (!w) return; f.wine = ""; if (w === "red") heal(h, 2 * n); if (w === "white") { h.guard += 2 * n; calm(h, n); } if (w === "fizz") h.boost = (h.boost || 0) + 2 * n; h.guard += 2 * l; } },
    smash:    { name: "Smash the lot", from: ALL, t: "all", at: ALL, cd: 2, solo: 1, say: l => `Break every cask in their line. Each one does ${6 + 2 * l} to the creatures beside it`, fx(s, h, _, l) { const L = s.fight.foes, C = L.filter(f => f.k === "cask"), hurtBy = C.map(f => kin(s, f)); C.forEach(f => { f.hp = 0; }); hurtBy.forEach(K => K.forEach(x => { if (x.hp > 0) wound(s, x, 6 + 2 * l); })); sweep(s); } },
    holdto:   { name: "Hold to it", from: ALL, t: "foe", at: ALL, ok: f => !f.husk && !f.vow, no: "Already agreed", cd: 2, say: l => `Next round it has to make this round's blow again, at the same places, for ${4 + 2 * l} less`, fx(s, h, f, l) { f.vow = 4 + 2 * l; } },
    again:    { name: "Say that again", from: ALL, t: "self", cd: 2, solo: 1, say: l => `The last two skills used this round happen again at half strength${l ? `. The first hit does ${2 * l} more` : ""}`, fx(s, h, _, l) {
      const F = s.fight, L = (F.said || []).slice(-2), was = s.party.map(p => [p, p.hp, p.guard, p.nerve, p.boost || 0]); h.boost = (h.boost || 0) + 2 * l; F.half = 1;
      L.forEach(x => { const d = SK[x.k]; let T = null; if (d.t === "foe") { T = F.foes.find(f => f.u === x.t) || live(s)[0]; if (!T || d.ok && !d.ok(T, x.l)) return; } else if (d.t !== "all" && d.t !== "self") { T = s.party.find(p => p.id === x.t); if (!T || T === h) return; } d.fx(s, h, T, x.l); });
      F.half = 0; was.forEach(([p, a, g, n, b]) => { if (p.hp > a) p.hp = a + Math.ceil((p.hp - a) / 2); if (p.guard > g) p.guard = g + Math.ceil((p.guard - g) / 2); if (p.nerve > n) p.nerve = n + Math.ceil((p.nerve - n) / 2); if (p !== h && p.boost > b) p.boost = b + Math.ceil((p.boost - b) / 2); }); } },
    dose:     { name: "Full dose", from: ALL, t: "foe", at: ALL, ok: f => !!f.sour, no: "Nobody poisoned", say: l => `All the poison left on it hits at once, and ${4 + 3 * l} more`, fx(s, h, f, l) { const n = f.sour * f.sourN * (worn(s, "cauldron") ? 2 : 1) + 4 + 3 * l; f.sour = 0; wound(s, f, n); } },
    step:     { name: "Step", from: ALL, t: "next", move: 1, say: () => "Trade places with a neighbor", fx(s, h, p) { swap(s.party, h, p); } },
    steady:   { name: "Steady", from: ALL, t: "self", say: () => "2 guard and 1 nerve", fx(s, h) { h.guard += 2; calm(h, 1); } }
  };
  /* the second upgrade is a choice: the same skill but stronger, or one of these. post runs after the skill itself.
     from, at, cd and wick replace the skill's own. free: it doesn't use the turn */
  const seal = (s, f, n) => { if (f.hp > 0 && !f.husk && s.fight.foes.includes(f)) f.seal = (f.seal || 0) + n; };
  /* can the platypus do what was just done? */
  function copyable(s, h) {
    const L = s.fight.last; if (!L) return false; const d = SK[L.k], live1 = typeof L.t === "number" ? s.fight.foes.find(f => f.u === L.t) : s.party.find(p => p.id === L.t);
    if (L.t === "all" || L.t === "self") return true; if (!live1 || L.k === "recount" && live1 === h) return false; return !(d.ok && !d.ok(live1, L.l));
  }
  /* health from the pig. If he's a nurse, whatever is over goes to guard */
  const mends = (s, h, p, n) => { const over = Math.max(0, p.hp + n - p.max); heal(p, n); if (h.path === "nurse") p.guard += over * amt(h); };
  /* who a creature can swap blows with: the one behind it, or in front */
  const mate = (s, f) => f.husk || f.boss || f.mask ? null : kin(s, f).reverse().find(x => x.hp > 0 && !x.boss && !x.mask) || null;
  /* somebody has stepped into the snare. Called whenever their line may have changed */
  function trip(s) {
    const F = s.fight; if (!F) return; const was = F.pos || {}; F.pos = {}; F.foes.forEach((f, i) => { F.pos[f.u] = i + 1; }); if (!F.snare) return;
    const f = F.foes[F.snare.at - 1]; if (!f || f.husk || f.hp <= 0 || was[f.u] === F.snare.at) return; const n = F.snare.n; F.snare = null; f.stuck = 2; log(s, { e: "snared", u: f.u }); wound(s, f, n);
  }
  const kin = (s, f) => { const L = s.fight.foes, i = L.indexOf(f); return i < 0 ? [] : [L[i - 1], L[i + 1]].filter(x => x && !x.husk); };
  const rest = (s, h, f) => s.party.filter(p => p !== h).forEach(f), alive = (s, f) => f && f.hp > 0 && s.fight.foes.includes(f);
  const TW = {
    mallet: { say: "It knocks the creature all the way to the back", post(s, h, f) { shove(s, f, 9); } },
    wall: { say: "Everyone else gets 3 more guard", post(s, h) { rest(s, h, p => { p.guard += 3; }); } },
    hoop: { say: "The creatures next to it do 3 less too", post(s, h, f) { kin(s, f).forEach(x => { x.held = (x.held || 0) + 3; }); } },
    roll: { say: "Whatever is at the front goes to the back", post(s) { const f = s.fight.foes[0]; if (f) shove(s, f, 9); } },
    plug: { say: "It doesn't use Barley's turn. Once a round", free: 1, cd: 1 },
    tally: { say: "The mark stays on for the whole fight", post(s, h, f) { if (alive(s, f)) f.inked = 1; } },
    redpen: { say: "On a marked creature, it hits again for 4", post(s, h, f) { if (alive(s, f) && f.mark) hit(s, h, f, 4); } },
    writeoff: { say: "It gives back 2 candle", post(s) { wax(s, 2); } },
    recount: { say: "Their next hit does 7 more, not 3", post(s, h, p) { p.boost = (p.boost || 0) + 4; } },
    balance: { say: "It heals their wounds as well", post(s, h, p) { mend(p); p.hp = Math.min(p.max, p.hp + 4); } },
    corkscrew: { say: "Pinot gets back 4 health", post(s, h) { heal(h, 4); } },
    pour: { say: "Everyone else gets back 2", post(s, h, p) { s.party.forEach(q => { if (q !== p) heal(q, 2); }); } },
    decant: { say: "It doesn't use Pinot's turn. Once a round", free: 1, cd: 1 },
    goodyear: { say: "Everyone else who hasn't acted gets 3 more too", post(s, h, p) { s.party.forEach(q => { if (q !== p && q !== h && !q.acted) q.boost = (q.boost || 0) + 3; }); } },
    salts: { say: "They get 5 guard as well", post(s, h, p) { p.guard += 5; } },
    terrier: { say: "She bites twice, the second time for 3", post(s, h, f) { if (alive(s, f)) hit(s, h, f, 3); } },
    hook: { say: "Its blow this round does 4 less", post(s, h, f) { if (alive(s, f)) f.held = (f.held || 0) + 4; } },
    whistle: { say: "She can use it every round", cd: 0 },
    bait: { say: "It also poisons the creatures next to it, for 2", post(s, h, f) { kin(s, f).forEach(x => { x.sour = 3; x.sourN = Math.max(x.sourN || 0, 2); }); } },
    flush: { say: "All their blows do 2 less this round", post(s) { s.fight.foes.forEach(x => { x.held = (x.held || 0) + 2; }); } },
    quarter: { say: "It doesn't use Fizz's turn. Every other round", free: 1, cd: 2 },
    pop: { say: "Fizz keeps 2 pressure", post(s, h) { h.press = 2; } },
    corkshot: { say: "It knocks the creature all the way to the back", post(s, h, f) { shove(s, f, 9); } },
    shards: { say: "It hits place 3 as well, for 4", post(s, h) { foesAt(s, [3]).forEach(x => hit(s, h, x, 4)); } },
    rack: { say: "All their blows do 2 less this round", post(s) { s.fight.foes.forEach(x => { x.held = (x.held || 0) + 2; }); } },
    burn: { say: "It doesn't use any candle", wick: 0 },
    trim: { say: "Everyone gets back 3 nerve", post(s) { s.party.forEach(p => calm(p, 3)); } },
    psalm: { say: "Everyone gets back 1 health too", post(s) { s.party.forEach(p => heal(p, 1)); } },
    snuff: { say: "It doesn't use any candle", wick: 0 },
    vigil: { say: "Anything that hits them takes 6", post(s, h, p) { p.thorn = (p.thorn || 0) + 6; } },
    dare: { say: "Its blow also does 3 less", post(s, h, f) { if (alive(s, f)) f.held = (f.held || 0) + 3; } },
    bristle: { say: "Whoever stands behind Hilda gets the same", post(s, h) { const b = s.party[s.party.indexOf(h) + 1]; if (b) { b.guard += 4; b.thorn = (b.thorn || 0) + 6; } } },
    charge: { say: "It knocks the creature back a place", post(s, h, f) { shove(s, f, 1); } },
    quills: { say: "Anything that hits Hilda this round takes 5", post(s, h) { h.thorn = (h.thorn || 0) + 5; } },
    pincushion: { say: "It doesn't use Hilda's turn. Once a round", free: 1, cd: 1 },
    misdirect: { say: "The creature takes 4 damage", post(s, h, f) { hit(s, h, f, 4); } },
    siphon: { say: "Whoever is hurt worst gets back 3 health too", post(s) { heal(s.party.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0], 3); } },
    shell: { say: "Its blow this round does 4 less", post(s, h, f) { if (alive(s, f)) f.held = (f.held || 0) + 4; } },
    pocket: { say: "She takes 3 coins as well", post(s) { s.coins += 3; } },
    slip: { say: "You both get 4 guard", post(s, h, p) { h.guard += 4; p.guard += 4; } },
    stamp: { say: "It puts on two seals instead of one", post(s, h, f) { seal(s, f, 1); } },
    crack: { say: "One seal stays on each creature that had any" },
    slide: { say: "Selma gets 5 guard", post(s, h) { h.guard += 5; } },
    melt: { say: "Everyone gets back 3 health too", post(s) { s.party.forEach(p => heal(p, 3)); } },
    hush: { say: "It doesn't use Selma's turn. Every other round", free: 1, cd: 2 },
    spur: { say: "It poisons the creatures next to it for 2 as well", post(s, h, f) { kin(s, f).forEach(x => { x.sourN = (x.sour ? x.sourN : 0) + 2; x.sour = 3; }); } },
    mimic: { say: "He does it twice" },
    bill: { say: "It drags the creature to the front", post(s, h, f) { shove(s, f, -9); } },
    egg: { say: "Everyone gets back 4 health when it hatches" },
    sense: { say: "All their blows do 2 less as well", post(s) { s.fight.foes.forEach(f => { f.held = (f.held || 0) + 2; }); } }
  };
  Object.keys(SK).forEach(k => SK[k].id = k);

  /* ---------- the creatures. Each has one move at the front (1, 2) and another at the back (3, 4) ----------
     at: the places it may aim for, one picked each round and shown. Everything else is fixed. */
  const M = (name, say, o) => Object.assign({ name, say, at: [[]], dmg: 0, nerve: 0 }, o);
  const FOES = {
    cask:     { name: "Cask", hp: 6, husk: 1, front: M("Nothing", "just in the way", {}), back: M("Nothing", "just in the way", {}) },
    /* somebody is shut in this one. Break it before it's rolled away */
    lock:     { name: "Locked cask", hp: 14, husk: 1, front: M("Nothing", "just in the way", {}), back: M("Nothing", "just in the way", {}) },
    corkling: { name: "Corkling", hp: 8, front: M("Nip", "", { at: [[1], [2]], dmg: 3 }), back: M("Pop", "3 more to anyone who hasn't moved", { at: [[3], [4]], dmg: 3, still: 3 }) },
    mustfly:  { name: "Must flies", hp: 8, front: M("Buzz", "", { at: [[1, 2]], nerve: 1 }), back: M("Whine", "", { at: [[3, 4], [2, 3]], nerve: 2 }) },
    hound:    { name: "Stave hound", hp: 17, front: M("Bite", "3 more to anyone who hasn't moved", { at: [[1], [2]], dmg: 5, still: 3 }), back: M("Bound", "runs to the front", { go: -9 }) },
    weeper:   { name: "Weeping cask", hp: 14, front: M("Dribble", "", { at: [[1]], dmg: 2 }), back: M("Drip", "puts out 2 candle", { wick: 2 }) },
    widow:    { name: "Glass widow", hp: 18, front: M("Scuttle", "runs to the back", { go: 9, armour: 2 }), back: M("Thread", "goes through guard, 3 more to anyone who hasn't moved", { at: [[2, 3], [3, 4]], dmg: 2, still: 3, pierce: 1 }) },
    racker:   { name: "Racker", hp: 22, front: M("Rake", "", { at: [[1, 2]], dmg: 4 }), back: M("Drag", "pulls whoever is last to the front", { at: [[4]], dmg: 3, drag: 1 }) },
    hollow:   { name: "Hollow hand", hp: 24, front: M("Swing", "and knocks them back a place", { at: [[1], [2]], dmg: 7, kick: 1 }), back: M("Throw", "goes through guard", { at: [[2], [3], [4]], dmg: 3, pierce: 1 }) },
    mould:    { name: "Black mold", hp: 18, front: M("Spores", "", { at: [ALL], nerve: 1 }), back: M("Fur over", "gives the others 3 guard", { cover: 3 }) },
    pressman: { name: "Press hand", hp: 30, front: M("Crush", "and knocks them back a place", { at: [[1, 2]], dmg: 5, kick: 1 }), back: M("Wind the screw", "its next blow does 3 more", { wind: 3 }) },
    vinegar:  { name: "Vinegar mother", hp: 27, front: M("Splash", "", { at: [[1, 2, 3]], dmg: 4 }), back: M("Feed", "gives the others 4 health", { feed: 4 }) },
    vine:     { name: "Old vine", hp: 23, front: M("Choke", "3 more to anyone who hasn't moved", { at: [[1], [2]], dmg: 5, still: 3 }), back: M("Root", "goes through guard, and they can't move next round", { at: [[1, 2], [3, 4]], dmg: 2, root: 1, pierce: 1 }) },
    lees:     { name: "The lees", hp: 34, front: M("Swallow", "and knocks them back a place", { at: [[1], [2]], dmg: 9, kick: 1 }), back: M("Rise", "moves up two places", { go: -2, at: [ALL], nerve: 1 }) },
    coat:     { name: "Empty coat", hp: 7, front: M("Sleeve", "", { at: [[1], [2]], dmg: 3 }), back: M("Button up", "gives the others 2 guard", { cover: 2 }) },

    /* ---- two that live in each country and nowhere else. local: they grow with each cellar, so they fit wherever the run finds them ---- */
    clock:    { name: "Cellar clock", hp: 16, local: 1, front: M("Strike", "3 more to anyone who hasn't moved", { at: [[1], [2]], dmg: 4, still: 3 }), back: M("Tick", "its next blow does 3 more", { wind: 3 }) },
    icegrape: { name: "Frozen grapes", hp: 11, local: 1, front: M("Nip", "goes through guard", { at: [[1], [2]], dmg: 3, pierce: 1 }), back: M("Chill", "and they can't move next round", { at: [[3, 4]], dmg: 2, root: 1 }) },
    snail:    { name: "Vineyard snail", hp: 14, local: 1, front: M("Slime", "gives itself 3 guard", { at: [[1, 2]], dmg: 3, armour: 3 }), back: M("Creep", "moves up a place", { go: -1, at: [[3, 4]], nerve: 1 }) },
    cage:     { name: "Wire cage", hp: 12, local: 1, front: M("Snap", "3 more to anyone who hasn't moved", { at: [[1], [2]], dmg: 4, still: 3 }), back: M("Tangle", "and they can't move next round", { at: [[2, 3]], dmg: 2, root: 1 }) },
    cheese:   { name: "Wheel of cheese", hp: 20, local: 1, front: M("Roll", "and knocks them back a place", { at: [[1, 2]], dmg: 4, kick: 1 }), back: M("Crumble", "gives the others 3 health", { feed: 3 }) },
    flaskling:{ name: "Straw flask", hp: 13, local: 1, front: M("Bump", "and knocks them back a place", { at: [[1], [2]], dmg: 4, kick: 1 }), back: M("Spill", "puts out 1 candle", { at: [[3], [4]], dmg: 3, wick: 1 }) },
    skin:     { name: "Wine skin", hp: 17, local: 1, front: M("Squirt", "and knocks them back a place", { at: [[1, 2, 3]], dmg: 3, kick: 1 }), back: M("Swell", "its next blow does 4 more", { wind: 4 }) },
    fan:      { name: "Black fan", hp: 11, local: 1, front: M("Flick", "", { at: [[2], [3]], dmg: 4 }), back: M("Flutter", "puts out 1 candle", { at: [[1, 2], [3, 4]], nerve: 1, wick: 1 }) },
    rooster:  { name: "Painted rooster", hp: 14, local: 1, front: M("Peck", "3 more to anyone who hasn't moved", { at: [[1], [2]], dmg: 4, still: 3 }), back: M("Crow", "", { at: [ALL], nerve: 1 }) },
    sardine:  { name: "Tin of sardines", hp: 13, local: 1, front: M("Dart", "3 more to anyone who hasn't moved", { at: [[1], [2], [3]], dmg: 3, still: 3 }), back: M("Shoal", "gives the others 3 guard", { cover: 3 }) },
    paprika:  { name: "String of paprika", hp: 13, local: 1, front: M("Sting", "", { at: [[1, 2]], dmg: 3, nerve: 1 }), back: M("Smoke", "", { at: [[2, 3, 4]], nerve: 1 }) },
    bat:      { name: "Cellar bat", hp: 12, local: 1, front: M("Swoop", "3 more to anyone who hasn't moved", { at: [[3], [4]], dmg: 3, still: 3 }), back: M("Sip", "heals itself 4", { at: [[3, 4]], dmg: 2, self: 4 }) },

    /* ---- the bosses. One move for each place, and some change in the second half. twist: the one rule to plan around ---- */
    tun:      { name: "The great tun", hp: 62, boss: 1, calls: ["corkling"], hoops: 3, twist: "It starts with three hoops, and each one gives it 2 guard a round. Every time you push it to a new place, one breaks.", moves: {
      1: M("Roll", "", { at: [[1, 2]], dmg: 5 }), 2: M("Slosh", "", { at: [[1, 2, 3]], dmg: 3 }), 3: M("Leak", "puts out 2 candle", { wick: 2 }), 4: M("Fill up", "heals itself 6", { self: 6 }) },
      moves2: { 1: M("Burst", "", { at: [ALL], dmg: 4 }), 2: M("Slosh", "", { at: [[1, 2, 3]], dmg: 4 }) } },
    stand:    { name: "The coat stand", hp: 60, boss: 1, calls: ["coat"], twist: "Your hits on it do half while an empty coat is up. Finish the coats first.", moves: {
      1: M("Swing", "", { at: [[1, 2]], dmg: 4 }), 2: M("Fling", "", { at: [[2], [3]], dmg: 7 }), 3: M("Beckon", "", { at: [ALL], nerve: 1 }), 4: M("Hang back", "gives the others 3 guard", { cover: 3 }) },
      moves2: { 1: M("Swing", "", { at: [[1, 2, 3]], dmg: 5 }), 3: M("Beckon", "", { at: [ALL], nerve: 2 }) } },
    steward:  { name: "The steward", hp: 106, boss: 1, calls: ["mustfly", "corkling"], twist: "It moves your line around, so plan for where everyone will be next round.", moves: {
      1: M("Dismiss", "and sends them to the back", { at: [[1]], dmg: 9, back: 1 }), 2: M("Call the roll", "and turns your line back to front", { at: [[1, 2], [3, 4]], dmg: 4, flip: 1 }), 3: M("Ring the bell", "", { at: [ALL], nerve: 2 }), 4: M("Lock up", "and they can't move next round", { at: [[1, 2], [3, 4]], dmg: 3, root: 1 }) },
      moves2: { 2: M("Call the roll", "and turns your line back to front", { at: [ALL], dmg: 4, flip: 1 }), 3: M("Ring the bell", "", { at: [ALL], nerve: 2, dmg: 2 }) } },
    riddler:  { name: "The riddling rack", hp: 94, boss: 1, calls: ["mustfly", "corkling"], twist: "It aims one place further along every round, and pushing it turns it one more.", moves: {
      1: M("Quarter turn", "", { spin: [0], at: [[1]], dmg: 9 }), 2: M("Quarter turn", "", { spin: [0], at: [[1]], dmg: 9 }), 3: M("Rattle", "", { spin: [0, 1], at: [[1]], dmg: 5 }), 4: M("Rattle", "", { spin: [0, 1], at: [[1]], dmg: 5 }) },
      moves2: { 1: M("Half turn", "", { spin: [0, 2], at: [[1]], dmg: 8 }), 2: M("Half turn", "", { spin: [0, 2], at: [[1]], dmg: 8 }) } },
    angel:    { name: "The thirsty angel", hp: 108, boss: 1, angel: 1, calls: ["corkling", "hound", "mustfly"], twist: "It paces. After each move it goes one place further back, and from the end of its line it comes to the front.", pace: 1, moves: {
      1: M("Embrace", "4 more to anyone who hasn't moved", { at: [[1], [2]], dmg: 6, still: 4 }), 2: M("Measure", "", { at: [[1, 3], [2, 4]], dmg: 5 }), 3: M("Breathe in", "puts out 2 candle", { at: [ALL], nerve: 2, wick: 2 }), 4: M("Draw off", "heals itself 5", { at: [ALL], dmg: 3, self: 5 }) },
      moves2: { 1: M("Gulp", "heals itself 6", { at: [[1, 2]], dmg: 8, self: 6 }), 3: M("Breathe in", "puts out 2 candle", { at: [ALL], nerve: 2, wick: 2, dmg: 2 }) } },
    burning:  { name: "The burning angel", hp: 112, boss: 1, angel: 1, calls: ["mustfly", "weeper"], twist: "Its blows do 1 more for every 3 candle you have left. A bright candle feeds it, and a dead one hurts you.", moves: {
      1: M("Scorch", "4 more to anyone who hasn't moved", { at: [[1, 2]], dmg: 4, still: 4 }), 2: M("Flare", "", { at: [[1, 3], [2, 4]], dmg: 4 }), 3: M("Glare", "", { at: [[3, 4]], dmg: 3, nerve: 1 }), 4: M("Glow", "", { at: [ALL], dmg: 2 }) },
      moves2: { 1: M("Blaze", "puts out 1 candle", { at: [[1, 2, 3]], dmg: 6, wick: 1 }), 4: M("Glow", "puts out 1 candle", { at: [ALL], dmg: 3, wick: 1 }) } },
    counting: { name: "The counting angel", hp: 118, boss: 1, angel: 1, calls: ["corkling", "hollow"], twist: "It counts. Its blow does 1 more for each time you've hit it this round, so a few big hits are better than many small ones.", moves: {
      1: M("Subtract", "4 more to anyone who hasn't moved", { at: [[1], [2]], dmg: 5, still: 4 }), 2: M("Divide", "", { at: [[1, 2], [3, 4]], dmg: 4 }), 3: M("Carry over", "its next blow does 3 more", { at: [ALL], nerve: 1, wind: 3 }), 4: M("Audit", "", { at: [ALL], dmg: 2 }) },
      moves2: { 1: M("Subtract", "", { at: [[1], [2], [3]], dmg: 9 }), 4: M("Audit", "", { at: [ALL], dmg: 3 }) } },
    frost:    { name: "The frozen angel", hp: 104, boss: 1, angel: 1, calls: ["corkling", "mustfly"], twist: "Its blows go straight through guard. Move whoever it aims at, make its blow smaller, or be quick.", moves: {
      1: M("Bite", "goes through guard", { at: [[1], [2]], dmg: 6, pierce: 1 }), 2: M("Rime", "goes through guard", { at: [[1, 2], [3, 4]], dmg: 3, pierce: 1 }), 3: M("Hush", "and nobody can move next round", { at: [ALL], nerve: 1, root: 1 }), 4: M("Draft", "goes through guard and puts out 1 candle", { at: [[1, 3], [2, 4]], dmg: 3, wick: 1, pierce: 1 }) },
      moves2: { 1: M("Bite", "goes through guard", { at: [[1, 2]], dmg: 6, pierce: 1 }), 2: M("Rime", "goes through guard", { at: [ALL], dmg: 3, pierce: 1 }) } },
    sparkling:{ name: "The sparkling angel", hp: 122, boss: 1, angel: 1, calls: ["mustfly", "corkling"], twist: "Its pressure goes up by 2 every round and adds to its blows. Take enough health from it in one round and the pressure is gone.", moves: {
      1: M("Pop", "and knocks them back a place", { at: [[1], [2]], dmg: 6, kick: 1 }), 2: M("Foam", "", { at: [[1, 2], [2, 3]], dmg: 4 }), 3: M("Fizz", "", { at: [[2, 4], [1, 3]], dmg: 3 }), 4: M("Settle", "gains 2 more pressure", { at: [ALL], nerve: 1, more: 2 }) },
      moves2: { 1: M("Pop", "", { at: [[1, 2]], dmg: 6 }), 3: M("Fizz", "", { at: [ALL], dmg: 2 }) } },
    feasting: { name: "The feasting angel", hp: 116, boss: 1, angel: 1, calls: ["corkling", "mustfly"], twist: "After its move it eats whatever stands in front of it, cask or creature, and heals 10. At the front there's nothing to eat.", moves: {
      1: M("Carve", "and knocks them back a place", { at: [[1], [2]], dmg: 8, kick: 1 }), 2: M("Reach", "", { at: [[1, 2], [2, 3]], dmg: 5 }), 3: M("Belch", "", { at: [ALL], nerve: 2 }), 4: M("Pick", "", { at: [[3, 4]], dmg: 5 }) },
      moves2: { 1: M("Carve", "", { at: [[1, 2]], dmg: 9 }), 3: M("Belch", "", { at: [ALL], nerve: 2, dmg: 2 }) } },
    /* the last one. In places 1 to 3 it uses the moves of the three angels you beat, in the order you beat them */
    first:    { name: "The first angel", hp: 48, boss: 1, angel: 1, pace: 1, calls: ["corkling", "hound", "hollow"], twist: "It taught the others. In places 1, 2 and 3 it uses a move from each angel you've beaten. After each move it goes one place further back, and from the end of its line it comes to the front.", moves: {
      1: M("", "", {}), 2: M("", "", {}), 3: M("", "", {}), 4: M("Last orders", "goes through guard and puts out 1 candle", { at: [ALL], dmg: 3, wick: 1, pierce: 1 }) }, moves2: {}, next: "first2", stage: 1 },
    /* finish the first angel and it gets up again, at full health, twice. These two are only ever reached that way */
    first2:   { name: "The first angel", of: "first", stage: 2, next: "first3", hp: 48, boss: 1, angel: 1, calls: ["corkling", "hound"], twist: "Its eyes are open. It turns your line around, and it hits anyone who hasn't moved for 4 more.", moves: {
      1: M("Turn over", "and turns your line back to front", { at: [[1, 2], [3, 4]], dmg: 5, flip: 1 }), 2: M("Stare", "4 more to anyone who hasn't moved", { at: [[1, 2], [2, 3]], dmg: 4, still: 4 }), 3: M("Look through", "goes through guard", { at: [[1, 3], [2, 4]], dmg: 4, pierce: 1 }), 4: M("Weep", "puts out 2 candle", { at: [ALL], nerve: 1, wick: 2 }) }, moves2: {} },
    first3:   { name: "The first angel", of: "first", stage: 3, hp: 48, boss: 1, angel: 1, calls: [], twist: "It has called back every angel you've beaten. They hit softer than they did, and when it falls they all go.", moves: {
      1: M("Reach out", "", { at: [[1], [2]], dmg: 6 }), 2: M("Reach out", "", { at: [[1, 2], [2, 3]], dmg: 4 }), 3: M("See everyone", "", { at: [ALL], dmg: 2 }), 4: M("See everyone", "", { at: [ALL], dmg: 2 }) }, moves2: {} }
  };
  /* the angel at the bottom of each cellar, and the guardians you may choose to fight on the way */
  const GUARDS = [["tun", "stand"], ["steward", "riddler"], ["tun", "stand", "steward", "riddler"]];

  /* ---------- bottles: they work for the whole party for the rest of the run ---------- */
  const BOTTLES = {
    brut:    { name: "Champagne Brut", say: "Your first hit each round does 3 more" },
    oldvine: { name: "Priorat, old vines", say: "Everyone gets 3 more health permanently" },
    magnum:  { name: "Châteauneuf-du-Pape, magnum", say: "The candle holds 4 more permanently, and fills by 4" },
    reserve: { name: "Rioja Gran Reserva", say: "Everyone starts each fight with 3 guard" },
    rose:    { name: "Provence rosé", say: "A creature you knock, drag or flush takes 2 damage" },
    table:   { name: "Chianti in a fiasco", say: "A creature you've turned hits its own side for 4 more" },
    oak:     { name: "Barolo", say: "When guard stops a whole blow, the attacker takes 3 damage" },
    half:    { name: "Sauternes, half bottle", say: "A second free swap every round" },
    late:    { name: "Mosel Riesling Spätlese", say: "Every creature you finish gives back 1 candle" },
    night:   { name: "Tokaji Aszú", say: "After each fight, everyone gets back 1 health and 1 nerve" },
    growth:  { name: "Pauillac, first growth", rare: 1, say: "Whoever stands at the front hits for another 2" },
    missing: { name: "Vintage Port", rare: 1, say: "In the first round of a fight, every hit does 2 more" },
    own:     { name: "Vin Jaune", rare: 1, say: "Once a fight, someone who would fall stays up with 1 health" },
    blanc:   { name: "Blanc de Noirs", rare: 1, say: "While the candle is at 4 or less, every hit does 2 more" },
    chablis: { name: "Chablis", say: "Hits on creatures in places 3 and 4 do 2 more" },
    gamay:   { name: "Beaujolais Villages", say: "When you use a free swap, both animals get 3 guard" },
    malbec:  { name: "Baden Spätburgunder", say: "Whoever finishes a creature gets back 2 health" },
    sancerre:{ name: "Sancerre", say: "After a round where nobody lost health, your first hit does 5 more" },
    fino:    { name: "Fino sherry", say: "Breaking a cask does 5 damage to whatever stands behind it" },
    madeira: { name: "Madeira", say: "For the first three rounds after the candle goes out, you lose nerve but no health" },
    zin:     { name: "Amarone della Valpolicella", say: "Anyone at half health or less hits for 2 more" },
    sauv:    { name: "Franken Silvaner", say: "Anyone with full nerve hits for 1 more" },
    pinot:   { name: "Volnay", say: "The second hit on a creature each round does 3 more" },
    asti:    { name: "Moscato d'Asti", say: "Skills that need a rest are ready a round sooner" },
    gruner:  { name: "Rheingau Riesling, dry", rare: 1, say: "Half of the guard you have left carries over to the next round" },
    hermit:  { name: "Hermitage", rare: 1, say: "Anything that hits whoever is in place 1 takes 3" },
    ice:     { name: "Nahe Eiswein", rare: 1, say: "In the first round of a fight, every blow against you does 3 less" },
    comman:  { name: "Vin Santo", rare: 1, say: "The first skill each round that burns candle burns none" },
    dorn:    { name: "Pfalz Dornfelder", say: "Hits on a thirsty creature do 1 more for each thirst it has" },
    alba:    { name: "Rías Baixas Albariño", say: "You get 3 coins for every round where nobody lost health" },
    verde:   { name: "Vinho Verde", say: "Once a round, each animal can Step without using its turn" },
    dao:     { name: "Dão", say: "Whoever stands in place 2 hits for 2 more" },
    talha:   { name: "Alentejo, made in clay", say: "Wounded animals hit for 2 more for each wound" },
    bika:    { name: "Egri Bikavér", say: "For every 4 health your side lost last round, your hits do 1 more" },
    somlo:   { name: "Somlói Juhfark", say: "Hits from skills that burn candle do 4 more" },
    vill:    { name: "Villányi Cabernet Franc", say: "Hits on a creature with all its health do 4 more" },
    brun:    { name: "Brunello di Montalcino", rare: 1, say: "All your hits do 1 more for every 3 fights you've won" },
    px:      { name: "Pedro Ximénez", rare: 1, say: "When a hit finishes a creature, the damage left over goes into the next one" },
    ribera:  { name: "Ribera del Duero", rare: 1, say: "The last animal to act each round does double damage" },
    tawny:   { name: "Tawny Port, 20 years", rare: 1, say: "Every animal can carry a third thing" },
    eszen:   { name: "Tokaji Eszencia", rare: 1, say: "In the first round of a fight, everyone acts twice" },
    szam:    { name: "Dry Szamorodni", rare: 1, say: "Your hits do 2 more for each cask in their line" },
    sap:     { name: "Saperavi from a clay jar", rare: 1, say: "Your hits on an angel do 6 more" },
    rka:     { name: "Amber Rkatsiteli", rare: 1, say: "Once a fight, when someone drops below half health, everyone gets back all their health and nerve" }
  };

  /* the cellars. A run goes through three of them and then the oldest one. look: which of the three sets of scenery it uses.
     wines: what's hidden there. You only ever find a country's own wine in it */
  const CELLARS = {
    germany:  { land: "Germany", name: "The cask hall", at: "on the Mosel", angel: "frost", look: 0, say: "Casks up to the ceiling", folk: ["clock", "icegrape"], wines: ["late", "malbec", "sauv", "dorn", "gruner", "ice"] },
    france:   { land: "France", name: "The chalk galleries", at: "in Champagne", angel: "sparkling", look: 1, say: "A mile of racks", folk: ["snail", "cage"], wines: ["brut", "magnum", "rose", "half", "chablis", "gamay", "sancerre", "pinot", "growth", "own", "blanc", "hermit"] },
    italy:    { land: "Italy", name: "The old press", at: "in Piedmont", angel: "feasting", look: 2, say: "Under the vines", folk: ["cheese", "flaskling"], wines: ["table", "oak", "asti", "zin", "comman", "brun"] },
    spain:    { land: "Spain", name: "The bodega", at: "in Jerez", angel: "burning", look: 0, say: "Casks stacked three high", folk: ["skin", "fan"], wines: ["fino", "reserve", "oldvine", "alba", "px", "ribera"] },
    portugal: { land: "Portugal", name: "The port lodge", at: "in Gaia", angel: "angel", look: 1, say: "Bottles down to the river", folk: ["rooster", "sardine"], wines: ["madeira", "verde", "dao", "talha", "missing", "tawny"] },
    hungary:  { land: "Hungary", name: "The labyrinth", at: "in Tokaj", angel: "counting", look: 2, say: "Roots through the roof", folk: ["paprika", "bat"], wines: ["night", "bika", "somlo", "vill", "eszen", "szam"] },
    georgia:  { land: "Georgia", name: "The oldest cellar", at: "in Kakheti", angel: "first", look: 3, say: "Clay jars in the floor", wines: ["sap", "rka"] }
  };
  const cellar = s => s.starter ? HOME : CELLARS[s.route[s.floor]];
  /* ---------- creatures that answer one way of playing (Bryan: "every build has the potential of encountering a natural enemy counter").
     It belongs to the creature, so it can be learned. k is what it's bad for ---------- */
  const CAP = [7, 9, 12];
  const COUNTERS = {
    widow:    { k: "many", name: "Glass", say: () => "Every hit on it after the first each round costs whoever threw it 2 health" },
    lees:     { k: "big", name: "Thick", say: f => `No single hit does more than ${CAP[Math.min(2, f)]} to it` },
    cheese:   { k: "big", name: "Thick", say: f => `No single hit does more than ${CAP[Math.min(2, f)]} to it` },
    pressman: { k: "guard", name: "Presses", say: () => "Its blow does 1 more for every guard on whoever it hits" },
    hollow:   { k: "move", name: "Grabs", say: () => "Its blow does 3 more to anyone who has moved this round" },
    racker:   { k: "guard", name: "Strips", say: () => "Whatever guard stops its blow, it takes for itself" },
    vine:     { k: "turns", name: "Keeps count", say: () => "Every skill your side uses after the fourth in a round adds 2 to its blow" },
    clock:    { k: "turns", name: "Keeps count", say: () => "Every skill your side uses after the fourth in a round adds 2 to its blow" },
    vinegar:  { k: "poison", name: "Sour", say: () => "Poison heals it" },
    mould:    { k: "mend", name: "Feeds", say: () => "When any of your side gets back health, it gets back 4" },
    mustfly:  { k: "burn", name: "Drawn to flame", say: () => "It takes 1 more nerve if you burned any candle this round" },
    /* each country's two locals are bad for two different things, and its fights are filled to match. That's what makes it worth choosing your four for where you're going */
    icegrape: { k: "poison", name: "Rots sweet", say: () => "Poison heals it" },
    snail:    { k: "guard", name: "Sticky", say: () => "Whatever guard stops its blow, it takes for itself" },
    cage:     { k: "many", name: "Springs back", say: () => "Every hit on it after the first each round costs whoever threw it 2 health" },
    flaskling:{ k: "mend", name: "Tops itself up", say: () => "When any of your side gets back health, it gets back 4" },
    skin:     { k: "guard", name: "Squeezes", say: () => "Its blow does 1 more for every guard on whoever it hits" },
    fan:      { k: "turns", name: "Keeps time", say: () => "Every skill your side uses after the fourth in a round adds 2 to its blow" },
    rooster:  { k: "burn", name: "Crows at the light", say: () => "It takes 1 more nerve if you burned any candle this round" },
    sardine:  { k: "big", name: "Tinned", say: f => `No single hit does more than ${CAP[Math.min(2, f)]} to it` },
    paprika:  { k: "move", name: "Stings", say: () => "Its blow does 3 more to anyone who has moved this round" },
    bat:      { k: "many", name: "Bites back", say: () => "Every hit on it after the first each round costs whoever threw it 2 health" }
  };
  /* the ones that live anywhere, and the first cellar each turns up in */
  const KIN = { mustfly: 0, widow: 1, hollow: 1, racker: 1, mould: 1, pressman: 2, vine: 2, vinegar: 2, lees: 2 };
  const themes = C => [...new Set((C.folk || []).map(k => COUNTERS[k] && COUNTERS[k].k).filter(Boolean))];
  const counter = (s, f) => !s.lesson && !f.husk && COUNTERS[f.k] || null, bad = (s, f, k) => { const c = counter(s, f); return !!c && c.k === k; };
  /* where the starter cellar is. The great tun is a real cask there, as big as a house */
  const HOME = { land: "Heidelberg", name: "The castle cellar", at: "on the Neckar", angel: "tun", look: 0, say: "Under the castle", folk: [], wines: [] };

  /* ---------- things to carry. Each animal has room for two, and they can change hands between fights. Many of them feed each other on purpose ---------- */
  const ITEMS = {
    spindle:  { name: "Spindle", say: "Every time they hit, their hits do 1 more for the rest of the fight" },
    shoes:    { name: "Red shoes", say: "When they finish a creature, they can act again" },
    mirror:   { name: "Hand mirror", say: "The first skill they use each round happens twice" },
    tooth:    { name: "Wolf's tooth", say: "Their hits do 1 more for every 2 health they're missing" },
    boots:    { name: "Seven-league boots", say: "They can use every skill from any place" },
    goose:    { name: "Golden feather", say: "You get 1 coin for every hit they land" },
    purse:    { name: "Bottomless purse", say: "Their hits do 1 more for every 10 coins you have" },
    stove:    { name: "Iron stove", say: "Guard they have left at the end of a round hits the first creature in line" },
    briar:    { name: "Briar crown", say: "Anything that hits them takes 4 and is poisoned for 2" },
    bean:     { name: "Magic bean", say: "They gain 2 health permanently after every fight you win" },
    snuffer:  { name: "Candle snuffer", say: "While the candle is out, their hits do double" },
    drum:     { name: "Little drum", say: "When they hit, each animal next to them hits the same creature for 2" },
    thread:   { name: "Needle and thread", say: "Their hits also do half to the creature behind" },
    apple:    { name: "Poisoned apple", say: "Their hits poison for 2 a round, and it adds up" },
    bell:     { name: "Cracked bell", say: "A creature they push takes 4 for every place it moves" },
    box:      { name: "Music box", say: "Their skills never need a rest, and once-a-round skills work any number of times" },
    doll:     { name: "Straw doll", say: "Once a fight, a blow that would finish them leaves them at 1, and then all your hits do 3 more" },
    match:    { name: "Box of matches", say: "When anyone burns candle for a skill, their own next hit does 5 more" },
    stick:    { name: "Tally stick", say: "Every fourth hit your side lands does triple" },
    dance:    { name: "Dancing slippers", say: "Whenever they change places, the first creature in line takes 4" },
    cauldron: { name: "Small cauldron", say: "Poison does double, and when a poisoned creature is finished it spreads to the rest" },
    walnut:   { name: "Walnut shell", say: "They start every fight with 5 guard" },
    ginger:   { name: "Gingerbread heart", say: "Once a fight, when they drop below half health, they get back 6" },
    thimble:  { name: "Silver thimble", say: "Every blow on them does 1 less" },
    horn:     { name: "Hunting horn", say: "When they finish a creature, everyone else does 2 more with their next hit" },
    glass:    { name: "Hourglass", say: "After a round in which they hit nothing, their first hit does double" },
    snow:     { name: "Snow globe", say: "The first creature they hit each round does 3 less, and can't walk" },
    cudgel:   { name: "Cudgel in a sack", say: "At the end of every round it hits every creature for 3" },
    crumbs:   { name: "Breadcrumbs", say: "You find 5 more coins after every fight" },
    ladle:    { name: "Wooden ladle", say: "Sharing wine doesn't use their turn" },
    quilt:    { name: "Patchwork quilt", say: "They get back 4 health after every fight" },
    sugar:    { name: "Sugar lump", say: "They get back all their nerve after every fight" },
    nail:     { name: "Horseshoe nail", say: "Their first hit in every fight does 6 more" },
    darn:     { name: "Darning needle", say: "Their hits go straight through guard" },
    mat:      { name: "Doormat", say: "They start every round with 3 guard while they're on their star" },
    broom:    { name: "Broomstick", say: "When they break a cask, every creature takes 4" },
    salt:     { name: "Pinch of salt", say: "Poisoned creatures' blows do 3 less to them" },
    weather:  { name: "Weathercock", say: "Whenever they change places, their next hit does 4 more" },
    fishhook: { name: "Fish hook", say: "The first creature they hit each round comes one place forward" },
    bellows:  { name: "Bellows", say: "The first creature they hit each round goes one place back" },
    watch:    { name: "Pocket watch", say: "From the third round of a fight, their hits do 4 more" },
    pin:      { name: "Rolling pin", say: "Their hits on whatever is in place 1 do 3 more" },
    spyglass: { name: "Spyglass", say: "Their hits on places 3 and 4 do 4 more" },
    stub:     { name: "Candle stub", say: "The candle gets 1 back after every fight" },
    cloth:    { name: "Magic tablecloth", say: "Everyone gets back 3 health after every fight" },
    raven:    { name: "Raven's feather", say: "Once a fight, when they finish a creature, everyone else can act again" },
    club:     { name: "Giant's club", say: "Their hits do 1 more for every 4 health they have" },
    /* only for one animal, and only found when that animal is with you */
    band:     { name: "Iron band", who: "cooper", say: "Whenever Barley's own skill gives him guard, the first creature in line takes 4" },
    blotter:  { name: "Blotting paper", who: "auditor", say: "When Maud uses Tally, the creature behind is marked too" },
    rind:     { name: "Cheese rind", who: "ratter", say: "Every creature Tess moves is poisoned for 3 a round" },
    lantern:  { name: "Storm lantern", who: "nun", say: "Once a fight, when the candle goes out, it comes back at 3" },
    wire:     { name: "Twist of wire", who: "turner", say: "After Pop, Fizz keeps half his pressure" },
    skeleton: { name: "Skeleton key", who: "thief", say: "Wanda's first skill in every fight doesn't use her turn" },
    trumpet:  { name: "Ear trumpet", who: "platy", say: "Once a round, Copy doesn't use Plonk's turn" },
    cup:      { name: "Tasting cup", who: "somm", say: "Once a fight, the first animal Pinot uses a skill on can act again" },
    hips:     { name: "Rose hips", who: "hedger", say: "Every time a blow hits Hilda, every creature takes 2" },
    ring:     { name: "Signet ring", who: "sealer", say: "When Selma uses Stamp, the creature behind gets a seal too" },
    gloves:   { name: "Thorn gloves", curse: 1, say: "Their hits do 5 more, and each one costs them 1 health" },
    flute:    { name: "Bone flute", curse: 1, say: "Creatures start their fights with a quarter of their health gone, but not the big ones. Your side starts with 2 nerve gone" },
    coat:     { name: "Devil's coat", curse: 1, say: "You get double coins from every fight, but they can't get health back" },
    chain:    { name: "Miser's chain", curse: 1, say: "Their hits do 5 more, but Moritz won't sell you anything" },
    cat:      { name: "Black cat", curse: 1, say: "Their first hit each round does double, but everyone else's hits do 2 less" },
    straw:    { name: "Golden straw", curse: 1, say: "Every fight pays 15 more coins, and costs them 2 health" },
    slipper:  { name: "Glass slipper", curse: 1, say: "Their hits do double, and so does everything that hits them" },
    key:      { name: "Bluebeard's key", curse: 1, say: "They act twice every round, but thirst grows by 2 at a time instead of 1" },
    crown:    { name: "Stolen crown", curse: 1, say: "All your hits do 4 more, but every creature starts its fight with 3 thirst" },
    /* fragile: only found in the starter cellar, and they break when it's over */
    jug:      { name: "Clay jug", frail: 1, say: "Whenever they guard, they get 2 more" },
    ink:      { name: "Glass inkwell", frail: 1, say: "Their first hit each round does 3 more" },
    chalk:    { name: "Chalk shoes", frail: 1, say: "Once a round, they can swap for free on top of your usual swap" },
    lamp:     { name: "Lamp glass", frail: 1, say: "The first skill they use in a fight that burns candle burns none" }
  };
  /* ---------- paths. The first time an animal improves a skill, it picks one of two, and keeps it for the run. Each is a different job:
     own: the two skills that only this path has. Picking it teaches both and closes off the other path's two, so each animal ends with these and the one
     skill both paths share. It also changes one skill (skill, does) and adds a rule (say, or tell).
     free, cd and at replace the skill's own. swap: words in the skill's line that the path replaces, so does isn't said twice ---------- */
  const PATHS = {
    cooper: [{ k: "wall1", ult: "door", own: ["wall", "plug"], name: "Wall", skill: "wall", does: "It covers everyone", swap: ["Barley and whoever stands behind", "everyone"], n: [2, 1], tell: n => `Half the guard he has left stays on him, and his hits do 1 more for every ${n > 1 ? n + " guard" : "guard"} he has` }, { k: "ram", ult: "drive", own: ["mallet", "roll"], name: "Ram", skill: "mallet", does: "It knocks the creature two places back", swap: ["knock it back a place", "knock it two places back"], n: [3, 5], tell: n => `Anything he pushes takes ${n} for every place it moves` }],
    auditor: [{ k: "exec", ult: "warrant", own: ["redpen", "writeoff"], name: "Executioner", skill: "writeoff", does: "Its limit is 6 health higher", plus: 6, n: [0, 1], tell: n => n ? "When she finishes any creature, marked or not, she can act again" : "Tally marks a creature. When she finishes a marked one, she can act again" }, { k: "books", ult: "carry", own: ["recount", "balance"], name: "Bookkeeper", skill: "recount", cd: 0, does: "It never needs a rest", n: [4, 7], tell: n => `Whoever acts right after her does ${n} more with their next hit` }],
    somm: [{ k: "nurse", ult: "raise", own: ["pour", "salts"], name: "Nurse", skill: "pour", does: "The others get half as much too", n: [1, 2], tell: n => `Health he gives back past full turns into ${n > 1 ? "twice as much guard" : "guard"}` }, { k: "taste", ult: "second", own: ["goodyear", "decant"], name: "Taster", skill: "goodyear", free: 1, cd: 1, does: "It doesn't use his turn. Once a round", n: [3, 5], tell: n => `Anyone else he uses a skill on does ${n} more with their next hit` }],
    ratter: [{ k: "trap", ult: "snare", own: ["bait", "whistle"], name: "Trapper", skill: "bait", free: 1, cd: 1, does: "It doesn't use her turn. Once a round", n: [0, 1], tell: n => `When a poisoned creature is finished, the poison passes to ${n ? "all the others" : "the ones next to it"}` }, { k: "herd", ult: "muster", own: ["hook", "flush"], name: "Herder", skill: "terrier", does: "It knocks the creature back a place", n: [3, 5], tell: n => `Anything she moves does ${n} less that round` }],
    turner: [{ k: "saver", ult: "shake", own: ["quarter", "rack"], name: "Saver", skill: "quarter", does: "It builds 2 more pressure", plus: 2, n: [1, 2], tell: n => `He starts each round with ${n} guard for every pressure he has` }, { k: "shaker", ult: "spray", own: ["corkshot", "shards"], name: "Shaker", skill: "corkshot", does: "The creatures next to it take 3 too", n: [2, 4], tell: n => `He gets ${n} pressure each time you move him` }],
    nun: [{ k: "wild", ult: "burnall", own: ["trim", "snuff"], name: "Wildfire", skill: "burn", cd: 0, does: "It never needs a rest, and it does 1 more for every candle that's gone", n: [1, 2], tell: n => `When she finishes a creature, ${n} candle ${n > 1 ? "come" : "comes"} back` }, { k: "keep", ult: "relight", own: ["psalm", "vigil"], name: "Keeper", skill: "psalm", does: "Everyone who hasn't acted does 3 more with their next hit", n: [2, 4], tell: n => `While the candle is at 6 or more, everyone starts each round with ${n} guard` }],
    hedger: [{ k: "bramble", ult: "hedge", own: ["bristle", "pincushion"], name: "Bramble", skill: "dare", does: "The creatures next to it are dared too", n: [2, 4], tell: n => `Each blow that hits her gives her ${n} guard` }, { k: "roller", ult: "downline", own: ["charge", "quills"], name: "Roller", skill: "charge", does: "The creature behind it takes half as much", n: [2, 5], tell: n => `If she starts the round behind someone, her hits do ${n} more` }],
    thief: [{ k: "trick", ult: "cross", own: ["misdirect", "shell"], name: "Trickster", skill: "misdirect", does: "The blow lands two places back", swap: ["one place further back", "two places further back"], n: [6, 12], tell: n => `When a blow she has moved hits nobody, the creature takes ${n}` }, { k: "drink", ult: "allmine", own: ["siphon", "slip"], name: "Drinker", skill: "siphon", does: "She gets back twice as much health", n: [3, 6], tell: n => `While she's at full health, her hits do ${n} more` }],
    sealer: [{ k: "breaker", ult: "smash", own: ["crack", "slide"], name: "Breaker", skill: "crack", does: "Each seal does 2 more", plus: 2, n: [0, 1], tell: n => `When a sealed creature is finished, its seals pass to ${n ? "both of the ones" : "one"} next to it` }, { k: "notary", ult: "holdto", own: ["melt", "hush"], name: "Notary", skill: "stamp", does: "Its blow this round does 2 less", n: [1, 2], tell: n => `Every seal on a creature takes ${n} off its blows for as long as it stays on` }],
    platy: [{ k: "echo", ult: "again", own: ["mimic", "egg"], name: "Echo", skill: "mimic", does: "The first hit does 4 more", n: [3, 6], tell: n => `He and whoever he copied get ${n} guard` }, { k: "sting", ult: "dose", own: ["spur", "sense"], name: "Stinger", skill: "spur", at: ALL, does: "It reaches every place", n: [2, 4], tell: n => `Poisoned creatures' blows do ${n} less` }]
  };
  Object.values(PATHS).forEach(L => L.forEach(P => { P.say = P.tell(P.n[0]); P.more = P.tell(P.n[1]); }));
  /* how much this animal's path does. An animal grows at its third improvement, and then it does more */
  const GROWS = 3, amt = p => pathOf(p).n[p.big ? 1 : 0], ruleOf = p => p.big ? pathOf(p).more : pathOf(p).say;
  const pathOf = p => p && p.path ? PATHS[p.id].find(x => x.k === p.path) : null, bent = (h, k) => { const P = pathOf(h); return P && P.skill === k ? P : null; };
  const ups = p => Object.values(p.up || {}).reduce((a, n) => a + n, 0), on1 = (s, k) => s.party.find(p => p.path === k);
  /* an improvement just made in this run is dealt with straight away, as its card said. Older ones, from Heidelberg or from before a pick, wait: one after each fight, so nobody gets four at once */
  const ready = (s, p) => ups(p) > (p.base || 0) || (s.fights || 0) > (s.picked || 0);
  /* who is ready to grow, if anyone */
  const buds = s => s.starter || s.phase === "fight" || s.phase === "end" ? null : s.party.find(p => p.path && !p.big && ups(p) >= GROWS && ready(s, p)) || null;
  function grow(s) { const p = buds(s); if (!p) return false; p.big = 1; p.ult = 1; if (!p.skills.includes(pathOf(p).ult)) p.skills.push(pathOf(p).ult); p.base = ups(p); s.picked = s.fights || 0; tidy(s); return true; }
  /* who has a path to pick, if anyone */
  const forks = s => s.starter || s.phase === "fight" || s.phase === "end" ? null : s.party.find(p => bare(p) && (p.due || ups(p) >= 1 && ready(s, p))) || null;
  /* an animal's first lesson is its path (Bryan: "I'll have upgrades that are then cut off because of my evolution"). So nothing it improves or learns in a run is ever closed off afterwards */
  const bare = p => !!PATHS[p.id] && !p.path, free1 = id => PEOPLE[id].kit.filter(k => !PATHS[id].some(P => P.own.includes(k)));
  /* what an animal can still have: everything, until a path closes off the other one's two */
  const shutBy = (id, P) => PATHS[id].find(x => x !== P).own, kitOf = p => { const P = pathOf(p); return P ? PEOPLE[p.id].kit.filter(k => !shutBy(p.id, P).includes(k)).concat(p.big ? P.ult : []) : PEOPLE[p.id].kit; };
  function choose(s, i) {
    const p = forks(s); if (!p || !PATHS[p.id][i]) return false; const P = PATHS[p.id][i], shut = shutBy(p.id, P); p.path = P.k;
    const gone = (s.taken || []).filter(o => o.t === "memory" && o.p === p.id && !o.back).map(o => o.k); let spare = 0;
    shut.forEach(k => { spare += lvl(p, k); delete p.up[k]; if (p.tw) delete p.tw[k]; }); p.skills = kitOf(p).filter(k => !gone.includes(k));
    /* nothing you've earned is lost: improvements on a skill that closes move to the ones the path keeps */
    [P.skill, ...P.own, ...p.skills].forEach(k => { while (spare && p.skills.includes(k) && lvl(p, k) < 2) { p.up[k] = lvl(p, k) + 1; spare--; } });
    if (p.due) { delete p.due; const k = [P.skill, ...P.own, ...p.skills].find(k => p.skills.includes(k) && lvl(p, k) < 2); if (k) p.up[k] = lvl(p, k) + 1; }
    p.base = ups(p); s.picked = s.fights || 0; tidy(s); return true;
  }
  const SLOTS = 2;

  /* front of the line first */
  const PACKS = [
    [["hound", "corkling"], ["corkling", "corkling", "mustfly"], ["hound", "weeper"], ["corkling", "weeper", "mustfly"], ["corkling", "hound", "corkling"]],
    [["hollow", "corkling", "widow"], ["racker", "mustfly", "widow"], ["hollow", "hound", "mould"], ["racker", "hollow", "corkling"], ["hound", "racker", "mould"], ["corkling", "hollow", "weeper", "mustfly"]],
    [["pressman", "hound", "vinegar"], ["vine", "pressman", "mustfly"], ["pressman", "widow", "mould"], ["vine", "hollow", "vinegar"], ["racker", "vine", "vine"]]
  ];
  const HARD = [
    [["hound", "hound", "weeper"], ["hound", "corkling", "corkling", "mustfly"]],
    [["hollow", "racker", "widow", "weeper"], ["hollow", "hollow", "mould"], ["racker", "widow", "widow", "mustfly"]],
    [["pressman", "lees", "weeper"], ["lees", "vinegar", "mould"], ["pressman", "vine", "vinegar", "mustfly"]]
  ];

  /* ---------- small helpers ---------- */
  const has = (s, b) => s.bottles.includes(b) ? (s.str && s.str[b] || 1) * (s.fight && s.fight.glass === b ? 2 : 1) : 0;
  /* wines that get better lying down: how many wins until each step up. The rest are for drinking young, as they are in life */
  const KEEP = { oldvine: [2, 5], magnum: [2, 5], reserve: [2, 5], oak: [3, 6], half: [3, 6], late: [2, 5], night: [3, 6], growth: [3, 6], missing: [4, 7], own: [3, 6], hermit: [3, 6], gruner: [3], ice: [3, 6], comman: [2, 5], madeira: [3, 6], zin: [2, 5], pinot: [2, 5], brun: [3, 6], px: [3], ribera: [3, 6], blanc: [2, 5], eszen: [4, 7], somlo: [2, 5], vill: [2, 5], bika: [2, 5], dao: [2, 5], malbec: [2, 5], chablis: [2, 5] };
  /* and then they go over: this many wins after its best, a wine has oxidized, and it's worth nothing. These three are made by letting the air in, so nothing more can happen to them */
  const HOLDS = 3, FOREVER = ["madeira", "own", "px"], turns = b => !KEEP[b] || FOREVER.includes(b) ? Infinity : KEEP[b][KEEP[b].length - 1] + HOLDS;
  const stage = (b, age) => age >= turns(b) ? 0 : 1 + (KEEP[b] || []).filter(x => age >= x).length, RACK = 3;
  /* what it does at each strength. {3} is a number that grows with it */
  const AGED = { half: ["A second free swap every round", "Three free swaps every round", "Four free swaps every round"], own: ["Once a fight, someone who would fall stays up with 1 health", "Twice a fight, someone who would fall stays up with 1 health", "Three times a fight, someone who would fall stays up with 1 health"], gruner: ["Half of the guard you have left carries over to the next round", "All the guard you have left carries over to the next round"], comman: ["The first skill each round that burns candle burns none", "The first two skills each round that burn candle burn none", "The first three skills each round that burn candle burn none"],
    madeira: ["For the first three rounds after the candle goes out, you lose nerve but no health", "For the first six rounds after the candle goes out, you lose nerve but no health", "For the first nine rounds after the candle goes out, you lose nerve but no health"], px: ["When a hit finishes a creature, the damage left over goes into the next one", "When a hit finishes a creature, double the damage left over goes into the next one"], ribera: ["The last animal to act each round does double damage", "The last animal to act each round does triple damage", "The last animal to act each round does four times the damage"], eszen: ["In the first round of a fight, everyone acts twice", "In the first two rounds of a fight, everyone acts twice", "In the first three rounds of a fight, everyone acts twice"],
    missing: ["In the first round of a fight, every hit does 2 more", "In the first round of a fight, every hit does 4 more", "In the first round of a fight, every hit does 6 more"], ice: ["In the first round of a fight, every blow against you does 3 less", "In the first round of a fight, every blow against you does 6 less", "In the first round of a fight, every blow against you does 9 less"], brun: ["All your hits do 1 more for every 3 fights you've won", "All your hits do 2 more for every 3 fights you've won", "All your hits do 3 more for every 3 fights you've won"], bika: ["For every 4 health your side lost last round, your hits do 1 more", "For every 4 health your side lost last round, your hits do 2 more", "For every 4 health your side lost last round, your hits do 3 more"],
    chablis: ["Hits on creatures in places 3 and 4 do 2 more", "Hits on creatures in places 3 and 4 do 4 more", "Hits on creatures in places 3 and 4 do 6 more"], hermit: ["Anything that hits whoever is in place 1 takes 3", "Anything that hits whoever is in place 1 takes 6", "Anything that hits whoever is in place 1 takes 9"], dao: ["Whoever stands in place 2 hits for 2 more", "Whoever stands in place 2 hits for 4 more", "Whoever stands in place 2 hits for 6 more"], blanc: ["While the candle is at 4 or less, every hit does 2 more", "While the candle is at 4 or less, every hit does 4 more", "While the candle is at 4 or less, every hit does 6 more"] };
  /* past what age alone can do, which takes a second glass. Some of these are said in words, so they're written out */
  const WORDS = ["", "one", "two", "three", "four", "five", "six", "seven"], PAST = { half: n => `${WORDS[n + 1][0].toUpperCase() + WORDS[n + 1].slice(1)} free swaps every round`, own: n => `${WORDS[n][0].toUpperCase() + WORDS[n].slice(1)} times a fight, someone who would fall stays up with 1 health`, madeira: n => `For the first ${3 * n} rounds after the candle goes out, you lose nerve but no health`, comman: n => `The first ${WORDS[n]} skills each round that burn candle burn none`, eszen: n => `In the first ${WORDS[n]} rounds of a fight, everyone acts twice`, px: n => `When a hit finishes a creature, ${WORDS[n]} times the damage left over goes into the next one`, ribera: n => `The last animal to act each round does ${WORDS[n + 1] || n + 1} times the damage`, gruner: () => AGED.gruner[AGED.gruner.length - 1] };
  const past = (b, n) => { if (PAST[b]) return PAST[b](n); const A = AGED[b][0].match(/\d+/g), B = AGED[b][1].match(/\d+/g); let i = 0; return AGED[b][0].replace(/\d+/g, () => { const a = +A[i], c = +B[i++]; return a + (c - a) * (n - 1); }); };
  const sayAt = (b, n) => AGED[b] ? AGED[b][n - 1] || past(b, n) : n < 2 ? BOTTLES[b].say : BOTTLES[b].say.replace(/\d+/g, x => x * n);
  const wears = (h, i) => !!(h.items && h.items.includes(i)), worn = (s, i) => s.party.some(p => wears(p, i));
  /* a thing somebody carries has just done something. The page makes it flash */
  const zap = (s, h, i) => { const F = s.fight; if (!F) return; if (F.ev) F.ev.push({ e: "zap", p: h.id, i }); else (F.zap = F.zap || []).push([h.id, i]); }, zapAll = (s, i) => s.party.forEach(p => { if (wears(p, i)) zap(s, p, i); });
  /* the same for a bottle, which belongs to everyone */
  const ZB = (s, b) => zap(s, { id: "" }, "b:" + b);
  /* how a thing or a bottle stands right now: t is a few letters for its counter, on means it's ready, off means it's spent or can't happen yet, say is the same in words. Nothing if there's nothing to count */
  function gauge(s, h, x) {
    const F = s.fight; if (!F) return null; const num = (n, say) => n > 0 ? { t: "+" + n, say: say || `Hits do ${n} more right now` } : { t: "+0", off: 1, say: "Adds nothing right now" };
    if (x === "stick") { const k = (F.hits || 0) % 4; return { t: k + "/4", on: k === 3, say: k === 3 ? "The next hit your side lands does triple" : `${3 - k} more ${k === 2 ? "hit" : "hits"}, and the one after that does triple` }; }
    if (h) {
      if (x === "mirror") return h.twice ? { t: "used", off: 1, say: "Used this round" } : { t: "×2", on: 1, say: `The next skill ${PEOPLE[h.id].name} uses happens twice` };
      if (x === "ink") return h.inked ? { t: "used", off: 1, say: "Used this round" } : { t: "+3", on: 1, say: `${PEOPLE[h.id].name}'s next hit does 3 more` };
      if (x === "chalk") return h.chalked ? { t: "used", off: 1, say: "Used this round" } : { t: "free", on: 1, say: `${PEOPLE[h.id].name} has a free swap of their own` };
      if (x === "lamp") return h.lampd ? { t: "used", off: 1, say: "Used this fight" } : { t: "free", on: 1, say: `The next candle skill ${PEOPLE[h.id].name} uses burns none` };
      if (x === "spindle") return num(h.edge || 0); if (x === "tooth") return num(Math.floor((h.max - h.hp) / 2)); if (x === "purse") return num(Math.floor(s.coins / 10));
      if (x === "snuffer") return s.candle ? { t: "×2", off: 1, say: "The candle is still lit" } : { t: "×2", on: 1, say: "The candle is out, so hits do double" };
      if (x === "doll") return F.doll ? { t: "+3", on: 1, say: "It has gone off. All your hits do 3 more" } : { t: "ready", say: "It hasn't gone off in this fight" };
      if (x === "nail") return h.nailed ? { t: "used", off: 1, say: "Used this fight" } : { t: "+6", on: 1, say: `${PEOPLE[h.id].name}'s next hit does 6 more` }; if (x === "watch") return F.round > 2 ? { t: "+4", on: 1, say: "Hits do 4 more now" } : { t: `${F.round}/3`, off: 1, say: "It starts in the third round" }; if (x === "raven") return h.ravened ? { t: "used", off: 1, say: "Used this fight" } : { t: "ready", say: "It hasn't gone off in this fight" }; if (x === "skeleton") return h.keyed ? { t: "used", off: 1, say: "Used this fight" } : { t: "free", on: 1, say: "Wanda's next skill doesn't use her turn" }; if (x === "trumpet") return h.trumped ? { t: "used", off: 1, say: "Used this round" } : { t: "free", on: 1, say: "The next Copy doesn't use Plonk's turn" }; if (x === "lantern") return F.relit ? { t: "used", off: 1, say: "Used this fight" } : { t: "ready", say: "It hasn't gone off in this fight" }; if (x === "club") return num(Math.floor(h.hp / 4)); if (x === "cat") return h.catted ? { t: "used", off: 1, say: "Used this round" } : { t: "×2", on: 1, say: `${PEOPLE[h.id].name}'s next hit does double` };
      if (x === "glass") return h.rest1 ? { t: "×2", on: 1, say: `${PEOPLE[h.id].name}'s next hit does double` } : { t: "×2", off: 1, say: "Only after a round of hitting nothing" }; if (x === "cup") return h.cupd ? { t: "used", off: 1, say: "Used this fight" } : { t: "ready", on: 1, say: "The next animal Pinot uses a skill on can act again" }; if (x === "ginger") return h.ging ? { t: "used", off: 1, say: "Used this fight" } : { t: "+6", say: "It hasn't gone off in this fight" };
      if (x === "stove") return h.guard ? { t: String(h.guard), say: `${h.guard} guard right now. Whatever is left when the round ends hits the first creature` } : { t: "0", off: 1, say: "No guard right now" };
      if (x === "key") { const n = h.acted ? 0 : 2 - (h.again || 0); return n > 0 ? { t: n + (n === 1 ? " turn" : " turns"), on: n > 1, say: n === 1 ? "1 turn left this round" : `${n} turns left this round` } : { t: "used", off: 1, say: "No turns left this round" }; }
      return null;
    }
    const m = has(s, x) || 1, one = F.round === 1, first = (t, a, b) => one ? { t, on: 1, say: a } : { t: "over", off: 1, say: b || "Only in the first round of a fight" };
    if (x === "brut") return F.first ? { t: "used", off: 1, say: "Used this round" } : { t: "+" + 3 * m, on: 1, say: `Your next hit does ${3 * m} more` };
    if (x === "sancerre") return F.first ? { t: "used", off: 1, say: "Your first hit this round has landed" } : F.clean ? { t: "+5", on: 1, say: "Nobody lost health last round, so your next hit does 5 more" } : { t: "+5", off: 1, say: one ? "Get through a round without losing health" : "Someone lost health last round" };
    if (x === "missing") return first("+" + 2 * m, `Every hit does ${2 * m} more this round`); if (x === "ice") return first("−" + 3 * m, `Every blow against you does ${3 * m} less this round`); if (x === "eszen") return F.round <= m ? { t: "2 turns", on: 1, say: "Everyone acts twice this round" } : { t: "over", off: 1, say: "It has worn off for this fight" };
    if (x === "own") return (s.saved || 0) >= m ? { t: "used", off: 1, say: "Used in this fight" } : { t: "ready", say: "It hasn't gone off in this fight" };
    if (x === "rka") return F.amber ? { t: "used", off: 1, say: "Used in this fight" } : { t: "ready", say: "It hasn't gone off in this fight" };
    if (x === "comman") return (F.lamp || 0) >= m ? { t: "used", off: 1, say: "Used this round" } : { t: "free", on: 1, say: "The next skill that burns candle burns none" };
    if (x === "ribera") { const n = s.party.filter(p => !p.acted).length; return n === 1 ? { t: "×" + (m + 1), on: 1, say: `${PEOPLE[s.party.find(p => !p.acted).id].name} is last to act, so their hits do ${["double", "triple", "four times as much"][m - 1]}` } : { t: n ? n - 1 + " to go" : "used", off: 1, say: n ? `${n - 1} more to act before the last one` : "Everyone has acted" }; }
    if (x === "blanc") return s.candle <= 4 ? { t: "+" + 2 * m, on: 1, say: `The candle is at 4 or less, so every hit does ${2 * m} more` } : { t: "+" + 2 * m, off: 1, say: `The candle is at ${s.candle}. It has to be at 4 or less` };
    if (x === "brun") return num(m * Math.floor((s.fights || 0) / 3)); if (x === "bika") return num(m * Math.floor((F.bled || 0) / 4)); if (x === "szam") return num(2 * F.foes.filter(f => f.husk).length);
    return null;
  }
  /* a new player meets these one at a time. s.known lists the ones that are on so far, and without it they all are */
  const RULES = ["home", "nerve", "still", "kick", "thirst", "light", "wound"], rule = (s, k) => !s.lesson && (!s.known || s.known.includes(k));
  /* the next one to bring in for this fight, if there is one that fits it */
  function nextRule(s) {
    /* nerve can't wait: if something here goes for it, it comes in now */
    if (s.known && s.fight && !s.known.includes("nerve") && s.fight.foes.some(f => FOES[f.k].angel || ["front", "back", 1, 2, 3, 4].some(q => (FOES[f.k][q] || {}).nerve))) return "nerve";
    if (!s.known || !s.fight || s.fight.boss || s.taught !== undefined && (s.fights || 0) - s.taught < (s.guide ? 1 : 2) || s.fight.foes.some(f => f.boss)) return ""; const has1 = x => s.fight.foes.some(f => FOES[f.k][x] || ["front", "back"].some(m => (FOES[f.k][m] || {})[x]));
    /* the first real run after Heidelberg is a guided one: a new rule with every fight from the second on, in this order, as long as something here shows it */
    if (s.guide) return ["home", "nerve", "still", "thirst", "light", "wound", "kick"].find(k => !s.known.includes(k) && (k !== "still" && k !== "kick" || has1(k))) || "";
    return RULES.find(k => !s.known.includes(k) && (k === "still" || k === "kick" ? has1(k) : k === "light" || k === "wound" ? s.floor > 0 : true)) || "";
  }
  function learn(s, k) { s.taught = s.fights || 0; if (s.known && !s.known.includes(k)) s.known.push(k); if (s.known && RULES.every(x => s.known.includes(x))) delete s.known; }
  /* what a move says, without the parts that aren't on yet */
  const sayOf = (s, m) => { let t = m.say || ""; if (!rule(s, "still")) t = t.replace(/(, )?\d more to anyone who hasn't moved/, ""); if (!rule(s, "kick")) t = t.replace(/(, )?and knocks them back a place/, ""); return t; };
  /* each animal has one place it does better in. Not in the first fight, which is scripted */
  const home = (s, p) => rule(s, "home") && !test.nohome && !!p && s.party[PEOPLE[p.id].home - 1] === p, homeIs = (s, k) => s.party.some(p => p.id === k && home(s, p));
  /* who is still standing where they stood when the round began */
  const stood = (s, p) => rule(s, "still") && !!s.fight.stood && s.fight.stood[s.party.indexOf(p)] === p.id;
  const place = (line, x) => line.indexOf(x) + 1;
  const foesAt = (s, at) => at.map(p => s.fight.foes[p - 1]).filter(Boolean);
  const lvl = (h, k) => (h.up && h.up[k]) || 0;
  const twist = (h, k) => h.tw && h.tw[k] ? TW[k] : null, power = (h, k) => Math.min(lvl(h, k), twist(h, k) ? 1 : 2);
  /* a skill as this animal has it */
  const has2 = (h, k, x) => { if (x === "from" && wears(h, "boots")) return ALL; if (x === "cd" && wears(h, "box")) return 0; const t = twist(h, k), P = bent(h, k); if (P && P[x] !== undefined) return P[x]; return t && t[x] !== undefined ? t[x] : SK[k][x]; };
  const says = (h, k) => { let t = SK[k].say(power(h, k), h); const w = twist(h, k), b = bent(h, k), out = []; /* where a path or a twist replaces a line, the old line goes */
    if (w && w.wick === 0) t = t.replace(/\. Uses \d+ candle/, "");
    if (w && (k === "mallet" || k === "corkshot")) t = t.replace("knock it back a place", "knock it all the way to the back"); else if (w && k === "recount") t = t.replace("does 3 more", "does 7 more"); else if (w) out.push(w.say);
    if (b && b.swap) t = t.replace(b.swap[0], b.swap[1]); else if (b && b.plus) t = t.replace(/\d+/, x => +x + b.plus); /* one number, not a number and "2 more" */ else if (b) out.push(b.does);
    return [t, ...out].join(". "); };
  const wax = (s, n) => { s.candle = Math.max(s.candle, Math.min(s.wax, s.candle + n)); }, mend = p => { p.max += p.hurt || 0; p.hurt = 0; }, gash = p => { if (p.max > 5) { p.max -= 2; p.hurt = (p.hurt || 0) + 2; p.hp = Math.min(p.hp, p.max); } };
  const heal = (p, n) => { if (wears(p, "coat")) return; p.hp = Math.min(p.max, p.hp + n); };
  const calm = (p, n) => { p.nerve = Math.min(p.nmax, p.nerve + n); };
  const swap = (line, a, b) => { const i = line.indexOf(a), j = line.indexOf(b); line[i] = b; line[j] = a; };
  const log = (s, e) => { if (s.fight && s.fight.ev) s.fight.ev.push(e); };
  const RISING = M("Gets up", "does nothing this round", {});
  const moveOf = (f, p) => f.rise ? RISING : f.mask ? moveOf({ k: f.mask.k, half: f.mask.half, kit: f.mask.kit }, f.mask.p) : f.kit && p < 4 ? moveOf({ k: f.kit[p - 1], half: f.half }, p) : FOES[f.k].moves ? f.half && FOES[f.k].moves2[p] || FOES[f.k].moves[p] : p <= 2 ? FOES[f.k].front : FOES[f.k].back;
  /* where it will land: the places it picked, unless somebody has dared it or fooled it */
  const aimOf = (f, p, s) => { const m = moveOf(f, p); let a = m.spin ? m.spin.map(o => (f.aim + o) % 4 + 1).sort() : m.at[f.aim % m.at.length]; if (!a.length) return a; const i = f.lure && s && !f.turned ? s.party.findIndex(q => q.id === f.lure) : -1; if (i >= 0) a = [i + 1]; if (f.shift && !f.turned) a = a.map(q => q + f.shift).filter(q => q <= 4); return a; };
  /* what the angel does with the things you gave it, unless Moritz has sold them back to you */
  const gifts = s => s.taken.filter(o => !o.back && (s.floor > 2 ? o.keep : o.f === s.floor)), gave = (s, t) => gifts(s).filter(o => o.t === t).length;
  /* the whole size of a blow. The page uses this too, so the card and the rules can't disagree */
  function blowOf(s, f, m) {
    if (!m.dmg) return 0; let n = baseOf(f, m) + (rule(s, "light") && (f.heat === undefined ? s.candle : f.heat) <= DIM ? pull(s) : 0) + (f.dry || 0) + (f.fizz || 0) + (f.wind || 0);
    if (f.turned) return n + (f.plus || 0) + (has(s, "table") ? 4 : 0);
    if (f.k === "burning") n += Math.floor((f.heat === undefined ? s.candle : f.heat) / 3); if (f.k === "counting") n += f.count || 0; if (bad(s, f, "turns")) n += 2 * Math.max(0, (s.fight.used || 0) - 4);
    if (FOES[f.k].angel) n += gave(s, "memory"); if (has(s, "ice") && s.fight.round === 1) n -= 3 * has(s, "ice");
    if (f.sour && on1(s, "sting")) n -= amt(on1(s, "sting")); if (f.seal && on1(s, "notary")) n -= f.seal * amt(on1(s, "notary")); return Math.max(0, n - (f.held || 0));
  }
  const nerveOf = (s, f, m) => !rule(s, "nerve") ? 0 : (m.nerve || 0) + (m.nerve && s.fight && s.fight.burnt && bad(s, f, "burn") ? 1 : 0) + (m.dmg && FOES[f.k].angel ? gave(s, "courage") : 0);
  /* who is still to be dealt with. A locked cask only counts once everything guarding it is gone, so the fight goes on until it's open or rolled away */
  const live = s => { if (!s.fight) return []; const L = s.fight.foes.filter(f => !f.husk); return L.length ? L : s.fight.foes.filter(f => f.k === "lock"); };
  const test = { still: 0, nohome: 0, tough: typeof process !== "undefined" && process.env && process.env.TOUGH ? JSON.parse(process.env.TOUGH) : 0, mean: typeof process !== "undefined" && process.env && process.env.MEAN ? JSON.parse(process.env.MEAN) : 0 }; /* the test players can switch pushing off, to see how much it matters */

  /* the wine that's still in a creature when it's finished. Each kind of creature always leaves the same one, so you can plan for it.
     us: what your side gets when somebody spends a turn sharing it. them: what the creature beside it gets if it's still there at the end of the next round */
  const process0 = { dry: typeof process !== "undefined" && process.env && process.env.NOWINE };
  const WINE = {
    red: { name: "Red wine", say: "everyone gets back 2 health", foe: "gets back 6 health", us(s) { s.party.forEach(p => heal(p, 2)); }, them(f) { f.hp = Math.min(f.max, f.hp + 6); } },
    white: { name: "White wine", say: "everyone gets 2 guard and 1 nerve", foe: "gets 5 guard", us(s) { s.party.forEach(p => { p.guard += 2; calm(p, 1); }); }, them(f) { f.guard += 5; } },
    fizz: { name: "Sparkling wine", say: "everyone who hasn't acted does 2 more with their next hit", foe: "hits for 3 more from then on", us(s, h) { s.party.forEach(p => { if (p !== h && !p.acted) p.boost = (p.boost || 0) + 2; }); }, them(f) { f.dry = (f.dry || 0) + 3; } }
  };
  const FIZZ = ["corkling", "mustfly", "widow", "clock", "cage", "fan", "bat"], WHITE = ["weeper", "icegrape", "coat", "mould", "vinegar", "skin", "sardine", "flaskling"], wineOf = k => FIZZ.includes(k) ? "fizz" : WHITE.includes(k) ? "white" : "red";
  /* who gets to a cask first: whoever stands behind it, or in front if there's nobody behind */
  const drinker = (s, f) => { const L = s.fight.foes, i = L.indexOf(f); return [L[i + 1], L[i - 1]].find(x => x && !x.husk && x.hp > 0); };
  /* a finished creature leaves a cask, which holds its place in the line until someone breaks it */
  /* finishing two in the same round pays if something is still standing, so the last two going together by luck doesn't count. Three or four always pay */
  const SPREE = [0, 0, 6, 12, 18];
  function spree(s, f) { const F = s.fight, n = F.down = (F.down || 0) + 1, c = SPREE[Math.min(4, n)]; if (!c || n === 2 && !live(s).some(x => x.hp > 0)) return; s.coins += c; F.haul = (F.haul || 0) + c; if (n === 2) s.pairs = (s.pairs || 0) + 1; if (n === 3) s.trios = (s.trios || 0) + 1; log(s, { e: "spree", u: f.u, n, c }); }
  /* it isn't over: the next stage, on a full bar, with everything that was on it gone. It spends this round getting up */
  function rise(s, f) {
    f.k = FOES[f.k].next; f.hp = f.max = Math.min(f.max, foe(s, f.k).max); /* a fight saved before there were stages has a much longer bar */ f.guard = 0; f.rise = 1; f.half = 1; ["kit", "mask", "sour", "sourN", "seal", "mark", "inked", "held", "hooped", "owe", "tab", "due", "dueN", "vow", "dry", "wind", "lure", "shift", "turned", "stuck", "took", "count", "iced"].forEach(k => { delete f[k]; });
    s.party.forEach(p => { heal(p, RISE[0]); calm(p, RISE[1]); }); if (f.k === "first3") s.fight.foes = s.beat.filter(k => FOES[k] && FOES[k].angel).slice(-3).map(k => { const x = foe(s, k); x.hp = x.max = Math.max(4, Math.round(f.max * ECHO[0])); x.mean = ECHO[1]; x.half = 1; x.boss = 0; x.echo = 1; x.guard = 0; x.holds = ""; x.rise = 1; x.aim = Math.floor(rnd(s) * 12); return x; }).concat(f); /* the ones you've beaten stand in front of it */
    log(s, { e: "rise", u: f.u, k: f.k });
  }
  function sweep(s) {
    s.fight.foes.forEach(f => { if (f.hp <= 0 && FOES[f.k].next) rise(s, f); });
    if (s.fight.foes.some(f => f.k === "first3" && f.hp <= 0)) s.fight.foes = s.fight.foes.filter(f => !f.echo);
    const F = s.fight, gone = F.foes.filter(f => f.hp <= 0);
    if (!gone.length) return; const spill = has(s, "fino") ? gone.filter(f => f.husk).map(f => F.foes[F.foes.indexOf(f) + 1]).filter(x => x && !x.husk && x.hp > 0) : [];
    if (worn(s, "cauldron")) gone.forEach(f => { if (f.sour && !f.husk) zapAll(s, "cauldron"), F.foes.forEach(x => { if (x.hp > 0 && !x.husk) { x.sourN = (x.sour ? x.sourN : 0) + f.sourN; x.sour = 3; } }); });
    if (on1(s, "breaker")) gone.forEach(f => { if (!f.seal || f.husk) return; const L = kin(s, f).filter(y => y.hp > 0); (on1(s, "breaker").big ? L : L.slice(0, 1)).forEach(x => { x.seal = (x.seal || 0) + f.seal; }); f.seal = 0; }); if (on1(s, "trap")) gone.forEach(f => { if (!f.sour || f.husk) return; const i = F.foes.indexOf(f); (on1(s, "trap").big ? F.foes : [F.foes[i - 1], F.foes[i + 1]]).forEach(x => { if (x && x !== f && x.hp > 0 && !x.husk) { x.sourN = Math.max(x.sour ? x.sourN : 0, f.sourN); x.sour = 3; } }); });
    gone.forEach(f => { log(s, { e: "foedown", u: f.u, k: f.k }); if (f.k === "lock") F.freed = 1; if (f.husk) return; s.kills = (s.kills || 0) + 1; if (!s.lesson && f.k !== "lock") spree(s, f); if (rule(s, "nerve")) s.party.forEach(p => { if (p.nerve < p.nmax && p.nerve > 0) { calm(p, FRIGHT.win); log(s, { e: "calm", p: p.id, n: FRIGHT.win }); } }); if (has(s, "late")) s.candle = Math.max(s.candle, Math.min(s.wax, s.candle + has(s, "late"))); });
    F.foes = F.foes.map(f => f.hp > 0 ? f : f.husk ? null : { u: s.uid = (s.uid || 0) + 1, k: "cask", husk: 1, hp: FOES.cask.hp, max: FOES.cask.hp, guard: 0, aim: 0, was: f.k, wine: process0.dry ? "" : f.holds || "" }).filter(Boolean);
    spill.forEach(x => { if (F.foes.includes(x)) wound(s, x, 5); });
  }
  function wound(s, f, n) { const g = Math.min(f.guard, n); f.guard -= g; f.hp -= n - g; if (n > g) { f.sore = 1; f.took = (f.took || 0) + n - g; s.top = Math.max(s.top || 0, n - g); } log(s, { e: "foehit", u: f.u, n: n - g }); sweep(s); }
  function hit(s, h, f, n) {
    if (f.hp <= 0) return;
    const at = place(s.fight.foes, f); n += (f.mark || 0) + (h.boost || 0) + (s.party[0] === h ? 2 : 0); h.boost = 0; /* the front hits harder */ if (wears(h, "ink") && !h.inked) { h.inked = 1; n += 3; zap(s, h, "ink"); }
    if ((h.id === "auditor" || h.id === "platy") && home(s, h)) n += 2; if (h.id === "ratter" && home(s, h) && !f.husk) { f.sourN = Math.max(f.sour ? f.sourN : 0, 2); f.sour = 3; }
    if (has(s, "brut") && !s.fight.first) { n += 3 * has(s, "brut"); ZB(s, "brut"); }
    if (has(s, "growth") && s.party[0] === h) n += 2 * has(s, "growth");
    if (has(s, "missing") && s.fight.round === 1) n += 2 * has(s, "missing");
    if (has(s, "blanc") && s.candle <= 4) n += 2 * has(s, "blanc");
    if (has(s, "chablis") && at > 2) n += 2 * has(s, "chablis"); if (has(s, "zin") && h.hp <= h.max / 2) n += 2 * has(s, "zin"); if (has(s, "sauv") && h.nerve >= h.nmax) n += 1 * has(s, "sauv");
    if (has(s, "sancerre") && !s.fight.first && s.fight.clean) { n += 5; ZB(s, "sancerre"); } if (has(s, "pinot") && f.count === 1) n += 3 * has(s, "pinot");
    if (f.k === "stand" && s.fight.foes.some(x => x.k === "coat")) n = Math.ceil(n / 2);
    const F = s.fight, next = F.foes[at]; if (rule(s, "light") && s.candle >= BRIGHT) n += pull(s); if (F.doll) n += 3; if (has(s, "dorn")) n += f.dry || 0; if (has(s, "dao") && s.party[1] === h) n += 2 * has(s, "dao"); if (has(s, "talha")) n += h.hurt || 0; if (has(s, "bika")) n += has(s, "bika") * Math.floor((F.bled || 0) / 4);
    if (h.path === "wall1") n += Math.floor(h.guard / amt(h)); if (h.path === "drink" && h.hp >= h.max) n += amt(h); if (h.path === "roller" && F.stood && F.stood.indexOf(h.id) > 0) n += amt(h); if (h.path === "wild" && F.lit && F.by === "nun") n += Math.max(0, s.wax - s.candle); if (has(s, "somlo") && F.lit) n += 4 * has(s, "somlo"); if (has(s, "vill") && f.hp >= f.max && !f.husk) n += 4 * has(s, "vill"); if (has(s, "brun")) n += has(s, "brun") * Math.floor((s.fights || 0) / 3); if (has(s, "szam")) n += 2 * F.foes.filter(x => x.husk).length; if (has(s, "sap") && FOES[f.k].angel) n += 6 * has(s, "sap"); n += h.edge || 0; if (h.edge) zap(s, h, "spindle"); if (worn(s, "crown")) { n += 4; zapAll(s, "crown"); }
    if (wears(h, "tooth") && h.max - h.hp > 1) { n += Math.floor((h.max - h.hp) / 2); zap(s, h, "tooth"); } if (wears(h, "purse") && s.coins > 9) { n += Math.floor(s.coins / 10); zap(s, h, "purse"); } if (F.doll) zapAll(s, "doll");
    if (has(s, "ribera") && h.acted && s.party.every(p => p.acted)) { n *= 1 + has(s, "ribera"); ZB(s, "ribera"); } if (wears(h, "nail") && !h.nailed) { h.nailed = 1; n += 6; zap(s, h, "nail"); } if (wears(h, "watch") && F.round > 2) { n += 4; zap(s, h, "watch"); } if (wears(h, "pin") && at === 1) { n += 3; zap(s, h, "pin"); } if (wears(h, "spyglass") && at > 2) { n += 4; zap(s, h, "spyglass"); } if (wears(h, "club")) { n += Math.floor(h.hp / 4); zap(s, h, "club"); } if (wears(h, "chain")) n += 5;
    if (worn(s, "cat")) { if (!wears(h, "cat")) n = Math.max(1, n - 2); else if (!h.catted) { h.catted = 1; n *= 2; zap(s, h, "cat"); } } if (wears(h, "darn") && f.guard) { f.guard = 0; zap(s, h, "darn"); } if (wears(h, "gloves")) { n += 5; if (h.hp > 1) h.hp--; zap(s, h, "gloves"); } if (wears(h, "slipper")) { n *= 2; zap(s, h, "slipper"); } if (wears(h, "glass") && h.rest1) { h.rest1 = 0; n *= 2; zap(s, h, "glass"); } h.struck = 1; if (wears(h, "snuffer") && !s.candle) { n *= 2; zap(s, h, "snuffer"); } F.hits = (F.hits || 0) + 1; if (worn(s, "stick") && F.hits % 4 === 0) { n *= 3; zapAll(s, "stick"); }
    f.count = (f.count || 0) + 1; F.first = 1; if (wears(h, "spindle")) h.edge = (h.edge || 0) + 1; if (wears(h, "goose")) { s.coins++; zap(s, h, "goose"); }
    if (f.count > 1 && h.hp > 1 && bad(s, f, "many")) { const d = Math.min(2, h.hp - 1); h.hp -= d; log(s, { e: "hurt", p: h.id, n: d }); }
    if (wears(h, "apple") && !f.husk) { f.sourN = (f.sour ? f.sourN : 0) + 2; f.sour = 3; zap(s, h, "apple"); }
    if (F.half) n = Math.ceil(n / 2); if (bad(s, f, "big")) n = Math.min(n, CAP[Math.min(2, s.floor)] + f.guard); const over = n - f.hp - f.guard; wound(s, f, n);
    if (over > 0 && !f.husk && has(s, "px")) { const x = live(s)[0]; if (x) wound(s, x, over * has(s, "px")); }
    if (f.husk && f.hp <= 0 && wears(h, "broom")) { zap(s, h, "broom"); live(s).slice().forEach(x => wound(s, x, 4)); }
    if (f.hp <= 0 && !f.husk && wears(h, "raven") && !h.ravened) { h.ravened = 1; zap(s, h, "raven"); s.party.forEach(p => { if (p !== h && !p.missed) p.acted = 0; }); }
    ["fishhook", "bellows"].forEach((x, i) => { if (wears(h, x) && !((h.tugged || 0) & (i + 1)) && f.hp > 0 && !f.husk && live(s).length > 1) { h.tugged = (h.tugged || 0) | (i + 1); zap(s, h, x); shove(s, f, i ? 1 : -1); } });
    if (wears(h, "snow") && !h.snowed && f.hp > 0 && !f.husk) { h.snowed = 1; f.held = (f.held || 0) + 3; f.iced = 1; zap(s, h, "snow"); }
    if (f.hp <= 0 && !f.husk && wears(h, "horn")) { zap(s, h, "horn"); s.party.forEach(p => { if (p !== h) p.boost = (p.boost || 0) + 2; }); }
    if (wears(h, "drum") && f.hp > 0) { zap(s, h, "drum"); const i = s.party.indexOf(h); [s.party[i - 1], s.party[i + 1]].filter(Boolean).forEach(() => { if (f.hp > 0) wound(s, f, 2); }); }
    if (wears(h, "thread") && next && next !== f && next.hp > 0) { zap(s, h, "thread"); wound(s, next, Math.ceil(n / 2)); }
    if (f.hp <= 0 && !f.husk) { if (has(s, "malbec")) heal(h, 2 * has(s, "malbec")); if (wears(h, "shoes") && h.acted) { h.acted = 0; zap(s, h, "shoes"); } }
  }
  function bump(s, f) { if (has(s, "rose") && f.hp > 0 && !f.husk) wound(s, f, 2); }
  function shove(s, f, by) {
    if (f.hp <= 0) return; const L = s.fight.foes, i = L.indexOf(f); if (i < 0) return;
    if (test.still || f.stuck) return; if (f.boss) by = Math.sign(by);
    const j = Math.max(0, Math.min(L.length - 1, i + by)); if (i === j) return;
    L.splice(i, 1); L.splice(j, 0, f); if (f.hoops) f.hoops--; if (f.k === "riddler") f.aim++; log(s, { e: "foemove", u: f.u }); { const T1 = s.party.find(p => p.id === s.fight.by); if (T1 && wears(T1, "rind") && !f.husk) { f.sourN = Math.max(f.sour ? f.sourN : 0, 3); f.sour = 3; zap(s, T1, "rind"); } } const by1 = s.party.find(p => p.id === s.fight.by); if (by1 && wears(by1, "bell") && !f.husk) zap(s, by1, "bell"), wound(s, f, 4 * Math.abs(i - j)); if (by1 && by1.path === "ram" && !f.husk && f.hp > 0) wound(s, f, amt(by1) * Math.abs(i - j)); if (by1 && by1.path === "herd" && f.hp > 0) f.held = (f.held || 0) + amt(by1); bump(s, f);
  }

  /* ---------- fights ---------- */
  /* the further you go, the tougher they get: more health lower down, and harder blows in the last rows of a floor */
  const ENV = k => typeof process !== "undefined" && process.env && process.env[k] ? JSON.parse(process.env[k]) : 0;
  const RISE = [3, 2], ECHO = ENV("ECHO") || [.22, -2]; /* back up between stages: health and nerve for everyone. The echoes: how much of the bar each has, and what it adds to a blow */
  const TOUGH = ENV("TOUGH") || [[1.95, 2.2], [2.65, 2.95], [4.2, 4.65], [4.3, 4.3]], MEAN = ENV("MEAN") || [[0, 0], [1, 1], [2, 3], [3, 3]], SOFT = ENV("SOFT") || [.65, .76, .95, .95], BIG = ENV("BIG") || [1, 1.85, 4.5, 6.3];
  const LOCAL = [1, 1.4, 1.8, 1.8], LOCALHIT = [0, 1, 2, 2];
  /* what a blow does before anything in the fight changes it */
  const baseOf = (f, m) => m.dmg ? Math.max(1, Math.round((Math.round((m.dmg + (f.lift || 0)) * (f.soft || 1)) + (f.mean || 0)) * (f.ease || 1)) + (f.old || 0)) : 0;
  /* the first levels are gentler. Health and hits, by level: everything is measured against level 2 */
  const EASE = ENV("EASE") || [.84, .88, .88, .92, .98, 1.02, 1.05], GENTLE = ENV("GENTLE") || [.95, 1.05, 1.12, 1.12, 1.12, 1.12, 1.12];
  /* harder levels. Each one keeps everything from the levels before it */
  const LEVELS = ["The easiest level", "Everything you fight has more health", "Everything hits harder, and everyone starts with 1 less nerve", "Everything has a little more health, and Moritz charges a quarter more", "Everything has a little more health, and the first creature in every fight is an old one", "Everything has a little more health, and angels and guardians have a fifth more", "Everything has a little more health, and every angel takes two things before it fights you"];
  const hard = (s, n) => (s.level || 0) >= n;
  /* what Moritz gives you at the top of the stairs makes a run easier, and so do the coins for finishing several at once, so everything has more health to match */
  const REPAY = ENV("REPAY") || 1.12;
  function foe(s, k, old) { const d = FOES[k], late = s.at && s.at[0] > 2 ? 1 : 0, up = s.lesson ? 1 : d.boss ? (d.angel ? BIG[s.floor] : (k === "tun" || k === "stand" ? [1, 1.4, 2] : [.7, 1, 1.45])[s.floor]) * (hard(s, 5) ? 1.2 : 1) : TOUGH[s.floor][late] * (d.local ? LOCAL[s.floor] : 1), hp = Math.round(d.hp * up * (s.lesson ? 1 : EASE[s.level || 0] * (s.gift ? REPAY : 1))) + (old ? 4 : 0) + (d.angel ? 10 * gave(s, "years") : 0); return { u: s.uid = (s.uid || 0) + 1, k, hp, max: hp, mean: s.lesson ? 0 : d.boss ? (d.angel ? [-1, 0, 2, 3] : [0, 1, 3])[s.floor] : MEAN[s.floor][late], soft: s.lesson ? 1 : SOFT[s.floor], ease: s.lesson ? 1 : GENTLE[s.level || 0], lift: d.local ? LOCALHIT[s.floor] : 0, guard: 0, aim: Math.floor(rnd(s) * 12), boss: d.boss || 0, old: old ? 1 : 0, hoops: d.hoops || 0, dry: !s.lesson && worn(s, "crown") ? 3 : 0, kit: k === "first" ? s.beat.slice(0, 3) : 0 }; }
  /* the guard a boss puts up at the start of a round */
  const plate = (s, f) => { if (f.hoops) f.guard += 2 * f.hoops; if (FOES[f.k].angel && !f.echo) f.guard += 3 * gave(s, "bottle"); };
  /* guard that paths give at the start of a round */
  const dawn = (s, p) => (on1(s, "keep") && s.candle >= BRIGHT ? amt(on1(s, "keep")) : 0) + (p.path === "saver" ? amt(p) * (p.press || 0) : 0);
  /* at most one creature in a fight carries wine, and only in about two fights out of three. A drop shows which */
  const WINY = .65;
  function fill(s) {
    if (s.lesson && !s.starter) return; const L = s.fight.foes.filter(f => !f.boss && !f.husk && f.k !== "lock"); if (!L.length) return;
    if (s.starter) { if (s.starter < 3 || s.starter > 5) L[0].holds = wineOf(L[0].k); if (s.starter === 1) L[1].holds = wineOf(L[1].k); return; }
    const y = rnd(s) < WINY, f = pick(s, L); if (y) f.holds = wineOf(f.k);
  }
  /* wine still in the casks when the fight's over. Everyone drinks it, and what can't be felt until there's a fight waits for the next one */
  function drain(s) {
    const L = s.fight.foes.filter(f => f.wine).map(f => f.wine); s.drank = L; if (!L.length) return; const T = s.toast = s.toast || { guard: 0, boost: 0 };
    L.forEach(w => { if (w === "red") s.party.forEach(p => heal(p, 2)); if (w === "white") { s.party.forEach(p => calm(p, 1)); T.guard += 2; } if (w === "fizz") T.boost += 2; }); s.fight.foes.forEach(f => { f.wine = ""; });
  }
  function startFight(s, pack, tough) {
    s.fight = { foes: pack.map((k, i) => foe(s, k, i === 0 && !pack.some(q => FOES[q].boss) && (tough || hard(s, 4) && !s.lesson && !FOES[k].boss))), round: 1, swaps: 1 + has(s, "half"), first: 0, hard: tough ? 1 : 0, boss: pack.some(k => FOES[k].angel) ? 1 : 0 }; s.fight.foes.forEach(f => plate(s, f));
    s.party.forEach((p, i) => { p.guard = 3 * has(s, "reserve") + (i ? 0 : LEAD) + dawn(s, p); p.acted = 0; p.cd = {}; p.press = 0; p.boost = 0; p.vigil = 0; p.thorn = i ? 0 : 3 * has(s, "hermit"); p.root = 0; p.once = {}; p.missed = 0; p.edge = 0; p.copy = ""; p.again = 0; p.twice = 0; p.inked = 0; p.chalked = 0; p.lampd = 0; p.trod = 0; }); trip(s);
    s.fight.stood = s.party.map(p => p.id); s.party.forEach(p => { if (p.id === "turner" && home(s, p)) p.press = 1; });
    if (s.feather) { s.feather = 0; s.party.forEach(p => { p.guard += 4; }); }
    s.party.forEach(p => { p.ging = 0; p.cupd = 0; p.struck = 0; p.rest1 = 0; p.snowed = 0; p.nailed = 0; p.tugged = 0; p.catted = 0; p.ravened = 0; p.keyed = 0; p.trumped = 0; if (wears(p, "walnut")) p.guard += 5; if (wears(p, "mat") && home(s, p)) p.guard += 3; });
    if (worn(s, "flute")) { s.fight.foes.forEach(f => { if (!f.boss && !f.husk) f.hp = Math.ceil(f.hp * .75); }); s.party.forEach(p => { p.nerve = Math.max(1, p.nerve - 2); }); }
    if (s.toast) { s.party.forEach(p => { p.guard += s.toast.guard; p.boost += s.toast.boost; }); s.toast = null; }
    fill(s); s.saved = 0; s.phase = "fight";
  }
  const burns = (s, h, k) => k === "burn" && h.id === "nun" && home(s, h) || has(s, "comman") > (s.fight.lamp || 0) || wears(h, "lamp") && !h.lampd ? 0 : has2(h, k, "wick") || 0;
  /* the open wines that would do more if they counted twice. Not the ones that have already done their work, or only work between fights */
  const DONE = ["oldvine", "magnum", "reserve", "night", "tawny", "rka"], EARLY = { missing: 1, ice: 1, eszen: 2 };
  const glasses = s => s.bottles.filter(b => { if (DONE.includes(b) || s.fight.round > (EARLY[b] || 99)) return false; const n = has(s, b); return s.fight.glass !== b && sayAt(b, n) !== sayAt(b, 2 * n); });
  /* why a skill can't be used now, or "" */
  function bar(s, h, k) {
    const d = SK[k], p = place(s.party, h);
    if (h.acted) return "Has acted";
    const from = has2(h, k, "from"); if (!from.includes(p)) return "Works from " + from.slice().sort().join(", ");
    if (h.cd && h.cd[k]) return h.cd[k] === 1 ? "Ready next round" : `Ready in ${h.cd[k]} rounds`;
    if (d.once && h.once && h.once[k]) return "Used this fight"; if (d.cellar && h.spent && h.spent[k] === s.floor + 1) return "Used in this cellar";
    if (burns(s, h, k) && s.candle < burns(s, h, k)) return "Not enough candle";
    if (d.move && h.root) return "Rooted";
    if (k === "mimic" && !copyable(s, h)) return "Nothing to copy"; if (k === "raise" && !(s.fight.dead || []).length) return "Nobody has fallen"; if (k === "smash" && !s.fight.foes.some(f => f.k === "cask")) return "No casks"; if (k === "again" && !(s.fight.said || []).length) return "Nothing to repeat"; if (k === "burnall" && !s.candle) return "The candle is out"; if (k === "relight" && s.candle >= s.wax) return "The candle is full"; if (k === "second" && !glasses(s).length) return "No wine to pour"; if ((k === "crack" || k === "melt" || k === "hush") && !s.fight.foes.some(f => f.seal)) return "No seals yet";
    if (d.t !== "self" && !targets(s, h, k).length) return d.no && foesAt(s, has2(h, k, "at")).length ? d.no : "Nobody in reach";
    return "";
  }
  /* what it can be aimed at: creature ids, or people ids */
  function targets(s, h, k) {
    const d = SK[k], P = s.party, i = P.indexOf(h);
    if (d.t === "wine") return glasses(s); if (k === "cross") return foesAt(s, ALL).filter(f => mate(s, f)).map(f => f.u);
    if (d.t === "foe") return foesAt(s, has2(h, k, "at")).filter(f => !d.ok || d.ok(f, power(h, k) + (h.path === "exec" && k === "writeoff" ? 3 : 0))).map(f => f.u);
    if (d.t === "all") return foesAt(s, d.at).length ? ["all"] : [];
    if (d.t === "self") return ["self"];
    if (d.t === "friend") return P.map(p => p.id);
    if (d.t === "other") return P.filter(p => p !== h && !(d.move && p.root)).map(p => p.id);
    if (d.t === "ready") return P.filter(p => p !== h && !p.acted).map(p => p.id);
    if (d.t === "acted") return P.filter(p => p !== h && p.acted && !p.missed).map(p => p.id);
    if (d.t === "next") return [P[i - 1], P[i + 1]].filter(p => p && !p.root).map(p => p.id);
    return [];
  }
  function act(s, hid, k, t) {
    const h = s.party.find(p => p.id === hid), d = SK[k];
    if (!h || s.phase !== "fight" || bar(s, h, k) || !targets(s, h, k).includes(t)) return false;
    const well = s.party.reduce((a, p) => a + p.hp, 0), fed = p0 => { if (live(s).some(f => bad(s, f, "mend")) && s.party.reduce((a, p) => a + p.hp, 0) > p0) live(s).forEach(f => { if (bad(s, f, "mend") && f.hp > 0) f.hp = Math.min(f.max, f.hp + 4); }); };
    if (!["step", "steady", "share"].includes(k)) s.fight.used = (s.fight.used || 0) + 1;
    s.fight.zap = []; const T = d.t === "foe" ? s.fight.foes.find(f => f.u === t) : d.t === "all" || d.t === "self" ? null : d.t === "wine" ? t : s.party.find(p => p.id === t);
    const w = twist(h, k), cd = has2(h, k, "cd") || 0, wick = burns(s, h, k), before = s.party.map(p => p.id); s.candle -= wick; if (wick) s.fight.burnt = 1; const g0 = h.guard; if (d.wick && wears(h, "lamp") && !h.lampd) { h.lampd = 1; zap(s, h, "lamp"); } if (d.wick) s.fight.lamp = (s.fight.lamp || 0) + 1; s.fight.by = h.id; s.fight.lit = d.wick ? 1 : 0;
    if (cd) h.cd[k] = cd > 1 && has(s, "asti") ? cd - 1 : cd; if (d.once) h.once[k] = 1; if (d.cellar) (h.spent = h.spent || {})[k] = s.floor + 1; if (wick) s.party.forEach(p => { if (wears(p, "match")) { p.boost = (p.boost || 0) + 5; zap(s, p, "match"); } });
    const spare2 = k === "share" && wears(h, "ladle") || wears(h, "skeleton") && !h.keyed && k !== "step" && k !== "steady" || k === "mimic" && wears(h, "trumpet") && !h.trumped; if (spare2) { if (k === "share" && wears(h, "ladle")) zap(s, h, "ladle"); else if (k === "mimic" && wears(h, "trumpet")) { h.trumped = 1; zap(s, h, "trumpet"); } else { h.keyed = 1; zap(s, h, "skeleton"); } }
    if (!spare2 && !(w && w.free) && !d.free && !(bent(h, k) && bent(h, k).free) && !(k === "step" && has(s, "verde") && !(h.cd.step1 && !wears(h, "box")) && (h.cd.step1 = 1))) { h.acted = 1; const turns = Math.min(1, (wears(h, "key") ? 1 : 0) + (has(s, "eszen") >= s.fight.round ? 1 : 0) + (s.fight.hatched ? 1 : 0)); if ((h.again || 0) < turns) { h.again = (h.again || 0) + 1; h.acted = 0; if (wears(h, "key")) zap(s, h, "key"); } }
    if (s.fight.led && s.fight.led !== h.id) { h.boost = (h.boost || 0) + amt(s.party.find(p => p.id === s.fight.led) || h); s.fight.led = ""; } const alive0 = live(s).length, marked = h.path === "exec" ? s.fight.foes.filter(f => (f.mark || h.big) && !f.husk).map(f => f.u) : []; const run = () => { d.fx(s, h, T, power(h, k)); if (w && w.post) w.post(s, h, T); }; const press0 = h.press || 0, nb2 = k === "tally" && wears(h, "blotter") && T ? s.fight.foes[s.fight.foes.indexOf(T) + 1] : null, nb = k === "stamp" && wears(h, "ring") && T ? s.fight.foes[s.fight.foes.indexOf(T) + 1] : null; run(); if (nb && alive(s, nb) && !nb.husk) { seal(s, nb, 1); zap(s, h, "ring"); } if (nb2 && alive(s, nb2) && !nb2.husk) { nb2.mark = Math.max(nb2.mark || 0, 2 + power(h, k)); zap(s, h, "blotter"); } if (k === "pop" && wears(h, "wire") && press0 > 1) { h.press = Math.max(h.press || 0, Math.floor(press0 / 2)); zap(s, h, "wire"); } if (wears(h, "band") && h.guard > g0 && live(s).length) { zap(s, h, "band"); wound(s, live(s)[0], 4); } if (wears(h, "cup") && !h.cupd && T && T !== h && ["friend", "other", "ready", "acted"].includes(d.t) && k !== "step" && T.acted) { h.cupd = 1; T.acted = 0; zap(s, h, "cup"); } if (h.path === "keep" && k === "psalm") s.party.forEach(p => { if (!p.acted && p !== h) p.boost = (p.boost || 0) + 3; }); if (h.path === "taste" && T && T !== h && ["friend", "other", "ready"].includes(d.t) && k !== "step") T.boost = (T.boost || 0) + amt(h); if (h.path === "echo" && k === "mimic") [h, s.party.find(p => p.id === s.fight.last.by)].forEach(p => { if (p) p.guard += amt(h); }); if (wears(h, "jug") && h.guard > g0) { h.guard += 2; zap(s, h, "jug"); }
    if (wears(h, "mirror") && !h.twice && !d.solo) { h.twice = 1; if (live(s).length && (d.t !== "foe" || T.hp > 0 && s.fight.foes.includes(T))) { zap(s, h, "mirror"); run(); } }
    if (h.path === "wild" && live(s).length < alive0) wax(s, amt(h)); if (h.path === "exec" && marked.some(u => !s.fight.foes.some(f => f.u === u))) h.acted = 0; if (h.path === "books") s.fight.led = h.id; if (h.path === "herd" && k === "flush") live(s).forEach(f => { f.held = (f.held || 0) + amt(h); });
    fed(well); if (s.phase === "fight") { steps(s, before); trip(s); relit(s); } s.fight.by = 0;
    if (!["step", "steady", "mimic", "share", "raise", "second", "again"].includes(k)) { (s.fight.said = s.fight.said || []).push({ k, l: power(h, k), t }); s.fight.last = { k, l: power(h, k), t, by: h.id }; s.party.forEach(p => { p.copy = d.name; }); }
    return true;
  }
  /* whoever has the dancing slippers on and has changed places */
  function steps(s, before) { s.party.forEach((p, i) => { if (before[i] !== p.id) { p.trod = (p.trod || 0) + 1; if (wears(p, "weather")) { p.boost = (p.boost || 0) + 4; zap(s, p, "weather"); } } if (p.path === "shaker" && before[i] !== p.id) p.press = (p.press || 0) + amt(p); if (wears(p, "dance") && before[i] !== p.id) { const f = live(s)[0]; if (f) { zap(s, p, "dance"); wound(s, f, 4); } } }); }
  /* whoever's chalk shoes can still pay for a swap between these two */
  const shod = (...L) => L.find(p => p && wears(p, "chalk") && !p.chalked);
  function freeSwap(s, a, b) {
    const P = s.party, i = P.findIndex(p => p.id === a), j = P.findIndex(p => p.id === b);
    if (s.phase !== "fight" || !s.fight.swaps && !shod(P[i], P[j]) || i < 0 || j < 0 || Math.abs(i - j) !== 1 || P[i].root || P[j].root) return false;
    s.fight.zap = []; const before = P.map(p => p.id); [P[i], P[j]] = [P[j], P[i]]; const c = shod(P[i], P[j]); if (c) { c.chalked = 1; zap(s, c, "chalk"); } else s.fight.swaps--; steps(s, before); if (has(s, "gamay")) { P[i].guard += 3; P[j].guard += 3; } return true;
  }
  const POP = [10, 16, 24]; /* how much the sparkling angel must lose in a round before its pressure goes */
  const DEEP = 6; /* this much health lost in one round leaves a wound */
  function hurt(s, p, n, f, pierce) {
    if (f && n) { if (s.party[0] === p && homeIs(s, "cooper")) n = Math.max(0, n - 2); if (p.id === "thief" && home(s, p) && !p.ducked) { p.ducked = 1; n = Math.ceil(n / 2); } if (p.id === "hedger" && home(s, p) && f.hp > 0) { log(s, { e: "thorn", p: p.id }); wound(s, f, 2); } }
    if (f && n && f.sour && wears(p, "salt")) { n = Math.max(0, n - 3); zap(s, p, "salt"); }
    if (f && n && wears(p, "thimble")) { n = Math.max(0, n - 1); zap(s, p, "thimble"); } if (f && n && wears(p, "hips")) { zap(s, p, "hips"); live(s).forEach(x => wound(s, x, 2)); }
    if (f && wears(p, "slipper")) { n *= 2; if (n) zap(s, p, "slipper"); } const g = pierce ? 0 : Math.min(p.guard, n); p.guard -= g; if (g && f && ["racker", "snail"].includes(f.k) && f.hp > 0 && bad(s, f, "guard")) f.guard += g; const d = n - g;
    if (n && f && f.hp > 0 && wears(p, "briar")) { zap(s, p, "briar"); wound(s, f, 4); if (f.hp > 0 && !f.husk) { f.sourN = (f.sour ? f.sourN : 0) + 2; f.sour = 3; } }
    if (n && f && p.path === "bramble") p.guard += amt(p); if (n && p.thorn && f && f.hp > 0) { log(s, { e: "thorn", p: p.id }); wound(s, f, p.thorn); }
    if (n && !d) { log(s, { e: "block", p: p.id }); if (has(s, "oak") && f && f.hp > 0) wound(s, f, 3 * has(s, "oak")); return; }
    p.hp -= d; log(s, { e: "hurt", p: p.id, n: d }); const had = p.cut || 0; p.cut = had + d; if (f && d >= FRIGHT.big && p.hp > 0) scare(s, p, FRIGHT.hit);
    if (p.hp <= 0 && p.vigil) p.hp = 1;
    if (p.hp <= 0 && wears(p, "doll") && !s.fight.doll) { p.hp = 1; s.fight.doll = 1; zap(s, p, "doll"); }
    if (p.hp <= 0 && has(s, "own") > (s.saved || 0)) { p.hp = 1; s.saved = (s.saved || 0) + 1; ZB(s, "own"); }
    if (p.hp > 0 && p.hp < p.max / 2 && wears(p, "ginger") && !p.ging) { p.ging = 1; heal(p, 6); zap(s, p, "ginger"); }
    if (p.hp > 0 && p.hp < p.max / 2 && has(s, "rka") && s.fight && !s.fight.amber) { s.fight.amber = 1; s.party.forEach(q => { heal(q, q.max); calm(q, q.nmax); }); ZB(s, "rka"); }
    if (p.hp > 0 && had < DEEP && p.cut >= DEEP && p.max > 5 && (s.lesson && !s.starter || rule(s, "wound"))) { p.max -= 2; p.hurt = (p.hurt || 0) + 2; p.hp = Math.min(p.hp, p.max); log(s, { e: "wound", p: p.id }); }
  }
  /* nerve goes when something frightening happens, and comes back when a creature goes down */
  const FRIGHT = { big: 5, hit: 2, friend: 3, win: 1 };
  function scare(s, p, n) { if (!rule(s, "nerve")) return; p.nerve -= n; log(s, { e: "scare", p: p.id, n }); }
  function fallen(s) {
    const dead = s.party.filter(p => p.hp <= 0); if (!dead.length) return;
    s.party = s.party.filter(p => p.hp > 0);
    if (s.fight) s.fight.dead = (s.fight.dead || []).concat(clone(dead));
    dead.forEach(p => { s.lost.push({ id: p.id, floor: s.floor }); s.bag.push(...(p.items || [])); log(s, { e: "fall", p: p.id }); s.party.forEach(q => scare(s, q, FRIGHT.friend)); });
  }
  function bolts(s) {
    s.party.slice().forEach(p => { if (p.nerve > 0) return; const P = s.party; P.splice(P.indexOf(p), 1); P.push(p); p.nerve = Math.ceil(p.nmax / 2); p.bolt = 1; log(s, { e: "bolt", p: p.id }); });
  }
  const relit = s => { const p = s.candle < 1 && s.party.find(q => wears(q, "lantern")); if (p && !s.fight.relit) { s.fight.relit = 1; s.candle = Math.min(3, s.wax); zap(s, p, "lantern"); } };
  const snap = s => log(s, { e: "snap", party: clone(s.party), foes: clone(s.fight.foes), candle: s.candle });
  /* m and aim were fixed when the creatures' turn began, so what its card says is what it does */
  function foeActs(s, f, m, aim) {
    const F = s.fight; if (f.hp <= 0) return; let n = m.dmg;
    log(s, { e: "act", u: f.u, name: m.name, at: aim, turned: f.turned });
    if (f.turned) {
      const T = foesAt(s, aim); if (n) n = blowOf(s, f, m);
      if (n) T.forEach(x => wound(s, x, n)); f.wind = n ? 0 : f.wind; return;
    }
    if (n) { n = blowOf(s, f, m); f.wind = 0; }
    const fright = nerveOf(s, f, m), met = aim.map(q => s.party[q - 1]).filter(Boolean);
    aim.map(q => s.party[q - 1]).filter(Boolean).forEach(x => {
      if (m.dmg && n) hurt(s, x, n + (m.still && F.stay && F.stay.includes(x.id) ? m.still : 0) + (["pressman", "skin"].includes(f.k) && bad(s, f, "guard") ? x.guard : 0) + (bad(s, f, "move") && F.went && F.went.includes(x.id) ? 3 : 0), f, m.pierce); if (fright) scare(s, x, fright);
      if (m.root) x.root = 2;
    });
    if (f.shift && !met.length && m.at.some(a => a.length) && on1(s, "trick")) wound(s, f, amt(on1(s, "trick")));
    if (f.hp <= 0) return;
    if (m.drag && s.party.length > 1) { const x = s.party.pop(); s.party.unshift(x); log(s, { e: "drag", p: x.id }); }
    if (m.back && s.party.length > 1) met.forEach(x => { if (x.hp <= 0) return; s.party.splice(s.party.indexOf(x), 1); s.party.push(x); log(s, { e: "sent", p: x.id }); });
    if (m.kick && rule(s, "kick")) met.slice().reverse().forEach(x => { const P = s.party, i = P.indexOf(x); if (x.hp <= 0 || i < 0 || i === P.length - 1) return; P.splice(i, 1); P.splice(i + 1, 0, x); log(s, { e: "kicked", p: x.id }); });
    if (m.flip) { s.party.reverse(); log(s, { e: "flip" }); }
    if (m.wick) { s.candle = Math.max(0, s.candle - m.wick); log(s, { e: "wick", n: m.wick }); }
    if (m.cover) live(s).forEach(x => { if (x !== f) x.guard += m.cover; });
    if (m.feed) live(s).forEach(x => { if (x !== f) x.hp = Math.min(x.max, x.hp + m.feed); });
    if (m.self) f.hp = Math.min(f.max, f.hp + m.self);
    if (m.wind) f.wind = (f.wind || 0) + m.wind;
    if (m.armour) f.guard += m.armour;
    if (m.go && !f.stuck && !f.iced) { const L = F.foes, i = L.indexOf(f), j = Math.max(0, Math.min(L.length - 1, i + m.go)); L.splice(i, 1); L.splice(j, 0, f); }
    if (m.more) f.fizz = (f.fizz || 0) + m.more;
    if (f.k === "feasting" && !f.echo) { const i = F.foes.indexOf(f); if (i > 0) { const x = F.foes[i - 1]; F.foes.splice(i - 1, 1); f.hp = Math.min(f.max, f.hp + 10); log(s, { e: "ate", u: f.u, k: x.k }); } }
    if (FOES[f.k].pace && !f.stuck && !f.iced && F.foes.length > 1) { const L = F.foes, i = L.indexOf(f); L.splice(i, 1); L.splice(i < L.length ? i + 1 : 0, 0, f); }
  }
  /* the creatures' half of the round. peek: stop before the next round is rolled, for the preview */
  function endRound(s, peek) {
    const F = s.fight; F.ev = []; F.stay = s.party.filter(p => stood(s, p)).map(p => p.id); F.went = F.stood ? s.party.filter((p, i) => F.stood.includes(p.id) && F.stood[i] !== p.id).map(p => p.id) : []; F.foes.forEach(f => { f.guard = 0; f.heat = s.candle; }); s.party.forEach(p => p.cut = 0);
    const plan = live(s).map(f => { const p = place(F.foes, f); f.did = f.mask ? clone(f.mask) : { k: f.k, half: f.half, kit: f.kit, p }; f.did.aim = f.aim; return [f, moveOf(f, p), aimOf(f, p, s)]; });
    for (const [f, m, a] of plan) { if (f.hp <= 0 || f.rise) continue; foeActs(s, f, m, a); trip(s); fallen(s); if (!peek) snap(s); if (!s.party.length || !live(s).length) break; }
    s.party.forEach(p => { p.ducked = 0; });
    s.party.forEach(p => { const f = live(s)[0]; if (wears(p, "stove") && p.guard > 0 && f) { log(s, { e: "stove", p: p.id }); zap(s, p, "stove"); wound(s, f, p.guard); if (!peek) snap(s); } });
    s.party.forEach(p => { if (wears(p, "cudgel") && live(s).length) { log(s, { e: "cudgel", p: p.id }); zap(s, p, "cudgel"); live(s).slice().forEach(f => wound(s, f, 3)); if (!peek) snap(s); } });
    live(s).forEach(f => { if (f.sour && bad(s, f, "poison")) { f.sour--; f.hp = Math.min(f.max, f.hp + f.sourN); return; } if (f.sour) { f.sour--; log(s, { e: "poison", u: f.u }); wound(s, f, f.sourN * (worn(s, "cauldron") ? 2 : 1)); if (!peek) snap(s); } });
    /* debts from last round, and warrants */
    live(s).forEach(f => { if (f.owe) { const n = f.owe; f.owe = 0; log(s, { e: "owed", u: f.u }); wound(s, f, n); if (!peek) snap(s); } if (f.due && f.hp > 0 && !--f.due) { log(s, { e: "due", u: f.u }); f.guard = 0; wound(s, f, Math.ceil(f.hp / (f.boss ? 5 : 2)) + (f.dueN || 0)); if (!peek) snap(s); } });
    /* wine that has stood a whole round gets drunk */
    F.foes.slice().forEach(f => { if (!f.wine || !f.old) return; const x = drinker(s, f); if (!x) return; log(s, { e: "swig", u: x.u, w: f.wine }); WINE[f.wine].them(x); f.wine = ""; if (!peek) snap(s); });
    if (live(s).length && s.party.length) {
      if (F.round % 2 === 0 && gave(s, "light") && live(s).some(f => FOES[f.k].angel)) { const n = Math.min(s.candle, gave(s, "light")); if (n) { s.candle -= n; log(s, { e: "wick", n }); } }
      if (s.starter ? s.starter > 5 && F.round % 2 === 0 : s.lesson || F.round % 2 === 0) s.candle = Math.max(0, s.candle - 1); relit(s); if (s.party[3]) calm(s.party[3], 1);
      if (!s.candle) { log(s, { e: "dark" }); F.dark = F.dark || 0; s.party.slice().forEach(p => { scare(s, p, 1); if (F.dark < 3 * has(s, "madeira")) return; p.guard = 0; hurt(s, p, 2 + F.dark); }); F.dark++; fallen(s); if (!peek) snap(s); }
    }
    if (s.party.length) { const b = s.party.some(p => p.nerve <= 0); bolts(s); if (b && !peek) snap(s); }
    const ev = F.ev; delete F.ev; if (peek) return ev;
    s.rounds = (s.rounds || 0) + 1;
    if (!s.party.length) { if (s.starter) { s.phase = "again"; return ev; } s.phase = "end"; s.won = 0; return ev; }
    if (!live(s).length) { winFight(s); return ev; }
    if (F.lock && !F.freed && !--F.lock) { F.foes = F.foes.filter(f => f.k !== "lock"); ev.push({ e: "away", p: F.captive }); F.gone = F.captive; F.captive = ""; if (s.starter) { s.phase = "again"; return ev; } if (!live(s).length) { winFight(s); return ev; } }
    F.clean = !ev.some(e => e.e === "hurt"); F.bled = ev.reduce((a, e) => a + (e.e === "hurt" ? e.n : 0), 0); if (F.clean && has(s, "alba")) s.coins += 3; F.lamp = 0; F.last = null; F.led = ""; const egg = F.egg || 0; F.hatched = egg ? 1 : 0; F.egg = 0; if (egg) ev.push({ e: "hatch" }); F.round++; F.down = 0; F.used = 0; F.burnt = 0; if (F.clean) s.cleans = (s.cleans || 0) + 1; F.first = 0; F.swaps = 1 + has(s, "half");
    s.party.forEach(p => { p.copy = ""; if (egg && s.party.some(q => twist(q, "egg"))) heal(p, 4); });
    F.said = []; F.foes.forEach(f => { if (f.tab) { f.owe = Math.ceil((f.took || 0) / 2) + f.tab - 1; f.tab = 0; } if (f.stuck) f.stuck--; f.iced = 0; f.rise = 0; f.mask = 0; if (f.wine) f.old = 1; f.held = 0; f.turned = 0; f.plus = 0; f.mark = f.inked ? f.mark : 0; f.lure = 0; f.shift = 0; f.count = 0; f.heat = undefined;
      if (!s.lesson && !f.husk) { if (f.k === "sparkling") { if ((f.took || 0) >= POP[s.floor]) { if (f.fizz) ev.push({ e: "flat", u: f.u }); f.fizz = 0; } else f.fizz = (f.fizz || 0) + 2; } else if (!f.sore && !f.echo && rule(s, "thirst")) { f.dry = (f.dry || 0) + (worn(s, "key") ? 2 : 1); ev.push({ e: "thirst", u: f.u }); } } f.sore = 0; f.took = 0; { const q = Math.floor(rnd(s) * 12); f.aim = f.k === "riddler" ? f.aim + 1 : q; } if (f.boss && !f.half && !FOES[f.k].stage && f.hp <= f.max / 2) { f.half = 1; ev.push({ e: "half", u: f.u }); } if (f.vow) { if (f.did) { f.mask = f.did; f.aim = f.did.aim; } f.held = f.vow; f.vow = 0; } plate(s, f); if (s.lesson && !s.starter && f.k === "hound") f.aim = 1; });
    s.fight.stood = s.party.map(p => p.id); s.party.forEach(p => { if (p.id === "turner" && home(s, p)) p.press = (p.press || 0) + 1; });
    const W = on1(s, "wall1"), wi = W ? s.party.indexOf(W) : -1, spare1 = W ? Math.floor(W.guard / 2) : 0;
    s.party.forEach((p, i) => { p.guard = (i ? 0 : LEAD) + (W && i === wi ? spare1 : 0) + dawn(s, p) + 2 * Math.max(0, egg - 1) + Math.floor(p.guard * Math.min(2, has(s, "gruner")) / 2); p.boost = 0; p.vigil = 0; p.thorn = i ? 0 : 3 * has(s, "hermit"); p.again = 0; p.twice = 0; p.inked = 0; p.chalked = 0; p.rest1 = p.struck ? 0 : 1; p.struck = 0; p.snowed = 0; p.tugged = 0; p.catted = 0; p.trumped = 0; if (wears(p, "mat") && home(s, p)) p.guard += 3; p.acted = p.bolt ? 1 : 0; p.missed = p.bolt ? 1 : 0; p.bolt = 0; if (p.root) p.root--; for (const k in p.cd) if (p.cd[k]) p.cd[k]--; });
    if (!s.starter && F.foes.some(f => f.boss) && F.round % 2 === 1 && live(s).length < 3 && FOES[F.foes.find(f => f.boss).k].calls.length) {
      if (F.foes.length > 3) F.foes.splice(F.foes.findIndex(f => f.husk), 1);
      F.foes.unshift(foe(s, pick(s, FOES[F.foes.find(f => f.boss).k].calls))); if (F.round === 5) F.foes[0].holds = wineOf(F.foes[0].k); ev.push({ e: "call" });
    }
    trip(s);
    return ev;
  }
  function winFight(s) {
    if (s.puzzle) { s.phase = "end"; s.won = s.party.length === s.crew1 ? 1 : 0; return; }
    if (s.fight && s.party.length) drain(s);
    if (s.fight && s.fight.ash) { wax(s, s.fight.ash); s.fight.ash = 0; }
    if (s.starter) return s.party.length ? starterWon(s) : void (s.phase = "again");
    const F = s.fight, boss = F.boss, gloom = s.candle <= DIM && rule(s, "light"); if (!s.party.length) { s.phase = "end"; s.won = 0; return; } s.party.forEach(p => { p.guard = 0; p.acted = 0; p.root = 0; p.press = 0; p.missed = 0; p.bolt = 0; { const z = has(s, "night"); if (z) { heal(p, z); calm(p, z); } } });
    { const id = saved(F); if (id) { s.freed = id; s.captive = ""; s.met = (s.met || FIRST).concat(id); s.party.forEach(p => { heal(p, 5); }); if (s.party.length < 4) { const h = person(id); h.hp = Math.ceil(h.max * .7); s.party.push(h); } } }
    s.fights = (s.fights || 0) + 1; if (F.hard) s.hards = (s.hards || 0) + 1; s.fight = null;
    if (s.lesson) { s.phase = "taught"; return; }
    s.party.forEach(p => { if (wears(p, "quilt")) heal(p, 4); if (wears(p, "sugar")) p.nerve = p.nmax; if (wears(p, "stub")) wax(s, 1); if (wears(p, "cloth")) s.party.forEach(q => heal(q, 3)); if (wears(p, "straw")) p.hp = Math.max(1, p.hp - 2); });
    s.party.forEach(p => { if (wears(p, "bean")) { p.max += 2; p.hp += 2; } });
    if (boss) { s.beat = s.beat.concat([s.bosses[s.floor]]); s.taken.filter(o => o.f === s.floor && !o.keep && !o.back).forEach(o => giveBack(s, o)); if (s.floor > 2) { s.phase = "end"; s.won = 1; return; } }
    s.quick = !boss && F.round <= 2 ? 1 : 0; s.deep = (s.deep || 0) + s.floor; if (s.quick) s.quicks = (s.quicks || 0) + 1; { const R = s.ran = s.ran || {}; s.party.forEach(p => { R[p.id] = (R[p.id] || 0) + 1; }); if (s.party.some(p => (p.items || []).some(i => ITEMS[i].curse))) s.hexed = (s.hexed || 0) + 1; }
    s.hauled = F.haul || 0; s.got = (5 * s.quick + (F.hard || boss ? 20 : 11) + 3 * s.floor + (s.door.gives.includes("purse") ? 12 : 0)) * (gloom ? 2 : 1) * (worn(s, "coat") ? 2 : 1) + (worn(s, "crumbs") ? 5 : 0) + (worn(s, "straw") ? 15 : 0); s.gloom = gloom ? 1 : 0; s.coins += s.got; s.due = s.door.gives.filter(g => g !== "purse"); ripen(s, 1); if (gloom) s.dims = (s.dims || 0) + 1; nextReward(s);
  }
  const done = s => s.phase === "fight" && !live(s).length;
  /* after any action that may have cleared the room */
  function settle(s) { if (done(s)) winFight(s); }

  /* ---------- between fights ---------- */
  function lessons(s) {
    const out = [], ways = shuffle(s, s.party.filter(h => bare(h) && !h.due)).map(h => ({ t: "path", p: h.id }));
    s.party.filter(h => !bare(h)).forEach(h => kitOf(h).forEach(k => { if (!h.skills.includes(k)) out.push({ t: "learn", p: h.id, k }); else if (lvl(h, k) < 2) out.push({ t: "hone", p: h.id, k }); }));
    const learn = shuffle(s, out.filter(o => o.t === "learn")), hone = shuffle(s, out.filter(o => o.t === "hone")), two = hone.find(o => TW[o.k] && lvl(s.party.find(p => p.id === o.p), o.k) === 1);
    /* a second upgrade comes as a pair, stronger or different, so it's always a choice */
    if (two && rnd(s) < .6) return [{ t: "hone", p: two.p, k: two.k }, { t: "twist", p: two.p, k: two.k }, ways[0] || learn[0] || hone.find(o => o !== two)].filter(Boolean);
    const rest = shuffle(s, [learn[0], hone[0], (rnd(s) < .5 ? learn[1] : hone[1]) || hone[1] || learn[1]].filter(Boolean));
    return shuffle(s, ways.slice(0, rest.length > 1 ? 1 : 3 - rest.length).concat(rest).slice(0, 3));
  }
  /* a lesson that no longer makes sense: they know it, their path closed it, or it can't get any better */
  function stale(s, x) {
    if (x.t === "path" && !x.sold) { const h = s.party.find(p => p.id === x.p); return !h || !bare(h); }
    if (!["learn", "hone", "twist"].includes(x.t) || x.sold) return false; const h = s.party.find(p => p.id === x.p); if (!h || !kitOf(h).includes(x.k)) return true;
    return x.t === "learn" ? h.skills.includes(x.k) : !h.skills.includes(x.k) || (x.t === "twist" ? lvl(h, x.k) !== 1 : lvl(h, x.k) > 1);
  }
  /* picking a path, growing or buying can change what's worth offering, so whatever is on the table is swapped for something that still is */
  function tidy(s) {
    const S = s.phase === "shop" ? s.shop : s.phase === "reward" ? s.offer : null; if (!S || !S.of || !S.of.some(x => stale(s, x))) return;
    S.of.slice().forEach(x => { if (!stale(s, x)) return; const only = S.t === "hone" && S.p, can = []; s.party.forEach(h => { if (!only || h.id === only) if (bare(h)) { if (!h.due && !S.of.some(y => y.t === "path" && y.p === h.id)) can.push({ t: "path", p: h.id }); } else kitOf(h).forEach(k => { const o = { t: h.skills.includes(k) ? "hone" : "learn", p: h.id, k }; if (!stale(s, o) && !(only && o.t === "learn") && !S.of.some(y => y !== x && y.p === o.p && y.k === o.k)) can.push(o); }); });
      const o = can.length ? pick(s, can.some(c => c.t === x.t) ? can.filter(c => c.t === x.t) : can) : null; if (o) Object.assign(x, o); else S.of.splice(S.of.indexOf(x), 1); });
    if (s.phase === "reward" && !S.of.length) { s.offer = null; nextReward(s); }
  }
  const improve = (h, o) => { if (o.t === "path") h.due = 1; if (o.t === "learn" && !h.skills.includes(o.k)) h.skills.push(o.k); if (o.t === "hone" || o.t === "twist") h.up[o.k] = lvl(h, o.k) + 1; if (o.t === "twist") (h.tw = h.tw || {})[o.k] = 1; };
  const pour3 = (s, rare) => shuffle(s, bottlesLeft(s, rare)).slice(0, 3).map(b => ({ t: "bottle", b }));
  const itemsLeft = s => Object.keys(ITEMS).filter(i => !ITEMS[i].frail && (!s.pool || s.pool.includes(i)) && (!ITEMS[i].who || s.party.some(p => p.id === ITEMS[i].who)) && !(s.found || []).includes(i));
  /* things come in three tiers, by how much they win for you when measured: 1 plain, 2 fine, 3 rare. Better ones turn up deeper down, and a hard fight or an angel moves every one up a tier */
  const TIERS = { briar: 3, stick: 3, cauldron: 3, mirror: 3, shoes: 3, cudgel: 3, cup: 3, hips: 3, ring: 3, band: 3, blotter: 3, rind: 3, lantern: 3, wire: 3, skeleton: 3, trumpet: 3, cloth: 3, raven: 3, club: 3, weather: 2, fishhook: 2, bellows: 2, watch: 2, pin: 2, spyglass: 2, stub: 2, spindle: 2, thread: 2, drum: 2, dance: 2, tooth: 2, purse: 2, horn: 2, glass: 2, snow: 2 }; /* and 4 for cursed: a group of its own */
  const tierOf = i => ITEMS[i].curse ? 4 : TIERS[i] || 1, CURSED = .14, ODDS = [[.62, .33], [.34, .44], [.14, .48]], PRICE = [0, 30, 48, 76, 44];
  /* a run only holds some of the things you've opened up: 5 plain, 4 fine, 3 rare and 2 cursed, and up to two that belong to somebody in your four. So the same three can't come together every time */
  const HAS = [0, 5, 4, 3, 2], shut = (s, x) => !!s.locked && s.locked.includes(x), stockUp = s => { s.pool = [1, 2, 3, 4].flatMap(t => shuffle(s, Object.keys(ITEMS).filter(i => !ITEMS[i].frail && !ITEMS[i].who && tierOf(i) === t && !shut(s, i))).slice(0, HAS[t])).concat(shuffle(s, Object.keys(ITEMS).filter(i => ITEMS[i].who && !shut(s, i) && s.party.some(p => p.id === ITEMS[i].who))).slice(0, 2)); };
  /* ---------- what a new player starts with, and what comes out of Moritz's crates. Bryan wants more to find, not more strength: a crate only ever adds to what the cellars can hold ---------- */
  const SHUT_WINE = ["ice", "growth", "own", "brun", "ribera", "missing", "eszen"], EARLY1 = ["tooth", "drum"], CRATE = 6;
  const locks = () => Object.keys(ITEMS).filter(i => !ITEMS[i].frail && tierOf(i) > 1 && !EARLY1.includes(i)).concat(SHUT_WINE);
  /* ---------- what Moritz gives you at the top of the stairs, so no two runs start alike: a lesson, something to carry or a bottle, and something riskier ---------- */
  function present(s) {
    const one = L => shuffle(s, L)[0], fine = itemsLeft(s).filter(i => tierOf(i) === 2), plain = fine.length ? fine : itemsLeft(s).filter(i => tierOf(i) === 1), more = fine.length ? 20 : 35, bad = itemsLeft(s).filter(i => tierOf(i) === 4), wine = bottlesLeft(s, false);
    const a = one(s.party.flatMap(h => bare(h) ? [{ t: "path", p: h.id }] : kitOf(h).filter(k => !h.skills.includes(k)).map(k => ({ t: "learn", p: h.id, k })))), b = rnd(s) < .6 && plain.length || !wine.length ? plain.length && { t: "item", i: one(plain), n: more } : { t: "bottle", b: one(wine), n: 35 }, c = rnd(s) < .55 && bad.length ? { t: "item", i: one(bad), n: 35 } : { t: "purse", n: PURSE };
    s.gift = 1; s.due = []; s.offer = { t: "gift", of: [a, b, c].filter(Boolean) }; s.phase = "reward";
  }
  const PURSE = 65;
  /* ---------- Moritz's orders: three small jobs at a time, kept from run to run, each worth two corks. of counts what a run has done so far ---------- */
  const ORDERS = {
    kill: { n: 15, say: "Finish 15 creatures", of: s => s.kills || 0 }, pair: { n: 2, say: "Twice, finish 2 creatures in one round with others still standing", of: s => s.pairs || 0 }, trio: { n: 1, say: "Finish 3 creatures in one round", of: s => s.trios || 0 },
    quick: { n: 2, say: "Win 2 fights in 2 rounds or fewer", of: s => s.quicks || 0 }, dim: { n: 2, say: "Win 2 fights while the candle is dim or out", of: s => s.dims || 0 }, hard: { n: 2, say: "Win 2 hard fights", of: s => s.hards || 0 },
    angel: { n: 1, say: "Beat an angel", of: s => s.beat.length }, grow: { n: 1, say: "Help an animal grow", of: s => s.party.filter(p => p.big).length }, clean: { n: 5, say: "Get through 5 rounds with nobody hurt", of: s => s.cleans || 0 },
    top: { n: 1, say: "Do 14 damage or more with one hit", of: s => (s.top || 0) >= 14 ? 1 : 0 }, hex: { n: 3, say: "Win 3 fights carrying something cursed", of: s => s.hexed || 0 }, wine: { n: 3, say: "Have 3 wines open in one run", once: 1, of: s => s.bottles.length }, rich: { n: 60, say: "Hold 60 coins at once", once: 1, of: s => s.coins }
  };
  const ORDER_PAY = 2, orderFor = (n, busy, met) => { const q = { r: n * 7919 + 17 }; for (let i = 0; i < 3; i++) rnd(q); const L = Object.keys(ORDERS).filter(k => !busy.includes(k) && (!ORDERS[k].who || met.includes(ORDERS[k].who))); return shuffle(q, L)[0]; };
  /* ---------- wins aren't all equal: a run that wins is graded like a wine year, on four things. Each gives up to 3, and next says what the next mark takes ---------- */
  const YEARS = [{ at: 0, name: "A fair year", pts: 0 }, { at: 4, name: "A good year", pts: 400 }, { at: 7, name: "A very good year", pts: 1000 }, { at: 9, name: "A great year", pts: 2000 }, { at: 12, name: "The year of a lifetime", pts: 4000 }];
  function vintage(s) {
    const lost = s.lost.length, rung = (v, steps, less) => steps.filter(x => less ? v <= x : v >= x).length, one = (say, v, steps, less) => { const got = rung(v, steps, less); return { say, v, got, next: got < 3 ? steps[got] : null, less: !!less }; };
    const L = [one("Animals lost", lost, [2, 1, 0], true), one("Rounds it took", s.rounds || 0, [46, 38, 31], true), one("Hard fights won", s.hards || 0, [3, 5, 7]), one("Times you finished 3 creatures in one round", s.trios || 0, [1, 2, 4])], got = L.reduce((a, x) => a + x.got, 0), n = YEARS.filter(y => got >= y.at).length - 1; return { L, got, n, name: YEARS[n].name, pts: YEARS[n].pts, next: YEARS[n + 1] || null };
  }
  /* the score at the end. It pays for getting further, for hard fights and for finishing several at once, and not for long careful fights. Each level is worth a fifth more */
  function score(s) {
    const L = [["Fights won", s.fights || 0, 50], ["For the deeper cellars", s.deep || 0, 25], ["Hard fights won", s.hards || 0, 50], ["Fights won in 2 rounds", s.quicks || 0, 40], ["Creatures finished", s.kills || 0, 10], ["Finished 2 in one round", s.pairs || 0, 40], ["Finished 3 in one round", s.trios || 0, 100], ["Angels beaten", (s.beat || []).length, 250], ["Animals who came home", s.won ? s.party.length : 0, 100], ["Won the wine back", s.won ? 1 : 0, 1000]].filter(x => x[1]).map(([say, n, each]) => ({ say, n, pts: n * each })).concat(s.won && vintage(s).pts ? [{ say: vintage(s).name, n: 0, pts: vintage(s).pts }] : []), sum = L.reduce((a, x) => a + x.pts, 0), up = Math.round(sum * .2 * (s.level || 0) / 10) * 10; if (up) L.push({ say: `Level ${s.level}`, n: 0, pts: up }); return { rows: L, sum: sum + up };
  }
  /* corks for a run: one for each fight won, three for each angel */
  const corks = s => (s.fights || 0) + 3 * s.beat.length;
  /* three to choose from. The first few crates hold fine and cursed things, so the rare ones are something to get to. A thing for one animal waits until you've saved it */
  function crate(open, n, met) {
    const r0 = { r: 7919 * (n + 1) + 13 }; for (let i = 0; i < 3; i++) rnd(r0); const left = locks().filter(x => !open.includes(x) && !(ITEMS[x] && ITEMS[x].who && !met.includes(ITEMS[x].who))), low = left.filter(x => ITEMS[x] && [2, 4].includes(tierOf(x)));
    const own1 = left.filter(x => ITEMS[x] && ITEMS[x].who), L = shuffle(r0, n < 3 && low.length >= 3 ? low : left.filter(x => !own1.includes(x))); return (n % 2 || L.length < 3 ? shuffle(r0, own1).slice(0, Math.max(1, 3 - L.length)) : []).concat(L).slice(0, 3);
  }
  function findItems(s, n, up) {
    const pool = shuffle(s, itemsLeft(s)), out = [], [a, b] = ODDS[Math.min(2, s.floor)];
    while (out.length < n && pool.length) { const q = rnd(s); let t = q < a ? 1 : q < a + b ? 2 : 3; if (up) t = Math.min(3, t + 1); if (rnd(s) < CURSED && pool.some(i => tierOf(i) === 4)) t = 4; const j = (t === 4 ? [4] : [t, t - 1, t + 1, t - 2, t + 2, 4]).map(x => pool.findIndex(i => tierOf(i) === x)).find(x => x >= 0); out.push({ t: "item", i: pool.splice(j, 1)[0] }); }
    return out;
  }
  /* put a thing on somebody, or in the bag if who is empty. With both paws full, the older one goes in the bag */
  function equip(s, i, who) {
    if (s.phase === "fight") return false; const h = s.party.find(p => p.id === who), at = s.party.find(p => wears(p, i)); if (!at && !s.bag.includes(i)) return false; if (h && ITEMS[i].who && ITEMS[i].who !== h.id) return false; if (h && h === at) return false;
    s.bag = s.bag.filter(x => x !== i); if (at) at.items = at.items.filter(x => x !== i); if (!h) { s.bag.push(i); return true; }
    h.items = h.items || []; h.items.push(i); if (h.items.length > SLOTS + (has(s, "tawny") ? 1 : 0)) s.bag.push(h.items.shift()); return true;
  }
  const bottlesLeft = (s, rare) => Object.keys(BOTTLES).filter(b => !shut(s, b) && !has(s, b) && !racked(s).some(x => x.b === b) && !s.gone.includes(b) && cellar(s).wines.includes(b) && !!BOTTLES[b].rare === !!rare && (b !== "table" || s.party.some(p => p.id === "ratter")));
  function nextReward(s) {
    const g = s.due.shift(); if (!g) { advance(s); return; }
    if (g === "rare" && s.step !== 9) { s.offer = { t: "spoils", of: pour3(s, true) }; if (s.offer.of.length) { s.phase = "reward"; return; } nextReward(s); return; }
    if (g === "item") s.offer = { t: g, of: findItems(s, 3, s.door && (s.door.t === "hard" || s.door.t === "boss")) };
    if (g === "lesson") s.offer = { t: g, of: lessons(s) };
    if (["bottle", "rare", "rack"].includes(g)) s.offer = { t: g, of: pour3(s, g === "rare") };
    if (g.startsWith("own-")) s.offer = { t: "hone", p: g.slice(4), of: hones(s).filter(x => x.p === g.slice(4)) };
    if (!s.offer.of.length) { s.offer = null; nextReward(s); return; }
    s.phase = "reward";
  }
  function gain(s, b, z) { z = z || s.str && s.str[b] || 1; s.str = s.str || {}; s.str[b] = z; s.bottles.push(b); if (b === "oldvine") s.party.forEach(p => { p.max += 3 * z; p.hp += 3 * z; }); if (b === "magnum") { s.wax += 4 * z; s.candle += 4 * z; } }
  /* bottles on their sides. They get a step nearer with every win, and one more in a room with a rack */
  const racked = s => Array.isArray(s.laid) ? s.laid : s.laid = s.laid && s.laid.b ? [{ b: s.laid.b, age: 0 }] : [], canLay = (s, b) => !!KEEP[b] && racked(s).length < RACK;
  const ripen = (s, n) => racked(s).forEach(x => { x.age += n; });
  function lay(s, b) { if (!canLay(s, b)) return false; s.laid.push({ b, age: 0 }); return true; }
  function open(s, i) { const x = racked(s)[i]; if (!x || s.phase === "fight" || s.phase === "end") return 0; const z = stage(x.b, x.age); s.laid.splice(i, 1); if (!z) { s.gone.push(x.b); return 0; } if (z > 1) s.aged = (s.aged || 0) + 1; gain(s, x.b, z); return z; }
  const getItem = (s, i) => { s.found.push(i); s.bag.push(i); }, equip2 = (s, i, who) => { if (who) equip(s, i, who); };
  function take(s, i, down) {
    if (s.phase !== "reward") return false; const o = s.offer.of[i];
    if (o) { const h = s.party.find(p => p.id === o.p); if (h) improve(h, o); if (o.n && s.offer && s.offer.t === "gift") s.coins += o.n; if (o.t === "bottle" && !(down && lay(s, o.b))) gain(s, o.b); if (o.t === "item") { getItem(s, o.i); s.offer = { t: "wear", i: o.i, of: s.party.filter(p => !ITEMS[o.i].who || ITEMS[o.i].who === p.id).map(p => ({ t: "wear", p: p.id })).concat([{ t: "wear", p: "" }]) }; return true; } if (o.t === "wear") equip2(s, s.offer.i, o.p); }
    s.offer = null; nextReward(s); return true;
  }
  const hones = s => { const out = []; s.party.forEach(h => { if (!s.starter && bare(h)) { if (!h.due) out.push({ t: "path", p: h.id }); return; } const same = s.starter ? free1(h.id).filter(k => h.skills.includes(k)) : []; (same.length ? same : h.skills).forEach(k => { if (lvl(h, k) < 2) out.push({ t: "hone", p: h.id, k }); if (lvl(h, k) === 1 && TW[k]) out.push({ t: "twist", p: h.id, k }); }); }); return out; };

  /* ---------- the map: three ways down, seven rows each. A way splits and joins up again as it goes, and there are only a few bridges between ways,
     so the first step decides most of what you'll meet. Lines never cross ---------- */
  const ROWS = 6;
  const WAYS = {
    loud:  { name: "The loud way", say: "Fights and a guardian, with the most coins and things to carry" },
    quiet: { name: "The quiet way", say: "Few fights, rooms with four spots, and twice the lessons" },
    wine:  { name: "The wine way", say: "Racks and bottles, with a hard fight near the end" }
  };
  function makeMap(s) {
    const f = s.floor, packs = shuffle(s, PACKS[f]), hard = shuffle(s, HARD[f]); let i = 0, j = 0;
    const folk = shuffle(s, cellar(s).folk || []); let q = 0;
    /* most fights have one of the locals in them, in place of something else */
    const mix = pack => { if (!folk.length || rnd(s) > .75) return pack; const p = pack.slice(); p[Math.floor(rnd(s) * p.length)] = folk[q++ % folk.length]; return p; };
    /* a country's fights lean towards its own two counters: most creatures that answer something else, and half the corklings, are swapped for ones that belong */
    const ways = themes(cellar(s)), kin = Object.keys(KIN).filter(k => ways.includes(COUNTERS[k].k) && KIN[k] <= f && KIN[k] >= f - 1);
    const suit = pack => { if (!folk.length) return pack; const p = pack.map(c => { const o = COUNTERS[c]; if (o ? !ways.includes(o.k) && rnd(s) < .85 : c === "corkling" && rnd(s) < .5) return !o || !kin.length || rnd(s) < .5 ? folk[q++ % folk.length] : pick(s, kin); return c; }); return p.map((c, i) => folk.includes(c) && p.slice(0, i).filter(x => x === c).length > 1 ? "corkling" : c); };
    const F = (...g) => ({ t: "fight", pack: mix(suit(packs[i++ % packs.length])), gives: g }), H = (...g) => ({ t: "hard", pack: mix(suit(hard[j++ % hard.length])), gives: g }), G = (...g) => ({ t: "hard", guard: 1, pack: ["corkling", s.guards[f]], gives: ["item", "rare"].concat(g) }), room = k => ({ t: k });
    /* each row of each way is a pair of rooms. Both are there when the way splits, and one of them when it doesn't */
    const plan = {
      loud:  [[F("item", "purse")], [H("item", "lesson", "purse"), F("lesson", "lesson", "purse")], [room("tale"), room("supper")], [H("item", "lesson", "purse"), F("lesson", "item", "purse")], [G("lesson"), room("shop")], [room("supper"), room("tale")]],
      quiet: [[F("lesson", "lesson")], [room("tale"), room("supper")], [F("lesson", "item"), room("tale")], [room("shop"), room("tale")], [F("item", "lesson"), room("tale")], [room("supper"), room("shop")]],
      wine:  [[F("bottle")], [room("rack"), F("lesson")], [F("lesson", "bottle"), room("tale")], [room("shop"), room("supper")], [H("item", "bottle"), room("rack")], [room("shop"), room("tale")]]
    };
    const order = shuffle(s, Object.keys(WAYS)), rows = [], at = [];
    for (let y = 0; y < ROWS; y++) {
      const R = []; at[y] = order.map((w, k) => { const P = plan[w][y], two = P.length > 1 && (y % 2 === 1 || y < ROWS - 1 && rnd(s) < .85), L = two ? shuffle(s, P) : [P[0]]; return L.map((n, q) => { n.way = w; n.c = k * 2 + (two ? q : .5); n.to = []; R.push(n); return R.length - 1; }); }); rows.push(R);
    }
    for (let y = 0; y < ROWS - 1; y++) {
      const A = at[y], B = at[y + 1];
      A.forEach((L, k) => { const M = B[k]; if (L.length === 1 || M.length === 1) L.forEach(x => rows[y][x].to.push(...M)); else { rows[y][L[0]].to.push(M[0]); rows[y][L[1]].to.push(M[1]); if (rnd(s) < .5) rows[y][L[0]].to.push(M[1]); else rows[y][L[1]].to.push(M[0]); } });
      /* a bridge to the way next door, in the middle and once more near the end */
      if (y === 1 || y === 2 || y === 4) [0, 1].forEach(k => { if (rnd(s) < .6) { if (rnd(s) < .5) rows[y][A[k][A[k].length - 1]].to.push(B[k + 1][0]); else rows[y][A[k + 1][0]].to.push(B[k][B[k].length - 1]); } });
      rows[y].forEach(n => { n.to = [...new Set(n.to)].sort((a, b) => a - b); });
    }
    /* which tale each room holds: none twice until you've had them all */
    rows.forEach(R => R.forEach(n => { if (n.t !== "tale") return; let left = Object.keys(TALES).filter(k => k !== "supper" && !s.seen.includes(k)); if (!left.length) { s.seen = []; left = Object.keys(TALES).filter(k => k !== "supper"); } n.k = pick(s, left); n.q = Math.floor(rnd(s) * 12); s.seen.push(n.k); }));
    /* whoever is still to be saved is held in one of the fights, about halfway down */
    if (s.captive) { const all = rows.flatMap((R, y) => R.map(n => [n, y])).filter(([n, y]) => y > 0 && (n.t === "fight" || n.t === "hard") && !n.guard), mid = all.filter(([n, y]) => y > 1 && y < 5 && n.t === "fight"), n = pick(s, (mid.length ? mid : all).map(x => x[0])); if (n) { n.save = s.captive; n.pack = n.pack.slice(0, f ? 3 : 2); } }
    return rows;
  }
  /* the candle lights one row ahead for every 3 of wax. What you've seen, you remember */
  const light = s => { s.lit = Math.max(s.lit === undefined ? -1 : s.lit, (s.at ? s.at[0] : -1) + Math.ceil(Math.min(s.candle, 18) / 3)); return s.lit; };
  const dark = (s, y) => y > (s.lit === undefined ? light(s) : s.lit);
  /* the columns you may go to next */
  const next = s => { if (s.phase !== "map") return []; if (!s.at || s.free) return s.map[s.at ? s.at[0] + 1 : 0].map((n, x) => x); return s.map[s.at[0]][s.at[1]].to.slice().sort(); };
  const HOLD = 3; /* how many rounds you have to get someone out */
  function lockUp(s, id, hp, n) { s.fight.foes.push({ u: s.uid = (s.uid || 0) + 1, k: "lock", husk: 1, who: id, hp, max: hp, guard: 0, aim: 0 }); s.fight.captive = id; s.fight.lock = n; }
  /* the fight is won: is whoever was shut in there out? */
  const saved = F => F.captive && F.freed ? F.captive : "";
  function enter(s, x) {
    if (s.starter) return starterRoom(s, x);
    if (!next(s).includes(x)) return false; const y = s.at ? s.at[0] + 1 : 0, n = s.map[y][x]; s.at = [y, x]; s.step = y; s.free = 0; s.been = (s.been || []).concat([[y, x]]); s.door = n; s.got = 0; s.candle = Math.max(0, s.candle - WALK);
    if (n.t === "fight" || n.t === "hard") { startFight(s, n.pack, n.t === "hard"); if (n.save) lockUp(s, n.save, Math.round([13, 24, 42][s.floor] * EASE[s.level || 0]), HOLD); return true; }
    if (n.t === "shop") { s.shop = stock(s, 8); s.phase = "shop"; }
    if (n.t === "supper" || n.t === "tale") { s.tale = { k: n.k || "supper", q: n.q || 0 }; s.phase = "tale"; }
    if (n.t === "rack") { ripen(s, 1); s.due = ["rack"]; nextReward(s); }
    return true;
  }
  function advance(s) {
    if (s.starter) return starterOn(s);
    s.offer = null; if (!s.at && s.floor < 1) { s.phase = "map"; return; } if (s.step === 9 || s.floor > 2) { meet(s); return; } /* a rare bottle bought at the landing */
    if (s.at[0] < s.map.length - 1) { s.phase = "map"; light(s); return; }
if (s.beat.length > s.floor) { roads(s); return; }
    s.phase = "share"; s.share = shares(s); s.paid = 0;
  }

  /* ---------- the peddler ---------- */
  const CORKED = .5; /* how many of the bottles with no label are corked */
  function stock(s, again) {
    const up = n => Math.round(n * (hard(s, 3) ? 1.25 : 1) * (1 + .25 * s.floor)), dear = n => up(n * (1 + .3 * (s.bought || 0))); /* Moritz asks more the deeper you are, and more again for every thing or bottle you've had from him */
    const B = shuffle(s, bottlesLeft(s, false)).slice(0, 1).map(b => ({ t: "bottle", b, cost: dear(30) })), R = shuffle(s, bottlesLeft(s, true)).slice(0, 1).map(b => ({ t: "bottle", b, cost: dear(54) }));
    const lost = s.taken.filter(o => !o.back && o.keep && (o.t === "light" || o.t === "courage" || o.t === "bottle" || s.party.some(p => p.id === o.p && (o.t !== "memory" || !p.skills.includes(o.k) && kitOf(p).includes(o.k)))))[0];
    /* it's settled when he puts it out, not when you buy it */
    const left = bottlesLeft(s, true).filter(b => !R.some(x => x.b === b)), dusty = left.length && rnd(s) < .6 ? [{ t: "dusty", b: rnd(s) < CORKED ? "" : pick(s, left), cost: dear(20) }] : [];
    return { of: (lost ? [{ t: "back", o: lost, cost: up(20) }] : []).concat(B, R, dusty, findItems(s, 1).map(o => Object.assign(o, { cost: dear(PRICE[tierOf(o.i)]) })), lessons(s).map(o => Object.assign(o, { cost: up(o.t === "hone" || o.t === "twist" ? 22 : 24) }))), again, mend: up(12), wax: up(8) };
  }
  function buy(s, i, down) {
    if (s.phase !== "shop" || worn(s, "chain")) return false; const S = s.shop;
    if (i === "again") { if (s.coins < S.again) return false; s.coins -= S.again; const old = S; s.shop = stock(s, S.again * 2); s.shop.mend = old.mend; s.shop.wax = old.wax; return true; }
    if (i === "mend") { if (s.coins < S.mend) return false; s.coins -= S.mend; S.mend += 6; s.party.forEach(p => heal(p, 4)); return true; }
    if (i === "wax") { if (s.coins < S.wax || s.candle >= s.wax) return false; s.coins -= S.wax; s.candle = Math.min(s.wax, s.candle + 4); return true; }
    const o = S.of[i]; if (!o || o.sold || s.coins < o.cost) return false; const h = s.party.find(p => p.id === o.p);
    if (["dusty", "bottle", "item"].includes(o.t)) s.bought = (s.bought || 0) + 1; if (o.t === "dusty") { s.coins -= o.cost; o.sold = 1; s.pop = { b: o.b }; return true; }
    s.coins -= o.cost; o.sold = 1; if (h) improve(h, o); if (o.n && s.offer && s.offer.t === "gift") s.coins += o.n; if (o.t === "bottle" && !(down && lay(s, o.b))) gain(s, o.b); if (o.t === "item") getItem(s, o.i); if (o.t === "back") giveBack(s, o.o); tidy(s); return true;
  }
  /* he has whatever the cellar took from you, and he'll sell it back */
  function giveBack(s, o) {
    if (o.p && !s.party.some(p => p.id === o.p)) { o.back = 1; return; }
    const x = s.taken.find(q => !q.back && q.t === o.t && q.p === o.p && q.k === o.k && q.b === o.b), h = s.party.find(p => p.id === o.p); if (x) x.back = 1;
    if (o.t === "years") { h.max += 4; h.hp += 4; } if (o.t === "memory" && kitOf(h).includes(o.k)) { if (!h.skills.includes(o.k)) h.skills.push(o.k); if (o.n) h.up[o.k] = o.n; if (o.tw) (h.tw = h.tw || {})[o.k] = 1; } if (o.t === "bottle") { s.gone = s.gone.filter(b => b !== o.b); gain(s, o.b); }
    if (o.t === "light") { s.wax += 2; s.candle += 2; } if (o.t === "courage") s.party.forEach(p => { p.nmax++; p.nerve++; });
  }
  /* the label is off, and you know what it is. down lays it on its side */
  function popped(s, down) { const x = s.pop; if (!x) return false; s.pop = null; if (x.b && !(down && lay(s, x.b))) gain(s, x.b); return true; }
  function leave(s) { if (s.phase !== "shop") return false; s.shop = null; advance(s); return true; }

  /* ---------- rooms with four spots. Each spot does something to whoever stands there, so the room is the same puzzle as a fight:
     who goes where. Everything is shown first. x lists what happens: [what, how much]. best: someone who's better at it than the rest ---------- */
  const every = (s, f) => s.party.forEach(f);
  const sting = (p, n) => { p.hp = Math.max(1, p.hp - n); }, fright = (p, n) => { p.nerve = Math.max(1, p.nerve - n); };
  const NTH = ["the first", "the second", "the third"];
  /* for each puzzle, exactly one cask can hold the bottle if only one of them tells the truth. at(j) names cask j by where it stands */
  const CASKS = [{ says: at => ["It's in me.", "It isn't in me.", `It isn't in ${at(0)}.`], in: 1 }, { says: at => ["It isn't in me.", "It isn't in me.", `It's in ${at(1)}.`], in: 0 }];
  const best = (id, t, ...x) => ({ id, t, x });
  const TALES = {
    supper: { name: "A supper laid for four", say: "There's bread and a roast on the table, and four chairs. The food is still hot.", after: "When you look back, the plates have been washed and stacked.", of: s => s && s.starter ? [{ t: "sleeps by the hearth", x: [["hp", 8]] }, { t: "eats two helpings", x: [["hp", 5]] }, { t: "practices on the plates", x: [["hone"]] }, { t: "keeps watch at the door", x: [["candle", 3]] }] : [
      { t: "sleeps by the hearth", x: [["cure"], ["hp", 8]] },
      { t: "eats two helpings", x: [["hp", 5], ["nerve", 2]], best: best("somm", "carves for everyone", ["hp", 5], ["nerve", 2], ["allhp", 2]) },
      { t: "practices on the plates", x: [["hone"]] },
      { t: "keeps watch at the door", x: [["nerve", -2], ["candle", 4]], best: best("hedger", "stays up to keep watch", ["nerve", 2], ["candle", 4]) }] },
    well: { name: "A well with no bottom", say: "Someone has dug a well in the cellar floor. You drop a stone in and don't hear it land.", after: "As you leave, you hear the stone hit the water.", of: () => [
      { t: "goes down on the rope", x: [["hp", -4], ["coins", 14]], best: best("turner", "dives in", ["hp", 2], ["coins", 20]) },
      { t: "holds the rope", x: [["nerve", -2]], best: best("cooper", "holds the rope with one paw", ["nerve", 1]) },
      { t: "drinks from the bucket", x: [["cure"], ["hp", 6]], best: best("platy", "feels about in the bucket", ["cure"], ["hp", 6], ["coins", 8]) },
      { t: "stands well back", x: [["nerve", 2]] }] },
    door: { name: "A door as high as your knee", say: "It has a brass handle and a doormat. Someone is humming on the other side.", after: "The door shuts and you hear a key turn.", of: () => [
      { t: "crawls through", x: [["hp", -5], ["bottle"]], best: best("ratter", "runs straight through", ["hp", -1], ["bottle"]) },
      { t: "pulls them out by the feet", x: [["nerve", -2], ["coins", 5]], best: best("platy", "digs them out", ["nerve", 1], ["coins", 9]) },
      { t: "knocks and waits", x: [["coins", 7]], best: best("nun", "knocks and is asked in for tea", ["coins", 7], ["hp", 5]) },
      { t: "sits down on the mat", x: [["nerve", 2]] }] },
    casks: { name: "Three talking casks", say: "One of the casks has a bottle in it. Only one of them is telling the truth.", after: "", of: s => { const q = CASKS[s.tale.q % 2], turn = s.tale.q % 3; return [0, 1, 2].map(i => { const j = (i + turn) % 3; return { t: `taps ${NTH[i]} cask`, says: q.says(z => NTH[(z - turn + 3) % 3] + " cask")[j], hide: 1, right: j === q.in, x: j === q.in ? [["bottle"], ["hp", 4]] : [["hp", -3]] }; }).concat([{ t: "stays out of it", x: [["nerve", 2]] }]); } },
    face: { name: "A face in the wine", say: "There's an open vat, full to the top. The face looking up at you is yours, thirty years older.", after: "You put the lid back on. Something knocks on it from underneath.", of: () => [
      { t: "drinks and grows older", x: [["max", -3], ["hone"]] },
      { t: "holds them by the collar", x: [["nerve", -2]], best: best("cooper", "holds them with one paw", ["nerve", 1]) },
      { t: "skims a cup off the top", x: [["hp", 5]], best: best("somm", "pours a cup for everyone", ["hp", 5], ["allnerve", 2]) },
      { t: "waits with the lid", x: [["nerve", 1], ["candle", 1]], best: best("sealer", "seals the lid with wax", ["nerve", 3], ["candle", 2]) }] },
    wheel: { name: "The wheel that spins wicks", say: "A spinning wheel is turning by itself in the corner. It makes candle wicks, and it has run out of flax.", after: "The wheel stops when you leave the room.", of: () => [
      { t: "feeds it what they can spare", x: [["hp", -3], ["wax", 2]], best: best("nun", "feeds it some wool", ["wax", 3]) },
      { t: "works the pedal", x: [["nerve", -2], ["coins", 8]] },
      { t: "has their wounds sewn up", x: [["cure"], ["hp", 3]] },
      { t: "stands clear", x: [["nerve", 1]], best: best("hedger", "sells it some quills", ["coins", 9]) }] },
    raven: { name: "A raven with one white feather", say: "It's sitting on a nest full of coins and spoons, and it knows the way down.", after: "It follows you to the stairs, shouting.", of: () => [
      { t: "grabs some coins and gets pecked", x: [["hp", -4], ["coins", 9]] },
      { t: "asks it the way", x: [["nerve", -2], ["map"]], best: best("auditor", "asks it in its own language", ["nerve", 3], ["map"]) },
      { t: "robs the nest", x: [["nerve", -3], ["coins", 10]], best: best("thief", "robs the nest without being seen", ["bottle"]) },
      { t: "asks for the white feather", x: [["feather"]] }] },
    sleeper: { name: "A coat asleep in a chair", say: "There's nobody inside the coat, but it's snoring. It has a purse under its left glove.", after: "The coat turns over in its sleep.", of: () => [
      { t: "takes the purse", x: [["nerve", -4], ["coins", 20]], best: best("thief", "swaps the purse for a stone", ["coins", 26]) },
      { t: "watches the hood", x: [["nerve", -2]], best: best("ratter", "watches the hood without blinking", ["nerve", 1]) },
      { t: "tucks the coat in", x: [["nerve", 3]] },
      { t: "has a nap too", x: [["cure"], ["hp", 4]] }] },
    dice: { name: "Two corks and a cup", say: "A stranger at a small table asks if you'd like to play for money.", after: "The stranger packs up the table and leaves.", of: () => [
      { t: "plays and loses", x: [["nerve", -3]], best: best("turner", "plays and swallows a cork", ["hp", 4]) },
      { t: "watches the stranger's hands", x: [["coins", 13]], best: best("auditor", "counts the corks", ["coins", 20]) },
      { t: "shares the stranger's lunch", x: [["hp", 5]] },
      { t: "borrows the stranger's candle", x: [["nerve", -1], ["candle", 4]], best: best("sealer", "trades wax for the stranger's candle", ["nerve", 1], ["candle", 6]) }] },
    wall: { name: "Names on the wall", say: "Everyone who came down before you has scratched a name here. Some of them left advice.", after: "You leave your own names under the others.", of: () => [
      { t: "holds up the candle", x: [["candle", -2]], best: best("nun", "holds the candle steady", ["nerve", 1]) },
      { t: "reads all of it", x: [["nerve", -3], ["learn"]], best: best("auditor", "reads all of it quickly", ["learn"]) },
      { t: "adds your names", x: [["allnerve", 1]] },
      { t: "sits down against it", x: [["hp", 4]] }] },
    feather: { name: "One white feather", say: "It's lying on the step, and it's as long as your arm.", after: "Further down, something stops singing.", of: () => [
      { t: "picks it up", x: [["max", -2], ["feather"]] },
      { t: "burns one end of it", x: [["hp", -3], ["candle", 6]], best: best("turner", "burns it at arm's length", ["candle", 6]) },
      { t: "goes the way it points", x: [["map"], ["nerve", -1]] },
      { t: "looks up", x: [["nerve", -2], ["cure"], ["hp", 6]] }] },
    crumbs: { name: "A trail of crumbs", say: "Someone has left a trail of breadcrumbs so they could find their way back. The bread is fresh.", after: "The trail ends at a small coat on the floor.", of: () => [
      { t: "goes ahead alone", x: [["hp", -4], ["coins", 12]], best: best("hedger", "rolls ahead with spines out", ["coins", 14]) },
      { t: "eats the trail", x: [["nerve", -1], ["hp", 6]], best: best("somm", "eats the whole trail", ["nerve", 2], ["hp", 6]) },
      { t: "leaves a new trail", x: [["map"]] },
      { t: "keeps looking back", x: [["nerve", -2]], best: best("ratter", "sniffs out who left it", ["nerve", 1], ["coins", 4]) }] }
  };
  /* why that animal is better there. The key is the room and the place */
  const WHY = { well3: "Platypuses find their food by feel.", door2: "Platypuses dig.", face4: "Selma seals things for a living.", dice4: "Selma always has wax.", supper2: "Pinot serves dinner for a living.", supper4: "Hedgehogs are awake at night.", well1: "Frogs can swim.", well2: "Bears are strong.", door1: "Terriers are bred to go down holes.", door3: "Nobody is afraid of a lamb.", face2: "Bears are strong.", face3: "Pinot pours wine for a living.", wheel1: "Lambs have wool.", wheel4: "Hedgehog quills make good needles.", raven2: "Magpies and ravens are related.", raven3: "Weasels rob nests.", sleeper1: "Wanda is a thief.", sleeper2: "Terriers will watch a hole all night.", dice1: "Frogs swallow things whole.", dice2: "Maud counts things for a living.", wall1: "Lucy looks after the lamps.", wall2: "Maud reads for a living.", feather2: "Frogs are wet.", crumbs1: "Nothing wants to bite a hedgehog.", crumbs2: "Pigs eat anything.", crumbs4: "Terriers have good noses." };
  /* the four spots as you stand now. p is whoever's there, good is set when they're the one who's best at it, and could names a crew member who would be */
  /* a spot that hurts leaves a wound as well. Whoever is best at a spot gains 2 health for good */
  const scar = x => x.some(q => q[0] === "hp" && q[1] < 0) ? x.concat([["wound", 1]]) : x;
  const spots = s => s.phase !== "tale" && s.phase !== "told" ? [] : TALES[s.tale.k].of(s).map((o, i) => { const p = s.party[i], b = o.best, good = !!(b && p && p.id === b.id), raw = o.x, B = b && b.x.concat([["max", 2]]); o = Object.assign({}, o, { x: scar(raw) }); if (b) b.x = B; return { t: good ? b.t : o.t, x: good ? b.x : o.x, says: o.says, hide: o.hide, right: o.right, p: p && p.id, good, why: b && WHY[s.tale.k + (i + 1)], plain: o.x, could: b && !good && s.party.some(q => q.id === b.id) ? { id: b.id, t: b.t, x: b.x } : null }; });
  /* everyone does what they're standing there to do */
  function stay(s) {
    if (s.phase !== "tale") return false; const S = spots(s), P = s.party.slice(), wins = []; let took = "";
    P.forEach((p, i) => S[i].x.forEach(([k, n]) => {
      if (k === "hp") n > 0 ? heal(p, n) : sting(p, -n); if (k === "nerve") n > 0 ? calm(p, n) : fright(p, -n); if (k === "cure") mend(p); if (k === "wound") gash(p); if (k === "coins") s.coins += n;
      if (k === "candle") s.candle = Math.max(Math.min(1, s.candle), Math.max(n > 0 ? s.candle : 0, Math.min(s.wax, s.candle + n))); if (k === "wax") { s.wax += n; s.candle += n; } if (k === "max") { p.max = Math.max(3, p.max + n); if (n > 0) p.hp += n; p.hp = Math.min(p.hp, p.max); }
      if (k === "allhp") every(s, q => heal(q, n)); if (k === "allnerve") every(s, q => calm(q, n)); if (k === "map") { s.free = 1; s.lit = ROWS; } if (k === "feather") s.feather = 1; if (k === "bottle") wins.push("bottle"); if (k === "hone") wins.push("own-" + p.id);
      if (k === "learn") { const q = !bare(p) && kitOf(p).find(z => !p.skills.includes(z)); if (q) { p.skills.push(q); took = `${PEOPLE[p.id].name} learns ${SK[q].name.toLowerCase()}. `; } else wins.push("own-" + p.id); }
    }));
    s.due = wins; const c = s.tale.k === "casks" && S.findIndex(o => o.right); s.told = took + (s.tale.k === "casks" ? (P[c] ? `The bottle was in ${NTH[c]} cask, and ${PEOPLE[P[c].id].name} found it.` : `The bottle was in ${NTH[c]} cask.`) : TALES[s.tale.k].after); s.phase = "told"; return true;
  }
  function pass(s) { if (s.phase !== "tale") return false; s.tale = null; advance(s); return true; }
  function on(s) { if (s.phase !== "told") return false; s.told = ""; s.tale = null; if (s.due.length) nextReward(s); else advance(s); return true; }
  /* an empty chair at supper is where you find somebody new */
  const chairs = s => s.phase === "tale" && s.tale.k === "supper" && s.party.length < 4 && !s.tale.sat ? spare(s) : [];
  function join(s, id) { if (!chairs(s).includes(id)) return false; const h = person(id); h.hp = Math.ceil(h.max * .7); if (s.floor) h.up[h.skills[0]] = 1; { const z = 3 * has(s, "oldvine"); h.max += z; h.hp += z; } s.party.push(h); s.tale.sat = 1; return true; }
  /* who might take an empty chair: two at most, and the same two each time you look */
  const spare = s => { const L = Object.keys(PEOPLE).filter(k => (s.daily || (s.met || FIRST).includes(k)) && k !== s.captive && !s.party.some(p => p.id === k) && !s.lost.some(l => l.id === k)), i = Math.abs(s.seed + s.floor * 5) % (L.length || 1); return L.slice(i).concat(L.slice(0, i)).slice(0, 2); };

  /* the crew you start with, and how the others come to join. Finding someone at supper counts too */
  /* front of the line first */
  const ORDER = ["cooper", "hedger", "sealer", "somm", "platy", "auditor", "thief", "ratter", "turner", "nun"];
  const FIRST = ["cooper", "auditor", "ratter", "nun"];
  /* who is waiting to be saved, in this order. One of them is on the map in each run until you get them out */
  const CAPTIVES = ["sealer", "turner", "hedger"], BEYOND = { coins: "thief", angel: "somm", level: "platy" }; /* The first four are at home in 2, 3, 2 and 3, so the first two to find fill the gaps: Selma in 1, then Fizz in 4 (Bryan). Selma also makes the game easier. Each of these three knows where the next is. The other three are found in ways of their own (Bryan): Wanda goes after a full purse, Pinot was pouring for the first angel, and Plonk is only ever locked up on level 1 and above */
  const PLENTY = 250, THEFT = 30;
  function caught(s) { const k = BEYOND.coins; if (s.lesson || s.daily || s.phase !== "map" || !s.at || s.coins < PLENTY || (s.met || FIRST).includes(k) || s.freed) return false; s.coins -= THEFT; s.freed = k; s.met = (s.met || FIRST).concat(k); if (s.party.length < 4) { const h = person(k); s.party.push(h); } return true; }
  const nextJoin = met => CAPTIVES.find(k => !met.includes(k)) || "";
  /* each one is found by the animal you saved before it, so you have to take the new one along (Bryan: "make the player try out the new animals") */
  const guide = k => CAPTIVES[CAPTIVES.indexOf(k) - 1] || "", seek = (met, team, level) => { if (level > 0 && !met.includes(BEYOND.level)) return BEYOND.level; const k = nextJoin(met); return k && (!guide(k) || team.includes(guide(k))) ? k : ""; };

  /* the angels' share: at the foot of each floor you choose what the cellar keeps */
  function shares(s) {
    const out = [], h = pick(s, s.party); out.push({ t: "years", p: h.id });
    const m = shuffle(s, s.party.filter(p => p.skills.length > 2))[0]; if (m) out.push({ t: "memory", p: m.id, k: pick(s, m.skills) });
    if (s.bottles.length) out.push({ t: "bottle", b: pick(s, s.bottles) });
    out.push({ t: "light" }); out.push({ t: "courage" });
    return shuffle(s, out).slice(0, 3);
  }
  function lose(s, o) {
    const h = s.party.find(p => p.id === o.p);
    if (o.t === "years") { h.max = Math.max(3, h.max - 4); h.hp = Math.min(h.hp, h.max); }
    if (o.t === "memory") { o.n = lvl(h, o.k); o.tw = twist(h, o.k) ? 1 : 0; h.skills = h.skills.filter(k => k !== o.k); delete h.up[o.k]; if (h.tw) delete h.tw[o.k]; }
    if (o.t === "bottle") { const z = has(s, o.b); s.bottles = s.bottles.filter(b => b !== o.b); s.gone.push(o.b); if (o.b === "oldvine") s.party.forEach(p => { p.max = Math.max(3, p.max - 3 * z); p.hp = Math.min(p.hp, p.max); }); if (o.b === "magnum") s.wax -= 4 * z; }
    if (o.t === "light") s.wax = Math.max(4, s.wax - 2);
    if (o.t === "courage") s.party.forEach(p => { p.nmax = Math.max(2, p.nmax - 1); p.nerve = Math.min(p.nerve, p.nmax); });
    s.candle = Math.min(s.candle, s.wax); o.f = s.floor; if (settled(s)) o.keep = 1; s.taken.push(o);
  }
  const settled = s => s.paid >= (hard(s, 6) ? 2 : 1);
  function pay(s, i) {
    if (s.phase !== "share" || !s.share[i]) return false; lose(s, s.share.splice(i, 1)[0]); s.paid++;
    if (s.paid === 1 && hard(s, 6)) { s.share = shares(s); return true; }
    if (s.paid === (hard(s, 6) ? 2 : 1)) { s.party.forEach(p => calm(p, 3)); return true; }
    s.due = ["rare"]; s.phase = "down"; s.step = 9; nextRare(s); return true;
  }
  function nextRare(s) { const of = shuffle(s, bottlesLeft(s, true)).slice(0, 2).map(b => ({ t: "bottle", b })); s.due = []; if (!of.length) { meet(s); return; } s.offer = { t: "rare", of }; s.phase = "reward"; }
  /* the angel itself */
  function meet(s) { s.share = null; s.offer = null; s.step = 8; s.door = { t: "boss", gives: ["rare", "item"] }; startFight(s, ["corkling", s.bosses[s.floor]]); }
  /* through the tunnel to the next country */
  function roads(s) {
    if (s.floor > 1) { cross(s, "georgia"); return; }
    s.offer = null; s.roads = shuffle(s, Object.keys(CELLARS).filter(k => k !== "georgia" && !s.route.includes(k))).slice(0, 2); s.phase = "road";
  }
  function travel(s, i) { if (s.phase !== "road" || !s.roads[i]) return false; cross(s, s.roads[i]); return true; }
  function cross(s, to) { s.roads = null; s.route.push(to); s.bosses.push(CELLARS[to].angel); s.floor++; s.step = 0; s.offer = null; s.candle = s.wax; s.party.forEach(p => { heal(p, 6); calm(p, 3); }); s.at = null; s.been = []; if (s.floor > 2) { s.shop = stock(s, 8); s.phase = "shop"; return; } s.map = makeMap(s); s.at = null; s.been = []; s.phase = "map"; s.lit = -1; light(s); }
  function go(s) { if (s.phase !== "share" || !settled(s)) return false; meet(s); return true; }

  function person(id) { const d = PEOPLE[id]; return { id, hp: d.hp, max: d.hp, nerve: d.nerve, nmax: d.nerve, guard: 0, acted: 0, skills: d.kit.slice(0, 3), up: {}, tw: {}, items: [], cd: {}, once: {}, press: 0 }; }
  function newRun(seed, ids, o) {
    const s = { v: 4, level: o && o.level || 0, daily: o && o.daily || 0, captive: o && o.save && !ids.includes(o.save) ? o.save : "", met: o && o.met || FIRST.slice(), beat: [], bag: [], found: [], locked: o && o.open ? locks().filter(x => !o.open.includes(x)) : null, seed, r: seed | 0, floor: 0, step: 0, party: ids.map(person), candle: WAX, wax: WAX, bottles: [], gone: [], lost: [], taken: [], seen: [], coins: 0, at: null, been: [], phase: "map" };
    for (let i = 0; i < 3; i++) rnd(s); s.route = [pick(s, Object.keys(CELLARS).filter(k => k !== "georgia" && !(o && o.from && k === "germany")))]; if (o && o.from) s.from = o.from; /* the tunnel out of Heidelberg has to come out somewhere else */ s.bosses = [CELLARS[s.route[0]].angel]; s.guards = GUARDS.map(L => pick(s, L)); stockUp(s); if (hard(s, 2)) s.party.forEach(p => { p.nerve--; p.nmax--; }); s.map = makeMap(s); light(s); if (o && o.gift) present(s); return s;
  }
  /* one run a day, the same for everyone: the date picks the party, the map and the bosses */
  function dailyRun(day) {
    let q = 7; for (const c of day) q = Math.imul(q ^ c.charCodeAt(0), 16777619) >>> 0; const r0 = { r: q | 0 }; for (let i = 0; i < 4; i++) rnd(r0);
    const order = ORDER, front = pick(r0, ["cooper", "hedger", "somm"]), ids = [front].concat(shuffle(r0, order.filter(k => k !== front)).slice(0, 3));
    return newRun(q, ids.sort((a, b) => order.indexOf(a) - order.indexOf(b)), { daily: day, level: 1 });
  }
  /* the first fight, set up so each idea comes one at a time */
  function newLesson() {
    const s = newRun(7, ["cooper", "auditor", "ratter", "nun"]); s.lesson = 1; s.map = null; s.door = { t: "lesson", gives: [] };
    startFight(s, ["corkling", "hound", "weeper"]); const F = s.fight.foes; F[0].aim = 0; F[1].aim = 1; F[1].hp = F[1].max = 12; F[2].hp = F[2].max = 9; return s;
  }
  /* ---------- the starter cellar: Heidelberg. Eight rooms and the great tun, on a map like any other ----------
     It brings in the four animals, empty casks, captives, supper, the peddler, the candle and two fragile things.
     hp and aim are set by hand, so each fight shows what it's there to show */
  const STEPS = [
    { pack: ["corkling", "corkling"], hp: [6, 10], aim: [0, 1] },
    { pack: ["corkling", "hound", "corkling"], hp: [4, 10, 4], aim: [0, 1, 1], lesson: 1 },
    { pack: ["corkling", "hound"], hp: [6, 8], aim: [0, 0], save: "ratter", lock: 8 },
    { pack: ["hound", "hound", "corkling"], hp: [9, 9, 5], aim: [1, 1, 0], lesson: 1, frail: ["jug", "ink"] },
    { pack: ["corkling", "hound", "corkling"], hp: [6, 9, 5], aim: [0, 1, 1], save: "nun", lock: 14 },
    { pack: ["hound", "corkling", "corkling", "weeper"], hp: [9, 4, 4, 10], aim: [0, 1, 0, 0], candle: 5, lesson: 1 },
    { pack: ["tun", "corkling", "corkling"], hp: [20, 6, 6], aim: [0, 0, 1], candle: 6, hoops: 2, lesson: 1 }
  ], ROOMS = [1, 2, 3, 4, 5, "supper", 6, "shop"], PAID = 10;
  function newStarter() {
    const s = newRun(7, ["cooper", "auditor"]); s.lesson = 1; s.starter = 1; s.party.forEach(p => { p.skills = p.skills.slice(0, START); }); s.bosses = ["tun"]; s.lit = 9; s.candle = 5; s.been = []; keep(s);
    s.map = ROOMS.map((n, y) => { const S = STEPS[n - 1], P = { c: [2.5, 1.6, 3, 1.8, 3.2, 2, 3, 2.5][y], to: y < ROOMS.length - 1 ? [0] : [] }; return [Object.assign(P, S ? { t: "fight", n, pack: S.pack, gives: (S.lesson ? ["lesson"] : []).concat(S.frail ? ["item"] : []), save: S.save } : { t: n })]; }); s.cards = [{ t: "fell" }]; s.phase = "step"; return s;
  }
  /* how things stood before a fight, for another go at it */
  function keep(s) { s.base = clone({ party: s.party, bag: s.bag, candle: s.candle }); }
  function starterRoom(s, x) {
    if (!next(s).includes(x)) return false; const y = s.at ? s.at[0] + 1 : 0, n = s.map[y][x]; s.at = [y, x]; s.step = y; s.been.push([y, x]); s.door = n; s.got = 0;
    if (n.t === "supper") { s.tale = { k: "supper", q: 0 }; s.phase = "tale"; return true; }
    if (n.t === "shop") { s.shop = { of: [{ t: "item", i: "chalk", cost: 34 }, { t: "item", i: "lamp", cost: 34 }, { t: "hone", p: "auditor", k: "tally", cost: 24 }], again: 0, mend: 10, wax: 6 }; s.phase = "shop"; return true; }
    s.starter = n.n; keep(s); stepFight(s); return true;
  }
  function starterOn(s) { s.offer = null; if (s.at[0] < s.map.length - 1) s.phase = "map"; else { s.cards = [{ t: "boss" }]; s.phase = "step"; } }
  function stepFight(s) { const S = STEPS[s.starter - 1]; if (S.candle) s.candle = Math.max(s.candle, S.candle); startFight(s, S.pack); s.fight.foes.forEach((f, i) => { f.hp = f.max = S.hp[i]; f.aim = S.aim[i]; if (f.hoops && S.hoops) { f.guard = 2 * S.hoops; f.hoops = S.hoops; } }); if (S.save) lockUp(s, S.save, S.lock, HOLD); }
  function starterWon(s) {
    /* nobody is lost here: whoever fell gets up with half their health, and everyone goes back to their place */
    const id = saved(s.fight), S = STEPS[s.starter - 1], P = s.party; s.party = clone(s.base.party); s.party.forEach(p => { const q = P.find(x => x.id === p.id); p.hp = Math.max(Math.ceil(p.max / 2), q ? q.hp : 0); p.guard = 0; p.acted = 0; p.root = 0; }); s.bag = s.base.bag.slice(); s.lost = []; s.fight = null;
    s.fights = s.starter; s.got = PAID; s.gloom = 0; s.coins += PAID; if (id) { const p = person(id); p.skills = p.skills.slice(0, START); s.party.push(p); s.freed = id; }
    s.cards = (S.lesson ? [{ t: "lesson" }] : []).concat(S.frail ? [{ t: "frail", of: S.frail }] : []); if (s.starter === 7) s.cards.push({ t: "broke" }); s.phase = s.cards.length ? "step" : "map";
  }
  /* what they practised in Heidelberg comes along to the first real run. The fragile things, coins and wounds don't */
  function bring(run, old) { run.party.forEach(p => { const q = old.party.find(x => x.id === p.id); if (q) { p.up = clone(q.up || {}); p.tw = clone(q.tw || {}); p.base = ups(p); } }); return run; }
  /* who can still learn their third skill. Everyone has it by the time the great tun is beaten */
  const pupils = s => s.party.filter(p => p.skills.length <= START).map(p => ({ t: "learn", p: p.id, k: PEOPLE[p.id].kit[START] }));
  /* go past the card on top. A fragile thing needs i, which one, and who, the animal that takes it */
  function step(s, i, who) {
    if (s.phase === "again") { const b = clone(s.base); s.party = b.party; s.bag = b.bag; s.candle = b.candle; s.lost = []; s.party.forEach(p => { p.hp = p.max; }); stepFight(s); return true; } if (s.phase !== "step") return false; const c = s.cards[0];
    if (c.t === "lesson") { const o = pupils(s)[i]; if (!o) return false; improve(s.party.find(p => p.id === o.p), o); }
    if (c.t === "frail") { const h = s.party.find(p => p.id === who); if (!c.of[i] || !h) return false; h.items.push(c.of[i]); }
    s.cards.shift(); if (s.cards.length) return true; if (c.t === "boss") { s.starter = 7; keep(s); stepFight(s); } else s.phase = c.t === "broke" ? "taught" : "map"; return true;
  }
  function reorder(s, a, b) { if (s.phase === "fight") return false; const P = s.party, i = P.findIndex(p => p.id === a), j = P.findIndex(p => p.id === b); if (i < 0 || j < 0) return false; [P[i], P[j]] = [P[j], P[i]]; return true; }

  /* what one use of a skill does, played out by these same rules, so a picture of it can never be wrong. pal is whoever it's used on */
  function sample(id, k, l) {
    const s = newLesson(), d = SK[k], pal = ["cooper", "auditor", "nun"].find(x => x !== id), P = [id, pal].concat(["ratter", "turner", "somm"].filter(x => x !== id && x !== pal).slice(0, 2)).map(person), at = d.from.filter(n => n > 1)[0] - 1, h = P[0], q = P[1];
    P.splice(0, 1); P.splice(at, 0, h); s.party = P; P.forEach(p => { p.max = p.nmax = 99; p.hp = 50; p.nerve = 10; p.guard = 0; p.acted = 0; }); h.skills = [k]; h.up = { [k]: l }; h.press = k === "pop" || k === "rack" ? 2 : 0; s.candle = 10; s.wax = 99; if (k === "recount") q.acted = 1; if (["crack", "melt", "hush"].includes(k)) s.fight.foes.forEach(f => { f.seal = 1; }); if (k === "bill") s.fight.foes.forEach(f => { f.sour = 3; f.sourN = 0; }); if (k === "mimic") s.fight.last = { k: "redpen", l: 0, t: 0 }; if (k === "balance") { q.max = 16; q.hp = 6; }
    s.fight.foes.forEach(f => { f.k = "hound"; f.hp = f.max = 99; f.mean = 0; f.guard = 0; }); const F = s.fight.foes, spot = d.at ? d.at[0] - 1 : 0, f = F[spot], T = d.t === "foe" ? f.u : d.t === "all" || d.t === "self" ? d.t : q.id;
    let top = 0; if (k === "writeoff") { for (let n = 1; n < 30; n++) { f.hp = n; if (targets(s, h, k).includes(f.u)) top = n; } return { top }; }
    if (k === "mimic") s.fight.last.t = f.u; if (!act(s, id, k, T)) return null; const on = d.t === "self" ? h : q, G = s.fight.foes.find(x => x.u === f.u) || f;
    return { hurt: 99 - G.hp, all: d.t === "all", guard: Math.max(h.guard, on.guard), on: d.t === "self" ? id : on.id, mend: k === "balance" ? on.hp - 6 : Math.max(on.hp, h.hp) - 50, nerve: on.nerve - 10, candle: s.candle - 10, held: G.held || 0, plus: G.plus || 0, turned: G.turned, thorn: on.thorn || 0, boost: on.boost || 0, press: h.press || 0, sour: G.sourN || 0, vigil: on.vigil || 0, pal: q.id };
  }
  /* what the coming blows will do as things stand */
  function forecast(s) { const c = clone(s); const ev = endRound(c, true); return { ev, after: c }; }

  Object.keys(PEOPLE).filter(k => !FIRST.includes(k)).forEach(k => { ORDERS["with-" + k] = { n: 4, who: k, say: `Win 4 fights with ${PEOPLE[k].name} in your line`, of: s => s.ran && s.ran[k] || 0 }; });
  /* ---------- puzzles: one round, set up by hand. The creatures and their health were found by a solver that tries every order of moves (tests/puzzles.js checks them) ---------- */
  function newPuzzle(k, P) {
    const s = newRun(7, P.team.map(t => t[0]), {}); Object.assign(s, { map: null, pool: null, locked: null, seen: [], puzzle: k, crew1: P.team.length, route: [P.land || "spain"], candle: P.candle }); s.bosses = [CELLARS[s.route[0]].angel];
    P.team.forEach(([id, path, big, skills, up, hp]) => { const h = s.party.find(p => p.id === id); if (path) h.path = path; if (big) { h.big = 1; h.ult = 1; } h.skills = skills.slice(); h.up = Object.assign({}, up || {}); if (hp) h.hp = hp; });
    startFight(s, P.foes); s.fight.foes.forEach((f, i) => { f.hp = f.max = P.hp[i]; f.aim = P.aim[i]; f.guard = 0; f.dry = 0; f.holds = ""; f.old = 0; }); return s;
  }
  const act1 = (s, id, ...r) => { const k = s.kills || 0, v = act(s, id, ...r); if ((s.kills || 0) > k) { s.did = s.did || {}; s.did[id] = (s.did[id] || 0) + s.kills - k; } return v; };
  return { newPuzzle, KIN, GUARDS, themes, FIRST, ORDER, CAPTIVES, BEYOND, PLENTY, THEFT, caught, COUNTERS, counter, HOLD, nextJoin, guide, seek, lockUp, saved, FRIGHT, clone, rnd, pick, shuffle, PEOPLE, SK, FOES, BOTTLES, glowOf, BRIGHT, DIM, pull, newRun, newLesson, live, test, person, bar, targets, act: act1, settle, freeSwap, endRound, take, lay, open, stage, racked, canLay, KEEP, RACK, turns, popped, CORKED, sayAt, spare, pay, go, reorder, forecast, sample, WINE, wineOf, drinker, tierOf, ORDERS, ORDER_PAY, orderFor, score, vintage, YEARS, findItems, tidy, stale, locks, corks, crate, CRATE, glasses, mate, PATHS, kitOf, shutBy, GROWS, ruleOf, buds, grow, pathOf, bent, AT: (h, k) => has2(h, k, "at"), forks, choose, ups, newStarter, bring, pupils, step, STEPS, START, shod, moveOf, aimOf, place, lvl, has, ROWS, WAYS, TALES, next, enter, light, dark, buy, leave, spots, stay, pass, chairs, join, on, hones, FROM: (h, k) => has2(h, k, "from"), TW, CELLARS, RULES, rule, nextRule, learn, sayOf, gauge, home, stood, baseOf, cellar, travel, GUARDS, ITEMS, SLOTS, POP, equip, wears, LEVELS, says, twist, power, blowOf, nerveOf, gifts, gave, settled, dailyRun, cd: (h, k) => has2(h, k, "cd") || 0 };
})();
if (typeof module !== "undefined") module.exports = AS;
