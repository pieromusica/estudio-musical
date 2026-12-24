// =====================================================================
//  Cuentas anteriores: por nombre, sin contraseña, en la colección
//  "cuentas". Sirven sólo hasta que cada una pasa a una cuenta con email.
//  Pasar es copiar: la anterior no se modifica ni se borra. Después de
//  copiar se vuelve a leer todo y se compara antes de empezar a usarla.
//  Cuando la base anterior quede cerrada y pasada, este archivo se quita.
// =====================================================================
const ID_MAESTRA = "mariano-picciano", ID_ADMIN = "_admin"; // la del profesor pide además su clave; _admin guarda el hash (PBKDF2)
const idCuenta = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").slice(0, 60);
const anteriorPedir = async (id, opciones, consulta = "") => {
  let r; try { r = await fetch(`${DOCS}/cuentas/${id}?key=${NUBE.apiKey}${consulta}`, opciones); } catch (e) { throw errorNube("SIN_CONEXION"); }
  if (r.status === 404) return null; if (!r.ok) throw errorNube(r.status === 403 ? "SIN_PERMISO" : `HTTP_${r.status}`); return r.json();
};
async function anteriorLeer(id) { const d = await anteriorPedir(id); return d && leerCampos(d.fields || {}); }
async function anteriorEscribir(c, datos, keepalive = false) {
  const body = JSON.stringify({ fields: { nombre: cTexto(c.nombre), actualizado: cFecha(), datos: cTexto(JSON.stringify(datos)) } });
  await anteriorPedir(c.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body, keepalive: keepalive && body.length < 60000 });
}
async function hashClave(clave, sal) {
  const te = new TextEncoder(); const k = await crypto.subtle.importKey("raw", te.encode(clave), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode(sal), iterations: 150000 }, k, 256);
  return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function claveMaestraOk(clave) {
  const f = (await anteriorPedir(ID_ADMIN))?.fields || {}; return !f.clave?.stringValue || await hashClave(clave, f.sal?.stringValue || "") === f.clave.stringValue;
}
// ¿Hay de dónde traer una cuenta anterior? La que se usa en este dispositivo o, si no, la base anterior mientras siga abierta
const anteriorActiva = () => { const c = cuentaActiva(); return c && !c.uid && c.id !== ID_LOCAL ? c : null; };
const baseAnteriorAbierta = () => anteriorPedir(ID_ADMIN, undefined, "&mask.fieldPaths=nombre").then(() => true, e => { if (e.codigo === "SIN_PERMISO") return false; throw e; });
const hayAnterior = async () => !!anteriorActiva() || await baseAnteriorAbierta();
const pasoNuevo = () => ({ etapa: "elegir", nombre: anteriorActiva()?.nombre || "", filas: null });

