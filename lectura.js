// =====================================================================
//  Lectura: tus libros (los de música y todos los demás), tiempo de
//  lectura con cronómetro y racha propia, citas, notas y un lector de
//  .epub y .txt que guarda el archivo sólo en este dispositivo.
// =====================================================================
const LE = { sub: "inicio", estante: "leyendo", ficha: null, lector: null, ep: null, tam: 19, tema: "papel", lecInicio: 0, busca: "", tick: null, urls: [] };
const leDb = () => { const d = (db.lectura ||= {}); d.libros ||= []; d.sesiones ||= []; d.meta ||= { anual: 12, diaria: 20 }; return d; };
const leLibro = id => leDb().libros.find(l => l.id === id);
const leMios = () => leDb().libros.filter(l => l.usuarioId === db.usuarioActual);
const leSes = () => leDb().sesiones.filter(s => s.usuarioId === db.usuarioActual);
const ESTADOS_LE = [["quiero", "Quiero leer"], ["leyendo", "Leyendo"], ["leido", "Leídos"], ["dejado", "Dejados"]];
const TIPOS_LE = ["Novela", "Cuento", "Poesía", "Ensayo", "Teatro", "Música", "Biografía", "Otro"];

// Sugerencias: libros sobre música, poesía, escritura y hábito. Los de dominio público llevan enlace a Wikisource.
const LECTURAS_SUG = [
  { g: "Escuchar y pensar la música", xs: [
    { t: "Cómo escuchar la música", a: "Aaron Copland", por: "Qué escuchar en una obra: ritmo, melodía, armonía, timbre y forma, explicado por un compositor." },
    { t: "Poética musical", a: "Ígor Stravinsky", por: "Seis lecciones sobre el oficio de componer, el orden y la libertad." },
    { t: "El ruido eterno", a: "Alex Ross", por: "La música del siglo XX contada como una gran crónica." },
    { t: "Musicofilia", a: "Oliver Sacks", por: "Qué hace la música en el cerebro, a través de casos clínicos asombrosos." },
    { t: "El instinto musical", a: "Philip Ball", por: "Por qué la música nos conmueve: acústica, oído y cultura." },
    { t: "Música, sólo música", a: "Haruki Murakami y Seiji Ozawa", por: "Conversaciones sobre escuchar grabaciones con un director de orquesta." } ] },
  { g: "Práctica, hábito y disciplina", xs: [
    { t: "Maestría sin esfuerzo (Effortless Mastery)", a: "Kenny Werner", por: "Tocar sin miedo y practicar desde la calma; muy leído por músicos de jazz." },
    { t: "La lección de música", a: "Victor Wooten", por: "Una novela-lección sobre los diez elementos de la música, del bajista de Béla Fleck." },
    { t: "The Art of Practicing", a: "Madeline Bruser", por: "Cómo practicar el instrumento con el cuerpo relajado y la mente atenta." },
    { t: "El hábito creativo", a: "Twyla Tharp", por: "La creatividad como rutina diaria, contada por una coreógrafa." },
    { t: "Hábitos atómicos", a: "James Clear", por: "Cambios chicos y sostenidos: útil para volver a practicar todos los días." } ] },
  { g: "Poesía para leer en voz alta", xs: [
    { t: "Rimas", a: "Gustavo Adolfo Bécquer", por: "Breves y musicales: la puerta de entrada a la poesía en castellano.", libre: true },
    { t: "Campos de Castilla", a: "Antonio Machado", por: "Incluye los \"Proverbios y cantares\" de la antología.", libre: true },
    { t: "Romancero gitano", a: "Federico García Lorca", por: "Romances octosílabos que se cantan solos.", libre: true },
    { t: "El gaucho Martín Fierro", a: "José Hernández", por: "La sextina, la guitarra y la payada: poesía para decir con milonga.", libre: true },
    { t: "Versos sencillos", a: "José Martí", por: "Octosílabos que terminaron siendo canción (Guantanamera).", libre: true },
    { t: "Prosas profanas", a: "Rubén Darío", por: "El modernismo y su obsesión por la música del verso.", libre: true },
    { t: "Para las seis cuerdas", a: "Jorge Luis Borges", por: "Milongas escritas para ser cantadas con guitarra." },
    { t: "El canto del viento", a: "Atahualpa Yupanqui", por: "Prosa de un guitarrero sobre la copla, el camino y el canto." } ] },
  { g: "Novelas y cuentos con música", xs: [
    { t: "El perseguidor", a: "Julio Cortázar", por: "Un saxofonista que se parece mucho a Charlie Parker." },
    { t: "Los pasos perdidos", a: "Alejo Carpentier", por: "Un musicólogo busca el origen de la música en la selva." },
    { t: "Concierto barroco", a: "Alejo Carpentier", por: "Vivaldi, Händel y un jam de jazz en la Venecia del siglo XVIII." },
    { t: "La sonata a Kreutzer", a: "León Tolstói", por: "Una novela corta sobre el poder (peligroso) de la música.", libre: true },
    { t: "El malogrado", a: "Thomas Bernhard", por: "Glenn Gould visto por dos pianistas que se rindieron." },
    { t: "Nocturnos", a: "Kazuo Ishiguro", por: "Cinco historias de música y crepúsculo." },
    { t: "Doktor Faustus", a: "Thomas Mann", por: "Un compositor que pacta con el diablo; la gran novela sobre la música moderna." } ] },
  { g: "Escribir y leer mejor", xs: [
    { t: "Cartas a un joven poeta", a: "Rainer Maria Rilke", por: "Sobre la vocación y la soledad del que crea." },
    { t: "Arte poética", a: "Jorge Luis Borges", por: "Seis conferencias sobre la metáfora, el verso y el placer de leer." },
    { t: "Mientras escribo", a: "Stephen King", por: "El oficio contado sin vueltas: leer mucho y escribir todos los días." },
    { t: "El gozo de escribir", a: "Natalie Goldberg", por: "Ejercicios para escribir a diario sin juzgarse." },
    { t: "Por qué leer los clásicos", a: "Italo Calvino", por: "Qué es un clásico y por qué vuelve a hablarnos." } ] },
];

