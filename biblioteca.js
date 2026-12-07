// =====================================================================
//  Tu biblioteca: los libros y partituras de una carpeta de tu compu,
//  ordenados en Libros y en Partituras. Los archivos no se suben a ningún lado:
//  la app guarda en este dispositivo el permiso de la carpeta (Chrome o Edge)
//  y la lista de archivos, y abre cada uno cuando lo elegís.
//  Fichas conocidas en biblioteca-datos.js.
// =====================================================================
const BIB = { lista: null, raiz: null, memoria: null, nombre: "", escaneando: false, q: { libro: "", partitura: "" }, inst: { libro: "", partitura: "" }, cerrados: new Set(), virtuales: {} };
const BIB_EXT = ["pdf", "mid", "midi", "musicxml", "mxl"];
const BIB_SALTEAR = /^(\.|\$|node_modules$|app estudio musical$|lib$|ejemplos$|_inventario$|_para borrar)/i;
const BIB_INST = { piano: "Piano", guitarra: "Guitarra", bajo: "Bajo", produccion: "Producción", general: "General" };
const bibNorm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/_+|(?<=[a-z])-(?=[a-z])/g, " ");
const bibPuede = () => !!window.showDirectoryPicker || ("webkitdirectory" in document.createElement("input") && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent));
function bibHash(s) { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); }

// ---------------- Lista guardada en el dispositivo ----------------
async function bibCargar() {
  if (BIB.lista) return;
  try {
    BIB.raiz = (await PDFS.get("_bib-raiz")) || null;
    const g = (await PDFS.get("_bib-lista")) || null;
    BIB.lista = g?.archivos || []; BIB.nombre = g?.nombre || "";
  } catch (e) { BIB.lista = []; }
}
async function bibGuardarLista() { try { await PDFS.put("_bib-lista", { nombre: BIB.nombre, archivos: BIB.lista, fecha: new Date().toISOString() }); } catch (e) {} }

// ---------------- Conectar y leer la carpeta ----------------
async function bibRecorrer(dir, ruta, out, prof) {
  if (prof > 9) return;
  for await (const [nombre, h] of dir.entries()) {
    if (h.kind === "directory") { if (!BIB_SALTEAR.test(nombre)) await bibRecorrer(h, ruta + nombre + "/", out, prof + 1); }
    else { const ext = nombre.toLowerCase().split(".").pop(); if (BIB_EXT.includes(ext)) out.push({ ruta: ruta + nombre, nombre, ext }); }
  }
}
async function bibPermiso() {
  if (!BIB.raiz) return false;
  if ((await BIB.raiz.queryPermission({ mode: "read" })) === "granted") return true;
  return (await BIB.raiz.requestPermission({ mode: "read" })) === "granted";
}
async function bibConectar() {
  if (!window.showDirectoryPicker) { document.getElementById("bibDir")?.click(); return; }
  try {
    BIB.raiz = await window.showDirectoryPicker({ id: "musica", mode: "read" });
    await PDFS.put("_bib-raiz", BIB.raiz);
    await bibEscanear();
  } catch (e) { if (e.name !== "AbortError") toast("No pude abrir la carpeta: " + (e.message || e)); }
}
async function bibEscanear() {
  if (!(await bibPermiso())) { toast("Sin permiso para leer la carpeta"); return; }
  BIB.escaneando = true; render();
  try {
    const out = []; await bibRecorrer(BIB.raiz, "", out, 0);
    BIB.lista = out; BIB.nombre = BIB.raiz.name; BIB.memoria = null; await bibGuardarLista();
    toast(`Listo: ${out.length} archivos en ${BIB.nombre}`);
  } catch (e) { toast("No pude leer la carpeta: " + (e.message || e)); }
  BIB.escaneando = false; render();
}
// Navegadores sin acceso a carpetas (Firefox, Safari): se elige la carpeta y vale mientras la página esté abierta
function bibDesdeInput(files) {
  const fs = [...files].filter(f => BIB_EXT.includes(f.name.toLowerCase().split(".").pop()));
  if (!fs.length) { toast("No encontré PDF, MusicXML ni MIDI en esa carpeta"); return; }
  BIB.memoria = new Map(); BIB.raiz = null;
  BIB.lista = fs.map(f => { const partes = (f.webkitRelativePath || f.name).split("/"); const ruta = partes.slice(1).join("/") || f.name; BIB.memoria.set(ruta, f); return { ruta, nombre: f.name, ext: f.name.toLowerCase().split(".").pop() }; })
    .filter(it => !it.ruta.split("/").slice(0, -1).some(p => BIB_SALTEAR.test(p)));
  BIB.nombre = (files[0].webkitRelativePath || "").split("/")[0] || "tu carpeta";
  bibGuardarLista(); render();
}
async function bibArchivo(it) {
  if (BIB.memoria?.has(it.ruta)) return BIB.memoria.get(it.ruta);
  if (!BIB.raiz) throw new Error("Volvé a elegir la carpeta para abrir este archivo.");
  if (!(await bibPermiso())) throw new Error("Sin permiso para leer la carpeta.");
  const partes = it.ruta.split("/"); let d = BIB.raiz;
  for (const p of partes.slice(0, -1)) d = await d.getDirectoryHandle(p);
  return (await d.getFileHandle(partes.at(-1))).getFile();
}

