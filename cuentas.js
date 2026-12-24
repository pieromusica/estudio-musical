// =====================================================================
//  Cuentas: cuál está activa en este dispositivo y cómo se guarda en la
//  nube (Firestore por REST, sin librerías). Cada cuenta es una copia
//  completa de `db`: queda en este dispositivo y en el documento datos/{uid}.
//  Quién puede leer o cambiar cada cosa lo deciden las reglas del servidor
//  (firebase/firestore.rules), no este código.
//    sesion.js           ingreso con email y contraseña
//    ingreso.js          pantallas para entrar o crear la cuenta
//    perfil.js           pantalla "Tu cuenta"
//    administracion.js   panel Cuentas
//    cuenta-anterior.js  cuentas viejas por nombre y cómo pasan a email
// =====================================================================
const CLAVE_CUENTA = "estudio-musical-cuenta"; // { id, uid, nombre, subido, cambios, recuperar, permisos, origen }. Sin uid es una cuenta anterior, por nombre. Con recuperar no se sube nada hasta poder leer la cuenta de la nube, y gana la nube
const CLAVE_RESERVA = "estudio-musical-reserva"; // lugar apartado: con el dispositivo lleno, igual se puede anotar el estado de la cuenta
const ID_LOCAL = "local"; // única cuenta posible si la app se usa sin nube (NUBE vacío)
function cuentaActiva() { try { return JSON.parse(localStorage.getItem(CLAVE_CUENTA)); } catch (e) { return null; } }
function fijarCuenta(c) {
  if (!c) return localStorage.removeItem(CLAVE_CUENTA);
  try { localStorage.setItem(CLAVE_CUENTA, JSON.stringify(c)); if (!localStorage.getItem(CLAVE_RESERVA)) localStorage.setItem(CLAVE_RESERVA, "·".repeat(1000)); }
  catch (e) { try { localStorage.removeItem(CLAVE_RESERVA); localStorage.setItem(CLAVE_CUENTA, JSON.stringify(c)); } catch (e2) { /* ni con la reserva: guardarLocal ya avisó */ } }
}
const CUENTA = { estado: "local", sincronizado: false, pendiente: false }; // estado: ver ESTADOS_NUBE
const permisos = () => cuentaActiva()?.permisos || {}; // sólo decide qué se muestra: el permiso real lo controla el servidor
const esAdmin = () => !!permisos().admin;

// ---------------- Firestore (REST) ----------------
const DOCS = `https://firestore.googleapis.com/v1/projects/${NUBE.projectId}/databases/(default)/documents`;
// Devuelve el documento (o la lista), o null si no existe
async function nubePedir(ruta, opciones = {}, reintento = false) {
  const token = await tokenVigente(reintento); let r;
  try { r = await fetch(`${DOCS}/${ruta}`, { ...opciones, headers: { Authorization: `Bearer ${token}`, ...(opciones.body ? { "Content-Type": "application/json" } : {}) } }); } catch (e) { throw errorNube("SIN_CONEXION"); }
  if (r.status === 401 && !reintento) return nubePedir(ruta, opciones, true);
  if (r.status === 404) return null;
  if (!r.ok) throw errorNube(r.status === 403 ? "SIN_PERMISO" : r.status === 401 ? "SIN_SESION" : `HTTP_${r.status}`);
  return r.json();
}
// Escribe sólo los campos indicados: los demás del documento quedan como están
const nubeEscribir = (ruta, campos, keepalive = false) => {
  const body = JSON.stringify({ fields: campos });
  return nubePedir(`${ruta}?${Object.keys(campos).map(k => `updateMask.fieldPaths=${k}`).join("&")}`, { method: "PATCH", body, keepalive: keepalive && body.length < 60000 });
};
const nubeBorrar = ruta => nubePedir(ruta, { method: "DELETE" });
async function nubeListar(coleccion) {
  const docs = []; let sigue = "";
  do { const r = await nubePedir(`${coleccion}?pageSize=300${sigue ? `&pageToken=${encodeURIComponent(sigue)}` : ""}`); docs.push(...(r?.documents || [])); sigue = r?.nextPageToken; } while (sigue);
  return docs.map(d => ({ id: d.name.split("/").pop(), campos: d.fields || {} }));
}
const cTexto = v => ({ stringValue: v }), cFecha = (f = new Date().toISOString()) => ({ timestampValue: f });