function leHoyMin() { return leSes().filter(s => s.fecha === hoyISO()).reduce((n, s) => n + s.min, 0); }
function leRacha() {
  const m = {}; leSes().forEach(s => m[s.fecha] = (m[s.fecha] || 0) + s.min);
  let d = new Date(), n = 0; if ((m[hoyISO(d)] || 0) < MINIMO_RACHA) d.setDate(d.getDate() - 1);
  while ((m[hoyISO(d)] || 0) >= MINIMO_RACHA) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function lePct(l) {
  if (l.estado === "leido") return 100;
  if (l.paginas) return Math.min(100, Math.round(100 * (l.pag || 0) / l.paginas));
  if (l.pos && l.pos.total) return Math.min(100, Math.round(100 * (l.pos.cap + (l.pos.frac || 0)) / l.pos.total));
  return 0;
}
const leTono = t => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
function leActual() { return leMios().filter(l => l.estado === "leyendo").sort((a, b) => (b.ultimo || "").localeCompare(a.ultimo || ""))[0]; }

function vistaLectura(v) {
  if (LE.lector) return leVistaLector(v);
  if (LE.ficha && leLibro(LE.ficha)) return leVistaFicha(v);
  const subs = [["inicio", "Leyendo", "lectura"], ["estantes", "Estantes", "libros"], ["citas", "Citas", "comillas"], ["sugerencias", "Para leer", "estrella"]];
  v.innerHTML = `<h1>Lectura</h1>
  <p class="lead">Tus libros, el tiempo que leés y lo que querés recordar. Un rato de lectura por día, como la práctica.</p>
  <div class="seg seg-top">${subs.map(([k, t, i]) => `<button data-lesub="${k}" class="${LE.sub === k ? "on" : ""}">${ic(i, 16)}${t}</button>`).join("")}</div>
  <div id="leBox"></div>`;
  v.querySelectorAll("[data-lesub]").forEach(b => b.onclick = () => { LE.sub = b.dataset.lesub; render(); });
  ({ inicio: leInicio, estantes: leEstantes, citas: leCitas, sugerencias: leSugerencias })[LE.sub]($("#leBox"));
  leTick();
}

// ---------------- Cronómetro ----------------
function leTimer() { return leDb().timer && leDb().timer.usuarioId === db.usuarioActual ? leDb().timer : null; }
function leEmpezar(id) { const l = leLibro(id); leDb().timer = { usuarioId: db.usuarioActual, libroId: id, inicio: Date.now(), pag0: l.pag || 0 }; if (l.estado === "quiero") { l.estado = "leyendo"; l.inicio ||= hoyISO(); } l.ultimo = new Date().toISOString(); guardar(); render(); }
function leRegistrar(libroId, min, desde, hasta) {
  if (min < 1) return;
  leDb().sesiones.push({ id: uid(), usuarioId: db.usuarioActual, fecha: hoyISO(), libroId, min, desde: desde ?? null, hasta: hasta ?? null });
  const l = leLibro(libroId); if (l) l.ultimo = new Date().toISOString();
}
async function leTerminar() {
  const t = leTimer(); if (!t) return; const l = leLibro(t.libroId);
  const min = Math.round((Date.now() - t.inicio) / 60000);
  const r = await dialogo({ titulo: `${min} min de lectura`, texto: l ? `¿Hasta qué página de "${l.titulo}" llegaste?` : "", ok: "Guardar", cancelar: "Seguir leyendo",
    campos: l ? [{ label: "Página", tipo: "number", valor: l.pag || "" }] : [] });
  if (!r) return;
  const hasta = l && r[0] ? +r[0] : null;
  leRegistrar(t.libroId, Math.max(1, min), t.pag0, hasta);
  if (l && hasta) { l.pag = hasta; if (l.paginas && hasta >= l.paginas) { l.estado = "leido"; l.fin = hoyISO(); toast("¡Terminaste el libro!"); } }
  leDb().timer = null; guardar(); render();
}
function leTick() {
  clearInterval(LE.tick);
  if (!leTimer()) return;
  LE.tick = setInterval(() => { const el = document.getElementById("leCrono"); if (!el) return clearInterval(LE.tick); el.textContent = fmt((Date.now() - leTimer().inicio) / 1000); }, 1000);
}

// ---------------- Inicio ----------------
function leInicio(box) {
  const d = leDb(), hoy = leHoyMin(), racha = leRacha(), anio = new Date().getFullYear() + "";
  const leidos = leMios().filter(l => l.estado === "leido" && (l.fin || "").startsWith(anio)).length;
  const leyendo = leMios().filter(l => l.estado === "leyendo");
  const t = leTimer(), lt = t && leLibro(t.libroId);
  const citas = leMios().flatMap(l => (l.citas || []).map(c => ({ ...c, l })));
  const cita = citas.length ? citas[diaNumero() % citas.length] : null;
  box.innerHTML = `
  <div class="le-stats">
    <div class="card le-stat"><small>Hoy</small><b>${hoy}<span> / ${d.meta.diaria} min</span></b><div class="bar"><i style="width:${Math.min(100, 100 * hoy / d.meta.diaria)}%"></i></div></div>
    <div class="card le-stat"><small>Racha de lectura</small><b>${racha}<span> ${racha === 1 ? "día" : "días"}</span></b><span class="muted small">${MINIMO_RACHA} min por día</span></div>
    <div class="card le-stat"><small>Libros en ${anio}</small><b>${leidos}<span> / ${d.meta.anual}</span></b><button class="btn ghost sm" id="leMeta">${ic("lapiz", 14)}Metas</button></div>
  </div>
  ${lt ? `<div class="focus le-crono-card"><div class="row"><span class="hoy-ic">${ic("reloj", 18)}</span><div class="grow"><small class="muted">Leyendo ahora</small><div><b>${esc(lt.titulo)}</b></div></div>
    <div class="le-crono" id="leCrono">${fmt((Date.now() - t.inicio) / 1000)}</div><button class="btn primary" id="leFin">${ic("check", 16)}Terminar</button></div></div>` : ""}
  <h2>Leyendo ahora</h2>
  ${leyendo.length ? `<div class="le-cards">${leyendo.map(l => leTarjeta(l)).join("")}</div>` : `<div class="empty">${ic("lectura", 26)}<b>Sumá el libro que estás leyendo</b><p>Puede ser uno de música, una novela o un poemario. También podés abrir un .epub o un .txt y leerlo acá.</p></div>`}
  <div class="row" style="margin-top:14px">
    <button class="btn primary" id="leNuevo">${ic("mas", 16)}Agregar libro</button>
    <label class="btn" for="leArch">${ic("subir", 16)}Abrir .epub o .txt</label><input type="file" id="leArch" accept=".epub,.txt,.md,application/epub+zip,text/plain" hidden>
    <button class="btn ghost" id="lePegar">${ic("nota", 16)}Pegar un texto</button>
  </div>
  ${cita ? `<h2>Una de tus citas</h2><blockquote class="le-cita">${esc(cita.t)}<cite>${esc(cita.l.titulo)}${cita.l.autor ? " · " + esc(cita.l.autor) : ""}${cita.pag ? ", pág. " + cita.pag : ""}</cite></blockquote>` : ""}
  ${leSemanaHTML()}`;
  $("#leFin") && ($("#leFin").onclick = leTerminar);
  $("#leNuevo").onclick = () => leAgregar();
  $("#lePegar").onclick = lePegar;
  $("#leArch").onchange = e => e.target.files[0] && leAbrirArchivo(e.target.files[0]);
  $("#leMeta").onclick = async () => {
    const r = await dialogo({ titulo: "Metas de lectura", campos: [{ label: "Minutos por día", tipo: "number", valor: d.meta.diaria }, { label: `Libros en ${anio}`, tipo: "number", valor: d.meta.anual }], ok: "Guardar" });
    if (r) { d.meta.diaria = Math.max(1, +r[0] || 20); d.meta.anual = Math.max(1, +r[1] || 12); guardar(); render(); }
  };
  leEnlazarTarjetas(box);
}
function leSemanaHTML() {
  const dias = []; const d = new Date(); d.setDate(d.getDate() - 6);
  for (let i = 0; i < 7; i++) { const f = hoyISO(d); dias.push({ f, min: leSes().filter(s => s.fecha === f).reduce((n, s) => n + s.min, 0), l: "DLMMJVS"[d.getDay()] }); d.setDate(d.getDate() + 1); }
  const max = Math.max(leDb().meta.diaria, ...dias.map(x => x.min));
  const total = dias.reduce((n, x) => n + x.min, 0);
  return `<h2>Últimos 7 días <span class="muted small" style="font-family:var(--sans);font-weight:400">· ${total} min</span></h2>
  <div class="card le-semana">${dias.map(x => `<div class="le-dia${x.f === hoyISO() ? " hoy" : ""}"><span class="le-col"><i style="height:${Math.round(100 * x.min / max)}%" class="${x.min >= MINIMO_RACHA ? "ok" : ""}"></i></span><small>${x.l}</small><small class="muted">${x.min || ""}</small></div>`).join("")}</div>`;
}
function leTarjeta(l) {
  const pct = lePct(l);
  return `<div class="card le-card" data-leficha="${l.id}">
    <div class="le-tapa" style="--h:${leTono(l.titulo)}"><span>${esc(l.titulo.slice(0, 40))}</span></div>
    <div class="le-info"><b class="le-t">${esc(l.titulo)}</b><span class="muted small">${esc(l.autor || "")}${l.tipo ? " · " + esc(l.tipo) : ""}</span>
      <div class="bar"><i style="width:${pct}%"></i></div><span class="muted small">${[l.paginas ? `Pág. ${l.pag || 0} de ${l.paginas}` : "", pct ? `${pct}%` : ""].filter(Boolean).join(" · ")}</span>
      <div class="row le-acc">${l.archivo ? `<button class="btn primary sm" data-leabrir="${l.id}">${ic("lectura", 16)}Leer</button>` : `<button class="btn primary sm" data-leempezar="${l.id}">${ic("reloj", 16)}Leer con cronómetro</button>`}</div></div></div>`;
}
function leEnlazarTarjetas(box) {
  box.querySelectorAll("[data-leficha]").forEach(c => c.onclick = e => { if (e.target.closest("button")) return; LE.ficha = c.dataset.leficha; render(); window.scrollTo(0, 0); });
  box.querySelectorAll("[data-leempezar]").forEach(b => b.onclick = () => leTimer() ? toast("Ya hay una lectura en curso") : leEmpezar(b.dataset.leempezar));
  box.querySelectorAll("[data-leabrir]").forEach(b => b.onclick = () => leAbrirLector(b.dataset.leabrir));
}

// ---------------- Agregar / pegar / abrir archivo ----------------
async function leAgregar(pre = {}) {
  const r = await dialogo({ titulo: pre.titulo ? "Agregar a tus libros" : "Agregar libro", ok: "Agregar", campos: [
    { label: "Título", valor: pre.titulo || "" }, { label: "Autor", valor: pre.autor || "" },
    { label: "Páginas (opcional)", tipo: "number", valor: "" },
    { label: "Tipo", opciones: TIPOS_LE.map(t => [t, t]), valor: pre.tipo || "Novela" },
    { label: "Estante", opciones: ESTADOS_LE.map(([k, t]) => [k, t]), valor: pre.estado || "leyendo" }] });
  if (!r || !r[0].trim()) return null;
  const l = { id: uid(), usuarioId: db.usuarioActual, titulo: r[0].trim(), autor: r[1].trim(), paginas: +r[2] || null, pag: 0, tipo: r[3], estado: r[4], creado: new Date().toISOString(), inicio: r[4] === "leyendo" ? hoyISO() : null, citas: [], notas: "", nota: 0 };
  leDb().libros.push(l); guardar(); toast("Libro agregado"); render(); return l;
}
async function lePegar() {
  const r = await dialogo({ titulo: "Pegar un texto", texto: "Un cuento, un artículo, un poema largo… Queda guardado sólo en este dispositivo.", ok: "Abrir", campos: [{ label: "Título", valor: "" }, { label: "Autor (opcional)", valor: "" }, { label: "Texto", tipo: "textarea", valor: "" }] });
  if (!r || !r[2].trim()) return;
  const l = { id: uid(), usuarioId: db.usuarioActual, titulo: r[0].trim() || r[2].trim().split("\n")[0].slice(0, 60), autor: r[1].trim(), paginas: null, pag: 0, tipo: "Otro", estado: "leyendo", creado: new Date().toISOString(), inicio: hoyISO(), citas: [], notas: "", nota: 0, archivo: { formato: "txt", nombre: "texto pegado" } };
  await PDFS.put("_lec-" + l.id, new TextEncoder().encode(r[2]).buffer);
  leDb().libros.push(l); guardar(); leAbrirLector(l.id);
}
async function leAbrirArchivo(file, libroId = null) {
  const fmtA = /\.epub$/i.test(file.name) ? "epub" : "txt";
  const buf = await file.arrayBuffer();
  let titulo = file.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " "), autor = "";
  if (fmtA === "epub") { try { const ep = await leEpub(new Blob([buf])); titulo = ep.titulo || titulo; autor = ep.autor || ""; } catch (e) { return avisar("No pude abrir el .epub", String(e.message || e)); } }
  let l = libroId && leLibro(libroId);
  if (!l) {
    l = leMios().find(x => x.titulo.toLowerCase() === titulo.toLowerCase());
    if (!l) { l = { id: uid(), usuarioId: db.usuarioActual, titulo, autor, paginas: null, pag: 0, tipo: "Novela", estado: "leyendo", creado: new Date().toISOString(), inicio: hoyISO(), citas: [], notas: "", nota: 0 }; leDb().libros.push(l); }
  }
  await PDFS.put("_lec-" + l.id, buf);
  l.archivo = { formato: fmtA, nombre: file.name }; l.pos = null; guardar(); leAbrirLector(l.id);
}

