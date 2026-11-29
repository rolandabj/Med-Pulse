const SW_VERSION = 'v5-allergies';

importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

if (workbox) {
  const { routing, strategies } = workbox;
  
  // NetworkFirst for static assets (images, css, js) to never cache in dev/prevent stale updates
  routing.registerRoute(
    ({ request }) => request.destination === 'image' || 
                     request.destination === 'style' || 
                     request.destination === 'script',
    new strategies.NetworkFirst({
      cacheName: 'static-assets',
    })
  );

  // NetworkFirst for html and navigation routes
  routing.registerRoute(
    ({ request }) => request.mode === 'navigate',
    new strategies.NetworkFirst({
      cacheName: 'html-pages',
    })
  );
} else {
  console.log('Workbox could not be loaded. No offline caching enabled.');
}

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (event.data) {
    try {
      const data = event.data.json();
      const title = data.title || 'Notification';
      const options = {
        body: data.body,
        icon: data.icon || '/pwa-192x192.png',
        badge: data.badge || '/pwa-192x192.png',
        vibrate: [500, 250, 500, 250, 500],
        requireInteraction: true,
        renotify: true,
        tag: data.tag || 'default-tag',
      };
      event.waitUntil(self.registration.showNotification(title, options));
    } catch (e) {
      console.error('Push event data parsing error:', e);
    }
  }
});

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
      return clients.openWindow('/');
    })
  );
});
