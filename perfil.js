// =====================================================================
//  Pantalla "Tu cuenta": nombre, contraseña, permisos y este dispositivo.
// =====================================================================
function vistaPerfil(v) {
  const c = cuentaActiva(), s = sesion();
  if (!c.uid) {
    v.innerHTML = `<h1>Tu cuenta</h1><p class="lead">${nubeLista() ? "Estás usando una cuenta por nombre, sin contraseña." : "Todo se guarda sólo en este dispositivo."}</p>${avisoCuenta()}`; return;
  }
  const p = permisos(), rol = [p.admin && "Administrador", p.profesor && "Profesor"].filter(Boolean);
  v.innerHTML = `<h1>Tu cuenta</h1><p class="lead">${ESTADOS_NUBE[CUENTA.estado]}.</p>${avisoCuenta()}
    <div class="card pf-quien"><span class="avatar pf-avatar">${esc(inicialesCuenta(c.nombre))}</span><div class="grow"><b>${esc(c.nombre)}</b>${rol.map(r => ` <span class="tag-prof">${r}</span>`).join("")}<div class="small muted pf-email">${esc(s?.uid === c.uid ? s.email : "")}</div></div>
      <div class="row pf-acc"><button class="btn sm" id="pfNombre">Cambiar nombre</button><button class="btn sm" id="pfClave">${ic("llave", 16)}Cambiar contraseña</button></div></div>
    <h2>Este dispositivo</h2>
    <div class="card"><p class="small muted">Al cerrar sesión, tu progreso deja de mostrarse pero queda guardado en este navegador. Si la computadora es compartida, quitalo.</p>
      <div class="row"><button class="btn" id="pfSalir">Cerrar sesión</button><button class="btn bad" id="pfQuitar">${ic("basura", 16)}Quitar de este dispositivo</button></div></div>
    <h2>Código de usuario</h2>
    <div class="card"><p class="small muted">Identifica tu cuenta. Quien administra la app lo usa para darte permisos.</p><div class="row"><code class="pf-codigo grow" id="pfCodigo">${esc(c.uid)}</code><button class="btn sm" id="pfCopiar">Copiar</button></div></div>
    <div id="pfAnterior" hidden><h2>Cuenta anterior</h2><div class="card"><p class="small muted">Si usabas la app con tu nombre, sin contraseña, podés traer ese progreso. Reemplaza lo que tenés ahora, que queda como copia en Registro.</p><button class="btn" id="pfTraer">Traer mi cuenta anterior</button></div></div>`;
  $("#pfCopiar").onclick = async () => { try { await navigator.clipboard.writeText(c.uid); toast("Código copiado"); } catch (e) { getSelection().selectAllChildren($("#pfCodigo")); toast("Mantené apretado el código para copiarlo"); } };
  $("#pfNombre").onclick = cambiarNombre; $("#pfClave").onclick = cambiarClave; $("#pfSalir").onclick = cerrarSesion; $("#pfQuitar").onclick = quitarDeAca;
  $("#pfTraer").onclick = async () => { await subirCuenta(); await guardarPrevia().catch(() => {}); dejarCuenta(); pintarCuenta(); IN.paso = pasoNuevo(); irA("ingreso"); };
  if (!c.origen && sesionActiva()) baseAnteriorAbierta().then(si => { const x = $("#pfAnterior"); if (x) x.hidden = !si; }).catch(() => {});
}
async function cambiarNombre() {
  const r = await dialogo({ titulo: "Cambiar nombre", ok: "Guardar", campos: [{ label: "Tu nombre", valor: cuentaActiva().nombre }] }); const nombre = r?.[0].trim().replace(/\s+/g, " ").slice(0, 80); if (!nombre) return;
  try { await sesionNombre(nombre); const c = { ...cuentaActiva(), nombre }; fijarCuenta(c); yo().nombre = nombre; guardar(); await perfilEscribir(c); toast("Nombre cambiado"); } catch (e) { avisar("No pude cambiar el nombre", textoError(e)); }
  pintarCuenta(); render();
}
async function cambiarClave() {
  const r = await dialogo({ titulo: "Cambiar contraseña", ok: "Guardar", campos: [{ label: "Contraseña actual", tipo: "password" }, { label: `Contraseña nueva (${MIN_CLAVE} caracteres o más)`, tipo: "password" }, { label: "Repetí la nueva", tipo: "password" }] }); if (!r) return;
  const falta = faltaClave(r[1], r[2]); if (falta) return avisar("No cambié la contraseña", falta);
  try { await sesionCambiarClave(r[0], r[1]); toast("Contraseña cambiada"); } catch (e) { avisar("No cambié la contraseña", e.codigo === "INVALID_LOGIN_CREDENTIALS" || e.codigo === "INVALID_PASSWORD" ? "La contraseña actual no es correcta." : textoError(e)); }
}
async function cerrarSesion() {
  await subirCuenta(); const falta = cuentaActiva()?.cambios && db.ajustes?.configurado;
  if (!await confirmar("¿Cerrar sesión?", falta ? "Hay cambios que todavía no se subieron. Quedan en este dispositivo y se suben cuando vuelvas a ingresar acá." : "Tu progreso está guardado en la nube.", { ok: "Cerrar sesión" })) return;
  salirDeCuenta();
}
async function quitarDeAca() {
  const c = cuentaActiva(); await subirCuenta();
  if (cuentaActiva()?.cambios && db.ajustes?.configurado) return avisar("Todavía no se puede quitar", "Hay cambios que no se subieron a la nube y se perderían. Revisá la conexión y probá de nuevo.");
  if (!await confirmar("¿Quitar tu cuenta de este dispositivo?", "Tu progreso sigue en la nube. Se borran de acá el chat del asistente, tus composiciones, la clave de Claude y la copia guardada en Registro, que no están en la nube.\n\nLos PDF y las grabaciones no se borran.", { ok: "Quitar", peligro: true })) return;
  salirDeCuenta(); [`${CLAVE}:${c.uid}`, `${CLAVE}:${c.uid}:danado`, `${CLAVE_CHAT}:${c.uid}`, `${CLAVE_COMP}:${c.uid}`, `${CLAVE_IA}:${c.uid}`, claveEstado(c.uid)].forEach(k => localStorage.removeItem(k)); PDFS.del(`_previa-${c.uid}`).catch(() => {}); if (c.origen) quitarAnteriorDeAca(c.origen, c.uid);
  toast("Tu cuenta ya no está en este dispositivo");
}
