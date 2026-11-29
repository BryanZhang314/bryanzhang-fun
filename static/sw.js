/* bryanzhang.fun: offline copy of the games.
   Network first, so a deploy is never hidden behind a stale cache. Whatever
   loads successfully is kept; with no signal the kept copy is served. */
const CACHE = "bzf-v1";
const SHELL = ["/14-points/", "/sheng-ji/", "/mahjong/", "/games/", "/shared/shell.js", "/shared/shell.css"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const fonts = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (u.origin !== location.origin && !fonts) return;          // the relay, the drink diary and everything else go straight out
  e.respondWith(
    fetch(r).then((res) => { if (res && (res.ok || res.type === "opaque")){ const copy = res.clone(); caches.open(CACHE).then((c) => c.put(r, copy)).catch(() => {}); } return res; })
      .catch(() => caches.match(r, { ignoreSearch:u.origin === location.origin }).then((hit) => hit || Response.error()))
  );
});
