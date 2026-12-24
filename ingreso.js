// =====================================================================
//  Pantallas de ingreso: entrar, crear la cuenta, confirmar el email,
//  recuperar la contraseña y, si hace falta, traer la cuenta anterior.
//  Se muestran cuando no hay cuenta activa o en la pestaña "ingreso".
// =====================================================================
const IN = { modo: "ingresar", email: "", nombre: "", ocupado: false, abriendo: false, paso: null, mandado: 0 }; // modo: ingresar | crear | recuperar. paso: ver cuenta-anterior.js
// Abre el ingreso con la cuenta que ya se está usando en este dispositivo
function abrirIngreso() {
  const c = cuentaActiva(), s = sesion(); IN.paso = null;
  if (c?.uid && s?.caida) { IN.modo = "ingresar"; IN.email = s.email; } else if (!s) IN.modo = c && !c.uid ? "crear" : "ingresar";
  irA("ingreso");
}
function vistaIngreso(v) {
  const s = sesion(), c = cuentaActiva();
  if (!nubeLista()) { if (c) return irA("hoy"); fijarCuenta({ id: ID_LOCAL, nombre: "" }); db = cargar(); pintarCuenta("local"); return render(); }
  if (s && !s.caida) {
    if (c?.uid === s.uid && !IN.paso) return irA("hoy");
    if (!s.verificado) return vistaConfirmar(v, s);
    if (IN.paso) return vistaPaso(v);
    v.innerHTML = marcoIngreso("Un momento…", "Estoy abriendo tu cuenta.", `<p class="in-error" id="inError" role="alert"></p>`);
    return IN.abriendo ? undefined : continuarIngreso();
  }
  ({ ingresar: vistaEntrar, crear: vistaCrear, recuperar: vistaRecuperar })[IN.modo](v);
}
const marcoIngreso = (titulo, texto, resto) => `<div class="entrar"><h1>${titulo}</h1><p class="lead">${texto}</p>${resto}</div>`;
const campoIngreso = (id, rotulo, tipo, completar, extra = "") => `<label for="${id}">${rotulo}</label>${tipo === "password" ? `<div class="in-clave"><input id="${id}" type="password" autocomplete="${completar}" required ${extra}><button type="button" class="btn ghost sm" data-ver="${id}" aria-label="Mostrar la contraseña" aria-pressed="false">${ic("ojo", 18)}</button></div>`
  : `<input id="${id}" type="${tipo}" autocomplete="${completar}" required ${extra}>`}`;
const pieIngreso = (ok, otros) => `<p class="in-error" id="inError" role="alert"></p><button class="btn primary big in-ok" id="inOk">${ok}</button></form><div class="in-otros">${otros.map(([modo, t]) => `<button class="btn ghost" data-modo="${modo}">${t}</button>`).join("")}</div>`;
// Conecta el formulario: `hacer` recibe los campos y devuelve un texto de error, o nada si salió bien
function enlazarIngreso(v, hacer) {
  const f = v.querySelector("form"), err = t => { const e = $("#inError"); if (e) e.textContent = t; };
  v.querySelectorAll("[data-ver]").forEach(b => b.onclick = () => { const i = $("#" + b.dataset.ver), ver = i.type === "password"; i.type = ver ? "text" : "password"; b.setAttribute("aria-pressed", ver); b.setAttribute("aria-label", ver ? "Ocultar la contraseña" : "Mostrar la contraseña"); });
  v.querySelectorAll("[data-modo]").forEach(b => b.onclick = () => { IN.email = $("#inEmail")?.value.trim() || IN.email; IN.modo = b.dataset.modo; render(); });
  if (!f) return; f.noValidate = true; f.querySelector("input:not([value])")?.focus({ preventScroll: true });
  f.onsubmit = async ev => {
    ev.preventDefault(); if (IN.ocupado) return; const b = $("#inOk"), antes = b.innerHTML; err(""); IN.ocupado = true; b.disabled = true; b.textContent = "Un momento…";
    let mal; try { mal = await hacer(); } catch (e) { mal = textoError(e); }
    IN.ocupado = false; if (b.isConnected) { b.disabled = false; b.innerHTML = antes; } if (mal) err(mal);
  };
}
const valorEmail = () => IN.email = $("#inEmail").value.trim();
const faltaEmail = e => !e ? "Escribí tu email." : !/^\S+@\S+\.\S+$/.test(e) ? "Ese email no parece bien escrito." : "";
const faltaClave = (k, k2) => k.length < MIN_CLAVE ? `La contraseña tiene que tener al menos ${MIN_CLAVE} caracteres.` : k2 !== undefined && k !== k2 ? "Las dos contraseñas no coinciden." : "";

