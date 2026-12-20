// =====================================================================
//  Estudio Musical · lógica principal
//  Datos en localStorage. El modelo ya separa "usuario" y "asignadoPor"
//  para que a futuro haya profesores que asignen tareas a alumnos.
// =====================================================================

const CLAVE = "estudio-musical-v1";
const $ = (s, el = document) => el.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const hoyISO = (d = new Date()) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const area = id => AREAS.find(a => a.id === id);
const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const MINIMO_RACHA = 10; // minutos por día para contar en la racha

// ---------------- Modelo de datos ----------------
function dbVacia() {
  const usuarioId = uid();
  return {
    schema: 1,
    usuarioActual: usuarioId,
    usuarios: [{
      id: usuarioId, nombre: "", rol: "alumno", // rol futuro: "profesor"
      instrumentos: ["piano", "guitarra", "bajo", "produccion"],
      profesorId: null, creado: new Date().toISOString(),
    }],
    progreso: {},     // { [usuarioId]: { [area]: { nivel, puntos, historial:[{nivel, fecha}] } } }
    sesiones: [],     // { id, usuarioId, fecha, minutos, bloques:[{area,nivel,titulo,minutos,completado}], notas, animo, tipo }
    intentosOido: [], // { usuarioId, fecha, tipo, nivel, correcta }
    bocetos: [],      // { id, usuarioId, titulo, tonalidad, tempo, compas, acordes, notas, estado, creado, editado }
    tareas: [],       // { id, asignadaA, asignadaPor (null = propia), titulo, area, descripcion, vence, estado, creada }
    rutinaHoy: null,  // { fecha, usuarioId, instrumento, minutos, bloques:[...], idx }
    ajustes: { minutosRutina: 30, instrumentoHoy: "piano", bpm: 70, configurado: false },
  };
}
let db = cargar();
// Cada cuenta (ver cuentas.js) se guarda con su propia clave; sin cuenta activa, la clave vieja
function claveLocal() { const c = cuentaActiva(); return c ? `${CLAVE}:${c.id}` : CLAVE; }
function cargar() {
  try { const d = JSON.parse(localStorage.getItem(claveLocal())); if (d && d.schema) return d; } catch (e) {}
  return dbVacia();
}
// Migraciones suaves para datos viejos
db.libros ||= {}; db.ajustes ||= {};
function guardar() { localStorage.setItem(claveLocal(), JSON.stringify(db)); pintarRacha(); marcarCambios(); }
const yo = () => db.usuarios.find(u => u.id === db.usuarioActual);
const miProgreso = () => (db.progreso[db.usuarioActual] ||= Object.fromEntries(AREAS.map(a => [a.id, { nivel: 1, puntos: 0, historial: [] }])));
const misSesiones = () => db.sesiones.filter(s => s.usuarioId === db.usuarioActual);

function toast(t) {
  const el = document.createElement("div"); el.className = "toast"; el.textContent = t;
  document.body.appendChild(el); setTimeout(() => el.remove(), 2200);
}

// Ventana propia en lugar de confirm/prompt/alert del navegador (ver DESIGN.md, "Ventanas").
// Devuelve true/false, o la lista de valores de `campos` (null si se cancela).
function dialogo({ titulo, texto = "", ok = "Aceptar", cancelar = "Cancelar", peligro = false, campos = null }) {
  return new Promise(res => {
    const d = document.createElement("dialog"); d.className = "dlg";
    const campo = (c, i) => `<label for="dlg${i}">${esc(c.label)}</label>` + (c.opciones
      ? `<select id="dlg${i}">${c.opciones.map(([v, t]) => `<option value="${esc(v)}" ${v === c.valor ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`
      : c.tipo === "textarea" ? `<textarea id="dlg${i}" rows="4">${esc(c.valor ?? "")}</textarea>`
      : `<input id="dlg${i}" type="${c.tipo || "text"}" value="${esc(c.valor ?? "")}" ${c.tipo === "number" ? 'inputmode="numeric" min="1"' : ""} autocomplete="off">`);
    d.innerHTML = `<form method="dialog"><h3>${esc(titulo)}</h3>${texto ? `<p>${esc(texto).replace(/\n/g, "<br>")}</p>` : ""}${(campos || []).map(campo).join("")}
      <div class="dlg-acc"><button class="btn ${peligro ? "peligro" : "primary"}" value="si">${esc(ok)}</button>${cancelar ? `<button class="btn" value="no">${esc(cancelar)}</button>` : ""}</div></form>`;
    document.body.appendChild(d);
    d.addEventListener("close", () => {
      const si = d.returnValue === "si", vals = campos ? campos.map((_, i) => d.querySelector(`#dlg${i}`).value) : null;
      d.classList.add("saliendo"); setTimeout(() => d.remove(), 160); res(campos ? (si ? vals : null) : si);
    });
    d.addEventListener("click", e => { if (e.target === d) d.close("no"); });
    d.showModal(); (d.querySelector("input,select") || d.querySelector(".btn")).focus();
  });
}
const confirmar = (titulo, texto = "", o = {}) => dialogo({ titulo, texto, ...o });
const avisar = (titulo, texto = "") => dialogo({ titulo, texto, ok: "Entendido", cancelar: null });