// ---------------- Estantes ----------------
function leEstantes(box) {
  const xs = leMios().filter(l => l.estado === LE.estante).sort((a, b) => (b.ultimo || b.creado || "").localeCompare(a.ultimo || a.creado || ""));
  const n = k => leMios().filter(l => l.estado === k).length;
  box.innerHTML = `<div class="row"><div class="pills">${ESTADOS_LE.map(([k, t]) => `<button data-leest="${k}" class="${LE.estante === k ? "on" : ""}">${t} <span class="muted">${n(k)}</span></button>`).join("")}</div><span class="grow"></span>
    <button class="btn primary sm" id="leNuevo2">${ic("mas", 16)}Agregar</button></div>
  ${xs.length ? `<div class="list" style="margin-top:12px">${xs.map(l => `<button class="lrow lrow-btn le-row" data-leficha="${l.id}"><span class="hoy-ic">${ic(l.archivo ? "lectura" : "libro", 16)}</span>
    <span class="t">${esc(l.titulo)} <span class="mini muted">· ${esc(l.autor || "sin autor")}</span></span>
    <span class="tag">${l.nota ? `<span class="le-estr">${"★".repeat(l.nota)}</span>` : esc(l.tipo || "")}</span><span class="num">${lePct(l)}%</span></button>`).join("")}</div>`
    : `<div class="empty" style="margin-top:12px">${ic("libros", 26)}<b>Estante vacío</b><p>${LE.estante === "quiero" ? "Mirá \"Para leer\": hay sugerencias de música, poesía y escritura." : "Agregá un libro o cambiá de estante."}</p></div>`}`;
  box.querySelectorAll("[data-leest]").forEach(b => b.onclick = () => { LE.estante = b.dataset.leest; render(); });
  $("#leNuevo2").onclick = () => leAgregar({ estado: LE.estante });
  box.querySelectorAll("[data-leficha]").forEach(b => b.onclick = () => { LE.ficha = b.dataset.leficha; render(); window.scrollTo(0, 0); });
}

