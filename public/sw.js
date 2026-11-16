// Service worker mínimo para habilitar la instalación PWA de Minerva.
// No almacena datos en caché de forma intencional: la app maneja datos
// multi-tenant y puede usarse en dispositivos compartidos entre turnos.

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Sin intercepción: todas las solicitudes pasan directo a la red.
});
