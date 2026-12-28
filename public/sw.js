self.addEventListener('push', (event) => {
  const message = event.data?.json() ?? {};
  event.waitUntil(self.registration.showNotification(message.title ?? 'Our fridge', { body: message.body, icon: '/icon-192.png', data: { url: message.url ?? '/' } }));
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
