// La tienda ya no usa service worker. Este archivo reemplaza al que quedó instalado en
// los teléfonos de visitas anteriores: borra lo que guardó y se desinstala solo.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
            .then(() => self.registration.unregister())
    );
});