// ---------------- Citas ----------------
function leCitas(box) {
  const q = LE.busca.toLowerCase();
  const xs = leMios().flatMap(l => (l.citas || []).map(c => ({ ...c, l }))).filter(c => !q || (c.t + " " + c.l.titulo + " " + (c.l.autor || "")).toLowerCase().includes(q)).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  box.innerHTML = `<input id="leBusca" placeholder="Buscar en tus citas…" value="${esc(LE.busca)}">
  ${xs.length ? xs.map(c => `<blockquote class="le-cita">${esc(c.t)}<cite>${esc(c.l.titulo)}${c.l.autor ? " · " + esc(c.l.autor) : ""}${c.pag ? ", pág. " + c.pag : ""}</cite>
    <span class="le-cita-acc"><button class="btn ghost sm" data-lecopiar="${c.id}" data-lib="${c.l.id}">Copiar</button><button class="btn ghost sm" data-lepoema="${c.id}" data-lib="${c.l.id}" title="Llevar al taller de Poesía">${ic("pluma", 14)}Al taller</button></span></blockquote>`).join("")
    : `<div class="empty" style="margin-top:12px">${ic("comillas", 26)}<b>${q ? "No encontré citas" : "Todavía no guardaste citas"}</b><p>En el lector, seleccioná un fragmento y tocá "Guardar cita". También podés agregarlas a mano desde la ficha del libro.</p></div>`}`;
  const inp = $("#leBusca"); inp.oninput = () => { LE.busca = inp.value; const pos = inp.selectionStart; render(); const n = $("#leBusca"); n.focus(); n.setSelectionRange(pos, pos); };
  const buscar = el => leLibro(el.dataset.lib)?.citas.find(c => c.id === el.dataset.lecopiar || c.id === el.dataset.lepoema);
  box.querySelectorAll("[data-lecopiar]").forEach(b => b.onclick = () => { navigator.clipboard?.writeText(buscar(b).t); toast("Cita copiada"); });
  box.querySelectorAll("[data-lepoema]").forEach(b => b.onclick = () => { const c = buscar(b); PO.texto = c.t; PO.titulo = ""; PO.editId = null; PO.objetivo = null; PO.sub = "taller"; irA("poesia"); });
}

