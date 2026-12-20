// =====================================================================
//  Poesía: taller con métrica en vivo, formas, antología, tus poemas,
//  recursos y "Cantar": cada verso sobre el compás, con el acento final
//  en el tiempo fuerte (como en la fraseología de Vega).
// =====================================================================
const PO = { sub: "taller", texto: "", titulo: "", editId: null, objetivo: null, objetivoNombre: "", poema: null, metrica: true,
  cantar: false, compas: "2/4", bpm: 76, timeouts: [], sonando: false, abierta: null };
const poDb = () => (db.poemas ||= []);
const COMPASES_PO = { "2/4": { b: 2, s: 2 }, "3/4": { b: 3, s: 2 }, "4/4": { b: 4, s: 2 }, "6/8": { b: 2, s: 3 } };

function poemaDelDia() { const xs = POEMAS.filter(p => p.anio); return xs[diaNumero() % xs.length]; }
function consignaDelDia() { return CONSIGNAS[(diaNumero() * 7) % CONSIGNAS.length]; }

function vistaPoesia(v) {
  const subs = [["taller", "Taller", "nota"], ["formas", "Formas", "pluma"], ["antologia", "Antología", "libro"], ["mios", "Mis poemas", "registro"], ["recursos", "Recursos", "diana"]];
  v.innerHTML = `<h1>Poesía</h1>
  <p class="lead">Escribí, medí y cantá tus versos. La app cuenta las sílabas como se cuentan en poesía y te muestra dónde caen los acentos y las rimas.</p>
  <div class="seg seg-top po-seg">${subs.map(([k, t, i]) => `<button data-posub="${k}" class="${PO.sub === k ? "on" : ""}">${ic(i, 16)}${t}</button>`).join("")}</div>
  <div id="poBox"></div>`;
  v.querySelectorAll("[data-posub]").forEach(b => b.onclick = () => { poParar(); PO.sub = b.dataset.posub; PO.abierta = null; render(); });
  const box = $("#poBox");
  ({ taller: poTaller, formas: poFormas, antologia: poAntologia, mios: poMios, recursos: poRecursos })[PO.sub](box);
}

// ---------------- Análisis (se usa en el taller y en la antología) ----------------
function poSilabasHTML(v) {
  return v.silabas.map((s, i) => `<span class="po-s${s.tonica ? " ton" : ""}${i === v.posTon ? " fin" : ""}">${esc(s.t)}</span>${s.cesura ? '<span class="po-ces">//</span>' : ""}`).join('<span class="po-g">·</span>');
}
function poAnalisisHTML(texto, objetivo = null) {
  const r = MT.poema(texto);
  if (!r.versos.length) return `<div class="empty">${ic("pluma", 26)}<b>Escribí un verso</b><p>A medida que escribís, acá aparecen las sílabas, los acentos y las rimas de cada verso.</p></div>`;
  const forma = r.forma ? NOMBRE_FORMA(r.forma) : r.estrofas.length > 1 && r.estrofas.every(e => e.forma) ? r.estrofas.map(e => NOMBRE_FORMA(e.forma)).join(" + ") : null;
  const medida = r.medida ? `${r.medida} sílabas (${MT.NOMBRE_MEDIDA[r.medida] || "verso de " + r.medida})` : "medidas variadas";
  let k = 0;
  const filas = r.estrofas.map(e => `<div class="po-est">${e.versos.map((v, i) => {
    const obj = objetivo ? objetivo[k] : null; k++;
    if (!v) return "";
    const ajuste = v.ajuste === 1 ? `<span class="po-aj" title="Termina en aguda: se suma una sílaba">+1</span>` : v.ajuste === -1 ? `<span class="po-aj" title="Termina en esdrújula: se resta una sílaba">−1</span>` : "";
    const estado = obj ? (v.metricas === obj ? " ok" : " mal") : "";
    const lic = v.licencia ? `<span class="chip po-lic" title="${({ "sinéresis": "Dos vocales que se separan se leen juntas en una sílaba", "hiato": "Dos vocales que se unirían se leen separadas", "sinalefa triple": "Tres vocales de palabras seguidas se dicen en una sola sílaba" })[v.licencia]}">${v.licencia}</span>` : "";
    return `<div class="po-v"><span class="po-n${estado}">${v.metricas}${obj ? `<small>/${obj}</small>` : ""}</span><span class="po-sil">${poSilabasHTML(v)} ${ajuste}${lic}</span><span class="po-r ${e.esquema[i].tipo || ""}" title="${e.esquema[i].tipo ? "Rima " + e.esquema[i].tipo : "Sin rima"}">${e.esquema[i].mostrar}</span></div>`;
  }).join("")}${e.forma && r.estrofas.length > 1 ? `<div class="po-forma-est">${esc(NOMBRE_FORMA(e.forma))}</div>` : ""}</div>`).join("");
  return `<div class="po-head"><span class="chip ${forma ? "po-chip-forma" : ""}">${forma ? esc(forma) : "Forma libre"}</span><span class="muted small">${medida} · ${r.versos.filter(Boolean).length} versos</span></div>
  <div class="po-tabla">${filas}</div>
  <p class="muted small po-ley"><span class="po-s ton">tónica</span> acento · <span class="po-s fin">final</span> último acento · ‿ sinalefa · letras: rima (mayúscula si el verso tiene más de 8 sílabas; <i>cursiva</i>, asonante)</p>`;
}

