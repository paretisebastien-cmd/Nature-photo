// sw.js — service worker pour Nature & Photo
const CACHE_NAME = "nature-photo-v2";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./naturalist.html",
  "./spots.html",
  "./journal.html",
  "./calendrier.html",
  "./pieges.html",
  "./parametres.html",
  "./tuto.html",
  "./shared.css",
  "./shared.js",
  "./manifest.json"
];

// Installation : met en cache les fichiers de base
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        CORE_ASSETS.map(url =>
          cache.add(url).catch(() => {
            // Ignore les fichiers manquants sans bloquer l'installation
          })
        )
      );
    })
  );
  self.skipWaiting();
});

// Activation : supprime les anciens caches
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

// Interception des requêtes
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);

  if (req.method !== "GET") return;

  // Ne met pas en cache les appels API externes (iNaturalist, GBIF, eBird, météo, BAN, tuiles)
  const isExternalApi =
    url.hostname.includes("inaturalist.org") ||
    url.hostname.includes("gbif.org") ||
    url.hostname.includes("ebird.org") ||
    url.hostname.includes("open-meteo.com") ||
    url.hostname.includes("api-adresse.data.gouv.fr") ||
    url.hostname.includes("tile.openstreetmap.org") ||
    url.hostname.includes("unpkg.com");

  if (isExternalApi) {
    // Réseau d'abord, pas de cache pour les données fraîches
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

  // Fichiers locaux : cache d'abord, puis réseau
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
          // Si hors-ligne et rien en cache : fallback sur index.html pour la navigation
          if (req.mode === "navigate") {
            return caches.match("./index.html");
          }
          return new Response("Hors ligne", { status: 503 });
        });
    })
  );
});