// ---------------- Sugerencias ----------------
function leSugerencias(box) {
  const tengo = t => leMios().some(l => l.titulo.toLowerCase() === t.toLowerCase());
  box.innerHTML = `<p class="muted">Libros que conversan con lo que estudiás en la app. Los marcados como dominio público se pueden leer gratis: el enlace busca el texto en Wikisource.</p>
  ${LECTURAS_SUG.map(g => `<h2>${esc(g.g)}</h2><div class="list">${g.xs.map(x => `<div class="lrow le-sug"><span class="hoy-ic">${ic("libro", 16)}</span>
    <span class="t">${esc(x.t)} <span class="mini muted">· ${esc(x.a)}</span><br><span class="mini muted">${esc(x.por)}</span></span>
    <span class="tag">${x.libre ? `<a class="chip" target="_blank" rel="noopener" href="https://es.wikisource.org/w/index.php?search=${encodeURIComponent(x.t + " " + x.a)}">${ic("enlace", 12)}Dominio público</a>` : ""}</span>
    <span class="num">${tengo(x.t) ? `<span class="muted small">${ic("check", 14)}</span>` : `<button class="btn sm" data-lesug="${esc(x.t)}|${esc(x.a)}|${g.g.startsWith("Poesía") ? "Poesía" : g.g.startsWith("Novelas") ? "Novela" : g.g.startsWith("Escuchar") ? "Música" : "Ensayo"}" title="Agregar a Quiero leer">${ic("mas", 14)}</button>`}</span></div>`).join("")}</div>`).join("")}`;
  box.querySelectorAll("[data-lesug]").forEach(b => b.onclick = () => {
    const [t, a, tipo] = b.dataset.lesug.split("|");
    leDb().libros.push({ id: uid(), usuarioId: db.usuarioActual, titulo: t, autor: a, paginas: null, pag: 0, tipo, estado: "quiero", creado: new Date().toISOString(), citas: [], notas: "", nota: 0 });
    guardar(); toast(`"${t}" quedó en Quiero leer`); render();
  });
}

