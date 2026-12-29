// Take over at once, so phones do not keep running an older version of this file.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('push', (event) => {
  const message = event.data?.json() ?? {};
  const url = message.url ?? '/';
  // One entry per job: a second reminder replaces the first, and still buzzes.
  event.waitUntil(self.registration.showNotification(message.title ?? 'Our fridge', {
    body: message.body, icon: '/icon-192.png', badge: '/badge.png', tag: url, renotify: true, vibrate: [120, 60, 120], data: { url },
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    if (!open) return self.clients.openWindow(event.notification.data.url);
    await open.focus();
    return open.navigate(event.notification.data.url);
  })());
});