// ---------------- Taller ----------------
function poTaller(box) {
  const c = consignaDelDia(), fc = c.forma && FORMA(c.forma);
  box.innerHTML = `
  <div class="card soft po-consigna"><div class="row"><span class="hoy-ic">${ic("pluma", 18)}</span><div class="grow"><small class="muted">Consigna del día</small><div><b>${esc(c.t)}</b></div></div>
    ${fc && fc.plantilla.length ? `<button class="btn sm" id="poUsarConsigna">${ic("nota", 16)}Escribir ${esc(fc.nombre.toLowerCase())}</button>` : ""}</div></div>
  ${PO.objetivo ? `<div class="po-obj"><span>${ic("diana", 16)}Escribiendo: <b>${esc(PO.objetivoNombre)}</b> · ${PO.objetivo.filter(Boolean).join("-")}</span><button class="btn ghost sm" id="poSinObj">${ic("x", 14)}Quitar</button></div>` : ""}
  <div class="po-taller">
    <div class="po-edit">
      <input id="poTitulo" placeholder="Título (opcional)" value="${esc(PO.titulo)}">
      <textarea id="poTexto" rows="14" placeholder="${PO.objetivo ? "Un verso por renglón. Dejá un renglón en blanco entre estrofas." : "Escribí tus versos acá: uno por renglón, y un renglón en blanco entre estrofas.\n\nCultivo una rosa blanca\nen julio como en enero…"}" spellcheck="true">${esc(PO.texto)}</textarea>
      <div class="row po-acc">
        <button class="btn primary" id="poGuardar">${ic("check", 16)}${PO.editId ? "Guardar cambios" : "Guardar"}</button>
        <button class="btn" id="poCantar">${ic("metronomo", 16)}${PO.cantar ? "Ocultar compás" : "Cantar"}</button>
        <button class="btn ghost" id="poBoceto" title="Llevar como letra a Bocetos">${ic("bocetos", 16)}A Bocetos</button>
        <span class="grow"></span>
        <button class="btn ghost sm" id="poNuevo">${ic("mas", 16)}Nuevo</button>
      </div>
    </div>
    <div class="po-an card" id="poAnalisis">${poAnalisisHTML(PO.texto, PO.objetivo)}</div>
  </div>
  <div id="poCantarBox">${PO.cantar ? poCantarHTML(PO.texto) : ""}</div>`;
  const ta = $("#poTexto");
  ta.oninput = () => { PO.texto = ta.value; $("#poAnalisis").innerHTML = poAnalisisHTML(PO.texto, PO.objetivo); if (PO.cantar && !PO.sonando) { $("#poCantarBox").innerHTML = poCantarHTML(PO.texto); poEnlazarCantar(PO.texto); } };
  $("#poTitulo").oninput = e => PO.titulo = e.target.value;
  $("#poUsarConsigna") && ($("#poUsarConsigna").onclick = () => poEscribirForma(fc.id));
  $("#poSinObj") && ($("#poSinObj").onclick = () => { PO.objetivo = null; render(); });
  $("#poGuardar").onclick = poGuardar;
  $("#poNuevo").onclick = async () => { if (PO.texto.trim() && !PO.editId && !(await confirmar("¿Empezar uno nuevo?", "El poema que estás escribiendo no está guardado.", { ok: "Empezar otro" }))) return; Object.assign(PO, { texto: "", titulo: "", editId: null, objetivo: null }); render(); };
  $("#poCantar").onclick = () => { poParar(); PO.cantar = !PO.cantar; render(); };
  $("#poBoceto").onclick = () => {
    if (!PO.texto.trim()) return toast("Escribí algo primero");
    const ahora = new Date().toISOString();
    db.bocetos.push({ id: uid(), usuarioId: db.usuarioActual, titulo: PO.titulo || "Letra sin título", tonalidad: "", tempo: PO.bpm, compas: PO.compas, acordes: "", notas: PO.texto, estado: "idea", creado: ahora, editado: ahora });
    guardar(); toast("Listo: la letra quedó en Bocetos");
  };
  if (PO.cantar) poEnlazarCantar(PO.texto);
}
function poEscribirForma(id) {
  const f = FORMA(id); poParar();
  PO.objetivo = f.plantilla.length ? f.plantilla.slice() : null; PO.objetivoNombre = f.nombre;
  // plantilla con renglones en blanco entre estrofas (0 = renglón en blanco)
  if (PO.objetivo) PO.objetivo = PO.objetivo.filter(Boolean);
  PO.sub = "taller"; render(); $("#poTexto")?.focus();
}
function poGuardar() {
  if (!PO.texto.trim()) return toast("Escribí algo primero");
  const r = MT.poema(PO.texto), ahora = new Date().toISOString();
  const datos = { titulo: PO.titulo.trim() || PO.texto.trim().split("\n")[0].slice(0, 60), texto: PO.texto, forma: r.forma, medida: r.medida, editado: ahora };
  const ex = poDb().find(p => p.id === PO.editId);
  if (ex) Object.assign(ex, datos); else { const p = { id: uid(), usuarioId: db.usuarioActual, creado: ahora, ...datos }; poDb().push(p); PO.editId = p.id; }
  guardar(); toast("Poema guardado"); render();
}

