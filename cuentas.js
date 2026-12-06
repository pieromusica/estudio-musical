// =====================================================================
//  Cuentas por nombre (sin contraseña). Cada cuenta es una copia completa
//  de `db`. Se guarda en este dispositivo y, si NUBE está completo, en
//  Firestore (API REST, sin librerías): colección "cuentas", un documento
//  por cuenta. Cualquiera que escriba un nombre entra a esa cuenta.
// =====================================================================
const NUBE = { projectId: "estudio-musical-2fad9", apiKey: "AIzaSyAOAlX00AnrT98SjRf9L8wT2uUvr3QO1Zk" }; // identificadores públicos del proyecto Firebase (no son secretos)
const CLAVE_CUENTA = "estudio-musical-cuenta"; // { id, nombre, subido, cambios }
const nubeLista = () => !!(NUBE.projectId && NUBE.apiKey);
const idCuenta = n => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").slice(0, 60);
function cuentaActiva() { try { return JSON.parse(localStorage.getItem(CLAVE_CUENTA)); } catch (e) { return null; } }
function fijarCuenta(c) { c ? localStorage.setItem(CLAVE_CUENTA, JSON.stringify(c)) : localStorage.removeItem(CLAVE_CUENTA); }
const CUENTA = { estado: "local", lista: null, sincronizado: false, pendiente: false }; // estado: local | subiendo | ok | error