// Lee los campos de una cuenta. ilegible: hay algo guardado, pero dañado o de una versión más nueva
function leerCampos(f) {
  let datos = null, ilegible = false; const crudo = f.datos?.stringValue;
  if (crudo && crudo !== "null") { try { datos = prepararDatos(JSON.parse(crudo)); } catch (e) {} ilegible = !datos; }
  return { nombre: f.nombre?.stringValue, actualizado: f.actualizado?.timestampValue, origen: f.origen?.stringValue, paso: f.paso?.stringValue, crudo, datos, ilegible };
}
async function cuentaLeer(c) {
  if (!c.uid) return anteriorLeer(c.id);
  const d = await nubePedir(`datos/${c.uid}`); return d && leerCampos(d.fields || {});
}
async function cuentaEscribir(c, datos, keepalive = false) {
  if (!c.uid) return anteriorEscribir(c, datos, keepalive);
  await nubeEscribir(`datos/${c.uid}`, { datos: cTexto(JSON.stringify(datos)), actualizado: cFecha(), paso: cTexto("listo") }, keepalive);
}
async function perfilEscribir(c) {
  await nubeEscribir(`perfiles/${c.uid}`, { nombre: cTexto((c.nombre || "Sin nombre").slice(0, 80)), actualizado: cFecha() });
  const c2 = cuentaActiva(); if (c2?.uid === c.uid) fijarCuenta({ ...c2, perfilDia: hoyISO() });
}
async function permisosLeer(uid) { const f = (await nubePedir(`permisos/${uid}`))?.fields || {}; return { admin: f.admin?.booleanValue === true, profesor: f.profesor?.booleanValue === true }; }
const estaDeBaja = async uid => !!await nubePedir(`bajas/${uid}`);

// Lo que depende del dispositivo (PDF vinculados y sus tapas) no se sube
function paraSubir(d) {
  const c = JSON.parse(JSON.stringify(d)); Object.values(c.libros || {}).forEach(l => { delete l.portada; delete l.pdfNombre; delete l.paginaLeida; }); return c;
}
function conLoLocal(remoto, local) {
  Object.entries(local?.libros || {}).forEach(([k, l]) => { const r = (remoto.libros ||= {})[k] ||= {}; ["portada", "pdfNombre", "paginaLeida"].forEach(p => { if (l[p] !== undefined) r[p] = l[p]; }); });
  return remoto;
}

