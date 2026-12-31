/* QuranPulse PWA Service Worker - Offline-First Engine (114-Surah Corpus & Audio Ready) */

const CACHE_VERSION = 'v1.4.0';
const AUDIO_CACHE = `quran-audio-${CACHE_VERSION}`;
// Persistent user-downloaded audio cache managed by audio-download-manager.ts (never auto-purged on SW update)
const USER_OFFLINE_AUDIO_CACHE = 'quran-audio-offline-v1';
const QURAN_CORPUS_CACHE = `quran-corpus-${CACHE_VERSION}`;
const STATIC_CACHE = `quran-static-${CACHE_VERSION}`;
const API_CACHE = `quran-api-${CACHE_VERSION}`;
const IMAGE_CACHE = `quran-images-${CACHE_VERSION}`;
const PAGES_CACHE = `quran-pages-${CACHE_VERSION}`;

const ACTIVE_CACHES = [
  AUDIO_CACHE,
  USER_OFFLINE_AUDIO_CACHE,
  QURAN_CORPUS_CACHE,
  STATIC_CACHE,
  API_CACHE,
  IMAGE_CACHE,
  PAGES_CACHE
];

const PRECACHE_ASSETS = [
  '/',
  '/manifest.json',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/favicon.ico',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/icon-maskable-512x512.png',
  '/icons/nav-utama.webp',
  '/icons/nav-quran.webp',
  '/icons/nav-ibadah.webp',
  '/icons/nav-belajar.webp',
  '/icons/nav-tetapan.webp',
  '/icons/nav-ustaz.webp',
  '/logo-full.png'
];

const PRECACHE_QURAN_CORPUS = [
  '/quran/index.json',
  '/quran/quran-uthmani-ms.json'
];

// Helper: Determine if request is bundled offline Quran corpus
function isQuranCorpusRequest(url) {
  return url.pathname.startsWith('/quran/') && url.pathname.endsWith('.json');
}

// Helper: Determine if request is Quran audio
function isAudioRequest(request, url) {
  if (request.destination === 'audio' || request.destination === 'video') return true;
  const audioExtensions = /\.(mp3|wav|aac|m4a|ogg|flac)($|\?)/i;
  const audioDomains = /(verses\.quran\.com|audio\.qurancdn\.com|cdn\.islamic\.network|everyayah\.com|api\.quran\.com\/api\/v4\/recitations)/i;
  return audioExtensions.test(url.pathname) || audioDomains.test(url.hostname) || url.pathname.includes('/audio/');
}

// Helper: Determine if request is image
function isImageRequest(request, url) {
  if (request.destination === 'image') return true;
  const imageExtensions = /\.(png|jpg|jpeg|svg|webp|gif|ico)($|\?)/i;
  return imageExtensions.test(url.pathname);
}

// Helper: Determine if request is static asset (JS, CSS, Font)
function isStaticAsset(request, url) {
  if (['style', 'script', 'font'].includes(request.destination)) return true;
  if (url.pathname.startsWith('/_next/static/') || url.pathname.endsWith('.js') || url.pathname.endsWith('.css') || url.pathname.endsWith('.woff2')) return true;
  return false;
}

// Helper: API requests that must NEVER be cached (auth, mutations, AI, ASR, TTS, health)
function isNonCacheableApi(url) {
  const p = url.pathname;
  if (p === '/api' || p === '/api/') return true;
  return (
    p.startsWith('/api/supabase/') ||
    p.startsWith('/api/ustaz-ai') ||
    p.startsWith('/api/asr') ||
    p.startsWith('/api/tts')
  );
}

// Helper: Public read-only reference API / Data eligible for Network-First cache
function isCacheableDataApi(url) {
  if (isNonCacheableApi(url)) return false;
  return (
    url.pathname.startsWith('/api/quran/') ||
    url.pathname.startsWith('/api/jakim/') ||
    url.pathname.startsWith('/iqra_json/') ||
    url.hostname.includes('api.quran.com') ||
    url.hostname.includes('api.alquran.cloud')
  );
}

// Helper: Only cache clean HTTP 200 responses that are not flagged no-store or fallback JSON
async function shouldCacheApiResponse(response) {
  if (!response || !response.ok || response.status !== 200) return false;
  const cacheControl = response.headers.get('cache-control') || '';
  if (/\bno-store\b/i.test(cacheControl)) return false;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      const payload = await response.clone().json();
      if (payload && payload.isFallback === true) return false;
      if (payload && payload.success === false) return false;
      if (Array.isArray(payload?.ayahs) && payload.ayahs.length === 0) return false;
      if (Array.isArray(payload?.data?.ayahs) && payload.data.ayahs.length === 0) return false;
    } catch {
      return false;
    }
  }
  return true;
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    Promise.all([
      caches.open(STATIC_CACHE).then(async (cache) => {
        console.log(`[QuranPulse SW ${CACHE_VERSION}] Pre-caching core app shell & assets`);
        const results = await Promise.allSettled(
          PRECACHE_ASSETS.map((asset) => cache.add(asset))
        );
        results.forEach((res, idx) => {
          if (res.status === 'rejected') {
            console.warn('[QuranPulse SW] Precache skipped:', PRECACHE_ASSETS[idx], res.reason);
          }
        });
      }),
      caches.open(QURAN_CORPUS_CACHE).then(async (cache) => {
        console.log(`[QuranPulse SW ${CACHE_VERSION}] Pre-caching 114-surah offline Quran corpus`);
        const results = await Promise.allSettled(
          PRECACHE_QURAN_CORPUS.map((asset) => cache.add(asset))
        );
        results.forEach((res, idx) => {
          if (res.status === 'rejected') {
            console.warn('[QuranPulse SW] Quran corpus precache skipped:', PRECACHE_QURAN_CORPUS[idx], res.reason);
          }
        });
      })
    ])
  );
});