// ---------------- Ordenar: ficha conocida o pistas del nombre y la carpeta ----------------
function bibTitulo(nombre) {
  let t = nombre.replace(/\.[^.]+$/, "").replace(/\(\s*\d*\s*\)|\[\d+\]/g, " ").replace(/_/g, " ");
  t = t.replace(/^\d{6,}[-_ ]+/, "").replace(/^IMSLP\d+-PMLP\d+-/i, "").replace(/[-\s]*partitura[-\s]completa/i, "").replace(/\s+audios$/i, "").trim();
  if (!/\s/.test(t)) t = t.replace(/-/g, " ");
  t = t.replace(/^\d{1,2}\s+-\s+/, "");
  return t.replace(/\s+/g, " ").replace(/\s*\.$/, "").trim();
}
function bibInfo(it) {
  const n = bibNorm(it.nombre), r = bibNorm(it.ruta);
  const kb = BIB_DATOS.find(x => x.m.test(n)) || {};
  let titulo = bibTitulo(it.nombre), autor = "";
  const m = titulo.match(/^(.{3,40}?)\s+-\s+(.+)$/); if (m && !/^\d/.test(m[1]) && !/^(arr|transc|version|vol)/i.test(m[2])) { autor = m[1]; titulo = m[2]; }
  const inst = kb.inst || (kb.libro || (kb.g && !/Métodos|Técnica/.test(kb.g)) ? "general" : /piano|teclado/.test(r) ? "piano" : /guitarra|guit\b/.test(r) ? "guitarra" : /\bbajo\b/.test(r) ? "bajo" : /produccion/.test(r) ? "produccion" : "general");
  const libro = kb.libro && typeof LIBROS !== "undefined" && LIBROS.find(l => l.id === kb.libro);
  let tipo = kb.tipo, grupo = kb.g;
  if (libro) { tipo = "libro"; grupo = libro.grupoBib || { tecnica: "Técnica y ejercicios", composicion: "Composición y creatividad" }[libro.area] || "Teoría y armonía"; titulo = libro.titulo; autor = libro.autor; }
  else if (it.ext !== "pdf") { tipo = "partitura"; grupo = "Para tocar con la app"; }
  else if (!tipo) [tipo, grupo] = bibAdivinar(r, n);
  return { ...it, id: "bib:" + bibHash(it.ruta), titulo: kb.t || titulo, autor: kb.a ?? autor, tipo, grupo, inst, sobre: kb.s || "", libro: libro?.id || null };
}
function bibAdivinar(r, n) {
  // Orden propuesto de la carpeta: "1 Libros/<tema>/..." y "2 Partituras/<tipo>/..." mandan sobre las palabras sueltas de la ruta
  const lib = r.match(/(?:^|\/)1 libros\/(?:([^/]+)\/)?/);
  if (lib) { const s = lib[1] || ""; return ["libro", /teoria|armonia/.test(s) ? "Teoría y armonía" : /composic|creativ/.test(s) ? "Composición y creatividad" : /metodo/.test(s) ? "Métodos" : /tecnica|ejercicio/.test(s) ? "Técnica y ejercicios" : /oido|lectura|ritmo/.test(s) ? "Oído, lectura y ritmo" : /folklore|folclore|tango/.test(s) ? "Folklore y tango" : /historia|estilo/.test(s) ? "Historia y estilos" : "Otros"]; }
  if (/(?:^|\/)2 partituras\//.test(r)) return ["partitura", /alumno/.test(r) ? "Repertorio didáctico" : /cancionero/.test(r) ? "Cancioneros" : /real ?book|songbook|jazz/.test(r + " " + n) ? "Real Books y jazz" : /camara|\bduos?\b|\btrios?\b|cuarteto/.test(r) ? "Música de cámara" : /tango|folklore|folclore/.test(r) ? "Tango y folklore" : "Obras y estudios"];
  if (/alumno/.test(r)) return ["partitura", "Repertorio didáctico"];
  if (/real ?book|songbook/.test(n)) return ["partitura", "Real Books y jazz"];
  if (/cancionero/.test(r)) return ["partitura", "Cancioneros"];
  if (/camara|\bduos?\b|\btrios?\b|cuarteto/.test(r)) return ["partitura", "Música de cámara"];
  if (/tango|folklore|folclore/.test(r)) return ["partitura", "Tango y folklore"];
  if (/partitura|obras|estudios?\b|\btabs?\b|temas|prelud|nocturn|sonat|suite|album|\bop\.? ?\d/.test(r)) return ["partitura", "Obras y estudios"];
  if (/\([a-z][^)]*\)\.pdf$/.test(n)) return ["partitura", "Obras y estudios"]; // "Tema (Artista).pdf"
  if (/ejercicio|hanon|czerny|escalas|tecnica/.test(r)) return ["libro", "Técnica y ejercicios"];
  if (/melodia|entonacion|lectura|ritmo/.test(r)) return ["libro", "Oído, lectura y ritmo"];
  if (/metodo|method|lecciones|cartilla|escuela/.test(r)) return ["libro", "Métodos"];
  if (/desde cero|kit material|curso|acordes|cifrado|compilado|ciclo basico/.test(r)) return ["libro", "Apuntes de cursos"];
  if (/libro|teoria|armonia/.test(r)) return ["libro", "Teoría y armonía"];
  return ["libro", "Otros"];
}