function vistaEntrar(v) {
  const vuelve = !!sesion()?.caida;
  v.innerHTML = marcoIngreso(vuelve ? "Volvé a ingresar" : "Ingresar", vuelve ? "Por seguridad, cada tanto hay que escribir la contraseña de nuevo. Lo que hiciste en este dispositivo está guardado." : "Entrá con tu email para ver tu progreso en cualquier celu o compu.", `<form>
    ${campoIngreso("inEmail", "Email", "email", "username", `inputmode="email" autocapitalize="none" ${IN.email ? `value="${esc(IN.email)}"` : ""}`)}${campoIngreso("inClave", "Contraseña", "password", "current-password")}
    ${pieIngreso("Ingresar", [["recuperar", "Olvidé mi contraseña"], ["crear", "Crear una cuenta"]])}`);
  enlazarIngreso(v, async () => {
    const email = valorEmail(), clave = $("#inClave").value; const falta = faltaEmail(email) || (!clave && "Escribí tu contraseña."); if (falta) return falta;
    const s = await sesionIngresar(email, clave), c = cuentaActiva();
    if (c?.uid === s.uid) { CUENTA.sincronizado = false; pintarCuenta("ok"); irA("hoy"); bajarCuenta(); } else render();
  });
}
function vistaCrear(v) {
  const c = cuentaActiva(), pasa = c && !c.uid;
  v.innerHTML = marcoIngreso(pasa ? "Pasá tu cuenta a email" : "Crear una cuenta", pasa ? "Primero elegí con qué email y contraseña vas a entrar. Después copiamos tu progreso y lo comparamos. Tu cuenta de ahora no se borra." : "Es gratis. Tu progreso queda guardado y sólo vos podés verlo.", `<form>
    ${campoIngreso("inNombre", "¿Cómo te llamás?", "text", "name", `maxlength="80" ${IN.nombre || pasa ? `value="${esc(IN.nombre || c.nombre)}"` : ""}`)}${campoIngreso("inEmail", "Email", "email", "username", `inputmode="email" autocapitalize="none" ${IN.email ? `value="${esc(IN.email)}"` : ""}`)}
    ${campoIngreso("inClave", `Contraseña (${MIN_CLAVE} caracteres o más)`, "password", "new-password", `minlength="${MIN_CLAVE}"`)}${campoIngreso("inClave2", "Repetí la contraseña", "password", "new-password")}
    ${pieIngreso("Crear cuenta", [["ingresar", "Ya tengo una cuenta con email"]])}`);
  enlazarIngreso(v, async () => {
    const nombre = IN.nombre = $("#inNombre").value.trim().replace(/\s+/g, " "), email = valorEmail(), clave = $("#inClave").value;
    const falta = (!nombre && "Escribí tu nombre.") || faltaEmail(email) || faltaClave(clave, $("#inClave2").value); if (falta) return falta;
    await sesionCrear(nombre, email, clave); try { await mandarConfirmacion(); IN.mandado = Date.now(); } catch (e) { IN.mandado = 0; } render();
  });
}
function vistaRecuperar(v) {
  v.innerHTML = marcoIngreso("Recuperar la contraseña", "Te mandamos un mensaje con un enlace para elegir otra.", `<form>${campoIngreso("inEmail", "Email", "email", "username", `inputmode="email" autocapitalize="none" ${IN.email ? `value="${esc(IN.email)}"` : ""}`)}
    ${pieIngreso("Mandar mensaje", [["ingresar", "Volver"]])}`);
  enlazarIngreso(v, async () => {
    const email = valorEmail(), falta = faltaEmail(email); if (falta) return falta;
    await mandarRecuperacion(email); IN.modo = "ingresar"; render();
    avisar("Revisá tu email", `Si hay una cuenta con ${email}, te llega un mensaje para elegir otra contraseña. Si no aparece en unos minutos, mirá en correo no deseado.`);
  });
}
function vistaConfirmar(v, s) {
  v.innerHTML = marcoIngreso("Confirmá tu email", `${IN.mandado ? "Mandamos un mensaje" : "Hace falta abrir el mensaje que mandamos"} a <b>${esc(s.email)}</b>. Abrí el enlace que trae y volvé acá. Si no aparece, mirá en correo no deseado.`, `<form>
    ${pieIngreso("Ya lo confirmé", [])}<div class="in-otros"><button class="btn ghost" id="inReenviar">Mandarlo de nuevo</button><button class="btn ghost" id="inOtro">Usar otro email</button></div>`);
  enlazarIngreso(v, async () => { if (!await sesionConfirmada()) return "Todavía no figura confirmado. Abrí el enlace del mensaje y volvé a probar."; render(); });
  $("#inReenviar").onclick = async ev => {
    if (Date.now() - IN.mandado < 30000) return $("#inError").textContent = "Lo acabamos de mandar. Esperá medio minuto antes de pedir otro.";
    ev.target.disabled = true; try { await mandarConfirmacion(); IN.mandado = Date.now(); toast("Mensaje enviado"); } catch (e) { const x = $("#inError"); if (x) x.textContent = textoError(e); } ev.target.disabled = false;
  };
  $("#inOtro").onclick = () => { guardarSesion(null); IN.modo = "crear"; IN.email = ""; IN.mandado = 0; render(); };
}
// Al volver a la app después de abrir el enlace del mensaje, sigue sola
document.addEventListener("visibilitychange", () => {
  const s = sesion(); if (document.visibilityState !== "visible" || !s || s.caida || s.verificado || $("#inReenviar") === null) return;
  sesionConfirmada().then(ok => { if (ok && $("#inReenviar")) render(); }).catch(() => {});
});