// ---------------- Racha ----------------
function minutosPorDia() {
  const m = {}; misSesiones().forEach(s => m[s.fecha] = (m[s.fecha] || 0) + s.minutos); return m;
}
function racha() {
  const m = minutosPorDia(); let d = new Date(); let n = 0;
  if ((m[hoyISO(d)] || 0) < MINIMO_RACHA) d.setDate(d.getDate() - 1); // hoy todavía no cuenta: no rompe la racha
  while ((m[hoyISO(d)] || 0) >= MINIMO_RACHA) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function mejorRacha() {
  const dias = Object.entries(minutosPorDia()).filter(([, v]) => v >= MINIMO_RACHA).map(([k]) => k).sort();
  let best = 0, cur = 0, prev = null;
  dias.forEach(d => { const t = new Date(d + "T12:00"); cur = prev && (t - prev) / 864e5 === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = t; });
  return best;
}
function pintarRacha() { const n = racha(); const el = $("#streakBadge"); el.innerHTML = `${ic("racha", 16)}${n} ${n === 1 ? "día" : "días"}`; el.classList.toggle("cero", n === 0); if (typeof rpPintar === "function") rpPintar(); }

// ---------------- Niveles ----------------
function nivelMinimo() { return Math.min(...Object.values(miProgreso()).map(p => p.nivel)); }
function precisionOido(nivel) {
  const xs = db.intentosOido.filter(i => i.usuarioId === db.usuarioActual && i.nivel === nivel).slice(-20);
  return { n: xs.length, pct: xs.length ? Math.round(100 * xs.filter(i => i.correcta).length / xs.length) : 0 };
}
function puedeSubir(areaId) {
  const p = miProgreso()[areaId];
  if (p.nivel >= NIVELES.length) return { ok: false, motivo: "Nivel máximo." };
  if (p.puntos < PUNTOS_POR_NIVEL) return { ok: false, motivo: `Faltan ${PUNTOS_POR_NIVEL - p.puntos} bloques de práctica en este nivel.` };
  if (p.nivel > nivelMinimo()) return { ok: false, motivo: "Esperá a que las otras áreas te alcancen: todas avanzan juntas (máximo 1 nivel de diferencia)." };
  if (areaId === "oido") { const pr = precisionOido(p.nivel); if (pr.n < 20 || pr.pct < 80) return { ok: false, motivo: `Oído: necesitás 80% en los últimos 20 ejercicios del nivel (ahora ${pr.pct}% en ${pr.n}).` }; }
  return { ok: true };
}
function sumarPunto(areaId) { const p = miProgreso()[areaId]; p.puntos = Math.min(p.puntos + 1, PUNTOS_POR_NIVEL * 3); }

// ---------------- Rutina diaria ----------------
const REPARTO = { tecnica: .30, teoria: .15, oido: .15, armonia: .20, composicion: .20 };
function diaNumero() { return Math.floor(new Date(hoyISO() + "T12:00").getTime() / 864e5); }
function ejerciciosPara(areaId, nivel, instrumento) {
  const lista = PLAN[areaId][nivel].ej;
  const fil = lista.filter(e => e.inst === instrumento || e.inst === "todos");
  return fil.length ? fil : lista;
}
function generarRutina(minutos, instrumento) {
  const prog = miProgreso(); const dia = diaNumero();
  const bloques = AREAS.map((a, i) => {
    const nivel = prog[a.id].nivel;
    const opciones = ejerciciosPara(a.id, nivel, instrumento);
    const ej = opciones[(dia + i) % opciones.length];
    return { area: a.id, nivel, titulo: ej.t, desc: ej.d, minutos: Math.max(3, Math.round(minutos * REPARTO[a.id])), restante: null, completado: false };
  });
  // Calentamiento corto antes de todo: clave después de tiempo sin tocar
  bloques.unshift({ area: "tecnica", nivel: prog.tecnica.nivel, titulo: "Calentamiento", desc: "Estirá suave manos, muñecas y hombros. Después notas largas o acordes lentos, buscando relajación y buen sonido. Nada rápido todavía.", minutos: minutos >= 30 ? 4 : 2, restante: null, completado: false, calentamiento: true });
  return { fecha: hoyISO(), usuarioId: db.usuarioActual, instrumento, minutos, bloques, idx: 0 };
}
function rutina() {
  if (!db.rutinaHoy || db.rutinaHoy.fecha !== hoyISO() || db.rutinaHoy.usuarioId !== db.usuarioActual) {
    db.rutinaHoy = generarRutina(db.ajustes.minutosRutina, db.ajustes.instrumentoHoy); guardar();
  }
  return db.rutinaHoy;
}
function sesionDeHoy() {
  let s = db.sesiones.find(s => s.usuarioId === db.usuarioActual && s.fecha === hoyISO() && s.tipo === "rutina");
  if (!s) { s = { id: uid(), usuarioId: db.usuarioActual, fecha: hoyISO(), minutos: 0, bloques: [], notas: "", animo: null, tipo: "rutina" }; db.sesiones.push(s); }
  return s;
}

// ---------------- Temporizador ----------------
const T = { corriendo: false, int: null, ultimo: 0 };
function bloqueActual() { const r = rutina(); return r.bloques[r.idx]; }
function iniciarTimer() {
  const b = bloqueActual(); if (!b) return;
  Sonido.ac();
  if (b.restante === null) b.restante = b.minutos * 60;
  T.corriendo = true; T.ultimo = Date.now();
  clearInterval(T.int);
  T.int = setInterval(() => {
    const ahora = Date.now(); const dt = (ahora - T.ultimo) / 1000; T.ultimo = ahora;
    b.restante = Math.max(0, b.restante - dt);
    const el = $("#timer"); if (el) el.textContent = fmt(Math.ceil(b.restante));
    const bar = $("#timerBar"); if (bar) bar.style.width = `${100 - 100 * b.restante / (b.minutos * 60)}%`;
    if (b.restante <= 0) { pausarTimer(); Sonido.campana(); completarBloque(); }
    else if (Math.floor(b.restante) % 10 === 0) guardar();
  }, 250);
  render();
}
function pausarTimer() { T.corriendo = false; clearInterval(T.int); guardar(); render(); }
function completarBloque(saltar = false) {
  const r = rutina(); const b = r.bloques[r.idx]; if (!b) return;
  const hechos = saltar ? Math.round((b.minutos * 60 - (b.restante ?? b.minutos * 60)) / 60) : b.minutos;
  if (!saltar) { b.completado = true; if (!b.calentamiento) sumarPunto(b.area); }
  b.restante = 0;
  const s = sesionDeHoy();
  s.minutos += hechos;
  s.bloques.push({ area: b.area, nivel: b.nivel, titulo: b.titulo, minutos: hechos, completado: !saltar });
  r.idx++;
  T.corriendo = false; clearInterval(T.int);
  guardar();
  if (r.idx >= r.bloques.length) toast("¡Rutina completa!");
  render();
}

// =====================================================================
//  VISTAS
// =====================================================================
let tab = "hoy";
const ENTRENAR = ["oido", "ritmo"];
const EN_MAS = ["asistente", "componer", "mapa", "cursos", "canciones", "acordes", "referentes", "bocetos", "poesia", "lectura", "niveles", "registro", "cuentas"];
document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => b.dataset.tab === "mas" ? abrirMas() : irA(b.dataset.tab));
function abrirMas() { const s = $("#sheetMas"); s.hidden = false; requestAnimationFrame(() => s.classList.add("abierto")); }
function cerrarMas() { const s = $("#sheetMas"); s.classList.remove("abierto"); setTimeout(() => s.hidden = true, 180); }
document.querySelectorAll("#sheetMas [data-cerrar]").forEach(b => b.onclick = cerrarMas);
document.querySelectorAll("#sheetMas [data-ir]").forEach(b => b.onclick = () => { cerrarMas(); irA(b.dataset.ir); });
function irA(t) {
  if (t === "entrenar") t = db.ajustes.entrenar || "oido";
  if (ENTRENAR.includes(t)) db.ajustes.entrenar = t;
  if (t !== "partituras") pPausa();
  if (t !== tab) { if (typeof lecSalir === "function") lecSalir(); if (typeof poParar === "function") poParar(); if (typeof cnParar === "function") cnParar(); Sonido.callar(); if (typeof pararRitmo === "function" && RT.modo) pararRitmo(); if (typeof L !== "undefined") L.sonando = null; }
  tab = t; marcarNav();
  window.scrollTo(0, 0); render();
}
function marcarNav() {
  document.querySelectorAll("#tabs button").forEach(b => {
    const d = b.dataset.tab;
    b.classList.toggle("active", d === tab || (d === "entrenar" && ENTRENAR.includes(tab)));
    b.classList.toggle("m-active", d === "mas" && EN_MAS.includes(tab));
  });
}
// Encabezado compartido de Entrenar: Oído | Ritmo
function cabeceraEntrenar(sub) {
  return `<div class="seg seg-top">${[["oido", "Oído", "oido"], ["ritmo", "Ritmo", "ritmo"]].map(([k, t, i]) => `<button data-ent="${k}" class="${k === sub ? "on" : ""}">${ic(i, 16)}${t}</button>`).join("")}</div>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-ent]"); if (b && b.dataset.ent !== tab) irA(b.dataset.ent); });
function render() {
  const v = $("#view"); v.classList.toggle("wide", tab === "partituras" || (tab === "libros" && L.lector) || (tab === "canciones" && (CN.vista === "ver" || CN.vista === "revisar" || (CN.vista === "nueva" && CN.orig))) || tab === "mapa" || tab === "cursos" || tab === "poesia" || (tab === "lectura" && LE.lector));
  v.dataset.vista = tab;
  if (!cuentaActiva()) return vistaEntrar(v);
  if (pideClaveMaestra()) return vistaClaveMaestra(v);
  if (tab === "cuentas" && !esMaestra()) tab = "hoy";
  if (!db.ajustes.configurado) { v.innerHTML = vistaBienvenida(); enlazarBienvenida(); return; }
  ({ hoy: vistaHoy, niveles: vistaNiveles, oido: vistaOido, ritmo: vistaRitmo, partituras: vistaPartituras, libros: vistaLibros, acordes: vistaAcordes, canciones: vistaCanciones, referentes: vistaReferentes, asistente: vistaAsistente, componer: vistaComponer, mapa: vistaMapa, cursos: vistaCursos, poesia: vistaPoesia, lectura: vistaLectura, bocetos: vistaBocetos, registro: vistaRegistro, cuentas: vistaCuentas })[tab](v);
}

// ---------------- Bienvenida / diagnóstico ----------------
function vistaBienvenida() {
  const sugerido = { tecnica: 1, teoria: 2, oido: 2, armonia: 2, composicion: 1 };
  return `
  <h1>Bienvenido</h1>
  <div class="card">
    <p>Esta app arma una rutina diaria con <b>técnica, teoría, oído, armonía y composición</b>, y te hace avanzar en las cinco <b>a la vez</b>, por escalones.</p>
    <p class="muted small">Como venís de un nivel intermedio alto pero sin practicar, te sugiero arrancar abajo en técnica y composición (para recuperar hábito y manos) y un escalón más arriba en el resto. Lo vas a subir rápido si ya lo sabés.</p>
    <label>¿Cómo te llamo?</label><input id="bNombre" placeholder="Tu nombre" value="${esc(yo().nombre)}">
    <label>Instrumento principal para la rutina (se cambia cada día)</label>
    <select id="bInst">${["piano","guitarra","bajo","produccion"].map(i => `<option value="${i}">${nombreInst(i)}</option>`).join("")}</select>
    <label>Minutos por día</label>
    <select id="bMin">${[20,30,45,60].map(m => `<option ${m === 30 ? "selected" : ""}>${m}</option>`).join("")}</select>
    <h2>Nivel de partida por área</h2>
    ${AREAS.map(a => `<div class="row area-${a.id}" style="margin:6px 0"><span class="grow"><span class="dot"></span>${a.nombre}</span>
      <select id="bN-${a.id}" style="width:auto">${NIVELES.slice(0, 4).map(n => `<option value="${n.n}" ${n.n === sugerido[a.id] ? "selected" : ""}>${n.n} · ${n.nombre}</option>`).join("")}</select></div>`).join("")}
    <div style="margin-top:16px"><button class="btn primary" id="bOk">Empezar</button></div>
  </div>`;
}
function enlazarBienvenida() {
  $("#bOk").onclick = () => {
    yo().nombre = $("#bNombre").value.trim();
    db.ajustes.instrumentoHoy = $("#bInst").value; db.ajustes.minutosRutina = +$("#bMin").value;
    const p = miProgreso(); AREAS.forEach(a => { p[a.id].nivel = +$(`#bN-${a.id}`).value; p[a.id].historial.push({ nivel: p[a.id].nivel, fecha: hoyISO(), inicial: true }); });
    db.ajustes.configurado = true; db.rutinaHoy = null; guardar(); render();
  };
}
const nombreInst = i => ({ piano: "Piano", guitarra: "Guitarra", bajo: "Bajo", produccion: "Producción" }[i] || i);
const ANIMOS = ["Costó", "Normal", "Bien", "Muy bien"];