// ---------------- Cantar: los versos sobre el compás ----------------
// Pone el último acento de cada verso en el primer tiempo de un compás y llena hacia atrás
// (una sílaba por corchea): lo que queda antes es la anacrusa.
function poGrilla(texto) {
  const C = COMPASES_PO[PO.compas], U = C.b * C.s;
  const versos = MT.poema(texto).versos.filter(Boolean);
  if (!versos.length) return null;
  const B = Math.max(1, ...versos.map(v => Math.ceil(v.posTon / U)));
  const tras = Math.max(0, ...versos.map(v => v.silabas.length - 1 - v.posTon));
  const compases = B + Math.max(1, Math.ceil((tras + 1) / U));
  const filas = versos.map(v => {
    const celdas = Array(compases * U).fill(null);
    v.silabas.forEach((s, i) => { const u = B * U - (v.posTon - i); if (u >= 0 && u < celdas.length) celdas[u] = { ...s, i }; });
    // prosodia: acentos que caen fuera de tiempo mientras una átona ocupa el tiempo
    const corridos = v.silabas.filter((s, i) => { const u = B * U - (v.posTon - i); return s.tonica && u % C.s !== 0 && i !== v.posTon; }).length;
    return { v, celdas, corridos, anacrusa: B * U - v.posTon };
  });
  return { C, U, compases, filas };
}
function poCantarHTML(texto) {
  const g = poGrilla(texto);
  const controles = `<div class="row po-cant-ctl"><div class="pills">${Object.keys(COMPASES_PO).map(k => `<button data-pocomp="${k}" class="${PO.compas === k ? "on" : ""}">${k}</button>`).join("")}</div>
    <input type="range" id="poBpm" min="40" max="160" value="${PO.bpm}" class="grow" style="max-width:220px"><b id="poBpmV" class="small" style="width:64px">${PO.bpm} bpm</b>
    <button class="btn ${PO.sonando ? "bad" : "primary"} sm" id="poPlay">${PO.sonando ? ic("stop", 16) + "Parar" : ic("play", 16) + "Escuchar"}</button></div>`;
  if (!g) return `<div class="card po-cant">${controles}<p class="muted">Escribí algún verso para verlo sobre el compás.</p></div>`;
  const corr = g.filas.reduce((n, f) => n + f.corridos, 0);
  return `<div class="card po-cant"><h3 class="po-h3">Cantar sobre el compás</h3>
  <p class="muted small">Cada casilla es una corchea; las líneas marcan los compases. El último acento de cada verso cae en el tiempo fuerte (como en la frase musical): lo que queda antes es la anacrusa.</p>
  ${controles}
  <div class="po-grid-wrap"><div class="po-grid" style="--u:${g.U};--n:${g.compases * g.U}">
    <div class="po-gfila po-gcab">${Array.from({ length: g.compases * g.U }, (_, u) => `<span class="${u % g.U === 0 ? "bar" : ""} ${u % g.C.s === 0 ? "beat" : ""}">${u % g.C.s === 0 ? (u % g.U) / g.C.s + 1 : ""}</span>`).join("")}</div>
    ${g.filas.map((f, fi) => `<div class="po-gfila">${f.celdas.map((c, u) => `<span id="poc-${fi}-${u}" class="${u % g.U === 0 ? "bar" : ""} ${u % g.C.s === 0 ? "beat" : ""} ${c ? "lleno" : ""} ${c?.tonica ? "ton" : ""} ${c && c.i === f.v.posTon ? "fin" : ""} ${c?.tonica && u % g.C.s !== 0 && c.i !== f.v.posTon ? "corr" : ""}">${c ? esc(c.t.replace(/‿/g, "‿")) : ""}</span>`).join("")}</div>`).join("")}
  </div></div>
  <p class="small po-nota ${corr ? "po-aviso" : "muted"}">${corr ? `${ic("alerta", 14)} ${corr} acento${corr > 1 ? "s caen" : " cae"} a contratiempo (en rojo): cantado puede sonar forzado. Probá cambiar el orden de las palabras o el compás.` : `${ic("check", 14)} Todos los acentos caen en tiempo: la letra se canta natural en ${PO.compas}.`}</p></div>`;
}
function poEnlazarCantar(texto) {
  document.querySelectorAll("[data-pocomp]").forEach(b => b.onclick = () => { poParar(); PO.compas = b.dataset.pocomp; poRepintarCantar(texto); });
  const r = $("#poBpm"); if (r) r.oninput = e => { PO.bpm = +e.target.value; $("#poBpmV").textContent = PO.bpm + " bpm"; };
  const p = $("#poPlay"); if (p) p.onclick = () => PO.sonando ? (poParar(), poRepintarCantar(texto)) : poTocar(texto);
}
function poRepintarCantar(texto) { const b = $("#poCantarBox") || $("#poAntCantar"); if (!b) return; b.innerHTML = poCantarHTML(texto); poEnlazarCantar(texto); }
function poParar() { PO.timeouts.forEach(clearTimeout); PO.timeouts = []; if (PO.sonando) { PO.sonando = false; Sonido.callar(); } }
function poTocar(texto) {
  const g = poGrilla(texto); if (!g) return;
  poParar(); PO.sonando = true; poRepintarCantar(texto);
  const ac = Sonido.ac(), t0 = ac.currentTime + 0.15, dur = 60 / PO.bpm / g.C.s, porFila = g.compases * g.U;
  const ESC = [60, 62, 64, 67, 69, 72];
  g.filas.forEach((f, fi) => {
    for (let u = 0; u < porFila; u++) {
      const t = t0 + (fi * porFila + u) * dur;
      if (u % g.C.s === 0) Sonido.click(t, u % g.U === 0, null, 0.12);
      const c = f.celdas[u]; if (!c) continue;
      // melodía simple: los acentos más agudos; el final de los versos impares queda abierto (5ª), el de los pares cierra en la tónica
      let m = c.i === f.v.posTon ? (fi % 2 ? 60 : 67) : ESC[(c.i + fi * 2 + (c.tonica ? 2 : 0)) % ESC.length];
      Sonido.nota(m, t, dur * (c.i === f.v.posTon ? 2.5 : 0.9), c.tonica ? 0.34 : 0.22);
      const id = `poc-${fi}-${u}`;
      PO.timeouts.push(setTimeout(() => { const el = document.getElementById(id); if (el) { el.classList.add("on"); setTimeout(() => el.classList.remove("on"), dur * 1000); } }, (t - ac.currentTime) * 1000));
    }
  });
  PO.timeouts.push(setTimeout(() => { PO.sonando = false; poRepintarCantar(texto); }, ((g.filas.length * porFila + 2) * dur + 0.3) * 1000));
}

