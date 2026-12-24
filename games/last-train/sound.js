/* All the sound, made in code: no recordings and no samples. It starts from a tap, stops when the page is hidden, and has one switch. The door chime is our own two notes, not a recording of the MTA's. */
(function (root) {
const KEY = "lasttrain-sound", AC = root.AudioContext || root.webkitAudioContext; let on = true, C = null, out, wet, low, bed = null, name = "", timer = 0, last = null;
try { on = localStorage.getItem(KEY) !== "off"; } catch (e) {}
const hz = n => 440 * Math.pow(2, (n - 69) / 12), rand = (a, b) => a + Math.random() * (b - a);
function start() {
  if (C || !AC) return; try { C = new AC(); } catch (e) { return; } const lim = C.createDynamicsCompressor(); lim.connect(C.destination); out = C.createGain(); out.gain.value = on ? .8 : 0; out.connect(lim); low = C.createGain(); low.connect(out);
  /* a small room, so nothing sounds like a phone menu */
  const n = C.sampleRate * 1.8, b = C.createBuffer(2, n, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } const v = C.createConvolver(); v.buffer = b; wet = C.createGain(); wet.gain.value = .28; wet.connect(v); v.connect(out);
}
/* one note: a soft electric piano by default */
function tone(t, n, len, vol, o = {}) { if (!C) return; const g = C.createGain(), f = C.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(o.cut || 1800, t); f.frequency.exponentialRampToValueAtTime(Math.max(200, (o.cut || 1800) * .35), t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.in || .012)); g.gain.exponentialRampToValueAtTime(.0001, t + len); (o.parts || [[1, 1, "triangle"], [2, .18, "sine"]]).forEach(([m, v, w]) => { const x = C.createOscillator(), y = C.createGain(); x.type = w; x.frequency.value = hz(n) * m; if (o.slide) x.frequency.linearRampToValueAtTime(hz(n + o.slide) * m, t + len); y.gain.value = v; x.connect(y); y.connect(f); x.start(t); x.stop(t + len + .05); }); f.connect(g); g.connect(o.to || out); if (!o.dry && wet) g.connect(wet); }
let hiss = null; const noise = () => { if (!hiss) { const n = C.sampleRate * 3; hiss = C.createBuffer(1, n, C.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; } const x = C.createBufferSource(); x.buffer = hiss; x.loop = true; return x; };
function puff(t, len, vol, freq, o = {}) { if (!C) return; const x = noise(), f = C.createBiquadFilter(), g = C.createGain(); f.type = o.type || "bandpass"; f.frequency.setValueAtTime(freq, t); if (o.to2) f.frequency.exponentialRampToValueAtTime(o.to2, t + len); f.Q.value = o.q || .8; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.in || .006)); g.gain.exponentialRampToValueAtTime(.0001, t + len); x.connect(f); f.connect(g); g.connect(o.to || out); if (o.wet) g.connect(wet); x.start(t, rand(0, 2)); x.stop(t + len + .05); }
/* a steady layer of filtered noise, slowly breathing */
function layer(to, type, freq, vol, wob, rate) { const x = noise(), f = C.createBiquadFilter(), g = C.createGain(), l = C.createOscillator(), d = C.createGain(); f.type = type; f.frequency.value = freq; g.gain.value = vol; l.frequency.value = rate || .1; d.gain.value = vol * (wob || 0); l.connect(d); d.connect(g.gain); x.connect(f); f.connect(g); g.connect(to); x.start(); l.start(); return [x, l]; }