// ---------------- HOY ----------------
function vistaHoy(v) {
  const r = rutina(); const b = r.bloques[r.idx]; const hechos = r.bloques.filter(x => x.completado).length;
  const minHoy = minutosPorDia()[hoyISO()] || 0;
  const tareas = db.tareas.filter(t => t.asignadaA === db.usuarioActual && t.estado !== "hecha");
  const saludo = yo().nombre ? `Hola, ${esc(yo().nombre)}` : "Hoy";
  const fila = (x, i) => {
    const estado = x.completado ? "done" : i < r.idx ? "done skip" : i === r.idx ? "current" : "";
    const chk = x.completado ? `<span class="check on">${ic("check", 16)}</span>` : i < r.idx ? `<span class="check skip"></span>` : `<span class="check"></span>`;
    return `<div class="lrow area-${x.area} ${estado}">${chk}<span class="t">${esc(x.titulo)}</span><span class="tag"><span class="dot"></span>${area(x.area).nombre}</span><span class="num">${x.minutos} min</span></div>`;
  };
  const pend = r.bloques.map((x, i) => [x, i]).filter(([, i]) => i >= r.idx);
  const listos = r.bloques.map((x, i) => [x, i]).filter(([, i]) => i < r.idx);
  v.innerHTML = `
  <h1>${saludo}</h1>
  <p class="lead">${hechos} de ${r.bloques.length} bloques · ${minHoy} min hoy${minHoy >= MINIMO_RACHA ? " · la racha está a salvo" : ` · ${MINIMO_RACHA} min mantienen la racha`}</p>
  <div class="row" style="align-items:flex-end">
    <div class="seg grow">${["piano","guitarra","bajo","produccion"].map(i => `<button data-inst="${i}" class="${i === r.instrumento ? "on" : ""}">${nombreInst(i)}</button>`).join("")}</div>
    <select id="hMin" style="width:auto">${[20,30,45,60].map(m => `<option value="${m}" ${m === r.minutos ? "selected" : ""}>${m} min</option>`).join("")}</select>
  </div>

  ${b ? `
  <div class="focus area-${b.area}" style="margin-top:20px">
    <div class="focus-top"><span class="tag"><span class="dot"></span>${area(b.area).nombre}</span><span class="chip">Nivel ${b.nivel} · ${NIVELES[b.nivel - 1].nombre}</span></div>
    <h2 style="margin:10px 0 4px;font-size:20px">${esc(b.titulo)}</h2>
    <p class="muted">${esc(b.desc)}</p>
    <div class="timer" id="timer">${fmt(Math.ceil(b.restante ?? b.minutos * 60))}</div>
    <div class="bar"><i id="timerBar" style="width:${b.restante === null ? 0 : 100 - 100 * b.restante / (b.minutos * 60)}%"></i></div>
    <div class="actions">
      ${T.corriendo ? `<button class="btn big" id="tPausa">${ic("pausa")}Pausar</button>` : `<button class="btn primary big" id="tPlay">${ic("play")}${b.restante === null ? "Empezar" : "Seguir"}</button>`}
      <button class="btn ok big" id="tListo">${ic("check")}Listo</button>
      <button class="btn ghost big" id="tSaltar" title="Pasa al siguiente sin sumar punto">${ic("saltar")}Saltar</button>
    </div>
    ${b.area === "oido" || b.area === "composicion" ? `<div class="actions" style="margin-top:8px">
      ${b.area === "oido" ? `<button class="btn sm" id="tOido">${ic("oido", 16)}Abrir ejercicios de oído</button>` : ""}
      ${b.area === "composicion" ? `<button class="btn sm" id="tBoceto">${ic("bocetos", 16)}Nuevo boceto</button>` : ""}</div>` : ""}
  </div>` : `
  <div class="focus" style="margin-top:20px"><h2 style="margin:0 0 4px">Rutina terminada</h2><p class="muted">¿Cómo te fue? Una línea alcanza: te va a servir para ver tu evolución.</p>
    <textarea id="hNotas" placeholder="Qué salió bien, qué costó, qué repetir mañana">${esc(sesionDeHoy().notas)}</textarea>
    <div class="row" style="margin-top:10px">${ANIMOS.map((e, i) => `<button class="btn sm ${sesionDeHoy().animo === i ? "primary" : ""}" data-animo="${i}">${e}</button>`).join("")}
    <span class="grow"></span><button class="btn primary" id="hGuardarNotas">Guardar</button></div></div>`}

  ${pend.length ? `<div class="sec-head" data-sec="pend">${ic("chevron")}Pendientes <span class="n">${pend.length}</span></div>
  <div class="lhead"><span></span><span>Bloque</span><span class="c3">Área</span><span style="text-align:right">Tiempo</span></div>
  <div class="list">${pend.map(([x, i]) => fila(x, i)).join("")}</div>` : ""}
  ${listos.length ? `<div class="sec-head" data-sec="hechos">${ic("chevron")}Hechos <span class="n">${listos.length}</span></div>
  <div class="list">${listos.map(([x, i]) => fila(x, i)).join("")}</div>` : ""}

  <div class="sec-head" data-sec="mas">${ic("chevron")}Más para hoy</div>
  <div class="list">${masParaHoy()}</div>
  ${typeof refDelDiaHTML === "function" ? refDelDiaHTML() : ""}

  <div class="sec-head">${ic("chevron")}Tareas <span class="n">${tareas.length}</span></div>
  <div class="list">
    ${tareas.map(t => `<label class="lrow ${t.area ? "area-" + t.area : ""}" style="margin:0;color:inherit;cursor:pointer"><input type="checkbox" data-tarea="${t.id}" style="width:18px;height:18px">
      <span class="t">${esc(t.titulo)} ${t.asignadaPor ? `<span class="chip">de tu profe</span>` : ""}</span>
      <span class="tag">${t.area ? `<span class="dot"></span>${area(t.area)?.nombre}` : ""}</span><span class="num small">${t.vence ? t.vence.slice(5).split("-").reverse().join("/") : ""}</span></label>`).join("")}
    <div class="addrow"><span class="muted" style="width:26px">${ic("mas")}</span>
      <input id="tNueva" placeholder="Agregar tarea y Enter…" style="border:0;box-shadow:none;padding:6px 0;flex:1 1 180px;width:auto">
      <select id="tArea" style="width:auto"><option value="">Área</option>${AREAS.map(a => `<option value="${a.id}">${a.nombre}</option>`).join("")}</select>
      <input type="date" id="tVence" style="width:auto"></div>
  </div>
  ${tareas.length ? "" : `<p class="muted small">Objetivos de la semana, como "sacar el estribillo de X". A futuro, acá aparecen las tareas que asigne un profesor.</p>`}

  <h2>Metrónomo</h2>
  <div class="card soft"><div class="row">
    <button class="btn ${Sonido.metroOn ? "bad" : "primary"}" id="mBtn">${Sonido.metroOn ? ic("stop") + "Parar" : ic("metronomo") + "Metrónomo"}</button>
    <input type="range" id="mBpm" min="40" max="220" value="${db.ajustes.bpm}" class="grow">
    <b id="mVal" style="width:72px;text-align:right;font-variant-numeric:tabular-nums">${db.ajustes.bpm} bpm</b>
  </div></div>

  <div class="row" style="margin-top:20px"><span class="grow muted small">¿Practicaste fuera de la rutina?</span><button class="btn sm" id="hLibre">${ic("mas", 16)}Registrar práctica libre</button></div>
  `;
  if (typeof enlazarRefDelDia === "function") enlazarRefDelDia(v);
  document.querySelectorAll("[data-sec]").forEach(h => h.onclick = () => { h.classList.toggle("cerrado"); let n = h.nextElementSibling; while (n && !n.classList.contains("sec-head") && n.tagName !== "H2") { n.style.display = h.classList.contains("cerrado") ? "none" : ""; n = n.nextElementSibling; } });
  document.querySelectorAll("[data-hoy]").forEach(x => x.onclick = () => {
    const [k, a, b] = x.dataset.hoy.split("|");
    if (k === "ritmo") irA("ritmo");
    if (k === "libro") { b ? abrirCap(a, b) : (L.libro = a, L.cap = null); irA("libros"); }
    if (k === "poema") { PO.sub = "antologia"; PO.poema = a; PO.metrica = false; irA("poesia"); }
    if (k === "lectura") { if (a) leAbrirLector(a); else { LE.sub = "inicio"; irA("lectura"); } }
    if (k === "acorde") { AC.modo = "buscar"; AC.raiz = +a; AC.tipo = b; AC.bajo = null; irA("acordes"); }
  });
  document.querySelectorAll("[data-inst]").forEach(x => x.onclick = () => { if (x.dataset.inst === r.instrumento) return; db.ajustes.instrumentoHoy = x.dataset.inst; rehacerRutina(); });
  $("#tNueva").onkeydown = e => { if (e.key === "Enter") agregarTarea(); };
  $("#tArea").onchange = () => $("#tNueva").focus();
  $("#hMin").onchange = e => { db.ajustes.minutosRutina = +e.target.value; rehacerRutina(); };
  if (b) {
    $("#tPlay") && ($("#tPlay").onclick = iniciarTimer);
    $("#tPausa") && ($("#tPausa").onclick = pausarTimer);
    $("#tListo").onclick = () => completarBloque(false);
    $("#tSaltar").onclick = () => completarBloque(true);
    $("#tOido") && ($("#tOido").onclick = () => irA("oido"));
    $("#tBoceto") && ($("#tBoceto").onclick = () => { editando = nuevoBoceto(); irA("bocetos"); });
  } else {
    document.querySelectorAll("[data-animo]").forEach(x => x.onclick = () => { sesionDeHoy().animo = +x.dataset.animo; guardar(); render(); });
    $("#hGuardarNotas").onclick = () => { sesionDeHoy().notas = $("#hNotas").value; guardar(); toast("Guardado"); };
  }
  $("#mBtn").onclick = () => { Sonido.metroOn ? Sonido.metroStop() : Sonido.metroStart(db.ajustes.bpm); render(); };
  $("#mBpm").oninput = e => { db.ajustes.bpm = +e.target.value; $("#mVal").textContent = `${e.target.value} bpm`; Sonido.metroBpm(+e.target.value); };
  $("#mBpm").onchange = guardar;
  document.querySelectorAll("[data-tarea]").forEach(c => c.onchange = () => { const t = db.tareas.find(t => t.id === c.dataset.tarea); t.estado = "hecha"; t.hecha = new Date().toISOString(); if (t.area) sumarPunto(t.area); guardar(); toast("Tarea hecha"); render(); });
  function agregarTarea() {
    const titulo = $("#tNueva").value.trim(); if (!titulo) return;
    db.tareas.push({ id: uid(), asignadaA: db.usuarioActual, asignadaPor: null, titulo, area: $("#tArea").value || null, descripcion: "", vence: $("#tVence").value || null, estado: "pendiente", creada: new Date().toISOString() });
    guardar(); render();
  }
  $("#hLibre").onclick = async () => {
    const r = await dialogo({ titulo: "Registrar práctica libre", ok: "Registrar", campos: [{ label: "Minutos", tipo: "number", valor: "20" }, { label: "Área", opciones: [["", "Sin área"], ...AREAS.map(x => [x.id, x.nombre])], valor: "" }, { label: "Nota corta (opcional)", valor: "" }] });
    if (!r) return; const m = +r[0]; if (!m) return;
    const a = r[1] || null, n = r[2] || "";
    db.sesiones.push({ id: uid(), usuarioId: db.usuarioActual, fecha: hoyISO(), minutos: m, bloques: a && area(a) ? [{ area: a, nivel: miProgreso()[a].nivel, titulo: "Práctica libre", minutos: m, completado: true }] : [], notas: n, animo: null, tipo: "libre" });
    if (a && area(a)) sumarPunto(a);
    guardar(); render();
  };
}
function masParaHoy() {
  const R = estRitmo(); const N = NIVELES_RITMO[R.nivel - 1]; const mejorR = R.mejores[`${R.nivel}|${N.compuesto ? "6/8" : R.compas}|${R.num}`];
  const ult = LIBROS.map(l => ({ l, e: estLibro(l.id) })).filter(x => x.e.ultimo).sort((a, b) => (b.e.ultimoFecha || "").localeCompare(a.e.ultimoFecha || ""))[0];
  let libro, cap;
  if (ult) { libro = ult.l; const caps = capsDe(libro); const i = caps.findIndex(c => c.id === ult.e.ultimo); cap = ult.e.caps[ult.e.ultimo]?.estudiado && caps[i + 1] ? caps[i + 1] : caps[i]; }
  else { libro = LIBROS[0]; cap = capsDe(libro)[0]; }
  const dia = diaNumero(); const TIPOS_DIA = ["maj7", "m7", "7", "m7b5", "9", "m9", "6", "add9", "sus4", "7sus4", "dim7", "13", "maj9", "m6"];
  const rz = (dia * 5) % 12, tp = TIPOS_DIA[dia % TIPOS_DIA.length];
  return `
  <button class="lrow lrow-btn area-teoria" data-hoy="ritmo"><span class="hoy-ic">${ic("ritmo", 16)}</span><span class="t">Lectura rítmica <span class="mini muted">· ${esc(N.t)}, ejercicio ${R.num}</span></span><span class="tag"><span class="dot"></span>Teoría</span><span class="num">${mejorR !== undefined ? mejorR + "%" : "5 min"}</span></button>
  <button class="lrow lrow-btn area-${cap.area}" data-hoy="libro|${libro.id}|${cap.id}"><span class="hoy-ic">${ic("libros", 16)}</span><span class="t">${ult ? "Seguir leyendo" : "Empezar a leer"}: ${esc(cap.t)} <span class="mini muted">· ${esc(libro.titulo)}</span></span><span class="tag"><span class="dot"></span>${area(cap.area).nombre}</span><span class="num">15 min</span></button>
  <button class="lrow lrow-btn area-armonia" data-hoy="acorde|${rz}|${tp}"><span class="hoy-ic">${ic("acordes", 16)}</span><span class="t">Acorde del día: ${nombreAc(rz, tp)} <span class="mini muted">· tocalo en 3 posiciones</span></span><span class="tag"><span class="dot"></span>Armonía</span><span class="num">5 min</span></button>
  ${typeof poemaDelDia === "function" ? (() => { const p = poemaDelDia(), l = leActual(), m = leHoyMin(); return `
  <button class="lrow lrow-btn area-letras" data-hoy="poema|${p.id}"><span class="hoy-ic">${ic("pluma", 16)}</span><span class="t">Poema del día: ${esc(p.titulo)} <span class="mini muted">· ${esc(p.autor)}</span></span><span class="tag"><span class="dot"></span>Letras</span><span class="num">3 min</span></button>
  <button class="lrow lrow-btn area-letras" data-hoy="lectura|${l?.archivo ? l.id : ""}"><span class="hoy-ic">${ic("lectura", 16)}</span><span class="t">${l ? `Seguir leyendo: ${esc(l.titulo)}` : "Leer un rato"} <span class="mini muted">· ${m ? `${m} de ${leDb().meta.diaria} min hoy` : `${leDb().meta.diaria} min de lectura`}</span></span><span class="tag"><span class="dot"></span>Letras</span><span class="num">${Math.max(0, leDb().meta.diaria - m)} min</span></button>`; })() : ""}`;
}
async function rehacerRutina() {
  const r = db.rutinaHoy; const empezada = r && r.bloques.some(b => b.completado || b.restante !== null);
  if (empezada && !await confirmar("¿Rehacer la rutina de hoy?", "Ya la empezaste. Lo practicado queda registrado.", { ok: "Rehacer" })) { render(); return; }
  pausarTimer(); db.rutinaHoy = generarRutina(db.ajustes.minutosRutina, db.ajustes.instrumentoHoy); guardar(); render();
}

