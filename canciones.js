// =====================================================================
//  CANCIONES: lector de cifrados en texto plano (lacuerda, Cifra Club,
//  Ultimate Guitar). Separa acordes, letra, secciones y tablaturas;
//  detecta la tonalidad, explica las funciones, transporta y toca.
//  Reusa el lector de acordes de audio.js y los dibujos de acordes.js.
// =====================================================================
const CN = { vista: "lista", id: null, notacion: "orig", inst: "guitarra", tam: 15, scroll: 0, vel: 2, sonando: null, pop: null, borrador: null };

// ---------------- Reconocer acordes ----------------
const CN_RAIZ = /^(Do|Re|Mi|Fa|Sol|La|Si|[A-G])(#|b|♯|♭)?/;
const CN_RE_AC = /^(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?(?:maj|min|dim|aug|aum|sus|add|m|M|°|º|ø|\+|-|Δ|\d|\(|\)|#|b|♯|♭|,|\.|\/(?=\d))*(?:\/(?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?)?$/;
const CN_AMBIG = new Set(["A", "E", "La", "Mi", "Si", "Sol", "Do", "Re", "Fa"]);
const CN_EXTRA = /^(x\d*|\d+x|\d+|%|-+|–|—|\/+|\.+|N\.?C\.?|\*+|\|\|?:?|:\|\|?|x)$/i;
const CN_LAT2PC = { Do: 0, Re: 2, Mi: 4, Fa: 5, Sol: 7, La: 9, Si: 11, C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const CN_SOST = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const CN_BEM = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const CN_LAT = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
const esAcordeTxt = w => CN_RE_AC.test(w);

function pcDeRaiz(m) { // m: match de CN_RAIZ
  const acc = m[2] === "#" || m[2] === "♯" ? 1 : m[2] === "b" || m[2] === "♭" ? -1 : 0;
  return (CN_LAT2PC[m[1]] + acc + 12) % 12;
}
// Variantes de cifrado (brasileñas, con paréntesis, etc.) → tipos que entiende la app
const CN_NORM = [
  [/^(M|maj)$/, "M"], [/^(7M|M7|maj7|7maj|Δ7?)$/, "maj7"], [/^(7M|maj7|M7)\(?9\)?$|^maj9$/, "maj9"],
  [/^m\(?(7M|M7|maj7)\)?$|^mmaj7$/, "mMaj7"], [/^m7\(?(b5|-5|♭5)\)?$|^ø7?$|^m7b5$/, "m7b5"],
  [/^(dim|°|º)7$/, "dim7"], [/^(dim|°|º)$/, "dim"], [/^(\+|aug|aum|5\+|\(#5\)|#5|\(\+5\)|\+5)$/, "aum"],
  [/^7\(?9\)?$|^9$/, "9"], [/^7\(?(b9|-9|♭9)\)?$/, "7b9"], [/^7\(?(#9|\+9|♯9)\)?$/, "7#9"], [/^7\(?13\)?$|^13$/, "13"],
  [/^m7\(?9\)?$|^m9$/, "m9"], [/^m7\(?11\)?$|^m11$/, "m11"], [/^\(?add9\)?$|^\(9\)$|^2$|^add2$/, "add9"],
  [/^4$|^sus4?$|^\(4\)$|^sus\(4\)$/, "sus4"], [/^7\(?4\)?$|^7\/4$|^7sus4?$/, "7sus4"], [/^sus2$|^\(2\)$/, "sus2"],
  [/^m6$|^m\(6\)$/, "m6"], [/^6$|^6\/9$|^69$|^6\(9\)$/, "6"], [/^5$/, "5"], [/^7$/, "7"], [/^(m|min|-)$/, "m"], [/^(m7|min7|-7)$/, "m7"],
  [/^m\(?add9\)?$|^m\(9\)$|^m2$/, "m"], [/^$/, "M"],
];
function parsearAc(txt) {
  const m = txt.match(CN_RAIZ); if (!m) return null;
  const pc = pcDeRaiz(m); let resto = txt.slice(m[0].length), bajoPc = null;
  const sl = resto.match(/\/((?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?)$/);
  if (sl) { bajoPc = pcDeRaiz(sl[1].match(CN_RAIZ)); resto = resto.slice(0, -sl[0].length); }
  let tipo = null, aprox = false;
  for (const [re, t] of CN_NORM) if (re.test(resto)) { tipo = t; break; }
  if (!tipo) { const p = Sonido.parseAcorde(R_EN[pc] + resto); if (p) tipo = p.tipo; }
  if (!tipo) { aprox = true; tipo = /^m(?!aj)/.test(resto) ? (/7/.test(resto) ? "m7" : "m") : /7/.test(resto) ? "7" : /°|º|dim/.test(resto) ? "dim" : "M"; }
  if (bajoPc === pc) bajoPc = null;
  return { pc, tipo, bajoPc, aprox, txt };
}

// ---------------- Leer el texto ----------------
const CN_SECCIONES = /^\s*\[?\s*(intro(ducci[oó]n)?|estrofa|verso|coro|estribillo|puente|solo|punteo|riff|final|outro|interludio|pre-?coro|pre-?estribillo|arreglo|parte|refr[aã]o|primeira|segunda|terceira|ponte|verse|chorus|bridge|pre-?chorus|instrumental|interlude|coda|tablatura|tab|rasgueo|base|fin|repite|repetir|dedilhado|ritmo)\b/i;
function colonFuera(s) { let d = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === "(" || c === "[") d++; else if (c === ")" || c === "]") d = Math.max(0, d - 1); else if (c === ":" && d === 0) return i; } return -1; }
function segmentar(linea) {
  const segs = []; const n = linea.length; let i = 0;
  while (i < n) {
    const c = linea[i];
    if (c === " " || c === "\t") { i++; continue; }
    if (c === "(") { const j = linea.indexOf(")", i); const fin = j < 0 ? n : j + 1;
      const den = j < 0 ? [] : segmentar(linea.slice(i + 1, j)); // "(G - Em - C) x2": los acordes de adentro también cuentan
      if (den.filter(s => s.k === "ac").length > 1 && den.every(s => s.k !== "pal")) { segs.push({ col: i, txt: "(", k: "otro" }, ...den.map(s => ({ ...s, col: s.col + i + 1 })), { col: j, txt: ")", k: "otro" }); i = fin; continue; }
      segs.push({ col: i, txt: linea.slice(i, fin), k: "otro" }); i = fin; continue; }
    if ("[]|".includes(c)) { segs.push({ col: i, txt: c, k: "otro" }); i++; continue; }
    let j = i;
    while (j < n && !" \t[]|".includes(linea[j])) { if (linea[j] === "(") { const q = linea.indexOf(")", j); j = q < 0 ? n : q + 1; } else j++; }
    let w = linea.slice(i, j); const may = w.replace(/^(DO|RE|MI|FA|SOL|LA|SI)(?=$|[^A-Z])/, x => x[0] + x.slice(1).toLowerCase()).replace(/\/(DO|RE|MI|FA|SOL|LA|SI)(?=[#b]?$)/, x => x.slice(0, 2) + x.slice(2).toLowerCase());
    if (may !== w && esAcordeTxt(may)) w = may; // "SOL#", "FAm7": solfeo en mayúsculas
    segs.push({ col: i, txt: w, k: esAcordeTxt(w) ? "ac" : CN_EXTRA.test(w) ? "otro" : "pal" });
    i = j;
  }
  return segs;
}
function clasificarAcordes(linea) {
  if (!linea.trim()) return null;
  const segs = segmentar(linea); const ac = segs.filter(s => s.k === "ac"), pal = segs.filter(s => s.k === "pal");
  if (!ac.length) return null;
  if (!(pal.length === 0 || (ac.length >= 3 && pal.length <= 1))) return null;
  if (pal.length && ac.every(s => CN_AMBIG.has(s.txt))) return null;
  if (!pal.length && ac.length === 1 && CN_AMBIG.has(ac[0].txt) && /[a-záéíóúñ]{3,}/.test(linea)) return null;
  pal.forEach(s => s.k = "otro");
  return segs;
}
// Rótulos de cuerda que aparecen en los cifrados: "e|", "E:", "e1|", "1)", "I(e)", "VI(E) -|", "(Mi)", "Sol|", "B -"…
const CN_CUERDA_LAT = { do: "C", re: "D", mi: "E", fa: "F", sol: "G", la: "A", si: "B" };
const CN_RE_TAB = /^(\s*(?:(?:[IVX]{1,3}|[1-7])\s*[).:]?\s*)?\(?\s*((?:[A-Ga-g]|[Dd]o|[Rr]e|[Mm]i|[Ff]a|[Ss]ol|[Ll]a|[Ss]i)[#b♯♭]?)?\s*\)?\s*[1-7]?\s*)([|:]{0,2})(.*)$/;
function lineaTab(s) {
  const m = s.match(CN_RE_TAB); if (!m) return null;
  const cuerpo = m[4].replace(/\s+$/, ""); const guiones = (cuerpo.match(/[-—–]/g) || []).length;
  if (!m[3] && !/^[-—–]/.test(cuerpo)) return null;
  if (guiones < 6 || guiones / Math.max(1, cuerpo.length) < 0.4) return null;
  if (/[a-zA-Z]{3,}/.test(cuerpo)) return null;
  let nombre = m[2] || ""; const lat = CN_CUERDA_LAT[nombre.replace(/[#b♯♭]$/, "").toLowerCase()];
  if (lat && nombre.length > 1) nombre = (nombre[0] === nombre[0].toLowerCase() && lat === "E" ? "e" : lat) + nombre.slice(nombre.replace(/[#b♯♭]$/, "").length).replace("♯", "#").replace("♭", "b");
  return { nombre, cuerpo: cuerpo.replace(/[—–]/g, "-"), ini: m[1].length + m[3].length };
}
const CN_AFIN = { 6: [64, 59, 55, 50, 45, 40], 7: [64, 59, 55, 50, 45, 40, 35], 4: [43, 38, 33, 28], 5: [43, 38, 33, 28, 23] };
const CN_ETIQ = { 6: ["e", "B", "G", "D", "A", "E"], 7: ["e", "B", "G", "D", "A", "E", "B"], 4: ["G", "D", "A", "E"], 5: ["G", "D", "A", "E", "B"] };
function armarTab(lineas) {
  const n = lineas.length; const base = (CN_AFIN[n] || CN_AFIN[6].slice(0, n)).slice(); let nota = "";
  const etq = lineas.map(l => l.nombre); const esperado = CN_ETIQ[n] || [];
  if (etq.every(Boolean) && esperado.length) {
    const malas = etq.map((e, i) => e.toUpperCase() !== esperado[i].toUpperCase() ? i : -1).filter(i => i >= 0);
    if (malas.length && malas.length <= 2) malas.forEach(i => { // afinaciones alternativas (Drop D, etc.)
      const pc = pcDeRaiz(etq[i].replace(/^./, c => c.toUpperCase()).match(CN_RAIZ)); let d = ((pc - base[i]) % 12 + 12) % 12; if (d > 6) d -= 12; base[i] += d;
    });
    else if (malas.length > 2) nota = "Las cuerdas venían mal rotuladas; la leí con afinación estándar.";
  }
  const notas = [];
  lineas.forEach((l, s) => {
    const re = /\d+/g; let m;
    while ((m = re.exec(l.cuerpo))) {
      let f = +m[0]; if (m[0].length > 2 || f > 24) continue;
      const antes = l.cuerpo[m.index - 1] || "", despues = l.cuerpo[m.index + m[0].length] || "";
      notas.push({ col: m.index, len: m[0].length, s, f, midi: base[s] + f, ligado: /[hHpP\/\\]/.test(antes), bend: /[\^bB]/.test(despues) });
    }
  });
  notas.sort((a, b) => a.col - b.col || a.s - b.s);
  const ancho = Math.max(...lineas.map(l => l.cuerpo.length));
  return { lineas, afin: base, etiquetas: base.map((m, i) => i === 0 && n >= 6 ? CN_SOST[m % 12].toLowerCase() : CN_SOST[m % 12]), notas, ancho, nota, ini: lineas[0].ini || 0,
    timbre: n <= 5 && base[0] < 50 ? "bajo" : "guitarra" };
}

// Lo copiado de una página puede traer caracteres que no se ven (espacios de ancho cero, espacios duros) y tapan el primer acorde del renglón
const CN_INVISIBLES = /[\p{Cf}\u0000-\u0008\u000B-\u001F\u007F-\u009F\u034F\u115F\u1160\u3164\uFE00-\uFE0F]/gu;
function leerCancion(texto) {
  const crudas = String(texto || "").replace(/\r\n?/g, "\n").replace(CN_INVISIBLES, "").replace(/[\p{Zs}\u2800]/gu, " ").replace(/\t/g, "    ").split("\n");
  const out = []; let i = 0, ultimoTitulo = "", parteTab = 0, meta = {};
  const push = o => out.push(o);
  while (i < crudas.length) {
    const l = crudas[i].replace(/\s+$/, "");
    if (!l.trim()) { push({ t: "vacia" }); i++; continue; }
    // tablaturas: 4 a 7 renglones seguidos
    if (lineaTab(l)) {
      let j = i; const run = [];
      while (j < crudas.length && lineaTab(crudas[j])) run.push(lineaTab(crudas[j++]));
      if (run.length >= 4) {
        const tam = run.length <= 7 ? run.length : run.length % 6 === 0 ? 6 : run.length % 4 === 0 ? 4 : run.length;
        const previa = out[out.length - 1]; const sobre = previa?.t === "ac" && tam === run.length ? previa : null;
        if (sobre) sobre.sobreTab = true; // los acordes escritos arriba de la tablatura se dibujan dentro de ella, alineados
        for (let k = 0; k < run.length; k += tam) push({ t: "tab", tab: armarTab(run.slice(k, k + tam)), titulo: ultimoTitulo, parte: ++parteTab, acs: k === 0 ? sobre : null });
        i = j; continue;
      }
    }
    // datos del cifrado
    const mg = l.match(/^\s*(tempo|comp[aá]s|estilo|forma)\s*:/i);
    if (mg) { // "Tempo: 120 · Compás: 4/4 · Estilo: rock" y "Forma: Intro A A B A" (los usa la grilla de tempo)
      const t = l.match(/tempo\s*:?\s*(\d{2,3})/i), cm = l.match(/comp[aá]s\s*:?\s*(\d{1,2}\/\d{1,2})/i), es = l.match(/estilo\s*:\s*([^·|,]+)/i), fo = l.match(/forma\s*:\s*([^·|]+)/i);
      if (t) meta.tempo = +t[1]; if (cm) meta.compas = cm[1]; if (es) meta.estilo = es[1].trim(); if (fo) meta.forma = fo[1].trim();
      push({ t: "meta", txt: l.trim() }); i++; continue;
    }
    const mc = l.match(/^\s*(capo|capodastro|capotraste|cejilla)\b[^0-9]{0,20}(\d{1,2})/i);
    if (mc) { meta.capo = +mc[2]; push({ t: "meta", txt: l.trim() }); i++; continue; }
    const mt = l.match(/^\s*(tono|tom|tonalidad|key)\s*:\s*(\S+)/i);
    if (mt) { meta.tono = mt[2]; push({ t: "meta", txt: l.trim() }); i++; continue; }
    if (/^\s*(afinaci[oó]n|afina[cç][aã]o|tuning|fuente)\s*:/i.test(l)) { push({ t: "meta", txt: l.trim() }); i++; continue; }
    // encabezados de sección
    const previa = out.length ? out[out.length - 1] : null;
    const bracket = l.match(/^\s*\[([^\]]+)\]\s*(.*)$/);
    if (bracket && !clasificarAcordes(bracket[1])) {
      ultimoTitulo = bracket[1].trim(); parteTab = 0; push({ t: "sec", txt: ultimoTitulo });
      if (bracket[2].trim()) crudas.splice(i + 1, 0, " ".repeat(l.indexOf(bracket[2])) + bracket[2]);
      i++; continue;
    }
    const c0 = colonFuera(l); // "Parte B:" justo después de un renglón de acordes también es sección (con dos puntos y título corto)
    const rotulo = c0 >= 0 && l.slice(0, c0).trim().split(/\s+/).length <= 4 && (!l.slice(c0 + 1).trim() || clasificarAcordes(l.slice(c0 + 1)));
    if (CN_SECCIONES.test(l) && (previa?.t !== "ac" || rotulo)) {
      const c = colonFuera(l); let titulo = l.trim(), resto = "";
      if (c >= 0) { titulo = l.slice(0, c).trim(); resto = l.slice(c + 1); }
      else {
        const m = l.match(CN_SECCIONES); const tras = l.slice(m[0].length).replace(/^\s*\d*\s*/, "");
        if (tras && clasificarAcordes(tras)) { titulo = l.slice(0, l.length - tras.length).trim(); resto = tras; }
      }
      const corto = titulo.replace(/\([^)]*\)/g, "").trim().split(/\s+/).length <= 4;
      if (c >= 0 || corto || !resto) {
        ultimoTitulo = titulo.replace(/[\[\]]/g, "").trim(); parteTab = 0; push({ t: "sec", txt: ultimoTitulo });
        if (resto.trim()) crudas.splice(i + 1, 0, " ".repeat(Math.max(0, l.length - resto.length)) + resto);
        i++; continue;
      }
    }
    const segs = clasificarAcordes(l);
    if (segs) { push({ t: "ac", segs, crudo: l }); i++; continue; }
    if (/^[^a-z]{0,40}:$/i.test(l.trim()) && l.trim().length < 40 && !/[,.;]/.test(l)) { ultimoTitulo = l.trim().slice(0, -1); parteTab = 0; push({ t: "sec", txt: ultimoTitulo }); i++; continue; }
    push({ t: "letra", txt: l }); i++;
  }
  // numerar acordes en orden de lectura
  const acordes = [];
  out.forEach((o, k) => { if (o.t === "ac") o.segs.forEach(s => { if (s.k === "ac") { s.i = acordes.length; s.ac = parsearAc(s.txt); acordes.push({ ...s.ac, linea: k, txt: s.txt, i: s.i }); } }); });
  const lat = acordes.filter(a => /^(Do|Re|Mi|Fa|Sol|La|Si)/.test(a.txt)).length;
  return { lineas: out, acordes, meta, notacion: lat > acordes.length / 2 ? "lat" : "en", tabs: out.filter(o => o.t === "tab") };
}

// ---------------- Tonalidad y funciones ----------------
const CN_DIAT = { M: [[0, "M"], [2, "m"], [4, "m"], [5, "M"], [7, "M"], [9, "m"], [11, "dim"]], m: [[0, "m"], [2, "dim"], [3, "M"], [5, "m"], [7, "m"], [8, "M"], [10, "M"]] };
const CN_DOM = ["7", "9", "13", "7b9", "7#9", "7sus4"];
const claseAc = t => ["m", "m7", "m6", "m9", "m11", "mMaj7"].includes(t) ? "m" : ["dim", "dim7", "m7b5"].includes(t) ? "dim" : t === "aum" ? "aum" : t === "5" ? "5" : "M";
// Si el cifrado dice la tonalidad ("Tono: Gm"), manda eso; si no, se deduce de los acordes
function tonoDe(L) {
  const m = String(L.meta.tono || "").match(/^((?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])[#b♯♭]?)(m(?!aj))?/);
  const p = m && parsearAc(m[1]); if (p) return { pc: p.pc, modo: m[2] ? "m" : "M", s: 99, seguro: true, escrito: true };
  return detectarTono(L.acordes.filter(a => a.pc !== undefined));
}
function detectarTono(acs) {
  const v = acs.filter(Boolean); if (!v.length) return null;
  let mejor = null, segundo = null;
  for (let t = 0; t < 12; t++) for (const modo of ["M", "m"]) {
    let s = 0;
    v.forEach(a => {
      const d = (a.pc - t + 12) % 12, c = claseAc(a.tipo);
      const ok = CN_DIAT[modo].some(([g, q]) => g === d && (q === c || c === "5")) || (modo === "m" && d === 7 && c === "M");
      s += ok ? 1 : -0.5;
      if (d === 0 && (c === (modo === "M" ? "M" : "m") || c === "5")) s += 0.5;
      if (CN_DOM.includes(a.tipo) && d === 7) s += 0.4;
    });
    const tonica = a => a && (a.pc - t + 12) % 12 === 0 && [modo === "M" ? "M" : "m", "5"].includes(claseAc(a.tipo));
    if (tonica(v[0])) s += 2; if (tonica(v[v.length - 1])) s += 2;
    const r = { pc: t, modo, s };
    if (!mejor || s > mejor.s) { segundo = mejor; mejor = r; } else if (!segundo || s > segundo.s) segundo = r;
  }
  mejor.seguro = !segundo || mejor.s - segundo.s >= 2;
  return mejor;
}
const usaBemoles = t => t.modo === "M" ? [5, 10, 3, 8, 1].includes(t.pc) : [2, 7, 0, 5, 10, 3].includes(t.pc);
function nombreNotaCn(pc, tono, lat = false) {
  let bem = tono ? usaBemoles(tono) : false;
  if (tono && [1, 3, 8, 10].includes((pc - tono.pc + 12) % 12)) bem = true;
  const n = (bem ? CN_BEM : CN_SOST)[pc];
  return lat ? CN_LAT[n[0]] + n.slice(1) : n;
}
const nombreTono = (t, lat = true) => t ? `${nombreNotaCn(t.pc, t, lat)} ${t.modo === "M" ? "mayor" : "menor"}` : "—";
const CN_ROM = ["I", "♭II", "II", "♭III", "III", "IV", "♯IV", "V", "♭VI", "VI", "♭VII", "VII"];
function romano(a, t) {
  if (!a || !t) return "?";
  const d = (a.pc - t.pc + 12) % 12, c = claseAc(a.tipo); let r = CN_ROM[d];
  if (c === "m" || c === "dim") r = r.toLowerCase();
  r += { dim: "°", dim7: "°7", m7b5: "ø7", aum: "+", maj7: "maj7", maj9: "maj7", m7: "7", m9: "7", m11: "7", mMaj7: "(maj7)", m6: "6", "6": "6" }[a.tipo] ?? (CN_DOM.includes(a.tipo) ? "7" : "");
  if (a.bajoPc !== null && a.bajoPc !== undefined) { const iv = (a.bajoPc - a.pc + 12) % 12; r += iv === 3 || iv === 4 ? "⁶" : iv === 7 ? "⁶₄" : iv === 10 || iv === 11 ? "²" : ""; }
  return r;
}
function funcionAc(a, t, sig) {
  const d = (a.pc - t.pc + 12) % 12, c = claseAc(a.tipo), dom = CN_DOM.includes(a.tipo);
  const diat = CN_DIAT[t.modo].some(([g, q]) => g === d && (q === c || c === "5"));
  const nombreDe = pc => { const x = CN_DIAT[t.modo].find(([g]) => g === (pc - t.pc + 12) % 12); return x ? romano({ pc, tipo: x[1] === "m" ? "m" : x[1] === "dim" ? "dim" : "M", bajoPc: null }, t) : null; };
  if (dom && !(d === 7)) {
    const dest = (a.pc + 5) % 12, rn = nombreDe(dest);
    if (rn && dest !== t.pc) return { txt: `Dominante secundaria (V7/${rn})`, det: `Es el V7 de ${nombreNotaCn(dest, t)}: crea tensión que pide ir hacia ese acorde${sig && sig.pc === dest ? ", y en la canción efectivamente va ahí" : ""}.`, tipo: "sec" };
    if (d === 0) return { txt: "I7 = V7/IV", det: `La tónica con 7ª menor deja de ser reposo y empuja hacia el IV (${nombreNotaCn((t.pc + 5) % 12, t)}).`, tipo: "sec" };
  }
  if (diat || (t.modo === "m" && d === 7 && c === "M")) {
    const F = t.modo === "M" ? { 0: "Tónica: reposo", 2: "Subdominante (ii): prepara la dominante", 4: "Mediante (iii): color de tónica", 5: "Subdominante: se aleja del reposo", 7: "Dominante: tensión que vuelve al I", 9: "Relativo menor (vi): tónica en menor", 11: "Sensible (vii°): dominante sin fundamental" }
      : { 0: "Tónica menor", 2: "ii°: prepara la dominante", 3: "Relativo mayor", 5: "Subdominante menor", 7: c === "M" ? "Dominante mayor (de la menor armónica)" : "v menor: dominante sin sensible, más modal", 8: "VI: color oscuro de subdominante", 10: "VII: subtónica, típica del rock y el folclore" };
    return { txt: F[d] || "Diatónico", tipo: "diat" };
  }
  if (t.modo === "M") {
    const P = { 5: ["iv menor prestado", "Viene del modo menor paralelo. El IV → iv es un clásico: suena nostálgico."], 7: ["v menor prestado", "Dominante sin sensible: suena más relajado, casi mixolidio. Suele funcionar como ii del IV."], 8: ["♭VI prestado", "Préstamo del modo menor: le da un color épico."], 10: ["♭VII prestado", "Préstamo del mixolidio: muy típico del rock."], 3: ["♭III prestado", "Préstamo del modo menor."], 2: ["ii° prestado", "Préstamo del modo menor."] };
    if (P[d] && (c === (d === 5 || d === 7 ? "m" : d === 2 ? "dim" : "M"))) return { txt: `Préstamo modal (${P[d][0]})`, det: P[d][1], tipo: "pres" };
  } else if (d === 5 && c === "M") return { txt: "IV mayor (sonido dórico)", tipo: "pres" };
  else if (d === 0 && c === "M") return { txt: "Tercera de picardía", det: "La tónica menor se vuelve mayor, típico de un final.", tipo: "pres" };
  if (c === "dim") return { txt: "Disminuido de paso", det: "Suele conectar dos acordes por semitono.", tipo: "crom" };
  return { txt: "Cromático", tipo: "crom" };
}
const CN_PATRONES = [
  [["I", "vi", "ii", "V"], "Turnaround I–vi–ii–V: la vuelta clásica que siempre regresa al I."],
  [["I", "vi", "IV", "V"], "Progresión de los años 50 (I–vi–IV–V)."],
  [["I", "V", "vi", "IV"], "La progresión pop I–V–vi–IV."],
  [["vi", "IV", "I", "V"], "Variante menor de la progresión pop (vi–IV–I–V)."],
  [["ii", "V", "I"], "ii–V–I: la cadencia más usada del jazz y la canción."],
  [["IV", "iv", "I"], "IV–iv–I: subdominante menor que vuelve a la tónica (préstamo modal)."],
  [["I", "♭VII", "IV"], "I–♭VII–IV: sonido mixolidio de rock."],
  [["i", "♭VII", "♭VI", "V"], "Cadencia andaluza."],
  [["I", "IV", "V"], "I–IV–V: la base del rock y el blues."],
];
const romBase = r => r.replace(/(maj7|\(maj7\)|ø7|°7|7|6|⁶₄|⁶|²|\+)$/g, "").replace(/°$/, "");
function patronEn(roms) {
  const b = roms.map(romBase); const res = [];
  CN_PATRONES.forEach(([p, txt]) => {
    for (let k = 0; k + p.length <= b.length; k++) if (p.every((x, j) => x === b[k + j])) { res.push(txt); break; }
  });
  return res;
}
function analizarCancion(c, trans = 0, notac = null) {
  const L = leerCancion(c.texto); notac ||= L.notacion;
  const t0 = tonoDe(L);
  const t = t0 ? { ...t0, pc: (t0.pc + trans + 120) % 12 } : null; // tonalidad como suena
  const mismo = trans === 0 && notac === L.notacion; const mover = pc => pc === null || pc === undefined ? null : (pc + trans + 120) % 12;
  const acs = L.acordes.filter(a => a.pc !== undefined).map(a => ({ ...a, pc: mover(a.pc), bajoPc: mover(a.bajoPc), orig: a.txt, txt: mismo ? a.txt : transponerTxt(a.txt, trans, notac, t) }));
  const porI = new Map(acs.map(a => [a.i, a]));
  // bloques (entre encabezados o renglones vacíos) para la forma y las progresiones
  const bloques = []; let cur = null, tit = "";
  L.lineas.forEach((o, k) => {
    if (o.t === "sec") { tit = o.txt; cur = null; return; }
    if (o.t === "vacia") { cur = null; return; }
    if (o.t === "tab") { bloques.push({ nombre: o.titulo || "Tablatura", tab: true, linea: k, acs: [] }); cur = null; tit = ""; return; }
    if (o.t !== "ac" && o.t !== "letra") return;
    if (!cur) { cur = { nombre: tit, linea: k, acs: [], conLetra: false }; bloques.push(cur); tit = ""; }
    if (o.t === "ac") o.segs.forEach(s => s.k === "ac" && porI.has(s.i) && cur.acs.push(porI.get(s.i))); else cur.conLetra = true;
  });
  const firmas = new Map(); let letra = 0;
  bloques.forEach(b => {
    if (b.tab) return;
    let sec = b.acs.filter((a, k) => !k || a.txt !== b.acs[k - 1].txt); let rep = 1;
    for (let per = 2; per <= sec.length / 2; per++) if (sec.length % per === 0 && sec.every((a, k) => a.txt === sec[k % per].txt)) { rep = sec.length / per; sec = sec.slice(0, per); break; }
    b.prog = sec;
    if (!sec.length) return;
    const firma = sec.map(a => a.txt).join(" ");
    if (!firmas.has(firma)) firmas.set(firma, { letra: String.fromCharCode(65 + letra++), veces: 0, acs: sec, nombres: new Set() });
    const f = firmas.get(firma); f.veces += rep; if (b.nombre) f.nombres.add(b.nombre); b.letra = f.letra;
  });
  const progresiones = [...firmas.values()].map(f => {
    const roms = t ? f.acs.map(a => romano(a, t)) : []; return { ...f, roms, patrones: t ? patronEn(roms.concat(roms)) : [] };
  });
  // funciones de cada acorde distinto
  const unicos = []; const vistos = new Map();
  acs.forEach((a, k) => { if (!vistos.has(a.txt)) { vistos.set(a.txt, unicos.length); unicos.push({ ...a, veces: 0, sig: acs[k + 1] }); } unicos[vistos.get(a.txt)].veces++; });
  if (t) unicos.forEach(u => { u.rom = romano(u, t); u.fn = funcionAc(u, t, u.sig); });
  // hallazgos en la secuencia
  const hall = new Set();
  if (t) for (let k = 0; k < acs.length; k++) {
    const a = acs[k], b = acs[k + 1], c3 = acs[k + 2];
    if (b && claseAc(a.tipo) === "m" && (b.pc - a.pc + 12) % 12 === 5 && (CN_DOM.includes(b.tipo) || claseAc(b.tipo) === "M")) {
      const dest = c3 && (c3.pc - b.pc + 12) % 12 === 5 ? c3 : null;
      if (dest || CN_DOM.includes(b.tipo)) hall.add((b.pc + 5) % 12 === t.pc ? `${a.txt} → ${b.txt}${dest ? " → " + dest.txt : ""}: un ii–V${dest ? "–I" : ""} que cierra en la tónica.` : `${a.txt} → ${b.txt}${dest ? " → " + dest.txt : ""}: un ii–V${dest ? "–I" : ""} hacia ${dest ? dest.txt : nombreNotaCn((b.pc + 5) % 12, t)}, el ${romano({ pc: (b.pc + 5) % 12, tipo: dest ? dest.tipo : "M", bajoPc: null }, t)} de la tonalidad. Es una tonicización: por un momento ese acorde suena como si fuera la tónica.`);
    }
    if (b && claseAc(a.tipo) === "M" && claseAc(b.tipo) === "m" && a.pc === b.pc && (a.pc - t.pc + 12) % 12 === 5 && t.modo === "M") hall.add(`${a.txt} → ${b.txt}: IV → iv. La subdominante se vuelve menor (préstamo del modo menor): es el giro que le da nostalgia a esa parte.`);
    if (a.bajoPc !== null && a.bajoPc !== undefined) {
      const pb = acs[k - 1], nb = b; const bajo = x => x ? (x.bajoPc ?? x.pc) : null;
      const pasos = [pb, nb].filter(x => x && Math.min((bajo(x) - a.bajoPc + 12) % 12, (a.bajoPc - bajo(x) + 12) % 12) <= 2);
      hall.add(`${a.txt}: ${nombreNotaCn(a.pc, t)} con ${nombreNotaCn(a.bajoPc, t)} en el bajo${pasos.length ? `, para que el bajo se mueva por grado (${[pb, a, nb].filter(Boolean).map(x => nombreNotaCn(bajo(x), t, true)).join(" → ")})` : ""}.`);
    }
  }
  return { L, t, unicos, progresiones, bloques, hallazgos: [...hall].slice(0, 8) };
}

// ---------------- Transponer ----------------
function transponerTxt(txt, semis, notacion, t) {
  const m = txt.match(CN_RAIZ); if (!m) return txt;
  const nombre = pc => nombreNotaCn(pc, t, notacion === "lat");
  let resto = txt.slice(m[0].length); let bajo = "";
  const sl = resto.match(/\/((?:Do|Re|Mi|Fa|Sol|La|Si|[A-G])(?:#|b|♯|♭)?)$/);
  if (sl) { bajo = "/" + nombre((pcDeRaiz(sl[1].match(CN_RAIZ)) + semis + 12) % 12); resto = resto.slice(0, -sl[0].length); }
  return nombre((pcDeRaiz(m) + semis + 12) % 12) + resto + bajo;
}
const FORMAS_FACILES = new Set(["C", "A", "G", "E", "D", "Am", "Em", "Dm", "A7", "E7", "D7", "G7", "C7", "B7", "Am7", "Em7", "Dm7", "Cmaj7", "Fmaj7", "Amaj7", "Dmaj7", "Asus4", "Dsus4", "Esus4", "Asus2", "Dsus2", "Cadd9", "E5", "A5", "D5", "G5"]);
function formaFacil(a, semis) { const pc = (a.pc + semis + 120) % 12; return FORMAS_FACILES.has(CN_SOST[pc] + (AC_SUF[a.tipo] ?? (a.tipo === "5" ? "5" : ""))); }
function sugerirCapo(unicos, trans) {
  const puntaje = cap => unicos.reduce((s, u) => s + (formaFacil(u, trans - cap) ? u.veces : 0), 0);
  const base = puntaje(0); let mejor = { capo: 0, p: base };
  for (let k = 1; k <= 7; k++) { const p = puntaje(k); if (p > mejor.p * 1.25 && p - base >= 3) mejor = { capo: k, p }; }
  return mejor.capo;
}

// ---------------- Sonido ----------------
function midisCn(a, semis = 0) {
  const pc = (a.pc + semis + 120) % 12;
  if (a.tipo === "5") { const r = 40 + ((pc - 4 + 12) % 12); return [r, r + 7, r + 12]; }
  return Sonido.midisDeAcorde({ pc, tipo: a.tipo, bajoPc: a.bajoPc === null || a.bajoPc === undefined ? null : (a.bajoPc + semis + 120) % 12 });
}
function cnParar() {
  if (CN.sonando) { CN.sonando.timers.forEach(clearTimeout); cancelAnimationFrame(CN.sonando.raf); CN.sonando = null; }
  document.querySelectorAll(".cn-ac.sonando").forEach(e => e.classList.remove("sonando"));
  document.querySelectorAll(".cn-cursor").forEach(e => e.remove());
  document.querySelectorAll("[data-cnplay]").forEach(b => b.innerHTML = `${ic("play", 16)}${b.dataset.cnplay}`);
  Sonido.callar();
}
// En guitarra suena rasgueada con la misma digitación que se ve (y el capo); en piano, en bloque con el piano elegido
function tocarCancion(acs, semis, bpm = 84, inst = "piano", semisForma = semis) {
  cnParar(); if (!acs.length) return;
  const bus = Sonido.nuevoBus(); const seg = 60 / bpm * 2; const t0 = Sonido.ac().currentTime + 0.08; const timers = [];
  acs.forEach((a, k) => {
    const vz = inst === "guitarra" ? cnVoicing(a, semisForma) : null;
    if (vz) [0, 0.5, 1, 1.5].forEach((b, j) => { const ms = j % 2 ? vz.v.midis.slice().reverse().slice(0, 4) : vz.v.midis; ms.forEach((m, q) => Sonido.nota(m + (semis - semisForma), t0 + k * seg + b * seg / 2 + q * (j % 2 ? 0.012 : 0.018), seg * 0.5, j ? 0.13 : 0.18, bus.out, "guitarra")); });
    else midisCn(a, semis).forEach(m => Sonido.nota(m, t0 + k * seg, seg * 0.95, 0.2, bus.out));
    timers.push(setTimeout(() => {
      document.querySelectorAll(".cn-ac.sonando").forEach(e => e.classList.remove("sonando"));
      const el = document.querySelector(`.cn-ac[data-i="${a.i}"]`);
      if (el) { el.classList.add("sonando"); const r = el.getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 120) window.scrollBy({ top: r.top - innerHeight / 3, behavior: "smooth" }); }
    }, (k * seg + 0.08) * 1000));
  });
  timers.push(setTimeout(cnParar, (acs.length * seg + 0.5) * 1000));
  CN.sonando = { timers, raf: 0 };
}
function tocarTab(tab, idx, vel, trans = 0) {
  cnParar(); if (!tab.notas.length) return;
  const bus = Sonido.nuevoBus(); const paso = 0.085 / vel; const col0 = tab.notas[0].col; const t0 = Sonido.ac().currentTime + 0.06;
  tab.notas.forEach((n, k) => {
    const sig = tab.notas.slice(k + 1).find(x => x.s === n.s); const dur = Math.min(1.2, sig ? (sig.col - n.col) * paso : 0.9);
    Sonido.nota(n.midi + trans, t0 + (n.col - col0) * paso, Math.max(0.15, dur), n.ligado ? 0.22 : 0.32, bus.out, tab.timbre);
    if (n.bend) Sonido.nota(n.midi + trans + 2, t0 + (n.col - col0) * paso + Math.max(0.1, dur * 0.45), Math.max(0.12, dur * 0.55), 0.2, bus.out, tab.timbre);
  });
  const pre = document.querySelector(`[data-tabpre="${idx}"]`); let cursor = null;
  if (pre) { cursor = document.createElement("div"); cursor.className = "cn-cursor"; pre.appendChild(cursor); }
  const fin = tab.notas[tab.notas.length - 1].col; let prox = 0;
  const anim = () => {
    const col = col0 + (Sonido.ac().currentTime - t0) / paso;
    if (cursor) cursor.style.left = `calc(${(3 + Math.max(col0, col)).toFixed(2)}ch + 14px)`;
    if (pre) { // se iluminan los trastes a medida que suenan
      while (prox < tab.notas.length && tab.notas[prox].col <= col) { const el = pre.querySelector(`[data-tn="${prox}"]`); if (el) { el.classList.add("on"); setTimeout(() => el.classList.remove("on"), 260); } prox++; }
      if (cursor && cursor.offsetLeft > pre.scrollLeft + pre.clientWidth - 40) pre.scrollLeft = cursor.offsetLeft - pre.clientWidth / 3;
    }
    if (col > fin + 8) return cnParar();
    if (CN.sonando) CN.sonando.raf = requestAnimationFrame(anim);
  };
  CN.sonando = { timers: [], raf: requestAnimationFrame(anim) };
  const b = document.querySelector(`[data-cnplay][data-tabi="${idx}"]`); if (b) b.innerHTML = `${ic("stop", 16)}Parar`;
}

// ---------------- Desplazamiento automático ----------------
let cnScrollRaf = 0, cnScrollAcum = 0, cnScrollT = 0;
function cnAutoScroll(on) {
  cancelAnimationFrame(cnScrollRaf); cnScrollT = 0;
  if (!on || !CN.scroll) return;
  const vel = [0, 10, 16, 24, 34, 48][CN.scroll];
  const paso = ts => {
    if (tab !== "canciones" || CN.vista !== "ver" || !CN.scroll) return;
    if (cnScrollT) { cnScrollAcum += vel * (ts - cnScrollT) / 1000; const px = Math.floor(cnScrollAcum); if (px) { window.scrollBy(0, px); cnScrollAcum -= px; } }
    cnScrollT = ts;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) { CN.scroll = 0; const b = $("#cnScroll"); if (b) b.classList.remove("sel"); return; }
    cnScrollRaf = requestAnimationFrame(paso);
  };
  cnScrollRaf = requestAnimationFrame(paso);
}

// ---------------- Vistas ----------------
const cnLista = () => (db.canciones ||= []);
const cnActual = () => cnLista().find(c => c.id === CN.id);
function vistaCanciones(v) {
  if (CN.vista === "ver" && !cnActual()) CN.vista = "lista";
  if (CN.vista === "nueva") return cnEditor(v);
  if (CN.vista === "buscar" && typeof vistaBuscarCancion === "function") return vistaBuscarCancion(v);
  if (CN.vista === "revisar" && typeof vistaRevisar === "function") return vistaRevisar(v);
  if (CN.vista === "recibida" && typeof vistaRecibida === "function") return vistaRecibida(v);
  if (CN.vista === "ver") return cnVer(v);
  const lista = cnLista().slice().sort((a, b) => (b.editada || "").localeCompare(a.editada || ""));
  const sinLink = lista.filter(c => !c.spotify).length;
  v.innerHTML = `
  <div class="page-head"><h1>Canciones</h1><p class="lead">Pegá el cifrado de una canción (de lacuerda.net, Cifra Club o donde sea) y la app separa acordes, letra y tablaturas, te dice la tonalidad, qué función cumple cada acorde y te la toca.</p></div>
  <div class="row" style="margin-bottom:20px">
    <button class="btn primary" id="cnNueva">${ic("mas", 16)}Pegar un cifrado</button>
    <button class="btn" id="cnBuscar">${ic("buscar", 16)}Buscar en internet</button>
    <button class="btn" id="cnTraer">${ic("enlace", 16)}Traer de Spotify</button>
    ${sinLink ? `<button class="btn" id="cnSpTodas">${ic("play", 16)}Buscar links de Spotify (${sinLink})</button>` : ""}
  </div>
  ${typeof rbAyudaHTML === "function" ? rbAyudaHTML() : ""}
  ${lista.length ? `<div class="cn-lista">${lista.map(c => {
    const L = leerCancion(c.texto); const t = tonoDe(L);
    const semis = c.trans || 0; const tt = t ? { ...t, pc: (t.pc + semis + 12) % 12 } : null;
    return `<button class="cn-fila" data-cn="${c.id}"><span class="cn-fila-ic">${ic("nota", 18)}</span><span class="grow"><b>${esc(c.titulo || "Sin título")}</b><small>${esc(c.artista || "")}${c.artista ? " · " : ""}${new Set(L.acordes.map(a => a.txt)).size} acordes${L.tabs.length ? ` · ${L.tabs.length} tablatura${L.tabs.length > 1 ? "s" : ""}` : ""}${c.fuente?.tipo === "busqueda" ? " · de internet" : c.fuente?.tipo === "escucha" ? " · sacada de oído" : c.fuente?.tipo === "midi" ? " · de un MIDI" : c.fuente?.tipo === "cancionero" ? (typeof ARM_LIBRO !== "undefined" && c.fuente.libro === ARM_LIBRO ? " · armonía de la app" : " · de tu cancionero") : ""}</small></span><span class="cn-fila-t">${tt ? esc(nombreTono(tt)) : ""}</span>${ic("siguiente", 16)}</button>`;
  }).join("")}</div>`
      : `<div class="empty">${ic("nota", 26)}<b>Todavía no hay canciones</b><span>Copiá el cifrado completo de una página de acordes, con tablaturas si tiene, y pegalo acá.</span></div>`}
  ${typeof spRepertorioHTML === "function" ? spRepertorioHTML() : ""}`;
  if (typeof spRepertorioEnlazar === "function") spRepertorioEnlazar(x => {
    if (x.texto) { // con el cifrado de tu cancionero: entra directo a tu lista
      const c = cnDeCancionero(x); if (typeof ARM_LIBRO !== "undefined" && x.libro === ARM_LIBRO) CN.grilla = true; // las armonías se abren en la grilla de tempo
      CN.id = c.id; CN.vista = "ver"; CN.scroll = 0; render(); window.scrollTo(0, 0); return;
    }
    if (typeof iaLista === "function" && iaLista()) { AS.busq.q = [x.titulo, x.artista].filter(Boolean).join(", "); AS.busq.res = null; AS.busq.error = null; CN.vista = "buscar"; }
    else { CN.borrador = { titulo: x.titulo, artista: x.artista, texto: "", spotify: x.spotify }; CN.id = null; CN.vista = "nueva"; }
    render(); window.scrollTo(0, 0);
  });
  $("#cnSpTodas") && ($("#cnSpTodas").onclick = async ev => {
    const b = ev.currentTarget; b.disabled = true; let n = 0;
    const r = await spCompletarTodas(cnLista(), guardar, () => { b.textContent = `Buscando… ${++n} de ${sinLink}`; });
    let ia = 0;
    if (r.faltan.length && typeof iaLista === "function" && iaLista() && confirm(`Encontré ${r.hallados} de ${sinLink}. ¿Busco las ${r.faltan.length} que faltan con el asistente? Cuesta unos centavos de dólar por canción.`)) {
      for (const c of r.faltan) { b.textContent = `Asistente… ${++ia} de ${r.faltan.length}`; try { const id = await spBuscarConIA(c); if (id) { c.spotify = id; guardar(); r.hallados++; } } catch (e) { break; } }
    }
    toast(r.hallados ? `Listo: ${r.hallados} de ${sinLink} canciones ya suenan con Spotify` : "No encontré links nuevos. Podés pegarlos a mano en cada canción.");
    render();
  });
  $("#cnNueva").onclick = () => { CN.borrador = { titulo: "", artista: "", texto: "" }; CN.id = null; CN.vista = "nueva"; render(); window.scrollTo(0, 0); };
  $("#cnTraer").onclick = rbPegar;
  $("#cnBuscar").onclick = () => { CN.vista = "buscar"; render(); window.scrollTo(0, 0); };
  v.querySelectorAll("[data-cn]").forEach(b => b.onclick = () => { CN.id = b.dataset.cn; CN.vista = "ver"; CN.scroll = 0; render(); window.scrollTo(0, 0); });
}
// Una canción de tus cancioneros: la que ya está en tu lista o una nueva con su cifrado (y la huella del original, para saber si después hay una versión corregida)
function cnDeCancionero(x) {
  const t = typeof spNorm === "function" ? spNorm(x.titulo) : x.titulo;
  let c = cnLista().find(o => o.fuente?.tipo === "cancionero" && o.fuente.libro === x.libro && (o.titulo === x.titulo || (typeof spNorm === "function" && spNorm(o.titulo) === t && (!o.artista || !x.artista || spNorm(o.artista) === spNorm(x.artista)))));
  if (!c) { const ahora = new Date().toISOString(); c = { id: uid(), titulo: x.titulo, artista: x.artista, texto: x.texto, trans: 0, capo: null, creada: ahora, editada: ahora, fuente: { tipo: "cancionero", libro: x.libro, pag: x.pag, h: bibHash(x.texto) }, ...(x.spotify ? { spotify: x.spotify } : {}) }; cnLista().push(c); guardar(); }
  return c;
}
function adivinarTitulo(texto) {
  const prim = texto.split("\n").map(s => s.trim()).filter(Boolean).slice(0, 3);
  for (const l of prim) { const m = l.match(/^(.{2,60}?)\s+[-–—]\s+(.{2,40})$/); if (m && !clasificarAcordes(l)) return { titulo: m[1], artista: m[2] }; }
  return null;
}
function cnEditor(v) {
  const c = CN.id ? cnActual() : null; const b = CN.borrador || { titulo: c?.titulo || "", artista: c?.artista || "", texto: c?.texto || "" };
  const deLibro = c?.fuente?.tipo === "cancionero" && !(typeof ARM_LIBRO !== "undefined" && c.fuente.libro === ARM_LIBRO) && typeof rvPanelHTML === "function"; const verOrig = deLibro && CN.orig;
  v.innerHTML = `
  <div class="row" style="margin:-6px 0 10px -8px"><button class="btn ghost sm" id="cnVolver">${ic("atras", 16)}${CN.volverA === "revisar" ? "Volver a revisar" : c ? "Volver a la canción" : "Canciones"}</button><span class="grow"></span>${deLibro ? `<button class="btn sm ${verOrig ? "sel" : ""}" id="cnVerOrig">${ic("ojo", 16)}${verOrig ? "Ocultar el original" : "Ver el original al lado"}</button>` : ""}</div>
  <h1>${c ? "Editar cifrado" : "Pegar un cifrado"}</h1>
  <p class="lead">Copiá todo desde la página (Ctrl+A no hace falta: alcanza con la parte de los acordes) y pegalo acá. Se entienden acordes arriba de la letra, en corchetes, en notación americana o Do-Re-Mi, y tablaturas.</p>
  <div class="cn-campos"><div><label>Título</label><input id="cnTit" value="${esc(b.titulo)}" placeholder="Chipi chipi"></div><div><label>Artista</label><input id="cnArt" value="${esc(b.artista)}" placeholder="Charly García"></div></div>
  <div class="${verOrig ? "rv-par" : ""}"><div style="min-width:0">
  <label>Cifrado</label>
  <textarea id="cnTxt" class="cn-txt" spellcheck="false" placeholder="Intro:\n[G  Em  Am  D]\n\n    G\nYo nunca vi...">${esc(b.texto)}</textarea>
  <div class="small muted" id="cnPrevia" style="margin:8px 0 16px"></div></div>${verOrig ? rvPanelHTML() : ""}</div>
  <div class="row"><button class="btn primary" id="cnGuardar">${ic("check", 16)}${c ? "Guardar cambios" : "Leer canción"}</button>${c ? `<button class="btn bad" id="cnBorrar">${ic("basura", 16)}Borrar</button>` : ""}</div>`;
  const previa = () => {
    const txt = $("#cnTxt").value; CN.borrador = { ...CN.borrador, titulo: $("#cnTit").value, artista: $("#cnArt").value, texto: txt };
    if (!txt.trim()) { $("#cnPrevia").textContent = ""; return; }
    const L = leerCancion(txt); const t = tonoDe(L);
    $("#cnPrevia").textContent = `Encontré ${L.acordes.length} acordes (${new Set(L.acordes.map(a => a.txt)).size} distintos), ${L.lineas.filter(o => o.t === "letra").length} renglones de letra${L.tabs.length ? `, ${L.tabs.length} tablaturas` : ""}${t ? ` · tonalidad probable: ${nombreTono(t)}` : ""}.`;
  };
  $("#cnTxt").oninput = () => {
    previa();
    if (!$("#cnTit").value && !$("#cnArt").value) { const g = adivinarTitulo($("#cnTxt").value); if (g) { $("#cnTit").value = g.titulo; $("#cnArt").value = g.artista; } }
  };
  $("#cnTit").oninput = $("#cnArt").oninput = previa; previa();
  $("#cnVolver").onclick = () => { CN.borrador = null; CN.vista = CN.volverA || (c ? "ver" : "lista"); CN.volverA = null; render(); };
  $("#cnVerOrig") && ($("#cnVerOrig").onclick = () => { CN.borrador = { ...CN.borrador, titulo: $("#cnTit").value, artista: $("#cnArt").value, texto: $("#cnTxt").value }; CN.orig = !CN.orig; render(); });
  if (verOrig) rvMostrar(rvFuentes(c.fuente.libro, c.fuente.pag, c.titulo, c.texto), { cerrar: () => $("#cnVerOrig").click() });
  $("#cnGuardar").onclick = () => {
    const txt = $("#cnTxt").value; if (!txt.trim()) { toast("Pegá el cifrado primero"); return; }
    if (!leerCancion(txt).acordes.length) { toast("No encontré acordes en ese texto"); return; }
    const ahora = new Date().toISOString();
    if (c) { if (c.fuente?.tipo === "cancionero" && txt !== c.texto) c.fuente.editado = true; Object.assign(c, { titulo: $("#cnTit").value.trim(), artista: $("#cnArt").value.trim(), texto: txt, editada: ahora }); }
    else { const n = { id: uid(), titulo: $("#cnTit").value.trim(), artista: $("#cnArt").value.trim(), texto: txt, trans: 0, capo: null, creada: ahora, editada: ahora, fuente: { tipo: "pegada", ...(CN.borrador?.url ? { url: CN.borrador.url } : {}) }, ...(CN.borrador?.spotify ? { spotify: CN.borrador.spotify } : {}) }; cnLista().push(n); CN.id = n.id; }
    guardar(); CN.borrador = null; CN.vista = CN.volverA || "ver"; CN.volverA = null; render(); window.scrollTo(0, 0);
  };
  $("#cnBorrar") && ($("#cnBorrar").onclick = async () => {
    if (!await confirmar(`¿Borrar "${c.titulo || "esta canción"}"?`, "", { ok: "Borrar", peligro: true })) return;
    db.canciones = cnLista().filter(x => x.id !== c.id); guardar(); CN.vista = "lista"; CN.borrador = null; render();
  });
}

function cnVer(v) {
  const c = cnActual(); const trans = c.trans || 0; const capo = c.capo || 0; const semisForma = trans - capo;
  const notac = CN.notacion === "orig" ? leerCancion(c.texto).notacion : CN.notacion;
  const A = analizarCancion(c, trans, notac); const { L, t } = A; const tSuena = t;
  const tForma = t ? { ...t, pc: (t.pc - capo + 120) % 12 } : null;
  const conv = txt => (semisForma === 0 && (CN.notacion === "orig" || CN.notacion === L.notacion)) ? txt : transponerTxt(txt, semisForma, notac, tForma);
  const sugerido = t ? sugerirCapo(A.unicos, trans) : 0;
  const tabsTodas = L.tabs;

  // Renglón de acordes; "corre" mueve las columnas (acordes escritos arriba de una tablatura)
  const acFila = (o, corre = 0) => {
    let s = "", pos = 0, finOrig = 0;
    o.segs.forEach(g => {
      const txt = g.k === "ac" ? conv(g.txt) : g.txt; const gc = Math.max(0, g.col + corre);
      const col = Math.max(gc, pos + (gc > finOrig && pos > 0 ? 1 : 0));
      s += " ".repeat(Math.max(0, col - pos)) + (g.k === "ac" ? `<b class="cn-ac" data-i="${g.i}" tabindex="0">${esc(txt)}</b>` : `<span class="cn-x">${esc(txt)}</span>`);
      pos = col + txt.length; finOrig = gc + g.txt.length;
    });
    return s;
  };
  // Cada traste es tocable y se ilumina al sonar
  const tabFila = (T, l, s) => {
    let h = "", p = 0;
    T.notas.forEach((n, k) => { if (n.s !== s) return; h += esc(l.cuerpo.slice(p, n.col)) + `<span class="cn-tn" data-tn="${k}">${esc(l.cuerpo.substr(n.col, n.len || String(n.f).length))}</span>`; p = n.col + (n.len || String(n.f).length); });
    return (h + esc(l.cuerpo.slice(p))).replace(/\|/g, `<i class="cn-tb">|</i>`);
  };
  const htmlLinea = (o, k) => {
    if (o.t === "vacia") return `<div class="cn-l cn-v"></div>`;
    if (o.t === "sec") { const sig = L.lineas.slice(k + 1).find(x => x.t !== "vacia"); if (sig?.t === "tab" && sig.titulo === o.txt) return ""; return `<div class="cn-sec" id="cnL${k}">${esc(o.txt)}</div>`; }
    if (o.t === "meta") return `<div class="cn-meta">${esc(o.txt)}</div>`;
    if (o.t === "letra") return `<div class="cn-l">${esc(o.txt)}</div>`;
    if (o.t === "ac") return o.sobreTab ? "" : `<div class="cn-l cn-acl">${acFila(o)}</div>`;
    if (o.t === "tab") {
      const idx = tabsTodas.indexOf(o); const T = o.tab; const pcs = [...new Set(T.notas.map(n => (n.midi + trans + 120) % 12))];
      const enEscala = t && pcs.every(pc => CN_DIAT[t.modo].some(([g]) => (pc - t.pc + 12) % 12 === g));
      const frets = T.notas.map(n => n.f).filter(f => f > 0); const fmin = frets.length ? Math.min(...frets) : 0, fmax = frets.length ? Math.max(...frets) : 0;
      const nombres = T.notas.map(n => nombreNotaCn((n.midi + trans + 120) % 12, tSuena, true));
      const titulo = o.titulo ? `${o.titulo}${tabsTodas.filter(x => x.titulo === o.titulo).length > 1 ? ` · parte ${o.parte}` : ""}` : `Tablatura ${idx + 1}`;
      return `<div class="cn-tab" id="cnL${k}">
        <div class="cn-tab-h"><b>${esc(titulo)}</b><span class="grow"></span>
          <button class="btn sm" data-cnplay="Escuchar" data-tabi="${idx}">${ic("play", 16)}Escuchar</button>
          <button class="btn sm ghost" data-tabmastil="${idx}">${ic("acordes", 16)}Diapasón</button></div>
        <pre class="cn-tab-pre" data-tabpre="${idx}">${o.acs ? `<span class="cn-tab-acs">${acFila(o.acs, 3 - T.ini)}</span>\n` : ""}${T.lineas.map((l, s) => `<span class="cn-tab-cu">${esc(T.etiquetas[s].padEnd(2))}</span>|${tabFila(T, l, s)}`).join("\n")}</pre>
        <div class="cn-tab-info small muted">${T.notas.length ? `${T.notas.length} notas${frets.length ? ` · trastes ${fmin} a ${fmax}${fmin >= 5 ? ` (posición ${["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV"][Math.max(1, fmin)] || fmin})` : ""}` : ""}${t ? ` · ${enEscala ? `todas sus notas son de ${nombreTono(tSuena)}` : `usa notas fuera de ${nombreTono(tSuena)}`}` : ""}${trans ? ` · transportada ${trans > 0 ? "+" : ""}${trans}` : ""}` : "Sin notas legibles"}${T.nota ? ` · ${esc(T.nota)}` : ""}</div>
        ${T.notas.length ? `<div class="cn-tab-notas">${nombres.map(n => `<span>${esc(n)}</span>`).join("")}</div>` : ""}
        <div class="cn-tab-mastil" data-tabm="${idx}" hidden></div>
      </div>`;
    }
    return "";
  };

  const acUnicos = A.unicos; const conTrad = !!(CN.trad && c.trad && typeof trDe === "function");
  const deApp = typeof ARM_LIBRO !== "undefined" && c.fuente?.libro === ARM_LIBRO; // armonías de la app: no hay PDF original
  const deLibro = c.fuente?.tipo === "cancionero" && !deApp && typeof rvPanelHTML === "function"; const verOrig = deLibro && CN.orig;
  if (deLibro && typeof CIF !== "undefined" && !CIF.mapa && !CIF.leido) { CIF.leido = true; cifCargar().then(() => { if (CIF.mapa && CN.vista === "ver") render(); }); }
  const nueva = deLibro || deApp ? rvVersionNueva(c) : null;
  v.innerHTML = `
  <button class="btn ghost sm" id="cnVolver" style="margin:-6px 0 10px -8px">${ic("atras", 16)}Canciones</button>
  <div class="cn-cab">
    <div class="grow"><h1>${esc(c.titulo || "Sin título")}</h1><p class="lead" style="margin:0">${esc(c.artista || "")}${c.fuente?.tipo === "busqueda" ? `${c.artista ? " · " : ""}versión armada con búsqueda en internet` : c.fuente?.tipo === "escucha" ? `${c.artista ? " · " : ""}acordes sacados de oído por la app; revisalos y corregilos con Editar` : c.fuente?.tipo === "midi" ? `${c.artista ? " · " : ""}acordes armados desde un MIDI; revisalos y corregilos con Editar` : /^https:/.test(c.fuente?.url || "") ? `${c.artista ? " · " : ""}<a class="cb-link" href="${esc(c.fuente.url)}" target="_blank" rel="noopener">de internet: ver la página</a>` : c.fuente?.tipo === "cancionero" ? `${c.artista ? " · " : ""}${esc(c.fuente.libro || "tu cancionero")}${c.fuente.pag ? `, pág. ${c.fuente.pag}` : ""}` : ""}</p></div>
    <div class="cn-cab-acc">${typeof trBotonHTML === "function" ? trBotonHTML(c, L) : ""}${deLibro ? `<button class="btn sm ${verOrig ? "sel" : ""}" id="cnVerOrig">${ic("ojo", 16)}${verOrig ? "Ocultar el original" : "Ver el original"}</button>` : ""}<button class="btn sm" id="cnEditar">${ic("nota", 16)}Editar</button>${typeof rpAvisar === "function" ? `<button class="btn sm ghost" id="cnAviso">${ic("alerta", 16)}Avisar un error</button>` : ""}</div>
  </div>
  ${nueva ? `<p class="small cn-aviso rv-nueva">${ic("check", 14)}Hay una versión ${deApp ? "nueva de esta armonía en la app" : "corregida de este cifrado en tus cancioneros"}${c.fuente.editado ? " (si la usás, reemplaza los cambios que le hiciste)" : ""}. <button class="btn sm" id="cnUsarNueva">Usarla</button></p>` : ""}

  <div class="cn-barra">
    <div class="cn-grupo"><span class="small muted">Tono</span><button class="btn sm" id="cnMenos" aria-label="Bajar medio tono">−</button><b class="cn-tono">${t ? esc(nombreNotaCn(tSuena.pc, tSuena, notac === "lat")) + (t.modo === "m" ? "m" : "") : "?"}</b><button class="btn sm" id="cnMas" aria-label="Subir medio tono">+</button>${trans ? `<button class="btn sm ghost" id="cnOrig">Original</button>` : ""}</div>
    <div class="cn-grupo"><span class="small muted">Capo</span><button class="btn sm" id="cnCapoM" aria-label="Bajar capo">−</button><b class="cn-tono">${capo || "–"}</b><button class="btn sm" id="cnCapoP" aria-label="Subir capo">+</button></div>
    ${segHTML("notacion", [["orig", "Como vino"], ["en", "C D E"], ["lat", "Do Re Mi"]], CN.notacion)}
    <div class="cn-grupo"><button class="btn sm" id="cnAmenos" aria-label="Letra más chica">A−</button><button class="btn sm" id="cnAmas" aria-label="Letra más grande">A+</button></div>
  </div>
  ${capo ? `<p class="small muted cn-aviso">Con capo en el traste ${capo}: tocás formas de ${esc(nombreTono(tForma, false))} y suena en ${esc(nombreTono(tSuena))}.</p>` : sugerido ? `<p class="small cn-aviso">Sugerencia: con capo en el traste ${sugerido} la tocás con formas más fáciles. <button class="btn sm ghost" id="cnUsarCapo">Probar</button></p>` : ""}
  ${c.fuente?.tipo === "busqueda" && typeof cbVersionesHTML === "function" ? `<details class="cn-fuente"><summary>Cómo se armó esta versión${c.fuente.capo ? ` · la versión elegida usa capo ${c.fuente.capo}` : ""}</summary>${cbVersionesHTML(c.fuente)}${c.fuente.recursos?.length ? `<h3>Para tocarla</h3><ul class="cn-hall">${c.fuente.recursos.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${c.fuente.notas ? `<p class="small muted">${esc(c.fuente.notas)}</p>` : ""}${c.fuente.letra ? `<p><a class="cb-link" href="${esc(c.fuente.letra)}" target="_blank" rel="noopener">${ic("enlace", 14)}Ver la letra</a></p>` : ""}</details>` : ""}
  ${L.meta.capo && !capo ? `<p class="small muted cn-aviso">El cifrado original indica capo en el traste ${L.meta.capo}. <button class="btn sm ghost" id="cnCapoMeta">Usarlo</button></p>` : ""}

  <div class="cn-acordes">${acUnicos.map(u => {
    const nom = conv(u.orig); const grDe = new Map(); const pa = parsearAc(u.orig); const vz = pa ? cnVoicing(pa, semisForma) : null;
    return `<button class="cn-chip" data-chip="${esc(u.orig)}" title="${esc(u.fn?.txt || "")}">${CN.inst === "guitarra" && vz ? svgDiagrama(vz.v, vz.raiz, grDe, { chico: true }) : CN.inst === "piano" && pa?.pc !== undefined ? cnMiniPiano(midisCn(pa, trans), (pa.pc + trans + 120) % 12) : ""}<b>${esc(nom)}</b>${u.rom ? `<span>${esc(u.rom)}</span>` : ""}</button>`;
  }).join("")}</div>

  ${spPanelHTML(c)}
  <div class="cn-acciones">
    ${spBotonHTML(c)}${c.spotify ? `<button class="btn ghost sm" id="spCambiar" aria-label="Cambiar la canción de Spotify" title="Cambiar la canción de Spotify">${ic("enlace", 16)}</button>` : ""}
    <button class="btn" data-cnplay="Tocar los acordes" id="cnTocar">${ic("play", 16)}Tocar los acordes</button>
    <button class="btn ${CN.scroll ? "sel" : ""}" id="cnScroll">${ic("flechaAbajo", 16)}Desplazar solo</button>
    ${typeof grVista === "function" ? `<button class="btn ${CN.grilla ? "sel" : ""}" id="cnGrilla">${ic("metronomo", 16)}Grilla de tempo</button>` : ""}
    ${segHTML("vel", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"]], String(CN.vel))}
    ${segHTML("inst", [["guitarra", "Guitarra"], ["piano", "Piano"]], CN.inst)}
  </div>

  ${typeof trPanelHTML === "function" ? trPanelHTML(c, L) : ""}
  <div class="cn-cuerpo${verOrig ? " con-orig" : ""}${CN.grilla && !verOrig ? " con-grilla" : ""}">
    ${CN.grilla && !verOrig ? `<div class="cn-grilla" id="cnGrillaBox"></div>` : ""}<div ${CN.grilla && !verOrig ? "hidden " : ""}class="cn-hoja${conTrad ? " con-trad" : ""}" style="--cn-tam:${CN.tam}px">${L.lineas.map(conTrad ? (o, k) => {
      const h = htmlLinea(o, k); if (!h) return ""; if (o.t === "tab" || o.t === "sec") return h;
      const tr = o.t === "letra" ? trDe(c, o.txt) : null; return `${h}<div class="cn-t">${tr ? esc(tr) : ""}</div>`;
    } : htmlLinea).join("")}</div>
    ${verOrig ? rvPanelHTML() : ""}<aside class="cn-analisis"${verOrig || CN.grilla ? " hidden" : ""}>
      <h3>Lo que entendí</h3>
      <div class="cn-dato"><span class="muted small">Tonalidad</span><b>${t ? esc(nombreTono(tSuena)) : "No pude deducirla"}</b>${t && !t.seguro ? `<span class="small muted">probable (podría ser su relativo)</span>` : ""}${L.meta.tono ? `<span class="small muted">El cifrado dice: ${esc(L.meta.tono)}</span>` : ""}</div>
      ${t ? `<div class="cn-fns">${acUnicos.map(u => `<div class="cn-fn cn-fn-${u.fn.tipo}"><b>${esc(u.txt)}</b><span class="cn-rom">${esc(u.rom)}</span><span class="small">${esc(u.fn.txt)}${u.fn.det ? `<i>${esc(u.fn.det)}</i>` : ""}</span></div>`).join("")}</div>` : ""}
      ${A.hallazgos.length ? `<h4>Detalles armónicos</h4><ul class="cn-hall">${A.hallazgos.map(h => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      ${A.progresiones.length ? `<h4>Progresiones</h4>${A.progresiones.map(p => `<div class="cn-prog"><span class="cn-letra">${p.letra}</span><div><div>${p.acs.map(a => esc(a.txt)).join(" – ")}${p.veces > 1 ? ` <span class="muted small">×${p.veces}</span>` : ""}</div>${p.roms.length ? `<div class="small muted">${p.roms.map(esc).join(" – ")}</div>` : ""}${p.patrones.map(x => `<div class="small cn-pat">${esc(x)}</div>`).join("")}</div></div>`).join("")}
      <h4>Forma</h4><p class="small">${A.bloques.filter(b => b.tab || b.prog?.length).map(b => b.tab ? `<span class="cn-forma-tab">${esc(b.nombre.replace(/\s*\(.*$/, ""))}</span>` : `<span class="cn-forma">${b.letra}${b.nombre ? ` <i>${esc(b.nombre.replace(/\s*\(.*$/, ""))}</i>` : ""}</span>`).join(" ")}</p>` : ""}
      ${tabsTodas.length ? `<p class="small muted">${tabsTodas.length} tablatura${tabsTodas.length > 1 ? "s" : ""}: tocá Escuchar en cada una para oírla con su ritmo aproximado (las tablaturas no anotan duraciones, así que el ritmo sale del espaciado).</p>` : ""}
      ${typeof abrirAsistente === "function" ? `<button class="btn sm" id="cnPreguntar">${ic("chat", 16)}Preguntar sobre esta canción</button>` : ""}
    </aside>
  </div>
  <div class="cn-pop" id="cnPop" hidden></div>`;

  // eventos
  const guardarC = () => { c.editada = c.editada || new Date().toISOString(); guardar(); };
  $("#cnVolver").onclick = () => { cnParar(); CN.scroll = 0; CN.vista = "lista"; render(); };
  $("#cnEditar").onclick = () => { cnParar(); CN.borrador = null; CN.vista = "nueva"; render(); window.scrollTo(0, 0); };
  $("#cnVerOrig") && ($("#cnVerOrig").onclick = () => { CN.orig = !CN.orig; render(); });
  if (verOrig) rvMostrar(rvFuentes(c.fuente.libro, c.fuente.pag, c.titulo, c.texto), { cerrar: () => { CN.orig = false; render(); } });
  $("#cnAviso") && ($("#cnAviso").onclick = () => rpAvisar({ tipo: "cancion", donde: `${c.titulo || "Sin título"}${c.fuente?.tipo === "cancionero" ? ` (${c.fuente.libro}${c.fuente.pag ? `, pág. ${c.fuente.pag}` : ""})` : c.artista ? ` (${c.artista})` : ""}`, ref: { cancion: c.id, titulo: c.titulo, libro: c.fuente?.libro, pag: c.fuente?.pag, fuente: c.fuente?.tipo } }));
  $("#cnUsarNueva") && ($("#cnUsarNueva").onclick = async () => {
    if (c.fuente.editado && !await confirmar("¿Usar la versión corregida?", "Se reemplazan los cambios que le hiciste a este cifrado.", { ok: "Usarla" })) return;
    Object.assign(c, { texto: nueva.texto, editada: new Date().toISOString() }); Object.assign(c.fuente, { pag: nueva.pag, h: bibHash(nueva.texto) }); delete c.fuente.editado;
    guardar(); toast("Listo: ya tenés la versión corregida"); render();
  });
  $("#cnMenos").onclick = () => { c.trans = ((trans - 1 + 17) % 12) - 5; guardarC(); render(); };
  $("#cnMas").onclick = () => { c.trans = ((trans + 1 + 17) % 12) - 5; guardarC(); render(); };
  $("#cnOrig") && ($("#cnOrig").onclick = () => { c.trans = 0; guardarC(); render(); });
  $("#cnCapoM").onclick = () => { c.capo = Math.max(0, capo - 1); guardarC(); render(); };
  $("#cnCapoP").onclick = () => { c.capo = Math.min(9, capo + 1); guardarC(); render(); };
  $("#cnUsarCapo") && ($("#cnUsarCapo").onclick = () => { c.capo = sugerido; guardarC(); render(); });
  $("#cnCapoMeta") && ($("#cnCapoMeta").onclick = () => { c.capo = L.meta.capo; c.trans = L.meta.capo; guardarC(); render(); });
  $("#cnAmenos").onclick = () => { CN.tam = Math.max(11, CN.tam - 1); $(".cn-hoja").style.setProperty("--cn-tam", CN.tam + "px"); };
  $("#cnAmas").onclick = () => { CN.tam = Math.min(24, CN.tam + 1); $(".cn-hoja").style.setProperty("--cn-tam", CN.tam + "px"); };
  enlazarPills(v.querySelector(".cn-barra"), CN, () => render());
  const estPills = { inst: CN.inst, vel: String(CN.vel) };
  enlazarPills(v.querySelector(".cn-acciones"), estPills, () => {
    if (estPills.inst !== CN.inst) { CN.inst = estPills.inst; render(); return; }
    CN.vel = +estPills.vel; if (CN.scroll) { CN.scroll = CN.vel; cnAutoScroll(true); }
  });
  $("#cnScroll").onclick = () => {
    CN.scroll = CN.scroll ? 0 : CN.vel; $("#cnScroll").classList.toggle("sel", !!CN.scroll); cnAutoScroll(!!CN.scroll);
  };
  spEnlazar(c, guardarC); spAutoAlVer(c, guardarC);
  if (typeof trEnlazar === "function") trEnlazar(c, L);
  $("#cnTocar").onclick = () => {
    if (CN.sonando) { cnParar(); return; }
    tocarCancion(L.acordes.filter(a => a.pc !== undefined), trans, 84, CN.inst, semisForma); $("#cnTocar").innerHTML = `${ic("stop", 16)}Parar`;
  };
  v.querySelectorAll("[data-tabi]").forEach(b => b.onclick = () => {
    const playing = b.textContent.includes("Parar"); cnParar(); if (!playing) tocarTab(tabsTodas[+b.dataset.tabi].tab, +b.dataset.tabi, 1, trans);
  });
  v.querySelectorAll("[data-tabpre]").forEach(pre => pre.onclick = e => {
    const el = e.target.closest("[data-tn]"); if (!el) return; const T = tabsTodas[+pre.dataset.tabpre].tab; const n = T.notas[+el.dataset.tn];
    Sonido.nota(n.midi + trans, Sonido.ac().currentTime + 0.02, 1.4, 0.32, null, T.timbre); el.classList.add("on"); setTimeout(() => el.classList.remove("on"), 300);
  });
  v.querySelectorAll("[data-tabmastil]").forEach(b => b.onclick = () => {
    const i = +b.dataset.tabmastil; const box = v.querySelector(`[data-tabm="${i}"]`); box.hidden = !box.hidden;
    if (!box.hidden && !box.innerHTML) box.innerHTML = cnMastilTab(tabsTodas[i].tab, t, trans);
  });
  const abrir = (txt, el) => { const a = parsearAc(txt); if (!a) return; cnPop(a, semisForma, trans, conv(txt), A.unicos.find(u => u.orig === txt)); };
  v.querySelectorAll(".cn-ac").forEach(e => { e.onclick = () => abrir(L.acordes[+e.dataset.i].txt, e); e.onkeydown = ev => ev.key === "Enter" && e.click(); });
  v.querySelectorAll("[data-chip]").forEach(b => b.onclick = () => abrir(b.dataset.chip, b));
  $("#cnPreguntar") && ($("#cnPreguntar").onclick = () => abrirAsistente(`Sobre la canción "${c.titulo}"${c.artista ? ` de ${c.artista}` : ""} (tonalidad ${t ? nombreTono(tSuena) : "?"}; acordes: ${acUnicos.map(u => u.txt).join(", ")}): `));
  $("#cnGrilla") && ($("#cnGrilla").onclick = () => { cnParar(); CN.grilla = !CN.grilla; if (CN.grilla) CN.orig = false; render(); });
  if ($("#cnGrillaBox")) grVista(c, $("#cnGrillaBox"), { conv, trans, inst: CN.inst });
  if (CN.scroll) cnAutoScroll(true);
}
// Teclado chico para los acordes de arriba cuando el instrumento es piano
function cnMiniPiano(midis, raiz) {
  if (!midis?.length) return "";
  const lo = Math.min(...midis), desde = lo - (lo % 12), hasta = Math.max(desde + 23, Math.max(...midis));
  const negra = m => [1, 3, 6, 8, 10].includes(m % 12); const W = 7, H = 40, set = new Set(midis); let x = 0, bl = "", ng = "";
  for (let m = desde; m <= hasta; m++) {
    const on = set.has(m), col = on ? (m % 12 === raiz ? "var(--accent)" : "#1f2328") : null;
    if (!negra(m)) { bl += `<rect x="${x}" y="0" width="${W}" height="${H}" rx="1.5" fill="#fff" stroke="#d6d6d2" stroke-width=".8"/>${on ? `<circle cx="${x + W / 2}" cy="${H - 6}" r="2.6" fill="${col}"/>` : ""}`; x += W; }
    else { const bx = x - W * 0.32; ng += `<rect x="${bx}" y="0" width="${W * 0.64}" height="${H * 0.6}" rx="1" fill="${on ? col : "#2a2d33"}"/>`; }
  }
  return `<svg class="cn-mini-piano" viewBox="-1 -1 ${x + 2} ${H + 2}" width="${x + 2}" height="${H + 2}" aria-hidden="true">${bl}${ng}</svg>`;
}
function cnVoicing(a, semis) {
  const pc = (a.pc + semis + 120) % 12;
  if (a.tipo === "5") {
    const f = (pc - 4 + 12) % 12, g = (pc - 9 + 12) % 12;
    const fr = f <= 7 ? [f, f + 2, f + 2, -1, -1, -1] : [-1, g, g + 2, g + 2, -1, -1];
    return { v: { fr, dedos: fr.map(x => x <= 0 ? "" : x === Math.min(...fr.filter(y => y > 0)) ? 1 : 3), cejilla: null, midis: fr.map((x, i) => x < 0 ? null : AFIN.guitarra[i] + x).filter(x => x !== null) }, raiz: pc };
  }
  if (!AC_GR[a.tipo]) return null;
  const bajo = a.bajoPc === null || a.bajoPc === undefined ? null : (a.bajoPc + semis + 120) % 12;
  const vs = buscarVoicings(pc, a.tipo, { bajo }); const v = vs[0] || (bajo !== null ? buscarVoicings(pc, a.tipo, {})[0] : null);
  return v ? { v, raiz: pc, vs: vs.length ? vs : [v] } : null;
}
function cnPop(a, semisForma, trans, nombre, u) {
  const pop = $("#cnPop"); if (!pop) return;
  const pcF = (a.pc + semisForma + 120) % 12; const tipo = AC_GR[a.tipo] ? a.tipo : null;
  const notas = tipo ? deletrear(pcF, tipo) : []; const grDe = new Map(notas.map(n => [n.pc, n.g])); grDe.lat = new Map(notas.map(n => [n.pc, n.lat]));
  const vz = cnVoicing(a, semisForma); CN.pop = { a, semisForma, trans, nombre, u, idx: CN.pop?.a?.txt === a.txt ? CN.pop.idx : 0 };
  const vs = vz?.vs || (vz ? [vz.v] : []); const idx = Math.min(CN.pop.idx, Math.max(0, vs.length - 1)); const v = vs[idx];
  let dib = "";
  if (CN.inst === "guitarra") dib = v ? `<div class="cn-pop-d">${svgDiagrama(v, pcF, grDe, { etiqueta: "dedos" })}</div>${vs.length > 1 ? `<div class="ac-nav"><button class="btn sm" id="cnPa" ${idx ? "" : "disabled"} aria-label="Anterior">${ic("anterior", 16)}</button><span class="small">Posición ${idx + 1} de ${vs.length}</span><button class="btn sm" id="cnPs" ${idx < vs.length - 1 ? "" : "disabled"} aria-label="Siguiente">${ic("siguiente", 16)}</button></div>` : ""}` : `<p class="small muted">No tengo una posición para este acorde.</p>`;
  else { const ms = midisCn(a, trans); const lo = Math.min(...ms), d0 = lo - (lo % 12); dib = `<div class="piano-box">${svgPianoAc(ms, (a.pc + trans + 120) % 12, tipo ? new Map(deletrear((a.pc + trans + 120) % 12, tipo).map(n => [n.pc, n.g])) : null, d0, Math.max(d0 + 23, Math.max(...ms) + 2))}</div>`; }
  pop.innerHTML = `<div class="cn-pop-h"><b>${esc(nombre)}</b><span class="grow small muted">${tipo ? esc(AC_LARGO[tipo]) : a.tipo === "5" ? "quinta (power chord)" : ""}${u?.rom ? ` · ${esc(u.rom)}` : ""}</span><button class="btn ghost sm" id="cnPopX" aria-label="Cerrar">${ic("x", 16)}</button></div>
    ${dib}
    ${notas.length ? `<div class="small muted" style="margin-top:6px">Notas: ${notas.map(n => n.lat).join(" · ")}</div>` : ""}
    ${u?.fn ? `<div class="small" style="margin-top:6px">${esc(u.fn.txt)}${u.fn.det ? `. <span class="muted">${esc(u.fn.det)}</span>` : ""}</div>` : ""}
    <div class="row" style="margin-top:10px"><button class="btn sm primary" id="cnPopT">${ic("play", 16)}Escuchar</button>${tipo && typeof irA === "function" ? `<button class="btn sm" id="cnPopAc">Ver en Acordes</button>` : ""}</div>
    ${typeof rvEditarDigitacion === "function" && CN.inst === "guitarra" && tipo ? `<div class="row cn-pop-rev">${v?.propia ? `<span class="small rv-tuya">${ic("check", 12)}Digitación tuya</span>` : ""}<button class="btn sm ghost" id="cnPopDig">${ic("lapiz", 14)}Corregir digitación</button><button class="btn sm ghost" id="cnPopAviso">${ic("alerta", 14)}Avisar un error</button></div>` : ""}`;
  pop.hidden = false;
  const sonar = () => CN.inst === "guitarra" && v ? tocarMidis(v.midis.map(m => m + (trans - semisForma)), 0.03, 1.8, "guitarra") : tocarMidis(midisCn(a, trans), 0.01, 1.8);
  sonar();
  $("#cnPopX").onclick = () => { pop.hidden = true; CN.pop = null; };
  $("#cnPopT").onclick = sonar;
  $("#cnPa") && ($("#cnPa").onclick = () => { CN.pop.idx = idx - 1; cnPop(a, semisForma, trans, nombre, u); });
  $("#cnPs") && ($("#cnPs").onclick = () => { CN.pop.idx = idx + 1; cnPop(a, semisForma, trans, nombre, u); });
  const bajoF = a.bajoPc === null || a.bajoPc === undefined ? null : (a.bajoPc + semisForma + 120) % 12;
  $("#cnPopDig") && ($("#cnPopDig").onclick = () => rvEditarDigitacion({ raiz: pcF, tipo, bajo: bajoF, nombre, v, listo: () => { CN.pop = null; render(); cnPop(a, semisForma, trans, nombre, u); } }));
  $("#cnPopAviso") && ($("#cnPopAviso").onclick = () => { const c = cnActual(); rpAvisar({ tipo: "acorde", donde: `${nombre}${v ? ` (${v.fr.map(f => f < 0 ? "x" : f).join(" ")})` : ""}${c ? ` en "${c.titulo}"` : ""}`, ref: { acorde: nombre, raiz: pcF, tipoAc: tipo, bajo: bajoF, fr: v?.fr || null, propia: !!v?.propia, cancion: c?.id } }); });
  $("#cnPopAc") && ($("#cnPopAc").onclick = () => { cnParar(); AC.raiz = pcF; AC.tipo = tipo; AC.bajo = a.bajoPc === null || a.bajoPc === undefined ? null : (a.bajoPc + semisForma + 120) % 12; AC.modo = "buscar"; AC.inst = CN.inst; irA("acordes"); });
}
function cnMastilTab(T, tt, trans) { // tt: tonalidad como suena
  const raiz = tt ? tt.pc : (T.notas[0].midi + trans) % 12;
  const CROM = ["1", "b2", "2", "b3", "3", "4", "b5", "5", "b6", "6", "b7", "7"];
  const grDe = new Map(); if (tt) CN_DIAT[tt.modo].forEach(([g]) => grDe.set((tt.pc + g) % 12, CROM[g]));
  T.notas.forEach(n => { const pc = (n.midi + trans + 120) % 12; if (!grDe.has(pc)) grDe.set(pc, CROM[(pc - raiz + 12) % 12]); });
  const mover = f => { f += trans; while (f < 0) f += 12; while (f > 22) f -= 12; return f; };
  const marcado = T.notas.map(n => ({ cuerda: T.afin[n.s], f: mover(n.f) }));
  const fmax = Math.max(12, ...marcado.map(m => m.f)) + 1;
  return `<div class="mastil-box">${svgMastil(raiz, grDe, T.afin.slice().reverse(), Math.min(22, fmax), marcado)}</div><p class="small muted">${tt ? `La escala de ${esc(nombreTono(tt))} en todo el diapasón (en azul la tónica); en negro, las notas de esta tablatura.` : "En negro, las notas de esta tablatura."}</p>`;
}