/* ---------- places: a layer or two, and something that happens every so often ---------- */
/* the tune is four bars of the game's own, slowed down, muffled or cheered up to suit the room */
const TUNE = [[60, [64, 67, 71]], [57, [60, 64, 67]], [53, [57, 60, 64]], [55, [59, 62, 65]]], LINE = [76, 74, 71, 0, 72, 71, 67, 0, 69, 72, 71, 67, 67, 0, 62, 0];
const keys = (b, beat, o) => { const bar = Math.floor(b / 4) % 4, q = b % 4, t = C.currentTime + .06, [r, ch] = TUNE[bar]; if (q === 0) { tone(t, r - 12, beat * 3.6, o.v * 1.1, { to: b_.g, cut: o.cut || 700, in: .02 }); ch.forEach((n, i) => tone(t + i * (o.roll || .03), n + (o.up || 0), beat * 3.4, o.v * .5, { to: b_.g, cut: o.cut || 1200, in: .03 })); } const n = LINE[bar * 4 + q]; if (n && (!o.shy || Math.floor(b / 16) % 2)) tone(t + (o.lazy ? rand(0, .05) : 0), n + (o.up || 0), beat * 1.8, o.v * .85, { to: b_.g, cut: o.cut || 1700 }); if (o.kick) { if (q % 2 === 0) tone(t, 36, .22, o.v * 1.7, { to: b_.g, dry: 1, parts: [[1, 1, "sine"]], slide: -10 }); else puff(t, .09, o.v * .5, 1500, { to: b_.g }); } if (o.bells) tone(t + beat / 2, ch[(b * 2) % 3] + 24, .7, o.v * .22, { to: b_.g, cut: 5000, parts: [[1, 1, "sine"], [2.76, .3, "sine"]] }); };
let b_ = { g: null };
const SPOT = {
  title: { beat: .74, layers: g => layer(g, "lowpass", 180, .05, .4, .07), step: b => keys(b, .74, { v: .05, shy: 1, lazy: 1 }) },
  karaoke: { beat: .5, layers: g => layer(g, "bandpass", 480, .02, .5, .3), step: b => { keys(b, .5, { v: .055, cut: 900, kick: 1, roll: 0 }); if (Math.random() < .08) puff(C.currentTime + .05, .5, .02, 900, { q: 2, to: b_.g, wet: 1 }); } },
  party: { beat: .62, layers: g => layer(g, "bandpass", 420, .018, .5, .25), step: b => keys(b, .62, { v: .042, bells: 1, up: 0, cut: 1500 }) },
  roof: { beat: .54, layers: g => [...layer(g, "lowpass", 420, .05, .6, .09), ...layer(g, "bandpass", 900, .008, .7, .16)], step: b => { keys(b, .54, { v: .04, cut: 420, kick: 1, roll: 0 }); if (b_.sky && Math.random() < .3) { const t = C.currentTime + rand(0, .3); tone(t, 40, .8, .1, { to: b_.g, parts: [[1, 1, "sine"]], slide: -14 }); puff(t + .02, 1.1, .05, 2600, { to2: 500, to: b_.g, wet: 1 }); } } },
  sea: { beat: 1.4, layers: g => [...layer(g, "lowpass", 520, .085, .85, .11), ...layer(g, "highpass", 2600, .008, .9, .11)], step: b => { if (Math.random() < .16) { const t = C.currentTime + rand(0, .8); [0, .24, .46].slice(0, 1 + b % 3).forEach(d => tone(t + d, 86, .2, .012, { slide: -5, cut: 4200, to: b_.g })); } if (b > 6) keys(b, 1.4, { v: .03, shy: 1, lazy: 1, cut: 1100 }); } },
  station: { beat: 1.2, layers: g => [...layer(g, "lowpass", 130, .11, .25, .06), ...layer(g, "bandpass", 340, .008, .5, .12)], step: b => { if (Math.random() < .13) tone(C.currentTime + rand(0, .6), 88 + Math.floor(rand(0, 5)), .22, .012, { cut: 5000, slide: 3, to: b_.g, parts: [[1, 1, "sine"]] }); if (Math.random() < .05) puff(C.currentTime + .1, 5, .06, 120, { type: "lowpass", in: 2.2, to: b_.g }); } },
  train: { beat: 1.36, layers: g => [...layer(g, "lowpass", 150, .19, .22, .5), ...layer(g, "bandpass", 620, .012, .6, .21)], step: b => { const t = C.currentTime + .05; [0, .13].forEach(d => { puff(t + d, .06, .05, 240, { to: b_.g, q: 1.4 }); tone(t + d, 38, .08, .05, { dry: 1, to: b_.g, parts: [[1, 1, "sine"]] }); }); if (Math.random() < .05) tone(t + .5, 83, 1.3, .006, { cut: 6000, in: .4, slide: 1, to: b_.g, parts: [[1, 1, "sawtooth"]] }); } },
  dark: { beat: 4, layers: g => layer(g, "lowpass", 320, .022, .7, .08), step: () => {} },
  street: { beat: 1.6, layers: g => [...layer(g, "lowpass", 260, .045, .4, .05)], step: b => { if (b > 1) keys(b, 1.6, { v: .032, shy: 1, lazy: 1, cut: 1000 }); } },
  morning: { beat: .98, layers: g => layer(g, "lowpass", 300, .035, .4, .08), step: b => keys(b, .98, { v: .05, lazy: 1, cut: 1500 }) } };
