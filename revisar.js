// Revisar lo que armó la app y corregirlo:
// 1) la página original del PDF al lado de cada cifrado (y un modo para revisarlos uno por uno),
// 2) digitaciones de acordes corregidas por vos, que pasan a ser las primeras en toda la app,
// 3) avisos de error que se le pasan a Claude (copiados o en un archivo de tu carpeta) para resolverlos en el proyecto.
// Los PDF se leen de tu carpeta y no se suben a ningún lado. Las digitaciones, los avisos y lo revisado quedan en tu cuenta.

// ---------------- Página original del PDF ----------------
const RV = { docs: new Map(), archivos: new Map(), clave: "", fuentes: [], f: 0, pag: 1, zoom: 1, doc: null, tarea: null, cerrar: null, filtro: "", pend: true, actual: null };
const RV_PDF = {
  "Cancionero del Rock": /cancionero del rock/, "Cancionero Pop-Rock": /cancionero pop.?rock/, "Cancionero Latinoamericano": /cancionero latinoamericano/,
  "Cancionero Católico": /cancionero catolico/, "Folkloreishon": /folkloreishon/, "Real Beatles Songbook": /real.{0,6}beatles songbook/,
};
const RV_NOTA = {
  "Folkloreishon": "En este libro la letra va en la página del tema y la partitura, de donde salen los acordes, en las siguientes.",
  "Real Beatles Songbook": "Si el tema sigue, pasá a la página siguiente con la flecha.",
};
const rvSimple = s => bibNorm(s).replace(/\.pdf$/, "").replace(/[^a-z0-9ñ ]+/g, " ").replace(/\s+/g, " ").trim();
const rvClaveArchivo = f => f.libro === "Temas para alumnos" ? "alu|" + rvSimple(f.titulo) : f.libro;

