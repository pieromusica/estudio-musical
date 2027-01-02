// Service worker: guarda la app para que funcione sin conexión.
const CACHE = "estudio-musical-v45";
const ARCHIVOS = ["./", "index.html", "styles.css", "content.js", "audio.js", "app.js", "icons.js", "entrada.js", "grabadora.js", "partituras.js", "cascada.js", "cascada-practica.js", "libros-datos.js", "libros.js", "biblioteca-datos.js", "biblioteca.js", "ritmo.js", "acordes.js", "canciones.js", "traduccion.js", "revisar.js", "grilla.js", "referentes-datos.js", "referentes.js", "asistente.js", "sonidos.js", "arreglo.js", "compositor.js", "componer.js", "mapa.js", "cursos-datos.js", "cursos.js", "spotify.js", "spotify-catalogo.js", "armonias-datos.js", "escucha-acordes.js", "recibir.js", "sesion.js", "cuentas.js", "cuenta-anterior.js", "ingreso.js", "perfil.js", "administracion.js", "metrica.js", "poesia-datos.js", "poesia.js", "lectura.js", "lib/opensheetmusicdisplay.min.js", "lib/playfair.woff2", "ejemplos/estudio-en-do.musicxml", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: "no-cache" }))))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
// Red primero (para recibir actualizaciones), revalidando siempre para no mezclar versiones; caché si no hay conexión
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return; // sólo archivos propios (nunca respuestas de APIs)
  const clave = e.request.mode === "navigate" ? e.request.url.split(/[?#]/)[0] : e.request; // compartir desde Spotify abre la app con ?text=…: es la misma página
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(r => { const copia = r.clone(); caches.open(CACHE).then(c => c.put(clave, copia)); return r; }).catch(() => caches.match(clave)));
});
