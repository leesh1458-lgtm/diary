const CACHE_NAME = 'diary-v1.2.9';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './styles.css',
    './drawing-mode.css',
    './mobile-override.css',
    './script.js',
    './drawing-mode.js',
    './manifest.json',
    './widget_todo.html',
    './widget_memo.html',
    './widget_finance.html',
    './widget_schedule.html',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Nanum+Pen+Script&display=swap',
    'https://cdn.jsdelivr.net/npm/chart.js',
    'https://cdn.quilljs.com/1.3.6/quill.snow.css',
    'https://cdn.jsdelivr.net/npm/quill@1.3.6/dist/quill.min.js',
    'https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js',
    'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js',
    'https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js',
    'https://ui-avatars.com/api/?name=MD&background=d4f265&color=1f1f2e&size=192',
    'https://ui-avatars.com/api/?name=MD&background=d4f265&color=1f1f2e&size=512'
];

// Install Event - Cache all static assets
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Caching all assets');
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// Activate Event - Clean up old caches
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cache) => {
                    if (cache !== CACHE_NAME) {
                        console.log('Deleting old cache:', cache);
                        return caches.delete(cache);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

// Fetch Event - Network First with Cache Fallback
// This strategy ensures users get the latest content if online,
// but can still use the app if offline.
self.addEventListener('fetch', (event) => {
    // Only handle GET requests
    if (event.request.method !== 'GET') return;

    // Skip Chrome Extensions and other non-http(s) schemes
    if (!event.request.url.startsWith('http')) return;

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // If network request is successful, clone it and save to cache
                const responseClone = response.clone();
                caches.open(CACHE_NAME).then((cache) => {
                    cache.put(event.request, responseClone);
                });
                return response;
            })
            .catch(() => {
                // If network fails (offline), try to get it from cache
                return caches.match(event.request).then((cachedResponse) => {
                    if (cachedResponse) {
                        return cachedResponse;
                    }
                    // If not in cache and it's a navigation request, return index.html
                    if (event.request.mode === 'navigate') {
                        return caches.match('./index.html');
                    }
                });
            })
    );
});

// Notification Click Event - Open the app
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            if (clientList.length > 0) {
                let client = clientList[0];
                for (let i = 0; i < clientList.length; i++) {
                    if (clientList[i].focused) {
                        client = clientList[i];
                    }
                }
                return client.focus();
            }
            return clients.openWindow('./');
        })
    );
});

// PWA Widget Event Handler
self.addEventListener('widgetclick', (event) => {
    event.waitUntil(clients.openWindow('./index.html?view=todo'));
});