function stop() { if (row) { row.g.gain.setTargetAtTime(0, C.currentTime, .1); row.n.forEach(x => { try { x.stop(C.currentTime + .6); } catch (e) {} }); row = null; } clearInterval(timer); if (bed) { const o = bed; o.g.gain.cancelScheduledValues(C.currentTime); o.g.gain.setTargetAtTime(0, C.currentTime, .35); setTimeout(() => { o.n.forEach(x => { try { x.stop(); } catch (e) {} }); o.g.disconnect(); }, 2200); } bed = null; name = ""; }
function go(k, sky) { if (!C || !SPOT[k]) return; if (k === name) { b_.sky = sky; return; } stop(); if (!on || document.hidden) return; const S = SPOT[k], g = C.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, C.currentTime, .6); g.connect(low); bed = { g, n: [].concat(S.layers(g)) }; b_ = { g, sky }; name = k; let b = 0; S.step(b++); timer = setInterval(() => { if (C.state === "running") S.step(b++); }, S.beat * 1000); }

/* ---------- a theme for each friend ----------
   All four are written over the same four chords, two beats each: C, A minor, F, G, and home to C. So any of them can play alone, and all of them fit together at the airport.
   The sad version is the same tune in the minor, slower and lower, and it stops before the end. Notes are [beat, note, length]. */
const BELL = [[1, 1, "sine"], [2.76, .22, "sine"], [5.4, .06, "sine"]], WOOD = [[1, 1, "sine"], [3.9, .22, "sine"]], REED = [[1, .5, "square"], [2, .16, "triangle"]], HOWL = [[1, 1, "triangle"], [2, .3, "sine"]];
const MOTIF = {
  /* chatty, always two at a time, and she can't leave it at goodnight */
  piper: { beat: .3, v: .058, down: 12, o: { parts: REED, cut: 2100 }, len: 1.1, n: [[0, 76, .4], [.5, 79, .4], [1, 76, .4], [1.5, 79, .4], [2, 81, .5], [3, 76, .4], [3.5, 72, .4], [4, 77, .4], [4.5, 81, .4], [5, 84, .7], [6, 83, .4], [6.5, 79, .4], [7, 83, .4], [7.5, 86, .4], [8, 84, .5], [9, 84, .4], [9.75, 84, .9]], cut: 12 },
  /* low and round, up and down like kneading */
  rocco: { beat: .36, v: .085, o: { parts: WOOD, cut: 1700 }, len: 1.5, n: [[0, 60, .8], [.67, 64, .4], [1, 67, .8], [2, 57, .8], [2.67, 60, .4], [3, 64, .8], [4, 53, .8], [4.67, 57, .4], [5, 60, .8], [6, 55, .8], [6.67, 59, .4], [7, 62, .8], [8, 60, 2.4]], cut: 11 },
  /* five even notes, one for each of you. When she gives up there are four */
  hazel: { beat: .27, v: .06, down: 12, o: { parts: BELL, cut: 5200 }, len: 1.6, n: [[0, 79, 2], [2, 81, 2], [4, 84, 2], [6, 83, 2], [8, 84, 4]], cut: 4 },
  /* one long howl. In the happy one something answers */
  cal: { beat: .46, v: .062, o: { parts: HOWL, cut: 1500, in: .12 }, len: 1.15, n: [[0, 60, 1.6, 4], [2, 64, 1.6], [4, 69, 2.6, 0], [6, 67, 1.2], [7, 71, .8], [8, 72, 1.6], [8.5, 76, 2, 0]], cut: 4 } };