// ---------------- Ficha del libro ----------------
function leVistaFicha(v) {
  const l = leLibro(LE.ficha), ses = leSes().filter(s => s.libroId === l.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const min = ses.reduce((n, s) => n + s.min, 0), t = leTimer();
  v.innerHTML = `<button class="btn ghost sm" id="leVolver">${ic("atras", 16)}Lectura</button>
  <div class="le-ficha">
    <div class="le-tapa grande" style="--h:${leTono(l.titulo)}"><span>${esc(l.titulo)}</span><small>${esc(l.autor || "")}</small></div>
    <div class="grow">
      <h1 style="margin-top:6px">${esc(l.titulo)}</h1>
      <p class="lead" style="margin-bottom:10px">${esc(l.autor || "Sin autor")} · ${esc(l.tipo || "")} ${l.archivo ? `· <span class="chip">${ic("lectura", 12)}${esc(l.archivo.formato)} en este dispositivo</span>` : ""}</p>
      <div class="pills">${ESTADOS_LE.map(([k, tx]) => `<button data-leestado="${k}" class="${l.estado === k ? "on" : ""}">${tx.replace("Leídos", "Leído").replace("Dejados", "Dejado")}</button>`).join("")}</div>
      <div class="le-estrellas" aria-label="Tu valoración">${[1, 2, 3, 4, 5].map(n => `<button data-lenota="${n}" class="${n <= (l.nota || 0) ? "on" : ""}" aria-label="${n} de 5">${ic("estrella", 20)}</button>`).join("")}</div>
      <div class="row" style="margin-top:12px">
        ${l.archivo ? `<button class="btn primary" id="leLeer">${ic("lectura", 16)}Abrir el texto</button>` : ""}
        ${t && t.libroId === l.id ? `<button class="btn primary" id="leFin2">${ic("check", 16)}Terminar lectura</button>` : `<button class="btn ${l.archivo ? "" : "primary"}" id="leCron">${ic("reloj", 16)}Leer con cronómetro</button>`}
        <label class="btn ghost" for="leVinc">${ic("subir", 16)}${l.archivo ? "Cambiar archivo" : "Vincular .epub o .txt"}</label><input type="file" id="leVinc" accept=".epub,.txt,.md" hidden>
      </div>
    </div>
  </div>
  <div class="le-grid">
    <div class="card"><b>Progreso</b>
      <div class="bar" style="margin:10px 0"><i style="width:${lePct(l)}%"></i></div>
      <div class="row"><label class="small" style="margin:0">Página</label><input type="number" id="lePag" value="${l.pag || 0}" min="0" style="width:90px"><span class="muted small">de</span><input type="number" id="lePags" value="${l.paginas || ""}" placeholder="?" min="1" style="width:90px"></div>
      <p class="muted small">${min} min leídos en ${ses.length} ${ses.length === 1 ? "sesión" : "sesiones"}${l.inicio ? ` · empezado el ${l.inicio.split("-").reverse().join("/")}` : ""}${l.fin ? ` · terminado el ${l.fin.split("-").reverse().join("/")}` : ""}</p>
      ${ses.length ? `<div class="le-ses">${ses.slice(0, 6).map(s => `<div class="small"><span>${s.fecha.slice(5).split("-").reverse().join("/")}</span><span>${s.min} min</span><span class="muted">${s.hasta ? `hasta pág. ${s.hasta}` : ""}</span></div>`).join("")}</div>` : ""}
    </div>
    <div class="card"><b>Notas</b><textarea id="leNotas" rows="6" placeholder="Ideas, personajes, lo que te dejó…">${esc(l.notas || "")}</textarea></div>
  </div>
  <h2>Citas <span class="muted small" style="font-family:var(--sans);font-weight:400">${(l.citas || []).length}</span></h2>
  ${(l.citas || []).map(c => `<blockquote class="le-cita">${esc(c.t)}<cite>${c.pag ? "pág. " + c.pag : ""}</cite><span class="le-cita-acc"><button class="btn ghost sm" data-leborrarcita="${c.id}" aria-label="Borrar cita">${ic("basura", 14)}</button></span></blockquote>`).join("")}
  <div class="row"><button class="btn sm" id="leCitaNueva">${ic("comillas", 16)}Agregar cita</button><span class="grow"></span><button class="btn ghost sm" id="leBorrar" style="color:var(--bad)">${ic("basura", 16)}Borrar libro</button></div>`;
  $("#leVolver").onclick = () => { LE.ficha = null; render(); };
  v.querySelectorAll("[data-leestado]").forEach(b => b.onclick = () => { l.estado = b.dataset.leestado; if (l.estado === "leido") { l.fin ||= hoyISO(); if (l.paginas) l.pag = l.paginas; } if (l.estado === "leyendo") l.inicio ||= hoyISO(); guardar(); render(); });
  v.querySelectorAll("[data-lenota]").forEach(b => b.onclick = () => { l.nota = +b.dataset.lenota === l.nota ? 0 : +b.dataset.lenota; guardar(); render(); });
  $("#leLeer") && ($("#leLeer").onclick = () => leAbrirLector(l.id));
  $("#leCron") && ($("#leCron").onclick = () => leTimer() ? toast("Ya hay una lectura en curso") : leEmpezar(l.id));
  $("#leFin2") && ($("#leFin2").onclick = leTerminar);
  $("#leVinc").onchange = e => e.target.files[0] && leAbrirArchivo(e.target.files[0], l.id);
  $("#lePag").onchange = e => { l.pag = Math.max(0, +e.target.value || 0); if (l.paginas && l.pag >= l.paginas && l.estado !== "leido") { l.estado = "leido"; l.fin = hoyISO(); toast("¡Terminaste el libro!"); } guardar(); render(); };
  $("#lePags").onchange = e => { l.paginas = +e.target.value || null; guardar(); render(); };
  $("#leNotas").onchange = e => { l.notas = e.target.value; guardar(); };
  $("#leCitaNueva").onclick = async () => {
    const r = await dialogo({ titulo: "Agregar cita", ok: "Guardar", campos: [{ label: "Cita", tipo: "textarea", valor: "" }, { label: "Página (opcional)", tipo: "number", valor: l.pag || "" }] });
    if (r && r[0].trim()) { (l.citas ||= []).push({ id: uid(), t: r[0].trim(), pag: +r[1] || null, fecha: new Date().toISOString() }); guardar(); render(); }
  };
  v.querySelectorAll("[data-leborrarcita]").forEach(b => b.onclick = () => { l.citas = l.citas.filter(c => c.id !== b.dataset.leborrarcita); guardar(); render(); });
  $("#leBorrar").onclick = async () => {
    if (!(await confirmar(`¿Borrar "${l.titulo}"?`, "Se borran sus notas, citas y sesiones de lectura. No se puede deshacer.", { ok: "Borrar", peligro: true }))) return;
    const d = leDb(); d.libros = d.libros.filter(x => x.id !== l.id); d.sesiones = d.sesiones.filter(s => s.libroId !== l.id); if (d.timer?.libroId === l.id) d.timer = null;
    PDFS.del("_lec-" + l.id).catch(() => {}); LE.ficha = null; guardar(); render();
  };
  leTick();
}

// ---------------- Lector (.epub / .txt) ----------------
function leRuta(base, href) {
  const partes = (base + decodeURIComponent(href.split("#")[0])).split("/"), out = [];
  partes.forEach(p => { if (p === "..") out.pop(); else if (p !== "." && p !== "") out.push(p); });
  return out.join("/");
}
async function leEpub(blob) {
  const idx = await cuZipIndice(cuLeerBlob(blob), blob.size);
  const entrada = n => idx.find(x => x.n === n) || idx.find(x => x.n.toLowerCase() === n.toLowerCase());
  const texto = async n => { const e = entrada(n); if (!e) return null; return (await cuEntrada(blob, e, "")).text(); };
  const cont = await texto("META-INF/container.xml"); if (!cont) throw new Error("Falta META-INF/container.xml: no parece un .epub.");
  const opfRuta = (cont.match(/full-path="([^"]+)"/) || [])[1]; if (!opfRuta) throw new Error("No encontré el índice del libro.");
  const base = opfRuta.includes("/") ? opfRuta.replace(/[^/]+$/, "") : "";
  const opf = new DOMParser().parseFromString(await texto(opfRuta), "application/xml");
  const tag = n => opf.getElementsByTagNameNS("*", n);
  const man = {}; [...tag("item")].forEach(it => man[it.getAttribute("id")] = { href: leRuta(base, it.getAttribute("href")), tipo: it.getAttribute("media-type") });
  const caps = [...tag("itemref")].map(r => man[r.getAttribute("idref")]).filter(x => x && /html|xml/.test(x.tipo || "html")).map(x => x.href);
  return { idx, blob, entrada, texto, caps, titulo: tag("title")[0]?.textContent.trim() || "", autor: tag("creator")[0]?.textContent.trim() || "" };
}
const LE_ETIQUETAS = new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "EM", "I", "B", "STRONG", "BR", "BLOCKQUOTE", "UL", "OL", "LI", "SPAN", "DIV", "SECTION", "ARTICLE", "SUP", "SUB", "SMALL", "A", "IMG", "HR", "TABLE", "TBODY", "TR", "TD", "TH", "FIGURE", "FIGCAPTION", "CITE", "Q", "PRE", "CODE", "DL", "DT", "DD", "HEADER", "FOOTER", "ASIDE", "MAIN", "NAV"]);
// Copia sólo etiquetas de texto seguras y sin atributos (las imágenes del .epub van como blob: locales)
async function leLimpiar(origen, capRuta, ep) {
  const out = document.createDocumentFragment();
  const copiar = async (n, dest) => {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) { dest.appendChild(document.createTextNode(c.textContent)); continue; }
      if (c.nodeType !== 1) continue;
      const tn = c.tagName.toUpperCase().replace(/^.*:/, "");
      if (!LE_ETIQUETAS.has(tn)) { if (!/^(SCRIPT|STYLE|LINK|META|IFRAME|OBJECT|EMBED|FORM|INPUT|BUTTON|TITLE|HEAD|SVG|MATH|NOSCRIPT)$/.test(tn)) await copiar(c, dest); continue; }
      if (tn === "IMG") {
        const src = c.getAttribute("src"); const e = src && ep && ep.entrada(leRuta(capRuta.replace(/[^/]+$/, ""), src));
        if (e) { try { const b = await cuEntrada(ep.blob, e, /\.png$/i.test(e.n) ? "image/png" : /\.svg$/i.test(e.n) ? "image/svg+xml" : /\.gif$/i.test(e.n) ? "image/gif" : "image/jpeg"); const u = URL.createObjectURL(b); LE.urls.push(u); const img = document.createElement("img"); img.src = u; img.alt = c.getAttribute("alt") || ""; dest.appendChild(img); } catch (x) {} }
        continue;
      }
      const el = document.createElement(tn === "A" ? "span" : tn.toLowerCase());
      dest.appendChild(el); await copiar(c, el);
    }
  };
  await copiar(origen, out);
  return out;
}
function leSoltarUrls() { LE.urls.forEach(u => URL.revokeObjectURL(u)); LE.urls = []; }

