// =====================================================================
//  Panel Cuentas, para quien tiene el permiso "admin" (se da en la consola
//  de Firebase, colección permisos). Muestra nombre y última actividad; el
//  progreso de cada persona no se puede leer desde acá. Las reglas del
//  servidor rechazan estas acciones a cualquier otra cuenta.
// =====================================================================
const CM = { lista: null, bajas: [], cargando: false, error: "" };
function vistaCuentas(v) {
  const fecha = f => f ? f.slice(8, 10) + "/" + f.slice(5, 7) : "", yoId = cuentaActiva().uid, enBaja = new Set(CM.bajas.map(b => b.id));
  const fila = (c, baja) => `<div class="lrow cuenta-row cm-row ${baja ? "cm-baja" : ""}"><span class="avatar">${esc(inicialesCuenta(c.nombre))}</span>
    <span class="t"><span>${esc(c.nombre)}${c.id === yoId ? ` <span class="tag-prof">Vos</span>` : ""}</span><small class="muted">${baja ? `De baja desde el ${fecha(c.fecha)}` : c.actualizado ? `Última actividad ${fecha(c.actualizado)}` : ""}</small></span>
    <span class="cm-acc">${c.id === yoId ? "" : baja ? `<button class="btn sm" data-readmitir="${esc(c.id)}">Readmitir</button><button class="btn sm bad" data-borrar="${esc(c.id)}" title="Borra el progreso de la cuenta para siempre">${ic("basura", 16)}Borrar</button>`
      : `<button class="btn sm" data-baja="${esc(c.id)}">Dar de baja</button>`}</span></div>`;
  const activas = (CM.lista || []).filter(c => !enBaja.has(c.id));
  v.innerHTML = `<h1>Cuentas</h1>
    <p class="lead">Cualquiera puede crear una cuenta con su email. Desde acá das de baja las que no quieras: dejan de poder leer y guardar. Si te arrepentís, las readmitís.</p>
    <div class="row" style="margin-bottom:8px"><button class="btn sm ghost" id="cmRec">${ic("repetir", 16)}Actualizar</button></div>
    ${CM.error ? `<p class="small" style="color:var(--bad)">${esc(CM.error)}</p>` : ""}
    <div class="sec-head" style="cursor:default">Activas <span class="n">${CM.lista ? activas.length : ""}</span></div>
    <div class="list">${!CM.lista ? `<div class="muted small" style="padding:12px 4px">Buscando cuentas…</div>` : activas.map(c => fila(c)).join("") || `<div class="muted small" style="padding:12px 4px">No hay cuentas activas.</div>`}</div>
    ${CM.bajas.length ? `<div class="sec-head" style="cursor:default;margin-top:24px">De baja <span class="n">${CM.bajas.length}</span></div><div class="list">${CM.bajas.map(b => fila(b, true)).join("")}</div>` : ""}`;
  if (!CM.lista && !CM.cargando) cmCargar();
  $("#cmRec").onclick = () => { CM.lista = null; render(); };
  v.querySelectorAll("[data-baja]").forEach(b => b.onclick = () => cmBaja(b.dataset.baja, true));
  v.querySelectorAll("[data-readmitir]").forEach(b => b.onclick = () => cmBaja(b.dataset.readmitir, false));
  v.querySelectorAll("[data-borrar]").forEach(b => b.onclick = () => cmBorrar(b.dataset.borrar));
}
async function cmCargar() {
  CM.cargando = true; CM.error = "";
  try {
    const [perfiles, bajas] = await Promise.all([nubeListar("perfiles"), nubeListar("bajas")]), nombre = f => f.nombre?.stringValue || "Sin nombre";
    CM.lista = perfiles.map(({ id, campos: f }) => ({ id, nombre: nombre(f), actualizado: f.actualizado?.timestampValue || "" })).sort((a, b) => b.actualizado.localeCompare(a.actualizado));
    CM.bajas = bajas.map(({ id, campos: f }) => ({ id, nombre: nombre(f), fecha: f.fecha?.timestampValue || "" }));
  } catch (e) { CM.error = `No pude traer las cuentas. ${textoError(e)}`; CM.lista ||= []; }
  CM.cargando = false; if (tab === "cuentas") render();
}
async function cmBaja(id, baja) {
  const c = [...(CM.lista || []), ...CM.bajas].find(x => x.id === id); if (!c || id === cuentaActiva().uid) return;
  if (baja && !await confirmar(`¿Dar de baja a ${c.nombre}?`, "No va a poder leer ni guardar hasta que la readmitas. Su progreso queda guardado.", { ok: "Dar de baja", peligro: true })) return;
  try { if (baja) await nubeEscribir(`bajas/${id}`, { nombre: cTexto(c.nombre), fecha: cFecha() }); else await nubeBorrar(`bajas/${id}`); toast(baja ? `${c.nombre} quedó de baja` : `${c.nombre} puede volver a entrar`); }
  catch (e) { return toast(textoError(e)); }
  cmCargar();
}
async function cmBorrar(id) {
  const b = CM.bajas.find(x => x.id === id); if (!b || id === cuentaActiva().uid) return;
  if (!await confirmar(`¿Borrar para siempre el progreso de ${b.nombre}?`, "No se puede deshacer. Si esa persona vuelve a entrar con su email, empieza de cero. Para que no pueda entrar, dejala de baja sin borrarla.", { ok: "Borrar para siempre", peligro: true })) return;
  try { await nubeBorrar(`datos/${id}`); await nubeBorrar(`perfiles/${id}`); await nubeBorrar(`bajas/${id}`); toast(`Se borró el progreso de ${b.nombre}`); } catch (e) { toast(textoError(e)); }
  cmCargar();
}