// ---------------- Formas ----------------
function poFormas(box) {
  box.innerHTML = `<p class="muted">Las estrofas que la app reconoce sola al medir lo que escribís. Tocá una para ver cómo se usa en la música y escribir la tuya.</p>
  <div class="po-formas">${FORMAS.map(f => { const ej = POEMAS.find(p => p.forma === f.id); const abierta = PO.abierta === f.id; return `
    <div class="card po-forma ${abierta ? "abierta" : ""}" data-poforma="${f.id}">
      <div class="po-forma-h"><b class="po-fn">${esc(f.nombre)}</b><span class="chip">${esc(f.medida)}</span></div>
      <div class="muted small">Rima: ${esc(f.rima)}</div>
      <p>${esc(f.idea)}</p>
      ${abierta ? `<div class="po-forma-mas"><p><b>En la música.</b> ${esc(f.musica)}</p><p><b>Consejo.</b> ${esc(f.consejo)}</p>
        <div class="row">${f.plantilla.length ? `<button class="btn primary sm" data-poescribir="${f.id}">${ic("nota", 16)}Escribir ${esc(f.nombre.toLowerCase())}</button>` : `<button class="btn primary sm" data-poescribir="${f.id}">${ic("nota", 16)}Escribir</button>`}
        ${ej ? `<button class="btn sm" data-poej="${ej.id}">${ic("libro", 16)}Ejemplo: ${esc(ej.autor)}</button>` : ""}</div></div>` : `<button class="btn ghost sm">${ic("chevron", 14)}Cómo se usa</button>`}
    </div>`; }).join("")}</div>`;
  box.querySelectorAll("[data-poforma]").forEach(c => c.onclick = e => { if (e.target.closest("[data-poescribir],[data-poej]")) return; PO.abierta = PO.abierta === c.dataset.poforma ? null : c.dataset.poforma; render(); });
  box.querySelectorAll("[data-poescribir]").forEach(b => b.onclick = () => poEscribirForma(b.dataset.poescribir));
  box.querySelectorAll("[data-poej]").forEach(b => b.onclick = () => { PO.sub = "antologia"; PO.poema = b.dataset.poej; render(); });
}

