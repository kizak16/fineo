const CACHE_NAME = 'fineo-cache-v1';
// This list contains the core "app shell" files.
// Other assets will be cached at runtime during network requests.
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
];

// Install event: cache the app shell
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Service Worker: Caching app shell');
        return cache.addAll(urlsToCache);
      })
  );
});

// Activate event: clean up old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          // If the cache name is different from our current cache, delete it
          if (cacheName !== CACHE_NAME) {
            console.log('Service Worker: Deleting old cache', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// Fetch event: Use a "cache-first" strategy.
// If the asset is in the cache, serve it.
// If not, fetch from the network, serve it, and add it to the cache for next time.
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // If we have a cached response, return it
        if (response) {
          return response;
        }

        // If it's not in the cache, fetch it from the network
        return fetch(event.request).then(
          networkResponse => {
            // Check if we received a valid response. We don't cache every type of response.
            if (!networkResponse || (networkResponse.status !== 200 && networkResponse.type !== 'opaque') || event.request.method !== 'GET') {
              return networkResponse;
            }

            // Clone the response because it's a stream and can only be consumed once.
            const responseToCache = networkResponse.clone();

            caches.open(CACHE_NAME)
              .then(cache => {
                // Cache the new response for future use.
                cache.put(event.request, responseToCache);
              });

            return networkResponse;
          }
        ).catch(err => {
            console.error('Service Worker: Fetch failed; user is likely offline.', err);
            // Optional: return a fallback page if you have one cached
            // return caches.match('/offline.html');
        })
      })
  );
});