// ---------------- NIVELES ----------------
function vistaNiveles(v) {
  const p = miProgreso(); const min = nivelMinimo();
  v.innerHTML = `
  <h1>Niveles</h1>
  <div class="notice">Las cinco áreas avanzan <b>juntas</b>: ninguna puede quedar más de un nivel por encima de la más baja. Así la técnica no se separa del oído, ni la teoría de lo que componés.</div>
  <div class="card"><b>Nivel general: ${min} · ${NIVELES[min - 1].nombre}</b><div class="muted small">${NIVELES[min - 1].desc}</div></div>
  <div class="levels">
  ${AREAS.map(a => {
    const pr = p[a.id]; const pl = PLAN[a.id][pr.nivel]; const s = puedeSubir(a.id);
    const oi = a.id === "oido" ? precisionOido(pr.nivel) : null;
    return `<div class="card block area-${a.id}">
      <div class="row"><h3 class="grow"><span class="tag" style="font-size:15px;color:var(--text);font-weight:600"><span class="dot"></span>${a.nombre}</span></h3><span class="chip">Nivel ${pr.nivel} · ${NIVELES[pr.nivel - 1].nombre}</span></div>
      <div class="lvl-steps">${NIVELES.map(n => `<b class="${n.n <= pr.nivel ? "on" : ""}"></b>`).join("")}</div>
      <div class="small muted">Bloques en este nivel: ${Math.min(pr.puntos, PUNTOS_POR_NIVEL)}/${PUNTOS_POR_NIVEL}${oi ? ` · Precisión: ${oi.pct}% (${oi.n}/20)` : ""}</div>
      <div class="bar" style="margin:6px 0 10px"><i style="width:${Math.min(100, 100 * pr.puntos / PUNTOS_POR_NIVEL)}%"></i></div>
      <b class="small">Objetivos del nivel</b>
      <ul class="tight small">${pl.objetivos.map(o => `<li>${esc(o)}</li>`).join("")}</ul>
      <details><summary class="small muted">Ver ejercicios del nivel</summary>
        <ul class="tight small">${pl.ej.map(e => `<li><b>${esc(e.t)}</b> <span class="chip">${e.inst}</span><br><span class="muted">${esc(e.d)}</span></li>`).join("")}</ul></details>
      <div class="row" style="margin-top:10px">
        <button class="btn ${s.ok ? "primary" : ""}" data-subir="${a.id}" ${s.ok ? "" : "disabled"}>Subir de nivel</button>
        ${pr.nivel > 1 ? `<button class="btn sm" data-bajar="${a.id}">Bajar uno</button>` : ""}
        ${s.ok ? "" : `<span class="muted small grow">${s.motivo}</span>`}
      </div></div>`;
  }).join("")}
  </div>`;
  document.querySelectorAll("[data-subir]").forEach(b => b.onclick = async () => {
    const id = b.dataset.subir; const pr = p[id];
    if (!await confirmar("Antes de subir: ¿cumplís estos objetivos?", `• ${PLAN[id][pr.nivel].objetivos.join("\n• ")}`, { ok: "Sí, subir de nivel" })) return;
    pr.nivel++; pr.puntos = 0; pr.historial.push({ nivel: pr.nivel, fecha: hoyISO() });
    db.rutinaHoy = null; guardar(); toast(`${area(id).nombre}: nivel ${pr.nivel}`); render();
  });
  document.querySelectorAll("[data-bajar]").forEach(b => b.onclick = async () => {
    const pr = p[b.dataset.bajar]; if (!await confirmar("¿Bajar un nivel en esta área?", "Está bien hacerlo si te quedó grande.", { ok: "Bajar" })) return;
    pr.nivel--; pr.puntos = 0; pr.historial.push({ nivel: pr.nivel, fecha: hoyISO(), bajada: true }); db.rutinaHoy = null; guardar(); render();
  });
}

