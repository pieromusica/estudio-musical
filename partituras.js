// =====================================================================
//  Partituras y MIDI: lector de .mid / .musicxml / .mxl, reproductor y
//  explicación gráfica (teclado, diapasón de guitarra/bajo, piano roll,
//  nombre y función de los acordes).
//  La partitura se dibuja con OpenSheetMusicDisplay (lib/, licencia BSD).
// =====================================================================

const P = {
  pieza: null, fuente: null, osmd: null, pasos: [], pasoIdx: 0,
  tocando: false, pos: 0, vel: 1, t0: 0, p0: 0, sig: 0, int: null, raf: null,
  escuchar: "ambas", vista: "piano", panel: "partitura", loop: null, anchor: 3, ultimoSonando: "",
  espera: false, yoToco: "derecha", req: null, pulsadas: new Set(), esperando: false, aciertos: 0, errores: 0,
};
// Ortografía según la tonalidad: sostenidos en tonalidades con sostenidos (y Do), bemoles en las de bemoles
const LAT_S = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const LAT_B = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Sol♭", "Sol", "La♭", "La", "Si♭", "Si"];
const EN_S = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const EN_B = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const conSostenidos = () => { const t = P.pieza?.tonalidad; if (!t) return true; const mayor = t.menor ? (t.pc + 3) % 12 : t.pc; return [0, 7, 2, 9, 4, 11, 6].includes(mayor); };
const LAT = new Proxy([], { get: (_, k) => (conSostenidos() ? LAT_S : LAT_B)[k] });
const EN = new Proxy([], { get: (_, k) => (conSostenidos() ? EN_S : EN_B)[k] });
const nombreNota = m => `${LAT[m % 12]}${Math.floor(m / 12) - 1}`;
const COLOR = { R: "#2f3f9e", L: "#e08a2e" };

// ---------------- Carga de la librería de partituras (solo cuando hace falta) ----------------
let osmdLista = null;
function cargarOSMD() {
  if (window.opensheetmusicdisplay) return Promise.resolve();
  return osmdLista ||= new Promise((ok, mal) => {
    const s = document.createElement("script"); s.src = "lib/opensheetmusicdisplay.min.js";
    s.onload = ok; s.onerror = () => mal(new Error("No se pudo cargar el lector de partituras")); document.head.appendChild(s);
  });
}