// ---------------- Firestore (REST) ----------------
const baseNube = () => `https://firestore.googleapis.com/v1/projects/${NUBE.projectId}/databases/(default)/documents/cuentas`;
async function nubeLeer(id) {
  const r = await fetch(`${baseNube()}/${id}?key=${NUBE.apiKey}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Nube ${r.status}`);
  const f = (await r.json()).fields || {};
  return { nombre: f.nombre?.stringValue, actualizado: f.actualizado?.timestampValue, datos: JSON.parse(f.datos?.stringValue || "null") };
}
async function nubeEscribir(id, nombre, datos, keepalive = false) {
  const cuerpo = JSON.stringify({ fields: { nombre: { stringValue: nombre }, actualizado: { timestampValue: new Date().toISOString() }, datos: { stringValue: JSON.stringify(datos) } } });
  const r = await fetch(`${baseNube()}/${id}?key=${NUBE.apiKey}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: cuerpo, keepalive: keepalive && cuerpo.length < 60000 });
  if (!r.ok) throw new Error(`Nube ${r.status}`);
}
async function nubeListar() {
  const r = await fetch(`${baseNube()}?key=${NUBE.apiKey}&pageSize=300&mask.fieldPaths=nombre&mask.fieldPaths=actualizado`);
  if (!r.ok) throw new Error(`Nube ${r.status}`);
  return ((await r.json()).documents || []).map(d => ({ id: d.name.split("/").pop(), nombre: d.fields?.nombre?.stringValue || d.name.split("/").pop(), actualizado: d.fields?.actualizado?.timestampValue || "" }))
    .sort((a, b) => b.actualizado.localeCompare(a.actualizado));
}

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
function marcarCambios() {
  const c = cuentaActiva(); if (!c) return;
  if (!CUENTA.sincronizado && nubeLista()) { CUENTA.pendiente = true; return; } // hasta comparar con la nube, no pisarla
  if (!c.cambios) { c.cambios = true; fijarCuenta(c); }
  if (!nubeLista()) return;
  clearTimeout(tSubir); tSubir = setTimeout(subirCuenta, 4000);
}
async function subirCuenta(keepalive = false) {
  const c = cuentaActiva(); if (!c || !nubeLista() || !c.cambios || !db.ajustes?.configurado) return; // cuentas a medio crear no se suben
  clearTimeout(tSubir); pintarCuenta("subiendo");
  try { await nubeEscribir(c.id, c.nombre, paraSubir(db), keepalive); const c2 = cuentaActiva(); if (c2?.id === c.id) { c2.cambios = false; c2.subido = new Date().toISOString(); fijarCuenta(c2); } pintarCuenta("ok"); }
  catch (e) { pintarCuenta("error"); }
}
// Al abrir la app: si en la nube hay algo más nuevo y acá no hay cambios sin subir, se trae
async function bajarCuenta() {
  const c = cuentaActiva(); if (!c || !nubeLista() || T.corriendo) { CUENTA.sincronizado = true; return; }
  const fin = () => { CUENTA.sincronizado = true; if (CUENTA.pendiente) { CUENTA.pendiente = false; marcarCambios(); } };
  if (c.cambios) { fin(); return subirCuenta(); }
  try {
    const r = await nubeLeer(c.id);
    if (!r || !r.datos) { c.cambios = true; fijarCuenta(c); fin(); return subirCuenta(); }
    if (!c.subido || r.actualizado > c.subido) { db = conLoLocal(r.datos, db); localStorage.setItem(claveLocal(), JSON.stringify(db)); c.subido = r.actualizado; fijarCuenta(c); CUENTA.pendiente = false; pintarRacha(); render(); }
    pintarCuenta("ok"); fin();
  } catch (e) { pintarCuenta("error"); fin(); }
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") subirCuenta(true);
  else bajarCuenta();
});

// ---------------- Entrar / cambiar de cuenta ----------------
async function entrarComo(nombre) {
  nombre = nombre.trim().replace(/\s+/g, " "); const id = idCuenta(nombre);
  if (!id) return toast("Escribí un nombre");
  let remoto = null;
  if (nubeLista()) { try { remoto = await nubeLeer(id); } catch (e) { return toast("No pude conectarme. Probá de nuevo."); } }
  const local = (() => { try { return JSON.parse(localStorage.getItem(`${CLAVE}:${id}`)); } catch (e) { return null; } })();
  let datos = remoto?.datos ? conLoLocal(remoto.datos, local) : local;
  const sinDueño = !cuentaActiva() && db.ajustes?.configurado && !localStorage.getItem(`${CLAVE}:migrado`);
  if (!datos && sinDueño && confirm(`¿Pasar el progreso que ya tenés en este dispositivo a la cuenta "${nombre}"?`)) { datos = db; localStorage.setItem(`${CLAVE}:migrado`, "1"); }
  if (!datos) { datos = dbVacia(); datos.usuarios[0].nombre = nombre; }
  if (!datos.usuarios[0].nombre) datos.usuarios[0].nombre = nombre;
  if (T.corriendo) pausarTimer();
  fijarCuenta({ id, nombre: remoto?.nombre || nombre, subido: remoto?.actualizado || null, cambios: !remoto });
  db = datos; db.libros ||= {}; db.ajustes ||= {}; O.nivel = null; editando = null; RT.res = null; cnParar(); CN.vista = "lista"; CN.id = null; AS.hist = null;
  CUENTA.sincronizado = true; CUENTA.pendiente = false;
  localStorage.setItem(claveLocal(), JSON.stringify(db)); pintarRacha(); pintarCuenta(nubeLista() ? "ok" : "local"); tab = "hoy"; marcarNav(); window.scrollTo(0, 0); render();
  if (nubeLista() && !remoto && db.ajustes.configurado) subirCuenta();
}
async function salirDeCuenta() {
  await subirCuenta(); if (T.corriendo) pausarTimer();
  fijarCuenta(null); CUENTA.lista = null; pintarCuenta(); render();
}
function vistaEntrar(v) {
  v.innerHTML = `
  <div class="entrar">
    <h1>Entrar</h1>
    <p class="lead">Escribí tu nombre. Si la cuenta no existe, se crea. No hay contraseña: con el nombre de otra persona ves su progreso.</p>
    <div class="row entrar-f"><input id="enNombre" placeholder="Nombre y apellido" autocomplete="off" autofocus><button class="btn primary" id="enOk">Entrar</button></div>
    ${nubeLista() ? `<div class="sec-head" style="cursor:default">Cuentas <span class="n" id="enN"></span></div><div class="list" id="enLista"><div class="muted small" style="padding:12px 4px">Buscando cuentas…</div></div>`
      : `<p class="small muted" style="margin-top:16px">Por ahora las cuentas se guardan sólo en este dispositivo.</p>`}
  </div>`;
  const ok = () => entrarComo($("#enNombre").value);
  $("#enOk").onclick = ok; $("#enNombre").onkeydown = e => { if (e.key === "Enter") ok(); };
  if (!nubeLista()) return;
  (CUENTA.lista ? Promise.resolve(CUENTA.lista) : nubeListar()).then(l => {
    CUENTA.lista = l; const el = $("#enLista"); if (!el) return; $("#enN").textContent = l.length;
    el.innerHTML = l.length ? l.map(c => `<button class="lrow lrow-btn cuenta-row" data-cuenta="${esc(c.nombre)}"><span class="avatar">${esc(c.nombre.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase())}</span><span class="t">${esc(c.nombre)}</span><span></span><span class="num small">${c.actualizado ? c.actualizado.slice(8, 10) + "/" + c.actualizado.slice(5, 7) : ""}</span></button>`).join("")
      : `<div class="muted small" style="padding:12px 4px">Todavía no hay cuentas. La tuya va a ser la primera.</div>`;
    el.querySelectorAll("[data-cuenta]").forEach(b => b.onclick = () => entrarComo(b.dataset.cuenta));
  }).catch(() => { const el = $("#enLista"); if (el) el.innerHTML = `<div class="small" style="padding:12px 4px;color:var(--bad)">No pude traer la lista. Igual podés entrar escribiendo el nombre.</div>`; });
}
function pintarCuenta(estado) {
  if (estado) CUENTA.estado = estado;
  const el = document.getElementById("cuentaBtn"); if (!el) return; const c = cuentaActiva();
  el.hidden = !c; const r = document.getElementById("streakBadge"); if (r) r.hidden = !c; if (!c) return;
  const txt = { local: "Guardado en este dispositivo", subiendo: "Guardando…", ok: "Guardado en la nube", error: "Sin conexión: se guarda al volver" }[CUENTA.estado];
  el.innerHTML = `<span class="sync ${CUENTA.estado}"></span><span class="cuenta-n">${esc(c.nombre)}</span>`; el.title = `${txt}. Tocá para cambiar de cuenta.`;
}
