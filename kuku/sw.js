// オフラインでも動き、かつ更新がすぐ届くようにするための設定。
// 記録(localStorage)は、このファイルを更新しても消えない。
// 新しい版を出すときは VERSION を変える(変えなくても、ネット接続中は常に最新が届く)。
const VERSION = "kuku-2026-12-21d";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "css/app.css", "css/new.css", "js/tts-shim.js", "js/srs.js", "js/core.js", "js/changelog.js", "js/engine.js", "js/screens.js", "js/village.js", "js/parent.js", "js/mail.js", "js/boot.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// ネット優先(ブラウザの古い保存を使わず必ずサーバーに確認)、つながらないときは保存済みを使う
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, { cache: "no-cache" }).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return r;
    }).catch(() => caches.match(req).then(r => r || caches.match("index.html")))
  );
});
