/* The animals' calls, worked out sample by sample: a throat that makes the pitch, a mouth that opens and closes round it, breath and rasp.
   CRIES.make(id, rate) gives the finished sound as numbers. Nothing here is a recording. */
var CRIES = (function () {
  "use strict";
  const PI2 = Math.PI * 2;
  /* a line through points [when 0..1, value], eased between them. A plain number stays put */
  const at = (L, x) => { if (typeof L === "number") return L; if (x <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (x <= L[i][0]) { const a = L[i - 1], b = L[i], u = (x - a[0]) / (b[0] - a[0] || 1), e = u * u * (3 - 2 * u); return a[1] + (b[1] - a[1]) * e; } return L[L.length - 1][1]; };
  function make(id, sr) {
    let seed = 7; for (const c of id) seed = seed * 31 + c.charCodeAt(0) | 0; const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296, noise = () => rnd() * 2 - 1;
    const parts = VOICE[id], len = Math.ceil(sr * (Math.max(...parts.map(p => p.t + p.d)) + .16)), out = new Float32Array(len);
    parts.forEach(p => {
      const n = Math.floor(p.d * sr), off = Math.floor(p.t * sr), F = p.mouth || [], st = F.map(() => [0, 0]), co = F.map(() => [0, 0, 0]); let ph = 0, jit = 0, drift = 0, last = 0, lp = 0, ring = 0, odd = 0;
      for (let i = 0; i < n; i++) {
        const x = i / n, s = i / sr; if (i % 220 === 0) { jit = noise(); drift = drift * .8 + noise() * .2; }
        let f = at(p.pitch || 0, x) * (1 + (p.shake || .006) * drift * 3); if (p.wob) f *= 1 + p.wob[1] * Math.sin(PI2 * p.wob[0] * s) * at(p.wob[3] || 1, x);
        ph += f / sr; if (ph >= 1) { ph -= 1; odd ^= 1; last = 1 + jit * (p.rasp || 0) * .5 - (odd ? (p.double || 0) : 0); ring = 1; }
        /* the throat: opens smoothly, snaps shut. The snap is what makes it bright */
        const o = p.open || .6; let g = 0; if (p.pitch) { g = ph < o ? Math.sin(Math.PI * ph / o) * .55 : ph < o + .055 ? -Math.sin(Math.PI * (ph - o) / .055) * 1.500 * (p.edge || 1) : 0; g *= last || 1; }
        ring *= .9993; const b = noise(); lp += (b - lp) * (p.dark || .6); let e = g + lp * at(p.breath || 0, x) * (p.pitch ? .35 + (ph < o ? .65 : 0) : 1);
        if (p.pulse) { /* separate little pops, as a frog's or a grunt's are */ const q = (s * at(p.pulse[0], x)) % 1; e *= Math.pow(Math.max(0, 1 - q), p.pulse[1]); }
        if (i % 24 === 0) F.forEach((m, k) => { const fr = Math.min(sr * .45, at(m[0], x)), r = Math.exp(-Math.PI * m[1] / sr), c = co[k]; c[1] = 2 * r * Math.cos(PI2 * fr / sr); c[2] = -r * r; c[0] = (1 - r) * at(m[2], x) * 2.200; });
        let y = F.length ? 0 : e; F.forEach((m, k) => { const c = co[k], z = st[k], v = c[0] * e + c[1] * z[0] + c[2] * z[1]; z[1] = z[0]; z[0] = v; y += v; });
        let a = at(p.loud, x); if (p.trem) a *= 1 - p.trem[1] * (.5 + .5 * Math.sin(PI2 * p.trem[0] * s)) * at(p.trem[2] || 1, x);
        out[off + i] += y * a * Math.min(1, i / (sr * .003)) * Math.min(1, (n - i) / (sr * .006));
      }
    });
    /* a small stone room, then every call to the same loudness, and nothing harsh at the very top */
    [[.013, .16], [.029, .11], [.047, .07]].forEach(([t, g]) => { const k = Math.floor(t * sr); for (let i = len - 1; i >= k; i--) out[i] += out[i - k] * g; });
    { let q = 0; for (let i = 0; i < len; i++) { const v = out[i]; out[i] = v + (v - q) * 1.400; q = v; } }
    let z = 0, w = Math.exp(-PI2 * 9000 / sr), dc = 0; for (let i = 0; i < len; i++) { z = out[i] * (1 - w) + z * w; dc += (z - dc) * .004; out[i] = z - dc; }
    let best = 0; const W = Math.floor(sr * .05); for (let i = 0; i + W < len; i += W >> 1) { let q = 0; for (let j = 0; j < W; j++) q += out[i + j] * out[i + j]; best = Math.max(best, Math.sqrt(q / W)); }
    const g = (LEVEL[id] || .2) / (best || 1); for (let i = 0; i < len; i++) out[i] = Math.tanh(out[i] * g * 1.200) / 1.200; return out;
  }
  const LEVEL = { hedger: .13, auditor: .15, turner: .17, cooper: .22, platy: .19 };
  const soft = [[0, 0], [.12, 1], [.7, .85], [1, 0]], hit = [[0, .5], [.06, 1], [.5, .75], [1, 0]];
  const VOICE = {
    /* a cub: lips shut, a low rolling hum, then the mouth comes open and shuts again */
    cooper: [{ t: 0, d: .74, pitch: [[0, 118], [.3, 150], [.55, 196], [1, 112]], shake: .02, rasp: .5, double: .28, open: .55, trem: [23, .55, [[0, 1], [.45, .8], [.65, .25], [1, .7]]], breath: [[0, .1], [.55, .25], [1, .3]], loud: [[0, 0], [.12, .7], [.5, 1], [.75, .8], [1, 0]],
      mouth: [[[[0, 260], [.4, 330], [.6, 640], [1, 340]], 90, 1.300], [[[0, 800], [.4, 860], [.6, 1080], [1, 820]], 130, [[0, .25], [.6, .9], [1, .3]]], [2300, 260, [[0, .05], [.6, .32], [1, .06]]]] }],
    /* a rattle of quick hard notes, a little uneven, falling at the end */
    auditor: [0, .078, .154, .228, .3, .384].map((t, i) => ({ t, d: .058, pitch: [[0, 1500 - i * 22], [.3, 1780 - i * 34], [1, 1180]], shake: .05, rasp: .9, open: .45, breath: 1.500, dark: .95, loud: [[0, .2], [.12, 1], [.45, .7], [1, 0]].map(q => [q[0], q[1] * (i === 2 || i === 3 ? 1 : .82)]), mouth: [[2250, 420, 1], [3400, 520, .8], [1500, 300, .5]] })),
    /* two yaps, the second a bit higher and happier */
    ratter: [0, .215].map((t, i) => ({ t, d: .135, pitch: [[0, 470], [.22, 1010 + i * 120], [.5, 930 + i * 100], [1, 430]], shake: .02, rasp: .3, open: .5, edge: 1.300, breath: [[0, .7], [.2, .25], [1, .5]], loud: [[0, .3], [.08, 1], [.45, .8], [1, 0]], mouth: [[[[0, 620], [.25, 1150], [1, 560]], 150, 1.200], [[[0, 1500], [.25, 2150], [1, 1400]], 190, .8], [3500, 320, .35]] })),
    /* m, then aaaa with the shiver a lamb has in its voice, then it trails off */
    nun: [{ t: 0, d: .86, pitch: [[0, 395], [.14, 470], [.45, 490], [.8, 440], [1, 370]], shake: .012, rasp: .25, wob: [9.200, .055, [[0, 0], [.2, 1], [1, .9]]], trem: [9.200, .62, [[0, 0], [.18, 1], [1, 1]]], open: .48, edge: 1.250, breath: [[0, .05], [.25, .2], [1, .35]], loud: [[0, 0], [.07, .4], [.17, 1], [.7, .9], [1, 0]],
      mouth: [[[[0, 300], [.1, 340], [.2, 880], [.8, 820], [1, 620]], 110, 1.200], [[[0, 1100], [.12, 1150], [.24, 1820], [1, 1650]], 160, [[0, .12], [.2, .95], [1, .7]]], [2850, 240, [[0, .03], [.22, .5], [1, .3]]]] }],
    /* a grunt through the nose, then oi-nk */
    somm: [{ t: 0, d: .17, pitch: [[0, 92], [1, 118]], shake: .06, rasp: .9, double: .35, open: .4, pulse: [44, 1.600], breath: 1.300, loud: soft, mouth: [[430, 130, 1.200], [1050, 200, .8], [2300, 300, .35]] },
      { t: .21, d: .27, pitch: [[0, 210], [.3, 330], [.62, 610], [.85, 540], [1, 300]], shake: .03, rasp: .5, double: .18, open: .5, breath: [[0, .6], [.5, .25], [1, .7]], loud: [[0, .3], [.2, 1], [.7, .95], [1, 0]], mouth: [[[[0, 470], [.35, 620], [.65, 420], [1, 300]], 110, 1.200], [[[0, 880], [.35, 1050], [.7, 2150], [1, 1900]], 170, .9], [3000, 280, [[0, .15], [.7, .5], [1, .1]]]] },
      { t: .56, d: .12, pitch: [[0, 100], [1, 84]], shake: .06, rasp: .9, double: .35, open: .4, pulse: [48, 1.600], breath: 1.200, loud: soft, mouth: [[400, 130, 1.100], [980, 200, .7]] }],
    /* sniffing, in and out, and one very small squeak */
    hedger: [0, .1, .19, .275, .355].map((t, i) => ({ t, d: i % 2 ? .06 : .078, breath: 1, dark: .98, loud: [[0, 0], [i % 2 ? .25 : .6, 1], [1, 0]], mouth: [[i % 2 ? [[0, 1500], [1, 1150]] : [[0, 1900], [1, 2700]], 480, 1], [i % 2 ? 3100 : 4300, 900, .55]] }))
      .concat([{ t: .47, d: .13, pitch: [[0, 1450], [.4, 2050], [1, 1750]], shake: .015, open: .7, edge: .5, breath: .12, loud: [[0, 0], [.2, .5], [.6, .42], [1, 0]], mouth: [[1900, 500, 1], [3700, 700, .3]] }]),
    /* arf, arf, ARF: a hard start, wide open, and the jaw snaps shut */
    sealer: [0, .25, .5].map((t, i) => ({ t, d: i === 2 ? .23 : .19, pitch: [[0, 255], [.2, 392 + i * 34], [.6, 365 + i * 30], [1, 235]], shake: .03, rasp: .75, double: .3, open: .46, edge: 1.300, trem: [58, .3], breath: [[0, .8], [.2, .35], [1, .8]], loud: [[0, .35], [.09, 1], [.6, .9], [.86, .35], [1, 0]].map(q => [q[0], q[1] * (.84 + i * .08)]),
      mouth: [[[[0, 430], [.2, 900], [.65, 840], [1, 380]], 130, 1.250], [[[0, 1050], [.22, 1420], [.7, 1350], [1, 900]], 170, 1], [2600, 280, [[0, .1], [.25, .5], [1, .08]]]] })),
    /* a quick soft chuckle that goes up and comes down again */
    thief: [0, .092, .18, .264, .35, .444].map((t, i) => { const h = [0, 60, 125, 150, 85, 10][i]; return { t, d: .062, pitch: [[0, 330 + h], [.45, 520 + h * 1.300], [1, 350 + h]], shake: .02, rasp: .2, open: .66, edge: .7, breath: [[0, .5], [.3, .12], [1, .3]], loud: [[0, 0], [.18, 1], [.55, .8], [1, 0]].map(q => [q[0], q[1] * [.7, .9, 1, 1, .85, .6][i]]), mouth: [[[[0, 380], [.5, 560], [1, 400]], 110, 1.300], [[[0, 1250], [.5, 1050], [1, 1350]], 160, .6], [2700, 300, .16]] }; }),
    /* rib: a row of pops. bit: a quicker row that jumps up */
    turner: [{ t: 0, d: .16, pitch: [[0, 172], [1, 186]], open: .5, pulse: [62, 1.900], breath: .15, loud: [[0, .2], [.25, .9], [.8, 1], [1, 0]], mouth: [[[[0, 690], [1, 800]], 70, 1.300], [[[0, 1750], [1, 1980]], 120, .75]] },
      { t: .185, d: .17, pitch: [[0, 205], [.5, 250], [1, 330]], open: .5, pulse: [[[0, 74], [1, 96]], 1.700], breath: .15, loud: [[0, .3], [.2, 1], [.75, .95], [1, 0]], mouth: [[[[0, 830], [.5, 1050], [1, 1500]], 80, 1.300], [[[0, 2050], [1, 2900]], 130, .8]] }],
    /* a small growl, like a puppy's, that ends as a question */
    platy: [{ t: 0, d: .42, pitch: [[0, 142], [.6, 165], [1, 190]], shake: .03, rasp: .5, double: .22, open: .5, trem: [27, .8], breath: .3, loud: [[0, 0], [.2, .8], [.8, 1], [1, .2]], mouth: [[[[0, 360], [1, 520]], 100, 1.200], [[[0, 1150], [1, 1500]], 150, .7], [2500, 260, .22]] },
      { t: .43, d: .15, pitch: [[0, 330], [.35, 520], [1, 820]], shake: .015, rasp: .2, open: .55, breath: .2, loud: [[0, .2], [.25, 1], [.7, .8], [1, 0]], mouth: [[[[0, 560], [1, 900]], 130, 1.100], [[[0, 1500], [1, 2200]], 180, .75], [3100, 300, .25]] }]
  };
  return { make, ids: Object.keys(VOICE) };
})();
if (typeof module !== "undefined") module.exports = CRIES;
