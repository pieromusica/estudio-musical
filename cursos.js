// =====================================================================
//  CURSOS POR INSTRUMENTO: los cursos en video de tu carpeta, sueltos o
//  dentro de .zip (sin descomprimir nada), ordenados por instrumento,
//  curso y módulo, con qué enseña cada lección, dónde practicarlo en la
//  app y cómo enseñarlo. Fichas propias en cursos-datos.js.
//  Los videos no se suben a ningún lado: la lista queda en este dispositivo
//  y tu avance (vistas, notas y minutos) en tu cuenta.
// =====================================================================
const CU = { lista: null, nombre: "", memoria: null, escaneando: false, prog: "", inst: "", curso: null, lec: null, url: null, urlDe: null, cargando: null, t: 0, vel: 1, seg: 0, arbol: null, cerrados: new Set(), token: 0, preparando: null };
const CU_VID = ["mp4", "m4v", "webm", "mov", "mkv", "ogv"];
const CU_NOVID = ["avi", "vob", "wmv", "mpg", "mpeg", "flv", "3gp", "divx"];
const CU_EXT = [...CU_VID, ...CU_NOVID, "pdf", "zip"];
// Nombres de archivos de zips viejos de Windows (página de códigos 850)
const CU_CP850 = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´­±‗¾¶§÷¸°¨·¹³²■ ";
const CU_GEN = /^(cursos?|musica|musica general claude|music|videos?|clases|material|descargas?|downloads?|drive|cursos musica drive|todo guitarra|todo piano|piano|pianos|teclado|teclados|teclado piano|guitarra|guitarras|guitarra acustica|guitarra clasica|guitarra electrica|bajo|produccion|produccion musical|otros)$/;
const cuExt = n => (String(n).toLowerCase().match(/\.([a-z0-9]{2,5})$/) || [])[1] || "";
const cuEsVideo = n => CU_VID.includes(cuExt(n)) || CU_NOVID.includes(cuExt(n));
const cuNorm = s => bibNorm(s).replace(/\s+/g, " ").trim();
const cuLimpio = s => cuNorm(s).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const cuSinExt = n => String(n).replace(/\.[a-z0-9]{2,5}$/i, "");
const cuNat = (a, b) => a.localeCompare(b, "es", { numeric: true, sensitivity: "base" });
const cuDb = () => (db.cursos ||= {});
function cuTam(b) { return b >= 1e9 ? (b / 1e9).toFixed(1).replace(".", ",") + " GB" : Math.max(1, Math.round(b / 1e6)) + " MB"; }

// ---------------- Leer .zip sin descomprimirlo ----------------
// leer(desde, hasta) → ArrayBuffer · total = tamaño del zip
async function cuZipIndice(leer, total) {
  const desde = Math.max(0, total - 65557);
  const cola = new DataView(await leer(desde, total));
  let i = cola.byteLength - 22; while (i >= 0 && cola.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error("No parece un .zip.");
  let n = cola.getUint16(i + 10, true), cdTam = cola.getUint32(i + 12, true), cdOff = cola.getUint32(i + 16, true);
  if ((cdOff === 0xffffffff || n === 0xffff || cdTam === 0xffffffff) && i >= 20 && cola.getUint32(i - 20, true) === 0x07064b50) {
    const off64 = Number(cola.getBigUint64(i - 20 + 8, true));
    const e64 = new DataView(await leer(off64, off64 + 56));
    n = Number(e64.getBigUint64(32, true)); cdTam = Number(e64.getBigUint64(40, true)); cdOff = Number(e64.getBigUint64(48, true));
  }
  const cd = new DataView(await leer(cdOff, cdOff + cdTam)), u8 = new Uint8Array(cd.buffer);
  const out = []; let p = 0;
  for (let k = 0; k < n && p + 46 <= cd.byteLength; k++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const flags = cd.getUint16(p + 8, true), metodo = cd.getUint16(p + 10, true);
    let comp = cd.getUint32(p + 20, true), size = cd.getUint32(p + 24, true), off = cd.getUint32(p + 42, true);
    const ln = cd.getUint16(p + 28, true), lx = cd.getUint16(p + 30, true), lc = cd.getUint16(p + 32, true);
    const nombre = cuNombreZip(u8.subarray(p + 46, p + 46 + ln), flags & 0x800);
    let q = p + 46 + ln; const finX = q + lx;
    while (q + 4 <= finX) { // tamaños grandes (zip64)
      const id = cd.getUint16(q, true), l = cd.getUint16(q + 2, true); let r = q + 4;
      if (id === 1) { if (size === 0xffffffff) { size = Number(cd.getBigUint64(r, true)); r += 8; } if (comp === 0xffffffff) { comp = Number(cd.getBigUint64(r, true)); r += 8; } if (off === 0xffffffff) off = Number(cd.getBigUint64(r, true)); }
      q += 4 + l;
    }
    if (!nombre.endsWith("/")) out.push({ n: nombre, m: metodo, c: comp, s: size, o: off });
    p = finX + lc;
  }
  return out;
}
function cuNombreZip(u8, utf) {
  if (utf) return new TextDecoder().decode(u8);
  try { return new TextDecoder("utf-8", { fatal: true }).decode(u8); } catch (e) {}
  let s = ""; for (const b of u8) s += b < 128 ? String.fromCharCode(b) : CU_CP850[b - 128]; return s;
}
const cuLeerBlob = b => (a, z) => b.slice(a, z).arrayBuffer();
const cuRelevante = n => !/(^|\/)(__macosx|\.)/i.test(n) && (cuEsVideo(n) || /\.(pdf|zip)$/i.test(n));
async function cuInicioDatos(blob, e) {
  const h = new DataView(await blob.slice(e.o, e.o + 30).arrayBuffer());
  if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Error("El .zip cambió desde la última lectura: tocá Actualizar.");
  return e.o + 30 + h.getUint16(26, true) + h.getUint16(28, true);
}
async function cuDescomprimir(datos, metodo, tipo, avance) {
  if (metodo === 0) return datos.slice(0, datos.size, tipo);
  if (metodo !== 8) throw new Error("Este archivo del .zip usa una compresión que el navegador no abre.");
  let leido = 0; const total = datos.size || 1;
  const contar = new TransformStream({ transform(ch, ctl) { leido += ch.byteLength; avance?.(leido / total); ctl.enqueue(ch); } });
  const b = await new Response(datos.stream().pipeThrough(contar).pipeThrough(new DecompressionStream("deflate-raw"))).blob();
  return b.slice(0, b.size, tipo);
}
async function cuEntrada(blob, e, tipo, avance) { const ini = await cuInicioDatos(blob, e); return cuDescomprimir(blob.slice(ini, ini + e.c), e.m, tipo, avance); }
// .zip dentro de otro .zip: guardado sin comprimir se lee directo; comprimido se recorre una vez
async function cuInterno(blob, e) { if (e.m !== 0) return null; const ini = await cuInicioDatos(blob, e); return blob.slice(ini, ini + e.s); }
async function cuFlujoInterno(blob, e) { const ini = await cuInicioDatos(blob, e); return blob.slice(ini, ini + e.c).stream().pipeThrough(new DecompressionStream("deflate-raw")); }
async function cuIndiceAnidado(blob, e, avance) {
  const MAX = 16 << 20, cola = []; let tam = 0, pos = 0;
  const rd = (await cuFlujoInterno(blob, e)).getReader();
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    pos += value.byteLength; cola.push(value); tam += value.byteLength;
    while (cola.length > 1 && tam - cola[0].byteLength >= MAX) tam -= cola.shift().byteLength;
    avance?.(pos / (e.s || 1));
  }
  const base = pos - tam, fin = new Blob(cola);
  return cuZipIndice((a, z) => { if (a < base) throw new Error("El índice del .zip es demasiado grande."); return fin.slice(a - base, z - base).arrayBuffer(); }, pos);
}
async function cuExtraerAnidado(blob, e, ie, tipo, avance) {
  const rd = (await cuFlujoInterno(blob, e)).getReader();
  let pos = 0, junto = 0, ini = -1, fin = Infinity; const partes = [];
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    const a = pos; pos += value.byteLength;
    avance?.(Math.min(0.9, 0.9 * pos / (ie.o + ie.c + 200)));
    if (pos <= ie.o) continue;
    const trozo = a < ie.o ? value.subarray(ie.o - a) : value;
    partes.push(trozo); junto += trozo.byteLength;
    if (ini < 0 && junto >= 30) {
      const h = new DataView(await new Blob(partes).slice(0, 30).arrayBuffer());
      if (h.getUint32(0, true) !== 0x04034b50) throw new Error("El .zip cambió desde la última lectura: tocá Actualizar.");
      ini = 30 + h.getUint16(26, true) + h.getUint16(28, true); fin = ini + ie.c;
    }
    if (junto >= fin) { rd.cancel().catch(() => {}); break; }
  }
  if (ini < 0 || junto < fin) throw new Error("No pude leer el archivo dentro del .zip.");
  return cuDescomprimir(new Blob(partes).slice(ini, fin), ie.m, tipo, p => avance?.(0.9 + 0.1 * p));
}