// ---------------- OÍDO ----------------
const O = { nivel: null, modo: "asc", pregunta: null, respondida: false, aciertos: 0, total: 0, tonica: 60 };
function vistaOido(v) {
  const nivelOido = miProgreso().oido.nivel;
  if (!O.nivel || O.nivel > nivelOido) O.nivel = nivelOido;
  const juego = PLAN.oido[O.nivel].juego; const pr = precisionOido(O.nivel);
  v.innerHTML = `
  ${cabeceraEntrenar("oido")}
  <div class="page-head"><h1>Entrenamiento auditivo</h1><p class="lead">Intervalos, acordes, escalas y progresiones según tu nivel de oído.</p></div>
  <div class="row oido-ctl"><span class="small muted">Nivel</span>
    <select id="oNivel" style="width:auto">${NIVELES.filter(n => n.n <= nivelOido).map(n => `<option value="${n.n}" ${n.n === O.nivel ? "selected" : ""}>${n.n} · ${tituloJuego(PLAN.oido[n.n].juego.tipo)}</option>`).join("")}</select>
    ${juego.tipo === "intervalos" ? `<div class="pills">${[["asc","Ascendente"],["desc","Descendente"],["arm","Juntas"]].map(([k, l]) => `<button data-modo="${k}" class="${O.modo === k ? "on" : ""}">${l}</button>`).join("")}</div>` : ""}
  </div>
  <div class="oido-stats" id="oStats">${statsOido(pr, nivelOido)}</div>
  <div class="widget oido-juego">
    <h3>${tituloJuego(juego.tipo)}</h3>
    <p class="muted small">${ayudaJuego(juego.tipo)}</p>
    <div class="row" style="justify-content:center;margin-top:12px">
      <button class="btn primary" id="oNueva">${O.pregunta ? ic("saltar", 16) + "Siguiente" : ic("play", 16) + "Empezar"}</button>
      <button class="btn" id="oRepetir" ${O.pregunta ? "" : "disabled"}>${ic("repetir", 16)}Repetir</button>
      ${juego.tipo !== "progresiones" ? `<button class="btn" id="oRef" ${O.pregunta ? "" : "disabled"}>${ic("diana", 16)}Tónica</button>` : ""}
    </div>
    <div class="opts" id="oOpts">${juego.set.map(k => `<button class="btn" data-r="${esc(k)}" ${O.pregunta ? "" : "disabled"}>${esc(etiqueta(juego.tipo, k))}</button>`).join("")}</div>
    <p id="oFeedback" style="min-height:24px;margin-top:12px"></p>
  </div>
  <p class="small muted" style="margin-top:14px">Consejo: antes de responder, cantá lo que escuchaste. Si fallás, tocá la opción correcta en tu instrumento.</p>`;

  $("#oNivel").onchange = e => { O.nivel = +e.target.value; O.pregunta = null; render(); };
  document.querySelectorAll("[data-modo]").forEach(b => b.onclick = () => { O.modo = b.dataset.modo; O.pregunta = null; render(); });
  $("#oNueva").onclick = () => { nuevaPregunta(juego); render(); reproducir(); };
  $("#oRepetir").onclick = reproducir;
  $("#oRef") && ($("#oRef").onclick = () => Sonido.tocar([O.pregunta.tonica], { dur: 1 }));
  document.querySelectorAll("[data-r]").forEach(b => b.onclick = () => responder(b.dataset.r, b));
}
function statsOido(pr, nivelOido) {
  return `<div><b>${O.aciertos}/${O.total}</b><span>en esta sesión</span></div><div><b>${pr.pct}%</b><span>últimos 20 del nivel (${pr.n})</span></div>${O.nivel === nivelOido ? `<div><b>80%</b><span>meta para subir</span></div>` : ""}`;
}
const tituloJuego = t => ({ intervalos: "Intervalos", acordes: "Calidad de acordes", escalas: "Escalas y modos", progresiones: "Progresiones" }[t]);
const ayudaJuego = t => ({ intervalos: "Escuchá dos notas y decí qué intervalo es.", acordes: "Escuchá el acorde (arpegiado y después junto) y decí su calidad.", escalas: "Escuchá la escala completa y decí cuál es.", progresiones: "Escuchá 4 acordes en tonalidad mayor y elegí la progresión." }[t]);
function etiqueta(tipo, k) {
  if (tipo === "intervalos") return Sonido.NOMBRE_INTERVALO[k];
  if (tipo === "acordes") return Sonido.NOMBRE_ACORDE[k] || k;
  if (tipo === "escalas") return Sonido.NOMBRE_ESCALA[k] || k;
  return k;
}
function nuevaPregunta(juego) {
  const k = juego.set[Math.floor(Math.random() * juego.set.length)];
  const tonica = 52 + Math.floor(Math.random() * 14); // Mi3 a Fa4
  O.pregunta = { tipo: juego.tipo, k, tonica }; O.respondida = false;
}
function reproducir() {
  const q = O.pregunta; if (!q) return;
  if (q.tipo === "intervalos") {
    const st = Sonido.INTERVALOS[q.k];
    if (O.modo === "asc") Sonido.tocar([q.tonica, q.tonica + st], { arpegio: true, gap: 0.7, dur: 0.9 });
    else if (O.modo === "desc") Sonido.tocar([q.tonica + st, q.tonica], { arpegio: true, gap: 0.7, dur: 0.9 });
    else Sonido.tocar([q.tonica, q.tonica + st], { dur: 1.5 });
  } else if (q.tipo === "acordes") {
    const notas = Sonido.ACORDES[q.k].map(i => q.tonica + i);
    const d = Sonido.tocar(notas, { arpegio: true, gap: 0.35, dur: 0.6 });
    Sonido.tocar(notas, { dur: 1.6, offset: d });
  } else if (q.tipo === "escalas") {
    Sonido.tocar(Sonido.ESCALAS[q.k].map(i => q.tonica + i), { arpegio: true, gap: 0.32, dur: 0.4 });
  } else {
    const raiz = q.tonica % 12;
    const lista = q.k.split("-").map(g => { const [st, tipo] = Sonido.GRADOS[g]; return { pc: (raiz + st) % 12, tipo, bajoPc: null }; });
    Sonido.tocarProgresion(lista, 90, 3);
  }
}
function responder(r, boton) {
  const q = O.pregunta; if (!q || O.respondida) return;
  O.respondida = true; const ok = r === q.k;
  O.total++; if (ok) O.aciertos++;
  db.intentosOido.push({ usuarioId: db.usuarioActual, fecha: hoyISO(), tipo: q.tipo, nivel: O.nivel, correcta: ok, k: q.k });
  if (db.intentosOido.length > 3000) db.intentosOido = db.intentosOido.slice(-2000);
  guardar();
  boton.classList.add(ok ? "right" : "wrong");
  if (!ok) document.querySelector(`[data-r="${CSS.escape(q.k)}"]`)?.classList.add("right");
  const ref = q.tipo === "intervalos" && REF_INTERVALOS[q.k] ? ` · Referencia: <i>${esc(REF_INTERVALOS[q.k])}</i>` : "";
  const pr = precisionOido(O.nivel); $("#oStats").innerHTML = statsOido(pr, miProgreso().oido.nivel);
  $("#oFeedback").innerHTML = (ok ? `<b style="color:var(--ok)">¡Bien!</b>` : `<span style="color:var(--bad)">Era</span> <b>${esc(etiqueta(q.tipo, q.k))}</b>`) + ref;
}