// ---------------- MIDI ----------------
function leerMIDI(buf, titulo) {
  const d = new DataView(buf); let p = 0;
  const str = n => { let s = ""; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(p + i)); p += n; return s; };
  const vlq = () => { let v = 0, b; do { b = d.getUint8(p++); v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
  if (str(4) !== "MThd") throw new Error("El archivo no parece un MIDI.");
  const hl = d.getUint32(p); p += 4;
  const nt = d.getUint16(p + 2), div = d.getUint16(p + 4); p += hl;
  if (div & 0x8000) throw new Error("Este MIDI usa tiempo SMPTE, que todavía no está soportado.");
  const tempos = [[0, 500000]]; let compas = [4, 4]; const pistas = [];
  for (let k = 0; k < nt && p < d.byteLength; k++) {
    const id = str(4), len = d.getUint32(p); p += 4; const fin = p + len;
    if (id !== "MTrk") { p = fin; continue; }
    let tick = 0, run = 0, nombre = ""; const on = {}, notas = [];
    while (p < fin) {
      tick += vlq();
      let st = d.getUint8(p);
      if (st < 0x80) st = run; else { p++; if (st < 0xf0) run = st; }
      const ty = st & 0xf0, ch = st & 0x0f;
      if (st === 0xff) {
        const mt = d.getUint8(p++), l = vlq();
        if (mt === 0x51) tempos.push([tick, (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2)]);
        if (mt === 0x58 && tick === 0) compas = [d.getUint8(p), 2 ** d.getUint8(p + 1)];
        if (mt === 0x03) nombre = new TextDecoder().decode(new Uint8Array(buf, p, l));
        p += l;
      } else if (st === 0xf0 || st === 0xf7) { p += vlq(); }
      else if (ty === 0x90 || ty === 0x80) {
        const n = d.getUint8(p), v = d.getUint8(p + 1); p += 2; const key = ch * 128 + n;
        if (ty === 0x90 && v > 0) (on[key] ||= []).push([tick, v]);
        else if (on[key]?.length) { const [t0, vel] = on[key].shift(); notas.push({ tk: t0, dk: tick - t0, midi: n, vel, ch }); }
      } else if (ty === 0xc0 || ty === 0xd0) p += 1; else p += 2;
    }
    p = fin; pistas.push({ nombre, notas: notas.filter(n => n.ch !== 9) }); // canal 10 = batería
  }
  tempos.sort((a, b) => a[0] - b[0]);
  const seg = tk => { let s = 0, ult = 0, us = 500000; for (const [t, v] of tempos) { if (t >= tk) break; s += (t - ult) * us / div / 1e6; ult = t; us = v; } return s + (tk - ult) * us / div / 1e6; };
  const conNotas = pistas.filter(t => t.notas.length);
  if (!conNotas.length) throw new Error("El MIDI no tiene notas.");
  const porPistas = conNotas.length === 2;
  const tpc = div * 4 * compas[0] / compas[1];
  const notas = [];
  conNotas.forEach((t, i) => t.notas.forEach(n => notas.push({
    t: seg(n.tk), d: Math.max(0.05, seg(n.tk + n.dk) - seg(n.tk)), midi: n.midi, vel: n.vel / 127,
    mano: porPistas ? (i === 0 ? "R" : "L") : (n.midi >= 60 ? "R" : "L"), compas: Math.floor(n.tk / tpc) + 1,
  })));
  notas.sort((a, b) => a.t - b.t || a.midi - b.midi);
  const maxTk = Math.max(...conNotas.flatMap(t => t.notas.map(n => n.tk + n.dk)));
  const compases = []; for (let tk = 0; tk <= maxTk; tk += tpc) compases.push(seg(tk));
  return armarPieza({ titulo, tipo: "midi", bpm: Math.round(60e6 / tempos.filter(t => t[0] === 0).pop()[1]), notas, compases, compas,
    nota: porPistas ? "Pista 1 = mano derecha, pista 2 = mano izquierda." : "Las manos se separaron por registro (desde el Do central hacia arriba = derecha)." });
}

function armarPieza(x) {
  x.duracion = Math.max(...x.notas.map(n => n.t + n.d));
  if (!x.pasos) { const ts = [...new Set(x.notas.map(n => Math.round(n.t * 100) / 100))]; x.pasos = ts.map(t => ({ t })); }
  // Anacrusa: si el primer compás es claramente más corto, la numeración empieza después
  const c = x.compases; x.off = c.length > 2 && (c[1] - c[0]) < (c[2] - c[1]) * 0.9 ? 1 : 0;
  x.lo = Math.min(...x.notas.map(n => n.midi)); x.hi = Math.max(...x.notas.map(n => n.midi));
  if (x.tonalidad && x.tonalidad.menor === null) {
    const e = estimarTonalidad(x.notas), rel = (x.tonalidad.pc + 9) % 12;
    x.tonalidad = e.pc === rel ? { pc: rel, menor: true } : { pc: x.tonalidad.pc, menor: false };
  }
  x.tonalidadLeida = !!x.tonalidad;
  x.tonalidad ||= estimarTonalidad(x.notas);
  x.manos = new Set(x.notas.map(n => n.mano)).size;
  return x;
}

// ---------------- MusicXML (con OSMD) ----------------
async function dibujarPartitura(contenedor) {
  await cargarOSMD();
  const O = window.opensheetmusicdisplay;
  contenedor.innerHTML = "";
  const osmd = new O.OpenSheetMusicDisplay(contenedor, {
    autoResize: false, backend: "svg", drawTitle: false, drawSubtitle: false, drawComposer: false, drawCredits: false, drawPartNames: false,
    followCursor: true, cursorsOptions: [{ type: 0, color: "#2f3f9e", alpha: 0.3, follow: true }],
  });
  await osmd.load(P.fuente);
  osmd.zoom = contenedor.clientWidth < 600 ? 0.6 : 0.9;
  osmd.render();
  osmd.cursor.show();
  P.osmd = osmd;
  return osmd;
}
function extraerDeOSMD(osmd, titulo) {
  const sheet = osmd.Sheet;
  const bpm = sheet.DefaultStartTempoInBpm || sheet.SourceMeasures[0]?.TempoInBPM || 90;
  const q = 4 * 60 / bpm; // segundos por redonda
  const c = osmd.cursor; c.reset(); const it = c.iterator;
  const notas = [], pasos = [], compases = [];
  let guard = 0;
  while (!it.EndReached && guard++ < 20000) {
    const t = it.currentTimeStamp.RealValue * q; const mi = it.CurrentMeasureIndex;
    pasos.push({ t, compas: mi + 1 });
    if (compases[mi] === undefined) compases[mi] = t;
    for (const ve of it.CurrentVoiceEntries) for (const n of ve.Notes) {
      if (n.isRest() || !n.Pitch) continue;
      if (n.NoteTie && n.NoteTie.StartNote !== n) continue;
      const len = n.NoteTie ? n.NoteTie.Duration.RealValue : n.Length.RealValue;
      const staff = ve.ParentSourceStaffEntry.ParentStaff.idInMusicSheet;
      notas.push({ t, d: Math.max(0.05, len * q), midi: n.halfTone + 12, vel: 0.7, mano: staff === 0 ? "R" : "L", compas: mi + 1 });
    }
    it.moveToNext();
  }
  c.reset();
  for (let i = 0; i < compases.length; i++) if (compases[i] === undefined) compases[i] = compases[i - 1] ?? 0;
  notas.sort((a, b) => a.t - b.t || a.midi - b.midi);
  if (!notas.length) throw new Error("No encontré notas en la partitura.");
  return armarPieza({ titulo: sheet.TitleString || titulo, tipo: "xml", tonalidad: tonalidadXML(sheet), bpm: Math.round(bpm), notas, pasos, compases,
    nota: sheet.Staves.length > 1 ? "Pentagrama de arriba = mano derecha, el de abajo = mano izquierda." : "" });
}

function tonalidadXML(sheet) {
  let fifths = null, menor = false;
  if (typeof P.fuente === "string" && !P.fuente.startsWith("PK")) {
    const f = P.fuente.match(/<fifths>\s*(-?\d+)\s*<\/fifths>/); const m = P.fuente.match(/<mode>\s*(\w+)\s*<\/mode>/);
    if (f) { fifths = +f[1]; menor = m ? m[1] === "minor" : null; }
  }
  if (fifths === null) {
    try { const ins = sheet.SourceMeasures[0].FirstInstructionsStaffEntries[0].Instructions.find(i => i.Key !== undefined || i.keyType !== undefined);
      if (ins) { fifths = ins.Key ?? ins.keyType; menor = ins.Mode === 1 || String(ins.Mode).toLowerCase() === "minor"; } } catch (e) {}
  }
  if (fifths === null) return null;
  const pcMayor = ((fifths * 7) % 12 + 12) % 12;
  return { pc: menor ? (pcMayor + 9) % 12 : pcMayor, menor };
} // menor === null: la armadura no dice el modo, se decide con las notas

// .mxl es un zip: OSMD lo abre si le pasamos el contenido como texto binario
function bufferABinario(buf) {
  const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return s;
}

async function abrirArchivo(file) {
  pPausa();
  const ext = file.name.toLowerCase().split(".").pop();
  const titulo = file.name.replace(/\.[^.]+$/, "");
  try {
    if (ext === "mid" || ext === "midi") {
      P.fuente = null; P.osmd = null; P.pieza = leerMIDI(await file.arrayBuffer(), titulo); P.panel = "cascada";
    } else if (ext === "mxl") {
      P.fuente = bufferABinario(await file.arrayBuffer()); P.pieza = null; P.panel = "partitura";
    } else if (ext === "musicxml" || ext === "xml") {
      P.fuente = await file.text(); P.pieza = null; P.panel = "partitura";
    } else if (ext === "pdf") {
      P.pdf = { buf: await file.arrayBuffer(), nombre: titulo, pag: 1, zoom: 1, doc: null }; P.panel = "pdf";
      tab = "partituras"; render(); return;
    } else if (["png", "jpg", "jpeg", "heic", "webp"].includes(ext)) {
      throw new Error("Las fotos de partituras todavía no se leen. Pasala a PDF o, mejor, a MusicXML con MuseScore (Archivo → Importar PDF).");
    } else throw new Error("Formato no reconocido. Usá .mid, .musicxml, .xml o .mxl.");
    P.tituloArchivo = titulo; P.pos = 0; P.loop = null; P.pasoIdx = 0;
    if (P.pdf && P.panel !== "roll") P.panel = "partitura";
    render();
  } catch (e) { avisar("No pude abrir el archivo", String(e.message || e)); }
}
async function cargarEjemplo() {
  pPausa();
  const r = await fetch("ejemplos/estudio-en-do.musicxml");
  P.fuente = await r.text(); P.pieza = null; P.panel = "partitura"; P.tituloArchivo = "Estudio en Do"; P.pos = 0; P.loop = null; P.pasoIdx = 0;
  render();
}
// Desde Bocetos: la progresión se convierte en una pieza para ver y escuchar
function piezaDesdeProgresion(titulo, acordes, bpm, pulsos, tonalidad) {
  const dur = 60 / bpm * pulsos; const notas = [];
  acordes.forEach((a, i) => Sonido.midisDeAcorde(a).forEach((m, k) => notas.push({ t: i * dur, d: dur * 0.95, midi: m, vel: 0.6, mano: k === 0 ? "L" : "R", compas: i + 1 })));
  P.fuente = null; P.osmd = null; P.panel = "cascada"; P.pos = 0; P.loop = null; P.pasoIdx = 0;
  const tA = tonalidad && Sonido.parseAcorde(tonalidad);
  P.pieza = armarPieza({ titulo: titulo || "Boceto", tipo: "boceto", bpm, tonalidad: tA ? { pc: tA.pc, menor: /^m(?!aj)/.test(tA.tipo) } : null, notas, compases: acordes.map((_, i) => i * dur), nota: "Bajo = mano izquierda, acorde = mano derecha." });
}

// ---------------- Visor de PDF (pdf.js, licencia Apache 2.0) ----------------
let pdfjsLib = null;
async function cargarPDFJS() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import(new URL("lib/pdf.min.mjs", location.href).href);
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("lib/pdf.worker.min.mjs", location.href).href;
  return pdfjsLib;
}
let pdfTarea = null;
async function dibujarPDF() {
  const cont = document.getElementById("pdfPag"); if (!cont || !P.pdf) return;
  try {
    if (!P.pdf.doc) { const lib = await cargarPDFJS(); P.pdf.doc = await lib.getDocument({ data: P.pdf.buf.slice(0) }).promise; }
    const total = P.pdf.doc.numPages; P.pdf.pag = Math.max(1, Math.min(total, P.pdf.pag));
    const page = await P.pdf.doc.getPage(P.pdf.pag);
    const dpr = window.devicePixelRatio || 1; const base = page.getViewport({ scale: 1 });
    const ancho = Math.min(cont.clientWidth, 1100) * P.pdf.zoom; const vp = page.getViewport({ scale: ancho / base.width * dpr });
    let cv = cont.querySelector("canvas"); if (!cv) { cont.innerHTML = ""; cv = document.createElement("canvas"); cont.appendChild(cv); }
    cv.width = vp.width; cv.height = vp.height; cv.style.width = `${vp.width / dpr}px`;
    pdfTarea?.cancel?.(); pdfTarea = page.render({ canvas: cv, viewport: vp });
    await pdfTarea.promise.catch(() => {});
    const lbl = document.getElementById("pdfNum"); if (lbl) lbl.textContent = `Página ${P.pdf.pag} de ${total}`;
  } catch (e) { cont.innerHTML = `<div class="notice">No pude abrir el PDF: ${esc(e.message || e)}</div>`; }
}
function pdfPagina(d) { if (!P.pdf?.doc) return; const n = P.pdf.pag + d; if (n < 1 || n > P.pdf.doc.numPages) return; P.pdf.pag = n; dibujarPDF(); }
// Pedales de pasar página (Bluetooth) mandan flechas, Re Pág / Av Pág o espacio
document.addEventListener("keydown", e => {
  if (tab !== "partituras" || !P.pdf || P.panel !== "pdf" || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
  if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) { e.preventDefault(); pdfPagina(1); }
  if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); pdfPagina(-1); }
});

