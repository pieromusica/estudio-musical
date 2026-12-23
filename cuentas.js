// =====================================================================
//  Cuentas por nombre (sin contraseña). Cada cuenta es una copia completa
//  de `db`. Se guarda en este dispositivo y, si NUBE está completo, en
//  Firestore (API REST, sin librerías): colección "cuentas", un documento
//  por cuenta. Cualquiera que escriba un nombre entra a esa cuenta.
// =====================================================================
const NUBE = { projectId: "estudio-musical-2fad9", apiKey: "AIzaSyAOAlX00AnrT98SjRf9L8wT2uUvr3QO1Zk" }; // identificadores públicos del proyecto Firebase (no son secretos)
const CLAVE_CUENTA = "estudio-musical-cuenta"; // { id, nombre, subido, cambios, recuperar }. Con recuperar no se sube nada hasta poder leer la cuenta de la nube, y gana la nube
const CLAVE_RESERVA = "estudio-musical-reserva"; // lugar apartado: con el dispositivo lleno, igual se puede anotar el estado de la cuenta
const nubeLista = () => !!(NUBE.projectId && NUBE.apiKey);
const idCuenta = n => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").slice(0, 60);
function cuentaActiva() { try { return JSON.parse(localStorage.getItem(CLAVE_CUENTA)); } catch (e) { return null; } }
function fijarCuenta(c) {
  if (!c) return localStorage.removeItem(CLAVE_CUENTA);
  try { localStorage.setItem(CLAVE_CUENTA, JSON.stringify(c)); if (!localStorage.getItem(CLAVE_RESERVA)) localStorage.setItem(CLAVE_RESERVA, "·".repeat(1000)); }
  catch (e) { try { localStorage.removeItem(CLAVE_RESERVA); localStorage.setItem(CLAVE_CUENTA, JSON.stringify(c)); } catch (e2) { /* ni con la reserva: guardarLocal ya avisó */ } }
}
const CUENTA = { estado: "local", lista: null, sincronizado: false, pendiente: false }; // estado: local | subiendo | ok | error