// Cache size limits to prevent unbounded growth (M: SW cache bloat fix)
const MAX_API_CACHE_ENTRIES = 100;
const MAX_IMAGE_CACHE_ENTRIES = 50;

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const deleteCount = keys.length - maxEntries;
  // Remove oldest entries (FIFO) — Cache API keys are in insertion order
  for (let i = 0; i < deleteCount; i++) {
    await cache.delete(keys[i]);
  }
  console.log(`[QuranPulse SW] Trimmed ${deleteCount} entries from ${cacheName} (max ${maxEntries})`);
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (!ACTIVE_CACHES.includes(key)) {
            console.log('[QuranPulse SW] Purging legacy cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => {
      // Trim dynamic caches to prevent bloat.
      // PRESERVE: USER_OFFLINE_AUDIO_CACHE (user downloads) + QURAN_CORPUS_CACHE (offline 114 surah)
      return Promise.all([
        trimCache(API_CACHE, MAX_API_CACHE_ENTRIES),
        trimCache(IMAGE_CACHE, MAX_IMAGE_CACHE_ENTRIES)
      ]);
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  // Skip non-GET requests and browser extensions
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) {
    return;
  }

  // 0. Non-cacheable API routes (always live network, never serve stale errors/fallbacks)
  if (isNonCacheableApi(url)) {
    event.respondWith(
      fetch(request).catch(() =>
        new Response(
          JSON.stringify({ success: false, error: 'Offline: sambungan internet diperlukan.' }),
          {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
          }
        )
      )
    );
    return;
  }

  // 0B. Offline 114-Surah Quran Corpus (Stale-While-Revalidate so corpus updates arrive immediately while keeping offline fallback)
  if (isQuranCorpusRequest(url)) {
    event.respondWith(
      caches.open(QURAN_CORPUS_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
              cache.put(request, networkResponse.clone());
            }
            return networkResponse;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }

        const networkResponse = await networkPromise;
        if (networkResponse) return networkResponse;

        return new Response(
          JSON.stringify({ error: 'Korpus Al-Quran luar talian belum dicache.' }),
          {
            status: 503,
            statusText: 'Service Unavailable',
            headers: { 'Content-Type': 'application/json; charset=utf-8' }
          }
        );
      })
    );
    return;
  }

  // 1. Audio Cache-First Strategy (checks persistent user-downloaded cache FIRST, then runtime audio cache)
  if (isAudioRequest(request, url)) {
    event.respondWith(
      (async () => {
        const userCache = await caches.open(USER_OFFLINE_AUDIO_CACHE);
        const userHit = await userCache.match(request);
        if (userHit) return userHit;

        const runtimeCache = await caches.open(AUDIO_CACHE);
        const runtimeHit = await runtimeCache.match(request);
        if (runtimeHit) return runtimeHit;

        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
            runtimeCache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          console.warn('[QuranPulse SW] Audio fetch failed & not cached:', url.pathname);
          return new Response('Audio unavailable offline', { status: 503, statusText: 'Service Unavailable' });
        }
      })()
    );
    return;
  }

  // 2. Static Assets Strategy (Cache-First)
  if (isStaticAsset(request, url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
            const copy = networkResponse.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy));
          }
          return networkResponse;
        }).catch(() => {
          return new Response('Asset unavailable offline', { status: 503, statusText: 'Service Unavailable' });
        });
      })
    );
    return;
  }

  // 3. Image Cache Strategy (Stale-While-Revalidate)
  if (isImageRequest(request, url)) {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        }).catch(() => cached || new Response('Image unavailable offline', { status: 503 }));
        return cached || fetchPromise;
      })
    );
    return;
  }

  // 4. Read-only Data API Strategy (Network-First, never cache errors or fallback payloads)
  if (isCacheableDataApi(url)) {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        try {
          const networkResponse = await fetch(request);
          if (await shouldCacheApiResponse(networkResponse)) {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cached = await cache.match(request);
          if (cached) return cached;
          return new Response(
            JSON.stringify({ success: false, isOffline: true, error: 'Data tiada dalam cache offline.' }),
            {
              status: 503,
              statusText: 'Service Unavailable',
              headers: { 'Content-Type': 'application/json; charset=utf-8' }
            }
          );
        }
      })
    );
    return;
  }

  // 5. HTML Navigation / Page Routes (Network-First with Cache Fallback)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then((networkResponse) => {
        if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
          const copy = networkResponse.clone();
          caches.open(PAGES_CACHE).then((cache) => cache.put(request, copy));
        }
        return networkResponse;
      }).catch(async () => {
        const cachedPage = await caches.match(request);
        if (cachedPage) return cachedPage;
        const appShell = await caches.match('/');
        return appShell || new Response('<html><body><h1>QuranPulse Offline Mode</h1><p>Sila sambung internet untuk akses halaman baru.</p></body></html>', {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      })
    );
    return;
  }

  // Default Fetch (pass through network-first with cache fallback on failure)
  event.respondWith(
    fetch(request).catch(async () => {
      const cached = await caches.match(request);
      return cached || new Response('Offline', { status: 503, statusText: 'Service Unavailable' });
    })
  );
});

