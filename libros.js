// =====================================================================
//  Libros: resúmenes, ejemplos para escuchar, ejercicios y lector de PDF
//  Contenido en libros-datos.js. Los PDF se guardan sólo en este dispositivo (IndexedDB).
// =====================================================================
const L = { libro: null, cap: null, lector: false, sonando: null };
const LP = { doc: null, pag: 1, zoom: 1, libroId: null, tarea: null };

const libroPorId = id => LIBROS.find(l => l.id === id) || (typeof BIB !== "undefined" ? BIB.virtuales[id] : undefined);
const capsDe = l => l.partes.flatMap(p => p.caps.map(c => ({ ...c, parte: p.titulo })));
const capPorId = (l, id) => capsDe(l).find(c => c.id === id);
function estLibro(id) {
  db.libros ||= {};
  return (db.libros[id] ||= { caps: {}, ultimo: null, desfase: 0, pdfNombre: null, portada: null });
}
const estCap = (lid, cid) => (estLibro(lid).caps[cid] ||= { visto: null, estudiado: null, quiz: {}, notas: "" });
function progresoLibro(l) {
  const caps = capsDe(l); const e = estLibro(l.id);
  return { total: caps.length, hechos: caps.filter(c => e.caps[c.id]?.estudiado).length };
}

// ---------------- PDF en IndexedDB (no sale del dispositivo) ----------------
const PDFS = {
  db: null,
  abrir() {
    return this.db ||= new Promise((ok, mal) => {
      const r = indexedDB.open("estudio-musical-pdfs", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("pdfs");
      r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
    });
  },
  async op(modo, fn) { const d = await this.abrir(); return new Promise((ok, mal) => { const tx = d.transaction("pdfs", modo); const q = fn(tx.objectStore("pdfs")); tx.oncomplete = () => ok(q?.result); tx.onerror = () => mal(tx.error); }); },
  get(id) { return this.op("readonly", s => s.get(id)); },
  put(id, buf) { return this.op("readwrite", s => s.put(buf, id)); },
  del(id) { return this.op("readwrite", s => s.delete(id)); },
};

// ---------------- Audio de los ejemplos ----------------
const PCN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function midiDe(s) {
  const m = s.match(/^([A-G])(#|b)?(-?\d)$/); if (!m) return null;
  return 12 * (+m[3] + 1) + PCN[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
}
function leerSecuencia(str) {
  const ev = []; let t = 0;
  for (const tok of str.match(/!?\[[^\]]*\](?::[\d.]+)?|\S+/g) || []) {
    if (tok === "|") continue;
    const i = tok.lastIndexOf(":"); const cuerpo0 = i > 0 && !tok.endsWith("]") ? tok.slice(0, i) : tok; const dur = i > 0 && !tok.endsWith("]") ? parseFloat(tok.slice(i + 1)) : 1;
    const acento = cuerpo0.startsWith("!"); const cuerpo = cuerpo0.replace(/^!/, "");
    const notas = cuerpo === "_" ? [] : cuerpo.replace(/[\[\]]/g, "").split(/\s+/).filter(Boolean).map(midiDe).filter(x => x !== null);
    ev.push({ t, d: dur, notas, acento }); t += dur;
  }
  return { ev, total: t };
}
function leerGolpes(str) {
  const ev = []; let t = 0;
  for (const tok of str.split(/\s+/).filter(Boolean)) {
    const v = parseFloat(tok.replace("!", "")); const d = Math.abs(v);
    if (v > 0) ev.push({ t, d, acento: tok.startsWith("!") });
    t += d;
  }
  return { ev, total: t };
}
function reproducirEjemplo(ej) {
  const bus = Sonido.nuevoBus(); const c = Sonido.ac(); const t0 = c.currentTime + 0.08;
  const spb = 60 / (ej.bpm || 80); let fin = 0;
  const notas = (ev, tr = 0, desde = 0) => ev.forEach(e => {
    const vel = (e.acento ? 0.45 : 0.3) / (e.notas.length > 3 ? 1.6 : e.notas.length > 1 ? 1.25 : 1);
    e.notas.forEach(m => Sonido.nota(m + tr, t0 + (e.t + desde) * spb, Math.max(0.08, e.d * spb * 0.95), vel, bus.out));
    fin = Math.max(fin, (e.t + e.d + desde) * spb);
  });
  if (ej.p) {
    const { acordes } = leerProgresion(ej.p);
    const seg = spb * (ej.pulsos || 2);
    acordes.forEach((a, i) => Sonido.midisDeAcorde(a).forEach(m => Sonido.nota(m, t0 + i * seg, seg * 0.92, 0.2, bus.out)));
    fin = Math.max(fin, acordes.length * seg);
  }
  if (ej.n) notas(leerSecuencia(ej.n).ev);
  if (ej.v) ej.v.forEach(x => notas(leerSecuencia(x.n).ev, x.tr || 0, x.desde || 0));
  if (ej.g) { const g = leerGolpes(ej.g); g.ev.forEach(e => Sonido.golpe(t0 + e.t * spb, e.d * spb, bus.out, e.acento ? 0.6 : 0.3, e.acento)); fin = Math.max(fin, g.total * spb); }
  if (ej.i) { ej.i.forEach((k, j) => { const st = Sonido.INTERVALOS[k]; [60, 60 + st].forEach(m => Sonido.nota(m, t0 + j * 1.5, 1.2, 0.3, bus.out)); }); fin = ej.i.length * 1.5; }
  if (ej.esc) { const r = ej.raiz ?? 60; Sonido.ESCALAS[ej.esc].forEach((iv, j) => Sonido.nota(r + iv, t0 + j * 0.34, j === 7 ? 1 : 0.4, 0.32, bus.out)); fin = 8 * 0.34 + 0.8; }
  if (ej.azar) {
    const ms = ej.azar.notas.map(midiDe); let t = 0;
    while (t < ej.azar.seg) { const d = 0.09 + Math.random() * 0.22; Sonido.nota(ms[Math.floor(Math.random() * ms.length)] + (Math.random() < 0.25 ? 12 : 0), t0 + t, d * 1.3, 0.16 + Math.random() * 0.14, bus.out); t += d; }
    fin = t;
  }
  if (ej.metro) { const total = fin / spb; for (let b = 0; b < total - 0.01; b++) Sonido.click(t0 + b * spb, b % ej.metro === 0, bus.out, 0.12); }
  return fin + 0.3;
}
function tocarFila(btn, ej, clave) {
  if (L.sonando === clave) { Sonido.callar(); marcarSonando(null); return; }
  const dur = reproducirEjemplo(ej); marcarSonando(clave, dur);
}
function marcarSonando(clave, dur = 0) {
  L.sonando = clave; clearTimeout(L.tSon);
  document.querySelectorAll("[data-ej]").forEach(b => {
    const on = b.dataset.ej === clave; b.classList.toggle("on", on);
    b.querySelector(".pb")?.replaceChildren(document.createRange().createContextualFragment(ic(on ? "stop" : "play", 16)));
    const barra = b.querySelector(".ej-prog i");
    if (barra) { barra.style.transition = "none"; barra.style.width = "0"; if (on) { barra.offsetWidth; barra.style.transition = `width ${dur}s linear`; barra.style.width = "100%"; } }
  });
  if (clave) L.tSon = setTimeout(() => marcarSonando(null), dur * 1000);
}

// ---------------- Vista principal ----------------
function vistaLibros(v) {
  if (L.lector) return vistaLector(v);
  const l = L.libro && libroPorId(L.libro);
  if (l && L.cap) return vistaCapitulo(v, l, capPorId(l, L.cap));
  if (l) return vistaLibro(v, l);
  const ult = LIBROS.map(l => ({ l, e: estLibro(l.id) })).filter(x => x.e.ultimo).sort((a, b) => (b.e.ultimoFecha || "").localeCompare(a.e.ultimoFecha || ""))[0];
  const capUlt = ult && capPorId(ult.l, ult.e.ultimo);
  v.innerHTML = `
  <div class="page-head"><h1>Libros</h1><p class="lead">Resúmenes, ejemplos para escuchar y ejercicios para llevar la teoría a tu instrumento.</p></div>
  ${capUlt ? `<button class="resume" data-ir="${ult.l.id}|${capUlt.id}">
    <span class="resume-k">Seguir leyendo</span>
    <span class="resume-t">${esc(capUlt.t)}</span>
    <span class="resume-s">${esc(ult.l.titulo)} · ${esc(capUlt.parte)}${capUlt.n ? " · cap. " + esc(capUlt.n) : ""}</span>
    <span class="resume-go">${ic("chevron", 18)}</span></button>` : ""}
  <div class="shelf">
    ${LIBROS.map(l => { const p = progresoLibro(l); const e = estLibro(l.id); return `
    <button class="book area-${l.area}" data-libro="${l.id}">
      ${portada(l, e)}
      <span class="book-main">
        <span class="book-t">${esc(l.titulo)}</span>
        <span class="book-a">${esc(l.autor)}</span>
        <span class="book-p"><span class="bar"><i style="width:${100 * p.hechos / p.total}%"></i></span><span>${p.hechos}/${p.total}</span></span>
      </span>
      <span class="book-meta"><span class="tag"><span class="dot"></span>${area(l.area).nombre}</span>${e.pdfNombre ? `<span class="chip">PDF vinculado</span>` : ""}</span>
    </button>`; }).join("")}
  </div>
  <p class="muted small" style="margin-top:20px">Para sumar otro libro, pasale el PDF a Claude en el proyecto y se arma su resumen. Los PDF que vincules quedan guardados sólo en este dispositivo.</p>
  ${typeof bibSeccionHTML === "function" ? bibSeccionHTML("libro") : ""}`;
  if (typeof bibEnlazar === "function") bibEnlazar("libro");
  document.querySelectorAll("[data-libro]").forEach(b => b.onclick = () => { L.libro = b.dataset.libro; L.cap = null; window.scrollTo(0, 0); render(); });
  document.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => { const [lid, cid] = b.dataset.ir.split("|"); abrirCap(lid, cid); });
}
function portada(l, e, grande = false) {
  if (e.portada) return `<span class="cover${grande ? " lg" : ""}"><img src="${e.portada}" alt=""></span>`;
  const autor = l.autor.split("·")[0].trim().split(" ").slice(-1)[0];
  if (!grande) { const ini = l.titulo.split(" ").filter(w => w.length > 2).map(w => w[0]).join("").slice(0, 2) || l.titulo[0]; return `<span class="cover gen"><em>${esc(ini)}</em><i>${esc(autor)}</i></span>`; }
  return `<span class="cover gen lg"><b lang="es">${esc(l.titulo)}</b><i>${esc(autor)}</i></span>`;
}
function abrirCap(lid, cid) {
  Sonido.callar(); L.sonando = null;
  L.libro = lid; L.cap = cid; const e = estLibro(lid); e.ultimo = cid; e.ultimoFecha = new Date().toISOString();
  estCap(lid, cid).visto ||= hoyISO(); guardar();
  if (tab !== "libros") return irA("libros");
  window.scrollTo(0, 0); render();
}

// ---------------- Un libro ----------------
function vistaLibro(v, l) {
  const e = estLibro(l.id); const p = progresoLibro(l);
  const sig = capsDe(l).find(c => !e.caps[c.id]?.estudiado) || capsDe(l)[0];
  v.innerHTML = `
  <button class="back" id="lVolver">${ic("atras", 16)}Libros</button>
  <div class="book-head area-${l.area}">
    ${portada(l, e, true)}
    <div class="grow">
      <h1>${esc(l.titulo)}</h1>
      <div class="muted">${esc(l.autor)} · ${esc(l.anio)}</div>
      <p class="book-sobre">${esc(l.sobre)}</p>
      <div class="row" style="margin-top:12px">
        <button class="btn primary btn-trunc" data-ir="${sig.id}" title="${esc(sig.t)}">${ic("play", 16)}<span>${p.hechos ? "Seguir" : "Empezar"}: ${esc(sig.t)}</span></button>
        ${e.pdfNombre ? `<button class="btn" id="lLeer">${ic("partituras", 16)}Leer el PDF</button>` : ""}
        <label class="btn ${e.pdfNombre ? "ghost" : ""}" style="margin:0">${ic("subir", 16)}${e.pdfNombre ? "Cambiar PDF" : "Vincular mi PDF"}<input type="file" id="lPdf" accept=".pdf" hidden></label>
      </div>
      <div class="small muted" style="margin-top:10px">${p.hechos} de ${p.total} capítulos estudiados · ${esc(l.uso)}</div>
    </div>
  </div>
  ${l.partes.map(pt => `
    <div class="sec-head" data-sec>${ic("chevron")}${esc(pt.titulo)} <span class="n">${pt.caps.filter(c => e.caps[c.id]?.estudiado).length}/${pt.caps.length}</span></div>
    <div class="list">${pt.caps.map(c => { const ec = e.caps[c.id]; const q = ec ? Object.keys(ec.quiz || {}).length : 0; return `
      <button class="lrow lrow-btn area-${c.area} ${ec?.estudiado ? "done-soft" : ""}" data-ir="${c.id}">
        ${ec?.estudiado ? `<span class="check on">${ic("check", 16)}</span>` : `<span class="check ${ec?.visto ? "half" : ""}"></span>`}
        <span class="t"><span class="capn${String(c.n).length > 2 ? " txt" : ""}">${esc(c.n)}</span>${esc(c.t)}${q ? `<span class="mini muted"> · ${q}/${(c.quiz || []).length} preguntas</span>` : ""}</span>
        <span class="tag"><span class="dot"></span>${area(c.area).nombre}</span>
        <span class="num">p. ${c.pag}</span>
      </button>`; }).join("")}</div>`).join("")}`;
  $("#lVolver").onclick = () => { L.libro = null; render(); };
  document.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => abrirCap(l.id, b.dataset.ir));
  document.querySelectorAll("[data-sec]").forEach(h => h.onclick = () => { h.classList.toggle("cerrado"); h.nextElementSibling.style.display = h.classList.contains("cerrado") ? "none" : ""; });
  $("#lPdf").onchange = ev => vincularPDF(l, ev.target.files[0]);
  $("#lLeer") && ($("#lLeer").onclick = () => abrirLector(l, null));
}
async function vincularPDF(l, file) {
  if (!file) return;
  try {
    const buf = await file.arrayBuffer(); await PDFS.put(l.id, buf);
    const e = estLibro(l.id); e.pdfNombre = file.name;
    try { // miniatura de la tapa
      const lib = await cargarPDFJS(); const doc = await lib.getDocument({ data: buf.slice(0) }).promise; const pg = await doc.getPage(1);
      const vp0 = pg.getViewport({ scale: 1 }); const vp = pg.getViewport({ scale: 160 / vp0.width });
      const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;
      await pg.render({ canvas: cv, viewport: vp }).promise; e.portada = cv.toDataURL("image/jpeg", 0.72);
    } catch (err) {}
    guardar(); toast("PDF vinculado en este dispositivo"); render();
  } catch (err) { toast("No pude guardar el PDF: " + (err.message || err)); }
}

// ---------------- Un capítulo ----------------
function vistaCapitulo(v, l, c) {
  const caps = capsDe(l); const i = caps.findIndex(x => x.id === c.id); const ant = caps[i - 1], sig = caps[i + 1];
  const e = estLibro(l.id); const ec = estCap(l.id, c.id);
  v.innerHTML = `
  <div class="crumbs"><button class="back" id="cVolver">${ic("atras", 16)}${esc(l.titulo)}</button><span class="muted small">${esc(c.parte)}${c.n ? " · cap. " + esc(c.n) : ""}</span></div>
  <h1 class="cap-t">${esc(c.t)}</h1>
  <div class="row cap-meta area-${c.area}">
    <span class="tag"><span class="dot"></span>${area(c.area).nombre}</span>
    <span class="chip">${l.paginas === "pdf" ? "PDF" : "Libro"}, p. ${c.pag}</span>
    ${e.pdfNombre ? `<button class="btn sm" id="cLeer">${ic("partituras", 16)}Leer en el PDF</button>` : `<label class="btn sm ghost" style="margin:0">${ic("subir", 16)}Vincular PDF para leerlo acá<input type="file" id="cPdf" accept=".pdf" hidden></label>`}
    ${typeof rpAvisar === "function" ? `<button class="btn sm ghost" id="cAviso">${ic("alerta", 16)}Avisar un error</button>` : ""}
  </div>
  <div class="idea"><span class="idea-k">La idea</span>${esc(c.idea)}</div>

  <h2>Resumen</h2>
  <ul class="puntos">${c.puntos.map(p => `<li>${esc(p)}</li>`).join("")}</ul>

  ${c.widget ? `<h2>${{ dimensiones: "Probá las dimensiones", cardinales: "Generador de puntos cardinales", serie: "Generador de series", formulas: "Entrenador de fórmulas de la frase", progresiones: "Mapa de progresiones usuales", greene: "Taller de voicings" }[c.widget]}</h2><div class="widget" id="cWidget"></div>` : ""}

  ${c.oir?.length ? `<h2>Escuchalo</h2>
  <div class="ejs">${c.oir.map((ej, k) => `
    <button class="ej" data-ej="${c.id}-${k}">
      <span class="pb">${ic("play", 16)}</span>
      <span class="ej-txt"><b>${esc(ej.t)}</b>${ej.d ? `<span>${esc(ej.d)}</span>` : ej.p ? `<span class="chordline">${esc(ej.p)}</span>` : ""}</span>
      <span class="ej-prog"><i></i></span>
    </button>`).join("")}</div>` : ""}

  <h2>Aplicalo</h2>
  <div class="aplica">
    <p>${esc(c.hacer)}</p>
    <div class="row" style="margin-top:12px">
      <button class="btn" id="cTarea">${ic("mas", 16)}Agregar a mis tareas</button>
      ${c.boceto ? `<button class="btn" id="cBoceto">${ic("bocetos", 16)}Abrir en Bocetos</button>` : ""}
      ${c.enlace ? `<button class="btn ghost" id="cEnlace">${esc(c.enlace.t)} ${ic("chevron", 14)}</button>` : ""}
    </div>
  </div>

  ${c.quiz?.length ? `<h2>Comprobá</h2>
  <div class="quiz">${c.quiz.map((q, k) => { const r = ec.quiz[k]; return `
    <div class="q" data-q="${k}">
      <div class="q-t">${esc(q.q)}</div>
      <div class="q-ops">${q.ops.map((o, j) => `<button class="btn ${r !== undefined ? (j === q.ok ? "right" : j === r ? "wrong" : "") : ""}" data-op="${j}" ${r !== undefined ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>
      ${r !== undefined ? `<div class="q-f ${r === q.ok ? "ok" : "bad"}">${r === q.ok ? "Bien." : "No es esa."}${q.por ? " " + esc(q.por) : ""}</div>` : ""}
    </div>`; }).join("")}</div>` : ""}

  <h2>Mis notas</h2>
  <textarea id="cNotas" placeholder="Lo que te llevás del capítulo, dudas, ideas para componer…">${esc(ec.notas)}</textarea>

  <div class="cap-fin">
    ${ec.estudiado ? `<div class="row"><span class="check on">${ic("check", 16)}</span><span class="grow">Estudiado el ${ec.estudiado.slice(8, 10)}/${ec.estudiado.slice(5, 7)}</span><button class="btn sm ghost" id="cDeshacer">Desmarcar</button></div>`
      : `<div class="row"><button class="btn primary" id="cHecho">${ic("check", 16)}Marcar como estudiado</button>
        <select id="cMin" style="width:auto">${[10, 15, 20, 30, 45].map(m => `<option value="${m}" ${m === 20 ? "selected" : ""}>${m} min</option>`).join("")}</select>
        <span class="muted small grow">Se suma a tu registro y a ${area(c.area).nombre}.</span></div>`}
  </div>
  <div class="cap-nav">
    ${ant ? `<button class="navcard" data-ir="${ant.id}"><span class="muted small">Anterior</span><b>${esc(ant.t)}</b></button>` : "<span></span>"}
    ${sig ? `<button class="navcard sig" data-ir="${sig.id}"><span class="muted small">Siguiente</span><b>${esc(sig.t)}</b></button>` : "<span></span>"}
  </div>`;

  $("#cVolver").onclick = () => { Sonido.callar(); typeof tgCallar === "function" && tgCallar(); L.cap = null; render(); };
  $("#cAviso") && ($("#cAviso").onclick = () => rpAvisar({ tipo: "libro", donde: `${l.titulo} · ${c.t} (p. ${c.pag})`, ref: { libro: l.id, cap: c.id, pag: c.pag } }));
  document.querySelectorAll(".cap-nav [data-ir]").forEach(b => b.onclick = () => abrirCap(l.id, b.dataset.ir));
  $("#cLeer") && ($("#cLeer").onclick = () => abrirLector(l, c));
  $("#cPdf") && ($("#cPdf").onchange = ev => vincularPDF(l, ev.target.files[0]));
  c.oir?.forEach((ej, k) => { const b = document.querySelector(`[data-ej="${c.id}-${k}"]`); b.onclick = () => tocarFila(b, ej, `${c.id}-${k}`); });
  $("#cTarea").onclick = () => {
    db.tareas.push({ id: uid(), asignadaA: db.usuarioActual, asignadaPor: null, titulo: `${c.t} (${l.titulo})`, area: c.area, descripcion: c.hacer, vence: null, estado: "pendiente", creada: new Date().toISOString(), libro: { l: l.id, c: c.id } });
    guardar(); toast("Agregada a tus tareas de Hoy");
  };
  $("#cBoceto") && ($("#cBoceto").onclick = () => abrirEnBocetos(c.boceto.titulo, c.boceto.acordes, `Del libro ${l.titulo}, ${c.t}.\n${c.hacer}`));
  $("#cEnlace") && ($("#cEnlace").onclick = () => irA(c.enlace.tab));
  document.querySelectorAll("[data-q]").forEach(qd => qd.querySelectorAll("[data-op]").forEach(b => b.onclick = () => {
    ec.quiz[+qd.dataset.q] = +b.dataset.op; guardar(); const y = window.scrollY; render(); window.scrollTo(0, y);
  }));
  $("#cNotas").oninput = ev => { ec.notas = ev.target.value; guardar(); };
  $("#cHecho") && ($("#cHecho").onclick = () => {
    const m = +$("#cMin").value; ec.estudiado = hoyISO();
    db.sesiones.push({ id: uid(), usuarioId: db.usuarioActual, fecha: hoyISO(), minutos: m, bloques: [{ area: c.area, nivel: miProgreso()[c.area].nivel, titulo: `Libro: ${c.t}`, minutos: m, completado: true }], notas: "", animo: null, tipo: "libro" });
    sumarPunto(c.area); guardar(); toast(`Estudiado · ${m} min en ${area(c.area).nombre}`); const y = window.scrollY; render(); window.scrollTo(0, y);
  });
  $("#cDeshacer") && ($("#cDeshacer").onclick = () => { ec.estudiado = null; guardar(); const y = window.scrollY; render(); window.scrollTo(0, y); });
  if (c.widget) WIDGETS[c.widget]($("#cWidget"), c);
}
function abrirEnBocetos(titulo, acordes, notas = "") {
  const id = nuevoBoceto(); const b = db.bocetos.find(x => x.id === id);
  Object.assign(b, { titulo, acordes, notas }); guardar(); editando = id; irA("bocetos");
}

// ---------------- Lector de PDF ----------------
async function abrirLector(l, c) {
  Sonido.callar();
  const e = estLibro(l.id);
  L.lector = true; LP.libroId = l.id; LP.cap = c?.id || null;
  LP.pag = c ? Math.max(1, c.pag + (e.desfase || 0)) : (e.paginaLeida || 1);
  if (!LP.doc || LP.docDe !== l.id) {
    LP.doc = null; render();
    try {
      const buf = l.leer ? await l.leer() : await PDFS.get(l.id); if (!buf) throw new Error("No encontré el PDF en este dispositivo. Vinculalo otra vez.");
      const lib = await cargarPDFJS(); LP.doc = await lib.getDocument({ data: buf.slice(0) }).promise; LP.docDe = l.id;
    } catch (err) { L.lector = false; toast(err.message || String(err)); render(); return; }
  }
  window.scrollTo(0, 0); render();
}
function vistaLector(v) {
  const l = libroPorId(LP.libroId); const e = estLibro(l.id); const c = LP.cap && capPorId(l, LP.cap);
  v.innerHTML = `
  <div class="reader" id="lecBox">
    <div class="reader-bar">
      <button class="back" id="rVolver">${ic("atras", 16)}${c ? "Volver al capítulo" : esc(l.titulo)}</button>
      <span class="grow"></span>
      <button class="btn sm" id="rAnt" aria-label="Página anterior">${ic("pasoAtras", 16)}</button>
      <span class="small" id="rNum" style="min-width:96px;text-align:center">…</span>
      <button class="btn sm" id="rSig" aria-label="Página siguiente">${ic("saltar", 16)}</button>
      <button class="btn sm" id="rMenos" aria-label="Alejar">−</button><button class="btn sm" id="rMas" aria-label="Acercar">+</button>
      <button class="btn sm" id="rFull">${ic("expandir", 16)}Atril</button>
    </div>
    ${l.paginas === "libro" ? `<div class="reader-cal small muted">Si la página no coincide con el libro: <button class="btn sm ghost" id="rCal">Esta página es la p. ${c ? c.pag : "…"} del libro</button></div>` : ""}
    <div class="pdf-pag" id="rPag"><div class="muted small" style="padding:20px">${LP.doc ? "Dibujando…" : "Abriendo PDF…"}</div></div>
  </div>`;
  $("#rVolver").onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); L.lector = false; if (L.volver) { const t = L.volver; L.volver = null; irA(t); return; } render(); };
  $("#rAnt").onclick = () => lectorPagina(-1); $("#rSig").onclick = () => lectorPagina(1);
  $("#rMas").onclick = () => { LP.zoom = Math.min(2.5, LP.zoom + 0.15); dibujarLector(); };
  $("#rMenos").onclick = () => { LP.zoom = Math.max(0.5, LP.zoom - 0.15); dibujarLector(); };
  $("#rFull").onclick = () => { const el = $("#lecBox"); document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.().then(() => setTimeout(dibujarLector, 200)); };
  $("#rPag").onclick = ev => { const r = ev.currentTarget.getBoundingClientRect(); lectorPagina(ev.clientX - r.left < r.width / 2 ? -1 : 1); };
  $("#rCal") && ($("#rCal").onclick = () => { if (!c) return; e.desfase = LP.pag - c.pag; guardar(); toast("Listo: las páginas quedan alineadas con el libro"); });
  if (LP.doc) dibujarLector();
}
function lectorPagina(d) { if (!LP.doc) return; const n = LP.pag + d; if (n < 1 || n > LP.doc.numPages) return; LP.pag = n; estLibro(LP.libroId).paginaLeida = n; guardar(); dibujarLector(); }
async function dibujarLector() {
  const cont = document.getElementById("rPag"); if (!cont || !LP.doc) return;
  LP.pag = Math.max(1, Math.min(LP.doc.numPages, LP.pag));
  const page = await LP.doc.getPage(LP.pag);
  const base = page.getViewport({ scale: 1 }); const dpr = window.devicePixelRatio || 1;
  const ancho = Math.min(cont.clientWidth - 24, 980) * LP.zoom; const vp = page.getViewport({ scale: ancho / base.width * dpr });
  const cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height; cv.style.width = `${vp.width / dpr}px`;
  LP.tarea?.cancel?.(); LP.tarea = page.render({ canvas: cv, viewport: vp }); await LP.tarea.promise.catch(() => {});
  cont.replaceChildren(cv);
  const n = document.getElementById("rNum"); if (n) n.textContent = `${LP.pag} de ${LP.doc.numPages}`;
}
document.addEventListener("keydown", ev => {
  if (tab !== "libros" || !L.lector || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
  if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(ev.key)) { ev.preventDefault(); lectorPagina(1); }
  if (["ArrowLeft", "ArrowUp", "PageUp"].includes(ev.key)) { ev.preventDefault(); lectorPagina(-1); }
});

// =====================================================================
//  Widgets interactivos de los capítulos
// =====================================================================
const segHTML = (id, ops, val) => `<div class="pills" data-pill="${id}">${ops.map(([k, t]) => `<button data-v="${k}" class="${k === val ? "on" : ""}">${t}</button>`).join("")}</div>`;
function enlazarPills(cont, estado, cb) {
  cont.querySelectorAll("[data-pill]").forEach(g => g.querySelectorAll("button").forEach(b => b.onclick = () => {
    estado[g.dataset.pill] = b.dataset.v; g.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); cb?.();
  }));
}
const WIDGETS = {};

// ---- Las 14 dimensiones: misma frase, distintas decisiones ----
const DIM = { sistema: "mayor", tempo: "medio", ataque: "legato", intensidad: "suave", densidad: "liviana", registro: "medio" };
WIDGETS.dimensiones = (cont) => {
  const filas = [
    ["sistema", "Sistema", [["mayor", "Mayor"], ["menor", "Menor"], ["dorico", "Dórico"]]],
    ["tempo", "Tempo", [["lento", "Lento"], ["medio", "Medio"], ["rapido", "Rápido"]]],
    ["ataque", "Ataque", [["legato", "Legato"], ["staccato", "Staccato"]]],
    ["intensidad", "Intensidad", [["suave", "Suave"], ["fuerte", "Fuerte"]]],
    ["densidad", "Densidad", [["liviana", "Liviana"], ["densa", "Densa"]]],
    ["registro", "Registro", [["grave", "Grave"], ["medio", "Medio"], ["agudo", "Agudo"]]],
  ];
  cont.innerHTML = `
    <p class="muted small" style="margin:0 0 12px">La misma frase de cuatro compases. Cambiá una dimensión por vez y escuchá cómo cambia la emoción.</p>
    <div class="dims">${filas.map(([k, t, ops]) => `<div class="dim"><span class="dim-k">${t}</span>${segHTML(k, ops, DIM[k])}</div>`).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn primary" id="dPlay">${ic("play", 16)}Escuchar</button><span class="grow small" id="dRes"></span></div>`;
  const res = () => {
    const w = [];
    w.push({ mayor: "luminoso", menor: "melancólico", dorico: "agridulce" }[DIM.sistema]);
    w.push({ lento: "contemplativo", medio: "fluido", rapido: "enérgico" }[DIM.tempo]);
    w.push({ legato: "cantable", staccato: "juguetón o mental" }[DIM.ataque]);
    w.push({ suave: "íntimo", fuerte: "heroico o violento" }[DIM.intensidad]);
    w.push({ liviana: "claro", densa: "lleno, empastado" }[DIM.densidad]);
    w.push({ grave: "oscuro", medio: "cercano", agudo: "etéreo" }[DIM.registro]);
    $("#dRes").innerHTML = `<span class="muted">Resultado probable:</span> ${w.join(" · ")}`;
  };
  enlazarPills(cont, DIM, res); res();
  $("#dPlay").onclick = () => tocarDimensiones();
};
function tocarDimensiones() {
  const bpm = { lento: 58, medio: 92, rapido: 150 }[DIM.tempo]; const spb = 60 / bpm;
  const tr = { grave: -12, medio: 0, agudo: 12 }[DIM.registro];
  const vel = DIM.intensidad === "fuerte" ? 0.5 : 0.22; const art = DIM.ataque === "staccato" ? 0.28 : 1.02;
  const mayorMel = "E5 G5 E5 C5 | A4 C5 E5 C5 | F5 E5 D5 C5 | D5 B4 C5:2";
  const acM = [["C3", "E4", "G4"], ["A2", "E4", "A4"], ["F2", "F4", "A4"], ["G2", "D4", "B4"]];
  let mel = mayorMel, ac = acM;
  if (DIM.sistema === "menor") { mel = "Eb5 G5 Eb5 C5 | Ab4 C5 Eb5 C5 | F5 Eb5 D5 C5 | D5 B4 C5:2"; ac = [["C3", "Eb4", "G4"], ["Ab2", "Eb4", "Ab4"], ["F2", "F4", "Ab4"], ["G2", "D4", "B4"]]; }
  if (DIM.sistema === "dorico") { mel = "Eb5 G5 Eb5 C5 | A4 C5 Eb5 C5 | F5 Eb5 D5 C5 | D5 Bb4 C5:2"; ac = [["C3", "Eb4", "G4"], ["F2", "F4", "A4"], ["F2", "Eb4", "A4"], ["Bb2", "D4", "F4"]]; }
  const bus = Sonido.nuevoBus(); const t0 = Sonido.ac().currentTime + 0.08;
  const sec = leerSecuencia(mel.replace(/\|/g, " ").replace(/(\b[A-G][#b]?\d)(?!:)/g, "$1:1"));
  sec.ev.forEach(e => e.notas.forEach(m => {
    Sonido.nota(m + tr, t0 + e.t * spb, e.d * spb * art, vel * (e.t % 4 === 0 ? 1.15 : 1), bus.out);
    if (DIM.densidad === "densa") Sonido.nota(m + tr - 12, t0 + e.t * spb, e.d * spb * art, vel * 0.7, bus.out);
  }));
  ac.forEach((a, i) => {
    const ms = a.map(midiDe); const tt = t0 + i * 4 * spb;
    if (DIM.densidad === "liviana") Sonido.nota(ms[0] + tr, tt, 4 * spb * (DIM.ataque === "staccato" ? 0.25 : 0.98), vel * 0.8, bus.out);
    else for (let b = 0; b < 4; b++) ms.forEach(m => Sonido.nota(m + tr, tt + b * spb, spb * (DIM.ataque === "staccato" ? 0.25 : 0.95), vel * 0.45, bus.out));
  });
  Sonido.nota(midiDe("C3") + tr, t0 + 16 * spb, 2 * spb, vel * 0.8, bus.out);
}

// ---- Puntos cardinales ----
const CARD = { tipo: "cuadrado", grupo: 0, prog: [] };
const NOMBRES_LAT = ["Do", "Do#", "Re", "Mi♭", "Mi", "Fa", "Fa#", "Sol", "La♭", "La", "Si♭", "Si"];
const EN_NOMBRE = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
WIDGETS.cardinales = (cont) => {
  const grupos = () => CARD.tipo === "cuadrado" ? [0, 1, 2].map(g => [0, 3, 6, 9].map(x => (x + g) % 12)) : [0, 1, 2, 3].map(g => [0, 4, 8].map(x => (x + g) % 12));
  const dibujar = () => {
    const gs = grupos(); if (CARD.grupo >= gs.length) CARD.grupo = 0; const g = gs[CARD.grupo];
    const R = 92, cx = 120, cy = 120; const pos = k => { const a = (k / 12) * 2 * Math.PI - Math.PI / 2; return [cx + R * Math.cos(a), cy + R * Math.sin(a)]; };
    cont.innerHTML = `
    <div class="card-wid">
      <svg viewBox="0 0 240 240" class="card-svg" role="img" aria-label="Círculo cromático con el grupo elegido">
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--line)"/>
        ${gs.map((gg, gi) => `<polygon points="${gg.map(k => pos(k).join(",")).join(" ")}" fill="${gi === CARD.grupo ? "rgba(43,111,232,.10)" : "none"}" stroke="${gi === CARD.grupo ? "var(--accent)" : "#e3e3df"}" stroke-width="${gi === CARD.grupo ? 1.75 : 1}"/>`).join("")}
        ${Array.from({ length: 12 }, (_, k) => { const [x, y] = pos(k); const on = g.includes(k); return `<g class="cn ${on ? "on" : ""}" data-pc="${k}"><circle cx="${x}" cy="${y}" r="15" fill="${on ? "var(--accent)" : "#fff"}" stroke="${on ? "var(--accent)" : "var(--line)"}"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="10.5" fill="${on ? "#fff" : "#5b6068"}">${NOMBRES_LAT[k]}</text></g>`; }).join("")}
        <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="11" fill="var(--muted)">${CARD.tipo === "cuadrado" ? "3as menores" : "3as mayores"}</text>
        <text x="${cx}" y="${cy + 12}" text-anchor="middle" font-size="11" fill="var(--muted)">grupo ${CARD.grupo + 1}</text>
      </svg>
      <div class="grow">
        ${segHTML("tipo", [["cuadrado", "Cuadrado"], ["triangulo", "Triángulo"]], CARD.tipo)}
        <div class="small muted" style="margin:12px 0 6px">Grupo</div>
        <div class="pills" id="cgGrupos">${gs.map((gg, gi) => `<button data-g="${gi}" class="${gi === CARD.grupo ? "on" : ""}">${gg.map(k => NOMBRES_LAT[k]).join(" · ")}</button>`).join("")}</div>
        <div class="small muted" style="margin:14px 0 6px">Tocá un punto del círculo para escucharlo, o generá una progresión dentro del grupo.</div>
        <div class="row"><button class="btn primary" id="cgGen">${ic("repetir", 16)}Generar 8 acordes</button><button class="btn" id="cgPlay" ${CARD.prog.length ? "" : "disabled"}>${ic("play", 16)}Escuchar</button><button class="btn ghost" id="cgBoc" ${CARD.prog.length ? "" : "disabled"}>${ic("bocetos", 16)}A Bocetos</button></div>
        <div class="chordline prog-line" id="cgProg">${CARD.prog.length ? CARD.prog.join("  ") : ""}</div>
      </div>
    </div>`;
    enlazarPills(cont, CARD, () => { CARD.grupo = 0; CARD.prog = []; dibujar(); });
    cont.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { CARD.grupo = +b.dataset.g; CARD.prog = []; dibujar(); });
    cont.querySelectorAll("[data-pc]").forEach(n => n.onclick = () => { const k = +n.dataset.pc; reproducirEjemplo({ p: EN_NOMBRE[k], pulsos: 3, bpm: 80 }); });
    $("#cgGen").onclick = () => {
      const p = []; let prev = null;
      for (let i = 0; i < 8; i++) { let ch; do { const k = g[Math.floor(Math.random() * g.length)]; ch = EN_NOMBRE[k] + (Math.random() < 0.4 ? "m" : ""); } while (ch === prev); p.push(ch); prev = ch; }
      CARD.prog = p; dibujar(); reproducirEjemplo({ p: p.join(" "), pulsos: 2, bpm: 84 });
    };
    $("#cgPlay").onclick = () => reproducirEjemplo({ p: CARD.prog.join(" "), pulsos: 2, bpm: 84 });
    $("#cgBoc").onclick = () => abrirEnBocetos("Puntos cardinales", CARD.prog.join(" "), "Generado con el sistema de puntos cardinales (Composición Integral, cap. 8). Probá una melodía en modo lidio encima.");
  };
  dibujar();
};

// ---- Serie dodecafónica ----
const SERIE = { s: null };
WIDGETS.serie = (cont) => {
  if (!SERIE.s) nuevaSerie();
  const formas = () => { const s = SERIE.s; const inv = s.map(x => (2 * s[0] - x + 120) % 12); return [["O", "Original", s], ["R", "Retrógrada", [...s].reverse()], ["I", "Invertida", inv], ["RI", "Retrógrada invertida", [...inv].reverse()]]; };
  const dibujar = () => {
    cont.innerHTML = `
    <div class="serie">${formas().map(([k, t, f]) => `
      <div class="serie-row">
        <button class="btn sm" data-forma="${k}" aria-label="Escuchar ${t}">${ic("play", 14)}</button>
        <span class="serie-k"><b>${k}</b><span class="muted small">${t}</span></span>
        <span class="serie-notas">${f.map((x, i) => `<i style="--y:${x}">${NOMBRES_LAT[x]}</i>`).join("")}</span>
      </div>`).join("")}</div>
    <div class="row" style="margin-top:12px"><button class="btn primary" id="srNueva">${ic("repetir", 16)}Nueva serie</button><button class="btn ghost" id="srBoc">${ic("bocetos", 16)}Guardar en Bocetos</button></div>`;
    cont.querySelectorAll("[data-forma]").forEach(b => b.onclick = () => {
      const f = formas().find(x => x[0] === b.dataset.forma)[2];
      reproducirEjemplo({ n: f.map((x, i) => `${["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][x]}${x < 5 ? 5 : 4}:${i % 3 === 2 ? 1 : 0.5}`).join(" "), bpm: 100 });
    });
    $("#srNueva").onclick = () => { nuevaSerie(); dibujar(); };
    $("#srBoc").onclick = () => abrirEnBocetos("Serie dodecafónica", "", formas().map(([k, t, f]) => `${k}: ${f.map(x => NOMBRES_LAT[x]).join(" ")}`).join("\n"));
  };
  dibujar();
};
function nuevaSerie() { const a = [...Array(12).keys()]; for (let i = 11; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } SERIE.s = a; }

// ---- Mapa de progresiones usuales (Piston) ----
const PROG = { ton: "C", cadena: [] };
const TABLA_PISTON = {
  "I": [["IV", "V"], ["vi"], ["ii", "iii"]], "ii": [["V"], ["IV", "vi"], ["I", "iii"]], "iii": [["vi"], ["IV"], ["I", "ii", "V"]],
  "IV": [["V"], ["I", "ii"], ["iii", "vi"]], "V": [["I"], ["IV", "vi"], ["ii", "iii"]], "vi": [["ii", "V"], ["iii", "IV"], ["I"]], "vii°": [["I", "iii"], ["vi"], ["ii", "IV", "V"]],
};
const GR_ST = { "I": [0, ""], "ii": [2, "m"], "iii": [4, "m"], "IV": [5, ""], "V": [7, ""], "vi": [9, "m"], "vii°": [11, "dim"] };
const acordeGrado = (g, ton) => { const r = Sonido.parseAcorde(ton).pc; const [st, q] = GR_ST[g]; return EN_NOMBRE[(r + st) % 12] + q; };
WIDGETS.progresiones = (cont) => {
  const dibujar = () => {
    const ult = PROG.cadena[PROG.cadena.length - 1]; const t = ult ? TABLA_PISTON[ult] : null;
    const clase = g => !t ? "" : t[0].includes(g) ? "frec" : t[1].includes(g) ? "aveces" : t[2].includes(g) ? "rara" : "nada";
    cont.innerHTML = `
    <div class="row" style="margin-bottom:12px"><span class="small muted">Tonalidad</span>${segHTML("ton", ["C", "G", "D", "F", "Bb"].map(k => [k, ({ C: "Do", G: "Sol", D: "Re", F: "Fa", Bb: "Si♭" })[k]]), PROG.ton)}</div>
    <div class="grados">${Object.keys(GR_ST).map(g => `<button class="grado ${clase(g)}" data-gr="${g}"><b>${g}</b><span>${acordeGrado(g, PROG.ton)}</span></button>`).join("")}</div>
    <div class="leyenda small muted">${ult ? `Después del <b>${ult}</b>: <span class="lg frec">habitual</span> <span class="lg aveces">a veces</span> <span class="lg rara">menos frecuente</span>` : "Elegí el primer acorde (casi siempre el I)."}</div>
    <div class="prog-line chordline">${PROG.cadena.map(g => `<span>${g}</span>`).join(" → ") || "<span class='muted'>Tu progresión aparece acá</span>"}</div>
    <div class="row" style="margin-top:10px"><button class="btn primary" id="pgPlay" ${PROG.cadena.length ? "" : "disabled"}>${ic("play", 16)}Escuchar</button><button class="btn" id="pgDel" ${PROG.cadena.length ? "" : "disabled"}>Borrar el último</button><button class="btn ghost" id="pgBoc" ${PROG.cadena.length > 1 ? "" : "disabled"}>${ic("bocetos", 16)}A Bocetos</button></div>`;
    enlazarPills(cont, PROG, dibujar);
    cont.querySelectorAll("[data-gr]").forEach(b => b.onclick = () => { PROG.cadena.push(b.dataset.gr); if (PROG.cadena.length > 16) PROG.cadena.shift(); reproducirEjemplo({ p: acordeGrado(b.dataset.gr, PROG.ton), pulsos: 2, bpm: 90 }); dibujar(); });
    $("#pgPlay").onclick = () => reproducirEjemplo({ p: PROG.cadena.map(g => acordeGrado(g, PROG.ton)).join(" "), pulsos: 2, bpm: 96 });
    $("#pgDel").onclick = () => { PROG.cadena.pop(); dibujar(); };
    $("#pgBoc").onclick = () => abrirEnBocetos("Progresión (mapa de Piston)", PROG.cadena.map(g => acordeGrado(g, PROG.ton)).join(" "), `Grados: ${PROG.cadena.join(" – ")}`);
  };
  dibujar();
};

// ---- Taller de voicings (Ted Greene): escalas de acordes y fórmulas con posiciones que se encadenan ----
// Las posiciones se calculan acá (escala de acordes: cada voz sube a la nota siguiente de la escala;
// fórmulas: posiciones de buscarVoicings elegidas para que la voz de arriba y la mano se muevan poco).
const TGW = { cap: null, modo: "prog", f: "I vi ii V", nivel: "sept", ton: "C", zona: "baja", tipo: "drop2", juego: "dgbe", dir: "sube", timers: [] };
const TG_TON = [["C", "Do"], ["F", "Fa"], ["G", "Sol"], ["D", "Re"], ["E", "Mi"], ["A", "La"], ["Bb", "Si♭"]];
const TG_PC = { C: 0, F: 5, G: 7, D: 2, E: 4, A: 9, Bb: 10 };
const TG_ASC = { M: "", m: "m", dim: "dim", aum: "aug", maj7: "maj7", "7": "7", m7: "m7", m7b5: "m7b5", dim7: "dim7", "6": "6", m6: "m6", "9": "9", maj9: "maj9", m9: "m9", "7b9": "7b9", "7#9": "7#9", "13": "13", m11: "m11" };
const TG_NIVEL = { triadas: "Tríadas", sept: "Séptimas", ext: "Extensiones", alt: "Alterados" };
// [semitonos sobre la tónica, tipo, bajo en semitonos (opcional)]
const TG_F = {
  "I iii IV V": { gr: ["I", "iii", "IV", "V", "I"], triadas: "0 M|4 m|5 M|7 M|0 M", sept: "0 maj7|4 m7|5 maj7|7 7|0 maj7", ext: "0 6|4 m7|5 maj9|7 13|0 maj9" },
  "Bajo por grados": { gr: ["I", "V/7", "vi", "I/5", "IV", "I/3", "ii", "V"], triadas: "0 M|7 M 11|9 m|0 M 7|5 M|0 M 4|2 m|7 M", sept: "0 maj7|7 7 11|9 m7|0 6 7|5 maj7|0 6 4|2 m7|7 7" },
  "I vi ii V": { gr: ["I", "vi", "ii", "V", "I"], triadas: "0 M|9 m|2 m|7 M|0 M", sept: "0 maj7|9 m7|2 m7|7 7|0 maj7", ext: "0 6|9 m9|2 m9|7 13|0 maj9" },
  "iii vi ii V": { gr: ["iii", "vi", "ii", "V", "I"], triadas: "4 m|9 m|2 m|7 M|0 M", sept: "4 m7|9 m7|2 m7|7 7|0 maj7", ext: "4 m7|9 m9|2 m9|7 13|0 6" },
  "Ciclo de cuartas": { gr: ["I", "IV", "vii°", "iii", "vi", "ii", "V", "I"], triadas: "0 M|5 M|11 dim|4 m|9 m|2 m|7 M|0 M", sept: "0 maj7|5 maj7|11 m7b5|4 m7|9 m7|2 m7|7 7|0 maj7", ext: "0 6|5 maj9|11 m7b5|4 m7|9 m9|2 m9|7 13|0 maj9" },
  "iii VI7 ii V7": { gr: ["iii", "VI7", "ii", "V7", "I"], triadas: "4 m|9 M|2 m|7 M|0 M", sept: "4 m7|9 7|2 m7|7 7|0 maj7", ext: "4 m7|9 7b9|2 m9|7 13|0 maj9", alt: "4 m7|9 7#9|2 m7|7 7b9|0 6" },
  "iii vi II7 V7": { gr: ["iii", "vi", "II7", "V7", "I"], triadas: "4 m|9 m|2 M|7 M|0 M", sept: "4 m7|9 m7|2 7|7 7|0 maj7", ext: "4 m7|9 m9|2 9|7 13|0 6", alt: "4 m7|9 m7|2 7#9|7 7b9|0 maj9" },
  "III7 VI7 II7 V7": { gr: ["III7", "VI7", "II7", "V7", "I"], triadas: "4 M|9 M|2 M|7 M|0 M", sept: "4 7|9 7|2 7|7 7|0 maj7", ext: "4 7|9 7b9|2 9|7 13|0 6", alt: "4 7#9|9 7b9|2 7#9|7 7b9|0 maj9" },
};
// Escalas de acordes: grados de la escala (0 = fundamental, 2 = 3ª, 4 = 5ª, 6 = 7ª; +7 = octava) y grupos de cuerdas (0 = 6ª … 5 = 1ª)
const TG_ESC = {
  triada3: { t: "Tríadas (3 notas)", st: [0, 2, 4], siete: false, juegos: { gbe: ["3-2-1", [3, 4, 5]], dgb: ["4-3-2", [2, 3, 4]], adg: ["5-4-3", [1, 2, 3]] } },
  triada4: { t: "Tríadas (4 notas, 1ª inv.)", st: [2, 4, 7, 9], siete: false, juegos: { dgbe: ["4-3-2-1", [2, 3, 4, 5]], adgb: ["5-4-3-2", [1, 2, 3, 4]] } },
  drop2: { t: "Séptimas drop 2", st: [-3, 0, 2, 6], siete: true, juegos: { dgbe: ["4-3-2-1", [2, 3, 4, 5]], adgb: ["5-4-3-2", [1, 2, 3, 4]], eadg: ["6-5-4-3", [0, 1, 2, 3]] } },
  drop3: { t: "Séptimas drop 3", st: [0, 6, 9, 11], siete: true, juegos: { edgb: ["6-4-3-2", [0, 2, 3, 4]], agbe: ["5-3-2-1", [1, 3, 4, 5]] } },
};
const TG_MAY = [0, 2, 4, 5, 7, 9, 11], TG_ROM = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
function tgGrDe(r, tipo) { const g = new Map(); Sonido.ACORDES[tipo].forEach((iv, k) => g.set((r + iv) % 12, AC_GR[tipo][k])); return g; }
function tgEscala() {
  const E = TG_ESC[TGW.tipo]; const cu = E.juegos[TGW.juego][1]; const ton = TG_PC[TGW.ton];
  const midi = d => 12 * Math.floor(d / 7) + TG_MAY[((d % 7) + 7) % 7] + ton;
  // Ventana de 8 acordes que entre en el mástil (trastes 0 a 17); si desde el I no entra, empieza en otro grado
  const acorde = n => { const ms = E.st.map(s => 24 + midi(s + n)); return { n, ms, fr: ms.map((m, i) => m - AFIN.guitarra[cu[i]]) }; };
  let mejor = null;
  for (let n0 = -21; n0 <= 21; n0++) {
    const v = []; for (let n = n0; n <= n0 + 7; n++) v.push(acorde(n));
    const todos = v.flatMap(a => a.fr); const mn = Math.min(...todos), mx = Math.max(...todos); if (mn < 0) continue;
    if (mx > 19) continue; const p = (((n0 % 7) + 7) % 7 === 0 ? 0 : 6) + Math.max(0, mx - 15) + mn * 0.15;
    if (!mejor || p < mejor.p) mejor = { p, v };
  }
  const lista = mejor.v.map(({ n, ms, fr: f4 }) => {
    const fr = [-1, -1, -1, -1, -1, -1]; f4.forEach((f, i) => fr[cu[i]] = f);
    const g = ((n % 7) + 7) % 7; const r = (ton + TG_MAY[g]) % 12; const tipo = (E.siete ? ["maj7", "m7", "m7", "maj7", "7", "m7", "m7b5"] : ["M", "m", "m", "M", "M", "m", "dim"])[g];
    return { r, tipo, b: null, gr: TG_ROM[g], v: { fr, midis: ms, cejilla: null, dedos: digitacion(fr, null) } };
  });
  return TGW.dir === "baja" ? lista.reverse() : lista;
}
function tgFormula() {
  const F = TG_F[TGW.f]; const nivel = F[TGW.nivel] ? TGW.nivel : "sept"; const ton = TG_PC[TGW.ton];
  const acs = F[nivel].split("|").map((x, k) => { const [s, tipo, b] = x.split(" "); return { r: (ton + +s) % 12, tipo, b: b === undefined ? null : (ton + +b) % 12, gr: F.gr[k] }; });
  const cands = acs.map(a => { let c = buscarVoicings(a.r, a.tipo, { bajo: a.b }); if (!c.length) c = buscarVoicings(a.r, a.tipo, { inversiones: true }); return c.length ? c : buscarVoicings(a.r, a.tipo); });
  const centro = { baja: 2, media: 7, alta: 11 }[TGW.zona]; const pos = v => v.min || v.max || 0;
  const paso = (a, b) => Math.abs(a.midis.at(-1) - b.midis.at(-1)) + Math.abs(pos(a) - pos(b)) * 0.7 + Math.abs(a.midis[0] - b.midis[0]) * 0.12 + b.s * 0.4;
  // Camino de menor costo (Viterbi): primero cerca de la zona elegida, después que la mano y la voz de arriba se muevan poco
  let costo = cands[0].map(v => Math.abs(pos(v) - centro) * 2 + v.s * 0.4); const de = [cands[0].map(() => -1)];
  for (let k = 1; k < cands.length; k++) {
    const nc = [], nd = [];
    cands[k].forEach(v => { let mejor = Infinity, idx = 0; cands[k - 1].forEach((u, j) => { const c = costo[j] + paso(u, v) + Math.abs(pos(v) - centro) * 0.5; if (c < mejor) { mejor = c; idx = j; } }); nc.push(mejor); nd.push(idx); });
    costo = nc; de.push(nd);
  }
  let j = costo.indexOf(Math.min(...costo)); const elegidos = [];
  for (let k = cands.length - 1; k >= 0; k--) { elegidos.unshift(cands[k][j]); j = de[k][j]; }
  return acs.map((a, k) => ({ ...a, v: elegidos[k] }));
}
const tgNombre = a => R_EN[a.r] + TG_ASC[a.tipo] + (a.b !== null && a.b !== a.r ? "/" + R_EN[a.b] : "");
function tgCallar() { TGW.timers.forEach(clearTimeout); TGW.timers = []; document.querySelectorAll(".tg-ac.on").forEach(x => x.classList.remove("on")); }
function tgTocar(lista, desde = 0, solo = false) {
  tgCallar(); const bus = Sonido.nuevoBus(); const seg = 60 / 84 * 2; const t0 = Sonido.ac().currentTime + 0.06;
  const sel = solo ? [lista[desde]] : lista;
  sel.forEach((a, k) => {
    const ms = [...a.v.midis].sort((x, y) => x - y);
    ms.forEach((m, i) => Sonido.nota(m, t0 + k * seg + i * 0.028, seg * 0.95, 0.3, bus.out, "guitarra"));
    const idx = solo ? desde : k;
    TGW.timers.push(setTimeout(() => { document.querySelectorAll(".tg-ac").forEach((x, i) => x.classList.toggle("on", i === idx)); }, k * seg * 1000 + 60));
  });
  TGW.timers.push(setTimeout(tgCallar, sel.length * seg * 1000 + 200));
}
WIDGETS.greene = (cont, c) => {
  if (TGW.cap !== c.id) { Object.assign(TGW, c.tg || {}); TGW.cap = c.id; }
  const dibujar = () => {
    tgCallar();
    const esEsc = TGW.modo === "escala"; let lista = [], error = "";
    if (esEsc && !TG_ESC[TGW.tipo].juegos[TGW.juego]) TGW.juego = Object.keys(TG_ESC[TGW.tipo].juegos)[0];
    if (!esEsc && !TG_F[TGW.f][TGW.nivel]) TGW.nivel = "sept";
    try { lista = esEsc ? tgEscala() : tgFormula(); } catch (e) { error = "No pude armar las posiciones de esta combinación."; }
    const F = TG_F[TGW.f]; const ini = esEsc && lista.length ? (TGW.dir === "baja" ? lista.at(-1) : lista[0]).gr : "I";
    cont.innerHTML = `
    <div class="tg-ctl">
      ${segHTML("modo", [["prog", "Fórmulas"], ["escala", "Escala de acordes"]], TGW.modo)}
      <div class="row"><span class="small muted">Tonalidad</span>${segHTML("ton", TG_TON, TGW.ton)}</div>
      ${esEsc ? `
      <div class="row"><span class="small muted">Acordes</span>${segHTML("tipo", Object.entries(TG_ESC).map(([k, e]) => [k, e.t]), TGW.tipo)}</div>
      <div class="row"><span class="small muted">Cuerdas</span>${segHTML("juego", Object.entries(TG_ESC[TGW.tipo].juegos).map(([k, j]) => [k, j[0]]), TGW.juego)}${segHTML("dir", [["sube", "Subiendo"], ["baja", "Bajando"]], TGW.dir)}</div>`
      : `
      <div class="row"><span class="small muted">Fórmula</span>${segHTML("f", Object.keys(TG_F).map(k => [k, k]), TGW.f)}</div>
      <div class="row"><span class="small muted">Color</span>${segHTML("nivel", Object.keys(TG_NIVEL).filter(k => F[k]).map(k => [k, TG_NIVEL[k]]), TGW.nivel)}<span class="small muted">Zona</span>${segHTML("zona", [["baja", "Abajo"], ["media", "Medio"], ["alta", "Arriba"]], TGW.zona)}</div>`}
    </div>
    ${error ? `<p class="muted">${error}</p>` : `
    <div class="tg-fila">${lista.map((a, k) => `<button class="tg-ac" data-tg="${k}" title="Escuchar ${esc(tgNombre(a))}"><b>${esc(tgNombre(a))}</b><span class="small muted">${esc(a.gr)}</span>${svgDiagrama(a.v, a.r, tgGrDe(a.r, a.tipo))}</button>`).join("")}</div>
    <p class="small muted tg-nota">${esEsc ? `Cada voz sube a la nota siguiente de la escala: así salen todos los acordes de la tonalidad con la misma disposición. Cambiá de cuerdas para ver la transferencia.${ini !== "I" ? ` En estas cuerdas arranca en el ${ini} para no pasar del traste 19.` : ""}` : "Posiciones elegidas para que la voz de arriba y la mano se muevan lo menos posible. Tocá un acorde para escucharlo solo."}</p>
    <div class="row"><button class="btn primary" id="tgPlay">${ic("play", 16)}Escuchar todo</button><button class="btn ghost" id="tgBoc">${ic("bocetos", 16)}A Bocetos</button></div>`}`;
    enlazarPills(cont, TGW, dibujar);
    if (error) return;
    cont.querySelectorAll("[data-tg]").forEach(b => b.onclick = () => tgTocar(lista, +b.dataset.tg, true));
    cont.querySelector("#tgPlay").onclick = () => tgTocar(lista);
    cont.querySelector("#tgBoc").onclick = () => abrirEnBocetos(esEsc ? `Escala de acordes en ${TGW.ton}` : `${TGW.f} en ${TGW.ton} (Greene)`, lista.map(tgNombre).join(" "), `Grados: ${lista.map(a => a.gr).join(" – ")}\nPosiciones (de la 6ª a la 1ª cuerda): ${lista.map(a => a.v.fr.map(f => f < 0 ? "x" : f).join("-")).join(" · ")}`);
  };
  dibujar();
};

// ---- Fórmulas de la frase (Vega): anacrúsica / tética / acéfala × masculina / femenina / atélica ----
const FRM = { q: null, resp: { ini: null, fin: null }, ok: 0, total: 0, racha: 0 };
const INICIOS = [["anacrusica", "Anacrúsica"], ["tetica", "Tética"], ["acefala", "Acéfala"]];
const FINALES = [["masculina", "Masculina"], ["femenina", "Femenina"], ["atelica", "Atélica"]];
function nuevaFrase() {
  const ini = INICIOS[Math.floor(Math.random() * 3)][0], fin = FINALES[Math.floor(Math.random() * 3)][0];
  const A = 4, B = 8; // pulsos (negras) desde el comienzo de la cuenta; compás de 4/4 con la frase en 2 compases (capital y caudal)
  const ev = []; // {t, d} en pulsos
  if (ini === "anacrusica") { if (Math.random() < 0.5) ev.push({ t: A - 1, d: 1 }); else { ev.push({ t: A - 1, d: 0.5 }); ev.push({ t: A - 0.5, d: 0.5 }); } }
  let t = A;
  if (ini === "acefala") t = A + (Math.random() < 0.5 ? 0.5 : 1);
  const finCapital = fin === "atelica" ? B - (Math.random() < 0.5 ? 1 : 0) : B;
  while (t < finCapital - 0.01) {
    const resto = finCapital - t; const opciones = resto >= 2 && t === Math.floor(t) ? [1, 1, 0.5, 2] : resto >= 1 && t === Math.floor(t) ? [1, 0.5] : [0.5];
    let d = opciones[Math.floor(Math.random() * opciones.length)];
    if (d === 0.5 && t === Math.floor(t) && resto >= 1) { ev.push({ t, d: 0.5 }); ev.push({ t: t + 0.5, d: 0.5 }); t += 1; continue; }
    d = Math.min(d, resto); ev.push({ t, d }); t += d;
  }
  if (fin === "atelica" && ev.length) ev[ev.length - 1].d = Math.max(ev[ev.length - 1].d, B - ev[ev.length - 1].t);
  if (fin === "masculina") ev.push({ t: B, d: 2 });
  if (fin === "femenina") { ev.push({ t: B, d: 1 }); ev.push({ t: B + 1, d: 1.5 }); }
  // Alturas: movimiento por grado en Do mayor, terminando en la tónica
  const esc = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
  let idx = 4 + Math.floor(Math.random() * 3);
  ev.forEach((e, i) => { if (i === ev.length - 1) { e.m = 72; return; } idx = Math.max(1, Math.min(9, idx + [-1, 1, -1, 1, 2, -2][Math.floor(Math.random() * 6)])); e.m = esc[idx]; });
  if (fin === "femenina") { ev[ev.length - 2].m = 74; ev[ev.length - 1].m = 72; }
  FRM.q = { ini, fin, ev, A, B }; FRM.resp = { ini: null, fin: null };
}
function tocarFrase() {
  const q = FRM.q; if (!q) return; const bpm = 84, spb = 60 / bpm; const bus = Sonido.nuevoBus(); const t0 = Sonido.ac().currentTime + 0.1;
  for (let b = 0; b < 12; b++) Sonido.click(t0 + b * spb, b % 4 === 0, bus.out, b < 4 ? 0.22 : 0.1); // un compás de cuenta y metrónomo suave
  q.ev.forEach(e => Sonido.nota(e.m, t0 + e.t * spb, e.d * spb * 0.92, e.t === q.A || e.t === q.B ? 0.42 : 0.3, bus.out));
}
function svgFrase(q) {
  const x = t => 16 + (t - 2) * 46, W = x(11) + 10;
  const nota = e => `<rect x="${x(e.t) + 1}" y="${54 - (e.m - 60) * 2.2}" width="${Math.max(6, e.d * 46 - 4)}" height="8" rx="3" fill="var(--accent)"/>`;
  return `<svg viewBox="0 0 ${W} 92" class="frase-svg" role="img" aria-label="Gráfico de la frase con los puntos A y B">
    ${Array.from({ length: 10 }, (_, i) => `<line x1="${x(i + 2)}" x2="${x(i + 2)}" y1="20" y2="70" stroke="#efefec"/>`).join("")}
    <line x1="${x(q.A)}" x2="${x(q.A)}" y1="10" y2="74" stroke="#1f2328" stroke-width="1.5"/><text x="${x(q.A) + 4}" y="16" font-size="11" font-weight="600">A</text>
    <line x1="${x(q.B)}" x2="${x(q.B)}" y1="10" y2="74" stroke="#1f2328" stroke-width="1.5"/><text x="${x(q.B) + 4}" y="16" font-size="11" font-weight="600">B</text>
    <text x="${x(q.A) + 4}" y="88" font-size="10" fill="var(--muted)">compás capital</text><text x="${x(q.B) + 4}" y="88" font-size="10" fill="var(--muted)">compás caudal</text>
    ${q.ev.map(nota).join("")}
  </svg>`;
}
WIDGETS.formulas = (cont) => {
  const dibujar = () => {
    const q = FRM.q; const listo = q && FRM.resp.ini && FRM.resp.fin;
    const okIni = listo && FRM.resp.ini === q.ini, okFin = listo && FRM.resp.fin === q.fin;
    const btns = (lista, k) => lista.map(([v, t]) => { let c = ""; if (listo) c = v === q[k] ? "right" : v === FRM.resp[k] ? "wrong" : ""; else if (FRM.resp[k] === v) c = "sel"; return `<button class="btn ${c}" data-${k}="${v}" ${!q || listo ? "disabled" : ""}>${t}</button>`; }).join("");
    cont.innerHTML = `
      <p class="muted small" style="margin:0 0 12px">Hay un compás de cuenta. El metrónomo acentúa el primer tiempo: ahí caen los puntos A (inicio del compás capital) y B (inicio del caudal). Escuchá y decidí cómo empieza y cómo termina la frase.</p>
      <div class="row"><button class="btn primary" id="frNueva">${ic(q ? "repetir" : "play", 16)}${q && !listo ? "Otra frase" : q ? "Siguiente" : "Empezar"}</button><button class="btn" id="frRep" ${q ? "" : "disabled"}>${ic("play", 16)}Escuchar de nuevo</button>
      <span class="grow"></span><span class="small muted">Aciertos ${FRM.ok}/${FRM.total} · racha ${FRM.racha}</span></div>
      <div class="frm-g"><span class="small muted">Comienzo</span><div class="opts3">${btns(INICIOS, "ini")}</div></div>
      <div class="frm-g"><span class="small muted">Final</span><div class="opts3">${btns(FINALES, "fin")}</div></div>
      ${listo ? `<div class="q-f ${okIni && okFin ? "ok" : "bad"}">${okIni && okFin ? "¡Exacto!" : "Era"} <b>${INICIOS.find(x => x[0] === q.ini)[1]} – ${FINALES.find(x => x[0] === q.fin)[1]}</b>.</div>${svgFrase(q)}` : ""}`;
    $("#frNueva").onclick = () => { nuevaFrase(); dibujar(); tocarFrase(); };
    $("#frRep").onclick = tocarFrase;
    cont.querySelectorAll("[data-ini]").forEach(b => b.onclick = () => { FRM.resp.ini = b.dataset.ini; evaluar(); });
    cont.querySelectorAll("[data-fin]").forEach(b => b.onclick = () => { FRM.resp.fin = b.dataset.fin; evaluar(); });
    function evaluar() {
      if (FRM.resp.ini && FRM.resp.fin) { const ok = FRM.resp.ini === q.ini && FRM.resp.fin === q.fin; FRM.total++; if (ok) { FRM.ok++; FRM.racha++; } else FRM.racha = 0; }
      dibujar();
    }
  };
  dibujar();
};