// ---------------- Armonía: tonalidad y acordes ----------------
const MAYOR = [0, 2, 4, 5, 7, 9, 11];
function estimarTonalidad(notas) {
  const h = new Array(12).fill(0); notas.forEach(n => h[n.midi % 12] += n.d);
  let mejor = { s: -1, pc: 0 };
  for (let k = 0; k < 12; k++) { const s = MAYOR.reduce((a, i) => a + h[(k + i) % 12], 0) + h[k] * 0.6 + h[(k + 7) % 12] * 0.3; if (s > mejor.s) mejor = { s, pc: k }; }
  const rel = (mejor.pc + 9) % 12; const menor = h[rel] > h[mejor.pc] * 1.15;
  const ultima = notas.length ? notas.filter(n => n.t >= notas[notas.length - 1].t - 0.01).reduce((a, b) => a.midi < b.midi ? a : b).midi % 12 : null;
  const esMenor = ultima === rel ? true : ultima === mejor.pc ? false : menor;
  return { pc: esMenor ? rel : mejor.pc, menor: esMenor };
}
const PLANTILLAS = ["maj7", "7", "m7", "m7b5", "dim7", "mMaj7", "6", "m6", "7sus4", "M", "m", "dim", "aum", "sus4", "sus2", "add9", "9", "maj9", "m9"];
const SUFIJO = { M: "", m: "m", dim: "°", aum: "+", sus2: "sus2", sus4: "sus4", maj7: "maj7", "7": "7", m7: "m7", m7b5: "m7♭5", dim7: "°7", mMaj7: "m(maj7)", "7sus4": "7sus4", "6": "6", m6: "m6", add9: "add9", "9": "9", maj9: "maj9", m9: "m9" };
const EXPLICA = {
  M: "Tríada mayor: fundamental, 3ª mayor y 5ª justa.", m: "Tríada menor: fundamental, 3ª menor y 5ª justa.",
  dim: "Tríada disminuida: 3ª menor y 5ª disminuida. Tensión que quiere resolver.", aum: "Tríada aumentada: dos 3as mayores apiladas.",
  maj7: "Mayor con 7ª mayor: color suave y abierto (1 – 3 – 5 – 7).", "7": "Dominante: 3ª mayor y 7ª menor. El tritono entre ellas empuja a resolver una 5ª abajo.",
  m7: "Menor con 7ª menor (1 – ♭3 – 5 – ♭7). Típico ii en un ii-V-I.", m7b5: "Semidisminuido (1 – ♭3 – ♭5 – ♭7). Es el ii del ii-V-i menor.",
  dim7: "Disminuido 7: todo 3as menores. Funciona como dominante sin fundamental.", sus4: "Suspendido: la 4ª reemplaza a la 3ª, queda sin definir mayor o menor.",
  sus2: "Suspendido 2: la 2ª reemplaza a la 3ª.", "6": "Mayor con 6ª agregada.", m6: "Menor con 6ª mayor, sonido dórico.", "7sus4": "Dominante suspendido: 7ª menor con 4ª en lugar de 3ª.",
  mMaj7: "Menor con 7ª mayor: sonido de suspenso.", add9: "Mayor con 9ª agregada, sin 7ª.", "9": "Dominante con 9ª.", maj9: "Maj7 con 9ª.", m9: "m7 con 9ª.",
};
function nombrarAcorde(midis, ton) {
  if (midis.length < 2) return null;
  const pcs = [...new Set(midis.map(m => m % 12))]; const bajo = Math.min(...midis) % 12;
  if (pcs.length < 3) {
    if (pcs.length === 2) { const iv = (pcs[1] - pcs[0] + 12) % 12; return { intervalo: true, texto: `Intervalo de ${["unísono","2ª m","2ª M","3ª m","3ª M","4ª J","tritono","5ª J","6ª m","6ª M","7ª m","7ª M"][iv]}` }; }
    return null;
  }
  let mejor = null;
  for (const r of pcs) {
    const rel = new Set(pcs.map(p => (p - r + 12) % 12));
    for (const tipo of PLANTILLAS) {
      const pl = Sonido.ACORDES[tipo].map(i => i % 12); const plSet = new Set(pl);
      const exacto = plSet.size === rel.size && [...rel].every(x => plSet.has(x));
      const contiene = !exacto && pl.length >= 3 && [...plSet].every(x => rel.has(x));
      if (!exacto && !contiene) continue;
      const puntos = (exacto ? 100 : plSet.size * 10) + (r === bajo ? 5 : 0) + (pl.length > 3 ? 1 : 0);
      if (!mejor || puntos > mejor.puntos) mejor = { raiz: r, tipo, puntos, exacto };
    }
  }
  if (!mejor && pcs.length >= 3) {
    // Acorde incompleto: falta la 5ª o la 3ª
    for (const r of pcs) {
      const rel = new Set(pcs.map(p => (p - r + 12) % 12));
      for (const tipo of ["maj7", "7", "m7", "M", "m"]) {
        const pl = new Set(Sonido.ACORDES[tipo].map(i => i % 12));
        if (![...rel].every(x => pl.has(x)) || pl.size - rel.size !== 1) continue;
        const falta = [...pl].find(x => !rel.has(x));
        if (falta !== 7 && falta !== 3 && falta !== 4) continue;
        const puntos = (r === bajo ? 5 : 0) + (falta === 7 ? 2 : 0) + pl.size;
        if (!mejor || puntos > mejor.puntos) mejor = { raiz: r, tipo, puntos, falta: falta === 7 ? "5ª" : "3ª" };
      }
    }
  }
  if (!mejor) return null;
  // El disminuido 7 es simétrico: elegimos como raíz la sensible de la tónica o de la dominante
  if (mejor.tipo === "dim7" && ton) {
    const cands = [0, 3, 6, 9].map(i => (mejor.raiz + i) % 12);
    const r = cands.find(c => (c + 1) % 12 === ton.pc) ?? cands.find(c => (c + 1) % 12 === (ton.pc + 7) % 12);
    if (r !== undefined) mejor.raiz = r;
  }
  const nombre = EN[mejor.raiz] + SUFIJO[mejor.tipo] + (bajo !== mejor.raiz ? "/" + EN[bajo] : "");
  return { ...mejor, nombre, bajo };
}
function gradoEn(ac, ton) {
  if (!ac || ac.intervalo) return "";
  const st = (ac.raiz - ton.pc + 12) % 12;
  const R = ["I", "♭II", "II", "♭III", "III", "IV", "♯IV", "V", "♭VI", "VI", "♭VII", "VII"][st];
  const menorQ = /^(m|dim)/.test(ac.tipo) && !/^maj/.test(ac.tipo) || ac.tipo === "m7b5";
  let g = menorQ ? R.toLowerCase() : R;
  if (ac.tipo === "m7b5") g += "ø"; else if (/dim/.test(ac.tipo)) g += "°";
  const funciones = ton.menor
    ? { 0: "tónica", 2: "subdominante (ii)", 3: "relativo mayor", 5: "subdominante", 7: "dominante", 8: "subdominante", 10: "subtónica" }
    : { 0: "tónica", 2: "subdominante (ii)", 4: "tónica (iii)", 5: "subdominante", 7: "dominante", 9: "tónica relativa (vi)", 11: "dominante (vii)" };
  let f = funciones[st] || "fuera de la tonalidad";
  if (/^(7|9|7sus4)$/.test(ac.tipo) && st !== 7) f = `dominante secundario: resuelve en ${LAT[(ac.raiz + 5) % 12]}`;
  if (ac.tipo === "dim7") f = st === 11 ? "dominante (sensible de la tónica)" : `disminuido de paso: tiende a ${LAT[(ac.raiz + 1) % 12]}`;
  return `${g} · ${f}`;
}