// ---------------- Copiar y comparar ----------------
const contarDatos = d => {
  const n = x => Array.isArray(x) ? x.length : x && typeof x === "object" ? Object.keys(x).length : 0;
  return [["Sesiones de práctica", n(d.sesiones)], ["Minutos practicados", (d.sesiones || []).reduce((s, x) => s + (Number(x?.minutos) || 0), 0)], ["Respuestas de oído", n(d.intentosOido)], ["Bocetos", n(d.bocetos)], ["Canciones", n(d.canciones)], ["Poemas", n(d.poemas)], ["Tareas", n(d.tareas)], ["Libros de la app", n(d.libros)], ["Libros en Lectura", n(d.lectura?.libros)], ["Avances en cursos", n(d.cursos)]];
};
// Copia la cuenta anterior a la nueva y devuelve la comparación. Hasta aceptar(), la nueva queda marcada como "copiando"
async function copiarAnterior(id, alAvanzar = () => {}) {
  const s = sesion(), activa = anteriorActiva(), mia = activa?.id === id; let crudo;
  alAvanzar("Subiendo lo último de este dispositivo…");
  if (mia && T.corriendo) pausarTimer();
  if (mia && activa.recuperar) return { error: "Tu cuenta anterior no se puede leer en este momento. Recargá la página y probá de nuevo." };
  if (mia && db.ajustes?.configurado && (activa.cambios || CUENTA.pendiente)) { CUENTA.sincronizado = true; marcarCambios(false); await subirCuenta(); }
  alAvanzar("Leyendo tu cuenta anterior…");
  try {
    const r = await anteriorLeer(id); if (!r || (!r.datos && !r.ilegible)) return { error: "No encontré ninguna cuenta con ese nombre." };
    if (r.ilegible) return { error: "Tu cuenta anterior está dañada o es de una versión más nueva de la app. No se cambió nada." };
    if (mia && db.ajustes?.configurado && cuentaActiva()?.cambios) return { error: "No pude subir lo último que hiciste en este dispositivo. Revisá la conexión y probá de nuevo." };
    crudo = r.crudo;
  } catch (e) { if (e.codigo !== "SIN_PERMISO" || !mia) throw e; crudo = JSON.stringify(paraSubir(db)); } // la base anterior ya se cerró: queda lo que hay en este dispositivo
  const original = JSON.parse(crudo), enviado = JSON.stringify(prepararDatos(JSON.parse(crudo)));
  alAvanzar("Copiando…");
  await nubeEscribir(`datos/${s.uid}`, { datos: cTexto(enviado), actualizado: cFecha(), origen: cTexto(id), paso: cTexto("copiando"), pasada: cFecha() });
  alAvanzar("Comparando…");
  const leido = await cuentaLeer(s), antes = contarDatos(original), despues = leido?.datos ? contarDatos(JSON.parse(leido.crudo)) : [];
  const filas = antes.map(([que, a], i) => ({ que, antes: a, despues: despues[i]?.[1] ?? 0 })).filter(f => f.antes || f.despues);
  return { filas, iguales: leido?.crudo === enviado && filas.every(f => f.antes === f.despues) };
}
async function aceptarCopia() {
  const s = sesion(); await nubeEscribir(`datos/${s.uid}`, { paso: cTexto("listo") }); const r = await cuentaLeer(s);
  localStorage.removeItem(`${CLAVE}:${s.uid}`); await abrirCuenta(s, r); IN.paso = null;
}
// Lo que vivía sólo en este dispositivo pasa a la cuenta nueva (se copia: lo anterior queda).
// Devuelve los datos de este dispositivo si tienen algo que no está en la nube, para guardarlos aparte
async function traerDeAnterior(origen, uid, datos) {
  const local = datosLocales(origen); if (!local) return null;
  for (const k of [CLAVE_CHAT, CLAVE_COMP]) { const v = localStorage.getItem(`${k}:${origen}`); if (v && !localStorage.getItem(`${k}:${uid}`)) try { localStorage.setItem(`${k}:${uid}`, v); } catch (e) {} }
  const ia = localStorage.getItem(CLAVE_IA); if (ia && !localStorage.getItem(`${CLAVE_IA}:${uid}`)) try { localStorage.setItem(`${CLAVE_IA}:${uid}`, ia); } catch (e) {}
  const marca = `${CLAVE_CUENTA}:${uid}:traida`; if (localStorage.getItem(marca)) return null; // una sola vez por dispositivo
  conLoLocal(datos, local); try { localStorage.setItem(marca, "1"); } catch (e) {}
  const previa = await PDFS.get(`_previa-${origen}`).catch(() => null); if (previa) await PDFS.put(`_previa-${uid}`, previa).catch(() => {});
  const ids = k => new Set((datos[k] || []).map(x => x.id)), sobra = k => { const y = ids(k); return (local[k] || []).some(x => !y.has(x.id)); };
  const editados = k => (local[k] || []).some(x => (datos[k] || []).some(y => y.id === x.id && (x.editado || x.editada || "") > (y.editado || y.editada || "")));
  return ["sesiones", "bocetos", "tareas", "canciones", "poemas"].some(sobra) || ["bocetos", "canciones", "poemas"].some(editados) || local.intentosOido.length > datos.intentosOido.length ? local : null;
}
// Al quitar una cuenta del dispositivo se va también lo que había quedado de la anterior
function quitarAnteriorDeAca(origen, uid) {
  [`${CLAVE}:${origen}`, `${CLAVE}:${origen}:danado`, `${CLAVE_CHAT}:${origen}`, `${CLAVE_COMP}:${origen}`, CLAVE_IA, `${CLAVE_CUENTA}:${uid}:traida`].forEach(k => localStorage.removeItem(k));
  PDFS.del(`_previa-${origen}`).catch(() => {});
}