// ---------------- Lista guardada en el dispositivo ----------------
async function cuCargar() {
  if (CU.lista) return;
  try { const g = await PDFS.get("_cur-lista"); CU.lista = g?.items || []; CU.nombre = g?.nombre || ""; } catch (e) { CU.lista = []; }
  if (typeof bibCargar === "function") await bibCargar();
}
async function cuGuardarLista() { if (CU.memoria) return; try { await PDFS.put("_cur-lista", { nombre: CU.nombre, items: CU.lista, fecha: new Date().toISOString() }); } catch (e) {} }

// ---------------- Leer la carpeta ----------------
async function cuRecorrer(dir, ruta, out, prof) {
  if (prof > 9) return;
  for await (const [nombre, h] of dir.entries()) {
    if (h.kind === "directory") { if (!BIB_SALTEAR.test(nombre)) await cuRecorrer(h, ruta + nombre + "/", out, prof + 1); }
    else if (CU_EXT.includes(cuExt(nombre))) out.push({ r: ruta + nombre, archivo: () => h.getFile() });
  }
}
const cuCarpeta = r => r.split("/").slice(0, -1).join("/");
async function cuProcesar(arch) {
  const items = []; const zips = arch.filter(a => cuExt(a.r) === "zip"); let k = 0;
  for (const a of arch) {
    const f = await a.archivo();
    if (cuExt(a.r) !== "zip") { items.push({ r: a.r, t: f.size }); continue; }
    cuProgreso(`Leyendo el índice de los .zip: ${++k} de ${zips.length}`);
    try {
      const z = (await cuZipIndice(cuLeerBlob(f), f.size)).filter(e => cuRelevante(e.n));
      if (!z.some(e => cuEsVideo(e.n) || cuExt(e.n) === "zip")) continue;
      for (const e of z) if (cuExt(e.n) === "zip" && e.m === 0) { try { const ib = await cuInterno(f, e); e.a = (await cuZipIndice(cuLeerBlob(ib), ib.size)).filter(x => cuRelevante(x.n) && cuExt(x.n) !== "zip"); } catch (err) {} }
      items.push({ r: a.r, t: f.size, z });
    } catch (e) { /* zip dañado o incompleto: se saltea */ }
  }
  const conVideo = new Set(items.filter(i => !i.z && cuEsVideo(i.r)).map(i => cuCarpeta(i.r)));
  return items.filter(i => i.z || cuExt(i.r) !== "pdf" || conVideo.has(cuCarpeta(i.r)));
}
function cuProgreso(txt) { CU.prog = txt; const el = document.getElementById("cuProgTxt"); if (el) el.textContent = txt; }
async function cuConectar() {
  if (!window.showDirectoryPicker) { document.getElementById("cuDir")?.click(); return; }
  if (!BIB.raiz) { await bibConectar(); if (!BIB.raiz) return; }
  await cuEscanear();
}
async function cuEscanear() {
  if (!BIB.raiz) return cuConectar();
  if (!(await bibPermiso())) { toast("Sin permiso para leer la carpeta"); return; }
  CU.escaneando = true; CU.prog = `Buscando videos en ${BIB.raiz.name}…`; render();
  try {
    const arch = []; await cuRecorrer(BIB.raiz, "", arch, 0);
    CU.lista = await cuProcesar(arch); CU.nombre = BIB.raiz.name; CU.memoria = null; CU.arbol = null;
    await cuGuardarLista(); cuAvisoListo();
  } catch (e) { toast("No pude leer la carpeta: " + (e.message || e)); }
  CU.escaneando = false; render();
}
// Navegadores sin acceso a carpetas: vale mientras la página esté abierta
async function cuDesdeInput(files) {
  const fs = [...files].filter(f => CU_EXT.includes(cuExt(f.name)));
  if (!fs.length) { toast("No encontré videos ni .zip en esa carpeta"); return; }
  CU.memoria = new Map(); CU.escaneando = true; render();
  const arch = fs.map(f => { const r = (f.webkitRelativePath || f.name).split("/").slice(1).join("/") || f.name; CU.memoria.set(r, f); return { r, archivo: async () => f }; })
    .filter(a => !a.r.split("/").slice(0, -1).some(p => BIB_SALTEAR.test(p)));
  CU.lista = await cuProcesar(arch); CU.nombre = (files[0].webkitRelativePath || "").split("/")[0] || "tu carpeta"; CU.arbol = null;
  CU.escaneando = false; cuAvisoListo(); render();
}
function cuAvisoListo() { document.querySelectorAll(".toast").forEach(t => t.remove()); const c = cuArbol(); const n = c.reduce((s, x) => s + x.total, 0); toast(n || c.some(x => x.pend.length) ? `Listo: ${c.length} cursos y ${n} lecciones` : "No encontré videos de cursos en esa carpeta"); }
async function cuArchivo(r) {
  if (CU.memoria?.has(r)) return CU.memoria.get(r);
  return bibArchivo({ ruta: r });
}

