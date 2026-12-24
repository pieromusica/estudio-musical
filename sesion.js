// =====================================================================
//  Sesión: ingreso con email y contraseña (Firebase Authentication por
//  REST, sin librerías). La contraseña va directo a Google y no se guarda
//  en ningún lado: acá queda sólo la credencial que renueva el ingreso.
// =====================================================================
const NUBE = { projectId: "estudio-musical-2fad9", apiKey: "AIzaSyAOAlX00AnrT98SjRf9L8wT2uUvr3QO1Zk" }; // identificadores públicos del proyecto Firebase (no son secretos): lo que protege los datos son las reglas (firebase/firestore.rules)
const nubeLista = () => !!(NUBE.projectId && NUBE.apiKey);
const CLAVE_SESION = "estudio-musical-sesion"; // { uid, email, nombre, verificado, token, vence, refresco, caida }. Con caida hay que volver a escribir la contraseña
const MIN_CLAVE = 8;

let sesionEnMemoria = null; // sólo si el dispositivo está tan lleno que no entra
function sesion() { if (sesionEnMemoria) return sesionEnMemoria; try { return JSON.parse(localStorage.getItem(CLAVE_SESION)); } catch (e) { return null; } }
function guardarSesion(s) {
  sesionEnMemoria = null; if (!s) return localStorage.removeItem(CLAVE_SESION);
  try { localStorage.setItem(CLAVE_SESION, JSON.stringify(s)); }
  catch (e) { try { DESCARTABLES.forEach(x => localStorage.removeItem(x)); localStorage.setItem(CLAVE_SESION, JSON.stringify(s)); } catch (e2) { localStorage.removeItem(CLAVE_SESION); sesionEnMemoria = s; } }
}
const sesionActiva = () => { const s = sesion(); return !!s && !s.caida; };

// ---------------- Errores ----------------
// codigo: SIN_CONEXION, SIN_SESION, SIN_PERMISO o el que manda Firebase
const errorNube = codigo => Object.assign(new Error(codigo), { codigo });
const TEXTOS_ERROR = {
  SIN_CONEXION: "No pude conectarme. Revisá la conexión y probá de nuevo.",
  INVALID_LOGIN_CREDENTIALS: "El email o la contraseña no coinciden.", INVALID_PASSWORD: "El email o la contraseña no coinciden.", EMAIL_NOT_FOUND: "El email o la contraseña no coinciden.",
  EMAIL_EXISTS: "Ya hay una cuenta con ese email. Ingresá con tu contraseña o recuperala.",
  INVALID_EMAIL: "Ese email no parece bien escrito.", MISSING_EMAIL: "Escribí tu email.", MISSING_PASSWORD: "Escribí tu contraseña.",
  WEAK_PASSWORD: "Esa contraseña es muy fácil. Probá con una más larga.", PASSWORD_DOES_NOT_MEET_REQUIREMENTS: "Esa contraseña es muy fácil. Probá con una más larga.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "Hubo demasiados intentos. Esperá unos minutos y probá de nuevo.", QUOTA_EXCEEDED: "Hoy ya se mandaron demasiados mensajes. Probá mañana.",
  USER_DISABLED: "Esta cuenta está deshabilitada. Escribile a quien administra la app.",
  OPERATION_NOT_ALLOWED: "El ingreso con email todavía no está activado.", CONFIGURATION_NOT_FOUND: "El ingreso con email todavía no está activado.", PASSWORD_LOGIN_DISABLED: "El ingreso con email todavía no está activado.",
  SIN_SESION: "Tu ingreso venció. Escribí tu contraseña de nuevo.", SIN_PERMISO: "Tu cuenta no tiene permiso para hacer eso.",
};
const textoError = e => TEXTOS_ERROR[e?.codigo] || "Algo no salió bien. Probá de nuevo en un momento.";