// ---------------- Vista (la usan Libros y Partituras) ----------------
function bibSeccionHTML(tipo) {
  const nombreTipo = tipo === "libro" ? "libros" : "partituras";
  const titulo = tipo === "libro" ? "Tu biblioteca" : "Tus partituras";
  const input = `<input type="file" id="bibDir" webkitdirectory multiple hidden>`;
  if (BIB.lista === null) return `<div id="bibSec" data-tipo="${tipo}"></div>`;
  if (!BIB.lista.length) return `<div id="bibSec" data-tipo="${tipo}"><h2 style="margin-top:36px">${titulo}</h2>
    <div class="card soft bib-vacia"><p style="margin:0 0 12px">Conectá la carpeta donde guardás tus ${nombreTipo} y la app los ordena por instrumento y tipo. Los abre desde tu compu: no se suben a internet.</p>
    ${bibPuede() ? `<button class="btn primary" id="bibConectar">${ic("subir", 16)}${BIB.escaneando ? "Leyendo la carpeta…" : "Conectar carpeta"}</button>${input}` : `<p class="small muted" style="margin:0">Esto se hace desde la compu, con Chrome o Edge.</p>`}</div></div>`;
  const vistos = new Set();
  const todos = BIB.lista.map(bibInfo).filter(x => { const k = bibNorm(x.titulo + "|" + x.autor + "|" + x.ext); if (x.tipo !== tipo || vistos.has(k)) return false; vistos.add(k); return true; });
  const insts = [...new Set(todos.map(x => x.inst))].sort((a, b) => Object.keys(BIB_INST).indexOf(a) - Object.keys(BIB_INST).indexOf(b));
  const q = bibNorm(BIB.q[tipo]).trim();
  const res = todos.filter(x => (!BIB.inst[tipo] || x.inst === BIB.inst[tipo]) && (!q || bibNorm(x.titulo + " " + x.autor + " " + x.sobre).includes(q)));
  const grupos = BIB_GRUPOS[tipo].map(g => ({ g, items: res.filter(x => x.grupo === g).sort((a, b) => a.titulo.localeCompare(b.titulo, "es", { numeric: true })) })).filter(x => x.items.length);
  return `<div id="bibSec" data-tipo="${tipo}">
  <div class="row bib-cab"><h2 style="margin:0" class="grow">${titulo} <span class="n muted">${todos.length}</span></h2>
    ${bibPuede() ? `<button class="btn sm ghost" id="bibActualizar" title="Volver a leer la carpeta">${ic("repetir", 14)}${BIB.escaneando ? "Leyendo…" : "Actualizar"}</button><button class="btn sm ghost" id="bibConectar">${ic("subir", 14)}Cambiar carpeta</button>${input}` : ""}</div>
  <p class="small muted" style="margin:4px 0 12px">De la carpeta ${esc(BIB.nombre)}. ${tipo === "partitura" ? "Los MusicXML y MIDI se tocan y se explican; los PDF se abren para leer." : "Tocá uno para leerlo; los que tienen resumen en la app abren su ficha."}</p>
  <div class="sp-rep-filtros"><div class="ac-txt rf-buscar"><span class="muted">${ic("buscar", 16)}</span><input id="bibQ" placeholder="Buscar por título, autor o tema" value="${esc(BIB.q[tipo])}" autocomplete="off"></div>
    ${insts.length > 1 ? `<div class="pills" id="bibInst"><button data-i="" class="${!BIB.inst[tipo] ? "on" : ""}">Todos</button>${insts.map(i => `<button data-i="${i}" class="${BIB.inst[tipo] === i ? "on" : ""}">${BIB_INST[i]}</button>`).join("")}</div>` : ""}</div>
  ${grupos.map(({ g, items }) => { const cerrado = BIB.cerrados.has(tipo + g) && !q; return `
    <div class="sec-head ${cerrado ? "cerrado" : ""}" data-bibg="${esc(tipo + g)}">${ic("chevron")}${esc(g)} <span class="n">${items.length}</span></div>
    <div class="list" ${cerrado ? `style="display:none"` : ""}>${items.map(x => `
      <button class="lrow lrow-btn bib-fila" data-bib="${x.id}">
        <span class="bib-ic">${ic(x.ext === "pdf" ? (tipo === "libro" ? "libros" : "partituras") : "play", 18)}</span>
        <span class="grow"><b>${esc(x.titulo)}</b><small class="muted">${esc([x.autor, BIB_INST[x.inst], x.ext !== "pdf" ? x.ext.toUpperCase() : ""].filter(Boolean).join(" · "))}</small>${x.sobre ? `<small class="bib-sobre">${esc(x.sobre)}</small>` : ""}</span>
        ${x.libro ? `<span class="chip">Con resumen</span>` : ""}${ic("siguiente", 16)}
      </button>`).join("")}</div>`; }).join("") || `<div class="muted small" style="padding:12px 4px">No hay ${nombreTipo} con ese nombre.</div>`}
  </div>`;
}
function bibEnlazar(tipo) {
  const sec = document.getElementById("bibSec"); if (!sec) return;
  if (BIB.lista === null) { bibCargar().then(() => { if (document.getElementById("bibSec")?.dataset.tipo === tipo) render(); }); return; }
  $("#bibConectar") && ($("#bibConectar").onclick = bibConectar);
  $("#bibActualizar") && ($("#bibActualizar").onclick = () => BIB.raiz ? bibEscanear() : bibConectar());
  $("#bibDir") && ($("#bibDir").onchange = e => e.target.files.length && bibDesdeInput(e.target.files));
  const q = $("#bibQ");
  if (q) q.oninput = () => { BIB.q[tipo] = q.value; const pos = q.selectionStart; render(); const q2 = $("#bibQ"); q2?.focus(); q2?.setSelectionRange(pos, pos); };
  sec.querySelectorAll("#bibInst [data-i]").forEach(b => b.onclick = () => { BIB.inst[tipo] = b.dataset.i; render(); });
  sec.querySelectorAll("[data-bibg]").forEach(h => h.onclick = () => {
    const k = h.dataset.bibg; BIB.cerrados.has(k) ? BIB.cerrados.delete(k) : BIB.cerrados.add(k);
    h.classList.toggle("cerrado"); h.nextElementSibling.style.display = h.classList.contains("cerrado") ? "none" : "";
  });
  sec.querySelectorAll("[data-bib]").forEach(b => b.onclick = () => bibAbrir(b.dataset.bib, b));
}
async function bibAbrir(id, boton) {
  const x = BIB.lista.map(bibInfo).find(y => y.id === id); if (!x) return;
  boton?.classList.add("cargando");
  try {
    if (x.tipo === "partitura") { await abrirArchivo(await bibArchivo(x)); window.scrollTo(0, 0); return; }
    if (x.libro) { // libro con resumen: abre su ficha y le vincula el PDF si no lo tenía
      const l = libroPorId(x.libro);
      if (!estLibro(l.id).pdfNombre) await vincularPDF(l, await bibArchivo(x));
      L.libro = l.id; L.cap = null; window.scrollTo(0, 0); render(); return;
    }
    BIB.virtuales[x.id] = { id: x.id, titulo: x.titulo, autor: x.autor || "", partes: [], paginas: "pdf", leer: async () => (await bibArchivo(x)).arrayBuffer() };
    await abrirLector(BIB.virtuales[x.id], null);
  } catch (e) { toast(e.message || String(e)); }
  boton?.classList.remove("cargando");
}
