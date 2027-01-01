// Tar emot pushnotiser när NOVA är stängd. Appens filer cachas inte här, så en ny version syns direkt.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data.json() } catch { /* visas med standardtext nedan */ }
  e.waitUntil(self.registration.showNotification(d.title || 'NOVA', { body: d.body || '', tag: d.tag, icon: './icon-192.png', badge: './badge-96.png' }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = new URL('./#/habits', self.registration.scope).href
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (all) => {
    const open = all.find((c) => c.url.startsWith(self.registration.scope))
    if (!open) return self.clients.openWindow(url)
    await open.focus()
    return open.navigate(url).catch(() => undefined)
  }))
})