const minor = n => n - ({ 4: 1, 9: 1, 11: 1 }[n % 12] || 0), CH = [[48, 64, 67], [45, 60, 64], [41, 60, 65], [43, 59, 62], [48, 60, 64]];
let voice = null;
/* everything else drops back while a theme plays */
const duck = d => { const t = C.currentTime; low.gain.cancelScheduledValues(t); low.gain.setTargetAtTime(.16, t, .12); low.gain.setTargetAtTime(1, t + d, .7); };
function sing(who, sad, o = {}) {
  if (!C || !on || C.state !== "running") return 0; const t = C.currentTime + .05 + (o.wait || 0), g = C.createGain(); if (voice) voice.gain.setTargetAtTime(0, C.currentTime, .08); g.gain.value = o.v || 1; g.connect(out); voice = g; let end = 0;
  const slow = Math.max(...who.map(f => MOTIF[f].beat)), pace = o.beat || (who.length > 1 ? .4 : 0);
  who.forEach(f => { const M = MOTIF[f], beat = (pace || M.beat) * (sad ? 1.65 : 1), N = o.few ? M.n.slice(0, o.few) : sad ? M.n.slice(0, M.cut) : M.n; N.forEach(([b, n, l, sl], i) => { const last = sad && i === N.length - 1, p = sad ? minor(n) - (M.down || 0) : n; tone(t + b * beat, p, Math.max(.28, l * beat * M.len) * (last ? 2.4 : 1), M.v * (sad ? .9 : 1) * (who.length > 1 ? .8 : 1), { ...M.o, cut: M.o.cut * (sad ? .6 : 1), slide: sl || (last && f === "cal" ? -3 : 0), to: g }); end = Math.max(end, (b + l) * beat); }); });
  const f = who[0], beat = (pace || MOTIF[f].beat) * (sad ? 1.65 : 1); if (!o.few) CH.forEach((c, i) => { if (sad && (i === 4 || i * 2 * beat > end)) return; c.forEach((n, k) => tone(t + i * 2 * beat + k * .02, sad ? minor(n) : n, beat * (i === 4 ? 4 : 2.3), k ? .02 : .034, { to: g, cut: sad ? 520 : 1000, in: .05 })); });
  duck(end + (o.wait || 0) + .4); return end;
}

/* ---------- lights out ----------
   The fuse goes and takes the party music with it. Cal sings, then Piper, too loud and a bit early, then Hazel. Then only Hazel. */
let dark = 0, heardLine = "";
const SONG = [[0, 67, 1], [1, 69, 1], [2, 72, 2], [4, 71, 1.4], [5.5, 69, .5], [6, 67, 2], [8, 69, 1], [9, 72, 1], [10, 76, 2.4], [12.5, 74, .5], [13, 72, 1], [14, 71, 1], [15, 72, 3.6]];
/* a voice: a buzz through the shape of a mouth, with a little wobble once the note's settled */
const MOUTH = { cal: [[420, 1, 7], [780, .5, 8], [2300, .07, 9]], piper: [[760, 1, 6], [1350, .6, 7], [2900, .22, 8]], hazel: [[520, 1, 6], [980, .45, 8], [2700, .1, 9]] };
function vox(who, t, n, len, vol, to, bend = 0) {
  const x = C.createOscillator(), y = C.createOscillator(), wob = C.createOscillator(), dep = C.createGain(), g = C.createGain(), f0 = hz(n) * Math.pow(2, bend / 1200); x.type = "sawtooth"; y.type = "triangle"; [x, y].forEach(o => { o.frequency.setValueAtTime(f0 * .965, t); o.frequency.exponentialRampToValueAtTime(f0, t + .09); dep.connect(o.detune); });
  wob.frequency.value = who === "piper" ? 6.2 : 5; dep.gain.setValueAtTime(0, t); dep.gain.linearRampToValueAtTime(who === "piper" ? 26 : 16, t + Math.min(len, .7)); wob.connect(dep); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .08); g.gain.setValueAtTime(vol, t + Math.max(.09, len - .14)); g.gain.linearRampToValueAtTime(.0001, t + len + .06);
  MOUTH[who].forEach(([f, v, q]) => { const b = C.createBiquadFilter(), a = C.createGain(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; a.gain.value = v; x.connect(b); b.connect(a); a.connect(g); }); const soft = C.createGain(); soft.gain.value = .22; y.connect(soft); soft.connect(g); g.connect(to); const far = C.createGain(); far.gain.value = who === "hazel" ? 1.6 : .8; g.connect(far); far.connect(wet); [x, y, wob].forEach(o => { o.start(t); o.stop(t + len + .1); });
}
const choir = () => { if (voice) voice.gain.setTargetAtTime(0, C.currentTime, .25); const g = C.createGain(); g.connect(out); voice = g; return g; };
function blackout() { const t = C.currentTime + .03, g = choir(), B = .62, a = t + 1.9; tone(t, 57, 1.1, .09, { slide: -26, cut: 1600, dry: 1, parts: [[1, .5, "sawtooth"], [1.5, .3, "square"]] }); puff(t, .05, .12, 2600, { q: 1.2 });
  SONG.forEach(([b, n, l]) => { vox("cal", a + b * B, n - 12, l * B, b < 8 ? .2 : .11, g); if (b >= 4) vox("piper", a + b * B - .07, n, l * B * .92, b < 8 ? .14 : .09, g, 22); if (b >= 8) vox("hazel", a + b * B, n, l * B, .14, g); }); return 1.9 + 19 * B; }
