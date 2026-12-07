// Service worker ScoreMaster : fonctionne hors ligne. Changer VERSION à chaque mise à jour des fichiers.
const VERSION = "2.74.0-pwa137";
const CACHE = "scoremaster-" + VERSION;
const FILES = ["./", "index.html", "style.css", "theme2.css", "lisible.css", "design3.css", "design4.css", "extras35.js", "extras36.js", "extras37.js", "extras38.js", "manifest.json", "icon.svg",
  "config.js", "core.js", "cloud.js", "fx.js", "app.js", "extras.js", "extras2.js", "extras3.js", "extras4.js", "extras5.js", "extras6.js", "extras7.js", "extras8.js", "extras9.js", "extras10.js", "extras11.js", "extras12.js", "extras13.js", "extras14.js", "extras15.js", "extras16.js", "extras17.js", "extras18.js", "extras19.js", "extras20.js", "extras21.js", "extras22.js", "extras23.js", "extras24.js", "extras25.js", "extras28.js", "extras29.js", "extras30.js", "extras31.js", "extras32.js", "extras33.js", "extras34.js", "extras26.js", "lang-en.js", "lang-en2.js", "lang-en3.js", "lang-en4.js", "lang-en5.js", "lang-en6.js", "lang-en7.js", "lang-en8.js", "lang-en9.js", "lang-en10.js", "lang-en11.js", "lang-en12.js", "lang-en13.js", "lang-en14.js", "lang-en15.js", "lang-en16.js", "lang-en17.js", "lang-en18.js", "extras27.js", "site.js", "titres.js", "cadres.js", "saisons.js", "vitrine.js", "admin-config.js", "admin.js", "moderation.js", "theme2.js", "design3.js",
  "cat-cartes.js", "cat-autres.js", "cat-plus.js", "cat-populaires.js", "cat-populaires2.js", "cat-famille.js", "cat-ajouts.js", "cat-ajouts2.js", "cat-ajouts3.js", "cat-ajouts4.js", "cat-variantes.js", "cat-variantes-pop.js", "cat-variantes-3.js", "cat-variantes-4.js", "cat-limites.js", "cat-usuel.js",
  "play-solo.js", "play-party.js", "play-variantes.js", "play-jeux4.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FILES.map(f => c.add(f)))).then(() => self.skipWaiting())); // un fichier manquant ne bloque plus l'installation
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("scoremaster-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.includes("/api/")) return;               // l'API (serveur facultatif) n'est jamais mise en cache
  if (req.mode === "navigate") {                             // page : réseau d'abord, sinon version en cache
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put("index.html", cp)); return r; }).catch(() => caches.match("index.html").then(r => r || caches.match("./"))));
    return;
  }
  e.respondWith(fetch(req, { cache: "no-cache" }).then(r => {   // fichiers : réseau d'abord (mise à jour immédiate), cache si hors ligne
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return r;
  }).catch(() => caches.match(req)));
});