// ---------------- Antología ----------------
function poAntologia(box) {
  const p = POEMAS.find(x => x.id === PO.poema);
  if (!p) {
    const dd = poemaDelDia();
    box.innerHTML = `<p class="muted">Poemas de dominio público para leer en voz alta, medir e imitar. Cada uno trae una nota sobre su forma y su música.</p>
    <div class="po-ant">${POEMAS.map(x => `<button class="card po-ant-c ${x.id === dd.id ? "hoy" : ""}" data-popoema="${x.id}">
      ${x.id === dd.id ? `<span class="po-dia">Poema del día</span>` : ""}
      <b class="po-ant-t">${esc(x.titulo)}</b><span class="muted small">${esc(x.autor)}${x.anio ? " · " + x.anio : ""}</span>
      <span class="po-ant-ex">${esc(x.texto.split("\n").slice(0, 2).join(" / "))}</span>
      <span class="chip">${esc(FORMA(x.forma)?.nombre || x.forma)}</span></button>`).join("")}</div>`;
    box.querySelectorAll("[data-popoema]").forEach(b => b.onclick = () => { PO.poema = b.dataset.popoema; render(); window.scrollTo(0, 0); });
    return;
  }
  const versos = p.texto.split("\n");
  box.innerHTML = `<button class="btn ghost sm" id="poVolver">${ic("atras", 16)}Antología</button>
  <div class="po-leer">
    <div class="po-poema card">
      <div class="muted small">${esc(p.autor)}${p.anio ? " · " + p.anio : ""}</div>
      <h2 class="po-pt">${esc(p.titulo)}</h2>
      <div class="pills" style="margin:4px 0 14px"><button data-pomet="0" class="${PO.metrica ? "" : "on"}">Leer</button><button data-pomet="1" class="${PO.metrica ? "on" : ""}">Ver métrica</button></div>
      ${PO.metrica ? poAnalisisHTML(p.texto) : `<div class="po-texto">${versos.map(l => l.trim() ? `<div>${esc(l)}</div>` : `<div class="po-blanco"></div>`).join("")}</div>`}
    </div>
    <div>
      <div class="card soft"><b>Sobre la forma</b><p class="small">${esc(p.nota)}</p>
        <div class="row"><button class="btn sm primary" id="poImitar">${ic("nota", 16)}Imitar la forma</button><button class="btn sm" id="poAntCant">${ic("metronomo", 16)}Cantar</button></div></div>
    </div>
  </div>
  <div id="poAntCantar">${PO.cantar ? poCantarHTML(p.texto) : ""}</div>`;
  $("#poVolver").onclick = () => { poParar(); PO.poema = null; PO.cantar = false; render(); };
  box.querySelectorAll("[data-pomet]").forEach(b => b.onclick = () => { PO.metrica = b.dataset.pomet === "1"; render(); });
  $("#poImitar").onclick = () => {
    const r = MT.poema(p.texto); poParar();
    PO.objetivo = r.versos.map(v => v ? v.metricas : 0).filter(Boolean); PO.objetivoNombre = `como "${p.titulo}"`;
    PO.texto = ""; PO.titulo = ""; PO.editId = null; PO.sub = "taller"; PO.cantar = false; render(); $("#poTexto")?.focus();
  };
  $("#poAntCant").onclick = () => { poParar(); PO.cantar = !PO.cantar; render(); };
  if (PO.cantar) poEnlazarCantar(p.texto);
}