function solo() { const g = choir(), t = C.currentTime + .9, B = .8; SONG.forEach(([b, n, l]) => vox("hazel", t + b * B, n, l * B, .22, g)); return .9 + 19 * B; }
/* what the words on the screen say is happening */
function line(t) { if (t === heardLine) return; heardLine = t; const k = /blows the fuse/.test(t) ? 1 : /Everyone else stops to listen/.test(t) ? 2 : 0; if (!C || !on || C.state !== "running") { dark = k; return; } if (k) { dark = k; go("dark"); if (k === 1) blackout(); else solo(); } else if (dark) { dark = 0; if (voice) voice.gain.setTargetAtTime(0, C.currentTime, .5); puff(C.currentTime + .02, .05, .1, 2200, { q: 1.2 }); go(where(root.LTUI && root.LTUI.s)); } }

/* ---------- things that happen ---------- */
const FX = {
  tap: t => puff(t, .035, .05, 1900, { q: 1.5 }),
  /* bing bong, and the doors slide shut. A drop of a major third, like the real one, but played by our own code in the game's own key. Never a recording */
  doors: t => { [[0, 76, 1.2], [.46, 72, 1.8]].forEach(([d, n, l]) => { tone(t + d, n, l, .095, { cut: 3800, parts: [[1, 1, "sine"], [2, .16, "sine"]] }); tone(t + d, n + 24, .16, .03, { cut: 5200, parts: [[1, 1, "sine"]] }); }); puff(t + 1.05, .55, .07, 900, { to2: 240, in: .16 }); tone(t + 1.55, 38, .14, .09, { dry: 1, parts: [[1, 1, "sine"]] }); },
  home: t => [60, 64, 67, 72].forEach((n, i) => tone(t + i * .11, n, 1.1, .06)),
  buzz: t => [0, .16].forEach(d => tone(t + d, 45, .1, .05, { dry: 1, cut: 500, parts: [[1, 1, "square"]] })),
  know: t => [79, 86].forEach((n, i) => tone(t + i * .2, n, 2.4, .035, { cut: 5200, parts: [[1, 1, "sine"], [2.76, .22, "sine"]] })) };
