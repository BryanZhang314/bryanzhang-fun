/* Every sound is made here with the browser's own synthesizer, so there are no files to load. SND.play(name) */
var SND = (() => {
  const KEY = "angels-share-sound"; let ctx = null, out = null, noise = null, on = true; try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}
  function wake() {
    if (ctx || typeof window === "undefined") return ctx; const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    try { ctx = new C(); out = ctx.createGain(); out.gain.value = 1.6; const lim = ctx.createDynamicsCompressor(); out.connect(lim); lim.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch (e) { ctx = null; } return ctx;
  }
  let amp = 1; /* how loud the next sound is, so a small hit stays small */
  const env = (t, v, a, d) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * amp, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(out); return g; };
  /* a note: from one pitch to another, in seconds after now */
  const tone = (f, to, d, v, type, at, a) => { const t = ctx.currentTime + (at || 0), o = ctx.createOscillator(); o.type = type || "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to || f), t + d); o.connect(env(t, v, a || .004, d)); o.start(t); o.stop(t + d + .1); };
  /* a puff of noise through a filter */
  const puff = (f, to, d, v, q, at, kind, a) => { const t = ctx.currentTime + (at || 0), n = ctx.createBufferSource(), b = ctx.createBiquadFilter(); n.buffer = noise; n.loop = true; b.type = kind || "bandpass"; b.Q.value = q || 1; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to || f), t + d); n.connect(b); b.connect(env(t, v, a || .003, d)); n.start(t, Math.random() * .5); n.stop(t + d + .1); };
  const pluck = (f, at, v, d) => { tone(f, f, d || .9, v || .16, "triangle", at); tone(f * 2, f * 2, (d || .9) * .5, (v || .16) * .35, "sine", at); };
  const N = {
    tap: () => { tone(420, 300, .05, .1, "triangle"); puff(1800, 1200, .025, .08, 2); },
    swap: () => { puff(700, 1500, .14, .14, 1.2); tone(190, 240, .08, .1, "triangle", .05); },
    page: () => { puff(900, 3200, .24, .13, .7, 0, "bandpass", .05); puff(2600, 1400, .1, .07, .8, .2); },
    hit: () => { tone(170, 62, .16, .5); puff(900, 240, .1, .34, .8); },
    big: () => { tone(130, 42, .32, .62); puff(700, 120, .22, .42, .7); puff(2600, 900, .08, .16, 1, .01); },
    hurt: () => { tone(240, 96, .2, .3, "sawtooth"); puff(500, 180, .12, .3, .9); },
    guard: () => { tone(330, 300, .1, .22, "triangle"); puff(420, 300, .09, .34, 3); tone(660, 640, .06, .08, "sine", .01); },
    ward: () => { tone(294, 294, .22, .12, "triangle", 0, .02); tone(440, 440, .26, .1, "triangle", .06, .02); },
    fire: () => { puff(500, 1800, .3, .22, .8, 0, "bandpass", .04); puff(3200, 900, .22, .1, .7, .08); },
    glass: () => { [2100, 2790, 3340, 4180].forEach((f, i) => tone(f, f * .985, .35 - i * .05, .05, "sine", i * .012)); puff(5200, 3600, .1, .1, 1, 0, "highpass"); },
    heal: () => { pluck(392, 0, .1, .4); pluck(523, .07, .1, .5); },
    push: () => { puff(240, 130, .26, .4, 1.4, 0, "lowpass", .02); tone(92, 70, .22, .24, "triangle", .02); },
    fall: () => { tone(150, 48, .4, .42, "triangle"); [0, .09, .16, .21].forEach((t, i) => puff(620 - i * 90, 280, .06, .3 - i * .05, 2.4, t)); },
    dread: () => { tone(208, 155, .5, .12, "sine", 0, .06); tone(220, 160, .5, .1, "sine", 0, .06); },
    dark: () => { puff(1500, 200, .5, .2, .8, 0, "bandpass", .02); tone(110, 65, .8, .2, "sine", .1, .1); },
    coin: () => { [1568, 2093].forEach((f, i) => tone(f, f, .22, .09, "square", i * .07)); },
    cork: () => { tone(260, 900, .06, .34, "sine"); puff(1400, 700, .05, .3, 2, .04); puff(3800, 5200, .4, .05, .6, .09, "highpass", .05); },
    learn: () => { [392, 494, 587, 784].forEach((f, i) => pluck(f, i * .08, .11, .6)); },
    boss: () => { [0, .34].forEach(t => { tone(82, 78, .9, .4, "triangle", t, .01); tone(123, 117, .8, .16, "triangle", t, .01); }); puff(180, 90, .9, .25, .8, 0, "lowpass", .1); },
    half: () => { tone(98, 185, .5, .24, "sawtooth", 0, .1); puff(300, 1600, .5, .22, .8, 0, "bandpass", .2); },
    won: () => { [[294, 0], [370, .16], [440, .32], [587, .5], [440, .5], [740, .72], [587, .72]].forEach(([f, t]) => pluck(f, t, .15, 1.3)); },
    lost: () => { [[294, 0], [262, .28], [233, .56], [196, .9]].forEach(([f, t]) => pluck(f, t, .15, 1.4)); }
  };
  /* ---------- what each animal says when you tap it. The voices are in cries.js. Each is worked out once and kept, and comes out a little higher or lower every time */
  const cries = {}, cry = id => { if (!cries[id]) { const a = CRIES.make(id, ctx.sampleRate), b = ctx.createBuffer(1, a.length, ctx.sampleRate); b.getChannelData(0).set(a); cries[id] = b; } const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = cries[id]; n.playbackRate.value = .96 + Math.random() * .09; g.gain.value = .62; n.connect(g); g.connect(out); n.start(); };
  /* ---------- the music. Plucked strings and a music box, worked out note by note while you play ----------
     Each tune is eight bars, A then B. In a bar every character is half a beat: a digit is a step of the scale (z and y are below the first, a and b above 9),
     - holds the note and . is a rest. chords are steps of the scale too */
  const S1 = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 11], phryg: [0, 1, 4, 5, 7, 8, 10], magyar: [0, 2, 3, 6, 7, 8, 11], dorian: [0, 2, 3, 5, 7, 9, 10] };
  const TUNES = {
    title:    { key: 57, scale: "minor", bpm: 92, chords: "0034403404403440", bars: ["4-5-4-", "2-----", "3-4-3-", "1-----", "4-3-1-", "2-1-0-", "3-1-z-", "0-----", "7-6-5-", "4-----", "5-4-3-", "4-----", "7-5-3-", "2-3-4-", "3-1-z-", "0-----"] },
    germany:  { key: 55, scale: "major", bpm: 104, chords: "0044440033004400", bars: ["4-2-4-", "7---4-", "3-1-3-", "6-----", "4-6-8-", "6-4-3-", "2-4-3-", "2-----", "5-7-5-", "3-----", "4-7-4-", "2-----", "1-3-4-", "6-4-1-", "2-1-0-", "0-----"] },
    france:   { key: 57, scale: "minor", bpm: 126, chords: "0044440033004400", bars: ["4-5-4-", "2---0-", "1-4-6-", "4-----", "6-8-6-", "4-3-1-", "2-4-3-", "2-----", "7-9-7-", "5---3-", "4-7-4-", "2-----", "3-4-6-", "8-6-4-", "7-4-2-", "0-----"] },
    italy:    { key: 52, scale: "minor", bpm: 150, chords: "0034034003440340", bars: ["0-24-7", "7-64-2", "3-57-5", "4---1-", "2-42-0", "3-53-1", "4-64-1", "0-----", "7-97-4", "5-75-3", "4-64-1", "4---..", "7-54-2", "5-31-3", "4-6-1-", "0-----"] },
    spain:    { key: 52, scale: "phryg", bpm: 112, chords: "0010011032101010", bars: ["4-4545", "4---2-", "1-1212", "0-----", "2-4-7-", "8-7-5-", "5-4-1-", "0-----", "9-8-7-", "8-7-5-", "5-4-2-", "1-----", "4-5-4-", "1-2-1-", "0-1-0-", "0-----"] },
    portugal: { key: 50, scale: "minor", bpm: 76, chords: "0044440033004400", bars: ["..4-7-6-", "7---4---", "..6-5-4-", "3---1---", "..3-4-6-", "8-6-4-3-", "..2-4-3-", "2-------", "..5-7-9-", "8---7---", "..7-6-5-", "4-------", "..4-3-1-", "6---4---", "..3-1-z-", "0-------"] },
    hungary:  { key: 55, scale: "magyar", bpm: 116, chords: "0044044033440440", bars: ["0-2-4-4-", "5-4-3-4-", "6-4-3-1-", "4---4---", "7-6-5-4-", "3-4-3-1-", "2-1-0-z-", "0---0---", "7-9-8-7-", "5-7-5-3-", "4-6-8-6-", "4---4---", "7-6-5-4-", "3-5-4-3-", "2-1-z-1-", "0---0---"] },
    georgia:  { key: 50, scale: "dorian", bpm: 66, chords: "0066006600336600", bars: ["4---4-3-", "4---7---", "6---5-4-", "3-------", "4---4-5-", "7---8---", "6-5-3-1-", "2-------", "7---9-8-", "7-------", "5---7-5-", "3-------", "3---4-3-", "1---2-1-", "0---z---", "0-------"] }
  };
  const MKEY = "angels-share-music"; let tune = true, want = null, cur = null, bar = 0, next = 0, timer = 0, room = null, veil = null; try { tune = localStorage.getItem(MKEY) !== "off"; } catch (e) {}
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), strings = {};
  /* a plucked string: a burst of noise going round a short loop, losing its edge each time */
  function string(m) {
    if (strings[m]) return strings[m]; const R = 22050, N = Math.round(R / hz(m)), L = Math.floor(R * 2.2), b = ctx.createBuffer(1, L, R), d = b.getChannelData(0), ring = new Float32Array(N); let q = 0, sd = m * 7919 + 1;
    for (let i = 0; i < N; i++) { sd = (sd * 16807) % 2147483647; q = q * .55 + (sd / 1073741823.5 - 1) * .45; ring[i] = q; } let mean = 0; ring.forEach(v => { mean += v / N; }); for (let i = 0; i < N; i++) ring[i] -= mean;
    for (let i = 0, k = 0; i < L; i++, k = (k + 1) % N) { d[i] = ring[k] * Math.min(1, (L - i) / 2000); ring[k] = .4985 * (ring[k] + ring[(k + 1) % N]); } return strings[m] = { b, rate: hz(m) * N / R };
  }
  const guitar = (m, t, v) => { const x = string(m), n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = x.b; n.playbackRate.value = x.rate; g.gain.value = v * 1.5; n.connect(g); g.connect(veil); n.start(t); };
  const chime = (m, t, v) => [[1, 1, 1.5], [3.01, .22, .5], [5.4, .08, .2]].forEach(([k, a, d]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(m) * k; g.gain.setValueAtTime(v * a, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(veil); o.start(t); o.stop(t + d); });
  const choir = (m, t, d, v) => [-5, 5].forEach(c => { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = "triangle"; o.frequency.value = hz(m); o.detune.value = c; f.type = "lowpass"; f.frequency.value = 700; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + d * .4); g.gain.linearRampToValueAtTime(.0001, t + d * 1.15); o.connect(f); f.connect(g); g.connect(veil); o.start(t); o.stop(t + d * 1.2); });
  const knock = (t, f, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .5, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g); g.connect(veil); o.start(t); o.stop(t + .2); };
  /* the key and chord being played right now, so a hit can land in tune with the music. With the music off it still uses the country's key */
  let chordNow = 0, heat = 0; const inKey = k => { const w = cur || want || { k: "title" }, T = TUNES[w.k], S = S1[T.scale], o = Math.floor(k / 7); return hz(T.key + (w.how === "angel" ? -5 : 0) + S[((k % 7) + 7) % 7] + 12 * o); }, RISE = [0, 2, 4, 7, 9, 11, 14, 16];
  /* one bar, starting at t. Returns how long it is */
  function play1(T, how, n, t) {
    const S = S1[T.scale], drop = how === "angel" ? -5 : 0, note = k => { const o = Math.floor(k / 7); return T.key + drop + S[((k % 7) + 7) % 7] + 12 * o; }, i = n % 16, turn = Math.floor(n / 16), B = T.bars[i], c = +T.chords[i], steps = B.length, half = 30 / (T.bpm * (how === "fight" ? 1.22 : how === "angel" ? 1.1 : 1)), len = steps * half, soft = how === "calm"; chordNow = c;
    guitar(note(c) - 12, t, .34); const up = [2, 4, 7, 4, 2, 4, 7], low = steps === 6 ? [2, 4] : [2, 4, 6];
    if (soft) low.forEach((x, q) => { guitar(note(c + 2), t + x * half, .13); guitar(note(c + 4), t + x * half + .012, .13); }); else for (let x = 1; x < steps; x++) guitar(note(c + up[(x - 1) % 7]), t + x * half, x % 2 ? .13 : .17);
    if (!soft) { knock(t, how === "angel" ? 74 : 110, .4); for (let x = 2; x < steps; x += 2) knock(t + x * half, how === "angel" ? 150 : 240, .1); if (how === "angel" && steps > 4) knock(t + (steps - 1) * half, 74, .22); }
    /* the fight gets fuller as it heats up: drums between the beats, then the music box and low strings on top */
    if (!soft && heat > 0) for (let x = 1; x < steps; x += 2) knock(t + x * half, 330, .09);
    if (!soft && heat > 1) { guitar(note(c) - 12, t + 2 * half, .24); if (steps > 4) guitar(note(c) - 12, t + 4 * half, .24); for (let x = 0; x < steps; x++) { const z = B[x]; if (z === "-" || z === ".") continue; chime(note(z === "z" ? -1 : z === "y" ? -2 : parseInt(z, 36)) + 24, t + x * half, .035); } }
    if (how === "angel") [0, 2, 4].forEach(x => choir(note(c + x), t, len, .035));
    /* the tune: guitar the first time round, music box the second, and in a fight only every other time so it doesn't wear */
    if (soft || turn % 2 === 0 || i > 7) for (let x = 0; x < steps; x++) { const z = B[x]; if (z === "-" || z === ".") continue; const k = z === "z" ? -1 : z === "y" ? -2 : parseInt(z, 36), m = note(k) + 12; if (soft && turn % 2) chime(m + 12, t + x * half, .075); else guitar(m, t + x * half + .004, .3); if (how === "angel" && x === 0) chime(m + 12, t, .05); }
    return len;
  }
  function tick() {
    if (!ctx || !cur) return; if (typeof document !== "undefined" && document.hidden) { next = 0; return; } const now = ctx.currentTime; if (!next || next < now - .5) next = now + .08;
    while (next < now + .5) { try { next += play1(TUNES[cur.k], cur.how, bar++, next); } catch (e) { next = now + 5; } }
  }
  function begin() {
    if (!wake() || !want || !tune) return; if (ctx.state === "suspended") ctx.resume();
    if (!room) { room = ctx.createGain(); room.gain.value = 0; room.connect(ctx.destination); }
    const same = cur && cur.k === want.k && cur.how === want.how, t = ctx.currentTime;
    if (!same) {
      /* the old tune fades out on its own path while the new one starts */
      const old = room; if (cur) { old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + .7); setTimeout(() => old.disconnect(), 3000); room = ctx.createGain(); room.connect(ctx.destination); }
      veil = ctx.createBiquadFilter(); veil.type = "lowpass"; veil.frequency.value = want.dim ? 750 : 7000; veil.connect(room); room.gain.setValueAtTime(0, t); room.gain.linearRampToValueAtTime(.34, t + 1.2);
      const land = cur && cur.k === want.k; cur = want; if (!land) bar = 0; else bar -= bar % 8; next = t + (land ? .15 : .6);
    } else if (veil) { cur = want; veil.frequency.cancelScheduledValues(t); veil.frequency.setTargetAtTime(want.dim ? 750 : 7000, t, .5); }
    if (!timer) timer = setInterval(tick, 120); tick();
  }
  function hush() { if (room && ctx) { room.gain.cancelScheduledValues(ctx.currentTime); room.gain.setTargetAtTime(0, ctx.currentTime, .15); } clearInterval(timer); timer = 0; cur = null; next = 0; }
  /* browsers only allow sound after a press, so the first one starts it */
  if (typeof document !== "undefined" && document.addEventListener) ["pointerup", "keydown"].forEach(e => document.addEventListener(e, () => { if (tune && want && !cur) begin(); }));
  return {
    get on() { return on; },
    get tune() { return tune; }, tunes: Object.keys(TUNES),
    setTune(v) { tune = !!v; try { localStorage.setItem(MKEY, tune ? "on" : "off"); } catch (e) {} if (tune) begin(); else hush(); },
    /* k: which tune, or null for silence. how: calm, fight or angel */
    music(k, how, dim) { want = k && TUNES[k] ? { k, how, dim: !!dim } : null; if (!want) return hush(); if (ctx) begin(); },
    /* for the tests: play some bars into any audio context */
    draft(c, k, how, bars) { ctx = c; veil = c.createGain(); veil.connect(c.destination); let t = .05; for (let i = 0; i < bars; i++) t += play1(TUNES[k], how, i, t); return t; }, names: Object.keys(N),
    set(v) { on = !!v; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} if (on) this.play("tap"); },
    /* 0, 1 or 2: how full the music is. It changes at the next bar */
    heat(v) { heat = v; }, get hot() { return heat; },
    play(k, a) { if (!on || !N[k] || !wake()) return; try { if (ctx.state === "suspended") ctx.resume(); amp = a || 1; N[k](); } catch (e) {} amp = 1; },
    /* the hits you land in a round climb the chord, one note each. i counts from 0 */
    note(i, a) { if (!on || !wake()) return; try { const f = inKey(chordNow + RISE[Math.min(i, RISE.length - 1)]) * 2; amp = a || 1; pluck(f, 0, .1, .7); if (i > 3) tone(f * 2, f * 2, .5, .025, "sine", .01); } catch (e) {} amp = 1; },
    /* a few notes together: spree when two or more are finished in a round, win at the end of a fight, rare for a rare find */
    phrase(k) { const P = { spree: [[4, 0], [7, .08], [9, .16]], win: [[0, 0], [4, .11], [7, .22], [9, .33], [14, .5]], rare: [[4, 0], [7, .12], [9, .24], [11, .4], [16, .62]], best: [[4, 0], [7, .12], [11, .26]] }[k]; if (!on || !P || !wake()) return; try { P.forEach(([d, t]) => { const f = inKey((k === "win" ? 0 : chordNow) + d); pluck(f * 2, t, k === "win" ? .13 : .1, k === "rare" ? 1.4 : 1); }); } catch (e) {} },
    call(id) { if (!on || !CRIES.ids.includes(id) || !wake()) return; try { if (ctx.state === "suspended") ctx.resume(); cry(id); } catch (e) {} }, callers: CRIES.ids,
    /* counting something up: n is how far along, 0 to 1 */
    count(n) { if (!on || !wake()) return; try { tone(880 * Math.pow(2, n * .75), 0, .05, .035, "triangle"); } catch (e) {} }
  };
})();
if (typeof module !== "undefined") module.exports = SND;
