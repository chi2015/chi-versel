// Kill switch for the old CRA/Workbox service worker.
// Devices that still have it installed pick this up on their next update check:
// it deletes all caches, unregisters itself and reloads open albums tabs,
// so they load the current build from the network.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key)
    await self.registration.unregister()
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url)
  })())
})
