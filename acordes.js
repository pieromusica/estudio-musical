// =====================================================================
//  Acordes: buscador (guitarra, piano, bajo) y "¿qué acorde es?".
//  Las posiciones de guitarra se calculan: se prueban todas las combinaciones
//  en ventanas de 4 trastes y se ordenan por lo cómodas que son.
// =====================================================================
const AC = { raiz: 9, tipo: "m7", bajo: null, inst: "guitarra", idx: 0, etiqueta: "dedos", inversiones: false, inv: 0, modo: "buscar", rev: [null, null, null, null, null, null], revInst: "guitarra", revPiano: new Set(), cache: null };
const AFIN = { guitarra: [40, 45, 50, 55, 59, 64], bajo: [28, 33, 38, 43] };
const R_EN = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const R_LAT = ["Do", "Do♯", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];
const R_ALT = ["", "C♯ / D♭", "", "D♯ / E♭", "", "", "F♯ / G♭", "", "G♯ / A♭", "", "A♯ / B♭", ""];
const AC_TIPOS = [
  ["Tríadas", [["M", "Mayor"], ["m", "Menor"], ["dim", "dim"], ["aum", "aum"], ["sus2", "sus2"], ["sus4", "sus4"]]],
  ["Séptimas", [["maj7", "maj7"], ["7", "7"], ["m7", "m7"], ["m7b5", "m7♭5"], ["dim7", "°7"], ["mMaj7", "m(maj7)"], ["7sus4", "7sus4"]]],
  ["Color", [["6", "6"], ["m6", "m6"], ["add9", "add9"], ["9", "9"], ["maj9", "maj9"], ["m9", "m9"], ["7b9", "7♭9"], ["7#9", "7♯9"], ["13", "13"], ["m11", "m11"]]],
];
const AC_SUF = { M: "", m: "m", dim: "°", aum: "+", sus2: "sus2", sus4: "sus4", maj7: "maj7", "7": "7", m7: "m7", m7b5: "m7♭5", dim7: "°7", mMaj7: "m(maj7)", "7sus4": "7sus4", "6": "6", m6: "m6", add9: "add9", "9": "9", maj9: "maj9", m9: "m9", "7b9": "7♭9", "7#9": "7♯9", "13": "13", m11: "m11" };
const AC_LARGO = { M: "mayor", m: "menor", dim: "disminuido", aum: "aumentado", sus2: "con 2ª suspendida", sus4: "con 4ª suspendida", maj7: "con séptima mayor", "7": "séptima de dominante", m7: "menor séptima", m7b5: "semidisminuido", dim7: "disminuido séptima", mMaj7: "menor con séptima mayor", "7sus4": "séptima con 4ª suspendida", "6": "con sexta", m6: "menor con sexta", add9: "con novena agregada", "9": "novena de dominante", maj9: "novena con séptima mayor", m9: "menor novena", "7b9": "séptima con novena menor", "7#9": "séptima con novena aumentada", "13": "trecena de dominante", m11: "menor oncena" };
const AC_CARACTER = {
  M: "Estable y luminoso. Es la tónica de las tonalidades mayores.",
  m: "Estable y más oscuro. Tónica de las tonalidades menores.",
  dim: "Tenso e inestable: casi siempre resuelve subiendo medio tono desde la fundamental.",
  aum: "Suena suspendido, como de ensueño. Se usa de paso entre dos acordes.",
  sus2: "Abierto y sin tercera: no es ni mayor ni menor.",
  sus4: "Una tensión suave que suele resolver bajando la 4ª a la 3ª.",
  maj7: "Suave y sofisticado. Muy usado en bossa, pop y jazz como tónica.",
  "7": "El acorde de dominante: tiene un tritono que pide ir a la tónica.",
  m7: "Un menor relajado. Es el ii del ii–V–I.",
  m7b5: "El ii de las tonalidades menores (iiø–V–i).",
  dim7: "Simétrico: se repite cada 3 semitonos. Funciona como dominante sin fundamental.",
  mMaj7: "Menor con una tensión de película de suspenso.",
  "7sus4": "Dominante sin la tercera: tensión más suave, típico del funk y del pop.",
  "6": "Mayor con color clásico de swing. También es la inversión de un m7.",
  m6: "Menor con color dórico.",
  add9: "Mayor con brillo, sin séptima. Muy de pop y folk en guitarra.",
  "9": "Dominante con más color. Muy usado en funk y blues.",
  maj9: "Maj7 con aire, típico del neo soul.",
  m9: "Menor suave y abierto.",
  "7b9": "Dominante muy tenso; lleva bien a una tónica menor.",
  "7#9": "Mayor y menor al mismo tiempo: el acorde del rock de los 60.",
  "13": "Dominante completo del jazz y del blues.",
  m11: "Menor con cuartas: sonido modal y moderno.",
};
// Grados de cada tipo, en el mismo orden que Sonido.ACORDES
const AC_GR = {
  M: ["1", "3", "5"], m: ["1", "b3", "5"], dim: ["1", "b3", "b5"], aum: ["1", "3", "#5"], sus2: ["1", "2", "5"], sus4: ["1", "4", "5"],
  maj7: ["1", "3", "5", "7"], "7": ["1", "3", "5", "b7"], m7: ["1", "b3", "5", "b7"], m7b5: ["1", "b3", "b5", "b7"], dim7: ["1", "b3", "b5", "bb7"], mMaj7: ["1", "b3", "5", "7"], "7sus4": ["1", "4", "5", "b7"],
  "6": ["1", "3", "5", "6"], m6: ["1", "b3", "5", "6"], add9: ["1", "3", "5", "9"], "9": ["1", "3", "5", "b7", "9"], maj9: ["1", "3", "5", "7", "9"], m9: ["1", "b3", "5", "b7", "9"],
  "7b9": ["1", "3", "5", "b7", "b9"], "7#9": ["1", "3", "5", "b7", "#9"], "13": ["1", "3", "b7", "9", "13"], m11: ["1", "b3", "b7", "9", "11"],
};
const GR_NOMBRE = { "1": "fundamental", "2": "segunda", "b3": "tercera menor", "3": "tercera mayor", "4": "cuarta", "b5": "quinta disminuida", "5": "quinta justa", "#5": "quinta aumentada", "6": "sexta", "bb7": "séptima disminuida", "b7": "séptima menor", "7": "séptima mayor", "b9": "novena menor", "9": "novena", "#9": "novena aumentada", "11": "oncena", "13": "trecena" };
const grTxt = g => g.replace(/bb/, "𝄫").replace(/b/, "♭").replace(/#/, "♯");

// Ortografía: cada grado usa su letra (La–Do–Mi–Sol, no La–Do–Mi–Fa♯♯)
function deletrear(raiz, tipo) {
  const letras = "CDEFGAB", natural = [0, 2, 4, 5, 7, 9, 11], lat = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
  const li = letras.indexOf(R_EN[raiz][0]);
  return Sonido.ACORDES[tipo].map((iv, k) => {
    const g = AC_GR[tipo][k]; const num = parseInt(g.replace(/[^0-9]/g, ""), 10);
    const l = letras[(li + num - 1) % 7]; const pc = (raiz + iv) % 12;
    let alt = ((pc - natural[letras.indexOf(l)]) % 12 + 12) % 12; if (alt > 6) alt -= 12;
    const s = { "-2": "𝄫", "-1": "♭", 0: "", 1: "♯", 2: "𝄪" }[alt] ?? "";
    return { pc, g, en: l + s.replace("♭", "b").replace("♯", "#"), lat: lat[l] + s };
  });
}
const nombreAc = (r, t, b = null) => `${R_EN[r]}${AC_SUF[t]}${b !== null && b !== r ? "/" + R_EN[b] : ""}`;
const nombreAcLat = (r, t, b = null) => `${R_LAT[r]}${AC_SUF[t] === "m" ? "m" : AC_SUF[t] ? " " + AC_SUF[t] : ""}${b !== null && b !== r ? " con bajo en " + R_LAT[b] : ""}`;

// ---------------- Búsqueda de posiciones en guitarra ----------------
function buscarVoicings(raiz, tipo, { inversiones = false, bajo = null } = {}) {
  const ints = Sonido.ACORDES[tipo], grs = AC_GR[tipo];
  const grDe = new Map(); ints.forEach((iv, k) => grDe.set((raiz + iv) % 12, grs[k]));
  const opcional = g => g === "5" || ((tipo === "13" || tipo === "m11") && g === "9");
  const req = grs.filter(g => !opcional(g));
  const cu = AFIN.guitarra, n = cu.length, vistos = new Map();
  for (let b = 1; b <= 12; b++) {
    const ops = cu.map(c => { const o = [-1]; [0, b, b + 1, b + 2, b + 3].forEach(f => { if (!o.includes(f) && grDe.has((c + f) % 12)) o.push(f); }); return o; });
    const cur = [];
    const rec = i => { if (i === n) return evaluar(cur.slice()); for (const f of ops[i]) { cur.push(f); rec(i + 1); cur.pop(); } };
    rec(0);
  }
  function evaluar(fr) {
    const key = fr.join(","); if (vistos.has(key)) return;
    const son = []; fr.forEach((f, i) => { if (f >= 0) son.push(i); });
    if (son.length < 3) return;
    const pri = son[0], ult = son[son.length - 1];
    let interiores = 0; for (let i = pri; i <= ult; i++) if (fr[i] < 0) interiores++;
    if (interiores > 1 || n - 1 - ult > 2) return;
    const midis = son.map(i => cu[i] + fr[i]); const bajoPc = midis[0] % 12;
    if (bajo !== null) { if (bajoPc !== bajo) return; }
    else if (!inversiones && bajoPc !== raiz) return;
    const presentes = new Set(midis.map(m => grDe.get(m % 12)));
    if (!req.every(g => presentes.has(g))) return;
    if (bajo !== null && !presentes.has("1")) return;
    const pis = son.filter(i => fr[i] > 0);
    let min = 0, max = 0, dedos = pis.length, cejilla = null;
    if (pis.length) {
      min = Math.min(...pis.map(i => fr[i])); max = Math.max(...pis.map(i => fr[i]));
      if (max - min > 3) return;
      if (dedos > 4) {
        const enMin = pis.filter(i => fr[i] === min); if (enMin.length < 2) return;
        const d = enMin[0], h = enMin[enMin.length - 1];
        for (let i = d; i <= h; i++) if (fr[i] < min) return; // cuerda al aire o apagada bajo la cejilla
        dedos = 1 + pis.filter(i => fr[i] > min).length; if (dedos > 4) return;
        cejilla = { fret: min, desde: d, hasta: h };
      }
    }
    let s = (max - min) * 0.6 + min * 0.12 + (n - son.length) * 0.9 + interiores * 2.5 + (cejilla ? 1.2 : 0) + dedos * 0.25;
    if (grs.includes("5") && !presentes.has("5")) s += 0.6;
    if (bajoPc !== raiz && bajo === null) s += 2;
    const abiertas = fr.filter(f => f === 0).length;
    if (min >= 4) s += abiertas * 1.5;
    if (max >= 4) for (let i = pri + 1; i < ult; i++) if (fr[i] === 0 && fr.slice(0, i).some(f => f > 0) && fr.slice(i + 1).some(f => f > 0)) s += 1;
    if (fr[n - 1] < 0) s += 0.6;
    if (esFormaConocida(fr, raiz, tipo)) s -= 1.5;
    vistos.set(key, { fr, s, min, max, cejilla, midis, bajoPc, dedos: digitacion(fr, cejilla) });
  }
  // Elegir variedad: no repetir dos formas casi iguales en la misma zona
  const todos = [...vistos.values()].sort((a, b) => a.s - b.s); const elegidos = [];
  for (const v of todos) {
    if (elegidos.length >= 10) break;
    const parecido = elegidos.some(e => Math.abs(e.min - v.min) <= 1 && e.fr.filter((f, i) => f === v.fr[i]).length >= 5);
    if (!parecido) elegidos.push(v);
  }
  const propia = typeof digitacionPropia === "function" ? digitacionPropia(raiz, tipo, bajo) : null; // la que corregiste vos va primera
  if (propia) { const k = propia.fr.join(","); return [propia, ...elegidos.filter(v => v.fr.join(",") !== k)]; }
  return elegidos;
}
// Formas que todo guitarrista conoce: acordes abiertos y cejillas con forma de Mi y de La
const FORMAS_ABIERTAS = {
  M: ["x32010", "x02220", "320003", "320033", "022100", "xx0232"], m: ["x02210", "022000", "xx0231"],
  "7": ["x32310", "x02020", "320001", "020100", "xx0212", "x21202"], m7: ["x02010", "020000", "xx0211", "022030"],
  maj7: ["x32000", "x02120", "320002", "021100", "xx0222", "xx3210"], sus4: ["x02230", "xx0233", "022200"], sus2: ["x02200", "xx0230"],
};
const FORMAS_MOVILES = { // [cuerda de la fundamental, desplazamientos desde el traste de la fundamental]
  M: [[0, [0, 2, 2, 1, 0, 0]], [1, [null, 0, 2, 2, 2, 0]]], m: [[0, [0, 2, 2, 0, 0, 0]], [1, [null, 0, 2, 2, 1, 0]]],
  "7": [[0, [0, 2, 0, 1, 0, 0]], [1, [null, 0, 2, 0, 2, 0]]], m7: [[0, [0, 2, 0, 0, 0, 0]], [1, [null, 0, 2, 0, 1, 0]]],
  maj7: [[0, [0, null, 1, 1, 0, null]], [1, [null, 0, 2, 1, 2, 0]]], m7b5: [[0, [0, null, 0, 0, -1, null]], [1, [null, 0, 1, 0, 1, null]]],
  dim7: [[1, [null, 0, 1, -1, 1, null]], [0, [0, null, -1, 0, -1, null]]], "6": [[1, [null, 0, 2, 2, 2, 2]]], m6: [[1, [null, 0, 2, -1, 1, null]]],
  "9": [[1, [null, 0, -1, 0, 0, 0]]], m9: [[1, [null, 0, -2, 0, 0, null]]], maj9: [[1, [null, 0, -1, 1, 0, null]]], "13": [[0, [0, null, 0, 1, 2, null]]],
  "7sus4": [[1, [null, 0, 2, 0, 3, 0]]], sus4: [[1, [null, 0, 2, 2, 3, 0]]], "7#9": [[1, [null, 0, -1, 0, 1, null]]],
};
function esFormaConocida(fr, raiz, tipo) {
  const txt = fr.map(f => f < 0 ? "x" : f).join("");
  if (raiz === undefined) return false;
  if ((FORMAS_ABIERTAS[tipo] || []).includes(txt) && fr.every(f => f < 10)) return true;
  for (const [c, des] of FORMAS_MOVILES[tipo] || []) {
    const base = ((raiz - AFIN.guitarra[c]) % 12 + 12) % 12; for (const b of [base, base + 12]) {
      if (b < 1 || b > 14) continue;
      if (des.every((d, i) => d === null ? fr[i] < 0 : fr[i] === b + d)) return true;
    }
  }
  return false;
}
function digitacion(fr, cej) {
  const d = fr.map(() => null); const pis = fr.map((f, i) => [f, i]).filter(([f]) => f > 0);
  if (!pis.length) return d;
  const base = Math.min(...pis.map(([f]) => f)); let ult = 0;
  if (cej) { for (let i = cej.desde; i <= cej.hasta; i++) if (fr[i] === cej.fret) d[i] = 1; ult = 1; }
  pis.filter(([f, i]) => d[i] === null).sort((a, b) => a[0] - b[0] || a[1] - b[1]).forEach(([f, i]) => {
    const prop = f - base + 1 + (cej ? 0 : 0); const dedo = Math.min(4, Math.max(prop, ult + 1)); d[i] = dedo; ult = dedo;
  });
  return d;
}

// ---------------- Dibujos ----------------
function svgDiagrama(v, raiz, grDe, { chico = false, etiqueta = "dedos" } = {}) {
  const fr = v.fr; const pis = fr.filter(f => f > 0);
  const maxF = pis.length ? Math.max(...pis) : 0, minF = pis.length ? Math.min(...pis) : 0;
  const ini = maxF <= 4 ? 1 : minF; const nF = 5;
  const sx = chico ? 13 : 26, fy = chico ? 17 : 34, X0 = chico ? 14 : 40, Y0 = chico ? 16 : 44, r = chico ? 5 : 11;
  const W = X0 * 2 + sx * 5 - (chico ? 0 : 16), H = Y0 + fy * nF + (chico ? 6 : 30);
  let o = "";
  if (ini === 1) o += `<rect x="${X0 - 1}" y="${Y0 - (chico ? 3 : 5)}" width="${sx * 5 + 2}" height="${chico ? 3 : 5}" rx="1" fill="#1f2328"/>`;
  else if (!chico) o += `<text x="${X0 - 14}" y="${Y0 + fy * 0.5 + 5}" font-size="13" fill="#5b6068" text-anchor="end">${ini}ª</text>`;
  else o += `<text x="${X0 - 6}" y="${Y0 + fy * 0.5 + 3}" font-size="8" fill="#8b9098" text-anchor="end">${ini}</text>`;
  for (let f = 0; f <= nF; f++) o += `<line x1="${X0}" x2="${X0 + sx * 5}" y1="${Y0 + f * fy}" y2="${Y0 + f * fy}" stroke="#d4d4cf" stroke-width="${chico ? 1 : 1.2}"/>`;
  for (let i = 0; i < 6; i++) o += `<line x1="${X0 + i * sx}" x2="${X0 + i * sx}" y1="${Y0}" y2="${Y0 + fy * nF}" stroke="#9a9a94" stroke-width="${chico ? 0.8 : 1 + (5 - i) * 0.22}"/>`;
  // arriba: × o ○
  fr.forEach((f, i) => {
    const x = X0 + i * sx, y = Y0 - (chico ? 8 : 18);
    if (f < 0) { const k = chico ? 3 : 5; o += `<path d="M${x - k} ${y - k}L${x + k} ${y + k}M${x + k} ${y - k}L${x - k} ${y + k}" stroke="#8b9098" stroke-width="${chico ? 1.2 : 1.6}"/>`; }
    else if (f === 0) { const m = AFIN.guitarra[i] % 12; o += `<circle cx="${x}" cy="${y}" r="${chico ? 3.2 : 6}" fill="none" stroke="${m === raiz ? "var(--accent)" : "#5b6068"}" stroke-width="${chico ? 1.2 : 1.6}"/>`; }
  });
  if (v.cejilla) {
    const c = v.cejilla; const y = Y0 + (c.fret - ini + 0.5) * fy;
    o += `<rect x="${X0 + c.desde * sx - r}" y="${y - r}" width="${(c.hasta - c.desde) * sx + 2 * r}" height="${2 * r}" rx="${r}" fill="#1f2328"/>`;
  }
  fr.forEach((f, i) => {
    if (f <= 0) return; const x = X0 + i * sx, y = Y0 + (f - ini + 0.5) * fy; const pc = (AFIN.guitarra[i] + f) % 12; const esRaiz = pc === raiz;
    o += `<circle cx="${x}" cy="${y}" r="${r}" fill="${esRaiz ? "var(--accent)" : "#1f2328"}"/>`;
    if (!chico) {
      const t = etiqueta === "dedos" ? (v.dedos[i] ?? "") : etiqueta === "grados" ? grTxt(grDe.get(pc) || "") : (grDe.lat?.get(pc) || "");
      o += `<text x="${x}" y="${y + 4.5}" font-size="${String(t).length > 2 ? 9.5 : 12}" font-weight="600" fill="#fff" text-anchor="middle">${t}</text>`;
    }
  });
  if (!chico) fr.forEach((f, i) => {
    if (f < 0) return; const pc = (AFIN.guitarra[i] + f) % 12; const x = X0 + i * sx;
    const t = etiqueta === "grados" ? (grDe.lat?.get(pc) || "") : grTxt(grDe.get(pc) || "");
    o += `<text x="${x}" y="${Y0 + fy * nF + 20}" font-size="11" fill="${pc === raiz ? "var(--accent)" : "#8b9098"}" text-anchor="middle">${t}</text>`;
  });
  return `<svg viewBox="0 0 ${W} ${H}"${chico ? ` width="${W}"` : ""} class="${chico ? "diag-mini" : "diag"}" role="img" aria-label="Diagrama del acorde">${o}</svg>`;
}
function svgMastil(raiz, grDe, cuerdas, trastes = 15, marcado = null) {
  const X0 = 58, FW = 44, SH = 22, Y0 = 18, W = X0 + trastes * FW + 12, H = Y0 * 2 + SH * (cuerdas.length - 1) + 8;
  let o = `<rect x="${X0}" y="${Y0 - 8}" width="${trastes * FW}" height="${SH * (cuerdas.length - 1) + 16}" fill="#fafaf8" rx="4"/>`;
  for (let f = 0; f <= trastes; f++) o += `<line x1="${X0 + f * FW}" y1="${Y0 - 8}" x2="${X0 + f * FW}" y2="${Y0 + SH * (cuerdas.length - 1) + 8}" stroke="${f === 0 ? "#1f2328" : "#dcdcd6"}" stroke-width="${f === 0 ? 3.5 : 1.2}"/>`;
  [3, 5, 7, 9, 12, 15].forEach(f => { if (f <= trastes) o += `<text x="${X0 + (f - 0.5) * FW}" y="${H - 2}" font-size="10" fill="#a3a7ae" text-anchor="middle">${f}</text>`; });
  const orden = [...cuerdas].reverse(); // aguda arriba
  orden.forEach((c, k) => {
    const y = Y0 + k * SH; o += `<line x1="${X0}" x2="${X0 + trastes * FW}" y1="${y}" y2="${y}" stroke="#a8a8a2" stroke-width="${1 + (orden.length - 1 - k) * 0.3}"/>`;
    o += `<text x="14" y="${y + 4}" font-size="11" fill="#8b9098" text-anchor="middle">${R_LAT[c % 12].replace("♭", "b").replace("♯", "#")}</text>`;
    for (let f = 0; f <= trastes; f++) {
      const pc = (c + f) % 12; if (!grDe.has(pc)) continue;
      const x = f === 0 ? X0 - 17 : X0 + (f - 0.5) * FW; const esR = pc === raiz;
      const en = marcado && marcado.some(m => m.cuerda === c && m.f === f);
      o += `<circle cx="${x}" cy="${y}" r="9.5" fill="${esR ? "var(--accent)" : en ? "#1f2328" : "#fff"}" stroke="${esR ? "var(--accent)" : en ? "#1f2328" : "#c4c6cc"}" stroke-width="1.4"/>`;
      o += `<text x="${x}" y="${y + 3.6}" font-size="9.5" font-weight="600" text-anchor="middle" fill="${esR || en ? "#fff" : "#5b6068"}">${grTxt(grDe.get(pc))}</text>`;
    }
  });
  return `<svg viewBox="0 0 ${W} ${H}" class="mastil" role="img" aria-label="Notas del acorde en todo el diapasón">${o}</svg>`;
}
function svgPianoAc(notas, raiz, grDe, desde = 48, hasta = 83, interactivo = false) {
  const negra = m => [1, 3, 6, 8, 10].includes(m % 12); const W = 30, H = 120; let x = 0, bl = "", ng = "", pts = ""; const set = new Set(notas);
  for (let m = desde; m <= hasta; m++) {
    const on = set.has(m), pc = m % 12, esR = raiz !== null && pc === raiz;
    const lbl = on ? (grDe ? grTxt(grDe.get(pc) || "") : R_LAT[pc].replace("♭", "b").replace("♯", "#")) : "";
    const dato = interactivo ? `data-k="${m}"` : "";
    if (!negra(m)) {
      bl += `<rect ${dato} x="${x}" y="0" width="${W}" height="${H}" rx="4" fill="${on ? "#eceef8" : "#fff"}" stroke="#d6d6d2"/>`;
      if (on) pts += `<circle cx="${x + W / 2}" cy="${H - 18}" r="11" fill="${esR ? "var(--accent)" : "#1f2328"}" pointer-events="none"/><text x="${x + W / 2}" y="${H - 14}" font-size="${lbl.length > 2 ? 8.5 : 10.5}" font-weight="600" text-anchor="middle" fill="#fff" pointer-events="none">${lbl}</text>`;
      else if (pc === 0) bl += `<text x="${x + W / 2}" y="${H - 10}" font-size="9.5" text-anchor="middle" fill="#a3a7ae" pointer-events="none">Do${m / 12 - 1}</text>`;
      x += W;
    } else {
      const bx = x - W * 0.32, bw = W * 0.64;
      ng += `<rect ${dato} x="${bx}" y="0" width="${bw}" height="${H * 0.62}" rx="3" fill="${on ? "#3a3f48" : "#2a2d33"}"/>`;
      if (on) pts += `<circle cx="${bx + bw / 2}" cy="${H * 0.62 - 14}" r="9" fill="${esR ? "var(--accent)" : "#fff"}" pointer-events="none"/><text x="${bx + bw / 2}" y="${H * 0.62 - 10.5}" font-size="${lbl.length > 2 ? 7.5 : 9.5}" font-weight="600" text-anchor="middle" fill="${esR ? "#fff" : "#1f2328"}" pointer-events="none">${lbl}</text>`;
    }
  }
  return `<svg viewBox="0 0 ${x} ${H}" class="piano-ac" role="img" aria-label="Teclado">${bl}${ng}${pts}</svg>`;
}

// ---------------- Sonido ----------------
function tocarMidis(midis, gap = 0.035, dur = 1.8, timbre = "piano") {
  const bus = Sonido.nuevoBus(); const t0 = Sonido.ac().currentTime + 0.04;
  midis.forEach((m, k) => Sonido.nota(m, t0 + k * gap, dur, 0.3, bus.out, timbre));
}

// ---------------- Vista ----------------
function vistaAcordes(v) {
  v.innerHTML = `
  <div class="page-head"><h1>Acordes</h1><p class="lead">Buscá cualquier acorde y mirá cómo se toca, o armalo en el diapasón y la app te dice cuál es.</p></div>
  <div class="seg" style="margin-bottom:20px">${[["buscar", "Buscar un acorde"], ["nombrar", "¿Qué acorde es?"]].map(([k, t]) => `<button data-acmodo="${k}" class="${AC.modo === k ? "on" : ""}">${t}</button>`).join("")}</div>
  <div id="acCuerpo"></div>`;
  v.querySelectorAll("[data-acmodo]").forEach(b => b.onclick = () => { AC.modo = b.dataset.acmodo; Sonido.callar(); render(); });
  AC.modo === "buscar" ? acBuscar($("#acCuerpo")) : acNombrar($("#acCuerpo"));
}
function acBuscar(c) {
  const { raiz, tipo, bajo } = AC; const notas = deletrear(raiz, tipo);
  const grDe = new Map(notas.map(n => [n.pc, n.g])); grDe.lat = new Map(notas.map(n => [n.pc, n.lat]));
  const clave = `${raiz}|${tipo}|${bajo}|${AC.inversiones}`;
  if (!AC.cache || AC.cache.clave !== clave) { AC.cache = { clave, vs: buscarVoicings(raiz, tipo, { inversiones: AC.inversiones, bajo }) }; AC.idx = 0; }
  const vs = AC.cache.vs; if (AC.idx >= vs.length) AC.idx = 0; const vz = vs[AC.idx];
  const nombre = nombreAc(raiz, tipo, bajo);
  c.innerHTML = `
  <div class="ac-sel">
    <div class="ac-raices">${R_LAT.map((t, i) => `<button data-raiz="${i}" class="${i === raiz ? "on" : ""}"><b>${t}</b><span>${R_ALT[i] || R_EN[i]}</span></button>`).join("")}</div>
    <div class="ac-tipos">${AC_TIPOS.map(([g, ts]) => `<div class="ac-tg"><span class="small muted">${g}</span><div class="pills">${ts.map(([k, t]) => `<button data-tipo="${k}" class="${k === tipo ? "on" : ""}">${t}</button>`).join("")}</div></div>`).join("")}</div>
    <div class="ac-txt"><span class="muted">${ic("buscar", 16)}</span><input id="acTxt" placeholder="O escribilo: F#m7, Sib7, Do/Mi, Bbmaj9…" autocomplete="off"><span class="small" id="acErr" style="color:var(--bad)"></span></div>
  </div>

  <div class="ac-head">
    <div class="grow">
      <div class="ac-nombre">${esc(nombre)}</div>
      <div class="muted">${esc(nombreAcLat(raiz, tipo, bajo))} · ${esc(AC_LARGO[tipo])}</div>
    </div>
    ${segHTML("acInst", [["guitarra", "Guitarra"], ["piano", "Piano"], ["bajo", "Bajo"]], AC.inst)}
  </div>
  <div class="ac-formula">${notas.map(n => `<div class="${n.g === "1" ? "r" : ""}"><b>${n.lat}</b><span>${grTxt(n.g)}</span><i>${GR_NOMBRE[n.g]}</i></div>`).join("")}</div>
  <p class="small muted ac-car">${esc(AC_CARACTER[tipo])}</p>
  <div id="acInstr"></div>`;

  const cont = $("#acInstr");
  if (AC.inst === "guitarra") {
    cont.innerHTML = vz ? `
    <div class="ac-guit">
      <div class="ac-diag-box">${svgDiagrama(vz, raiz, grDe, { etiqueta: AC.etiqueta })}</div>
      <div class="ac-lado">
        <div class="ac-nav"><button class="btn sm" id="acAnt" ${AC.idx ? "" : "disabled"} aria-label="Posición anterior">${ic("anterior", 16)}</button><span>Posición <b>${AC.idx + 1}</b> de ${vs.length}</span><button class="btn sm" id="acSig" ${AC.idx < vs.length - 1 ? "" : "disabled"} aria-label="Posición siguiente">${ic("siguiente", 16)}</button></div>
        <div class="small muted" style="margin:14px 0 6px">En los puntos</div>
        ${segHTML("etiqueta", [["dedos", "Dedos"], ["notas", "Notas"], ["grados", "Grados"]], AC.etiqueta)}
        <div class="row" style="margin-top:16px"><button class="btn primary" id="acRasg">${ic("play", 16)}Rasguear</button><button class="btn" id="acArp">${ic("ritmo", 16)}Arpegiar</button></div>
        <label class="tgl" style="margin-top:14px"><input type="checkbox" id="acInv" ${AC.inversiones ? "checked" : ""} ${bajo !== null ? "disabled" : ""}> Mostrar también inversiones</label>
        <p class="small muted" style="margin-top:12px">${vz.cejilla ? `Cejilla en el traste ${vz.cejilla.fret}. ` : ""}${vz.fr.map(f => f < 0 ? "x" : f).join(" ")} (de 6ª a 1ª cuerda)${vz.propia ? ` · <span class="rv-tuya">${ic("check", 12)}Digitación tuya</span>` : ""}</p>
        ${typeof rvEditarDigitacion === "function" ? `<div class="row" style="margin-top:10px"><button class="btn sm ghost" id="acDig">${ic("lapiz", 16)}Corregir esta digitación</button><button class="btn sm ghost" id="acAviso">${ic("alerta", 16)}Avisar un error</button></div>` : ""}
      </div>
    </div>
    <div class="ac-strip">${vs.map((x, i) => `<button data-vz="${i}" class="${i === AC.idx ? "on" : ""}" aria-label="Posición ${i + 1}">${svgDiagrama(x, raiz, grDe, { chico: true })}</button>`).join("")}</div>
    <h2>En todo el diapasón</h2>
    <div class="mastil-box">${svgMastil(raiz, grDe, AFIN.guitarra, 15, vz.fr.map((f, i) => ({ cuerda: AFIN.guitarra[i], f })).filter(x => x.f >= 0))}</div>
    <p class="small muted">En azul las fundamentales; en negro, la posición elegida. Mirá cómo las mismas notas se repiten en formas distintas a lo largo del mástil.</p>`
      : `<div class="card muted">No encontré una posición cómoda con esas condiciones. Probá activar las inversiones.</div><label class="tgl"><input type="checkbox" id="acInv" ${AC.inversiones ? "checked" : ""}> Mostrar también inversiones</label>`;
  } else if (AC.inst === "piano") {
    const ints = Sonido.ACORDES[tipo]; const nInv = Math.min(ints.length, 4); if (AC.inv >= nInv) AC.inv = 0;
    let ms = ints.map(i => 60 + raiz - (raiz > 5 ? 12 : 0) + i);
    for (let k = 0; k < AC.inv; k++) { const m = ms.shift(); ms.push(m + 12); }
    while (Math.max(...ms) > 84) ms = ms.map(m => m - 12);
    const bajoM = 36 + (bajo ?? raiz) + ((bajo ?? raiz) > 7 ? -12 : 0) + 12;
    const todas = [bajoM, ...ms];
    cont.innerHTML = `
    <div class="row" style="margin-bottom:12px"><span class="small muted">Disposición</span>${segHTML("inv", Array.from({ length: nInv }, (_, k) => [String(k), ["Fundamental", "1ª inversión", "2ª inversión", "3ª inversión"][k]]), String(AC.inv))}</div>
    <div class="piano-box">${svgPianoAc(todas, raiz, grDe, 36, 84)}</div>
    <p class="small muted" style="margin-top:8px">Mano izquierda: ${R_LAT[(bajo ?? raiz)]} en el bajo. Mano derecha: ${ms.map(m => grDe.lat.get(m % 12)).join(" – ")}.</p>
    <div class="row" style="margin-top:12px"><button class="btn primary" id="acPBloque">${ic("play", 16)}Plaqué</button><button class="btn" id="acPArp">${ic("ritmo", 16)}Arpegiado</button></div>`;
    enlazarPills(cont, AC, () => { AC.inv = +AC.inv; render(); });
    $("#acPBloque").onclick = () => tocarMidis(todas, 0.006, 2);
    $("#acPArp").onclick = () => tocarMidis([...todas, ms[0] + 12], 0.2, 1.4);
  } else {
    const r0 = AFIN.bajo.map(c => [c, ((raiz - c) % 12 + 12) % 12]).sort((a, b) => a[1] - b[1])[0];
    const raizGrave = r0[0] + r0[1];
    const arp = [0, ...Sonido.ACORDES[tipo].slice(1).map(i => i % 12 + (i % 12 < 1 ? 12 : 0))].sort((a, b) => a - b).map(i => raizGrave + i);
    cont.innerHTML = `
    <div class="mastil-box">${svgMastil(raiz, grDe, AFIN.bajo, 12)}</div>
    <p class="small muted">Las notas del acorde en el bajo. Para una línea simple: fundamental en el primer tiempo y después 5ª, 8ª o la 3ª para conectar con el acorde siguiente.</p>
    <div class="row" style="margin-top:12px"><button class="btn primary" id="acBArp">${ic("play", 16)}Escuchar el arpegio</button><button class="btn" id="acBLinea">${ic("ritmo", 16)}Línea 1 – 5 – 8 – 5</button></div>`;
    $("#acBArp").onclick = () => tocarMidis([...arp, raizGrave + 12], 0.32, 0.5, "bajo");
    const quinta = grDe.has((raiz + 7) % 12) ? 7 : grDe.has((raiz + 6) % 12) ? 6 : 8;
    $("#acBLinea").onclick = () => tocarMidis([0, quinta, 12, quinta, 0, quinta, 12, quinta].map(i => raizGrave + i), 0.36, 0.34, "bajo");
  }

  // eventos
  c.querySelectorAll("[data-raiz]").forEach(b => b.onclick = () => { AC.raiz = +b.dataset.raiz; AC.bajo = null; render(); acSonarActual(); });
  c.querySelectorAll("[data-tipo]").forEach(b => b.onclick = () => { AC.tipo = b.dataset.tipo; AC.bajo = null; render(); acSonarActual(); });
  enlazarPills(c.querySelector(".ac-head"), AC, () => render());
  c.querySelectorAll("#acInstr [data-pill='etiqueta']").length && enlazarPills(c.querySelector(".ac-lado"), AC, () => render());
  c.querySelectorAll("[data-vz]").forEach(b => b.onclick = () => { AC.idx = +b.dataset.vz; render(); acSonarActual(); });
  $("#acAnt") && ($("#acAnt").onclick = () => { AC.idx--; render(); acSonarActual(); });
  $("#acSig") && ($("#acSig").onclick = () => { AC.idx++; render(); acSonarActual(); });
  $("#acInv") && ($("#acInv").onchange = ev => { AC.inversiones = ev.target.checked; render(); });
  $("#acRasg") && ($("#acRasg").onclick = () => tocarMidis(vz.midis, 0.03, 2, "guitarra"));
  $("#acDig") && ($("#acDig").onclick = () => rvEditarDigitacion({ raiz, tipo, bajo, nombre, v: vz, listo: () => { AC.cache = null; AC.idx = 0; render(); } }));
  $("#acAviso") && ($("#acAviso").onclick = () => rpAvisar({ tipo: "acorde", donde: `${nombre} (posición ${AC.idx + 1}: ${vz.fr.map(f => f < 0 ? "x" : f).join(" ")})`, ref: { acorde: nombre, raiz, tipoAc: tipo, bajo, fr: vz.fr, propia: !!vz.propia } }));
  $("#acArp") && ($("#acArp").onclick = () => tocarMidis([...vz.midis, ...vz.midis.slice(0, -1).reverse()], 0.19, 1.2, "guitarra"));
  const inp = $("#acTxt");
  inp.onkeydown = ev => {
    if (ev.key !== "Enter") return;
    const a = Sonido.parseAcorde(inp.value.trim());
    if (!a || !AC_GR[a.tipo]) { $("#acErr").textContent = "No reconozco ese acorde"; return; }
    AC.raiz = a.pc; AC.tipo = a.tipo; AC.bajo = a.bajoPc; render(); acSonarActual();
  };
}
function acSonarActual() {
  if (AC.inst !== "guitarra") return;
  const v = AC.cache?.vs?.[AC.idx]; if (v) tocarMidis(v.midis, 0.03, 1.6, "guitarra");
}

// ---------------- ¿Qué acorde es? ----------------
function acNombrar(c) {
  const guit = AC.revInst === "guitarra";
  const midis = guit ? AC.rev.map((f, i) => f === null || f < 0 ? null : AFIN.guitarra[i] + f).filter(m => m !== null)
    : [...new Set([...AC.revPiano, ...MIDI_IN.activas.keys()])].sort((a, b) => a - b);
  const res = midis.length >= 2 ? nombrarAcorde(midis, null) : null;
  let grDe = null, raiz = null;
  if (res && !res.intervalo && AC_GR[res.tipo]) { raiz = res.raiz; const ns = deletrear(res.raiz, res.tipo); grDe = new Map(ns.map(n => [n.pc, n.g])); }
  const notasTxt = [...new Set(midis.map(m => m % 12))].map(pc => R_LAT[pc]).join(" · ");
  c.innerHTML = `
  <div class="row" style="margin-bottom:14px">${segHTML("revInst", [["guitarra", "Guitarra"], ["piano", "Piano o teclado MIDI"]], AC.revInst)}<span class="grow"></span><button class="btn sm ghost" id="acLimpiar">${ic("basura", 16)}Limpiar</button></div>
  <div class="rev-res">
    ${res && !res.intervalo ? `<div class="ac-nombre">${esc(res.nombre)}</div>
      <div class="muted">${esc(R_LAT[res.raiz])} ${esc(AC_LARGO[res.tipo] || "")}${res.bajo !== res.raiz ? `, con ${esc(R_LAT[res.bajo])} en el bajo (${["fundamental", "", "", "1ª inversión", "1ª inversión", "", "", "2ª inversión", "", "", "3ª inversión", "3ª inversión"][((res.bajo - res.raiz) % 12 + 12) % 12] || "otra nota en el bajo"})` : ""}${res.falta ? `. Le falta la ${res.falta}` : ""}${res.exacto === false ? ". Tiene alguna nota de más" : ""}.</div>
      ${AC_GR[res.tipo] ? `<button class="btn sm" id="acVer" style="margin-top:10px">${ic("acordes", 16)}Ver en el buscador</button>` : ""}`
    : `<div class="ac-nombre muted" style="font-weight:400">${res?.intervalo ? esc(res.texto) : "—"}</div><div class="muted">${midis.length ? "Agregá al menos tres notas distintas." : guit ? "Tocá los trastes en el diapasón: un toque pone el dedo, otro lo saca. Tocá a la izquierda de la cejilla para alternar cuerda al aire o apagada." : "Tocá las teclas o conectá tu teclado MIDI y apretá un acorde."}</div>`}
    ${midis.length ? `<div class="small muted" style="margin-top:8px">Notas: ${notasTxt}</div>` : ""}
  </div>
  <div id="revInstr"></div>
  ${midis.length ? `<div class="row" style="margin-top:12px"><button class="btn" id="acRevPlay">${ic("play", 16)}Escuchar</button></div>` : ""}`;
  const ri = $("#revInstr");
  if (guit) ri.innerHTML = `<div class="mastil-box">${svgRev()}</div>`;
  else ri.innerHTML = `<div class="piano-box">${svgPianoAc(midis, raiz, grDe, 36, 84, true)}</div><p class="small muted">${MIDI_IN.estado === "conectado" ? "Teclado MIDI conectado: apretá un acorde y se nombra solo." : `Si tenés un teclado MIDI, conectalo desde Partituras.`}</p>`;
  enlazarPills(c, AC, () => render());
  $("#acLimpiar").onclick = () => { AC.rev = [null, null, null, null, null, null]; AC.revPiano.clear(); render(); };
  $("#acVer") && ($("#acVer").onclick = () => { AC.modo = "buscar"; AC.raiz = res.raiz; AC.tipo = res.tipo; AC.bajo = res.bajo !== res.raiz ? res.bajo : null; render(); });
  $("#acRevPlay") && ($("#acRevPlay").onclick = () => tocarMidis(midis, guit ? 0.03 : 0.006, 1.8, guit ? "guitarra" : "piano"));
  ri.querySelectorAll("[data-c]").forEach(el => el.onclick = () => {
    const i = +el.dataset.c, f = +el.dataset.f; const act = AC.rev[i];
    if (f === -2) AC.rev[i] = act === 0 ? -1 : act === -1 ? null : 0; // al aire → apagada → nada
    else AC.rev[i] = act === f ? null : f;
    if (AC.rev[i] !== null && AC.rev[i] >= 0) Sonido.nota(AFIN.guitarra[i] + AC.rev[i], Sonido.ac().currentTime + 0.01, 1.2, 0.3, null, "guitarra");
    render();
  });
  ri.querySelectorAll("[data-k]").forEach(el => el.onclick = () => { const m = +el.dataset.k; AC.revPiano.has(m) ? AC.revPiano.delete(m) : (AC.revPiano.add(m), Sonido.nota(m, Sonido.ac().currentTime + 0.01, 1, 0.3)); render(); });
}
function svgRev() {
  const tr = 12, X0 = 44, FW = 50, SH = 28, Y0 = 22, cu = AFIN.guitarra, n = cu.length;
  const W = X0 + tr * FW + 10, H = Y0 * 2 + SH * (n - 1) + 6;
  let o = `<rect x="${X0}" y="${Y0 - 10}" width="${tr * FW}" height="${SH * (n - 1) + 20}" fill="#fafaf8" rx="4"/>`;
  for (let f = 0; f <= tr; f++) o += `<line x1="${X0 + f * FW}" y1="${Y0 - 10}" x2="${X0 + f * FW}" y2="${Y0 + SH * (n - 1) + 10}" stroke="${f === 0 ? "#1f2328" : "#dcdcd6"}" stroke-width="${f === 0 ? 4 : 1.2}"/>`;
  [3, 5, 7, 9, 12].forEach(f => o += `<text x="${X0 + (f - 0.5) * FW}" y="${H - 2}" font-size="10" fill="#a3a7ae" text-anchor="middle">${f}</text>`);
  for (let k = 0; k < n; k++) {
    const i = n - 1 - k; const y = Y0 + k * SH; const val = AC.rev[i];
    o += `<line x1="${X0}" x2="${X0 + tr * FW}" y1="${y}" y2="${y}" stroke="#a8a8a2" stroke-width="${1 + i * 0.0 + (n - 1 - k) * 0.3}"/>`;
    o += `<g data-c="${i}" data-f="-2" style="cursor:pointer"><rect x="0" y="${y - SH / 2}" width="${X0 - 4}" height="${SH}" fill="transparent"/>`;
    if (val === 0) o += `<circle cx="${X0 - 16}" cy="${y}" r="7" fill="none" stroke="var(--accent)" stroke-width="2"/>`;
    else if (val === -1) o += `<path d="M${X0 - 21} ${y - 5}l10 10M${X0 - 11} ${y - 5}l-10 10" stroke="#8b9098" stroke-width="1.8"/>`;
    else o += `<text x="${X0 - 16}" y="${y + 4}" font-size="11" fill="#a3a7ae" text-anchor="middle">${R_LAT[cu[i] % 12].replace("♭", "b")}</text>`;
    o += `</g>`;
    for (let f = 1; f <= tr; f++) {
      const x = X0 + (f - 0.5) * FW; const on = val === f;
      o += `<g data-c="${i}" data-f="${f}" style="cursor:pointer"><rect x="${X0 + (f - 1) * FW}" y="${y - SH / 2}" width="${FW}" height="${SH}" fill="transparent"/>`;
      if (on) o += `<circle cx="${x}" cy="${y}" r="10.5" fill="#1f2328"/><text x="${x}" y="${y + 4}" font-size="10" font-weight="600" fill="#fff" text-anchor="middle">${R_LAT[(cu[i] + f) % 12].replace("♭", "b").replace("♯", "#")}</text>`;
      else o += `<circle class="hov" cx="${x}" cy="${y}" r="10" fill="transparent"/>`;
      o += `</g>`;
    }
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="mastil rev" role="img" aria-label="Diapasón para armar un acorde">${o}</svg>`;
}
// El teclado MIDI nombra en vivo
if (typeof MIDI_IN !== "undefined") MIDI_IN.oyentes.add(() => { if (tab === "acordes" && AC.modo === "nombrar" && AC.revInst === "piano") { clearTimeout(AC.tMidi); AC.tMidi = setTimeout(() => render(), 30); } });