// ---------------- Pantallas ----------------
function vistaPaso(v) {
  const P = IN.paso, activa = anteriorActiva(), dudo = !activa;
  if (P.etapa === "comparar") {
    v.innerHTML = marcoIngreso(P.iguales ? "Tu progreso está completo" : "La copia no coincide", P.iguales ? "Copié tu cuenta y la volví a leer desde la nube. Esto es lo que hay en cada una." : "Hay diferencias entre las dos cuentas, así que no cambié nada. Seguís con la de siempre.", `
      <table class="in-tabla"><thead><tr><th>Qué</th><th>Anterior</th><th>Nueva</th></tr></thead><tbody>${P.filas.map(f => `<tr class="${f.antes === f.despues ? "" : "mal"}"><td>${f.que}</td><td>${f.antes}</td><td>${f.despues}</td></tr>`).join("")}</tbody></table>
      <form>${pieIngreso(P.iguales ? "Usar mi cuenta nueva" : "Copiar de nuevo", [])}${P.iguales ? `<p class="small muted">Tu cuenta anterior queda guardada como estaba.</p>` : ""}`);
    return enlazarIngreso(v, async () => { if (!P.iguales) { IN.paso = pasoNuevo(); return render(); } await aceptarCopia(); });
  }
  v.innerHTML = marcoIngreso(dudo ? "¿Ya usabas la app?" : "Copiá tu progreso", dudo ? "Si tenías una cuenta con tu nombre, sin contraseña, podés traer todo lo que habías guardado." : `Tu email quedó confirmado. Ahora copio la cuenta <b>${esc(activa.nombre)}</b> y te muestro la comparación.`, `<form>
    ${dudo ? campoIngreso("paNombre", "Nombre de la cuenta anterior", "text", "off", P.nombre ? `value="${esc(P.nombre)}"` : "") : ""}<div id="paClaveCaja" hidden>${campoIngreso("paClave", "Clave de profesor (por última vez)", "password", "off")}</div>
    ${pieIngreso(dudo ? "Traer mi progreso" : "Copiar mi progreso", [])}<div class="in-otros"><button class="btn ghost" id="paNada">Empezar de cero</button></div>`);
  const id = () => activa?.id || idCuenta($("#paNombre").value), pide = () => $("#paClaveCaja").hidden = id() !== ID_MAESTRA; pide(); if (dudo) $("#paNombre").oninput = pide;
  enlazarIngreso(v, async () => {
    const cual = id(); if (!cual) return "Escribí el nombre de tu cuenta anterior."; P.nombre = activa?.nombre || $("#paNombre").value;
    if (cual === ID_MAESTRA) { const k = $("#paClave").value; if (!k) return "Escribí la clave de profesor."; try { if (!await claveMaestraOk(k)) return "Esa clave no es correcta."; } catch (e) { if (e.codigo !== "SIN_PERMISO") throw e; } } // con la base cerrada no hay con qué comparar: sólo se usa lo de este dispositivo
    const r = await copiarAnterior(cual, t => { const b = $("#inOk"); if (b) b.textContent = t; }); if (r.error) return r.error;
    Object.assign(P, r, { etapa: "comparar" }); render();
  });
  $("#paNada").onclick = async () => {
    if (!await confirmar("¿Empezar de cero?", dudo ? "Tu cuenta nueva empieza vacía." : `Tu cuenta nueva empieza vacía. Lo que tenés en «${activa.nombre}» no se borra, y podés traerlo después desde «Tu cuenta».`, { ok: "Empezar de cero" })) return;
    IN.paso = null; await abrirCuenta(sesion(), null, { vacia: true });
  };
}
