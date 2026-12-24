/* The subway: which trains stop where, when the next one comes, what planned work cuts off, and the quickest way anywhere. */
(function (r) {
const D = r.NETDATA || require("./netdata.js"), S = D.ST, C = {}; for (const i in S) { const [n, c, y, x] = S[i]; (C[c] = C[c] || { id: c, st: [], n, x: 0, y: 0 }).st.push(+i); } for (const c in C) { const a = C[c]; a.x = a.st.reduce((t, i) => t + S[i][3], 0) / a.st.length; a.y = a.st.reduce((t, i) => t + S[i][2], 0) / a.st.length; a.dirs = []; }
const L = D.LN.map(([ln, to, st, mn, first, every], i) => ({ i, ln, to, st, mn, first, every, cx: st.map(k => S[k][1]) })); L.forEach(l => l.cx.forEach((c, k) => { if (k < l.cx.length - 1) C[c].dirs.push([l.i, k]); }));
C[611].n = "Times Sq-42 St"; C[602].n = "14 St-Union Sq"; C[614].n = "59 St-Columbus Circle"; C[616].n = "Jackson Hts-Roosevelt Av"; C[617].n = "Atlantic Av-Barclays Ctr"; C[636].n = "Jay St-MetroTech"; C[607].n = "34 St-Herald Sq"; C[610].n = "Grand Central-42 St"; C[628].n = "Fulton St"; C[624].n = "Chambers St-WTC"; C[623].n = "Canal St"; C[601].n = "14 St/6 Av"; C[618].n = "14 St/8 Av"; C[619].n = "Broadway-Lafayette St"; C[609].n = "42 St-Bryant Pk"; C[606].n = "Court Sq"; C[613].n = "Lexington Av/59 St"; C[612].n = "Lexington Av/53 St";
const letters = c => [...new Set(C[c].st.flatMap(i => L.filter(l => l.st.includes(i)).map(l => l.ln)))].sort();
/* the first train from the start of line l that reaches stop k at or after t; answers when it left the first stop */
function start(l, k, t) { const w = t - l.mn[k]; for (const f of l.first) if (f >= w) return f; return l.every + Math.max(0, Math.ceil((w - l.every) / 20)) * 20; }
/* where planned work cuts line l: [first closed stop, last closed stop, from when] */
const cuts = (l, work) => work.filter(w => w.ln === l.ln).map(w => { const a = l.cx.indexOf(w.a), b = l.cx.indexOf(w.b); return a < 0 || b < 0 ? null : [Math.min(a, b), Math.max(a, b), w.from, w]; }).filter(Boolean);
/* the next train you can get on at stop k: when it comes and how far it goes. null if there isn't one tonight */
function next(l, k, t, work) {
  let end = l.cx.length - 1, cut = null; const z = start(l, k, t); for (const c of cuts(l, work)) { if (k < c[1] && z + l.mn[c[0]] >= c[2]) { if (k >= c[0]) return null; if (c[0] < end) { end = c[0]; cut = c[3]; } } } if (end <= k) return null; return { z, dep: z + l.mn[k], end, cut };
}
/* the shuttle bus over a closed stretch: every 10 minutes, and slower than the train */
function bus(l, k, t, work) { for (const c of cuts(l, work)) if (k >= c[0] && k < c[1] && (t >= c[2] - 5 || start(l, k, t) + l.mn[c[0]] >= c[2])) { const dep = Math.ceil((Math.max(t, c[2] - 5) + 2) / 10) * 10; return { dep, end: c[1], w: c[3], at: j => dep + 4 + Math.round((l.mn[j] - l.mn[k]) * 1.9) }; } return null; }
/* everything leaving complex c after t */
function board(c, t, work) {
  const o = []; for (const [i, k] of C[c].dirs) { const l = L[i], n = next(l, k, t, work); if (n) o.push({ key: "t" + i, i, k, ln: l.ln, to: n.cut ? S[l.st[n.end]][0] : l.to, dep: n.dep, stops: l.cx.slice(k + 1, n.end + 1).map((x, j) => ({ c: x, st: l.st[k + 1 + j], n: S[l.st[k + 1 + j]][0], at: n.z + l.mn[k + 1 + j] })), cut: n.cut }); const b = bus(l, k, t, work); if (b) o.push({ key: "b" + i, i, k, ln: l.ln, bus: 1, to: S[l.st[b.end]][0], dep: b.dep, stops: l.cx.slice(k + 1, b.end + 1).map((x, j) => ({ c: x, st: l.st[k + 1 + j], n: S[l.st[k + 1 + j]][0], at: b.at(k + 1 + j) })) }); } return o;
}
const WALK = 2;
/* earliest arrival everywhere from complex c at time t. Fewest changes wins a tie. */
function reach(c, t, work, walk) {
  const T = { [c]: t }, H = { [c]: 0 }, P = {}, done = new Set(), q = [[t, c]]; while (q.length) { let m = 0; for (let i = 1; i < q.length; i++) if (q[i][0] < q[m][0]) m = i; const [u, x] = q[m]; q[m] = q[q.length - 1]; q.pop(); if (done.has(x)) continue; done.add(x);
    const w = u + (x === c ? walk || 0 : WALK); for (const [i, k] of C[x].dirs) { const l = L[i]; const same = P[x] && P[x].i === i && !P[x].bus, n = same ? null : next(l, k, w, work), b = bus(l, k, w, work); for (const [y, at] of [[n, j => n.z + l.mn[j]], [b, b && b.at]]) if (y) for (let j = k + 1; j <= y.end; j++) { const z = l.cx[j], a = at(j); if (T[z] === undefined || a < T[z] || (a === T[z] && H[x] + 1 < H[z])) { if (done.has(z)) continue; T[z] = a; H[z] = H[x] + 1; P[z] = { from: x, i, k, j, dep: y.dep, at: a, bus: y === b ? 1 : 0, key: (y === b ? "b" : "t") + i }; q.push([a, z]); } } } }
  return { T, P };
}
function route(R, c, d) { const a = []; let x = d; while (x !== c) { const p = R.P[x]; if (!p) return null; const l = L[p.i]; a.unshift({ ...p, to: x, ln: l.ln, toward: l.to, stn: l.st[p.j], n: S[l.st[p.j]][0], stops: p.j - p.k }); x = p.from; } return a; }
r.NET = { S, C, L, board, reach, route, letters, name: c => C[c].n, WALK }; if (typeof module !== "undefined") module.exports = r.NET;
})(typeof window !== "undefined" ? window : globalThis);
