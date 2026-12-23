// =====================================================================
//  Entorno de las pruebas: sirve la carpeta de la app, abre un navegador
//  y reemplaza la nube por una falsa en memoria.
//  NADA sale a internet: todo pedido que no sea a la app local se corta,
//  así una prueba nunca puede leer ni tocar cuentas reales. Hay dos barreras:
//  la intercepción de pedidos (ctx.route) y SIN_RED, un proxy que no existe:
//  aunque algo se escape de la primera, el navegador no puede llegar a internet.
// =====================================================================
const http = require("http"), fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".musicxml": "application/xml", ".mp3": "audio/mpeg", ".mjs": "text/javascript" };

function buscarPlaywright() {
  for (const m of ["playwright", "/opt/node-tools/node_modules/playwright"]) { try { return require(m); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; } }
  console.error("Falta Playwright. Instalalo fuera de esta carpeta: npm i -g playwright && npx playwright install chromium\nDespués corré: NODE_PATH=$(npm root -g) node pruebas/correr.js"); process.exit(2);
}
function servir() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      const rel = decodeURIComponent(new URL(q.url, "http://x").pathname); const f = path.join(RAIZ, rel === "/" ? "index.html" : rel);
      if (!f.startsWith(RAIZ + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(r);
    }).listen(0, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${s.address().port}`, cerrar: () => s.close() }));
  });
}

// Nube falsa: imita sólo lo que la app usa de Firestore (leer, listar, escribir y borrar en "cuentas")
class Nube {
  constructor(docs = {}) { this.docs = docs; this.escrituras = 0; this.sinConexion = false; }
  poner(id, nombre, datos, actualizado = "2026-01-02T00:00:00.000Z") {
    this.docs[id] = { nombre: { stringValue: nombre }, actualizado: { timestampValue: actualizado }, datos: { stringValue: typeof datos === "string" ? datos : JSON.stringify(datos) } };
  }
  datos(id) { return JSON.parse(this.docs[id].datos.stringValue); }
  atender(ruta) {
    const q = ruta.request(), u = new URL(q.url()), id = decodeURIComponent(u.pathname.split("/cuentas")[1] || "").slice(1), m = q.method();
    if (this.sinConexion) return ruta.abort();
    if (m === "GET" && !id) return ruta.fulfill({ json: { documents: Object.entries(this.docs).map(([k, fields]) => ({ name: "x/cuentas/" + k, fields })) } });
    if (m === "GET") return this.docs[id] ? ruta.fulfill({ json: { fields: this.docs[id] } }) : ruta.fulfill({ status: 404, json: {} });
    if (m === "PATCH") { this.escrituras++; this.docs[id] = JSON.parse(q.postData()).fields; return ruta.fulfill({ json: {} }); }
    if (m === "DELETE") { delete this.docs[id]; return ruta.fulfill({ json: {} }); }
    return ruta.abort();
  }
}

const SIN_RED = { server: "http://127.0.0.1:9", bypass: "127.0.0.1" };
const PANTALLAS = { celu: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, compu: { viewport: { width: 1366, height: 820 } } };
const SECCIONES = ["hoy", "oido", "ritmo", "partituras", "canciones", "asistente", "libros", "cursos", "mapa", "componer", "referentes", "acordes", "bocetos", "poesia", "lectura", "niveles", "registro"];

// Abre un "dispositivo" nuevo (sin datos guardados) conectado a la nube falsa que se le pase
async function dispositivo(navegador, url, { pantalla = "celu", nube = new Nube(), reloj = false } = {}) {
  const ctx = await navegador.newContext({ ...PANTALLAS[pantalla], locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires", serviceWorkers: "block" });
  await ctx.route(u => !u.href.startsWith(url), r => new URL(r.request().url()).host === "firestore.googleapis.com" ? nube.atender(r) : r.abort());
  const p = await ctx.newPage(); if (reloj) await p.clock.install({ time: new Date("2026-03-10T15:00:00-03:00") });
  const errores = []; // errores de JavaScript; los pedidos cortados a propósito no cuentan
  p.on("pageerror", e => errores.push(e.message));
  p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) errores.push(m.text()); });
  const d = {
    p, nube, errores, url, cerrar: () => ctx.close(),
    abrir: () => p.goto(url + "/index.html"),
    async entrar(nombre = "Prueba") {
      if (p.url() === "about:blank") await d.abrir();
      await p.fill("#enNombre", nombre); await p.click("#enOk"); await p.waitForSelector("#bOk, #mBtn");
      if (await p.$("#bOk")) await p.click("#bOk");
      await p.waitForSelector("#mBtn"); return p;
    },
    ir: s => p.evaluate(s => irA(s), s),
    // Espera a que se suba lo pendiente (la app espera 4 s sin cambios antes de subir)
    subir: () => p.evaluate(() => subirCuenta()),
  };
  return d;
}
module.exports = { buscarPlaywright, servir, dispositivo, Nube, SECCIONES, PANTALLAS, SIN_RED };
