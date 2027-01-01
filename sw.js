// sw.js — service worker pour Nature & Photo
const CACHE_NAME = "nature-photo-vigilance-v2";

const MAP_CACHE = "nature-photo-cartes";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./accueil.jpg",
  "./naturalist.html",
  "./spots.html",
  "./journal.html",
  "./suivis.html",
  "./phenologie.html",
  "./calendrier.html",
  "./pieges.html",
  "./parametres.html",
  "./tuto.html",
  "./vent.html",
  "./gpx.html",
  "./activite.html",
  "./splash.html",
  "./shared.css",
  "./shared.js",
  "./splash.js",
  "./photo-store.js",
  "./supabase-config.js",
  "./supabase-sync.js",
  "./manifest.json",
  "./terrain.js",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
  "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        CORE_ASSETS.map(url => cache.add(url).catch(() => {}))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME && k !== MAP_CACHE).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== "GET") return;

  // Tuiles déjà regardées : gardées pour le hors ligne (1500 au plus)
  if (url.hostname.endsWith("tile.openstreetmap.org") || url.hostname === "data.geopf.fr" || url.hostname === "unpkg.com") {
    event.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(MAP_CACHE).then(async (c) => {
          await c.put(req, copy);
          const keys = await c.keys();
          await Promise.all(keys.slice(0, Math.max(0, keys.length - 1500)).map((k) => c.delete(k)));
        }));
      }
      return res;
    })));
    return;
  }

  const isExternalApi =
    url.hostname.includes("inaturalist.org") ||
    url.hostname.includes("gbif.org") ||
    url.hostname.includes("ebird.org") ||
    url.hostname.includes("open-meteo.com") ||
    url.hostname.includes("api-adresse.data.gouv.fr");

  if (isExternalApi) {
    event.respondWith(
      fetch(req).catch(() =>
        new Response(
          JSON.stringify({ error: "Hors ligne : cette donnée nécessite une connexion." }),
          { status: 503, headers: { "Content-Type": "application/json" } }
        )
      )
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req)
        .then((response) => {
          if (response && response.status === 200 && response.type === "basic") {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return response;
        })
        .catch(() => {
          if (req.mode === "navigate") {
            return caches.match("./index.html");
          }
          return new Response("Hors ligne", { status: 503 });
        });
    })
  );
});