// ---------------- Sincronización ----------------
let tSubir = null;
// Con subir = false sólo anota que hay algo para subir (lo usa el temporizador, para no gastar la nube a cada rato)
function marcarCambios(subir = true) {
  const c = cuentaActiva(); if (!c) return;
  if (!CUENTA.sincronizado && nubeLista()) { CUENTA.pendiente = true; return; } // hasta comparar con la nube, no pisarla
  if (!c.cambios) { c.cambios = true; fijarCuenta(c); }
  if (!nubeLista() || !subir) return;
  clearTimeout(tSubir); tSubir = setTimeout(subirCuenta, 4000);
}
// La sesión abierta es de otra persona (o no hay): la cuenta activa no se puede sincronizar
const sinSesionPropia = c => c.uid && (!sesionActiva() || sesion().uid !== c.uid);
const estadoError = (c, e) => pintarCuenta(e.codigo === "SIN_SESION" ? "ingresar" : e.codigo === "SIN_PERMISO" && !c.uid ? "cerrada" : "error");
async function subirCuenta(keepalive = false) {
  const c = cuentaActiva(); if (!c || !nubeLista() || !c.cambios || c.recuperar || !db.ajustes?.configurado) return; // cuentas a medio crear o a medio recuperar no se suben
  if (sinSesionPropia(c)) return pintarCuenta("ingresar");
  clearTimeout(tSubir); pintarCuenta("subiendo");
  try { await cuentaEscribir(c, paraSubir(db), keepalive); const c2 = cuentaActiva(); if (c2?.id === c.id) { c2.cambios = false; c2.subido = localAlDia ? new Date().toISOString() : null; fijarCuenta(c2); } pintarCuenta("ok"); }
  catch (e) { estadoError(c, e); }
}
// Al abrir la app: si en la nube hay algo más nuevo y acá no hay cambios sin subir, se trae
async function bajarCuenta() {
  const c = cuentaActiva(); if (!c || !nubeLista() || T.corriendo) { CUENTA.sincronizado = true; return; }
  const fin = () => { CUENTA.sincronizado = true; if (CUENTA.pendiente) { CUENTA.pendiente = false; marcarCambios(); } };
  if (sinSesionPropia(c)) { fin(); return pintarCuenta("ingresar"); }
  try {
    const r = await cuentaLeer(c), ahora = cuentaActiva(); if (ahora?.id !== c.id) return; // se cambió de cuenta mientras tanto
    c.cambios = ahora.cambios;
    if (r?.ilegible) {
      fijarCuenta({ ...cuentaActiva(), recuperar: true }); CUENTA.sincronizado = true; pintarCuenta("error");
      if (!c.recuperar) avisar("No puedo leer tu cuenta de la nube", "Lo que hagas queda en este dispositivo, pero no se sube para no pisar lo que hay guardado. Recargá la página y, si sigue igual, avisale a quien administra la app.");
      return;
    }
    if (c.cambios && !c.recuperar) { fin(); return subirCuenta(); }
    const recuperar = c.recuperar; delete c.recuperar;
    if (!r || !r.datos) { c.cambios = true; fijarCuenta(c); fin(); return subirCuenta(); }
    if (recuperar && c.cambios) await guardarPrevia().catch(() => {}); // lo hecho mientras tanto queda para volver desde Registro
    if (recuperar || !c.subido || r.actualizado > c.subido) { db = conLoLocal(r.datos, db); c.subido = guardarLocal() ? r.actualizado : null; c.cambios = false; fijarCuenta(c); CUENTA.pendiente = false; pintarRacha(); render(); }
    pintarCuenta("ok"); fin();
  } catch (e) {
    if (e.codigo === "SIN_PERMISO" && c.uid && await estaDeBaja(c.uid).catch(() => false)) return cuentaSuspendida();
    estadoError(c, e); fin();
  } finally { if (c.uid) actualizarCuenta(c.uid); } // al final: lo de arriba vuelve a escribir la cuenta activa
}
// Nombre y permisos pueden haber cambiado en otro dispositivo o en la consola. La última actividad se anota una vez por día
async function actualizarCuenta(uid) {
  if (cuentaActiva()?.uid !== uid) return; let p; try { p = await permisosLeer(uid); } catch (e) { return; }
  const c = cuentaActiva(); if (c?.uid !== uid) return; const nombre = sesion()?.nombre || c.nombre, igual = JSON.stringify(p) === JSON.stringify(c.permisos) && nombre === c.nombre;
  if (!igual) { fijarCuenta({ ...c, permisos: p, nombre }); pintarCuenta(); if (["perfil", "cuentas"].includes(tab)) render(); }
  if (c.perfilDia !== hoyISO()) await perfilEscribir({ ...c, nombre }).catch(() => {});
}
function cuentaSuspendida() {
  CUENTA.sincronizado = true; salirDeCuenta();
  return avisar("Tu cuenta está dada de baja", "La persona que administra la app la suspendió. Tu progreso sigue guardado: si te readmiten, volvés a entrar con el mismo email.");
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") subirCuenta(true);
  else bajarCuenta();
});

