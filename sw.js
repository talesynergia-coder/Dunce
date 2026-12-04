/* Dunce service worker: shows push notifications and routes taps back into the app. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  const title = d.title || 'Dunce';
  // the server sends relative links like "?room=abcd-efgh#/b/<id>"; make them absolute
  let href = self.registration.scope;
  try { href = new URL(d.url || '', self.registration.scope).href; } catch (e) {}
  const opts = {
    body: d.body || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    data: { url: href }
  };
  if (d.tag) opts.tag = d.tag;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const front = wins.find(w => w.visibilityState === 'visible');
    if (front) { front.postMessage({ type: 'push' }); return; }   // app is open: it shows its own toast
    await self.registration.showNotification(title, opts);
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope;
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === new URL(url).origin) {
        await w.focus();
        w.postMessage({ type: 'open', href: url });
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