async function leAbrirLector(id) {
  const l = leLibro(id); if (!l) return;
  if (tab !== "lectura") irA("lectura"); // primero: al cambiar de pestaña se cierra cualquier lector abierto
  LE.lector = id; LE.ficha = null; LE.lecInicio = Date.now(); LE.ep = null;
  if (l.estado === "quiero") { l.estado = "leyendo"; l.inicio ||= hoyISO(); }
  l.ultimo = new Date().toISOString(); guardar(); window.scrollTo(0, 0); render();
}
// Al salir del lector se anota el tiempo leído (se llama también al cambiar de pestaña)
function lecSalir() {
  if (!LE.lector) return;
  const min = Math.round((Date.now() - LE.lecInicio) / 60000);
  if (min >= 1) { leRegistrar(LE.lector, min); toast(`${min} min de lectura anotados`); }
  LE.lector = null; LE.ep = null; leSoltarUrls(); guardar();
}
function leVistaLector(v) {
  const l = leLibro(LE.lector);
  if (!l) { LE.lector = null; return render(); }
  v.classList.add("wide");
  v.innerHTML = `<div class="le-lector tema-${LE.tema}" style="--tam:${LE.tam}px">
    <div class="le-barra">
      <button class="btn ghost sm" id="leCerrar">${ic("atras", 16)}<span class="m-hide">Salir</span></button>
      <div class="le-bt grow"><b>${esc(l.titulo)}</b><span class="muted small" id="leCap"></span></div>
      <span class="chip" title="El tiempo con el lector abierto se anota solo">${ic("reloj", 12)}<span id="leLecMin">0</span> min</span>
      <div class="pills le-tamanio"><button id="leMenos" aria-label="Letra más chica">A−</button><button id="leMas" aria-label="Letra más grande">A+</button></div>
      <div class="pills">${[["papel", "Papel"], ["sepia", "Sepia"], ["noche", "Noche"]].map(([k, t]) => `<button data-letema="${k}" class="${LE.tema === k ? "on" : ""}">${t}</button>`).join("")}</div>
    </div>
    <div class="le-pagina" id="lePagina"><div class="le-texto" id="leTexto"><p class="muted">Abriendo…</p></div></div>
    <div class="le-pie" id="lePie"></div>
    <button class="btn primary sm le-citar" id="leCitar" hidden>${ic("comillas", 14)}Guardar cita</button>
  </div>`;
  $("#leCerrar").onclick = () => { lecSalir(); render(); };
  $("#leMenos").onclick = () => { LE.tam = Math.max(14, LE.tam - 1); $(".le-lector").style.setProperty("--tam", LE.tam + "px"); };
  $("#leMas").onclick = () => { LE.tam = Math.min(30, LE.tam + 1); $(".le-lector").style.setProperty("--tam", LE.tam + "px"); };
  v.querySelectorAll("[data-letema]").forEach(b => b.onclick = () => { LE.tema = b.dataset.letema; const el = $(".le-lector"); el.className = `le-lector tema-${LE.tema}`; v.querySelectorAll("[data-letema]").forEach(x => x.classList.toggle("on", x === b)); });
  clearInterval(LE.tick);
  LE.tick = setInterval(() => { const el = document.getElementById("leLecMin"); if (!el || !LE.lector) return clearInterval(LE.tick); el.textContent = Math.floor((Date.now() - LE.lecInicio) / 60000); }, 15000);
  leCargarTexto(l);
  // Guardar cita: seleccionar un fragmento del texto
  const btn = $("#leCitar");
  document.onselectionchange = () => {
    if (!document.getElementById("leTexto")) { document.onselectionchange = null; return; }
    const s = document.getSelection(), t = s && String(s).trim();
    const dentro = s && s.rangeCount && $("#leTexto").contains(s.anchorNode);
    btn.hidden = !(t && dentro && t.length > 3);
  };
  btn.onmousedown = e => e.preventDefault();
  btn.onclick = () => {
    const t = String(document.getSelection()).trim().replace(/\s+\n/g, "\n"); if (!t) return;
    (l.citas ||= []).push({ id: uid(), t: t.slice(0, 2000), pag: null, fecha: new Date().toISOString() }); guardar();
    document.getSelection().removeAllRanges(); btn.hidden = true; toast("Cita guardada");
  };
}
async function leCargarTexto(l) {
  const caja = $("#leTexto"), pagina = $("#lePagina");
  try {
    const buf = await PDFS.get("_lec-" + l.id);
    if (!buf) { caja.innerHTML = `<div class="empty">${ic("lectura", 26)}<b>El archivo no está en este dispositivo</b><p>Los textos se guardan sólo donde los abriste. Vinculalo otra vez desde la ficha del libro.</p></div>`; return; }
    if (l.archivo?.formato === "epub") {
      LE.ep ||= await leEpub(new Blob([buf]));
      const cap = Math.min(l.pos?.cap || 0, LE.ep.caps.length - 1);
      await leMostrarCap(l, cap, l.pos?.frac || 0);
    } else {
      let txt = new TextDecoder("utf-8").decode(buf);
      if ((txt.match(/\uFFFD/g) || []).length > 3) txt = new TextDecoder("windows-1252").decode(buf);
      caja.innerHTML = txt.replace(/\r/g, "").split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
      requestAnimationFrame(() => { pagina.scrollTop = (l.pos?.frac || 0) * (pagina.scrollHeight - pagina.clientHeight); });
      $("#leCap").textContent = "";
    }
    let tg = null;
    pagina.onscroll = () => { clearTimeout(tg); tg = setTimeout(() => {
      const frac = pagina.scrollHeight > pagina.clientHeight ? pagina.scrollTop / (pagina.scrollHeight - pagina.clientHeight) : 0;
      l.pos = { cap: l.pos?.cap || 0, frac: +frac.toFixed(4), total: LE.ep ? LE.ep.caps.length : 1 }; guardar();
    }, 400); };
  } catch (e) { caja.innerHTML = `<div class="empty">${ic("alerta", 26)}<b>No pude abrir el texto</b><p>${esc(e.message || e)}</p></div>`; }
}
async function leMostrarCap(l, cap, frac = 0) {
  const ep = LE.ep, caja = $("#leTexto"), pagina = $("#lePagina"), pie = $("#lePie");
  leSoltarUrls();
  const ruta = ep.caps[cap], src = await ep.texto(ruta);
  let doc = new DOMParser().parseFromString(src || "", "application/xhtml+xml");
  if (doc.getElementsByTagName("parsererror").length) doc = new DOMParser().parseFromString(src || "", "text/html");
  const body = doc.body || doc.getElementsByTagNameNS("*", "body")[0] || doc.documentElement;
  caja.innerHTML = ""; caja.appendChild(await leLimpiar(body, ruta, ep));
  const titulo = caja.querySelector("h1,h2,h3")?.textContent.trim();
  $("#leCap").textContent = `${titulo ? titulo.slice(0, 60) + " · " : ""}${cap + 1} de ${ep.caps.length}`;
  pie.innerHTML = `<button class="btn sm" id="leAnt" ${cap ? "" : "disabled"}>${ic("anterior", 16)}Anterior</button><span class="muted small">${Math.round(100 * cap / ep.caps.length)}% del libro</span><button class="btn sm primary" id="leSig" ${cap < ep.caps.length - 1 ? "" : "disabled"}>Siguiente${ic("siguiente", 16)}</button>`;
  $("#leAnt").onclick = () => leMostrarCap(l, cap - 1);
  $("#leSig").onclick = () => leMostrarCap(l, cap + 1);
  l.pos = { cap, frac, total: ep.caps.length }; guardar();
  requestAnimationFrame(() => { pagina.scrollTop = frac * (pagina.scrollHeight - pagina.clientHeight); });
}