// ---------------- BOCETOS ----------------
let editando = null;
function nuevoBoceto() {
  const b = { id: uid(), usuarioId: db.usuarioActual, titulo: "", tonalidad: "C", tempo: 90, compas: "4/4", acordes: "", notas: "", estado: "idea", creado: new Date().toISOString(), editado: new Date().toISOString() };
  db.bocetos.unshift(b); guardar(); return b.id;
}
const ESTADOS = { idea: "Idea", desarrollo: "En desarrollo", terminado: "Terminado" };
function vistaBocetos(v) {
  if (editando) return vistaEditor(v);
  const mis = db.bocetos.filter(b => b.usuarioId === db.usuarioActual);
  const dm = iso => iso.slice(8, 10) + "/" + iso.slice(5, 7);
  v.innerHTML = `
  <div class="page-head row" style="align-items:flex-start"><div class="grow"><h1>Bocetos</h1><p class="lead">Ideas, progresiones, letras, motivos. No hace falta que estén buenas: lo importante es guardarlas y volver a ellas.</p></div>
    <div class="row"><button class="btn" id="bComp">${ic("bocetos", 16)}Componer</button><button class="btn primary" id="bNuevo">${ic("mas", 16)}Nuevo boceto</button></div></div>
  ${mis.length ? `<div class="lhead"><span></span><span>Boceto</span><span class="c3">Estado</span><span style="text-align:right">Editado</span></div>
  <div class="list">${mis.map(b => `<button class="lrow lrow-btn" data-abrir="${b.id}">
    <span class="boc-ic">${ic("bocetos", 16)}</span>
    <span class="t boc-t"><span>${esc(b.titulo || "Sin título")}</span><span class="boc-sub">${b.acordes ? `<span class="chordline">${esc(b.acordes.split("\n")[0].slice(0, 60))}</span>` : `${esc(b.tonalidad)} · ${b.tempo} bpm · ${esc(b.compas)}`}</span></span>
    <span class="tag"><span class="est est-${b.estado}"></span>${ESTADOS[b.estado]}</span>
    <span class="num">${dm(b.editado)}</span></button>`).join("")}</div>`
  : `<div class="empty">${ic("bocetos", 26)}<b>Todavía no hay bocetos</b><p>Guardá acá tu primera idea: una progresión, un motivo o una frase de letra. Desde los libros y el buscador de acordes también se crean bocetos.</p></div>`}`;
  $("#bNuevo").onclick = () => { editando = nuevoBoceto(); render(); };
  $("#bComp").onclick = () => irA("componer");
  document.querySelectorAll("[data-abrir]").forEach(c => c.onclick = () => { editando = c.dataset.abrir; render(); });
}
function vistaEditor(v) {
  const b = db.bocetos.find(x => x.id === editando); if (!b) { editando = null; return render(); }
  v.innerHTML = `
  <div class="row" style="margin-bottom:8px"><button class="back" id="eVolver">${ic("atras", 16)}Bocetos</button><span class="grow"></span><button class="btn sm ghost" id="eBorrar">${ic("basura", 16)}Borrar</button></div>
  <div class="card">
    <label>Título</label><input id="eTitulo" value="${esc(b.titulo)}" placeholder="Ej: balada en La menor">
    <div class="row">
      <div class="grow"><label>Tonalidad</label><input id="eTon" value="${esc(b.tonalidad)}"></div>
      <div class="grow"><label>Tempo</label><input id="eTempo" type="number" min="30" max="260" value="${b.tempo}"></div>
      <div class="grow"><label>Compás</label><input id="eCompas" value="${esc(b.compas)}"></div>
      <div class="grow"><label>Estado</label><select id="eEstado">${Object.entries(ESTADOS).map(([k, l]) => `<option value="${k}" ${k === b.estado ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    </div>
    <label>Progresión (un acorde por compás, separados por espacio o |. Ej: Am F C G · Dm7 G7 Cmaj7 · Lam Fa Do Sol)</label>
    <textarea id="eAcordes" class="chordline" placeholder="Am | F | C | G">${esc(b.acordes)}</textarea>
    <div class="row" style="margin-top:8px">
      <button class="btn primary" id="ePlay">${ic("play")}Escuchar progresión</button>
      <select id="ePulsos" style="width:auto"><option value="4">1 acorde = 4 pulsos</option><option value="2">2 pulsos</option><option value="3">3 pulsos</option></select>
      <button class="btn" id="eVer">${ic("partituras")}Ver en el reproductor</button>
      <span id="eErr" class="small" style="color:var(--bad)"></span>
    </div>
    <label>Notas, letra, melodía, ideas de arreglo</label>
    <textarea id="eNotas" style="min-height:160px" placeholder="Melodía: E-G-A... / Letra / Qué quiero que transmita / Próximo paso">${esc(b.notas)}</textarea>
    <div class="muted small" style="margin-top:6px">Se guarda solo mientras escribís.</div>
  </div>
  <div class="card small"><b>Análisis rápido</b><div id="eAnalisis" class="muted" style="margin-top:4px"></div></div>`;

  const save = () => {
    Object.assign(b, { titulo: $("#eTitulo").value, tonalidad: $("#eTon").value, tempo: +$("#eTempo").value || 90, compas: $("#eCompas").value, estado: $("#eEstado").value, acordes: $("#eAcordes").value, notas: $("#eNotas").value, editado: new Date().toISOString() });
    guardar(); analizar(b);
  };
  ["#eTitulo", "#eTon", "#eTempo", "#eCompas", "#eAcordes", "#eNotas"].forEach(s => $(s).oninput = save);
  $("#eEstado").onchange = save;
  $("#eVolver").onclick = () => { editando = null; render(); };
  $("#eBorrar").onclick = async () => { if (await confirmar("¿Borrar este boceto?", "", { ok: "Borrar", peligro: true })) { db.bocetos = db.bocetos.filter(x => x.id !== b.id); editando = null; guardar(); render(); } };
  $("#ePlay").onclick = () => {
    const { acordes, malos } = leerProgresion(b.acordes);
    $("#eErr").textContent = malos.length ? `No entendí: ${malos.join(", ")}` : "";
    if (acordes.length) Sonido.tocarProgresion(acordes, b.tempo, +$("#ePulsos").value);
  };
  $("#eVer").onclick = () => {
    const { acordes, malos } = leerProgresion(b.acordes);
    $("#eErr").textContent = malos.length ? `No entendí: ${malos.join(", ")}` : "";
    if (!acordes.length) return;
    piezaDesdeProgresion(b.titulo, acordes, b.tempo, +$("#ePulsos").value, b.tonalidad); irA("partituras");
  };
  analizar(b);
}
function leerProgresion(txt) {
  const tokens = txt.split(/[\s|,]+/).filter(Boolean);
  const acordes = [], malos = [];
  tokens.forEach(t => { const a = Sonido.parseAcorde(t); a ? acordes.push(a) : malos.push(t); });
  return { acordes, malos };
}
// Analiza grados respecto de la tonalidad indicada (sólo mayor/menor simple)
function analizar(b) {
  const el = $("#eAnalisis"); if (!el) return;
  const ton = Sonido.parseAcorde(b.tonalidad || "C");
  const { acordes } = leerProgresion(b.acordes);
  if (!ton || !acordes.length) { el.textContent = "Escribí una tonalidad (ej. C o Am) y una progresión para ver los grados."; return; }
  const menor = ton.tipo === "m" || ton.tipo === "m7";
  const romanos = ["I","bII","II","bIII","III","IV","#IV","V","bVI","VI","bVII","VII"];
  const calidad = t => /^(dim|dim7|m7b5)$/.test(t) ? "dim" : t === "aum" ? "aum" : /^m(?!aj)/.test(t) ? "m" : "M";
  // Calidad diatónica por semitono desde la tónica (en menor se acepta V mayor y vii° de la armónica)
  const diatonico = menor ? { 0: ["m"], 2: ["dim"], 3: ["M"], 5: ["m"], 7: ["m", "M"], 8: ["M"], 10: ["M"], 11: ["dim"] }
                          : { 0: ["M"], 2: ["m"], 4: ["m"], 5: ["M"], 7: ["M"], 9: ["m"], 11: ["dim"] };
  const dominanteOk = menor ? [7, 10] : [7];
  const res = acordes.map(a => {
    const st = (a.pc - ton.pc + 12) % 12; const q = calidad(a.tipo);
    let r = romanos[st]; if (q === "m" || q === "dim") r = r.toLowerCase();
    if (a.tipo === "m7b5") r += "ø"; else if (q === "dim") r += "°"; else if (q === "aum") r += "+";
    const suf = { "7": "7", "maj7": "maj7", "m7": "7", "9": "9", "13": "13", "dim7": "7", "6": "6", "m6": "6", "maj9": "maj9", "m9": "9", "m11": "11", "7b9": "7b9", "7#9": "7#9", "7sus4": "7sus4", "sus4": "sus4", "sus2": "sus2", "add9": "add9", "mMaj7": "maj7" }[a.tipo] || "";
    const esDom = /^(7|9|13|7b9|7#9|7sus4)$/.test(a.tipo);
    const fuera = !(diatonico[st] || []).includes(q) || (esDom && !dominanteOk.includes(st));
    return `${r}${suf}${fuera ? "*" : ""}`;
  });
  el.innerHTML = `En <b>${esc(b.tonalidad)}</b> ${menor ? "menor" : "mayor"}: <span class="chordline">${res.join(" – ")}</span>${res.some(x => x.endsWith("*")) ? "<br>* fuera de la escala: préstamo modal, dominante secundario o modulación. ¡Buscá cuál es!" : ""}`;
}

// ---------------- REGISTRO ----------------
function vistaRegistro(v) {
  const ses = misSesiones().slice().sort((a, b) => b.fecha.localeCompare(a.fecha));
  const total = ses.reduce((s, x) => s + x.minutos, 0);
  const porArea = Object.fromEntries(AREAS.map(a => [a.id, 0]));
  ses.forEach(s => s.bloques.forEach(b => porArea[b.area] = (porArea[b.area] || 0) + b.minutos));
  const maxArea = Math.max(1, ...Object.values(porArea));
  const semana = (() => { let m = 0; const d = new Date(); for (let i = 0; i < 7; i++) { m += minutosPorDia()[hoyISO(d)] || 0; d.setDate(d.getDate() - 1); } return m; })();
  const TIPOS = { rutina: "Rutina", libre: "Práctica libre", libro: "Libro", ritmo: "Ritmo" };
  const dia = f => { const d = new Date(f + "T12:00"); return d.toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "numeric" }); };
  const mpd = minutosPorDia();
  // Calendario de 12 semanas que termina hoy
  const dias = []; const d = new Date(); d.setDate(d.getDate() - 77 - ((d.getDay() + 6) % 7)); const hoyK = hoyISO();
  for (let i = 0; i < 84; i++) { const k = hoyISO(d); const m = mpd[k] || 0; dias.push(k > hoyK ? `<i style="visibility:hidden"></i>` : `<i title="${k}: ${m} min" class="${m >= 40 ? "l3" : m >= MINIMO_RACHA ? "l2" : m > 0 ? "l1" : ""}"></i>`); d.setDate(d.getDate() + 1); }
  v.innerHTML = `
  <h1>Registro</h1>
  <div class="stats">
    <div class="stat"><b>${racha()}</b><span class="small muted">días de racha</span></div>
    <div class="stat"><b>${mejorRacha()}</b><span class="small muted">mejor racha</span></div>
    <div class="stat"><b>${semana}</b><span class="small muted">min en 7 días</span></div>
    <div class="stat"><b>${Math.round(total / 6) / 10}</b><span class="small muted">horas totales</span></div>
  </div>
  <h2>Últimas 12 semanas</h2>
  <div class="card"><div class="cal">${dias.join("")}</div><div class="muted small" style="margin-top:6px">Más oscuro: 40+ min · Medio: ${MINIMO_RACHA}+ min (cuenta para la racha) · Claro: algo de práctica</div></div>
  <h2>Minutos por área</h2>
  <div class="card">${AREAS.map(a => `<div class="area-${a.id}" style="margin:6px 0"><div class="row small"><span class="grow"><span class="dot"></span>${a.nombre}</span><span>${porArea[a.id]} min</span></div>
    <div class="bar"><i style="width:${100 * porArea[a.id] / maxArea}%"></i></div></div>`).join("")}
    <div class="muted small" style="margin-top:6px">Si un área queda muy atrás, es la que está frenando tu nivel general.</div></div>
  <h2>Sesiones</h2>
  ${ses.length ? `<div class="list">${ses.slice(0, 40).map(s => `<div class="ses-row">
    <span class="ses-d">${dia(s.fecha)}</span>
    <span class="ses-m"><b>${TIPOS[s.tipo] || esc(s.tipo)}</b>${s.animo !== null && s.animo !== undefined ? ` <span class="chip">${ANIMOS[s.animo]}</span>` : ""}
      ${s.bloques.length ? `<span class="small muted">${s.bloques.map(b => `${esc(b.titulo)}${b.completado ? "" : " (parcial)"}`).join(" · ")}</span>` : ""}
      ${s.notas ? `<span class="small">${esc(s.notas)}</span>` : ""}</span>
    <span class="num">${s.minutos} min</span></div>`).join("")}</div>` : `<div class="empty">${ic("registro", 26)}<b>Todavía no hay sesiones</b><p>Arrancá hoy con la rutina: cada bloque, capítulo de libro o ejercicio de ritmo queda anotado acá.</p></div>`}
  <h2>Tus datos</h2>
  <div class="card"><p class="small muted">${nubeLista() ? `Tu cuenta se guarda en la nube: entrando con el nombre "${esc(cuentaActiva()?.nombre || "")}" la ves desde cualquier celu o compu. También podés exportar una copia.` : "Todo se guarda en este dispositivo. Para pasar tu progreso del celu a la compu, exportá y después importá el archivo."}</p>
    <div class="row"><button class="btn" id="rExport">${ic("bajar")}Exportar copia</button><label class="btn" style="margin:0;color:var(--text)">${ic("subir")}Importar<input type="file" id="rImport" accept="application/json" hidden></label>
    <span class="grow"></span><button class="btn sm bad" id="rReset">Empezar de cero</button></div></div>`;
  $("#rExport").onclick = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `estudio-musical-${hoyISO()}.json`; a.click();
  };
  $("#rImport").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const d = JSON.parse(await f.text()); if (!d.schema) throw 0; if (!await confirmar("¿Importar esta copia?", "Reemplaza los datos de este dispositivo por los del archivo.", { ok: "Importar" })) return; db = d; guardar(); toast("Datos importados"); render(); }
    catch { avisar("No pude importarlo", "Ese archivo no parece una copia de esta app."); }
  };
  $("#rReset").onclick = async () => { if (await confirmar("¿Borrar todo y empezar de cero?", "Exportá una copia antes si querés guardarla.", { ok: "Borrar todo", peligro: true })) { db = dbVacia(); yo().nombre = cuentaActiva()?.nombre || ""; guardar(); render(); } };
}

// ---------------- Arranque ----------------
document.querySelectorAll("[data-ic]").forEach(el => el.outerHTML = ic(el.dataset.ic, 22));
$("#logo").innerHTML = ic("logo", 17);
{ const f = new Date().toLocaleDateString("es-AR", innerWidth < 600 ? { weekday: "short", day: "numeric", month: "short" } : { weekday: "long", day: "numeric", month: "long" }); $("#topTitle").textContent = f[0].toUpperCase() + f.slice(1); }
$("#asisBtn").onclick = () => abrirAsistente();
$("#avisosBtn").onclick = () => rpVer();
$("#cuentaBtn").onclick = async () => await confirmar("¿Cambiar de cuenta?", "Tu progreso queda guardado.", { ok: "Cambiar" }) && salirDeCuenta();
pintarRacha(); pintarCuenta(nubeLista() ? "ok" : "local"); render(); reconectarMIDI(); bajarCuenta();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && db.rutinaHoy && db.rutinaHoy.fecha !== hoyISO()) render(); });
