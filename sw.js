/* Duelo Forja Estelar — service worker (offline / PWA)
   GitHub Pages: copie este arquivo TAMBÉM para a raiz do repositório como
   "sw.js" (ao lado do index.html) para ele controlar a página inteira.
   O manifesto continua em assets/manifest.webmanifest. O código abaixo
   funciona nos dois lugares (raiz ou assets/). */
const CACHE = "forja-estelar-v2-20261226";
const ROOT = self.location.pathname.indexOf("/assets/") >= 0
  ? new URL("../", self.location.href)
  : new URL("./", self.location.href);
const FILES = [
  "", "index.html",
  "assets/manifest.webmanifest",
  "assets/icon-192.png", "assets/icon-512.png",
  "assets/icon-maskable-512.png", "assets/apple-touch-icon.png",
  "assets/bg-cosmic.webp"
];
for (let i = 1; i <= 35; i++)
  FILES.push("assets/cards/" + String(i).padStart(2, "0") + ".webp");

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(FILES.map((f) => c.add(new URL(f, ROOT).href))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fontes etc.: rede normal

  if (req.mode === "navigate") {
    // Página: rede primeiro (versão nova quando online), cache quando offline.
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(new URL("index.html", ROOT).href, copy));
          return res;
        })
        .catch(() => caches.match(new URL("index.html", ROOT).href))
    );
    return;
  }

  // Cartas, ícones e fundo: cache na hora, atualiza por trás.
  e.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