// ---------------- Reproducción ----------------
const audible = n => (!P.espera || !manoMia(n.mano)) && (P.escuchar === "ambas" || (P.escuchar === "derecha" ? n.mano === "R" : n.mano === "L"));

// ---------------- Modo práctica: la app espera a que toques ----------------
function reqNotas(i) { const t = P.pieza.pasos[i]?.t; if (t === undefined) return []; return P.pieza.notas.filter(n => Math.abs(n.t - t) < 0.011 && manoMia(n.mano)); }
function siguienteReq(desde) { const ps = P.pieza.pasos; for (let i = 0; i < ps.length; i++) if (ps[i].t >= desde - 0.005 && reqNotas(i).length) return i; return null; }
function reqCumplido() { if (P.req === null) return true; return reqNotas(P.req).every(n => P.pulsadas.has(n.midi) || MIDI_IN.activas.has(n.midi)); }
function controlarEspera() {
  if (!P.espera || P.req === null) return;
  const t = P.pieza.pasos[P.req].t;
  if (P.pos + 0.001 < t) return;
  if (reqCumplido()) {
    P.pulsadas.clear(); const sig = siguienteReq(t + 0.012);
    if (P.esperando) { P.esperando = false; P.p0 = t; P.t0 = Sonido.ac().currentTime; P.sig = P.pieza.notas.findIndex(n => n.t >= t - 0.005); if (P.sig < 0) P.sig = P.pieza.notas.length; }
    P.req = sig;
  } else { P.esperando = true; P.pos = t; P.p0 = t; P.t0 = Sonido.ac().currentTime; }
}
MIDI_IN.oyentes.add((tipo, midi) => {
  if (!P.pieza) return;
  if (tipo === "on" && P.espera && P.req !== null) {
    const ok = reqNotas(P.req).some(n => n.midi === midi);
    if (ok) { P.pulsadas.add(midi); P.aciertos++; } else { P.errores++; const a = MIDI_IN.activas.get(midi); if (a) a.mal = true; }
    const sc = document.getElementById("pScoreTxt"); if (sc) sc.textContent = `Aciertos ${P.aciertos} · Errores ${P.errores}`;
  }
  if (!P.tocando) { P.ultimoSonando = "x"; dibujarTodo(); } else dibujarInstrumento(sonandoEn(P.pos));
});
function posAhora() { return P.tocando ? P.p0 + (Sonido.ac().currentTime - P.t0) * P.vel : P.pos; }
function finActual() { return P.loop ? P.pieza.compases[P.loop[1]] ?? P.pieza.duracion : P.pieza.duracion; }
function pPlay() {
  if (!P.pieza) return;
  if (P.pos >= finActual() - 0.01) irAPos(P.loop ? P.pieza.compases[P.loop[0] - 1] : 0);
  const ac = Sonido.ac(); P.tocando = true; P.t0 = ac.currentTime + 0.06; P.p0 = P.pos;
  P.req = P.espera ? siguienteReq(P.pos) : null; P.pulsadas.clear(); P.esperando = false;
  P.sig = P.pieza.notas.findIndex(n => n.t >= P.pos - 0.001); if (P.sig < 0) P.sig = P.pieza.notas.length;
  clearInterval(P.int); P.int = setInterval(programar, 40); programar();
  cancelAnimationFrame(P.raf); P.raf = requestAnimationFrame(cuadro);
  botonPlay();
}
function pPausa() {
  if (!P.tocando) return;
  P.pos = posAhora(); P.tocando = false; clearInterval(P.int); cancelAnimationFrame(P.raf); botonPlay(); dibujarTodo();
}
function pStop() { pPausa(); irAPos(P.loop ? P.pieza.compases[P.loop[0] - 1] : 0); }
function programar() {
  const ahora = posAhora(); let hasta = ahora + 0.25 * P.vel; const fin = finActual(); const ns = P.pieza.notas;
  if (P.espera && P.req !== null) hasta = Math.min(hasta, P.pieza.pasos[P.req].t + (P.esperando || !reqCumplido() ? -0.0001 : 0.25));
  while (P.sig < ns.length && ns[P.sig].t < Math.min(hasta, fin)) {
    const n = ns[P.sig++];
    if (audible(n)) Sonido.nota(n.midi, P.t0 + (n.t - P.p0) / P.vel, Math.max(0.1, Math.min(n.d, fin - n.t) / P.vel * 0.95), 0.12 + 0.22 * n.vel, null, timbreDe(n.midi));
  }
  if (ahora >= fin) {
    if (P.loop) { P.tocando = false; clearInterval(P.int); irAPos(P.pieza.compases[P.loop[0] - 1]); pPlay(); }
    else { P.tocando = false; clearInterval(P.int); P.pos = fin; botonPlay(); }
  }
}
function cuadro() {
  if (!P.tocando || !document.getElementById("pInst")) return;
  P.pos = posAhora(); controlarEspera();
  sincronizarCursor();
  dibujarTodo();
  P.raf = requestAnimationFrame(cuadro);
}
function sincronizarCursor() {
  const ps = P.pieza.pasos;
  while (P.pasoIdx + 1 < ps.length && ps[P.pasoIdx + 1].t <= P.pos + 0.02) { P.pasoIdx++; if (P.osmd && P.pieza.tipo === "xml") P.osmd.cursor.next(); }
}
function irAPos(t) {
  const estaba = P.tocando; if (estaba) { P.tocando = false; clearInterval(P.int); cancelAnimationFrame(P.raf); }
  P.pos = Math.max(0, t);
  const ps = P.pieza.pasos; let i = 0; while (i + 1 < ps.length && ps[i + 1].t <= P.pos + 0.02) i++;
  P.pasoIdx = i;
  if (P.osmd && P.pieza.tipo === "xml") { P.osmd.cursor.reset(); for (let k = 0; k < i; k++) P.osmd.cursor.next(); }
  if (estaba) pPlay(); else dibujarTodo();
}
function paso(dir) {
  pPausa(); const ps = P.pieza.pasos;
  let i = P.pasoIdx + dir; if (dir > 0 && P.pos < ps[0].t) i = 0; i = Math.max(0, Math.min(ps.length - 1, i));
  irAPos(ps[i].t + 0.001);
  // Hace sonar lo que empieza en ese paso
  const t = ps[i].t; P.pieza.notas.filter(n => Math.abs(n.t - t) < 0.011 && audible(n)).forEach(n => Sonido.nota(n.midi, Sonido.ac().currentTime + 0.02, Math.min(n.d, 1.5), 0.3, null, timbreDe(n.midi)));
}
function sonandoEn(pos) { return P.pieza.notas.filter(n => n.t <= pos + 0.005 && n.t + n.d > pos + 0.005); }
function compasEn(pos) { const c = P.pieza.compases; let i = 0; while (i + 1 < c.length && c[i + 1] <= pos + 0.001) i++; return i + 1; }