// ---------------- Armar instrumentos → cursos → módulos → lecciones ----------------
// cadena: carpetas y marcas de .zip ({zip, videos}); un .zip cuenta como carpeta sólo si
// tiene varios videos sueltos adentro (si no, manda la carpeta que trae dentro)
function cuCamino(cadena) {
  const out = [];
  cadena.forEach((x, i) => {
    let s = x;
    if (typeof x === "object") { const ultimo = i === cadena.length - 1; if (!ultimo || x.videos === 1) return; s = cuSinExt(x.zip); }
    if (s && (!out.length || cuNorm(out.at(-1)) !== cuNorm(s))) out.push(s);
  });
  return out;
}
function cuTemasDe(texto) {
  const t = cuNorm(texto), gen = ["progresiones", "cancion", "estudio", "triadas"];
  const ids = CU_TEMAS.filter(x => x.m.test(t)).map(x => x.id);
  return [...ids.filter(i => !gen.includes(i)), ...ids.filter(i => gen.includes(i))];
}
const cuTema = id => CU_TEMAS.find(x => x.id === id);
function cuNumero(nombre) {
  if (/^\s*\d+\s*$/.test(nombre)) return { n: "", t: "Video " + parseInt(nombre, 10) };
  const a = nombre.match(/^\s*(\d+(?:\.\d+)?)\s*[.)_-]?\s+/); if (a) return { n: a[1], t: nombre.slice(a[0].length) };
  return { n: "", t: nombre };
}
function cuArbol() {
  if (CU.arbol) return CU.arbol;
  const L = CU.lista || [];
  const zipsSueltos = new Set(), pares = new Set(), raiz = cuLimpio(CU.nombre || "");
  L.forEach(it => {
    const p = it.r.split("/");
    if (it.z) zipsSueltos.add(cuNorm(p.at(-1)) + "|" + it.t);
    else for (let k = 1; k < p.length - 1; k++) pares.add(cuNorm(p[k - 1] + "/" + p[k]));
  });
  const hojas = [], vistos = new Set();
  const agregar = (cadena, nombre, tam, ref) => {
    if (cuEsVideo(nombre)) { if (tam < 100e3) return; const k = cuNorm(nombre) + "|" + tam; if (vistos.has(k)) return; vistos.add(k); }
    hojas.push({ seg: cuCamino(cadena), nombre, tam, ref });
  };
  const orden = [...L.keys()].sort((a, b) => (!!L[a].z) - (!!L[b].z)); // primero lo ya descomprimido
  for (const i of orden) {
    const it = L[i], p = it.r.split("/");
    if (!it.z) { agregar(p.slice(0, -1), p.at(-1), it.t, { i }); continue; }
    const marca = { zip: p.at(-1), videos: it.z.filter(e => cuEsVideo(e.n)).length };
    it.z.forEach((e, j) => {
      const q = e.n.split("/").filter(Boolean);
      if (cuExt(e.n) !== "zip") { agregar([...p.slice(0, -1), marca, ...q.slice(0, -1)], q.at(-1), e.s, { i, j }); return; }
      const qq = [...q.slice(0, -1), cuSinExt(q.at(-1))];
      if (zipsSueltos.has(cuNorm(q.at(-1)) + "|" + e.s)) return; // ya está suelto en la carpeta
      if (qq.length > 1 && pares.has(cuNorm(qq.at(-2) + "/" + qq.at(-1)))) return; // ya está descomprimido
      if (!e.a) { hojas.push({ seg: cuCamino([...p.slice(0, -1), marca, ...qq]), pend: { i, j }, tam: e.s }); return; }
      const marca2 = { zip: q.at(-1), videos: e.a.filter(x => cuEsVideo(x.n)).length };
      e.a.forEach((ie, k) => { const q2 = ie.n.split("/").filter(Boolean); agregar([...p.slice(0, -1), marca, ...q.slice(0, -1), marca2, ...q2.slice(0, -1)], q2.at(-1), ie.s, { i, j, k }); });
    });
  }
  const cursos = new Map();
  for (const h of hojas) {
    const seg = h.seg.filter(s => cuLimpio(s) !== raiz || !raiz);
    if (!seg.length) continue;
    let ic = seg.length - 2, mod = seg.at(-1);
    if (ic < 0 || CU_GEN.test(cuLimpio(seg[ic]))) { ic = seg.length - 1; mod = null; }
    const cur = seg[ic], rutaCurso = cuNorm(seg.slice(0, ic + 1).join("/"));
    const kb = CU_CURSOS.find(x => x.m.test(rutaCurso));
    const instId = kb?.inst || CU_INST.find(x => x.m.test(rutaCurso)).id;
    const cid = "c" + bibHash(instId + "|" + rutaCurso);
    let c = cursos.get(cid);
    if (!c) { c = { id: cid, clave: cuNorm(cur), kb, inst: instId, t: kb?.t || cuSinExt(cur).replace(/^./, x => x.toUpperCase()), modulos: new Map(), pend: [], tam: 0, total: 0, conVideo: false }; cursos.set(cid, c); }
    const mk = cuNorm(mod || "");
    let m = c.modulos.get(mk);
    if (!m) { const nn = cuNumero(cuSinExt(mod || "")); m = { id: cid + "-" + bibHash(mk), crudo: mod || "", n: nn.n, t: mod ? (nn.t || mod) : "", lecciones: [], pdfs: [], pend: [] }; c.modulos.set(mk, m); }
    if (h.pend) { m.pend.push(h.pend); c.pend.push(h.pend); c.tam += h.tam; continue; }
    const ext = cuExt(h.nombre);
    if (ext === "pdf") { m.pdfs.push({ id: "p" + bibHash(cid + mk + h.nombre), t: cuNumero(cuSinExt(h.nombre)).t.replace(/^pdf\s*-\s*/i, ""), ref: h.ref, tam: h.tam }); continue; }
    if (!cuEsVideo(h.nombre)) continue;
    const nn = cuNumero(cuSinExt(h.nombre)); const titulo = (nn.t || cuSinExt(h.nombre)).replace(/\s*\(\d\)\s*$/, "").trim() || "Video " + nn.n;
    m.lecciones.push({ id: "l" + bibHash(c.clave + "|" + mk + "|" + cuNorm(cuSinExt(h.nombre))), nombre: h.nombre, n: nn.n, t: titulo, ext, ok: CU_VID.includes(ext), tam: h.tam, ref: h.ref,
      cancion: /\(cancion\)|\bcancion\)?$|\(cancion|cancion\b.*\)$/.test(cuNorm(titulo)), temas: cuTemasDe(titulo) });
    c.tam += h.tam; c.total++; c.conVideo = true;
  }
  const lista = [...cursos.values()].filter(c => c.conVideo || c.pend.length).map(c => {
    const modulos = [...c.modulos.values()].filter(m => m.lecciones.length || m.pend.length).sort((a, b) => cuNat(a.crudo, b.crudo));
    modulos.forEach(m => { m.lecciones.sort((a, b) => cuNat(a.nombre, b.nombre)); m.lecciones.forEach(l => { l.mod = m; l.curso = c; });
      const cuenta = {}; m.lecciones.forEach(l => l.temas.forEach(t => cuenta[t] = (cuenta[t] || 0) + 1)); cuTemasDe(m.t).forEach(t => cuenta[t] = (cuenta[t] || 0) + 2);
      m.temas = Object.entries(cuenta).filter(([t]) => t !== "estudio").sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 5); });
    return Object.assign(c, { modulos, lecciones: modulos.flatMap(m => m.lecciones), faltan: cuFaltan(modulos), instT: CU_INST.find(x => x.id === c.inst)?.t || "Otros" });
  });
  lista.sort((a, b) => CU_INST.findIndex(x => x.id === a.inst) - CU_INST.findIndex(x => x.id === b.inst) || (a.kb?.orden || 9) - (b.kb?.orden || 9) || cuNat(a.t, b.t));
  return CU.arbol = lista;
}
// Partes numeradas que faltan (por ejemplo, una parte de la descarga que no está)
function cuFaltan(modulos) {
  const nums = new Map();
  modulos.forEach(m => { const a = m.crudo.match(/^(.*?\D)(\d{1,2})\s*$/) || m.crudo.match(/^()(\d{1,2})[.\s]/); if (a) nums.set(+a[2], a[1]); });
  if (nums.size < 3) return [];
  const max = Math.max(...nums.keys()), pref = [...nums.values()].find(Boolean) || "Módulo ", out = [];
  for (let k = 1; k < max; k++) if (!nums.has(k)) out.push((pref.trim() ? pref : "Módulo ") + k);
  return out.length <= 5 ? out : [];
}

