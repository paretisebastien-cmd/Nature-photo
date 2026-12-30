// sw.js — service worker pour Nature & Photo
const CACHE_NAME = "nature-photo-v20";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./accueil.jpg",
  "./naturalist.html",
  "./spots.html",
  "./journal.html",
  "./calendrier.html",
  "./pieges.html",
  "./parametres.html",
  "./tuto.html",
  "./vent.html",
  "./activite.html",
  "./splash.html",
  "./shared.css",
  "./shared.js",
  "./splash.js",
  "./photo-store.js",
  "./supabase-config.js",
  "./supabase-sync.js",
  "./manifest.json"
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
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== "GET") return;

  const isExternalApi =
    url.hostname.includes("inaturalist.org") ||
    url.hostname.includes("gbif.org") ||
    url.hostname.includes("ebird.org") ||
    url.hostname.includes("open-meteo.com") ||
    url.hostname.includes("api-adresse.data.gouv.fr") ||
    url.hostname.includes("tile.openstreetmap.org") ||
    url.hostname.includes("unpkg.com");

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