// ---------------- Mis poemas ----------------
function poMios(box) {
  const xs = poDb().filter(p => p.usuarioId === db.usuarioActual).sort((a, b) => (b.editado || "").localeCompare(a.editado || ""));
  box.innerHTML = xs.length ? `<div class="list">${xs.map(p => `<div class="lrow po-mio"><span class="hoy-ic">${ic("pluma", 16)}</span>
    <button class="t po-abrir" data-poabrir="${p.id}">${esc(p.titulo)} <span class="mini muted">· ${esc(p.texto.trim().split("\n").length)} versos${p.forma ? " · " + esc(NOMBRE_FORMA(p.forma)) : ""}</span></button>
    <span class="tag small">${(p.editado || "").slice(0, 10).split("-").reverse().join("/")}</span>
    <button class="btn ghost sm" data-poborrar="${p.id}" aria-label="Borrar">${ic("basura", 16)}</button></div>`).join("")}</div>`
    : `<div class="empty">${ic("pluma", 26)}<b>Todavía no guardaste poemas</b><p>Escribí en el Taller y tocá Guardar. También podés empezar por la consigna del día.</p><button class="btn primary sm" id="poIrTaller">Ir al taller</button></div>`;
  $("#poIrTaller") && ($("#poIrTaller").onclick = () => { PO.sub = "taller"; render(); });
  box.querySelectorAll("[data-poabrir]").forEach(b => b.onclick = () => { const p = poDb().find(x => x.id === b.dataset.poabrir); Object.assign(PO, { texto: p.texto, titulo: p.titulo, editId: p.id, objetivo: null, sub: "taller" }); render(); });
  box.querySelectorAll("[data-poborrar]").forEach(b => b.onclick = async () => {
    const p = poDb().find(x => x.id === b.dataset.poborrar);
    if (!(await confirmar(`¿Borrar "${p.titulo}"?`, "No se puede deshacer.", { ok: "Borrar", peligro: true }))) return;
    db.poemas = poDb().filter(x => x.id !== p.id); if (PO.editId === p.id) PO.editId = null; guardar(); render();
  });
}

