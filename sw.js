// Hors ligne : réseau d'abord, copie locale en secours. Le préfixe « dernier-tri- » est propre à ce jeu.
const P = "dernier-tri-", C = P + "1", F = ["./", "index.html", "style.css", "data1.js", "data2.js", "calculs.js", "cisco.js", "labs.js", "oral.js", "app.js", "manifest.webmanifest", "icon-192.png", "fonts/barlow-condensed-latin-700-normal.woff2", "fonts/atkinson-hyperlegible-latin-400-normal.woff2", "fonts/atkinson-hyperlegible-latin-700-normal.woff2", "fonts/jetbrains-mono-latin-500-normal.woff2"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(F))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith(P) && x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(C).then((c) => fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => c.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === "navigate" ? c.match("index.html") : Response.error())))));
});
