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

// Nube falsa: imita sólo lo que la app usa de Firebase Authentication y de Firestore, con las mismas reglas de acceso
// que firebase/firestore.rules (las reglas de verdad se prueban aparte, con el emulador oficial: ver reglas.js y --emulador).
const CLAVE_PRUEBA = "clave-de-prueba", emailDe = id => `${id}@ejemplo.invalid`;
const b64 = x => Buffer.from(JSON.stringify(x)).toString("base64url");
const huella = x => require("crypto").createHash("sha1").update(x).digest("hex"); // cambiar la contraseña vence los ingresos anteriores
const fecha = f => ({ timestampValue: f }), txt = v => ({ stringValue: v }), aTexto = d => typeof d === "string" ? d : JSON.stringify(d);
class Nube {
  constructor() { this.docs = {}; this.usuarios = {}; this.escrituras = 0; this.sinConexion = false; this.anteriorAbierta = false; this.mensajes = []; this.cortar = null; }
  // Cuenta con email ya confirmado y con datos. En las pruebas el uid es lo que va antes de la @
  poner(id, nombre, datos, actualizado = "2026-01-02T00:00:00.000Z") {
    this.usuarios[emailDe(id)] ||= { uid: id, clave: CLAVE_PRUEBA, nombre, verificado: true };
    if (datos !== undefined) this.docs[`datos/${id}`] = { actualizado: fecha(actualizado), datos: txt(aTexto(datos)), paso: txt("listo") };
  }
  // Cuenta anterior, por nombre, en la base sin contraseña
  ponerAnterior(id, nombre, datos, actualizado = "2026-01-02T00:00:00.000Z") { this.anteriorAbierta = true; this.docs[`cuentas/${id}`] = { nombre: txt(nombre), actualizado: fecha(actualizado), datos: txt(aTexto(datos)) }; }
  ponerDoc(ruta, campos) { this.docs[ruta] = campos; }
  pedirAnterior(id) { return this.docs[`cuentas/${id}`]; }
  cerrarAnterior() { this.anteriorAbierta = false; }
  crudo(id) { return this.docs[`datos/${id}`]?.datos.stringValue; }
  datos(id) { return JSON.parse(this.crudo(id)); }
  confirmar(id) { this.usuarios[emailDe(id)].verificado = true; }
  uid(id) { return id; }
  tiene(id) { return !!this.usuarios[emailDe(id)]; }
  credencial(u, email) { return { token: `${b64({ alg: "none" })}.${b64({ user_id: u.uid, sub: u.uid, email, email_verified: u.verificado, ...(u.nombre ? { name: u.nombre } : {}) })}.x`, refresco: `r:${email}:${huella(u.clave)}` }; }
  auth(op, d) {
    const mal = (m, status = 400) => ({ status, json: { error: { message: m } } }), porToken = t => { const e = JSON.parse(Buffer.from(t.split(".")[1], "base64url")).email; return [e, this.usuarios[e]]; };
    const entra = (u, email) => { const c = this.credencial(u, email); return { json: { idToken: c.token, refreshToken: c.refresco, expiresIn: "3600", localId: u.uid } }; };
    if (op === "signUp") { if (this.usuarios[d.email]) return mal("EMAIL_EXISTS"); if (d.password.length < 6) return mal("WEAK_PASSWORD : Password should be at least 6 characters"); return entra(this.usuarios[d.email] = { uid: d.email.split("@")[0], clave: d.password, nombre: "", verificado: false }, d.email); }
    if (op === "signInWithPassword") { const u = this.usuarios[d.email]; return !u || u.clave !== d.password ? mal("INVALID_LOGIN_CREDENTIALS") : entra(u, d.email); }
    if (op === "sendOobCode") { this.mensajes.push([d.requestType, d.email || porToken(d.idToken)[0]]); return { json: {} }; }
    if (op === "update") { const [email, u] = porToken(d.idToken); if (!u) return mal("USER_NOT_FOUND"); if (d.displayName) u.nombre = d.displayName; if (d.password) { u.clave = d.password; return entra(u, email); } return { json: {} }; }
    if (op === "token") { const [, email, clave] = d.refresh_token.split(":"), u = this.usuarios[email]; if (!u || huella(u.clave) !== clave) return mal("TOKEN_EXPIRED"); const c = this.credencial(u, email); return { json: { id_token: c.token, refresh_token: c.refresco, expires_in: "3600", user_id: u.uid } }; }
    return mal("OPERATION_NOT_ALLOWED");
  }
  permite(quien, m, col, id, campos = []) {
    const caben = { datos: ["datos", "actualizado", "origen", "paso", "pasada"], perfiles: ["nombre", "actualizado"], bajas: ["nombre", "fecha"] }[col]; if (caben && campos.some(k => !caben.includes(k))) return false;
    if (col === "cuentas") return this.anteriorAbierta;
    if (!quien?.email_verified) return false; const yo = quien.sub, mio = yo === id, admin = !!this.docs[`permisos/${yo}`]?.admin?.booleanValue, baja = !!this.docs[`bajas/${id}`], lee = m === "GET";
    if (col === "datos") return m === "DELETE" ? admin && baja : !!id && mio && !baja;
    if (col === "perfiles") return m === "DELETE" ? admin && baja : lee ? admin || (!!id && mio) : mio && !baja;
    if (col === "permisos") return lee && !!id && mio;
    if (col === "bajas") return lee ? admin || (!!id && mio) : admin && !mio;
    return false;
  }
  responder(m, u, cabeceras, cuerpo) {
    if (u.host === "securetoken.googleapis.com") return this.auth("token", Object.fromEntries(new URLSearchParams(cuerpo)));
    if (u.host === "identitytoolkit.googleapis.com") return this.auth(u.pathname.split("accounts:")[1], JSON.parse(cuerpo));
    const ruta = decodeURIComponent(u.pathname.split("/documents/")[1] || ""), [col, id] = ruta.split("/"), t = cabeceras.authorization?.slice(7), quien = t ? JSON.parse(Buffer.from(t.split(".")[1], "base64url")) : null;
    if (!this.permite(quien, m, col, id, m === "PATCH" ? Object.keys(JSON.parse(cuerpo).fields) : [])) return { status: 403, json: { error: { status: "PERMISSION_DENIED" } } };
    if (m === "GET" && !id) return { json: { documents: Object.entries(this.docs).filter(([k]) => k.startsWith(col + "/")).map(([k, fields]) => ({ name: "x/" + k, fields })) } };
    if (m === "GET") return this.docs[ruta] ? { json: { name: "x/" + ruta, fields: this.docs[ruta] } } : { status: 404, json: {} };
    if (m === "DELETE") { delete this.docs[ruta]; return { json: {} }; }
    if (["datos", "cuentas"].includes(col)) this.escrituras++; const nuevos = JSON.parse(cuerpo).fields, mascara = u.searchParams.getAll("updateMask.fieldPaths");
    this.docs[ruta] = mascara.length ? { ...this.docs[ruta], ...nuevos } : nuevos; return { json: {} };
  }
  async atender(ruta) {
    const q = ruta.request(), u = new URL(q.url()); if (this.sinConexion || this.cortar?.(q.method(), u, q.postData())) return ruta.abort();
    return ruta.fulfill(await this.responder(q.method(), u, q.headers(), q.postData()));
  }
}
// Misma interfaz, pero con los emuladores oficiales de Firebase en esta computadora y las reglas de verdad (correr.js --emulador)
class NubeEmulador extends Nube {
  constructor(n) { super(); this.n = n; this.base = "http://127.0.0.1:8080/v1/projects/demo-estudio/databases/(default)/documents/"; this.authBase = "http://127.0.0.1:9099/"; this.uids = {}; }
  mail(email) { return email.replace("@", `.${this.n}@`); } // cada caso con sus propios emails
  async pedir(url, metodo = "GET", cuerpo, extra = {}) { const r = await fetch(url, { method: metodo, headers: { "Content-Type": "application/json", Authorization: "Bearer owner", ...extra }, body: cuerpo && (typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo)) }); return { status: r.status, json: await r.json().catch(() => ({})) }; }
  async reglas(archivo) { const r = await this.pedir("http://127.0.0.1:8080/emulator/v1/projects/demo-estudio:securityRules", "PUT", { rules: { files: [{ name: "firestore.rules", content: fs.readFileSync(path.join(RAIZ, "firebase", archivo), "utf8") }] } }); if (r.status !== 200) throw new Error("las reglas no se cargaron"); }
  async poner(id, nombre, datos, actualizado = "2026-01-02T00:00:00.000Z") {
    if (!this.uids[id]) { const r = await this.pedir(`${this.authBase}identitytoolkit.googleapis.com/v1/projects/demo-estudio/accounts`, "POST", { email: this.mail(emailDe(id)), password: CLAVE_PRUEBA, displayName: nombre, emailVerified: true }); this.uids[id] = r.json.localId; }
    if (datos !== undefined) await this.ponerDoc(`datos/${id}`, { actualizado: fecha(actualizado), datos: txt(aTexto(datos)), paso: txt("listo") });
  }
  async ponerAnterior(id, nombre, datos, actualizado = "2026-01-02T00:00:00.000Z") { this.anteriorAbierta = true; await this.ponerDoc(`cuentas/${id}`, { nombre: txt(nombre), actualizado: fecha(actualizado), datos: txt(aTexto(datos)) }); }
  real(ruta) { const [col, id] = ruta.split("/"); return col === "cuentas" ? `${ruta}--${this.n}` : `${col}/${this.uids[id] || id}`; }
  async ponerDoc(ruta, campos) { await this.pedir(this.base + this.real(ruta), "PATCH", { fields: campos }); }
  async leerDoc(ruta) { return (await this.pedir(this.base + this.real(ruta))).json.fields; }
  async pedirAnterior(id) { return this.leerDoc(`cuentas/${id}`); }
  async cerrarAnterior() { this.anteriorAbierta = false; } // con el emulador la cierra atender(), para no afectar a los casos que corren a la vez
  async crudo(id) { return (await this.leerDoc(`datos/${id}`))?.datos.stringValue; }
  async datos(id) { return JSON.parse(await this.crudo(id)); }
  async uid(id) { if (!this.uids[id]) { const r = await this.pedir(`${this.authBase}identitytoolkit.googleapis.com/v1/projects/demo-estudio/accounts:lookup`, "POST", { email: [this.mail(emailDe(id))] }); this.uids[id] = r.json.users?.[0].localId; } return this.uids[id]; }
  async tiene(id) { return !!await this.uid(id); }
  async confirmar(id) { const r = await this.pedir(`${this.authBase}emulator/v1/projects/demo-estudio/oobCodes`), m = r.json.oobCodes.filter(x => x.email === this.mail(emailDe(id)) && x.requestType === "VERIFY_EMAIL").at(-1); await fetch(m.oobLink); await this.uid(id); }
  async responder(m, u, cabeceras, cuerpo) {
    if (u.pathname.includes("/documents/cuentas") && !this.anteriorAbierta) return { status: 403, json: {} };
    const url = u.host === "firestore.googleapis.com" ? u.href.replace(/^.*\/documents\//, this.base).replace(/(\/cuentas\/[\w-]+)/, `$1--${this.n}`) : this.authBase + u.host + u.pathname + u.search, extra = { Authorization: cabeceras.authorization || "" };
    if (!cabeceras.authorization) delete extra.Authorization; if (cabeceras["content-type"]) extra["Content-Type"] = cabeceras["content-type"];
    const r = await fetch(url, { method: m, headers: extra, body: ["GET", "DELETE"].includes(m) ? undefined : (u.host === "firestore.googleapis.com" ? cuerpo : cuerpo || "").replace(/"email":"([^"@]+)@/, (x, a) => a.endsWith(`.${this.n}`) ? x : `"email":"${a}.${this.n}@`) }); return { status: r.status, json: await r.json().catch(() => ({})) };
  }
}
const HOSTS_NUBE = ["firestore.googleapis.com", "identitytoolkit.googleapis.com", "securetoken.googleapis.com"];