// ---------------- Recursos ----------------
function poRecursos(box) {
  box.innerHTML = `<h2>Cómo se cuentan las sílabas</h2>
  <div class="po-reglas">
    <div class="card"><b>Sinalefa</b><p class="small">Si una palabra termina en vocal y la siguiente empieza con vocal (o con h), se dicen en una sola sílaba: <i>no‿hay</i>, <i>go‿a</i>.</p></div>
    <div class="card"><b>Final agudo: +1</b><p class="small">Si el verso termina en palabra aguda (<i>cantar</i>, <i>razón</i>) se suma una sílaba.</p></div>
    <div class="card"><b>Final esdrújulo: −1</b><p class="small">Si termina en esdrújula (<i>pálida</i>, <i>Córdoba</i>) se resta una.</p></div>
    <div class="card"><b>Licencias</b><p class="small"><b>Sinéresis:</b> juntar dos vocales que van separadas (<i>es-trao-</i>). <b>Hiato:</b> separar las que se unirían. <b>Diéresis:</b> romper un diptongo (<i>süave</i>). La app las propone cuando un verso da una sílaba de más o de menos que el resto.</p></div>
  </div>
  <h2>Medidas</h2>
  <div class="po-medidas">${Object.entries(MT.NOMBRE_MEDIDA).map(([n, t]) => `<span class="chip"><b>${n}</b> ${t}</span>`).join("")}</div>
  <p class="muted small">Hasta 8 sílabas es <b>arte menor</b> (copla, romance, décima); desde 9, <b>arte mayor</b> (endecasílabo, alejandrino). El octosílabo es el verso del canto popular en castellano: entra justo en dos compases de 2/4 o de 6/8.</p>
  <h2>Figuras y su pariente musical</h2>
  <p class="muted small">Muchas figuras de la poesía tienen su equivalente en la retórica musical (lo trabaja el libro de figuras y retórica en Libros).</p>
  <div class="po-figuras">${FIGURAS.map(f => `<div class="card"><b class="po-fn">${esc(f.n)}</b><p class="small">${esc(f.d)}</p><p class="small po-ej">${esc(f.ej)}</p><p class="small muted">${ic("bocetos", 14)} ${esc(f.mus)}</p></div>`).join("")}</div>`;
}
