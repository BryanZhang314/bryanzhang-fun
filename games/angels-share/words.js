/* The words that mean something in the rules. Each gets its own color wherever it's explained, and a line of its own that comes up when you point at it, tap it or tab to it.
   So the text around them can stay short. Add one here and it's picked up everywhere. */
var WORDS = (() => {
  const T = {
    health: ["Health", "[Hh]ealth|Heals?\\b|[Hh]ealed|heals", "At 0, that animal is out for the run."],
    damage: ["Damage", "damage", "Comes off guard first, then health."],
    guard: ["Guard", "[Gg]uard", "Stops damage until the end of the round."],
    candle: ["Candle", "[Cc]andle", "At 6 or more, your hits do more. At 3 or less, enemy attacks do. At 0, you all lose health each round."],
    poison: ["Poison", "[Pp]oison(?:ed|s)?", "Deals that much damage at the end of each round for 3 rounds. Stacks."],
    weaken: ["Weaken", "[Ww]eaken(?:ed|s)?", "It hits for that much less this round. Stacks."],
    mark: ["Mark", "[Mm]ark(?:ed|s)?", "Every hit on it does that much more this round."],
    seal: ["Seal", "seals?|sealed", "Selma's wax. Stacks until she breaks it."],
    pressure: ["Pressure", "[Pp]ressure", "Builds up until it's spent, or the fight ends."],
    spines: ["Spines", "[Ss]pines", "Whoever hits the spines takes that much damage."],
    thirst: ["Thirst", "[Tt]hirst", "Adds to its attacks, and goes up each round you don't hurt it."],
    wound: ["Wound", "wounds?|[Ww]ounded", "2 less health until it heals, at supper or in some story rooms. Comes from losing 6 or more in one round."],
    root: ["Root", "[Rr]ooted|[Rr]oots?", "Stuck in place for a round."],
    push: ["Push", "[Pp]ush(?:ed|es)?", "Moves an enemy or an ally back. Enemies attack differently from each place."],
    pull: ["Pull", "[Pp]ull(?:ed|s)?", "Moves an enemy or an ally forward. Enemies attack differently from each place."],
    turn: ["Turned", "[Tt]urned", "It hits its own side this round."],
    cask: ["Cask", "[Cc]asks?", "What a finished enemy leaves behind. It holds its place until someone breaks it."],
    free: ["Free", "Free|free", "Doesn't use up a turn."],
    rest: ["Rests", "[Rr]ests?(?= \\d| 1)|[Nn]ever rests?", "How many rounds before you can use it again."],
    effect: ["Effect", "effects?", "A mark, a seal, poison, thirst, guard, weaken, or an attack you've moved or turned."],
    fragile: ["Fragile", "[Ff]ragile", "Breaks at the end of this cellar."],
    cursed: ["Cursed", "[Cc]ursed", "Once it's on, it can't come off until that animal falls."],
    cork: ["Corks", "[Cc]orks?", "Moritz trades them for crates between runs."]
  };
  const keys = Object.keys(T), ALL = new RegExp("\\b(?:" + keys.map(k => `(${T[k][1]})`).join("|") + ")(?![\\w-])", "g");
  /* names, buttons, pictures and anything somebody says stay as they are */
  const SKIP = ".letter,h1,h2,h3,svg,script,style,textarea,pre,summary,label,header,.kw,.btn,.tool,.menu,.watch,.hud,.hp,.pic,.fl,.tags,.move,.spot,.aims,.tile1,.toc,.crumb,.leaf,.says,.tale,.jobs,.bar,.sr,.stg,.duel .ring,.play2,.kwt,.themes,.coach,.corkc,.crates,.goal,#line1,#say,.tag2:not(.frail1):not(.curse),.knack,.does,.price,.turnb,.hintbox";
  const okB = b => b.closest(".plus,.perm,.pname") || b.closest(".txt");
  function tint(root) {
    if (!root || root.nodeType !== 1 && root.nodeType !== 9 || root.closest && root.closest(SKIP)) return;
    const W = document.createTreeWalker(root, 4), L = []; while (W.nextNode()) { const n = W.currentNode, p = n.parentElement; ALL.lastIndex = 0; if (!p || p.closest(SKIP) || !ALL.test(n.data)) continue; const b = p.closest("b"); if (b && !b.matches(".plus,.perm")) continue; L.push(n); }
    L.forEach(n => {
      const f = document.createDocumentFragment(), t = n.data; let at = 0; ALL.lastIndex = 0;
      for (const m of t.matchAll(ALL)) { const k = keys[m.slice(1).findIndex(Boolean)]; f.append(t.slice(at, m.index)); const e = document.createElement("i"); e.className = "kw k-" + k; e.dataset.kw = k; e.textContent = m[0]; f.append(e); at = m.index + m[0].length; }
      f.append(t.slice(at)); const p = n.parentElement; n.replaceWith(f); if (p && !p.closest("button")) p.querySelectorAll(":scope > .kw").forEach(e => { e.tabIndex = 0; e.setAttribute("aria-describedby", "kwt"); });
    });
  }
  /* the small labels under an animal or an enemy, the crack over a place, and what a story choice gives. They keep their own look, but pointing at one explains it */
  const LABEL = ".tags > span,.spot .mo,.one1,.fxs > .bit", keyOf = e => { const t = [e.textContent].concat([...e.querySelectorAll("[aria-label]")].map(x => x.getAttribute("aria-label"))).join(" "); ALL.lastIndex = 0; const m = ALL.exec(t); ALL.lastIndex = 0; return m ? keys[m.slice(1).findIndex(Boolean)] : ""; };
  /* things and bottles: ui.js fills in what to say about one, as [name, what it does] */
  const OWN = "[data-it],[data-thing],[data-worn],[data-chip],[data-wine],[data-lie],[data-about]", ask = { about: null }, ownOf = e => { const o = e.target && e.target.closest ? e.target.closest(OWN) : null, x = o && ask.about && ask.about(o); return x ? [o, x] : null; };
  const spotOf = e => { const r = e.getBoundingClientRect(), worn = !!e.closest(".worn"), c = (worn || e.closest(".tags")) && e.closest(".who"), b = c && c.querySelector(".hp"); return { left: r.left, width: r.width, top: r.top, bottom: worn && c ? c.getBoundingClientRect().bottom : r.bottom, bar: b ? b.getBoundingClientRect().top : 0, foe: !!c && c.dataset.f !== undefined }; };
  let tip = null, on = null;
  const hide = () => { if (tip) tip.hidden = true; on = null; };
  function show(e, key, box1, own) {
    key = key || e.dataset.kw; if (on === e) return; if (!tip) { tip = document.createElement("div"); tip.id = "kwt"; tip.className = "kwt"; tip.setAttribute("role", "tooltip"); document.body.append(tip); }
    const d = T[key]; on = e; tip.innerHTML = own ? `<b>${own[0]}</b> ${own[1]}` : `<b class="k-${key}">${d[0]}</b> ${d[2]}`; tip.hidden = false;
    /* a label's line never covers a number: under an animal it goes below, or over the picture if there's no room. Under an enemy, what's coming is just below, so it goes over the picture */
    const r = box1 || spotOf(e), w = tip.offsetWidth, h = tip.offsetHeight, room = r.bottom + h + 12 < innerHeight, up = r.bar || own ? r.foe || !room : r.top > h + 14; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + "px"; tip.style.top = Math.max(4, up ? (r.bar || r.top) - h - 8 : r.bottom + 8) + "px";
  }
  function start() {
    const at = e => e.target && e.target.closest ? e.target.closest(".kw") : null; tint(document.body);
    new MutationObserver(L => { const S = new Set(); L.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.matches(".kw,.kwt")) S.add(n); else if (n.nodeType === 3 && n.parentElement) S.add(n.parentElement); })); S.forEach(n => n.isConnected && tint(n)); if (on && !on.isConnected) hide(); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener("pointerover", e => { if (e.pointerType !== "mouse") return; const k = at(e), l = !k && e.target.closest && e.target.closest(LABEL), w = l && keyOf(l), o = !k && !w && ownOf(e); if (k) show(k); else if (w) show(l, w); else if (o) show(o[0], "", 0, o[1]); else if (on) hide(); });
    /* the question mark by a heading explains it when tapped, and leaves the heading as it was */
    const mark1 = e => { const a = e.target.closest && e.target.closest("[data-about]"), o = a && ownOf(e); if (!o) return; e.preventDefault(); e.stopPropagation(); if (on === a && e.type === "click" && !tip.hidden && !e.detail) return; on = null; show(a, "", 0, o[1]); };
    document.addEventListener("click", mark1, true); document.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") mark1(e); }, true);
    /* with a finger, a tap on "wounded" still picks the animal, and the line comes up as well */
    document.addEventListener("click", e => { const l = e.target.closest && e.target.closest(".tags > span"); if (!l || keyOf(l) !== "wound") return; const r = spotOf(l); setTimeout(() => { on = null; show(document.body, "wound", r); }, 0); }, true);
    /* a tag such as Fragile sits on a button people pick things with, so a tap on the tag itself explains it and picks nothing */
    document.addEventListener("click", e => { const k = at(e); if (!k || !k.closest(".tag2") || !k.closest("button")) return; e.stopPropagation(); e.preventDefault(); on = null; show(k); }, true);
    /* a tap on a word that isn't on a button shows its line. On a button the tap belongs to the button */
    document.addEventListener("click", e => { const k = at(e); if (k && !k.closest("button")) { on = null; show(k); } else if (on) hide(); });
    document.addEventListener("focusin", e => { const k = at(e), o = !k && ownOf(e); if (k) show(k); else if (o && o[0].matches(":focus-visible")) show(o[0], "", 0, o[1]); else if (!o && on) hide(); }); document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); }); addEventListener("scroll", hide, { passive: true, capture: true });
  }
  return { T, tint, start, ask, line: k => T[k][2] };
})();
if (typeof module !== "undefined") module.exports = WORDS;
