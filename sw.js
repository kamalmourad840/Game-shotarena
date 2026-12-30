const CACHE_NAME = 'shot-arena-v4.0.7';

const LOCAL_ASSETS = [
  './',
  './index.html',
  './rodha_bg.jpg',
   './room_bg.jpg',
   './start_bg.jpg',
  './shotarena.html',
  './manifest.json'
];

const MEDIAPIPE_CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs',
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite',
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.js',
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_internal.wasm',
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_nosimd_internal.js',
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_wasm_nosimd_internal.wasm'
];

// Install event: Cache local files and MediaPipe CDN assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cache local assets first
      await Promise.allSettled(
        LOCAL_ASSETS.map((url) => cache.add(url).catch(() => {}))
      );
      // Cache MediaPipe CDN files (CORS / opaque safe)
      await Promise.allSettled(
        MEDIAPIPE_CDN_ASSETS.map(async (url) => {
          try {
            const req = new Request(url, { mode: 'cors' });
            const res = await fetch(req);
            if (res.ok) await cache.put(url, res);
          } catch (_) {
            // Fallback silently if offline during install
          }
        })
      );
    }).then(() => self.skipWaiting())
  );
});

// Activate event: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : null))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch event: Cache-first for MediaPipe CDN and app assets
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const isMediaPipe =
    request.url.includes('cdn.jsdelivr.net/npm/@mediapipe') ||
    request.url.includes('storage.googleapis.com/mediapipe-models');

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;

      return fetch(request)
        .then((response) => {
          if (response && (response.ok || response.type === 'opaque')) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          if (isMediaPipe) return new Response('', { status: 503, statusText: 'Offline' });
          return caches.match('./');
        });
    })
  );
});


  
