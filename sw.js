// Service worker : garde une copie de l'appli sur l'appareil, pour qu'elle s'ouvre
// même sans réseau (chantier, métro…).
// Stratégie : on essaie toujours le réseau d'abord (pour avoir la dernière version),
// et on se sert de la copie seulement si le réseau ne répond pas dans les 4 secondes.
// Si tu ajoutes un fichier à l'appli, ajoute-le aussi dans APP_FILES.

const CACHE_NAME = 'qg-v5';
const NETWORK_TIMEOUT_MS = 4000;

// Bibliothèque de Supabase : même adresse que dans js/config.js
const LIBRARY_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js';

const APP_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/account.js',
  './js/agenda.js',
  './js/agenda-view.js',
  './js/app.js',
  './js/config.js',
  './js/dates.js',
  './js/day.js',
  './js/editor.js',
  './js/parser.js',
  './js/phone-view.js',
  './js/review.js',
  './js/review-view.js',
  './js/settings.js',
  './js/store.js',
  './js/supabase.js',
  './js/sync.js',
  './js/tokens.js',
  './js/ui.js',
  './js/views.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

// Installation : copie des fichiers de l'appli
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting()),
  );
});

// Activation : suppression des anciennes copies
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

// Chaque fichier demandé par l'appli passe par ici
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (request.url === LIBRARY_URL) event.respondWith(cacheFirst(request));
  else if (new URL(request.url).origin === self.location.origin) event.respondWith(networkFirst(request));
});

// La bibliothèque a une version figée : une fois copiée, inutile de la redemander
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS);
    // Une adresse avec « ?… » (retour de connexion Google) n'est pas gardée
    if (response.ok && !new URL(request.url).search) cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    // Page demandée hors connexion : on renvoie l'accueil de l'appli
    if (request.mode === 'navigate') {
      const home = await cache.match('./index.html');
      if (home) return home;
    }
    return Response.error();
  }
}

// Abandonne une attente trop longue
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Délai dépassé')), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}
