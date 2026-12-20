// アイウォン 野菜の生育日記 の Service Worker(v0.2.0・2026-11-29。T-AIWON-NIKKI)
// - アプリ本体は「まず取りに行き、取れなければ保存分」。新しい版がすぐ届き、電波が無くても開ける(基準点ナビと同じ作り)
// - 地理院の航空写真タイルは「保存分があればそれ、無ければ取りに行って保存」。最大2,000枚まで残す
const APP_CACHE = "aiwon-nikki-app-v28";
const TILE_CACHE = "aiwon-nikki-tiles-v1";
const TILE_MAX = 2000;
const APP_FILES = [
  "./",
  "./index.html",
  "./core.js",
  "./crop-tips.js",
  "./crop-tips-data.js",
  "./rotation.js",
  "./fruit.js",
  "./lib/leaflet.js",
  "./lib/leaflet.css",
  "./manifest.webmanifest",
  "./img/icon192.png",
  "./img/icon180.png",
  "./img/splash_cat.mp4",
  "./img/splash_cat_poster.jpg",
  "./img/cat_face.jpg",
  "./img/logo.png",
  "./img/mark.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(APP_CACHE)
      .then((c) => c.addAll(APP_FILES))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== APP_CACHE && k !== TILE_CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

async function trimTiles() {
  const c = await caches.open(TILE_CACHE);
  const keys = await c.keys();
  const over = keys.length - TILE_MAX;
  for (let i = 0; i < over; i++) await c.delete(keys[i]);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.hostname === "cyberjapandata.gsi.go.jp") {
    event.respondWith(
      (async () => {
        const c = await caches.open(TILE_CACHE);
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const resp = await fetch(req);
          if (resp?.ok) {
            c.put(req, resp.clone());
            trimTiles();
          }
          return resp;
        } catch (err) {
          return hit || Response.error();
        }
      })(),
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      (async () => {
        try {
          const resp = await fetch(req);
          if (resp?.ok) {
            const c = await caches.open(APP_CACHE);
            c.put(req, resp.clone());
          }
          return resp;
        } catch (err) {
          const c = await caches.open(APP_CACHE);
          const hit = await c.match(req);
          return hit || Response.error();
        }
      })(),
    );
  }
});