const fx = (k, d) => { if (C && on && C.state === "running" && FX[k] && !(k === "doors" && C.currentTime - lastBong < 1.2)) { if (k === "doors") lastBong = C.currentTime; FX[k](C.currentTime + .02 + (d || 0)); } };
let lastBong = -9;
/* which place this is */
function where(s) {
  if (!s) { dark = 0; return "title"; } if (s.phase !== "intro" || s.night !== 2) dark = 0; if (dark) return "dark"; if (s.phase === "intro") return s.meet && (root.NITE.PAGES(s.night)[s.meet] === "go") ? "street" : { 1: "karaoke", 2: "party", 3: "roof", 4: "sea" }[s.night]; if (s.phase === "over" || s.phase === "end") return "morning"; const e = s.ev && s.ev.id;
  if (["doorstep", "bell", "rooftop", "bakery", "diner", "inside"].includes(e)) return "street"; if (e === "lastride" || e === "imin") return "morning"; if (["platform", "suitcase", "gate", "lategate", "pizza", "exit"].includes(e)) return "station"; return s.phase === "event" || s.phase === "leaving" ? "train" : "station";
}
const snap = s => s && { p: s.phase, r: s.rides, n: s.night, ev: s.ev ? s.ev.id : "", who: s.who, home: root.NITE.ALL.filter(f => s.fr[f].st === "home"), lost: root.NITE.ALL.filter(f => ["lost", "early"].includes(s.fr[f].st)) };
/* the noisy room when you meet Cal */
let row = null; const din = v => { if (!C || !on) return; if (!row && v > 0) { const g = C.createGain(); g.gain.value = 0; g.connect(out); row = { g, n: [...layer(g, "bandpass", 1900, .05, .5, 3.1), ...layer(g, "bandpass", 520, .09, .7, 1.7)] }; const x = C.createOscillator(), y = C.createGain(); x.frequency.value = 1480; y.gain.value = .02; x.connect(y); y.connect(g); x.start(); row.n.push(x); } if (row) { row.g.gain.setTargetAtTime(v, C.currentTime, .12); if (v <= 0) { const o = row; row = null; setTimeout(() => { o.n.forEach(x => { try { x.stop(); } catch (e) {} }); o.g.disconnect(); }, 900); } } };
root.SND = {
  fx, din, line, get place() { return name; }, _songs: { blackout: () => blackout(), solo: () => solo() },
  /* everything drops back for the lines that matter */
  hush(v) { if (bed && C) bed.g.gain.setTargetAtTime(v ? .3 : 1, C.currentTime, .5); },
  scene(s) { if (C) go(where(s), !!(s && s.night === 3 && (s.phase !== "intro" || s.meet > 2))); },
  /* one friend's theme, or several at once */
  theme(f, sad) { return MOTIF[f] ? sing([f], sad) : 0; }, together(who, sad) { return who.length ? sing(who.filter(f => MOTIF[f]), sad) : 0; },
  /* after each choice: the theme of whoever it was about, or else one small sound */
  heard(s, said, found, c) { const a = last, b = snap(s); last = b; if (!a || !b) return; if (b.p === "end" && a.p !== "end") { sing(root.NITE.ALL.filter(f => s.fr[f].bond > 0), 0, { wait: .4 }); return; } if (a.n !== b.n) return; const lost = b.lost.find(f => !a.lost.includes(f)), home = b.home.find(f => !a.home.includes(f));
    const ride = b.r > a.r; if (ride) fx("doors"); if (/gate$/.test(b.ev) && !/gate$/.test(a.ev)) sing(["hazel", ...root.NITE.ALL.filter(f => s.fr[f].st === "gate")], 0, { wait: .5 }); else if (lost) sing([lost], 1, { wait: ride ? 1.5 : 0 }); else if (c) sing([c.f], c.sad); else if (home) sing([home], 0); else if (b.p === "leaving" && (a.p !== "leaving" || a.who !== b.who)) sing([b.who], 1, { few: b.who === "hazel" ? 2 : 3, v: .7, wait: ride ? 1.6 : 0 }); else if (b.ev === "finale" && a.ev !== "finale") fx("doors"); else if (b.ev === "ping" || /\btexts?\b|\bwrites\b|phone buzzes/i.test(said || "")) fx("buzz", ride ? 1.7 : 0); if (found) fx("know", .5); },
  wake() { if (!on) return; start(); if (C && C.state !== "running") C.resume(); if (C && !name) go(where(root.LTUI && root.LTUI.s)); },
  set(v) { on = v; try { localStorage.setItem(KEY, on ? "on" : "off"); } catch (e) {} if (on) this.wake(); if (C) { out.gain.setTargetAtTime(on ? .8 : 0, C.currentTime, .08); if (!on) stop(); else go(where(root.LTUI && root.LTUI.s)); } },
  get on() { return on; } };
const b = document.getElementById("snd"), draw = () => { if (!b) return; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Sound is on" : "Sound is off"); b.title = on ? "Sound is on" : "Sound is off"; b.innerHTML = `<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"><path d="M4 10H8L14 5V21L8 16H4Z" fill="currentColor"/>${on ? '<path d="M18 9Q20.500 13 18 17M21 6Q25 13 21 20"/>' : '<path d="M18 10L24 16M24 10L18 16"/>'}</svg>`; };
if (b) b.onclick = e => { e.stopPropagation(); root.SND.set(!on); draw(); }; draw();
/* browsers only allow sound after a tap, so the first tap anywhere starts it */
document.addEventListener("click", e => { root.SND.wake(); if (e.target.closest && e.target.closest("button") && e.target.closest("button") !== b) fx("tap"); });
document.addEventListener("visibilitychange", () => { if (!C) return; if (document.hidden) { stop(); C.suspend(); } else if (on) { C.resume(); go(where(root.LTUI && root.LTUI.s)); } });
})(window);