// ---------------- Firebase Authentication (REST) ----------------
async function pedirJSON(url, opciones) {
  let r; try { r = await fetch(url, opciones); } catch (e) { throw errorNube("SIN_CONEXION"); }
  const j = await r.json().catch(() => ({})); if (r.ok) return j;
  throw errorNube(String(j.error?.message || j.error || `HTTP_${r.status}`).split(/[\s:]/)[0]); // "WEAK_PASSWORD : detalle"
}
const authPedir = (operacion, cuerpo) => pedirJSON(`https://identitytoolkit.googleapis.com/v1/accounts:${operacion}?key=${NUBE.apiKey}`,
  { method: "POST", headers: { "Content-Type": "application/json", "X-Firebase-Locale": "es" }, body: JSON.stringify(cuerpo) });
function leerToken(t) {
  const c = atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")); return JSON.parse(new TextDecoder().decode(Uint8Array.from(c, x => x.charCodeAt(0))));
}
function anotarSesion(token, refresco, dura) {
  const d = leerToken(token), antes = sesion();
  const s = { uid: d.user_id || d.sub, email: d.email || "", nombre: d.name || (antes?.uid === (d.user_id || d.sub) && antes.nombre) || "", verificado: d.email_verified === true, token, refresco, vence: Date.now() + Number(dura || 3600) * 1000 };
  guardarSesion(s); return s;
}
let renovando = null;
// Credencial para hablar con la nube. Dura una hora y se renueva sola; si Firebase la rechaza, hay que volver a ingresar
function tokenVigente(forzar = false) {
  const s = sesion(); if (!s || s.caida) return Promise.reject(errorNube("SIN_SESION"));
  if (!forzar && s.vence - Date.now() > 60000) return Promise.resolve(s.token);
  return renovando ||= renovarSesion(s).finally(() => renovando = null);
}
async function renovarSesion(s) {
  try {
    const j = await pedirJSON(`https://securetoken.googleapis.com/v1/token?key=${NUBE.apiKey}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: s.refresco }).toString() });
    if (sesion()?.uid !== s.uid) throw errorNube("SIN_SESION"); // se cerró la sesión mientras tanto
    return anotarSesion(j.id_token, j.refresh_token, j.expires_in).token;
  } catch (e) {
    if (!["TOKEN_EXPIRED", "USER_DISABLED", "USER_NOT_FOUND", "INVALID_REFRESH_TOKEN", "MISSING_REFRESH_TOKEN", "INVALID_GRANT_TYPE"].includes(e.codigo)) throw e;
    if (sesion()?.uid === s.uid) guardarSesion({ ...s, caida: true }); throw errorNube("SIN_SESION");
  }
}
async function sesionCrear(nombre, email, clave) {
  const j = await authPedir("signUp", { email, password: clave, returnSecureToken: true }); guardarSesion(null);
  const s = anotarSesion(j.idToken, j.refreshToken, j.expiresIn); s.nombre = nombre; guardarSesion(s);
  await sesionNombre(nombre).catch(() => {}); // si falla, el nombre se completa al abrir la cuenta
  return s;
}
async function sesionIngresar(email, clave) {
  const j = await authPedir("signInWithPassword", { email, password: clave, returnSecureToken: true }); return anotarSesion(j.idToken, j.refreshToken, j.expiresIn);
}
async function sesionNombre(nombre) {
  await authPedir("update", { idToken: await tokenVigente(), displayName: nombre, returnSecureToken: false }); const s = sesion(); if (s) guardarSesion({ ...s, nombre });
}
const mandarConfirmacion = async () => authPedir("sendOobCode", { requestType: "VERIFY_EMAIL", idToken: await tokenVigente() });
// Se responde lo mismo haya o no una cuenta con ese email, para no revelar quién usa la app
async function mandarRecuperacion(email) {
  try { await authPedir("sendOobCode", { requestType: "PASSWORD_RESET", email }); } catch (e) { if (e.codigo !== "EMAIL_NOT_FOUND") throw e; }
}
async function sesionConfirmada() { await tokenVigente(true); return sesion().verificado; }
async function sesionCambiarClave(actual, nueva) {
  const s = sesion(); await sesionIngresar(s.email, actual); // Firebase pide un ingreso reciente
  const j = await authPedir("update", { idToken: await tokenVigente(), password: nueva, returnSecureToken: true });
  if (j.idToken) anotarSesion(j.idToken, j.refreshToken, j.expiresIn);
}