// Las fuentes de un cifrado: su página y, si las tiene, las de "Otra versión (Libro, pág. N)"
function rvFuentes(libro, pag, titulo, texto) {
  const fs = [{ libro, pag: pag || 1, titulo, sinPag: !pag }];
  for (const m of String(texto || "").matchAll(/Otra versi[oó]n[^(\n]*\(([^,()\n]+), p[aá]g\. (\d+)\)/g)) fs.push({ libro: m[1].trim(), pag: +m[2], titulo });
  return fs;
}
function rvItemPDF(libro, titulo) {
  const L = (BIB.lista || []).filter(it => it.ext === "pdf");
  if (libro === "Temas para alumnos") {
    const t = rvSimple(titulo); const c = L.filter(it => /alumnos/.test(bibNorm(it.ruta)) && rvSimple(it.nombre).startsWith(t));
    return c.find(it => /\/pdf\//i.test(it.ruta)) || c[0] || null;
  }
  const re = RV_PDF[libro]; return re ? L.find(it => re.test(bibNorm(it.nombre))) || null : null;
}
async function rvArchivo(f) {
  const k = rvClaveArchivo(f);
  if (RV.archivos.has(k)) return RV.archivos.get(k);
  try { // un PDF que elegiste a mano antes
    const h = await PDFS.get("_rv-pdf|" + k);
    if (h?.getFile && ((await h.queryPermission({ mode: "read" })) === "granted" || (await h.requestPermission({ mode: "read" })) === "granted")) return await h.getFile();
  } catch (e) {}
  if (typeof bibCargar === "function") { await bibCargar(); const it = rvItemPDF(f.libro, f.titulo); if (it) return await bibArchivo(it); }
  return null;
}
function rvPanelHTML() {
  return `<section class="rv-orig" id="rvOrig" aria-label="Página original del PDF">
    <div class="rv-orig-h"><b class="grow">Página original</b>
      <button class="btn sm ghost" id="rvAnt" aria-label="Página anterior">${ic("anterior", 16)}</button><span class="small rv-num" id="rvNum">–</span><button class="btn sm ghost" id="rvSig" aria-label="Página siguiente">${ic("siguiente", 16)}</button>
      <button class="btn sm ghost" id="rvMenos" aria-label="Achicar la página">−</button><button class="btn sm ghost" id="rvMas" aria-label="Agrandar la página">+</button>
      <button class="btn sm ghost" id="rvCerrar" aria-label="Cerrar la página original" hidden>${ic("x", 16)}</button></div>
    <div class="pills rv-fuentes" id="rvFuentes" hidden></div>
    <div class="rv-orig-pag" id="rvPag"><div class="muted small rv-cargando">Buscando el PDF en tu carpeta…</div></div>
    <p class="small muted rv-nota" id="rvNota"></p>
  </section>`;
}
async function rvMostrar(fuentes, { cerrar = null } = {}) {
  const clave = fuentes.map(f => `${f.libro}|${f.pag}|${f.titulo}`).join("·");
  if (RV.clave !== clave) { RV.clave = clave; RV.fuentes = fuentes; RV.f = 0; RV.pag = fuentes[0].pag; RV.doc = null; }
  RV.cerrar = cerrar;
  const x = $("#rvCerrar"); if (!x) return;
  x.hidden = !cerrar; x.onclick = () => cerrar && cerrar();
  $("#rvAnt").onclick = () => { RV.pag--; rvDibujar(); };
  $("#rvSig").onclick = () => { RV.pag++; rvDibujar(); };
  $("#rvMenos").onclick = () => { RV.zoom = Math.max(0.6, +(RV.zoom - 0.2).toFixed(1)); rvDibujar(); };
  $("#rvMas").onclick = () => { RV.zoom = Math.min(3, +(RV.zoom + 0.2).toFixed(1)); rvDibujar(); };
  const fz = $("#rvFuentes"); fz.hidden = fuentes.length < 2;
  fz.innerHTML = fuentes.length > 1 ? fuentes.map((f, i) => `<button type="button" class="${i === RV.f ? "on" : ""}" data-rvf="${i}">${esc(f.libro)}, p. ${f.pag}</button>`).join("") : "";
  fz.querySelectorAll("[data-rvf]").forEach(b => b.onclick = () => { RV.f = +b.dataset.rvf; RV.pag = RV.fuentes[RV.f].pag; RV.doc = null; rvMostrar(RV.fuentes, { cerrar }); });
  await rvCargarDoc();
}
async function rvCargarDoc() {
  const f = RV.fuentes[RV.f]; const clave = RV.clave; if (!f || !$("#rvPag")) return;
  $("#rvNota").textContent = (f.sinPag ? "No tengo anotada la página de este tema: buscala con las flechas. " : "") + (RV_NOTA[f.libro] || "");
  let doc = RV.docs.get(rvClaveArchivo(f));
  if (!doc) {
    let file = null, error = null;
    try { file = await rvArchivo(f); } catch (e) { error = e; }
    if (RV.clave !== clave || !$("#rvPag")) return;
    if (!file) return rvSinArchivo(f, error);
    try { const lib = await cargarPDFJS(); doc = await lib.getDocument({ data: await file.arrayBuffer() }).promise; RV.docs.set(rvClaveArchivo(f), doc); }
    catch (e) { $("#rvPag").innerHTML = `<div class="rv-falta">${ic("libros", 22)}<b>No pude abrir el PDF</b><span>${esc(e.message || String(e))}</span></div>`; return; }
    if (RV.clave !== clave) return;
  }
  RV.doc = doc; rvDibujar();
}
function rvSinArchivo(f, error) {
  const pag = $("#rvPag"); const carpeta = typeof BIB !== "undefined" && BIB.raiz; const puede = !!window.showDirectoryPicker;
  const nombre = f.libro === "Temas para alumnos" ? `el PDF de "${f.titulo}"` : `el PDF de ${f.libro}`;
  pag.innerHTML = `<div class="rv-falta">${ic("libros", 24)}<b>No encuentro ${esc(nombre)} en este dispositivo</b>
    <span>${carpeta && error ? "Hace falta que le des permiso a la app para leer tu carpeta." : "Conectá tu carpeta MUSICA o elegí el PDF a mano: queda recordado."}</span>
    <div class="row" style="justify-content:center;margin-top:6px">${carpeta && error ? `<button class="btn sm primary" id="rvPermiso">Dar permiso</button>` : puede ? `<button class="btn sm primary" id="rvConectar">Conectar la carpeta</button>` : ""}<button class="btn sm" id="rvElegir">Elegir el PDF</button></div>
    <input type="file" id="rvArch" accept=".pdf,application/pdf" hidden></div>`;
  $("#rvPermiso") && ($("#rvPermiso").onclick = async () => { try { if (await bibPermiso()) rvCargarDoc(); } catch (e) { toast("No pude pedir el permiso"); } });
  $("#rvConectar") && ($("#rvConectar").onclick = () => bibConectar()); // al terminar de leer la carpeta se redibuja la vista
  const k = rvClaveArchivo(f);
  $("#rvArch").onchange = ev => { const file = ev.target.files[0]; if (file) { RV.archivos.set(k, file); rvCargarDoc(); } };
  $("#rvElegir").onclick = async () => {
    if (!window.showOpenFilePicker) { $("#rvArch").click(); return; }
    try {
      const [h] = await window.showOpenFilePicker({ types: [{ description: "PDF", accept: { "application/pdf": [".pdf"] } }] });
      try { await PDFS.put("_rv-pdf|" + k, h); } catch (e) {}
      RV.archivos.set(k, await h.getFile()); rvCargarDoc();
    } catch (e) { if (e.name !== "AbortError") toast("No pude abrir ese archivo"); }
  };
}
async function rvDibujar() {
  const cont = $("#rvPag"); const doc = RV.doc; if (!cont || !doc) return;
  const total = doc.numPages; RV.pag = Math.max(1, Math.min(total, RV.pag));
  $("#rvNum").textContent = `${RV.pag} / ${total}`; $("#rvAnt").disabled = RV.pag <= 1; $("#rvSig").disabled = RV.pag >= total;
  const page = await doc.getPage(RV.pag); if (!document.contains(cont) || RV.doc !== doc) return;
  const dpr = window.devicePixelRatio || 1; const base = page.getViewport({ scale: 1 });
  const ancho = Math.max(240, cont.clientWidth - 16) * RV.zoom; const vp = page.getViewport({ scale: ancho / base.width * dpr });
  if (RV.tarea) { try { RV.tarea.cancel(); } catch (e) {} RV.tarea = null; }
  let cv = cont.querySelector("canvas"); if (!cv) { cont.innerHTML = ""; cv = document.createElement("canvas"); cont.appendChild(cv); }
  cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height); cv.style.width = Math.floor(vp.width / dpr) + "px";
  const t = page.render({ canvasContext: cv.getContext("2d"), viewport: vp }); RV.tarea = t;
  try { await t.promise; } catch (e) {}
  if (RV.tarea === t) RV.tarea = null;
}

// ---------------- Versión corregida en tus cancioneros ----------------
// La canción guarda una huella del cifrado del que salió; si el archivo trae otro distinto, hay una versión nueva.
function rvVersionNueva(c) {
  if (c.fuente?.tipo !== "cancionero" || typeof CIF === "undefined") return null;
  const deApp = typeof ARM_LIBRO !== "undefined" && c.fuente.libro === ARM_LIBRO; if (!deApp && !CIF.mapa) return null;
  const x = (deApp ? ARM_LISTA : CIF.lista || []).find(y => rvIgual(c, y)); if (!x) return null;
  const nueva = c.fuente.h ? bibHash(x.texto) !== c.fuente.h : (!c.fuente.editado && x.texto !== c.texto);
  return nueva && x.texto !== c.texto ? x : null;
}

// ---------------- Revisar los cifrados uno por uno ----------------
const rvClave = x => cifClave(x.t, x.g) + "|" + spNorm(x.a || "");
// ¿La canción c de tu lista salió del cifrado y? Mismo libro y título (y artista, si los dos lo tienen y el título no es idéntico)
const rvIgual = (c, y) => c.fuente?.tipo === "cancionero" && c.fuente.libro === y.libro && spNorm(c.titulo) === spNorm(y.t) && (c.titulo === y.t || !c.artista || !y.a || spNorm(c.artista) === spNorm(y.a));
const rvCopia = x => cnLista().find(c => rvIgual(c, x));
function rvEstado(x) { const cp = rvCopia(x); return cp?.fuente?.editado ? "corregida" : (db.revisados || {})[rvClave(x)] || ""; }
function rvTodos() {
  const orden = [...Object.keys(RV_PDF), "Temas para alumnos"];
  return (CIF.lista || [...CIF.mapa.values()]).slice().sort((a, b) => (orden.indexOf(a.libro) - orden.indexOf(b.libro)) || ((a.pag || 0) - (b.pag || 0)) || a.t.localeCompare(b.t));
}
function vistaRevisar(v) {
  if (!CIF.mapa) {
    if (!CIF.leido) { CIF.leido = true; cifCargar().then(() => render()); }
    v.innerHTML = `<button class="btn ghost sm" id="rvVolver" style="margin:-6px 0 10px -8px">${ic("atras", 16)}Canciones</button>
      <div class="empty">${ic("canciones", 26)}<b>Primero cargá los acordes de tus cancioneros</b><span>En Canciones, abrí "De tus cancioneros" y tocá Cargar acordes.</span></div>`;
    $("#rvVolver").onclick = () => { CN.vista = "lista"; render(); };
    return;
  }
  const todos = rvTodos(); const libros = [...new Set(todos.map(x => x.libro))];
  const est = new Map(todos.map(x => [rvClave(x), rvEstado(x)]));
  const lista = todos.filter(x => (!RV.filtro || x.libro === RV.filtro) && (!RV.pend || !est.get(rvClave(x)) || rvClave(x) === RV.actual));
  let i = lista.findIndex(x => rvClave(x) === RV.actual); if (i < 0) i = 0;
  const x = lista[i]; RV.actual = x ? rvClave(x) : null;
  const n = k => [...est.values()].filter(e => e === k).length;
  const hechos = n("ok") + n("error") + n("corregida"); const pct = Math.round(100 * hechos / todos.length);
  const cp = x && rvCopia(x); const texto = cp ? cp.texto : x?.texto || "";
  const ETQ = { ok: ["ok", "Está bien"], error: ["error", "Con error avisado"], corregida: ["corregida", "La corregiste vos"] };
  const e = x && ETQ[est.get(rvClave(x))];
  v.innerHTML = `
  <button class="btn ghost sm" id="rvVolver" style="margin:-6px 0 10px -8px">${ic("atras", 16)}Canciones</button>
  <div class="page-head"><h1>Revisar los cifrados</h1><p class="lead">Compará lo que armé con la página del PDF. Si está bien, marcalo; si no, avisame el error o corregilo vos.</p></div>
  <div class="rv-prog"><div class="rv-barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <span class="small"><b>${hechos} de ${todos.length}</b> revisados · ${n("ok")} bien · ${n("error")} con error · ${n("corregida")} corregidos por vos</span></div>
  <div class="rv-filtros"><div class="pills" id="rvLibros"><button data-rvl="" class="${!RV.filtro ? "on" : ""}">Todos</button>${libros.map(l => `<button data-rvl="${esc(l)}" class="${RV.filtro === l ? "on" : ""}">${esc(l.replace(/^Cancionero /, ""))}</button>`).join("")}</div>
    <label class="tgl"><input type="checkbox" id="rvPend" ${RV.pend ? "checked" : ""}> Sólo los que faltan</label></div>
  ${x ? `
  <div class="rv-tema">
    <div class="grow"><h2>${esc(x.t)}</h2><div class="muted small">${esc(x.a || "")}${x.a ? " · " : ""}${esc(x.libro)}${x.pag ? `, pág. ${x.pag}` : ""}${e ? ` · <span class="rv-e rv-e-${e[0]}">${e[1]}</span>` : ""}</div></div>
    <div class="ac-nav"><button class="btn sm" id="rvPrev" ${i ? "" : "disabled"} aria-label="Tema anterior">${ic("anterior", 16)}</button><span class="small">${i + 1} de ${lista.length}</span><button class="btn sm" id="rvNext" ${i < lista.length - 1 ? "" : "disabled"} aria-label="Tema siguiente">${ic("siguiente", 16)}</button></div>
  </div>
  <div class="row rv-acc"><button class="btn primary" id="rvOk">${ic("check", 16)}Está bien</button><button class="btn" id="rvErr">${ic("alerta", 16)}Tiene un error</button><button class="btn" id="rvCorr">${ic("lapiz", 16)}Corregirlo yo</button></div>
  <div class="rv-par">
    <div class="rv-cif-box">${cp ? `<p class="small muted" style="margin:0 0 8px">${cp.fuente?.editado ? "Con tus cambios." : "Así está en tu lista de canciones."}</p>` : ""}<div class="rv-cif">${texto.split("\n").map(l => `<div${l.trim() && clasificarAcordes(l) ? ` class="rv-ac"` : ""}>${esc(l) || " "}</div>`).join("")}</div></div>
    ${rvPanelHTML()}
  </div>` : `<div class="empty">${ic("check", 26)}<b>No queda nada por revisar${RV.filtro ? " en " + esc(RV.filtro) : ""}</b><span>Destildá "Sólo los que faltan" para ver los temas ya revisados.</span></div>`}`;

  const ir = k => { RV.actual = k; render(); window.scrollTo(0, 0); };
  const sig = () => (lista[i + 1] ? rvClave(lista[i + 1]) : lista[i - 1] ? rvClave(lista[i - 1]) : null);
  $("#rvVolver").onclick = () => { CN.vista = "lista"; render(); };
  v.querySelectorAll("[data-rvl]").forEach(b => b.onclick = () => { RV.filtro = b.dataset.rvl; RV.actual = null; render(); });
  $("#rvPend").onchange = ev => { RV.pend = ev.target.checked; render(); };
  if (!x) return;
  $("#rvPrev").onclick = () => ir(rvClave(lista[i - 1]));
  $("#rvNext").onclick = () => ir(rvClave(lista[i + 1]));
  $("#rvOk").onclick = () => { (db.revisados ||= {})[rvClave(x)] = "ok"; guardar(); ir(RV.pend ? sig() : rvClave(lista[Math.min(i + 1, lista.length - 1)])); };
  $("#rvErr").onclick = async () => {
    const r = await rpAvisar({ tipo: "cancion", donde: `${x.t} (${x.libro}${x.pag ? `, pág. ${x.pag}` : ""})`, ref: { titulo: x.t, g: x.g, clave: rvClave(x), libro: x.libro, pag: x.pag, ...(cp ? { cancion: cp.id } : {}) } });
    if (r) { (db.revisados ||= {})[rvClave(x)] = "error"; guardar(); ir(RV.pend ? sig() : rvClave(x)); }
  };
  $("#rvCorr").onclick = () => {
    const c = cnDeCancionero({ titulo: x.t, artista: x.a || "", texto: x.texto, libro: x.libro, pag: x.pag });
    CN.id = c.id; CN.borrador = null; CN.orig = true; CN.volverA = "revisar"; CN.vista = "nueva"; render(); window.scrollTo(0, 0);
  };
  rvMostrar(rvFuentes(x.libro, x.pag, x.t, x.texto));
}
document.addEventListener("keydown", ev => {
  if (typeof tab === "undefined" || tab !== "canciones" || CN.vista !== "revisar" || ev.altKey || ev.ctrlKey || ev.metaKey) return;
  if (document.querySelector("dialog[open]") || /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
  if (ev.key === "ArrowRight") $("#rvNext")?.click(); else if (ev.key === "ArrowLeft") $("#rvPrev")?.click();
});

// ---------------- Digitaciones tuyas ----------------
const rvClaveDig = (raiz, tipo, bajo) => `${raiz}|${tipo}|${bajo ?? ""}`;
function rvVoicing(fr, dedos) {
  const pis = fr.map((f, i) => [f, i]).filter(([f]) => f > 0);
  const min = pis.length ? Math.min(...pis.map(p => p[0])) : 0, max = pis.length ? Math.max(...pis.map(p => p[0])) : 0;
  let cejilla = null;
  if (dedos) { const uno = pis.filter(([, i]) => String(dedos[i]) === "1"); if (uno.length >= 2 && uno.every(([f]) => f === uno[0][0])) cejilla = { fret: uno[0][0], desde: uno[0][1], hasta: uno.at(-1)[1] }; }
  else if (pis.length > 4) { const en = pis.filter(([f]) => f === min); if (en.length >= 2) cejilla = { fret: min, desde: en[0][1], hasta: en.at(-1)[1] }; }
  const midis = fr.map((f, i) => f < 0 ? null : AFIN.guitarra[i] + f).filter(m => m !== null);
  return { fr: fr.slice(), s: -1, min, max, cejilla, midis, bajoPc: midis.length ? midis[0] % 12 : null, dedos: dedos ? dedos.map(d => d || null) : digitacion(fr, cejilla) };
}
// La usa buscarVoicings (acordes.js): si corregiste un acorde, tu digitación va primera en Canciones y en Acordes
function digitacionPropia(raiz, tipo, bajo = null) {
  if (typeof db === "undefined") return null;
  const d = db.digitaciones?.[rvClaveDig(raiz, tipo, bajo)]; if (!d?.fr) return null;
  return { ...rvVoicing(d.fr, d.dedos || null), propia: true };
}
function rvEditarDigitacion({ raiz, tipo, bajo = null, nombre, v, listo }) {
  const clave = rvClaveDig(raiz, tipo, bajo); const tenia = !!db.digitaciones?.[clave];
  const notas = deletrear(raiz, tipo); const grDe = new Map(notas.map(n => [n.pc, n.g])); grDe.lat = new Map(notas.map(n => [n.pc, n.lat]));
  const fr = v ? v.fr.slice() : [-1, -1, -1, -1, -1, -1]; let dedos = v ? v.dedos.slice() : fr.map(() => null); let manual = !!(v?.propia && db.digitaciones?.[clave]?.dedos);
  const CU = ["6ª", "5ª", "4ª", "3ª", "2ª", "1ª"], CU_N = ["Mi grave", "La", "Re", "Sol", "Si", "Mi agudo"];
  const opsT = `<option value="-1">×</option>` + Array.from({ length: 16 }, (_, f) => `<option value="${f}">${f}</option>`).join("");
  const opsD = `<option value="">–</option>${["1", "2", "3", "4", "P"].map(x => `<option value="${x}">${x}</option>`).join("")}`;
  const d = document.createElement("dialog"); d.className = "dlg dlg-dig";
  d.innerHTML = `<form method="dialog"><h3>Corregir ${esc(nombre)}</h3>
    <p>Elegí el traste de cada cuerda (× = no suena, 0 = al aire) y, si querés, con qué dedo (P = pulgar). Queda guardada como tuya y aparece primera en Canciones y en Acordes.</p>
    <div class="dig-prev" id="digPrev"></div>
    <div class="dig-grid"><span></span>${CU.map((c, i) => `<b title="${CU_N[i]}">${c}</b>`).join("")}
      <span class="small muted">Traste</span>${CU.map((c, i) => `<select data-fr="${i}" aria-label="Traste en la cuerda ${c} (${CU_N[i]})">${opsT}</select>`).join("")}
      <span class="small muted">Dedo</span>${CU.map((c, i) => `<select data-dd="${i}" aria-label="Dedo en la cuerda ${c} (${CU_N[i]})">${opsD}</select>`).join("")}</div>
    <p class="small" id="digAviso" style="margin-top:10px"></p>
    <div class="row dig-mas"><button type="button" class="btn sm" id="digOir">${ic("play", 14)}Escuchar</button>${tenia ? `<button type="button" class="btn sm ghost" id="digApp">Volver a la de la app</button>` : ""}</div>
    <div class="dlg-acc"><button class="btn primary" value="si" id="digOk">Guardar como mía</button><button class="btn" value="no">Cancelar</button></div></form>`;
  document.body.appendChild(d);
  const pintar = () => {
    if (!manual) dedos = rvVoicing(fr, null).dedos;
    const vv = rvVoicing(fr, dedos);
    d.querySelector("#digPrev").innerHTML = svgDiagrama(vv, raiz, grDe, { etiqueta: "dedos" });
    d.querySelectorAll("[data-fr]").forEach(s => s.value = String(fr[+s.dataset.fr]));
    d.querySelectorAll("[data-dd]").forEach(s => { const k = +s.dataset.dd; s.disabled = !(fr[k] > 0); s.value = fr[k] > 0 ? String(dedos[k] ?? "") : ""; });
    const suenan = fr.filter(f => f >= 0).length, msg = [];
    const fuera = []; fr.forEach((f, k) => { if (f >= 0 && !grDe.has((AFIN.guitarra[k] + f) % 12)) fuera.push(`${CU[k]} cuerda: ${R_LAT[(AFIN.guitarra[k] + f) % 12]}`); });
    const faltan = notas.filter(n => !vv.midis.some(m => m % 12 === n.pc)).map(n => n.lat);
    if (suenan < 3) msg.push("Tienen que sonar al menos 3 cuerdas.");
    if (fuera.length) msg.push(`No son del acorde: ${fuera.join(", ")}.`);
    if (faltan.length && suenan >= 3) msg.push(`No suena: ${faltan.join(", ")}.`);
    if (bajo !== null && suenan && vv.bajoPc !== bajo) msg.push(`El bajo tendría que ser ${R_LAT[bajo]}.`);
    if (vv.max - vv.min > 4) msg.push("Abarca más de 5 trastes: revisala.");
    const av = d.querySelector("#digAviso"); av.textContent = msg.length ? msg.join(" ") : `Notas: ${vv.midis.map(m => R_LAT[m % 12]).join(" · ")}`;
    av.className = "small " + (suenan < 3 || fuera.length ? "dig-mal" : "muted");
    d.querySelector("#digOk").disabled = suenan < 3;
  };
  d.querySelectorAll("[data-fr]").forEach(s => s.onchange = () => { fr[+s.dataset.fr] = +s.value; pintar(); });
  d.querySelectorAll("[data-dd]").forEach(s => s.onchange = () => { manual = true; dedos[+s.dataset.dd] = s.value || null; pintar(); });
  d.querySelector("#digOir").onclick = () => tocarMidis(rvVoicing(fr, dedos).midis, 0.03, 1.8);
  let volver = false;
  d.querySelector("#digApp") && (d.querySelector("#digApp").onclick = () => { volver = true; d.close("no"); });
  d.addEventListener("click", ev => { if (ev.target === d) d.close("no"); });
  d.addEventListener("close", () => {
    d.classList.add("saliendo"); setTimeout(() => d.remove(), 160);
    if (volver) { delete db.digitaciones[clave]; guardar(); toast("Volviste a la digitación de la app"); }
    else if (d.returnValue === "si") { (db.digitaciones ||= {})[clave] = { fr: fr.slice(), dedos: manual ? dedos.slice() : null, nombre, fecha: hoyISO() }; guardar(); toast(`Listo: ${nombre} queda con tu digitación`); }
    else return;
    if (typeof AC !== "undefined") AC.cache = null;
    listo && listo();
  });
  pintar(); d.showModal(); d.querySelector("select").focus();
}

// ---------------- Avisos de error ----------------
// Cuando Claude resuelve un aviso en el proyecto, anota acá su id y qué se corrigió: al abrir la app se marca como resuelto.
const RP_RESUELTOS = {};
const RP_CATS = {
  cancion: ["Los acordes", "La letra", "La página o el libro", "Falta una parte", "Otra cosa"],
  acorde: ["La posición", "Los dedos", "El nombre del acorde", "Otra cosa"],
  libro: ["El resumen", "Un ejemplo para escuchar", "La página", "Otra cosa"],
};
const RP_TIPO = { cancion: "Canción", acorde: "Acorde", libro: "Libro" };
const rpLista = () => (db.reportes ||= []);
let rpGuardando = false;
function rpSincronizar() {
  let cambio = false;
  rpLista().forEach(r => { if (r.estado !== "resuelto" && RP_RESUELTOS[r.id]) { Object.assign(r, { estado: "resuelto", nota: RP_RESUELTOS[r.id], resuelto: hoyISO(), visto: false }); cambio = true; } });
  if (cambio && !rpGuardando) { rpGuardando = true; setTimeout(() => { rpGuardando = false; guardar(); }, 0); }
}
function rpPintar() {
  const b = document.getElementById("avisosBtn"); if (!b || typeof db === "undefined" || !db) return;
  rpSincronizar();
  const xs = rpLista(); const n = xs.filter(r => r.estado !== "resuelto").length, nuevos = xs.filter(r => r.estado === "resuelto" && !r.visto).length;
  b.hidden = !n && !nuevos; b.classList.toggle("listo", !n && nuevos > 0);
  b.querySelector("b").textContent = n ? n : "✓";
  b.title = n ? `${n} aviso${n > 1 ? "s" : ""} de error sin resolver` : `${nuevos} aviso${nuevos > 1 ? "s" : ""} resuelto${nuevos > 1 ? "s" : ""}`;
  b.setAttribute("aria-label", b.title);
}
async function rpAvisar({ tipo, donde, ref = {} }) {
  const r = await dialogo({ titulo: "Avisar un error", texto: donde, ok: "Guardar el aviso", campos: [
    { label: "¿Qué está mal?", opciones: RP_CATS[tipo].map(x => [x, x]), valor: RP_CATS[tipo][0] },
    { label: "Contame qué está mal y, si sabés, cómo debería ser", tipo: "textarea", valor: "" }] });
  if (!r) return null;
  const rep = { id: "r-" + Date.now().toString(36).slice(-6), fecha: new Date().toISOString(), tipo, donde, ref, cat: r[0], que: r[1].trim(), estado: "abierto" };
  rpLista().push(rep); guardar();
  toast("Aviso guardado. Lo ves en el banderín de arriba");
  return rep;
}
function rpCancion(r) { return r.ref?.cancion ? cnLista().find(c => c.id === r.ref.cancion) : r.ref?.titulo ? cnLista().find(c => rvIgual(c, { t: r.ref.titulo, libro: r.ref.libro })) : null; }
function rpTexto() {
  const xs = rpLista().filter(r => r.estado !== "resuelto"); const dig = Object.values(db.digitaciones || {});
  const fr = f => f.map(x => x < 0 ? "x" : x).join(" ");
  const corr = cnLista().filter(c => c.fuente?.tipo === "cancionero" && c.fuente.editado);
  return [`Avisos de error de Estudio Musical (${xs.length} sin resolver, ${new Date().toLocaleDateString("es-AR")})`, "",
    ...xs.map((r, k) => `${k + 1}. [${r.id}] ${RP_TIPO[r.tipo]} · ${r.donde} · ${r.cat}${r.que ? `: ${r.que}` : ""}${r.ref?.fr ? ` (la app mostraba ${fr(r.ref.fr)}, de 6ª a 1ª)` : ""}`),
    ...(dig.length ? ["", "Digitaciones que corregiste (de 6ª a 1ª):", ...dig.map(x => `- ${x.nombre}: ${fr(x.fr)}${x.dedos ? ` · dedos ${x.dedos.map(y => y || "-").join(" ")}` : ""}`)] : []),
    ...(corr.length ? ["", `Cifrados que corregiste vos: ${corr.map(c => `${c.titulo} (${c.fuente.libro})`).join(", ")}. El texto completo va en el archivo "Avisos de error.json".`] : []),
  ].join("\n");
}
function rpArchivoJSON() {
  return JSON.stringify({
    app: "Estudio Musical", fecha: new Date().toISOString(), nota: "Avisos para que Claude los resuelva en el proyecto. Uso personal: no subir a internet.",
    avisos: rpLista().filter(r => r.estado !== "resuelto"),
    digitaciones: db.digitaciones || {},
    cifradosCorregidos: cnLista().filter(c => c.fuente?.tipo === "cancionero" && c.fuente.editado).map(c => ({ titulo: c.titulo, artista: c.artista, libro: c.fuente.libro, pag: c.fuente.pag, texto: c.texto })),
  }, null, 1);
}
async function rpGuardarArchivo() {
  const nombre = "Avisos de error.json", txt = rpArchivoJSON();
  if (typeof bibCargar === "function") await bibCargar();
  if (BIB.raiz?.requestPermission) {
    try {
      if ((await BIB.raiz.queryPermission({ mode: "readwrite" })) === "granted" || (await BIB.raiz.requestPermission({ mode: "readwrite" })) === "granted") {
        const w = await (await BIB.raiz.getFileHandle(nombre, { create: true })).createWritable(); await w.write(txt); await w.close();
        return `Guardado en tu carpeta ${BIB.raiz.name}: "${nombre}". Avisame en el chat del proyecto.`;
      }
    } catch (e) {}
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" })); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return `Lo bajé como "${nombre}". Pasalo a tu carpeta MUSICA y avisame en el chat del proyecto.`;
}
function rpIr(r) {
  const c = rpCancion(r);
  if (r.tipo === "libro" && r.ref?.libro) { L.libro = r.ref.libro; L.cap = r.ref.cap || null; L.lector = false; return irA("libros"); }
  if (c) { CN.id = c.id; CN.vista = "ver"; CN.scroll = 0; return irA("canciones"); }
  if (r.tipo === "cancion" && r.ref?.titulo) { CN.vista = "revisar"; RV.actual = r.ref.clave || null; RV.pend = false; RV.filtro = ""; return irA("canciones"); }
  if (r.tipo === "acorde" && r.ref?.tipoAc) { Object.assign(AC, { raiz: r.ref.raiz, tipo: r.ref.tipoAc, bajo: r.ref.bajo ?? null, modo: "buscar", inst: "guitarra", cache: null }); return irA("acordes"); }
  toast("No encuentro dónde estaba");
}
function rpVer() {
  const d = document.createElement("dialog"); d.className = "dlg dlg-ancho";
  const fecha = s => new Date(s).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
  const pintar = () => {
    const xs = rpLista().slice().sort((a, b) => (a.estado === "resuelto") - (b.estado === "resuelto") || b.fecha.localeCompare(a.fecha));
    const abiertos = xs.filter(r => r.estado !== "resuelto").length;
    d.querySelector(".rp-lista").innerHTML = xs.length ? xs.map(r => `<div class="rp-fila ${r.estado === "resuelto" ? "hecho" : ""}">
      <div class="rp-cab"><span class="rp-tipo">${RP_TIPO[r.tipo] || ""}</span><b>${esc(r.donde)}</b></div>
      <div class="small">${esc(r.cat)}${r.que ? `: ${esc(r.que)}` : ""}</div>
      <div class="small muted">${fecha(r.fecha)} · ${r.estado === "resuelto" ? `${ic("check", 12)} Resuelto${r.nota ? `: ${esc(r.nota)}` : ""}` : "Esperando que lo resuelva"}</div>
      <div class="rp-acc"><button type="button" class="btn sm ghost" data-rpir="${r.id}">Ir</button><button type="button" class="btn sm ghost" data-rpok="${r.id}">${r.estado === "resuelto" ? "Reabrir" : "Ya está bien"}</button><button type="button" class="btn sm ghost" data-rpdel="${r.id}" aria-label="Borrar el aviso">${ic("basura", 14)}</button></div>
    </div>`).join("") : `<div class="empty" style="padding:24px">${ic("check", 22)}<b>No hay avisos</b><span>Cuando algo esté mal, tocá "Avisar un error" en la canción, el acorde o el libro.</span></div>`;
    d.querySelector("#rpPasar").hidden = !abiertos && !Object.keys(db.digitaciones || {}).length;
    d.querySelectorAll("[data-rpir]").forEach(b => b.onclick = () => { const r = rpLista().find(x => x.id === b.dataset.rpir); d.close("no"); r && rpIr(r); });
    d.querySelectorAll("[data-rpok]").forEach(b => b.onclick = () => { const r = rpLista().find(x => x.id === b.dataset.rpok); if (!r) return; if (r.estado === "resuelto") Object.assign(r, { estado: "abierto", nota: "" }); else Object.assign(r, { estado: "resuelto", nota: "Lo marcaste como resuelto", resuelto: hoyISO(), visto: true }); guardar(); pintar(); });
    d.querySelectorAll("[data-rpdel]").forEach(b => b.onclick = () => { db.reportes = rpLista().filter(x => x.id !== b.dataset.rpdel); guardar(); pintar(); });
  };
  d.innerHTML = `<form method="dialog"><h3>Avisos de error</h3>
    <p>Lo que marcaste para corregir. Pasámelos y los resuelvo en el proyecto; cuando estén resueltos se marcan solos acá.</p>
    <div class="rp-lista"></div>
    <div class="rp-pasar" id="rpPasar"><span class="small muted">Para pasármelos:</span><button type="button" class="btn sm" id="rpCopiar">Copiar para pegar en el chat</button><button type="button" class="btn sm" id="rpArchivo">Guardar en tu carpeta</button></div>
    <div class="dlg-acc"><button class="btn primary" value="no">Cerrar</button></div></form>`;
  document.body.appendChild(d);
  d.querySelector("#rpCopiar").onclick = async () => {
    try { await navigator.clipboard.writeText(rpTexto()); toast("Copiado: pegalo en el chat del proyecto"); }
    catch (e) { const t = document.createElement("textarea"); t.value = rpTexto(); t.className = "rp-copia"; t.readOnly = true; d.querySelector("#rpPasar").after(t); t.select(); toast("Seleccioná el texto y copialo"); }
  };
  d.querySelector("#rpArchivo").onclick = async ev => { const b = ev.currentTarget; b.disabled = true; const msg = await rpGuardarArchivo(); b.disabled = false; avisar("Avisos guardados", msg); };
  d.addEventListener("click", e => { if (e.target === d) d.close("no"); });
  d.addEventListener("close", () => { d.classList.add("saliendo"); setTimeout(() => d.remove(), 160); rpPintar(); });
  rpLista().forEach(r => { if (r.estado === "resuelto" && !r.visto) r.visto = true; });
  guardar(); pintar(); d.showModal(); d.querySelector(".dlg-acc .btn").focus();
}