// Con el email confirmado: abre la cuenta, o pregunta por la anterior si la nueva todavía está vacía
async function continuarIngreso() {
  const s = sesion(); IN.abriendo = true;
  try {
    const r = await cuentaLeer(s);
    if (r?.ilegible) { IN.abriendo = false; return fallaIngreso("Los datos de tu cuenta están dañados o son de una versión más nueva de la app. No se cambió nada. Recargá la página y, si sigue igual, avisale a quien administra la app."); }
    if ((!r || r.paso === "copiando") && !(!r && datosLocales(s.uid)) && await hayAnterior()) { IN.abriendo = false; IN.paso = pasoNuevo(); return render(); }
    await abrirCuenta(s, r?.paso === "copiando" ? null : r); IN.abriendo = false;
  } catch (e) {
    IN.abriendo = false; if (e.codigo === "SIN_PERMISO" && await estaDeBaja(s.uid).catch(() => false)) return cuentaSuspendida();
    if (e.codigo === "SIN_SESION") return render(); fallaIngreso(textoError(e));
  }
}
function fallaIngreso(texto) {
  const v = $("#view"); if (cuentaActiva() && tab !== "ingreso") return;
  v.innerHTML = marcoIngreso("No pude abrir tu cuenta", esc(texto), `<div class="in-otros"><button class="btn primary" id="inProbar">Probar de nuevo</button><button class="btn ghost" id="inSalir">Cerrar sesión</button></div>`);
  $("#inProbar").onclick = () => render(); $("#inSalir").onclick = () => { guardarSesion(null); IN.modo = "ingresar"; render(); };
}