// ---------------- Abrir y dejar una cuenta ----------------
const claveEstado = id => `${CLAVE_CUENTA}:${id}`; // qué quedó sin subir de una cuenta que no está activa
const leerJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const datosLocales = id => { try { return prepararDatos(leerJSON(`${CLAVE}:${id}`)); } catch (e) { return null; } };
// Deja activa la cuenta de la sesión. r: lo leído de la nube (null si todavía no hay nada)
async function abrirCuenta(s, r, { vacia = false } = {}) {
  const local = vacia ? null : datosLocales(s.uid), estado = leerJSON(claveEstado(s.uid)); let datos, cambios = !r?.datos, aparte = null;
  if (r?.datos && local && estado?.cambios && !(r.actualizado > (estado.subido || ""))) { datos = local; cambios = true; } // quedó algo sin subir y la nube no cambió
  else if (r?.datos) { if (local && estado?.cambios) aparte = local; datos = conLoLocal(r.datos, local); }
  else datos = local;
  if (r?.origen) aparte = await traerDeAnterior(r.origen, s.uid, datos) || aparte;
  const sinDueño = !datos && !cuentaActiva() && db.ajustes?.configurado && !localStorage.getItem(`${CLAVE}:migrado`);
  if (sinDueño && await confirmar("¿Pasar tu progreso a esta cuenta?", "Es el que ya tenés en este dispositivo.", { ok: "Pasarlo", cancelar: "Empezar de cero" })) { datos = db; localStorage.setItem(`${CLAVE}:migrado`, "1"); }
  datos ||= dbVacia(); if (!datos.usuarios[0].nombre) datos.usuarios[0].nombre = s.nombre;
  dejarCuenta(); localStorage.removeItem(claveEstado(s.uid));
  fijarCuenta({ id: s.uid, uid: s.uid, nombre: s.nombre || datos.usuarios[0].nombre, subido: cambios ? estado?.subido || null : r.actualizado, cambios, permisos: estado?.permisos || {}, origen: r?.origen });
  db = datos; db.libros ||= {}; db.ajustes ||= {}; O.nivel = null; editando = null; RT.res = null; cnParar(); CN.vista = "lista"; CN.id = null; AS.hist = null; CP.lista = null;
  CUENTA.sincronizado = true; CUENTA.pendiente = false;
  if (!guardarLocal()) fijarCuenta({ ...cuentaActiva(), subido: null }); // no entró: la próxima vez se vuelve a bajar
  if (aparte) await PDFS.put(clavePrevia(), { fecha: new Date().toISOString(), datos: JSON.stringify(aparte) }).catch(() => {});
  pintarRacha(); pintarCuenta("ok"); irA("hoy");
  if (cambios) subirCuenta(); actualizarCuenta(s.uid);
  if (aparte) avisar("Guardé una copia aparte", "En este dispositivo había práctica que no estaba en tu cuenta. No se mezcló con lo demás. Si la necesitás, en Registro tocá «Volver a la copia».");
}
// La cuenta deja de estar activa; sus datos quedan en este dispositivo con lo que falte subir anotado
function dejarCuenta() {
  if (T.corriendo) pausarTimer();
  const c = cuentaActiva(); if (c?.uid) { try { localStorage.setItem(claveEstado(c.uid), JSON.stringify({ subido: c.subido, cambios: c.cambios, permisos: c.permisos })); } catch (e) {} }
  clearTimeout(tSubir); fijarCuenta(null);
}
function salirDeCuenta() {
  IN.email = sesion()?.email || ""; IN.modo = "ingresar"; IN.paso = null;
  dejarCuenta(); guardarSesion(null); db = cargar(); AS.hist = null; CP.lista = null; pintarCuenta(); render();
}

// ---------------- Lo que se ve de la cuenta ----------------
const ESTADOS_NUBE = { local: "Guardado en este dispositivo", subiendo: "Guardando…", ok: "Guardado en la nube", error: "Sin conexión: se guarda al volver", ingresar: "Volvé a ingresar para guardar en la nube", cerrada: "Esta cuenta ya no se guarda en la nube" };
const inicialesCuenta = n => (n || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
function pintarCuenta(estado) {
  const antes = CUENTA.estado; if (estado) CUENTA.estado = estado;
  const el = document.getElementById("cuentaBtn"); if (!el) return; const c = cuentaActiva();
  el.hidden = !c; const r = document.getElementById("streakBadge"); if (r) r.hidden = !c;
  document.querySelectorAll('[data-tab="cuentas"],[data-ir="cuentas"]').forEach(b => b.hidden = !esAdmin());
  if (!c) return;
  el.innerHTML = `<span class="sync ${CUENTA.estado}"></span><span class="cuenta-n">${esc(c.nombre)}</span>`; el.title = `${ESTADOS_NUBE[CUENTA.estado]}. Tocá para ver tu cuenta.`;
  const pide = x => ["ingresar", "cerrada"].includes(x); if (pide(antes) !== pide(CUENTA.estado) && ["hoy", "perfil"].includes(tab) && !T.corriendo) render();
}
// Aviso en Hoy cuando falta un paso para que la cuenta se guarde bien
function avisoCuenta() {
  const c = cuentaActiva(), s = sesion(); if (!c || !nubeLista()) return "";
  const caja = (titulo, texto, boton) => `<div class="card aviso-cuenta"><div class="grow"><b>${titulo}</b><p class="small muted">${texto}</p></div><button class="btn primary" data-ingreso>${boton}</button></div>`;
  if (c.uid) return CUENTA.estado === "ingresar" ? caja("Volvé a ingresar", "Lo que hagas queda en este dispositivo y se sube a tu cuenta cuando ingreses.", "Ingresar") : "";
  if (s && !s.caida) return caja(s.verificado ? "Falta copiar tu progreso" : "Falta confirmar tu email", s.verificado ? "Tu cuenta nueva está lista. Sólo queda pasar lo que ya tenés." : `Abrí el mensaje que llegó a ${esc(s.email)}. Mientras tanto podés seguir practicando.`, "Seguir");
  return caja("Tu cuenta ahora lleva email y contraseña", "Así nadie más puede ver ni cambiar tu progreso. Se copia todo lo que ya tenés.", "Pasar mi cuenta");
}
document.addEventListener("click", ev => { if (ev.target.closest("[data-ingreso]")) abrirIngreso(); });