// ---------------- Vistas ----------------
function vistaCursos(v) {
  if (CU.lista === null) { v.innerHTML = `<div class="page-head"><h1>Cursos</h1></div><p class="muted">Cargando…</p>`; cuCargar().then(() => { if (tab === "cursos") render(); }); return; }
  const cursos = cuArbol();
  const c = CU.curso && cursos.find(x => x.id === CU.curso);
  if (c) return cuVistaCurso(v, c);
  CU.curso = null;
  const insts = CU_INST.filter(i => cursos.some(c => c.inst === i.id));
  if (CU.inst && !insts.some(i => i.id === CU.inst)) CU.inst = "";
  const visibles = cursos.filter(c => !CU.inst || c.inst === CU.inst);
  const dv = cuDb();
  const grupos = insts.filter(i => !CU.inst || i.id === CU.inst).map(i => ({ i, cs: visibles.filter(c => c.inst === i.id) })).filter(g => g.cs.length);
  v.innerHTML = `
  <div class="page-head row" style="align-items:flex-start"><div class="grow"><h1>Cursos</h1><p class="lead">Tus cursos en video ordenados por instrumento: qué enseña cada lección, dónde practicarlo en la app y cómo enseñarlo a un alumno.</p></div>
    ${cursos.length && bibPuede() ? `<button class="btn sm ghost" id="cuAct" title="Volver a leer la carpeta">${ic("repetir", 14)}${CU.escaneando ? "Leyendo…" : "Actualizar"}</button>` : ""}</div>
  ${CU.escaneando ? `<div class="card soft cu-leyendo"><span class="cu-spin"></span><span id="cuProgTxt">${esc(CU.prog)}</span></div>` : ""}
  ${!cursos.length && !CU.escaneando ? cuVacioHTML() : ""}
  ${insts.length > 1 ? `<div class="pills cu-inst">${[["", "Todos"], ...insts.map(i => [i.id, i.t])].map(([id, t]) => `<button data-cui="${id}" class="${CU.inst === id ? "on" : ""}">${esc(t)}${id ? ` <span class="n">${cursos.filter(c => c.inst === id).length}</span>` : ""}</button>`).join("")}</div>` : ""}
  ${grupos.map(({ i, cs }) => `
    <div class="cu-grupo"><h2>${esc(i.t)}</h2>${cs.length > 1 ? `<p class="small muted">Orden sugerido para aprender o enseñar: ${cs.map(c => esc(c.t.split(":")[0])).join(" → ")}</p>` : ""}</div>
    <div class="cu-grid">${cs.map(c => cuTarjetaHTML(c, dv)).join("")}</div>`).join("")}
  ${cursos.length ? `<p class="small muted cu-pie">De la carpeta ${esc(CU.nombre)}. Los videos se abren desde tu compu, también los que están dentro de un .zip; no se sube nada. Lo que marcás como visto y tus notas se guardan en tu cuenta.</p>` : ""}
  <input type="file" id="cuDir" webkitdirectory multiple hidden>`;
  $("#cuAct") && ($("#cuAct").onclick = () => cuEscanear());
  $("#cuConectar") && ($("#cuConectar").onclick = () => cuConectar());
  $("#cuDir").onchange = e => e.target.files.length && cuDesdeInput(e.target.files);
  v.querySelectorAll("[data-cui]").forEach(b => b.onclick = () => { CU.inst = b.dataset.cui; render(); });
  v.querySelectorAll("[data-cur]").forEach(b => b.onclick = () => { CU.curso = b.dataset.cur; window.scrollTo(0, 0); render(); });
  v.querySelectorAll("[data-seguir]").forEach(b => b.onclick = ev => { ev.stopPropagation(); const c = cursos.find(x => x.id === b.dataset.seguir); CU.curso = c.id; cuAbrir(cuSiguiente(c).id); });
}
function cuVacioHTML() {
  if (!bibPuede()) return `<div class="card soft cu-vacio"><p>En este dispositivo no se puede leer una carpeta de la compu. Abrí Cursos en la compu con Chrome o Edge: lo que marques como visto y tus notas se sincronizan con tu cuenta.</p></div>`;
  return `<div class="card soft cu-vacio"><p>Conectá la carpeta donde están tus cursos (puede ser la misma de la biblioteca). La app busca los videos sueltos y los que están dentro de archivos .zip, sin descomprimir ni subir nada, y los ordena por instrumento, curso y módulo.</p>
    <button class="btn primary" id="cuConectar">${ic("subir", 16)}${BIB.raiz ? `Buscar cursos en ${esc(BIB.raiz.name)}` : "Conectar carpeta"}</button></div>`;
}
function cuSiguiente(c) {
  const dv = cuDb(); let ult = -1;
  c.lecciones.forEach((l, k) => { if (dv[l.id]?.v) ult = k; });
  return c.lecciones[ult + 1] || c.lecciones.find(l => !dv[l.id]?.v) || c.lecciones[0];
}
function cuTarjetaHTML(c, dv) {
  const vistas = c.lecciones.filter(l => dv[l.id]?.v).length, sig = c.lecciones.length ? cuSiguiente(c) : null;
  return `<div class="card cu-card" data-cur="${c.id}" tabindex="0" role="button">
    <div class="row cu-card-top"><span class="chip">${esc(c.kb?.nivel || c.instT)}</span><span class="grow"></span><span class="small muted">${c.modulos.length > 1 ? c.modulos.length + " módulos · " : ""}${c.total ? c.total + " lecciones" : c.pend.length + " partes en .zip"} · ${cuTam(c.tam)}</span></div>
    <h3>${esc(c.t)}</h3>
    <p class="small cu-card-s">${esc(c.kb?.s ? c.kb.s.split(". ")[0] + "." : "Curso de tu carpeta. Anotá de qué trata cada lección y la app lo recuerda.")}</p>
    <div class="bar"><i style="width:${c.total ? 100 * vistas / c.total : 0}%"></i></div>
    <div class="row cu-card-pie"><span class="small muted grow">${vistas ? `${vistas} de ${c.total} vistas` : c.pend.length && !c.total ? "Se prepara al abrirlo" : "Sin empezar"}</span>
      ${sig ? `<button class="btn sm ${vistas ? "primary" : "ghost"}" data-seguir="${c.id}">${ic("play", 14)}${vistas ? "Seguir" : "Empezar"}</button>` : ""}</div>
  </div>`;
}
function cuVistaCurso(v, c) {
  const dv = cuDb(), vistas = c.lecciones.filter(l => dv[l.id]?.v).length;
  const noVan = c.lecciones.filter(l => !l.ok).length;
  const temas = [...new Set(c.modulos.flatMap(m => m.temas))].map(cuTema).filter(Boolean);
  const lec = CU.lec && c.lecciones.find(l => l.id === CU.lec);
  if (!lec) CU.lec = null;
  v.innerHTML = `
  <button class="btn ghost sm cu-volver" id="cuVolver">${ic("atras", 16)}Cursos</button>
  <div class="cu-curso-cab">
    <div class="row" style="gap:6px"><span class="chip">${esc(c.instT)}</span>${c.kb?.nivel ? `<span class="chip">${esc(c.kb.nivel)}</span>` : ""}</div>
    <h1>${esc(c.t)}</h1>
    <p class="small muted">${c.modulos.length > 1 ? c.modulos.length + " módulos · " : ""}${c.total} lecciones · ${cuTam(c.tam)} · <span id="cuVistas">${vistas} vistas</span></p>
    <div class="bar cu-bar"><i id="cuBarra" style="width:${c.total ? 100 * vistas / c.total : 0}%"></i></div>
    ${c.faltan.length ? `<p class="cu-aviso">${ic("diana", 15)}Falta${c.faltan.length > 1 ? "n" : ""} en tu carpeta: ${esc(c.faltan.join(", "))}. Puede ser una parte de la descarga que no se bajó.</p>` : ""}
    ${noVan ? `<p class="cu-aviso">${ic("diana", 15)}${noVan} ${noVan === 1 ? "lección está" : "lecciones están"} en un formato que el navegador no reproduce (${esc([...new Set(c.lecciones.filter(l => !l.ok).map(l => l.ext.toUpperCase()))].join(", "))}). Podés bajarlas desde acá y abrirlas con VLC.</p>` : ""}
    ${CU.preparando === c.id ? `<div class="card soft cu-leyendo"><span class="cu-spin"></span><span id="cuProgTxt">${esc(CU.prog)}</span></div>` : c.pend.length ? `<div class="card soft cu-leyendo"><span class="grow">Hay ${c.pend.length} ${c.pend.length === 1 ? "parte" : "partes"} dentro de .zip que todavía no están en la lista.</span><button class="btn sm primary" id="cuPreparar">Preparar lecciones</button></div>` : ""}
  </div>
  ${lec ? cuReproductorHTML(lec, c) : ""}
  <div class="cu-cols">
    <div class="cu-modulos">${c.modulos.map(m => cuModuloHTML(m, c, dv)).join("")}</div>
    <aside class="cu-guia">
      ${c.kb ? `<div class="card"><h3>De qué trata</h3><p class="small">${esc(c.kb.s)}</p>
        <h3>Qué te deja</h3><ul class="small">${c.kb.aprende.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
      <div class="card"><h3>Para enseñarlo</h3><ul class="small">${c.kb.ensenar.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>` :
      `<div class="card"><h3>Sobre este curso</h3><p class="small">No tengo ficha de este curso. Anotá en «Tu nota» de qué trata cada lección: te sirve para repasar y para armar el plan de un alumno.</p></div>`}
      ${temas.length ? `<div class="card"><h3>Temas del curso</h3><div class="cu-chips">${temas.map(t => `<button class="chip cu-chip" data-tema="${t.id}">${esc(t.t)}</button>`).join("")}</div><div id="cuTemaInfo" class="small"></div></div>` : ""}
    </aside>
  </div>`;
  $("#cuVolver").onclick = () => { cuSoltarVideo(); CU.curso = null; CU.lec = null; render(); };
  $("#cuPreparar") && ($("#cuPreparar").onclick = () => cuPreparar(c));
  v.querySelectorAll("[data-mod]").forEach(h => h.onclick = () => {
    const k = h.dataset.mod; CU.cerrados.has(k) ? CU.cerrados.delete(k) : CU.cerrados.add(k);
    h.classList.toggle("cerrado"); h.nextElementSibling.style.display = h.classList.contains("cerrado") ? "none" : "";
  });
  v.querySelectorAll("[data-lec]").forEach(b => b.onclick = () => cuAbrir(b.dataset.lec));
  v.querySelectorAll("[data-pdf]").forEach(b => b.onclick = () => cuAbrirPDF(c, b.dataset.pdf, b));
  v.querySelectorAll("[data-tema]").forEach(b => b.onclick = () => {
    const t = cuTema(b.dataset.tema), box = $("#cuTemaInfo");
    v.querySelectorAll("[data-tema]").forEach(x => x.classList.toggle("on", x === b));
    box.innerHTML = cuTemaHTML(t, c); cuEnlazarTemas(box, c);
  });
  if (lec) cuEnlazarReproductor(lec, c);
}
function cuModuloHTML(m, c, dv) {
  const cerrado = CU.cerrados.has(m.id), vistas = m.lecciones.filter(l => dv[l.id]?.v).length;
  return `
  <div class="sec-head cu-mod-h ${cerrado ? "cerrado" : ""}" data-mod="${m.id}">${ic("chevron")}<span class="grow">${m.n ? `<span class="capn">${esc(m.n)}</span>` : ""}${esc(m.t || c.t)}</span><span class="n">${vistas}/${m.lecciones.length}</span></div>
  <div ${cerrado ? `style="display:none"` : ""}>
    ${m.temas.length ? `<div class="cu-chips cu-mod-temas">${m.temas.map(t => `<span class="chip">${esc(cuTema(t).t)}</span>`).join("")}</div>` : ""}
    <div class="list">${m.lecciones.map(l => `
      <button class="lrow lrow-btn cu-fila ${dv[l.id]?.v ? "visto" : ""} ${CU.lec === l.id ? "current" : ""}" data-lec="${l.id}" id="f-${l.id}">
        <span class="cu-check">${ic(dv[l.id]?.v ? "check" : "play", 14)}</span>
        <span class="grow"><span class="t">${l.n ? `<span class="capn">${esc(l.n)}</span>` : ""}${esc(l.t)}</span>${l.temas.length || l.cancion || dv[l.id]?.n ? `<small class="muted">${esc([l.cancion && "Canción", ...l.temas.filter(t => !l.cancion || t !== "cancion").slice(0, 2).map(t => cuTema(t).t), dv[l.id]?.n && "Con nota"].filter(Boolean).join(" · "))}</small>` : ""}</span>
        <span class="small muted cu-fmt">${l.ok ? cuTam(l.tam) : l.ext.toUpperCase()}</span>
      </button>`).join("")}
      ${m.pdfs.map(p => `<button class="lrow lrow-btn cu-fila cu-pdf" data-pdf="${p.id}"><span class="cu-check">${ic("libros", 14)}</span><span class="grow"><span class="t">${esc(p.t)}</span><small class="muted">Material en PDF</small></span><span class="small muted cu-fmt">PDF</span></button>`).join("")}
      ${m.pend.length ? `<div class="small muted" style="padding:10px 4px">Dentro de un .zip: tocá «Preparar lecciones» arriba.</div>` : ""}
    </div>
  </div>`;
}
function cuTemaHTML(t, c) {
  return `<div class="cu-tema"><b>${esc(t.t)}</b><p>${esc(t.nota)}</p>${t.ensenar ? `<p class="cu-ens"><b>Para enseñar:</b> ${esc(t.ensenar)}</p>` : ""}
    <div class="row" style="gap:6px">${t.oir ? `<button class="btn sm ghost" data-oir="${t.id}">${ic("parlante", 14)}Escuchar</button>` : ""}
    ${(t.app || []).map(([a, txt]) => `<button class="btn sm ghost" data-app="${a}">${ic("siguiente", 14)}${esc(txt)}</button>`).join("")}
    ${t.mapa ? `<button class="btn sm ghost" data-mapa="${t.mapa}">${ic("mapa", 14)}En el Mapa mental</button>` : ""}</div></div>`;
}
function cuEnlazarTemas(box, c) {
  box.querySelectorAll("[data-oir]").forEach(b => b.onclick = () => reproducirEjemplo(cuTema(b.dataset.oir).oir));
  box.querySelectorAll("[data-mapa]").forEach(b => b.onclick = () => cuIrMapa(b.dataset.mapa));
  box.querySelectorAll("[data-app]").forEach(b => b.onclick = () => cuIrApp(b.dataset.app, c));
}
function cuIrMapa(id) {
  const rama = MAPA.find(r => r.id === id || r.hojas.some(h => h.id === id));
  cuPausar(); MP.sel = id; MP.abiertas = new Set([...(MP.abiertas || []), rama?.id].filter(Boolean)); irA("mapa");
}
function cuIrApp(a, c) {
  cuPausar();
  if (a === "acordes" && typeof AC !== "undefined") AC.inst = c.inst === "piano" ? "piano" : c.inst === "bajo" ? "bajo" : "guitarra";
  if (a === "arpegios" && typeof cxAbrirArpegios === "function") return cxAbrirArpegios();
  if (a === "grabar" && typeof cxAbrirGrabar === "function") return cxAbrirGrabar();
  irA({ acordes: "acordes", ritmo: "ritmo", oido: "oido", canciones: "canciones", partituras: "partituras", arpegios: "partituras", grabar: "partituras" }[a] || a);
}

// ---------------- Reproductor ----------------
function cuReproductorHTML(l, c) {
  const k = c.lecciones.indexOf(l), nota = cuDb()[l.id]?.n || "", visto = !!cuDb()[l.id]?.v;
  return `<div class="card cu-player" id="cuPlayer">
    <div class="cu-media" id="cuMedia">${cuMediaHTML(l)}</div>
    <div class="cu-pinfo">
      <small class="muted">${esc([l.mod.t, `Lección ${k + 1} de ${c.lecciones.length}`].filter(Boolean).join(" · "))}</small>
      <h2>${l.n ? `<span class="capn">${esc(l.n)}</span>` : ""}${esc(l.t)}</h2>
      <div class="row cu-pbtns">
        <button class="btn sm ghost" id="cuAnt" ${k ? "" : "disabled"}>${ic("anterior", 14)}Anterior</button>
        <button class="btn sm ${visto ? "ghost" : "primary"}" id="cuVisto">${ic("check", 14)}${visto ? "Vista" : "Marcar vista"}</button>
        <button class="btn sm ghost" id="cuSig" ${k < c.lecciones.length - 1 ? "" : "disabled"}>Siguiente${ic("siguiente", 14)}</button>
        <span class="grow"></span>
        ${l.ok ? `<div class="pills cu-vel">${[0.75, 1, 1.25, 1.5].map(x => `<button data-vel="${x}" class="${CU.vel === x ? "on" : ""}">${String(x).replace(".", ",")}×</button>`).join("")}</div>` : ""}
      </div>
      ${l.temas.length ? `<div class="cu-ptemas">${l.temas.slice(0, 3).map(id => cuTemaHTML(cuTema(id), c)).join("")}</div>` : ""}
      <label class="cu-nota"><span class="small muted">Tu nota sobre esta lección</span><textarea id="cuNota" rows="2" placeholder="Qué se ve, en qué minuto, qué te costó…">${esc(nota)}</textarea></label>
      <button class="btn sm ghost" id="cuTarea">${ic("hoy", 14)}Agregar a mis tareas</button>
    </div>
  </div>`;
}
function cuMediaHTML(l) {
  if (CU.cargando?.id === l.id) return `<div class="cu-cargando"><span class="cu-spin"></span><span>Preparando el video… <b id="cuPct">${Math.round(CU.cargando.p * 100)}%</b></span><div class="bar"><i id="cuPctBar" style="width:${CU.cargando.p * 100}%"></i></div><small class="muted">Está dentro de un .zip: se descomprime en la memoria, sin guardar nada.</small></div>`;
  if (CU.error && CU.urlDe === l.id) return `<div class="cu-cargando"><span>${esc(CU.error)}</span></div>`;
  if (!l.ok) return `<div class="cu-cargando"><b>El navegador no reproduce ${esc(l.ext.toUpperCase())}.</b><span class="small muted">${l.ref.j === undefined ? `Está en tu carpeta: ${esc(CU.lista[l.ref.i].r)}. Abrilo con VLC.` : "Bajalo ya descomprimido y abrilo con VLC o el reproductor de Windows."}</span>
    ${l.ref.j !== undefined ? `<button class="btn sm primary" id="cuBajar">${ic("bajar", 14)}Bajar el video (${cuTam(l.tam)})</button>` : ""}</div>`;
  if (CU.url && CU.urlDe === l.id) return `<video id="cuVideo" src="${CU.url}" controls playsinline preload="metadata"></video>`;
  return `<div class="cu-cargando"><span class="cu-spin"></span></div>`;
}
function cuPintarMedia(l, c) { const box = document.getElementById("cuMedia"); if (!box) return; box.innerHTML = cuMediaHTML(l); cuEnlazarVideo(l, c); }
function cuEnlazarReproductor(l, c) {
  const k = c.lecciones.indexOf(l);
  $("#cuAnt").onclick = () => cuAbrir(c.lecciones[k - 1].id);
  $("#cuSig").onclick = () => cuAbrir(c.lecciones[k + 1].id);
  $("#cuVisto").onclick = () => cuMarcar(l, !cuDb()[l.id]?.v);
  $("#cuNota").onchange = e => { const d = cuDb(); const x = d[l.id] ||= {}; x.n = e.target.value.trim(); if (!x.n) delete x.n; if (!x.v && !x.n) delete d[l.id]; guardar(); };
  $("#cuTarea").onclick = () => {
    const t = cuTema(l.temas[0]);
    db.tareas.push({ id: uid(), asignadaA: db.usuarioActual, asignadaPor: null, titulo: `Curso: ${l.t}`, area: t?.area || null, descripcion: [c.t, l.mod.t].filter(Boolean).join(" · "), vence: null, estado: "pendiente", creada: new Date().toISOString() });
    guardar(); toast("Agregada a tus tareas de Hoy");
  };
  document.querySelectorAll("#cuPlayer [data-vel]").forEach(b => b.onclick = () => { CU.vel = +b.dataset.vel; const vid = $("#cuVideo"); if (vid) vid.playbackRate = CU.vel; document.querySelectorAll("#cuPlayer [data-vel]").forEach(x => x.classList.toggle("on", x === b)); });
  cuEnlazarTemas($("#cuPlayer"), c);
  cuEnlazarVideo(l, c);
}
function cuEnlazarVideo(l, c) {
  $("#cuBajar") && ($("#cuBajar").onclick = () => cuBajar(l));
  const vid = $("#cuVideo"); if (!vid) return;
  vid.playbackRate = CU.vel;
  vid.onloadedmetadata = () => { if (CU.t > 1 && CU.t < vid.duration - 2) vid.currentTime = CU.t; vid.playbackRate = CU.vel; if (CU.auto) { CU.auto = false; vid.play().catch(() => {}); } };
  let ult = null;
  vid.ontimeupdate = () => {
    const t = vid.currentTime; CU.t = t;
    if (!vid.paused && ult !== null) { const d = (t - ult) / (vid.playbackRate || 1); if (d > 0 && d < 3) cuSumarSegundos(d, l); }
    ult = t;
    if (vid.duration && t / vid.duration > 0.9 && !cuDb()[l.id]?.v) cuMarcar(l, true, true);
  };
  vid.onseeking = () => { ult = null; };
  vid.onerror = () => { CU.error = "No se pudo reproducir este video en el navegador (puede ser el códec). Bajalo y abrilo con VLC."; box(); };
  const box = () => { const b = $("#cuMedia"); if (b) b.innerHTML = `<div class="cu-cargando"><span>${esc(CU.error)}</span><button class="btn sm primary" id="cuBajar">${ic("bajar", 14)}Bajar el video</button></div>`; $("#cuBajar").onclick = () => cuBajar(l); };
  vid.onended = () => { const k = c.lecciones.indexOf(l); if (k < c.lecciones.length - 1) toast("Lección terminada. Tocá Siguiente para seguir."); };
}
// Cada minuto de video visto suma a tu práctica del día (tipo "curso")
function cuSumarSegundos(d, l) {
  CU.seg += d; if (CU.seg < 60) return;
  CU.seg -= 60;
  const area = cuTema(l.temas[0])?.area || "tecnica";
  let s = db.sesiones.find(s => s.usuarioId === db.usuarioActual && s.fecha === hoyISO() && s.tipo === "curso");
  if (!s) { s = { id: uid(), usuarioId: db.usuarioActual, fecha: hoyISO(), minutos: 0, bloques: [], notas: "", animo: null, tipo: "curso" }; db.sesiones.push(s); }
  s.minutos += 1;
  let b = s.bloques.find(b => b.area === area);
  if (!b) { b = { area, nivel: miProgreso()[area]?.nivel || 1, titulo: "Cursos en video", minutos: 0, completado: true }; s.bloques.push(b); }
  b.minutos += 1; guardar();
}
function cuMarcar(l, si, auto) {
  const d = cuDb(); const x = d[l.id] ||= {};
  if (si) { x.v = 1; x.f = hoyISO(); } else { delete x.v; delete x.f; }
  if (!x.v && !x.n) delete d[l.id];
  guardar();
  const fila = document.getElementById("f-" + l.id); if (fila) { fila.classList.toggle("visto", !!si); fila.querySelector(".cu-check").innerHTML = ic(si ? "check" : "play", 14); }
  const b = $("#cuVisto"); if (b) { b.className = `btn sm ${si ? "ghost" : "primary"}`; b.innerHTML = `${ic("check", 14)}${si ? "Vista" : "Marcar vista"}`; }
  const c = l.curso, vistas = c.lecciones.filter(y => d[y.id]?.v).length;
  if ($("#cuVistas")) $("#cuVistas").textContent = `${vistas} vistas`;
  if ($("#cuBarra")) $("#cuBarra").style.width = `${100 * vistas / c.total}%`;
  const h = document.querySelector(`[data-mod="${l.mod.id}"] .n`); if (h) h.textContent = `${l.mod.lecciones.filter(y => d[y.id]?.v).length}/${l.mod.lecciones.length}`;
  if (auto) toast("Marcada como vista");
}
function cuPausar() { const vid = document.getElementById("cuVideo"); if (vid) vid.pause(); }
function cuSoltarVideo() { cuPausar(); if (CU.url) URL.revokeObjectURL(CU.url); CU.url = null; CU.urlDe = null; CU.error = ""; CU.t = 0; }
// Blob de un archivo de la lista (suelto, dentro de un .zip o de un .zip dentro de otro)
async function cuBlob(ref, tipo, avance) {
  const it = CU.lista[ref.i]; const f = await cuArchivo(it.r);
  if (ref.j === undefined) return f;
  const e = it.z[ref.j];
  if (ref.k === undefined) return cuEntrada(f, e, tipo, avance);
  const ie = e.a[ref.k], ib = await cuInterno(f, e);
  return ib ? cuEntrada(ib, ie, tipo, avance) : cuExtraerAnidado(f, e, ie, tipo, avance);
}
const cuTipo = ext => ({ mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime", mkv: "video/webm", ogv: "video/ogg", pdf: "application/pdf" })[ext] || "application/octet-stream";
async function cuAbrir(id) {
  const c = cuArbol().find(x => x.id === CU.curso); const l = c?.lecciones.find(x => x.id === id); if (!l) return;
  cuSoltarVideo(); CU.lec = id; CU.auto = true;
  const token = ++CU.token;
  const sinZip = l.ref.j === undefined || (CU.lista[l.ref.i].z[l.ref.j].m === 0 && l.ref.k === undefined);
  CU.cargando = l.ok && !sinZip ? { id, p: 0 } : null;
  render(); document.getElementById("cuPlayer")?.scrollIntoView({ behavior: "smooth", block: "start" });
  if (!l.ok) return;
  try {
    let ultimo = 0;
    const blob = await cuBlob(l.ref, cuTipo(l.ext), p => {
      if (token !== CU.token || !CU.cargando) return; CU.cargando.p = p;
      const ahora = performance.now(); if (ahora - ultimo < 120) return; ultimo = ahora;
      const a = document.getElementById("cuPct"), b = document.getElementById("cuPctBar"); if (a) a.textContent = Math.round(p * 100) + "%"; if (b) b.style.width = p * 100 + "%";
    });
    if (token !== CU.token) return;
    CU.cargando = null; CU.url = URL.createObjectURL(blob); CU.urlDe = id;
  } catch (e) { if (token !== CU.token) return; CU.cargando = null; CU.urlDe = id; CU.error = e.message || String(e); }
  if (tab === "cursos") cuPintarMedia(l, c);
}
async function cuBajar(l) {
  const b = $("#cuBajar"); if (b) { b.disabled = true; b.textContent = "Preparando…"; }
  try {
    const blob = await cuBlob(l.ref, "", p => { if (b) b.textContent = `Preparando… ${Math.round(p * 100)}%`; });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = l.nombre; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast("Listo: está en tu carpeta de Descargas");
  } catch (e) { toast(e.message || String(e)); }
  if (b) { b.disabled = false; b.innerHTML = `${ic("bajar", 14)}Bajar el video`; }
}
async function cuAbrirPDF(c, id, boton) {
  const p = c.modulos.flatMap(m => m.pdfs).find(x => x.id === id); if (!p) return;
  boton?.classList.add("cargando");
  try {
    const blob = await cuBlob(p.ref, "application/pdf");
    cuPausar(); BIB.virtuales["cu-" + id] = { id: "cu-" + id, titulo: p.t, autor: c.t, partes: [], paginas: "pdf", leer: async () => blob.arrayBuffer() };
    L.volver = "cursos"; irA("libros"); await abrirLector(BIB.virtuales["cu-" + id], null);
  } catch (e) { toast(e.message || String(e)); }
  boton?.classList.remove("cargando");
}
// Partes dentro de un .zip comprimido dentro de otro .zip: se recorren una vez y se guarda el índice
async function cuPreparar(c) {
  if (CU.preparando) return;
  if (BIB.raiz && !CU.memoria && !(await bibPermiso())) { toast("Sin permiso para leer la carpeta"); return; }
  CU.preparando = c.id; CU.prog = "Preparando…"; render();
  const pend = [...c.pend];
  for (let n = 0; n < pend.length; n++) {
    const { i, j } = pend[n], it = CU.lista[i], e = it.z[j];
    try {
      const f = await cuArchivo(it.r);
      e.a = (await cuIndiceAnidado(f, e, p => cuProgreso(`Leyendo ${cuSinExt(e.n.split("/").pop())} (${n + 1} de ${pend.length}): ${Math.round(p * 100)}%`))).filter(x => cuRelevante(x.n) && cuExt(x.n) !== "zip");
    } catch (err) { toast(`No pude leer ${e.n}: ${err.message || err}`); e.a = []; }
  }
  CU.arbol = null; CU.preparando = null; await cuGuardarLista(); render();
}
