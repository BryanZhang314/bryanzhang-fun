const { JSDOM } = require("jsdom"), fs = require("fs"), D = require("path").join(__dirname, "..") + "/"; const AS = require(D + "engine.js"), B = require("./bots.js");
const html = fs.readFileSync(D + "index.html", "utf8").replace(/<script src=.*<\/script>/g, "").replace(/<link rel="stylesheet".*>/, "");
function go(st, out, w, h, theme, tab, click) {
  const dom = new JSDOM(html, { url: "https://example.test/" + (tab ? "#" + tab : ""), runScripts: "outside-only" }), win = dom.window, doc = win.document; win.matchMedia = () => ({ matches: true }); win.scrollTo = () => {};
  if (st) win.localStorage.setItem("angels-share-rough-v4", JSON.stringify({ s: st, undo: [] }));
  if (st) win.localStorage.setItem("angels-share-crew", JSON.stringify({ open: Object.keys(AS.PEOPLE) }));
  win.eval(["engine.js", "sprites.js", "looks.js", "wines.js", "notes.js", "cries.js", "sound.js", "bar.js", "talk.js", "puzzles.js", "words.js", "ui.js"].map(f => fs.readFileSync(D + f, "utf8")).join("\n"));
  if (theme) doc.documentElement.dataset.theme = theme; (st ? ['#keep'] : []).concat(click || []).forEach(q => { const e = doc.querySelector(q); if (e) e.click(); else console.log(out, "no", q); });
   doc.querySelectorAll("button").forEach(e => { const n = doc.createElement("div"); for (const a of e.attributes) n.setAttribute(a.name, a.value); n.innerHTML = e.innerHTML; if (e.disabled) n.style.opacity = ".5"; if (/btn|tab/.test(e.className)) { n.style.textAlign = "center"; n.style.lineHeight = "28px"; } e.replaceWith(n); });
  const ok = q => q.split(",").some(q => q.split(" and ").every(c => { let m; if ((m = /(min|max)-(width|height):(\d+)px/.exec(c))) { const v = m[2] === "width" ? w : h; return m[1] === "min" ? v >= +m[3] : v <= +m[3]; } if (/orientation/.test(c)) return /landscape/.test(c) === (w > h); return false; }));
  const ART_DEFS = require(D + 'sprites.js').defs(); doc.querySelectorAll('svg').forEach(e => { if (!e.querySelector('defs')) e.insertAdjacentHTML('afterbegin', ART_DEFS); });
  let t = dom.serialize().replace(/@media\s*([^{]+)\{/g, (m, q) => ok(q) ? "@media all{" : "@media speech{").replace(/height:100vh;/g, "").replace(/height:calc\(100vh - 66px\);/g, "").replace(/calc\(100dvh - 66px\)/g, h - 66 + "px").replace(/100dvh/g, h + "px").replace(/max\((\d+)px,env\([^)]*\)\)/g, "$1px").replace(/clamp\((\d+)px,([\d.]+)vw,(\d+)px\)/g, (m, a, v, b) => Math.max(a, Math.min(b, v * w / 100)) + "px").replace(/position:sticky/g, "position:relative;bottom:auto!important;top:auto!important").replace(/body\{margin:0;/, "body{margin:0;min-height:" + h + "px;").replace(/repeat\(var\(--n,4\)/g, "repeat(4").replace("</head>", `<style>@page{size:${w}px ${h}px;margin:0}.fl{display:none}body{font-family:Vollkorn,FreeSerif}.skill,.who,.tool{height:auto}</style></head>`);
  fs.writeFileSync(__dirname + "/out/" + out + ".html", t);
}
module.exports = go;
if (require.main === module) {
  /* node stills.js        saves one of each kind of screen to out/states.json (load.js and rounds.js need it)
     node stills.js draw   also writes a few still pages to out/*.html, with the page's own size set for printing */
  fs.mkdirSync(__dirname + "/out", { recursive: true });
  const got = {}, keep = (k, s) => { if (!got[k]) got[k] = AS.clone(s); };
  for (let i = 1; i < 14; i++) B.run(i, "planner", ["std", "both", "wb"][i % 3], s => keep(s.phase === "fight" ? "f" + s.floor + (s.fight.boss ? "b" : "") : s.phase === "map" ? "map" + (s.at ? s.at[0] : "") : s.phase === "tale" ? "t-" + s.tale.k : s.phase === "reward" ? "r-" + s.offer.t : s.phase, s));
  fs.writeFileSync(__dirname + "/out/states.json", JSON.stringify(got)); console.log("screens saved:", Object.keys(got).join(" "));
  if (process.argv[2] === "draw") { go(got.f1, "fight-phone", 390, 740); go(got.f2, "fight-wide-dark", 1200, 760, "dark"); go(null, "title", 1200, 1000); go(null, "story-phone", 390, 760, "", "", ["#learn", "#turn"]); go(got["r-bottle"], "bottles", 1200, 1000); }
}