const SIN_RED = { server: "http://127.0.0.1:9", bypass: "127.0.0.1" };
const PANTALLAS = { celu: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, compu: { viewport: { width: 1366, height: 820 } } };
const SECCIONES = ["hoy", "oido", "ritmo", "partituras", "canciones", "asistente", "libros", "cursos", "mapa", "componer", "referentes", "acordes", "bocetos", "poesia", "lectura", "niveles", "registro"];

// Abre un "dispositivo" nuevo (sin datos guardados) conectado a la nube falsa que se le pase
async function dispositivo(navegador, url, { pantalla = "celu", nube = new Nube(), reloj = false } = {}) {
  const ctx = await navegador.newContext({ ...PANTALLAS[pantalla], locale: "es-AR", timezoneId: "America/Argentina/Buenos_Aires", serviceWorkers: "block" });
  await ctx.route(u => !u.href.startsWith(url), r => HOSTS_NUBE.includes(new URL(r.request().url()).host) ? nube.atender(r) : r.abort());
  const p = await ctx.newPage(); if (reloj) await p.clock.install({ time: new Date("2026-03-10T15:00:00-03:00") });
  const errores = []; // errores de JavaScript; los pedidos cortados a propósito no cuentan
  p.on("pageerror", e => errores.push(e.message));
  p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED/.test(m.text())) errores.push(m.text()); });
  const d = {
    p, nube, errores, url, cerrar: () => ctx.close(),
    abrir: () => p.goto(url + "/index.html"),
    // Entra con email y contraseña. Si la cuenta no existe, la crea desde las pantallas y confirma el email
    async entrar(nombre = "Prueba", { bienvenida = true } = {}) {
      if (p.url() === "about:blank") await d.abrir(); const id = nombre.toLowerCase().replace(/ /g, "-");
      if (await nube.tiene(id)) await d.ingresar(id); else { await d.crear(nombre); await nube.confirmar(id); await p.click("#inOk"); }
      if (!bienvenida) return p; await p.waitForSelector("#bOk, #mBtn"); if (await p.$("#bOk")) await p.click("#bOk");
      await p.waitForSelector("#mBtn"); return p;
    },
    async ingresar(id, clave = CLAVE_PRUEBA) { await p.fill("#inEmail", emailDe(id)); await p.fill("#inClave", clave); await p.click("#inOk"); },
    async crear(nombre, clave = CLAVE_PRUEBA) {
      if (await p.$("[data-modo=crear]")) await p.click("[data-modo=crear]");
      await p.fill("#inNombre", nombre); await p.fill("#inEmail", emailDe(nombre.toLowerCase().replace(/ /g, "-"))); await p.fill("#inClave", clave); await p.fill("#inClave2", clave); await p.click("#inOk"); await p.waitForSelector("#inReenviar");
    },
    // Deja el dispositivo como lo dejaba la versión anterior: con una cuenta por nombre abierta
    async usarAnterior(id, nombre, datos, estado = {}) {
      if (p.url() === "about:blank") await d.abrir();
      await p.evaluate(([id, nombre, datos, estado]) => { localStorage.setItem(`estudio-musical-v1:${id}`, JSON.stringify(datos)); localStorage.setItem("estudio-musical-cuenta", JSON.stringify({ id, nombre, subido: "2026-01-02T00:00:00.000Z", cambios: false, maestraOk: true, ...estado })); }, [id, nombre, datos, estado]);
      await p.reload(); await p.waitForSelector("#mBtn"); return p;
    },
    ir: s => p.evaluate(s => irA(s), s),
    // Espera a que se suba lo pendiente (la app espera 4 s sin cambios antes de subir)
    subir: () => p.evaluate(() => subirCuenta()),
  };
  return d;
}
module.exports = { buscarPlaywright, servir, dispositivo, Nube, NubeEmulador, CLAVE_PRUEBA, emailDe, SECCIONES, PANTALLAS, SIN_RED };