// ---------------- Firestore (REST) ----------------
const baseNube = () => `https://firestore.googleapis.com/v1/projects/${NUBE.projectId}/databases/(default)/documents/cuentas`;
async function nubeLeer(id) {
  const r = await fetch(`${baseNube()}/${id}?key=${NUBE.apiKey}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Nube ${r.status}`);
  const f = (await r.json()).fields || {}; let datos = null, ilegible = false;
  if (f.datos?.stringValue && f.datos.stringValue !== "null") { try { datos = prepararDatos(JSON.parse(f.datos.stringValue)); } catch (e) {} ilegible = !datos; }
  return { nombre: f.nombre?.stringValue, actualizado: f.actualizado?.timestampValue, datos, ilegible };
}
async function nubeEscribir(id, nombre, datos, keepalive = false) {
  const cuerpo = JSON.stringify({ fields: { nombre: { stringValue: nombre }, actualizado: { timestampValue: new Date().toISOString() }, datos: { stringValue: JSON.stringify(datos) } } });
  const r = await fetch(`${baseNube()}/${id}?key=${NUBE.apiKey}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: cuerpo, keepalive: keepalive && cuerpo.length < 60000 });
  if (!r.ok) throw new Error(`Nube ${r.status}`);
}
async function nubeListar() {
  const r = await fetch(`${baseNube()}?key=${NUBE.apiKey}&pageSize=300&mask.fieldPaths=nombre&mask.fieldPaths=actualizado`);
  if (!r.ok) throw new Error(`Nube ${r.status}`);
  return ((await r.json()).documents || []).filter(d => !d.name.split("/").pop().startsWith("_")).map(d => ({ id: d.name.split("/").pop(), nombre: d.fields?.nombre?.stringValue || d.name.split("/").pop(), actualizado: d.fields?.actualizado?.timestampValue || "" }))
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
// Con subir = false sólo anota que hay algo para subir (lo usa el temporizador, para no gastar la nube a cada rato)
function marcarCambios(subir = true) {
  const c = cuentaActiva(); if (!c) return;
  if (!CUENTA.sincronizado && nubeLista()) { CUENTA.pendiente = true; return; } // hasta comparar con la nube, no pisarla
  if (!c.cambios) { c.cambios = true; fijarCuenta(c); }
  if (!nubeLista() || !subir) return;
  clearTimeout(tSubir); tSubir = setTimeout(subirCuenta, 4000);
}
async function subirCuenta(keepalive = false) {
  const c = cuentaActiva(); if (!c || !nubeLista() || !c.cambios || c.recuperar || !db.ajustes?.configurado) return; // cuentas a medio crear o a medio recuperar no se suben
  clearTimeout(tSubir); pintarCuenta("subiendo");
  try { await nubeEscribir(c.id, c.nombre, paraSubir(db), keepalive); const c2 = cuentaActiva(); if (c2?.id === c.id) { c2.cambios = false; c2.subido = localAlDia ? new Date().toISOString() : null; fijarCuenta(c2); } pintarCuenta("ok"); }
  catch (e) { pintarCuenta("error"); }
}
// Al abrir la app: si en la nube hay algo más nuevo y acá no hay cambios sin subir, se trae
async function bajarCuenta() {
  const c = cuentaActiva(); if (!c || !nubeLista() || T.corriendo) { CUENTA.sincronizado = true; return; }
  const fin = () => { CUENTA.sincronizado = true; if (CUENTA.pendiente) { CUENTA.pendiente = false; marcarCambios(); } };
  try { if (estaDeBaja(c.id, await adminLeer(true))) { CUENTA.sincronizado = true; fijarCuenta(null); pintarCuenta(); render(); return toast("Esta cuenta fue dada de baja por el profesor"); } } catch (e) {}
  try {
    const r = await nubeLeer(c.id);
    if (r?.ilegible) {
      fijarCuenta({ ...cuentaActiva(), recuperar: true }); CUENTA.sincronizado = true; pintarCuenta("error");
      if (!c.recuperar) avisar("No puedo leer tu cuenta de la nube", "Lo que hagas queda en este dispositivo, pero no se sube para no pisar lo que hay guardado. Recargá la página y, si sigue igual, avisale al profesor.");
      return;
    }
    if (c.cambios && !c.recuperar) { fin(); return subirCuenta(); }
    const recuperar = c.recuperar; delete c.recuperar;
    if (!r || !r.datos) { c.cambios = true; fijarCuenta(c); fin(); return subirCuenta(); }
    if (recuperar && c.cambios) await guardarPrevia().catch(() => {}); // lo hecho mientras tanto queda para volver desde Registro
    if (recuperar || !c.subido || r.actualizado > c.subido) { db = conLoLocal(r.datos, db); c.subido = guardarLocal() ? r.actualizado : null; c.cambios = false; fijarCuenta(c); CUENTA.pendiente = false; pintarRacha(); render(); }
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
  if (nubeLista()) {
    try { if (estaDeBaja(id, await adminLeer(true))) return toast("Esa cuenta fue dada de baja por el profesor"); remoto = await nubeLeer(id); }
    catch (e) { return toast("No pude conectarme. Probá de nuevo."); }
  }
  if (remoto?.ilegible) return avisar("No puedo leer esa cuenta", "Los datos guardados están dañados o son de una versión más nueva de la app. No se cambió nada. Recargá la página y, si sigue igual, avisale al profesor.");
  const local = (() => { try { return prepararDatos(JSON.parse(localStorage.getItem(`${CLAVE}:${id}`))); } catch (e) { return null; } })();
  let datos = remoto?.datos ? conLoLocal(remoto.datos, local) : local;
  const sinDueño = !cuentaActiva() && db.ajustes?.configurado && !localStorage.getItem(`${CLAVE}:migrado`);
  if (!datos && sinDueño && await confirmar(`¿Pasar tu progreso a la cuenta "${nombre}"?`, "Es el que ya tenés en este dispositivo.", { ok: "Pasarlo", cancelar: "Empezar de cero" })) { datos = db; localStorage.setItem(`${CLAVE}:migrado`, "1"); }
  if (!datos) { datos = dbVacia(); datos.usuarios[0].nombre = nombre; }
  if (!datos.usuarios[0].nombre) datos.usuarios[0].nombre = nombre;
  if (T.corriendo) pausarTimer();
  fijarCuenta({ id, nombre: remoto?.nombre || nombre, subido: remoto?.actualizado || null, cambios: !remoto });
  db = datos; db.libros ||= {}; db.ajustes ||= {}; O.nivel = null; editando = null; RT.res = null; cnParar(); CN.vista = "lista"; CN.id = null; AS.hist = null;
  CUENTA.sincronizado = true; CUENTA.pendiente = false;
  if (!guardarLocal()) fijarCuenta({ ...cuentaActiva(), subido: null }); // no entró: la próxima vez se vuelve a bajar
  pintarRacha(); pintarCuenta(nubeLista() ? "ok" : "local"); tab = "hoy"; marcarNav(); window.scrollTo(0, 0); render();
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
    <p class="lead">Escribí tu nombre. Si la cuenta no existe, se crea. No hay contraseña: con el nombre de otra persona ves su progreso. Sólo la cuenta del profesor pide clave.</p>
    <div class="row entrar-f"><input id="enNombre" placeholder="Nombre y apellido" autocomplete="off" autofocus><button class="btn primary" id="enOk">Entrar</button></div>
    ${nubeLista() ? `<div class="sec-head" style="cursor:default">Cuentas <span class="n" id="enN"></span></div><div class="list" id="enLista"><div class="muted small" style="padding:12px 4px">Buscando cuentas…</div></div>`
      : `<p class="small muted" style="margin-top:16px">Por ahora las cuentas se guardan sólo en este dispositivo.</p>`}
  </div>`;
  const ok = () => entrarComo($("#enNombre").value);
  $("#enOk").onclick = ok; $("#enNombre").onkeydown = e => { if (e.key === "Enter") ok(); };
  if (!nubeLista()) return;
  (CUENTA.lista ? Promise.resolve(CUENTA.lista) : adminLeer().catch(() => null).then(() => nubeListar())).then(l => {
    l = l.filter(c => !estaDeBaja(c.id, ADMIN.datos)); CUENTA.lista = l; const el = $("#enLista"); if (!el) return; $("#enN").textContent = l.length;
    el.innerHTML = l.length ? l.map(c => `<button class="lrow lrow-btn cuenta-row" data-cuenta="${esc(c.nombre)}"><span class="avatar">${esc(c.nombre.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase())}</span><span class="t">${esc(c.nombre)}${c.id === ID_MAESTRA ? ` <span class="tag-prof">Profesor</span>` : ""}</span><span></span><span class="num small">${c.actualizado ? c.actualizado.slice(8, 10) + "/" + c.actualizado.slice(5, 7) : ""}</span></button>`).join("")
      : `<div class="muted small" style="padding:12px 4px">Todavía no hay cuentas. La tuya va a ser la primera.</div>`;
    el.querySelectorAll("[data-cuenta]").forEach(b => b.onclick = () => entrarComo(b.dataset.cuenta));
  }).catch(() => { const el = $("#enLista"); if (el) el.innerHTML = `<div class="small" style="padding:12px 4px;color:var(--bad)">No pude traer la lista. Igual podés entrar escribiendo el nombre.</div>`; });
}
function pintarCuenta(estado) {
  if (estado) CUENTA.estado = estado;
  const el = document.getElementById("cuentaBtn"); if (!el) return; const c = cuentaActiva();
  el.hidden = !c; const r = document.getElementById("streakBadge"); if (r) r.hidden = !c;
  document.querySelectorAll('[data-tab="cuentas"],[data-ir="cuentas"]').forEach(b => b.hidden = !esMaestra());
  if (!c) return;
  const txt = { local: "Guardado en este dispositivo", subiendo: "Guardando…", ok: "Guardado en la nube", error: "Sin conexión: se guarda al volver" }[CUENTA.estado];
  el.innerHTML = `<span class="sync ${CUENTA.estado}"></span><span class="cuenta-n">${esc(c.nombre)}</span>`; el.title = `${txt}. Tocá para cambiar de cuenta.`;
}

// ---------------- Cuenta maestra (profesor) ----------------
// La cuenta del profesor pide una clave que elige él. El documento "_admin" (en la misma colección)
// guarda el hash de la clave (PBKDF2) y las cuentas dadas de baja. Es una protección de la app,
// no del servidor: las reglas de Firestore siguen abiertas para "cuentas".
const ID_MAESTRA = "mariano-picciano", ID_ADMIN = "_admin";
const ADMIN = { datos: null, leido: 0 };
const estaDeBaja = (id, a) => !!a?.bajas?.some(b => b.id === id);
const esMaestra = () => { const c = cuentaActiva(); return !!(c && c.id === ID_MAESTRA && (c.maestraOk || !nubeLista())); };
const pideClaveMaestra = () => { const c = cuentaActiva(); return !!(c && c.id === ID_MAESTRA && !c.maestraOk && nubeLista()); };
async function adminLeer(forzar = false) {
  if (!nubeLista()) return { clave: null, sal: null, bajas: [] };
  if (ADMIN.datos && !forzar && Date.now() - ADMIN.leido < 30000) return ADMIN.datos;
  const r = await fetch(`${baseNube()}/${ID_ADMIN}?key=${NUBE.apiKey}`);
  if (r.status === 404) ADMIN.datos = { clave: null, sal: null, bajas: [] };
  else if (!r.ok) throw new Error(`Nube ${r.status}`);
  else { const f = (await r.json()).fields || {}; let bajas = []; try { bajas = JSON.parse(f.bajas?.stringValue || "[]"); } catch (e) {}
    ADMIN.datos = { clave: f.clave?.stringValue || null, sal: f.sal?.stringValue || null, bajas }; }
  ADMIN.leido = Date.now(); return ADMIN.datos;
}
async function adminEscribir(d) {
  const cuerpo = JSON.stringify({ fields: { nombre: { stringValue: ID_ADMIN }, clave: { stringValue: d.clave || "" }, sal: { stringValue: d.sal || "" },
    bajas: { stringValue: JSON.stringify(d.bajas || []) }, actualizado: { timestampValue: new Date().toISOString() } } });
  const r = await fetch(`${baseNube()}/${ID_ADMIN}?key=${NUBE.apiKey}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: cuerpo });
  if (!r.ok) throw new Error(`Nube ${r.status}`);
  ADMIN.datos = d; ADMIN.leido = Date.now();
}
async function hashClave(clave, sal) {
  const te = new TextEncoder(); const k = await crypto.subtle.importKey("raw", te.encode(clave), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode(sal), iterations: 150000 }, k, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const salNueva = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");

function vistaClaveMaestra(v) {
  const c = cuentaActiva();
  v.innerHTML = `<div class="entrar"><h1>Cuenta del profesor</h1><p class="lead" id="cmTxt">Un momento…</p><div id="cmForm"></div></div>`;
  adminLeer(true).then(a => {
    const nueva = !a.clave; const f = $("#cmForm"); if (!f) return;
    $("#cmTxt").textContent = nueva ? `Elegí una clave para ${c.nombre}. Desde ahora, para entrar a esta cuenta y dar de baja cuentas, se pide esta clave.` : `Escribí la clave de ${c.nombre}.`;
    f.innerHTML = `<div class="cm-campos">
        <input type="password" id="cmClave" placeholder="${nueva ? "Clave nueva (mínimo 4)" : "Clave"}" autocomplete="${nueva ? "new-password" : "current-password"}">
        ${nueva ? `<input type="password" id="cmClave2" placeholder="Repetí la clave" autocomplete="new-password">` : ""}
      </div>
      <div class="row" style="margin-top:12px"><button class="btn primary" id="cmOk">${nueva ? "Guardar clave y entrar" : "Entrar"}</button><button class="btn ghost" id="cmOtra">Entrar con otra cuenta</button></div>
      <p class="small" id="cmErr" style="color:var(--bad);min-height:20px;margin-top:8px"></p>`;
    $("#cmClave").focus();
    const ok = async () => {
      const k = $("#cmClave").value, err = $("#cmErr"); err.textContent = "";
      if (k.length < 4) return err.textContent = "La clave tiene que tener al menos 4 caracteres.";
      if (nueva && k !== $("#cmClave2").value) return err.textContent = "Las dos claves no coinciden.";
      $("#cmOk").disabled = true;
      try {
        const a2 = await adminLeer(true);
        if (a2.clave) { if (await hashClave(k, a2.sal) !== a2.clave) { $("#cmOk").disabled = false; return err.textContent = "Clave incorrecta."; } }
        else { const sal = salNueva(); await adminEscribir({ ...a2, sal, clave: await hashClave(k, sal) }); toast("Clave guardada"); }
        const c2 = cuentaActiva(); c2.maestraOk = true; fijarCuenta(c2); pintarCuenta(); render();
      } catch (e) { $("#cmOk").disabled = false; err.textContent = "No pude conectarme. Probá de nuevo."; }
    };
    $("#cmOk").onclick = ok; f.querySelectorAll("input").forEach(i => i.onkeydown = e => { if (e.key === "Enter") ok(); });
    $("#cmOtra").onclick = () => { fijarCuenta(null); CUENTA.lista = null; pintarCuenta(); render(); };
  }).catch(() => { const t = $("#cmTxt"); if (t) t.textContent = "No pude conectarme para verificar la clave. Revisá la conexión y volvé a abrir la app."; });
}

// Panel del profesor: dar de baja, readmitir y borrar cuentas
const CM = { lista: null, cargando: false, error: false };
function vistaCuentas(v) {
  const bajas = ADMIN.datos?.bajas || [];
  const fecha = f => f ? f.slice(8, 10) + "/" + f.slice(5, 7) : "";
  const fila = (c, baja) => `<div class="lrow cuenta-row cm-row ${baja ? "cm-baja" : ""}"><span class="avatar">${esc(c.nombre.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase())}</span>
    <span class="t"><span>${esc(c.nombre)}${c.id === ID_MAESTRA ? ` <span class="tag-prof">Profesor</span>` : ""}</span><small class="muted">${baja ? `De baja desde el ${fecha(baja.fecha)}` : c.actualizado ? `Última actividad ${fecha(c.actualizado)}` : ""}</small></span>
    <span class="cm-acc">${c.id === ID_MAESTRA ? "" : baja ? `<button class="btn sm" data-readmitir="${esc(c.id)}">Readmitir</button><button class="btn sm bad" data-borrar="${esc(c.id)}" title="Borra el progreso de la cuenta para siempre">${ic("basura", 16)}Borrar</button>`
      : `<button class="btn sm" data-baja="${esc(c.id)}">Dar de baja</button>`}</span></div>`;
  const activas = (CM.lista || []).filter(c => !estaDeBaja(c.id, ADMIN.datos));
  const deBaja = bajas.map(b => ({ ...b, ...(CM.lista || []).find(c => c.id === b.id), nombre: b.nombre }));
  v.innerHTML = `<h1>Cuentas</h1>
    <p class="lead">Cualquiera puede crear una cuenta y entrar. Desde acá, como profesor, das de baja las que no quieras: dejan de poder entrar y no aparecen en la lista. Si te arrepentís, las readmitís.</p>
    <div class="row" style="margin-bottom:8px"><button class="btn sm" id="cmCambiar">${ic("llave", 16)}Cambiar mi clave</button><button class="btn sm ghost" id="cmRec">${ic("repetir", 16)}Actualizar</button></div>
    ${CM.error ? `<p class="small" style="color:var(--bad)">No pude traer las cuentas. Probá Actualizar.</p>` : ""}
    <div class="sec-head" style="cursor:default">Activas <span class="n">${CM.lista ? activas.length : ""}</span></div>
    <div class="list">${!CM.lista ? `<div class="muted small" style="padding:12px 4px">Buscando cuentas…</div>` : activas.map(c => fila(c, null)).join("") || `<div class="muted small" style="padding:12px 4px">No hay cuentas activas.</div>`}</div>
    ${deBaja.length ? `<div class="sec-head" style="cursor:default;margin-top:24px">De baja <span class="n">${deBaja.length}</span></div><div class="list">${deBaja.map(b => fila(b, b)).join("")}</div>` : ""}`;
  if (!CM.lista && !CM.cargando) cmCargar();
  $("#cmRec").onclick = () => { CM.lista = null; render(); };
  $("#cmCambiar").onclick = cmCambiarClave;
  v.querySelectorAll("[data-baja]").forEach(b => b.onclick = () => cmBaja(b.dataset.baja, true));
  v.querySelectorAll("[data-readmitir]").forEach(b => b.onclick = () => cmBaja(b.dataset.readmitir, false));
  v.querySelectorAll("[data-borrar]").forEach(b => b.onclick = () => cmBorrar(b.dataset.borrar));
}
async function cmCargar() {
  CM.cargando = true; CM.error = false;
  try { await adminLeer(true); CM.lista = await nubeListar(); } catch (e) { CM.error = true; CM.lista = []; }
  CM.cargando = false; if (tab === "cuentas") render();
}
async function cmBaja(id, baja) {
  const c = (CM.lista || []).find(x => x.id === id) || ADMIN.datos.bajas.find(b => b.id === id); if (!c || id === ID_MAESTRA) return;
  if (baja && !await confirmar(`¿Dar de baja a ${c.nombre}?`, "No va a poder entrar hasta que la readmitas. Su progreso queda guardado.", { ok: "Dar de baja", peligro: true })) return;
  try {
    const a = await adminLeer(true);
    const bajas = baja ? [...a.bajas.filter(b => b.id !== id), { id, nombre: c.nombre, fecha: new Date().toISOString() }] : a.bajas.filter(b => b.id !== id);
    await adminEscribir({ ...a, bajas }); CUENTA.lista = null;
    toast(baja ? `${c.nombre} quedó de baja` : `${c.nombre} puede volver a entrar`); render();
  } catch (e) { toast("No pude conectarme. Probá de nuevo."); }
}
async function cmBorrar(id) {
  const b = ADMIN.datos?.bajas.find(x => x.id === id); if (!b || id === ID_MAESTRA) return;
  if (!await confirmar(`¿Borrar para siempre el progreso de ${b.nombre}?`, "No se puede deshacer. El nombre queda libre para crear una cuenta nueva.", { ok: "Borrar para siempre", peligro: true })) return;
  try {
    const r = await fetch(`${baseNube()}/${id}?key=${NUBE.apiKey}`, { method: "DELETE" }); if (!r.ok && r.status !== 404) throw new Error();
    const a = await adminLeer(true); await adminEscribir({ ...a, bajas: a.bajas.filter(x => x.id !== id) });
    CM.lista = (CM.lista || []).filter(x => x.id !== id); CUENTA.lista = null; toast(`Se borró la cuenta de ${b.nombre}`); render();
  } catch (e) { toast("No pude conectarme. Probá de nuevo."); }
}
function cmCambiarClave() {
  const v = $("#view");
  v.innerHTML = `<div class="entrar"><h1>Cambiar mi clave</h1><p class="lead">Elegí la clave nueva de la cuenta del profesor.</p>
    <div class="cm-campos"><input type="password" id="ccA" placeholder="Clave actual" autocomplete="current-password"><input type="password" id="ccN" placeholder="Clave nueva (mínimo 4)" autocomplete="new-password"><input type="password" id="ccN2" placeholder="Repetí la clave nueva" autocomplete="new-password"></div>
    <div class="row" style="margin-top:12px"><button class="btn primary" id="ccOk">Guardar</button><button class="btn ghost" id="ccNo">Cancelar</button></div>
    <p class="small" id="ccErr" style="color:var(--bad);min-height:20px;margin-top:8px"></p></div>`;
  $("#ccA").focus(); $("#ccNo").onclick = () => render();
  $("#ccOk").onclick = async () => {
    const err = $("#ccErr"); err.textContent = ""; const n = $("#ccN").value;
    if (n.length < 4) return err.textContent = "La clave nueva tiene que tener al menos 4 caracteres.";
    if (n !== $("#ccN2").value) return err.textContent = "Las dos claves nuevas no coinciden.";
    try {
      const a = await adminLeer(true);
      if (a.clave && await hashClave($("#ccA").value, a.sal) !== a.clave) return err.textContent = "La clave actual no es correcta.";
      const sal = salNueva(); await adminEscribir({ ...a, sal, clave: await hashClave(n, sal) }); toast("Clave cambiada"); render();
    } catch (e) { err.textContent = "No pude conectarme. Probá de nuevo."; }
  };
}
