// =====================================================================
//  Prueba las reglas de Firebase (carpeta firebase/) con el emulador
//  oficial de Firestore, en esta computadora. No toca el proyecto real:
//  usa el proyecto inventado "demo-estudio". Uso:
//    npm i -g firebase-tools        (necesita Java)
//    cd firebase && firebase emulators:exec --only firestore --project demo-estudio "node ../pruebas/reglas.js"
// =====================================================================
const fs = require("fs"), path = require("path");
const HOST = process.env.FIRESTORE_EMULATOR_HOST; if (!HOST) { console.error("Falta el emulador. Mirá cómo se usa al principio de este archivo."); process.exit(2); }
const PROYECTO = "demo-estudio", BASE = `http://${HOST}/v1/projects/${PROYECTO}/databases/(default)/documents`;
const leerReglas = n => fs.readFileSync(path.join(__dirname, "..", "firebase", n), "utf8");
const b64 = x => Buffer.from(JSON.stringify(x)).toString("base64url");
// El emulador acepta credenciales sin firma: alcanza para simular quién hace el pedido
const credencial = (uid, verificado = true) => `${b64({ alg: "none", typ: "JWT" })}.${b64({ iss: `https://securetoken.google.com/${PROYECTO}`, aud: PROYECTO, sub: uid, user_id: uid, email: `${uid}@ejemplo.invalid`, email_verified: verificado, iat: 1, exp: 4102444800, firebase: { sign_in_provider: "password" } })}.`;
const QUIEN = { nadie: null, ana: credencial("ana"), beto: credencial("beto"), sinConfirmar: credencial("ana", false), profe: credencial("profe"), admin: credencial("admin"), suspendida: credencial("suspendida"), consola: "owner" };
const pedir = async (quien, metodo, ruta, campos, consulta = "") => {
  const r = await fetch(`${BASE}/${ruta}${consulta}`, { method: metodo, headers: { "Content-Type": "application/json", ...(QUIEN[quien] ? { Authorization: `Bearer ${QUIEN[quien]}` } : {}) }, body: campos ? JSON.stringify({ fields: campos }) : undefined });
  return r.status;
};
const s = stringValue => ({ stringValue }), si = { booleanValue: true }, ya = { timestampValue: "2026-01-01T00:00:00Z" };
const perfil = { nombre: s("Alguien"), actualizado: ya }, datos = { datos: s('{"schema":1}'), actualizado: ya }, baja = { nombre: s("Alguien"), fecha: ya };
async function publicar(reglas) {
  const r = await fetch(`http://${HOST}/emulator/v1/projects/${PROYECTO}:securityRules`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content: reglas }] } }) });
  if (!r.ok) throw new Error(`Las reglas no compilan: ${await r.text()}`);
}
async function sembrar() {
  await fetch(`http://${HOST}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`, { method: "DELETE" });
  for (const u of ["ana", "beto", "profe", "admin", "suspendida"]) { await pedir("consola", "PATCH", `perfiles/${u}`, perfil); await pedir("consola", "PATCH", `datos/${u}`, datos); }
  await pedir("consola", "PATCH", "permisos/admin", { admin: si, profesor: si }); await pedir("consola", "PATCH", "permisos/profe", { profesor: si });
  await pedir("consola", "PATCH", "bajas/suspendida", baja); await pedir("consola", "PATCH", "cuentas/vieja", { nombre: s("Vieja"), datos: s("{}") }); await pedir("consola", "PATCH", "cuentas/_admin", { clave: s("x") });
}
const NO = 403, OK = 200;
const COMUNES = [
  // sin ingresar no se lee ni se escribe nada
  ...["perfiles/ana", "datos/ana", "permisos/admin", "bajas/suspendida", "otra/cosa"].flatMap(r => [["nadie", "GET", r, null, NO], ["nadie", "PATCH", r, datos, NO], ["nadie", "DELETE", r, null, NO]]),
  ...["perfiles", "datos", "permisos", "bajas"].map(r => ["nadie", "GET", r, null, NO]),
  // con el email sin confirmar, tampoco
  ["sinConfirmar", "GET", "datos/ana", null, NO], ["sinConfirmar", "PATCH", "datos/ana", datos, NO], ["sinConfirmar", "GET", "perfiles/ana", null, NO], ["sinConfirmar", "PATCH", "perfiles/ana", perfil, NO],
  // cada persona, lo suyo
  ["ana", "GET", "datos/ana", null, OK], ["ana", "PATCH", "datos/ana", datos, OK], ["ana", "GET", "perfiles/ana", null, OK], ["ana", "PATCH", "perfiles/ana", perfil, OK], ["ana", "GET", "permisos/ana", null, 404], ["ana", "GET", "bajas/ana", null, 404],
  ["ana", "PATCH", "datos/ana", { ...datos, origen: s("vieja"), paso: s("listo"), pasada: ya }, OK],
  // nunca lo de otra persona, ni siquiera con permiso de profesor o de administrador
  ...["ana", "profe", "admin"].flatMap(q => [[q, "GET", "datos/beto", null, NO], [q, "PATCH", "datos/beto", datos, NO], [q, "DELETE", "datos/beto", null, NO], [q, "PATCH", "perfiles/beto", perfil, NO], [q, "GET", "datos", null, NO]]),
  ["ana", "GET", "perfiles/beto", null, NO], ["ana", "GET", "perfiles", null, NO], ["profe", "GET", "perfiles", null, NO], ["ana", "DELETE", "datos/ana", null, NO],
  // nadie se da permisos, ni el administrador desde la app
  ...["ana", "profe", "admin"].flatMap(q => [[q, "PATCH", `permisos/${q}`, { admin: si, profesor: si }, NO], [q, "PATCH", "permisos/beto", { admin: si }, NO], [q, "DELETE", `permisos/${q}`, null, NO]]), ["ana", "GET", "permisos/admin", null, NO], ["admin", "GET", "permisos/admin", null, OK],
  // no se cuelan campos ni tipos raros
  ["ana", "PATCH", "perfiles/ana", { ...perfil, admin: si }, NO], ["ana", "PATCH", "datos/ana", { ...datos, profesor: si }, NO], ["ana", "PATCH", "datos/ana", { datos: { integerValue: 1 }, actualizado: ya }, NO], ["ana", "PATCH", "perfiles/ana", { nombre: s(""), actualizado: ya }, NO], ["ana", "PATCH", "perfiles/ana", { nombre: s("x".repeat(81)), actualizado: ya }, NO],
  // bajas: sólo el administrador, y nunca la suya
  ["ana", "PATCH", "bajas/beto", baja, NO], ["profe", "PATCH", "bajas/beto", baja, NO], ["admin", "PATCH", "bajas/admin", baja, NO], ["admin", "GET", "bajas", null, OK], ["admin", "GET", "perfiles", null, OK], ["ana", "GET", "bajas", null, NO],
  // una cuenta de baja deja de leer y de guardar, y no se readmite sola
  ["suspendida", "GET", "datos/suspendida", null, NO], ["suspendida", "PATCH", "datos/suspendida", datos, NO], ["suspendida", "PATCH", "perfiles/suspendida", perfil, NO], ["suspendida", "GET", "bajas/suspendida", null, OK], ["suspendida", "DELETE", "bajas/suspendida", null, NO],
  // borrar: sólo cuentas que ya están de baja
  ["admin", "DELETE", "perfiles/ana", null, NO], ["admin", "PATCH", "bajas/beto", baja, OK], ["beto", "GET", "datos/beto", null, NO], ["admin", "DELETE", "bajas/beto", null, OK], ["beto", "GET", "datos/beto", null, OK],
  ["admin", "DELETE", "datos/suspendida", null, OK], ["admin", "DELETE", "perfiles/suspendida", null, OK],
];
const CERRADA = [["nadie", "GET", "cuentas/vieja", null, NO], ["nadie", "GET", "cuentas", null, NO], ["nadie", "PATCH", "cuentas/vieja", { nombre: s("x") }, NO], ["nadie", "DELETE", "cuentas/vieja", null, NO], ["ana", "GET", "cuentas/vieja", null, NO], ["admin", "GET", "cuentas/vieja", null, NO], ["admin", "GET", "cuentas/_admin", null, NO], ["admin", "PATCH", "cuentas/_admin", { clave: s("y") }, NO]];
const ABIERTA = [["nadie", "GET", "cuentas/vieja", null, OK], ["nadie", "GET", "cuentas", null, OK], ["nadie", "PATCH", "cuentas/vieja", { nombre: s("x"), datos: s("{}") }, OK], ["ana", "GET", "cuentas/_admin", null, OK]];
(async () => {
  let mal = 0, n = 0;
  for (const [archivo, extra] of [["firestore.rules", CERRADA], ["firestore-transicion.rules", ABIERTA]]) {
    await publicar(leerReglas(archivo)); await sembrar();
    for (const [q, m, r, c, esperado] of [...COMUNES, ...extra]) { n++; const dio = await pedir(q, m, r, c); if (dio !== esperado) { mal++; console.log(`FALLA  ${archivo}: ${q} ${m} ${r} dio ${dio} y tenía que dar ${esperado}`); } }
  }
  const sinCuentas = t => t.replace(/\n    \/\/ SÓLO MIENTRAS[\s\S]*?\n    }\n|\n    \/\/ Lo que no está nombrado.*\n/, "\n"); n++;
  if (sinCuentas(leerReglas("firestore.rules")) !== sinCuentas(leerReglas("firestore-transicion.rules"))) { mal++; console.log("FALLA  las dos versiones difieren en algo más que la base anterior"); }
  console.log(`${n - mal} de ${n} comprobaciones de las reglas bien.`); process.exit(mal ? 1 : 0);
})();