// ---------------- Dibujo ----------------
function dibujarTodo() {
  if (!P.pieza || !document.getElementById("pInst")) return;
  const s = sonandoEn(P.pos);
  const firma = s.map(n => n.midi + n.mano).join(",") + "|" + [...MIDI_IN.activas.keys()].join(",");
  if (firma !== P.ultimoSonando || !P.tocando) { P.ultimoSonando = firma; dibujarInstrumento(s); dibujarInfo(s); }
  const cEl = document.getElementById("pCompas"); if (cEl) { const n = compasEn(P.pos) - P.pieza.off; cEl.textContent = n < 1 ? "Anacrusa" : `Compás ${n} de ${P.pieza.compases.length - P.pieza.off}`; }
  const bar = document.getElementById("pProg"); if (bar) bar.style.width = `${100 * P.pos / P.pieza.duracion}%`;
  if (P.panel === "roll") dibujarRoll();
}
function dibujarInfo(s) {
  const el = document.getElementById("pInfo"); if (!el) return;
  const der = s.filter(n => n.mano === "R").map(n => nombreNota(n.midi)), izq = s.filter(n => n.mano === "L").map(n => nombreNota(n.midi));
  const ton = P.pieza.tonalidad; const ac = nombrarAcorde(s.map(n => n.midi), ton);
  el.innerHTML = s.length ? `
    <div class="pi-ac">${ac && !ac.intervalo ? `<b>${esc(ac.nombre)}</b><span class="muted"> · ${gradoEn(ac, ton)}</span>` : ac ? `<b>${ac.texto}</b>` : `<b>${s.map(n => nombreNota(n.midi)).join(" ")}</b>`}</div>
    ${ac && !ac.intervalo ? `<div class="small muted">${EXPLICA[ac.tipo] || ""}${ac.falta ? ` Acá falta la ${ac.falta}.` : ""}</div>` : ""}
    <div class="pi-manos small">${der.length ? `<span><i style="background:${COLOR.R}"></i>Derecha: ${der.join(" · ")}</span>` : ""}${izq.length ? `<span><i style="background:${COLOR.L}"></i>Izquierda: ${izq.join(" · ")}</span>` : ""}</div>`
    : `<div class="muted small">Silencio. Dale play o avanzá paso a paso.</div>`;
}
// El selector de instrumento también cambia el sonido: guitarra suena a guitarra; en bajo, la línea grave suena a bajo
const timbreDe = midi => P.vista === "guitarra" ? "guitarra" : P.vista === "bajo" && midi < 55 ? "bajo" : "piano";
function dibujarInstrumento(s) {
  const el = document.getElementById("pInst"); if (!el) return;
  if (P.vista === "bajo") { const graves = s.length ? [s.reduce((a, b) => a.midi < b.midi ? a : b)] : []; el.innerHTML = svgDiapason(graves, [55, 50, 45, 40], "Bajo: se muestra la nota más grave (la línea de bajo)."); return; }
  el.innerHTML = P.vista === "piano" ? svgTeclado(s) : svgDiapason(s, [64, 59, 55, 50, 45, 40], "Digitación sugerida: busca trastes cercanos entre sí. Probá otras posiciones.");
}
function svgTeclado(s) {
  let lo = Math.min(48, Math.floor(P.pieza.lo / 12) * 12), hi = Math.max(83, Math.ceil((P.pieza.hi + 1) / 12) * 12 - 1);
  MIDI_IN.activas.forEach((_, m) => { lo = Math.min(lo, Math.floor(m / 12) * 12); hi = Math.max(hi, Math.ceil((m + 1) / 12) * 12 - 1); });
  const negra = m => [1, 3, 6, 8, 10].includes(m % 12);
  const blancas = []; for (let m = lo; m <= hi; m++) if (!negra(m)) blancas.push(m);
  const W = 22, H = 96, mapa = {}; s.forEach(n => mapa[n.midi] = n);
  let x = 0, out = "", neg = "";
  const pos = {};
  for (let m = lo; m <= hi; m++) {
    if (!negra(m)) { pos[m] = x; const n = mapa[m]; const f = n ? COLOR[n.mano] : "#fff"; const op = n && !audible(n) ? .45 : 1;
      out += `<rect x="${x}" y="0" width="${W}" height="${H}" rx="3" fill="${f}" fill-opacity="${op}" stroke="#d9d9d6"/>`;
      if (m % 12 === 0) out += `<text x="${x + W / 2}" y="${H - 8}" font-size="9" text-anchor="middle" fill="${n ? "#fff" : "#9aa0a6"}">Do${m / 12 - 1}</text>`;
      else if (n) out += `<text x="${x + W / 2}" y="${H - 8}" font-size="9" text-anchor="middle" fill="#fff">${LAT[m % 12]}</text>`;
      x += W;
    } else { const bx = x - W * 0.32; const n = mapa[m]; const f = n ? COLOR[n.mano] : "#2a2d33"; const op = n && !audible(n) ? .5 : 1;
      neg += `<rect x="${bx}" y="0" width="${W * 0.64}" height="${H * 0.6}" rx="2" fill="${f}" fill-opacity="${op}"/>`;
      if (n) neg += `<text x="${bx + W * 0.32}" y="${H * 0.6 - 6}" font-size="7.5" text-anchor="middle" fill="#fff">${LAT[m % 12]}</text>`; }
  }
  let yo = "";
  MIDI_IN.activas.forEach((info, m) => { if (pos[m] === undefined && !negra(m)) return;
    const cx = negra(m) ? (pos[m - 1] ?? 0) + W : pos[m] + W / 2, cy = negra(m) ? H * 0.6 - 16 : H - 24;
    yo += `<circle cx="${cx}" cy="${cy}" r="6.5" fill="${info.mal ? "#d9534f" : "#2f9e6b"}" stroke="#fff" stroke-width="2"/>`; });
  return `<svg viewBox="0 0 ${x} ${H}" style="width:100%;min-width:${Math.min(x, 900) * 0.75}px;height:auto;display:block">${out}${neg}${yo}</svg>`;
}
function posicionesCuerdas(midis, cuerdas) {
  // Sugerencia simple: busca trastes cerca de la posición anterior, una nota por cuerda
  const usados = new Set(), res = [];
  const ordenadas = [...new Set(midis)].sort((a, b) => b - a);
  for (const m of ordenadas) {
    let mejor = null;
    cuerdas.forEach((c, i) => { const f = m - c; if (f < 0 || f > 17 || usados.has(i)) return; const costo = (f === 0 ? 0.5 : Math.abs(f - P.anchor - 1)) + (f > 0 && (f < P.anchor - 1 || f > P.anchor + 4) ? 6 : 0); if (!mejor || costo < mejor.costo) mejor = { i, f, costo, m }; });
    if (mejor) { usados.add(mejor.i); res.push(mejor); }
  }
  const fr = res.filter(r => r.f > 0).map(r => r.f); if (fr.length) P.anchor = Math.max(1, Math.min(...fr));
  return res;
}
function svgDiapason(s, cuerdas, nota) {
  const trastes = 15, X0 = 34, FW = 46, SH = 20, Y0 = 16, W = X0 + trastes * FW + 10, H = Y0 * 2 + SH * (cuerdas.length - 1);
  let o = `<rect x="${X0}" y="${Y0 - 6}" width="${trastes * FW}" height="${SH * (cuerdas.length - 1) + 12}" fill="#faf7f2" rx="4"/>`;
  for (let f = 0; f <= trastes; f++) o += `<line x1="${X0 + f * FW}" y1="${Y0 - 6}" x2="${X0 + f * FW}" y2="${H - Y0 + 6}" stroke="${f === 0 ? "#1f2328" : "#cfcac2"}" stroke-width="${f === 0 ? 4 : 1.5}"/>`;
  [3, 5, 7, 9, 15].forEach(f => o += `<circle cx="${X0 + (f - .5) * FW}" cy="${H / 2}" r="4" fill="#e4dfd6"/>`);
  o += `<circle cx="${X0 + 11.5 * FW}" cy="${H / 2 - SH}" r="4" fill="#e4dfd6"/><circle cx="${X0 + 11.5 * FW}" cy="${H / 2 + SH}" r="4" fill="#e4dfd6"/>`;
  cuerdas.forEach((c, i) => { const y = Y0 + i * SH; o += `<line x1="${X0}" y1="${y}" x2="${W - 10}" y2="${y}" stroke="#9a948a" stroke-width="${1 + i * 0.35}"/><text x="12" y="${y + 4}" font-size="11" fill="#8b9098" text-anchor="middle">${LAT[c % 12].replace("♯", "#")}</text>`; });
  for (let f = 1; f <= trastes; f++) if ([3, 5, 7, 9, 12, 15].includes(f)) o += `<text x="${X0 + (f - .5) * FW}" y="${H - 1}" font-size="9" fill="#9aa0a6" text-anchor="middle">${f}</text>`;
  const mano = {}; s.forEach(n => mano[n.midi] = n);
  const lowest = Math.min(...cuerdas);
  const ajustar = m => { while (m < lowest) m += 12; return m; };
  s.forEach(n => mano[ajustar(n.midi)] = n);
  posicionesCuerdas(s.map(n => ajustar(n.midi)), cuerdas).forEach(p => {
    const y = Y0 + p.i * SH, x = p.f === 0 ? X0 - 14 : X0 + (p.f - .5) * FW; const n = mano[p.m];
    o += `<circle cx="${x}" cy="${y}" r="9" fill="${p.f === 0 ? "#fff" : COLOR[n.mano]}" stroke="${COLOR[n.mano]}" stroke-width="2" fill-opacity="${audible(n) ? 1 : .5}"/><text x="${x}" y="${y + 3.5}" font-size="9" text-anchor="middle" fill="${p.f === 0 ? COLOR[n.mano] : "#fff"}">${LAT[p.m % 12].replace("♯", "#").replace("♭", "b")}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:560px;height:auto;display:block">${o}</svg><div class="muted small" style="margin-top:4px">${nota}</div>`;
}
function dibujarRoll() {
  const cv = document.getElementById("pRoll"); if (!cv) return;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const lo = P.pieza.lo - 2, hi = P.pieza.hi + 2, fila = h / (hi - lo + 1);
  const ventana = 8, x0 = w * 0.2, px = w / ventana, t0 = P.pos - x0 / px;
  for (let m = lo; m <= hi; m++) if ([1, 3, 6, 8, 10].includes(m % 12)) { g.fillStyle = "#f6f6f4"; g.fillRect(0, h - (m - lo + 1) * fila, w, fila); }
  g.strokeStyle = "#e6e6e2"; g.lineWidth = 1;
  P.pieza.compases.forEach((t, i) => { const x = (t - t0) * px; if (x < 0 || x > w) return; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.fillStyle = "#9aa0a6"; g.font = "10px system-ui"; g.fillText(i + 1, x + 3, 11); });
  for (const n of P.pieza.notas) {
    const x = (n.t - t0) * px, ww = Math.max(2, n.d * px - 1); if (x > w || x + ww < 0) continue;
    const y = h - (n.midi - lo + 1) * fila; const activa = n.t <= P.pos && n.t + n.d > P.pos;
    g.globalAlpha = audible(n) ? 1 : 0.35; g.fillStyle = activa ? COLOR[n.mano] : n.mano === "R" ? "#b4bbe3" : "#f2c995";
    g.beginPath(); g.roundRect ? g.roundRect(x, y + 0.5, ww, Math.max(2, fila - 1), 2) : g.rect(x, y, ww, fila - 1); g.fill();
  }
  g.globalAlpha = 1; g.strokeStyle = "#1f2328"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0, h); g.stroke();
}
function botonPlay() {
  const b = document.getElementById("pPlay"); if (!b) return;
  b.innerHTML = P.tocando ? `${ic("pausa")}Pausa` : `${ic("play")}Play`;
}

// ---------------- Vista ----------------
async function vistaPartituras(v) {
  const pz = P.pieza;
  v.innerHTML = `
  <h1>Partituras</h1>
  <p class="lead">Abrí un archivo MIDI o MusicXML y la app te muestra qué notas tocar, con qué mano, dónde van en el teclado o el diapasón y qué acorde se forma.</p>
  <div class="row">
    <label class="btn primary" style="margin:0;color:#fff">${ic("subir")}Abrir archivo<input type="file" id="pFile" accept=".mid,.midi,.musicxml,.xml,.mxl,.pdf,.png,.jpg,.jpeg" hidden></label>
    <button class="btn" id="pEj">${ic("bocetos")}Probar con un ejemplo</button>
    <span class="grow"></span>
    <button class="btn midi-chip" id="midiChip"></button>
    <button class="btn ${SON.panel ? "primary" : ""}" id="sonBtn" title="Qué suena en la compu, volumen y delay">${ic("parlante", 16)}Sonido</button>
  </div>
  <div id="sonBox">${sonidoTecladoHTML()}</div>
  <div class="row small muted" style="margin-top:8px;gap:16px">
    <span class="grow">.mid · .musicxml · .mxl (MuseScore, Sibelius, Finale, Dorico, Guitar Pro, tu DAW) · .pdf para leer</span>
    <label class="row" style="margin:0;gap:6px" title="A W S E D F T G Y H U J K tocan una octava. Z y X cambian de octava."><input type="checkbox" id="midiPC" ${db.ajustes.tecladoPC ? "checked" : ""} style="width:auto">Usar el teclado de la compu</label>
  </div>
  ${P.pdf ? vistaPDF() : ""}
  ${(P.fuente || pz) && !(P.pdf && P.panel === "pdf") ? `
  <div class="row" style="margin-top:24px">
    <div class="grow"><h2 style="margin:0" id="pTitulo">${esc(pz?.titulo || P.tituloArchivo || "")}</h2>
      <div class="small muted" id="pMeta">${pz ? metaPieza(pz) : "Leyendo partitura…"}</div></div>
    <button class="btn sm ghost" id="pCerrarPieza" title="Cerrar y volver a los ejercicios">${ic("x", 14)}Cerrar</button>
    <button class="btn sm" id="pBajarMid" title="Bajar como .mid para tu DAW">${ic("bajar", 16)}Bajar .mid</button>
  </div>
  <div class="row" style="margin-top:12px;gap:22px">
    <div class="seg" id="pEsc">${[["ambas", "Ambas manos"], ["derecha", "Solo derecha"], ["izquierda", "Solo izquierda"]].map(([k, l]) => `<button data-esc="${k}" class="${P.escuchar === k ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="row" style="gap:8px"><span class="small muted">Ver y escuchar en</span><div class="seg" id="pInstSel">${[["piano", "Teclado"], ["guitarra", "Guitarra"], ["bajo", "Bajo"]].map(([k, l]) => `<button data-pvista="${k}" class="${P.vista === k ? "on" : ""}">${l}</button>`).join("")}</div></div>
    <div class="row" style="gap:6px"><span class="small muted">Repetir compases</span>
      <input type="number" id="pL1" min="1" value="${P.loop?.[0] ?? 1}" style="width:60px"><span class="muted">a</span><input type="number" id="pL2" min="1" value="${P.loop?.[1] ?? (pz ? Math.min(4, pz.compases.length) : 4)}" style="width:60px">
      <button class="btn sm ${P.loop ? "primary" : ""}" id="pLoop">${ic("repetir", 16)}${P.loop ? "Repitiendo" : "Repetir"}</button></div>
  </div>
  <div class="p-sticky">
    <div class="bar" style="margin:14px 0 12px"><i id="pProg" style="width:0"></i></div>
    <div class="row">
      <button class="btn" id="pAtras" title="Paso anterior">${ic("pasoAtras")}</button>
      <button class="btn primary" id="pPlay" style="min-width:96px">${ic("play")}Play</button>
      <button class="btn" id="pAdel" title="Paso siguiente">${ic("saltar")}</button>
      <button class="btn ghost" id="pStop" title="Volver al principio">${ic("stop")}</button>
      <span class="small muted" id="pCompas" style="min-width:110px"></span>
      <span class="grow"></span>
      <span class="small muted">Tempo</span><input type="range" id="pVel" min="30" max="150" step="5" value="${Math.round(P.vel * 100)}" style="width:120px"><b class="small" id="pVelV" style="width:42px">${Math.round(P.vel * 100)}%</b>
    </div>
    <div class="row p-practica" id="pPractica" style="margin-top:10px;gap:16px">
      <label class="row small" style="margin:0;gap:6px;color:var(--text)"><input type="checkbox" id="pEspera" ${P.espera ? "checked" : ""} style="width:auto">Modo práctica: esperar a que toque</label>
      <div class="seg">${[["derecha", "Toco la derecha"], ["izquierda", "La izquierda"], ["ambas", "Las dos"]].map(([k, l]) => `<button data-yo="${k}" class="${P.yoToco === k ? "on" : ""}">${l}</button>`).join("")}</div>
      <span class="small muted" id="pScoreTxt">${P.espera ? `Aciertos ${P.aciertos} · Errores ${P.errores}` : ""}</span>
      ${typeof cxGrabar === "function" ? `<span class="grow"></span><button class="btn sm cx-rec" id="cxGrabar"></button>` : ""}
    </div>
    <div class="p-info" id="pInfo"></div>
    <div class="p-inst" id="pInst"></div>
  </div>
  <div class="seg" style="margin-top:20px">${[...(P.fuente ? [["partitura", "Partitura"]] : []), ["cascada", "Cascada"], ["roll", "Piano roll"], ...(P.pdf ? [["pdf", "PDF original"]] : [])].map(([k, l]) => `<button data-panel="${k}" class="${P.panel === k ? "on" : ""}">${l}</button>`).join("")}</div>
  <div id="pCascBox" class="p-casc" style="${P.panel === "cascada" ? "" : "display:none"}"><canvas id="pCasc"></canvas>${typeof cxEstiloHTML === "function" ? cxEstiloHTML() : ""}<button class="btn sm casc-full" id="pCascFull">${ic("expandir", 16)}Pantalla completa</button></div>
  <div id="pScore" class="p-score" style="${P.panel === "partitura" && P.fuente ? "" : "display:none"}"><div class="muted small" style="padding:20px">Cargando partitura…</div></div>
  <canvas id="pRoll" class="p-roll" style="${P.panel === "roll" ? "" : "display:none"}"></canvas>
  ${pz?.nota ? `<p class="small muted">${esc(pz.nota)}</p>` : ""}
  ${typeof cxInformeHTML === "function" ? cxInformeHTML() : ""}
  ${grabadoraHTML()}
  ` : P.pdf ? "" : `
  ${typeof bibSeccionHTML === "function" ? bibSeccionHTML("partitura") : ""}
  <h2>Tocar libre</h2>
  <p class="small muted" style="margin-top:-4px">Conectá tu teclado y tocá: cada nota sube como un cristal y suelta chispas.</p>
  <div id="pCascBox" class="p-casc"><canvas id="pCasc"></canvas>${typeof cxEstiloHTML === "function" ? cxEstiloHTML() : ""}<button class="btn sm casc-full" id="pCascFull">${ic("expandir", 16)}Pantalla completa</button></div>
  ${typeof cxEjerciciosHTML === "function" ? cxEjerciciosHTML() : ""}
  ${grabadoraHTML()}
  <div class="card soft" style="margin-top:20px">
    <h3>¿De dónde saco partituras?</h3>
    <ul class="tight small">
      <li><b>MuseScore</b> (gratis): abrí cualquier partitura y hacé Archivo → Exportar → MusicXML. También importa PDF para pasarlo a MusicXML.</li>
      <li><b>MIDI</b>: lo exporta cualquier DAW (Ableton, FL, Reaper, Logic) o lo encontrás en sitios de MIDI.</li>
      <li><b>Bocetos</b>: desde un boceto con progresión, tocá "Ver en el reproductor".</li>
    </ul>
    <p class="small muted">Los PDF se abren para leer y practicar (con pedal o flechas para pasar página). Para que la app los toque y explique, pasalos a MusicXML: la app te guía.</p>
  </div>`}`;

  $("#pFile").onchange = e => e.target.files[0] && abrirArchivo(e.target.files[0]);
  $("#midiChip").onclick = () => MIDI_IN.estado === "conectado" ? toast(`Conectado: ${MIDI_IN.nombre}`) : conectarMIDI();
  const pintarSonido = () => { $("#sonBox").innerHTML = sonidoTecladoHTML(); $("#sonBtn").classList.toggle("primary", SON.panel); enlazarSonidoTeclado(pintarSonido); };
  $("#sonBtn").onclick = async () => { SON.panel = !SON.panel; if (SON.panel) await listarEntradas(); pintarSonido(); };
  enlazarSonidoTeclado(pintarSonido);
  $("#midiPC").onchange = e => { db.ajustes.tecladoPC = e.target.checked; guardar(); if (e.target.checked) toast("A W S E D F T G Y H U J K = Do a Do · Z/X cambian de octava"); };
  avisarMIDI();
  if (!P.fuente && !pz && !P.pdf) { $("#pCascFull").onclick = pantallaCompletaCascada; iniciarCascada(); }
  $("#pEj").onclick = cargarEjemplo;
  if (typeof bibEnlazar === "function") bibEnlazar("partitura");
  enlazarGrabadora();
  if ($("#pBajarMid")) $("#pBajarMid").onclick = () => P.pieza ? bajarPieza() : toast("Esperá a que termine de leer la partitura");
  if (P.pdf) enlazarPDF();
  if (typeof cxEnlazar === "function") cxEnlazar();
  $("#pCerrarPieza") && ($("#pCerrarPieza").onclick = () => { pPausa(); if (typeof CX !== "undefined") { CX.informe = null; if (CX.grabando) cxTerminar(); } P.pieza = null; P.fuente = null; P.osmd = null; P.tituloArchivo = ""; P.loop = null; render(); });
  if ((!P.fuente && !pz) || (P.pdf && P.panel === "pdf")) return;

  if (P.fuente) {
    try {
      const osmd = await dibujarPartitura($("#pScore"));
      if (!P.pieza) P.pieza = extraerDeOSMD(osmd, P.tituloArchivo);
      $("#pTitulo").textContent = P.pieza.titulo; $("#pMeta").textContent = metaPieza(P.pieza);
      $("#pL2").value = P.loop?.[1] ?? Math.min(4, P.pieza.compases.length);
      irAPos(P.pos);
    } catch (e) {
      $("#pScore").innerHTML = `<div class="notice">No pude leer esta partitura: ${esc(e.message || e)}</div>`; console.error(e); return;
    }
  }
  enlazarReproductor();
  dibujarTodo();
}
function vistaPDF() {
  const visible = P.panel === "pdf" || (!P.fuente && !P.pieza);
  return `
  <div id="pdfBox" style="${visible ? "" : "display:none"}">
    <div class="row" style="margin-top:24px">
      <div class="grow"><h2 style="margin:0">${esc(P.pdf.nombre)}</h2><div class="small muted">PDF · para leer y practicar</div></div>
      ${P.fuente || P.pieza ? `<button class="btn sm" data-panel-go="partitura">${ic("play", 16)}Ir al reproductor</button>` : ""}
      <button class="btn sm ghost" id="pdfCerrar">${ic("x", 16)}Cerrar PDF</button>
    </div>
    ${P.fuente || P.pieza ? "" : `
    <div class="notice" style="margin-top:14px">
      <b>Para que la app la toque y te la explique</b>, la partitura tiene que estar en MusicXML. Un PDF es una imagen de las notas: la app todavía no las reconoce sola.
      <ol class="tight" style="margin:8px 0 0">
        <li>Abrí <b>MuseScore 4</b> (gratis) → <i>Archivo → Importar PDF</i>. Lo reconoce automáticamente (necesitás cuenta gratis de musescore.com).</li>
        <li>Revisá rápido que no haya errores y hacé <i>Archivo → Exportar → MusicXML</i>.</li>
        <li>Volvé acá y tocá <b>Abrir archivo</b> con ese MusicXML. El PDF queda abierto al lado para comparar.</li>
      </ol>
      <div class="small" style="margin-top:6px">Alternativa sin cuenta: <b>Audiveris</b> (gratis, se instala en la compu) hace lo mismo.</div>
    </div>`}
    <div class="pdf-bar">
      <button class="btn sm" id="pdfAnt">${ic("pasoAtras", 16)}</button>
      <span class="small" id="pdfNum">Cargando…</span>
      <button class="btn sm" id="pdfSig">${ic("saltar", 16)}</button>
      <span class="grow"></span>
      <button class="btn sm" id="pdfMenos">−</button><button class="btn sm" id="pdfMas">+</button>
      <button class="btn sm" id="pdfFull">${ic("expandir", 16)}Modo atril</button>
    </div>
    <div class="pdf-pag" id="pdfPag"><div class="muted small" style="padding:20px">Abriendo PDF…</div></div>
    <p class="small muted">Pasá página con las flechas, la barra espaciadora o un pedal Bluetooth. Tocá la mitad izquierda o derecha de la página para ir atrás o adelante.</p>
  </div>`;
}
function enlazarPDF() {
  $("#pdfAnt").onclick = () => pdfPagina(-1); $("#pdfSig").onclick = () => pdfPagina(1);
  $("#pdfMas").onclick = () => { P.pdf.zoom = Math.min(2.5, P.pdf.zoom + 0.15); dibujarPDF(); };
  $("#pdfMenos").onclick = () => { P.pdf.zoom = Math.max(0.5, P.pdf.zoom - 0.15); dibujarPDF(); };
  $("#pdfFull").onclick = () => { const el = $("#pdfBox"); document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen?.().then(() => setTimeout(dibujarPDF, 200)); };
  $("#pdfCerrar").onclick = () => { P.pdf = null; if (P.panel === "pdf") P.panel = "partitura"; render(); };
  $("#pdfPag").onclick = e => { const r = e.currentTarget.getBoundingClientRect(); pdfPagina(e.clientX - r.left < r.width / 2 ? -1 : 1); };
  document.querySelectorAll("[data-panel-go]").forEach(b => b.onclick = () => { P.panel = b.dataset.panelGo; render(); });
  dibujarPDF();
}
function actualizarPractica() { const sc = document.getElementById("pScoreTxt"); if (sc) sc.textContent = P.espera ? `Aciertos ${P.aciertos} · Errores ${P.errores}` : ""; }
function pantallaCompletaCascada() { const el = $("#pCascBox"); if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen?.(); }
function metaPieza(p) {
  const t = p.tonalidad; const ton = `${LAT[t.pc]} ${t.menor ? "menor" : "mayor"}`;
  const nc = p.compases.length - p.off;
  return `${{ midi: "MIDI", xml: "MusicXML", boceto: "Boceto", ejercicio: "Ejercicio", toma: "Toma grabada" }[p.tipo] || "Pieza"} · ${nc} ${nc === 1 ? "compás" : "compases"}${p.off ? " + anacrusa" : ""} · ${p.bpm} bpm · ${p.tonalidadLeida ? "tonalidad" : "tonalidad estimada"}: ${ton}`;
}
function enlazarReproductor() {
  $("#pPlay").onclick = () => P.tocando ? pPausa() : pPlay();
  $("#pStop").onclick = pStop;
  $("#pAtras").onclick = () => paso(-1);
  $("#pAdel").onclick = () => paso(1);
  $("#pVel").oninput = e => { const was = P.tocando; if (was) pPausa(); P.vel = +e.target.value / 100; $("#pVelV").textContent = `${e.target.value}%`; if (was) pPlay(); };
  document.querySelectorAll("[data-esc]").forEach(b => b.onclick = () => { P.escuchar = b.dataset.esc; document.querySelectorAll("[data-esc]").forEach(x => x.classList.toggle("on", x === b)); P.ultimoSonando = "x"; dibujarTodo(); });
  document.querySelectorAll("#pInstSel [data-pvista]").forEach(b => b.onclick = () => { P.vista = b.dataset.pvista; document.querySelectorAll("#pInstSel [data-pvista]").forEach(x => x.classList.toggle("on", x === b)); P.ultimoSonando = "x"; dibujarTodo(); });
  document.querySelectorAll("[data-panel]").forEach(b => b.onclick = () => { if (b.dataset.panel === "pdf") { pPausa(); P.panel = "pdf"; render(); return; } P.panel = b.dataset.panel; document.querySelectorAll("[data-panel]").forEach(x => x.classList.toggle("on", x === b)); $("#pScore").style.display = P.panel === "partitura" ? "" : "none"; $("#pRoll").style.display = P.panel === "roll" ? "" : "none"; $("#pCascBox").style.display = P.panel === "cascada" ? "" : "none"; if (P.panel === "cascada") iniciarCascada(); dibujarTodo(); });
  $("#pCascFull").onclick = pantallaCompletaCascada;
  if (P.panel === "cascada") iniciarCascada();
  $("#pEspera").onchange = e => { P.espera = e.target.checked; P.aciertos = 0; P.errores = 0; const was = P.tocando; if (was) { pPausa(); pPlay(); } P.ultimoSonando = "x"; dibujarTodo(); actualizarPractica(); };
  document.querySelectorAll("[data-yo]").forEach(b => b.onclick = () => { P.yoToco = b.dataset.yo; document.querySelectorAll("[data-yo]").forEach(x => x.classList.toggle("on", x === b)); const was = P.tocando; if (was) { pPausa(); pPlay(); } });
  $("#pLoop").onclick = () => {
    const off = P.pieza.off, n = P.pieza.compases.length; let a = Math.max(1, Math.min(n, (+$("#pL1").value || 1) + off)), b = Math.max(a, Math.min(n, (+$("#pL2").value || 1) + off));
    if (P.loop) { P.loop = null; } else { P.loop = [a, b]; irAPos(P.pieza.compases[a - 1]); }
    const btn = $("#pLoop"); btn.classList.toggle("primary", !!P.loop); btn.innerHTML = `${ic("repetir", 16)}${P.loop ? "Repitiendo" : "Repetir"}`;
  };
  $("#pRoll").onclick = e => { const cv = e.currentTarget, w = cv.clientWidth; const t = P.pos + (e.offsetX - w * 0.2) / (w / 8); irAPos(Math.max(0, Math.min(P.pieza.duracion, t))); };
  window.onresize = () => { if (P.panel === "roll") dibujarRoll(); };
}
