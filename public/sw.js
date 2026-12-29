/* bryanzhang.fun: offline copy of the games and the plain site pages.
   Network first, so a deploy is never hidden behind a stale cache. What loads
   successfully is kept; with no signal the kept copy is served.

   Only a short list is ever kept: the six game pages, the games hub and its pages, the
   plain pages (home, about, privacy), their shared files and the web font
   (/shared/fonts/, served from this site since November 2026; the Google
   Fonts lines below are left for copies of a page loaded before then).
   Each is stored once under its path, whatever its query string (?room=AB2C,
   ?daily=1, ?v=6), so the cache cannot grow with use. The games' pictures
   (/img/hub/ and /img/play/<game>.webp) and the home page's (/img/home/) are
   kept too, so those pages are whole with no signal. Everything else (the relay, the two framed pages: the drink
   diary and the holiday card, every other image, audio) is not touched by
   this file at all. */
const CACHE = "bzf-v6";
const PAGES = ["/", "/about/", "/privacy/", "/14-points/", "/sheng-ji/", "/mahjong/", "/euchre/", "/last-train/", "/angels-share/", "/games/",
  "/games/card-and-board/", "/games/other/", "/games/card-and-board/14-points/", "/games/card-and-board/sheng-ji/", "/games/card-and-board/mahjong/", "/games/card-and-board/euchre/", "/games/other/last-train/", "/games/other/angels-share/"];
const FIRST = PAGES.concat(["/shared/shell.js", "/shared/shell.css", "/site.css"]);
const KEEP = /^\/(?:|(?:about|privacy|14-points|sheng-ji|mahjong|euchre|last-train|angels-share|games|games\/(?:card-and-board|other)(?:\/[\w-]+)?)\/|site\.css|shared\/(?:fonts\/)?[\w.-]+|img\/(?:hub|play)\/(?:14-points|sheng-ji|mahjong|euchre|last-train|angels-share)\.webp|img\/home\/(?:card-20\d\d(?:-sm)?|14-points|sheng-ji|mahjong|euchre)\.webp)$/;
/* KEEP's first alternative is empty: it is "/" alone, the home page, and no other path */
const FONT = /(^|\.)fonts\.(googleapis|gstatic)\.com$/;
const FONT_MAX = 16;                                   // font files and their stylesheets, newest kept

/* the path a same-origin request is kept under, or null when it is not one we keep */
function keyFor(u){
  let p = u.pathname.replace(/\/index\.html$/, "/");
  if (PAGES.indexOf(p + "/") >= 0) p += "/";
  return KEEP.test(p) ? p : null;
}
const good = (res) => !!res && res.status === 200 && res.type === "basic" && !res.redirected;
function keep(key, res){ return caches.open(CACHE).then((c) => c.put(key, res)).catch(() => {}); }
function keepFont(req, res){
  return caches.open(CACHE).then((c) => c.put(req, res).then(() => c.keys()).then((ks) => {
    const fonts = ks.filter((k) => FONT.test(new URL(k.url).hostname));
    return Promise.all(fonts.slice(0, Math.max(0, fonts.length - FONT_MAX)).map((k) => c.delete(k)));   // keys come oldest first
  })).catch(() => {});
}

self.addEventListener("install", (e) => {
  e.waitUntil(
    Promise.all(FIRST.map((p) => fetch(p, { cache:"no-cache" }).then((res) => good(res) ? keep(p, res) : null).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin){
    const key = keyFor(u);
    if (!key) return;
    e.respondWith(
      fetch(r).then((res) => { if (good(res)) e.waitUntil(keep(key, res.clone())); return res; })
        .catch(() => caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || Response.error()))
    );
    return;
  }
  if (!FONT.test(u.hostname)) return;                  // the relay, the drink diary and everything else go straight out, never kept
  e.respondWith(
    fetch(r).then((res) => { if (res && (res.ok || res.type === "opaque")) e.waitUntil(keepFont(r, res.clone())); return res; })
      .catch(() => caches.match(r).then((hit) => hit || Response.error()))
  );
});
