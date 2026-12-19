// Grilla de tempo: en qué tiempo (y en qué corchea o semicorchea) cae cada cambio de acorde y cada sílaba de la letra,
// con los acentos propios del estilo (rock, bolero, salsa, bossa, swing, zamba, chacarera…). La toca con metrónomo y acordes,
// y deja corregir a mano o "marcar en vivo" dónde cae cada sílaba. Lo que cambies queda en la canción (c.grilla), en tu cuenta.
//
// De dónde sale el tiempo de cada acorde:
// - renglones con barras de compás ("| Am . . . | F . . G |"): exacto. Cada símbolo (acorde o ".") ocupa una parte igual del compás.
// - cifrado con la letra abajo: cada acorde dura un compás (se puede cambiar) y las sílabas se reparten entre acorde y acorde;
//   la sílaba que está debajo del acorde cae justo en el cambio.

const GR = { sel: null, vivo: null, panelLetra: false };
const GR_COMPAS = { "4/4": [4, 2], "3/4": [3, 2], "2/4": [2, 4], "2/2": [2, 4], "6/8": [2, 3], "12/8": [4, 3], "5/4": [5, 2] };
// a: acentos por celda ("X" fuerte, "x" suave, "." nada); si dura dos compases, se alterna
const GR_ESTILOS = {
  simple: { n: "Sin estilo", d: "Acento en el primer tiempo de cada compás." },
  rock: { n: "Rock / pop", compas: "4/4", sub: 2, a: "x.X.x.X.", bpm: 110, d: "Bombo en 1 y 3; el tambor, que es el acento, en 2 y 4." },
  balada: { n: "Balada", compas: "4/4", sub: 2, a: "X...x...", bpm: 72, d: "Apoyos en 1 y 3. La voz suele entrar antes del 1 (anacrusa)." },
  bolero: { n: "Bolero", compas: "4/4", sub: 2, a: "X..xx.x.", bpm: 84, d: "Ritmo de bolero: 1, la «y» del 2, 3 y 4." },
  chachacha: { n: "Chachachá", compas: "4/4", sub: 2, a: "X.x.x.xx", bpm: 116, d: "Uno, dos, tres y el «cha-cha» en el 4 y su «y» (güiro y cencerro)." },
  rumba: { n: "Rumba / pop latino", compas: "4/4", sub: 2, a: "X..x..x.", bpm: 100, d: "3-3-2: acentos en 1, en la «y» del 2 y en el 4 (rumba flamenca, pop latino)." },
  salsa32: { n: "Salsa (clave 3-2)", compas: "4/4", sub: 2, a: "X..X..X...X.X...", bpm: 190, d: "Clave de son 3-2 en dos compases. El bajo (tumbao) adelanta el acorde: suena en la «y» del 2 y en el 4." },
  salsa23: { n: "Salsa (clave 2-3)", compas: "4/4", sub: 2, a: "..X.X...X..X..X.", bpm: 190, d: "Clave de son 2-3 en dos compases. El bajo (tumbao) adelanta el acorde: suena en la «y» del 2 y en el 4." },
  bossa: { n: "Bossa nova", compas: "2/4", sub: 4, a: "X..X..X...X..X..", bpm: 70, d: "Clave de bossa en dos compases de 2/4. El bajo marca 1 y 2; los acordes muchas veces se adelantan una semicorchea." },
  swing: { n: "Swing", compas: "4/4", sub: 2, a: "x.X.x.X.", bpm: 140, d: "Corcheas swing. El bajo camina en negras y el hi-hat acentúa 2 y 4." },
  vals: { n: "Vals", compas: "3/4", sub: 2, a: "X.x.x.", bpm: 150, d: "Uno fuerte y dos débiles (vals criollo, vals jazz)." },
  zamba: { n: "Zamba", compas: "6/8", sub: 3, a: "x..X..", bpm: 52, d: "Rasguido: abajo en 1, el chasquido en el 4 (el acento) y pulgar en 5." },
  chacarera: { n: "Chacarera", compas: "6/8", sub: 3, a: "X.xXx.", bpm: 72, d: "Chasquidos en 1 y 4 (plano de 6/8, aro del bombo); el parche marca 3 y 5 (plano de 3/4)." },
  gato: { n: "Gato", compas: "6/8", sub: 3, a: "X.xXx.", bpm: 80, d: "Como la chacarera: 6/8 arriba (1 y 4) y 3/4 abajo (3 y 5)." },
  chamame: { n: "Chamamé", compas: "6/8", sub: 3, a: "X.xXx.", bpm: 66, d: "6/8 y 3/4 superpuestos (sesquiáltera)." },
  huayno: { n: "Huayno / carnavalito", compas: "2/4", sub: 2, a: "X.xx", bpm: 100, d: "Larga-corta-corta: 1, 2 y la «y» del 2." },
  milonga: { n: "Milonga", compas: "2/4", sub: 4, a: "X..x..x.", bpm: 90, d: "3-3-2 en semicorcheas." },
  tango: { n: "Tango", compas: "4/4", sub: 2, a: "X.x.X.x.", bpm: 64, d: "Marcato en cuatro, con el 1 y el 3 más fuertes." },
  shuffle: { n: "Shuffle / blues", compas: "12/8", sub: 3, a: "x..X..x..X..", bpm: 90, d: "Tresillos con el acento en 2 y 4." },
};
const GR_ALIAS = { pop: "rock", "pop rock": "rock", rock: "rock", balada: "balada", bolero: "bolero", chachachá: "chachacha", "cha-cha-chá": "chachacha", "bolero-cha": "chachacha", rumba: "rumba", "pop latino": "rumba", salsa: "salsa32", "salsa 3-2": "salsa32", "salsa 2-3": "salsa23", son: "salsa23", "son cubano": "salsa23", mambo: "salsa32", bossa: "bossa", "bossa nova": "bossa", samba: "bossa", swing: "swing", jazz: "swing", vals: "vals", zamba: "zamba", chacarera: "chacarera", gato: "gato", chamamé: "chamame", chamame: "chamame", huayno: "huayno", carnavalito: "huayno", milonga: "milonga", tango: "tango", shuffle: "shuffle", blues: "shuffle" };
const grEstiloDe = s => { const k = String(s || "").toLowerCase().trim(); return GR_ALIAS[k] || (GR_ESTILOS[k] ? k : null); };

// ---------------- Sílabas y acento de cada palabra ----------------
const GR_FUERTES = "aeoáéíóú", GR_VOC = "aeiouáéíóúü", GR_INSEP = new Set(["pr", "br", "tr", "dr", "cr", "kr", "gr", "fr", "pl", "bl", "cl", "kl", "gl", "fl", "tl"]);
function grSilabas(pal) {
  const w = pal.toLowerCase(); const n = w.length; const voc = i => GR_VOC.includes(w[i]) || (w[i] === "y" && (i === n - 1 || !GR_VOC.includes(w[i + 1])) && i > 0);
  // núcleos: vocales seguidas que forman diptongo (se separan dos fuertes o una débil acentuada)
  const nuc = []; let i = 0;
  while (i < n) {
    if (voc(i) && !((w[i] === "u") && i > 0 && (w[i - 1] === "q" || (w[i - 1] === "g" && "eéií".includes(w[i + 1] || ""))))) {
      let j = i + 1;
      while (j < n && voc(j)) { const a = w[j - 1], b = w[j]; const fa = GR_FUERTES.includes(a), fb = GR_FUERTES.includes(b); if ((fa && fb) || "íú".includes(a) && GR_VOC.includes(b) || "íú".includes(b) && GR_VOC.includes(a)) break; j++; }
      nuc.push([i, j]); i = j;
    } else i++;
  }
  if (nuc.length < 2) return [pal];
  const cortes = [];
  for (let k = 0; k < nuc.length - 1; k++) {
    const a = nuc[k][1], b = nuc[k + 1][0]; let cons = w.slice(a, b);
    const unid = cons.replace(/ch|ll|rr|qu/g, "#");
    const L = unid.length; let c;
    if (L === 0) c = a;
    else if (L === 1) c = a;
    else if (L === 2) c = GR_INSEP.has(cons.slice(-2)) && cons.length === 2 ? a : b - (cons.endsWith("ch") || cons.endsWith("ll") || cons.endsWith("rr") ? 2 : 1);
    else if (L === 3) c = GR_INSEP.has(cons.slice(-2)) ? b - 2 : b - 1;
    else c = b - 2;
    cortes.push(c);
  }
  const out = []; let ini = 0; cortes.forEach(c => { out.push(pal.slice(ini, c)); ini = c; }); out.push(pal.slice(ini));
  return out.filter(Boolean);
}
function grTonica(sils, es) {
  if (!es || sils.length < 2) return -1;
  const k = sils.findIndex(s => /[áéíóú]/i.test(s)); if (k >= 0) return k;
  const ult = sils.join("").toLowerCase().slice(-1);
  return "aeiouns".includes(ult) ? sils.length - 2 : sils.length - 1;
}
// Sílabas de un renglón con su posición (columna) en el texto
function grSilabasRenglon(txt, es) {
  const out = [];
  for (const m of txt.matchAll(/[\p{L}\p{N}'’]+[.,;:!?¡¿…"”)]*/gu)) {
    const pal = m[0].replace(/[.,;:!?¡¿…"”)]+$/, ""); const sils = grSilabas(pal); const ton = grTonica(sils, es);
    let col = m.index; sils.forEach((s, k) => { out.push({ txt: s, col, ton: k === ton, ini: k === 0, fin: k === sils.length - 1 }); col += s.length; });
  }
  return out;
}

// ---------------- Armar la grilla ----------------
function grAjustes(c, L, subF) {
  const g = c.grilla || {}, m = L.meta;
  const estilo = g.estilo || grEstiloDe(m.estilo) || "simple"; const E = GR_ESTILOS[estilo] || GR_ESTILOS.simple;
  const compas = g.compas || m.compas || E.compas || "4/4"; const [pulsos, sub0] = GR_COMPAS[compas] || [4, 2];
  const sub = g.sub || subF || (E.compas === compas ? E.sub : 0) || sub0;
  return { estilo, E, compas, pulsos, sub, cc: pulsos * sub, bpm: g.bpm || m.tempo || E.bpm || 90, dura: g.dura || 1 };
}
// Un renglón con barras: "| Am . . . | F . . G | x2"
function grFilaCompases(o, A) {
  const segs = o.segs; let rep = 1; const comp = []; let actual = [];
  const cerrar = () => { if (actual.length) comp.push(actual); actual = []; };
  segs.forEach(s => {
    const t = s.txt.trim();
    if (s.k === "otro" && /^(\|\|?:?|:\|\|?|\|)$/.test(t)) { cerrar(); return; }
    if (s.k === "otro" && /^x\d+$|^\d+x$/i.test(t)) { rep = +t.replace(/x/i, ""); return; }
    if (s.k === "ac") actual.push({ txt: s.txt, i: s.i });
    else if (/^(\.|\/|-|–)$/.test(t)) actual.push(null);
    else if (t === "%") actual.push("%");
    else if (/^N\.?C\.?$/i.test(t)) actual.push({ txt: "N.C.", nc: true });
  });
  cerrar();
  let previo = null;
  const compases = comp.map(toks => {
    if (toks.length === 1 && toks[0] === "%") return { ev: (previo || []).map(e => ({ ...e })), sil: [] };
    const k = toks.length; const ev = [];
    toks.forEach((t, j) => { if (t && t !== "%") ev.push({ cel: Math.round(j * A.cc / k), txt: t.txt, i: t.i, nc: t.nc }); });
    previo = ev; return { ev, sil: [] };
  });
  return { compases, rep };
}
// Un renglón de acordes con su letra debajo (o sin letra)
function grFilaLetra(o, letra, A, es) {
  const acs = o.segs.filter(s => s.k === "ac"); const span = Math.max(1, Math.round(A.cc * A.dura));
  const sils = letra ? grSilabasRenglon(letra, es) : [];
  const ancla = acs.map(a => { let k = sils.findIndex(s => s.col + s.txt.length > a.col); return k < 0 ? sils.length : k; });
  for (let k = 1; k < ancla.length; k++) ancla[k] = Math.max(ancla[k], ancla[k - 1]);
  const pre = acs.length ? ancla[0] : sils.length; // sílabas antes del primer acorde: anacrusa (van al final del renglón anterior)
  const pos = new Array(sils.length).fill(0); const paso = Math.max(1, A.sub / 2);
  // muchas sílabas antes del primer acorde: no es anacrusa, sigue sonando el acorde anterior y el primero entra en un tiempo fuerte
  const medio = Math.max(1, A.cc / 2), off = pre * paso > medio ? Math.ceil(pre * paso / medio) * medio : 0;
  const ev = acs.map((a, k) => ({ cel: off + k * span, txt: a.txt, i: a.i }));
  for (let j = 0; j < pre; j++) pos[j] = off - (pre - j) * paso;
  acs.forEach((a, k) => {
    const d = ancla[k], h = k + 1 < acs.length ? ancla[k + 1] : sils.length; const m = h - d;
    for (let j = 0; j < m; j++) pos[d + j] = ev[k].cel + Math.floor(j * span / m / paso) * paso;
  });
  const total = Math.max(off + acs.length * span, (pos.length ? Math.max(...pos) + 1 : 0)); const nComp = Math.max(1, Math.ceil(total / A.cc));
  const compases = Array.from({ length: nComp }, () => ({ ev: [], sil: [] }));
  ev.forEach(e => compases[Math.floor(e.cel / A.cc)].ev.push({ ...e, cel: e.cel % A.cc }));
  return { compases, rep: 1, sils: sils.map((s, j) => ({ ...s, cel: pos[j] })) };
}
function grArmar(c) { // si la letra no entra en corcheas (muchas sílabas en la misma celda), pasa sola a semicorcheas
  const G = grArmar1(c); if (G.modo !== "letra" || c.grilla?.sub || G.A.sub > 3 || !G.silabas.length) return G;
  const ocup = new Set(G.silabas.map(s => s.r + ":" + s.cel));
  return G.silabas.length - ocup.size > G.silabas.length * 0.15 ? grArmar1(c, G.A.sub * 2) : G;
}
function grArmar1(c, subF) {
  const L = leerCancion(c.texto); const A = grAjustes(c, L, subF); const es = typeof trIdioma === "function" ? trIdioma(trLetra(L)) !== "en" : true;
  const filas = []; let sec = ""; let molde = null;
  for (let k = 0; k < L.lineas.length; k++) {
    const o = L.lineas[k];
    if (o.t === "sec") { sec = o.txt; continue; }
    if (o.t === "ac") {
      if (o.segs.some(s => s.k === "otro" && s.txt.includes("|"))) { const f = grFilaCompases(o, A); filas.push({ ...f, sec, k, tipo: "compases" }); sec = ""; continue; }
      let j = k + 1; while (j < L.lineas.length && L.lineas[j].t === "vacia") j++;
      const sig = L.lineas[j]; const letra = sig?.t === "letra" && j === k + 1 ? sig.txt : null;
      const f = grFilaLetra(o, letra, A, es); filas.push({ ...f, sec, k, tipo: letra ? "letra" : "acordes" }); sec = "";
      if (letra) { molde = o; k = j; }
      continue;
    }
    if (o.t === "letra" && molde && /\p{L}{2,}/u.test(o.txt) && !/^(tempo|compás|compas|forma|estilo)\b/i.test(o.txt.trim())) { // mismos acordes que el renglón anterior
      const f = grFilaLetra(molde, o.txt, A, es); filas.push({ ...f, sec, k, tipo: "letra", repetidos: true }); sec = "";
    }
  }
  // repeticiones y forma ("Forma: Intro A A B A") se escriben completas: lo que se ve es lo que suena
  let orden = filas;
  if (L.meta.forma) {
    const porSec = new Map(); let cur = null; // "Parte A" también se nombra "A" en la forma
    filas.forEach(f => { if (f.sec) { cur = []; porSec.set(f.sec.toLowerCase(), cur); porSec.set(f.sec.toLowerCase().replace(/^parte\s+/, ""), cur); } if (cur) cur.push(f); });
    const pasos = L.meta.forma.split(/[,–]|\s-\s/.test(L.meta.forma) ? /\s*(?:[,–]|\s-\s)\s*/ : /\s+/).map(s => s.trim().toLowerCase()).filter(Boolean);
    if (pasos.every(p => porSec.has(p))) orden = pasos.flatMap(p => porSec.get(p).map((f, j) => j === 0 ? { ...f, sec: f.sec } : { ...f, sec: "" }));
  }
  const exp = []; orden.forEach(f => { for (let r = 0; r < f.rep; r++) exp.push({ ...f, sec: r === 0 ? f.sec : "", vuelta: f.rep > 1 ? r + 1 : 0 }); });
  // sílabas: posición calculada, o la que marcaste vos
  const mov = (c.grilla?.firma === grFirma(c) && c.grilla?.mov) || {}; let id = 0;
  exp.forEach((f, r) => { f.compases = f.compases.map(cp => ({ ev: cp.ev, sil: [] })); f.silabas = (f.sils || []).map(s => ({ ...s, id: id++, r, cel: s.cel })); });
  exp.forEach((f, r) => { // anacrusa: al final del renglón anterior; en el primero, un compás antes
    const pick = f.silabas.filter(s => s.cel < 0); if (!pick.length) return;
    if (r === 0) { const k = Math.ceil(-Math.min(...pick.map(x => x.cel)) / A.cc); for (let q = 0; q < k; q++) f.compases.unshift({ ev: [], sil: [] }); f.silabas.forEach(x => x.cel += k * A.cc); return; }
    const P = exp[r - 1], tot = P.compases.length * A.cc;
    pick.forEach(s => { s.r = r - 1; s.cel = Math.max(0, s.cel + tot); });
    // las sílabas del último acorde del renglón anterior se corren para dejarle lugar a la anacrusa
    const desde = Math.min(...pick.map(s => s.cel)); let ult = 0;
    P.compases.forEach((cp, n) => cp.ev.forEach(e => { ult = Math.max(ult, n * A.cc + e.cel); }));
    const choc = P.silabas.filter(s => s.r === r - 1 && s.cel >= ult);
    if (choc.length && desde > ult && Math.max(...choc.map(s => s.cel)) >= desde) choc.forEach((s, j) => { s.cel = ult + Math.floor(j * (desde - ult) / choc.length); });
  });
  const todas = exp.flatMap(f => f.silabas);
  todas.forEach(s => { const m = mov[s.id]; if (m) { s.r = m.r; s.cel = m.cel; s.tuya = true; } });
  todas.forEach(s => { const f = exp[s.r]; if (!f) return; const n = Math.floor(s.cel / A.cc); while (f.compases.length <= n) f.compases.push({ ev: [], sil: [] }); f.compases[n].sil.push({ ...s, cel: s.cel % A.cc }); });
  return { L, A, filas: exp, silabas: todas, modo: exp.some(f => f.tipo === "compases") ? "compases" : "letra", hayLetra: todas.length > 0, es };
}
const grFirma = c => (typeof bibHash === "function" ? bibHash(c.texto) : String(c.texto.length)) + "|" + JSON.stringify([c.grilla?.compas, c.grilla?.sub, c.grilla?.dura, c.grilla?.estilo]);
function grAcento(A, nComp, cel) { const a = A.E.a; if (!a || a.length % A.cc) return cel === 0 ? "X" : cel % A.sub === 0 ? "x" : "."; const L = a.length; return a[(nComp * A.cc + cel) % L] || "."; }
const grRotulo = (A, cel) => {
  if (A.sub === 3) return String(cel + 1);
  const p = Math.floor(cel / A.sub) + 1, r = cel % A.sub;
  return r === 0 ? String(p) : A.sub === 2 ? "y" : ["", "e", "y", "a"][r];
};

// ---------------- Dibujo ----------------
function grHTML(G, conv) {
  const { A } = G; let nComp = 0;
  const acHTML = (cp, k) => cp.ev.map((e, q) => { const fin = q + 1 < cp.ev.length ? cp.ev[q + 1].cel : A.cc; const ac = grAcento(A, k, e.cel);
    return `<b class="gr-ac${e.cel % A.sub ? " gr-sinc" : ""}${ac === "X" ? " gr-fuerte" : ""}" style="grid-column:${e.cel + 1}/${Math.max(e.cel + 2, fin + 1)}" title="${e.cel % A.sub ? "Cambio a contratiempo (anticipado o sincopado)" : `Cambio en el tiempo ${Math.floor(e.cel / A.sub) + 1}`}">${esc(e.nc ? "N.C." : conv(e.txt))}</b>`; }).join("");
  const silHTML = cp => { const xs = cp.sil.slice().sort((a, b) => a.cel - b.cel || a.id - b.id); const porCel = new Map(); xs.forEach(s => { if (!porCel.has(s.cel)) porCel.set(s.cel, []); porCel.get(s.cel).push(s); });
    return [...porCel.entries()].map(([cel, ss]) => `<span class="gr-sil" style="grid-column:${cel + 1}">${ss.map(s => `<i data-sil="${s.id}" class="${s.ton ? "ton" : ""}${s.tuya ? " tuya" : ""}${GR.sel === s.id ? " sel" : ""}">${esc(s.txt)}${s.fin ? "" : "-"}</i>`).join("")}</span>`).join(""); };
  return G.filas.map((f, r) => `<div class="gr-fila" data-fila="${r}">
    ${f.sec || f.vuelta ? `<div class="gr-sec">${esc(f.sec || "")}${f.vuelta ? ` <span>vuelta ${f.vuelta}</span>` : ""}</div>` : ""}
    <div class="gr-compases">${f.compases.map((cp, k) => { const n = nComp++; return `<div class="gr-compas" data-comp="${n}" style="--cc:${A.cc}">
      ${Array.from({ length: A.cc }, (_, cel) => { const ac = grAcento(A, n, cel); return `<span class="gr-c${cel % A.sub ? "" : " gr-pulso"}${ac === "X" ? " gr-X" : ac === "x" ? " gr-x" : ""}" style="grid-column:${cel + 1}" data-celda="${r}:${k * A.cc + cel}"><em>${grRotulo(A, cel)}</em>${ac === "X" ? "<s>&gt;</s>" : ac === "x" ? "<s>›</s>" : ""}</span>`; }).join("")}
      ${acHTML(cp, n)}${silHTML(cp)}<span class="gr-cur" hidden></span></div>`; }).join("")}</div></div>`).join("");
}
function grVista(c, cont, { conv, trans, inst }) {
  const G = grArmar(c); const { A } = G; const g = c.grilla || {};
  const opEst = Object.entries(GR_ESTILOS).map(([k, e]) => `<option value="${k}" ${k === A.estilo ? "selected" : ""}>${esc(e.n)}</option>`).join("");
  const opCom = Object.keys(GR_COMPAS).map(k => `<option ${k === A.compas ? "selected" : ""}>${k}</option>`).join("");
  const subs = A.compas.endsWith("/8") ? [[3, "Corcheas"]] : [[1, "Negras"], [2, "Corcheas"], [4, "Semicorcheas"]];
  const totalComp = G.filas.reduce((s, f) => s + f.compases.length, 0); const seg = Math.round(totalComp * A.pulsos * 60 / A.bpm);
  cont.innerHTML = `<div class="gr">
    <div class="gr-barra">
      <div class="cn-grupo"><span class="small muted">Tempo</span><button class="btn sm" id="grMenos" aria-label="Más lento">−</button><input id="grBpm" type="number" min="30" max="300" value="${A.bpm}" aria-label="Pulsos por minuto"><button class="btn sm" id="grMas" aria-label="Más rápido">+</button><button class="btn sm ghost" id="grTap" title="Tocá varias veces al ritmo de la canción">Marcar el tempo</button></div>
      <label class="gr-sel"><span class="small muted">Compás</span><select id="grCompas">${opCom}</select></label>
      <label class="gr-sel"><span class="small muted">Grilla</span><select id="grSub">${subs.map(([v, t]) => `<option value="${v}" ${v === A.sub ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="gr-sel"><span class="small muted">Estilo</span><select id="grEstilo">${opEst}</select></label>
      ${G.modo === "letra" ? `<label class="gr-sel"><span class="small muted">Cada acorde dura</span><select id="grDura">${[[0.5, "Medio compás"], [1, "Un compás"], [2, "Dos compases"]].map(([v, t]) => `<option value="${v}" ${v === A.dura ? "selected" : ""}>${t}</option>`).join("")}</select></label>` : ""}
    </div>
    <div class="gr-acc">
      <button class="btn primary" id="grPlay">${ic("play", 16)}Tocar con la grilla</button>
      <label class="tgl"><input type="checkbox" id="grMetro" ${g.metro === false ? "" : "checked"}> Metrónomo</label>
      <label class="tgl"><input type="checkbox" id="grAcent" ${g.acentos ? "checked" : ""}> Acentos del estilo</label>
      <label class="tgl"><input type="checkbox" id="grAcords" ${g.acordes === false ? "" : "checked"}> Acordes</label>
      ${G.hayLetra ? `<button class="btn" id="grVivo">${ic("grabar", 16)}Marcar en vivo</button>` : ""}
      <button class="btn ghost sm" id="grLetra">${ic("nota", 16)}${G.hayLetra ? "Cambiar la letra" : "Agregar la letra"}</button>
      ${c.grilla && Object.keys(c.grilla).length ? `<button class="btn ghost sm" id="grReset">Volver a lo calculado</button>` : ""}
    </div>
    <p class="small gr-info"><b>${esc(A.E.n)}</b> · ${esc(A.E.d)} · ${totalComp} compases, unos ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")} min.</p>
    <p class="small muted gr-ley"><span class="gr-ley-ac">Acorde</span> donde cambia · <span class="gr-ley-sinc">en naranja</span> si cambia a contratiempo · <s>&gt;</s> acento fuerte, <s>›</s> suave · <u>sílaba</u> tónica de la palabra${G.hayLetra ? " · tocá una sílaba y después la celda donde va" : ""}${G.modo === "letra" ? ". Las sílabas se reparten parejas entre acorde y acorde: es un cálculo, corregilo con Marcar en vivo." : ""}</p>
    ${GR.panelLetra ? `<div class="gr-letra-box"><label for="grLetraTxt">Pegá la letra con los acordes arriba (como en cualquier cancionero) y la grilla ubica cada sílaba. Queda sólo en tu cuenta.</label><textarea id="grLetraTxt" class="cn-txt" spellcheck="false" placeholder="    Am           F\nCuando cae la noche…">${esc(c.texto)}</textarea><div class="row"><button class="btn primary sm" id="grLetraOk">${ic("check", 16)}Usar esta letra</button><button class="btn sm ghost" id="grLetraX">Cancelar</button></div></div>` : ""}
    <div class="gr-filas${G.modo === "letra" ? " con-letra" : ""}" id="grFilas">${grHTML(G, conv)}</div>
  </div>`;
  grDesencimar(cont);
  const guardarG = (cambios, rearmar = true) => { c.grilla = { ...(c.grilla || {}), ...cambios }; for (const k in c.grilla) if (c.grilla[k] === undefined) delete c.grilla[k]; guardar(); if (rearmar) grVista(c, cont, { conv, trans, inst }); };
  const fijarMov = mov => guardarG({ mov, firma: grFirma({ ...c, grilla: { ...(c.grilla || {}) } }) });
  const bpm = v => guardarG({ bpm: Math.max(30, Math.min(300, Math.round(v))) });
  $("#grMenos").onclick = () => bpm(A.bpm - 2); $("#grMas").onclick = () => bpm(A.bpm + 2);
  $("#grBpm").onchange = ev => bpm(+ev.target.value || A.bpm);
  let taps = [];
  $("#grTap").onclick = () => { const t = performance.now(); taps = taps.filter(x => t - x < 3000); taps.push(t); if (taps.length >= 4) { const d = (taps.at(-1) - taps[0]) / (taps.length - 1); $("#grBpm").value = Math.round(60000 / d); } $("#grTap").textContent = taps.length >= 4 ? `${$("#grBpm").value} (seguí o soltá)` : `Seguí tocando… ${taps.length}`; clearTimeout(GR.tapT); GR.tapT = setTimeout(() => { if (taps.length >= 4) bpm(+$("#grBpm").value); else $("#grTap").textContent = "Marcar el tempo"; }, 1800); };
  $("#grCompas").onchange = ev => guardarG({ compas: ev.target.value, sub: undefined, estilo: GR_ESTILOS[A.estilo].compas && GR_ESTILOS[A.estilo].compas !== ev.target.value ? "simple" : c.grilla?.estilo });
  $("#grSub").onchange = ev => guardarG({ sub: +ev.target.value });
  $("#grEstilo").onchange = ev => { const E = GR_ESTILOS[ev.target.value]; guardarG({ estilo: ev.target.value, ...(E.compas ? { compas: E.compas, sub: E.sub } : {}), ...(c.grilla?.bpm || G.L.meta.tempo ? {} : { bpm: E.bpm }) }); };
  $("#grDura") && ($("#grDura").onchange = ev => guardarG({ dura: +ev.target.value }));
  $("#grMetro").onchange = ev => guardarG({ metro: ev.target.checked }, false);
  $("#grAcent").onchange = ev => guardarG({ acentos: ev.target.checked }, false);
  $("#grAcords").onchange = ev => guardarG({ acordes: ev.target.checked }, false);
  $("#grReset") && ($("#grReset").onclick = async () => { if (await confirmar("¿Volver a lo calculado?", "Se borran el tempo, el estilo y las sílabas que ubicaste a mano en esta canción.", { ok: "Volver" })) { delete c.grilla; guardar(); grVista(c, cont, { conv, trans, inst }); } });
  $("#grLetra").onclick = () => { GR.panelLetra = !GR.panelLetra; grVista(c, cont, { conv, trans, inst }); };
  $("#grLetraX") && ($("#grLetraX").onclick = () => { GR.panelLetra = false; grVista(c, cont, { conv, trans, inst }); });
  $("#grLetraOk") && ($("#grLetraOk").onclick = () => {
    const t = $("#grLetraTxt").value; if (!leerCancion(t).acordes.length) { toast("Pegala con los acordes arriba de cada renglón"); return; }
    if (c.fuente?.tipo === "cancionero" && t !== c.texto) c.fuente.editado = true;
    c.texto = t; c.editada = new Date().toISOString(); GR.panelLetra = false; guardar(); render();
  });
  // mover una sílaba: tocarla y después tocar la celda
  cont.querySelectorAll("[data-sil]").forEach(e => e.onclick = ev => { ev.stopPropagation(); GR.sel = GR.sel === +e.dataset.sil ? null : +e.dataset.sil; cont.querySelectorAll("[data-sil]").forEach(x => x.classList.toggle("sel", +x.dataset.sil === GR.sel)); });
  cont.querySelectorAll("[data-celda]").forEach(e => e.onclick = () => {
    if (GR.sel === null) return; const [r, cel] = e.dataset.celda.split(":").map(Number);
    const mov = { ...((c.grilla?.firma === grFirma(c) && c.grilla?.mov) || {}) }; mov[GR.sel] = { r, cel }; GR.sel = null; fijarMov(mov);
  });
  $("#grPlay").onclick = () => { if (CN.sonando) { cnParar(); return; } grTocar(G, { trans, inst, metro: $("#grMetro").checked, acentos: $("#grAcent").checked, acordes: $("#grAcords").checked }); $("#grPlay").innerHTML = `${ic("stop", 16)}Parar`; };
  $("#grVivo") && ($("#grVivo").onclick = () => grVivo(c, G, cont, { trans, inst, fijarMov }));
}

// Sílabas que no entran en su celda: la que se pisa con la anterior baja a un segundo renglón
function grDesencimar(cont) {
  cont.querySelectorAll(".gr-compas").forEach(cp => {
    const xs = [...cp.querySelectorAll(".gr-sil")]; let fin1 = -1e9, baja = false;
    xs.forEach(e => { e.classList.remove("baja"); });
    xs.forEach(e => { const r = e.getBoundingClientRect(); if (r.left >= fin1 + 1) { fin1 = r.right; return; } e.classList.add("baja"); baja = true; });
    cp.classList.toggle("dos-renglones", baja);
  });
}
addEventListener("resize", () => { clearTimeout(GR.rsz); GR.rsz = setTimeout(() => { const b = document.getElementById("cnGrillaBox"); b && grDesencimar(b); }, 150); });

// ---------------- Sonido y cursor ----------------
function grLinea(G) { // todas las celdas en orden: [{r, comp (global), cel, t}]
  const { A } = G; const dur = 60 / A.bpm / A.sub; const xs = []; let n = 0, t = 0;
  G.filas.forEach((f, r) => f.compases.forEach((cp, k) => { for (let cel = 0; cel < A.cc; cel++) { xs.push({ r, comp: n, k, cel, t, ev: cp.ev.find(e => e.cel === cel) }); t += dur; } n++; }));
  return { xs, dur, fin: t };
}
function grTocar(G, { trans, inst, metro, acentos, acordes, cuenta = 0, alPulso = null, alFin = null }) {
  cnParar(); const { A } = G; const { xs, dur, fin } = grLinea(G); if (!xs.length) return;
  const bus = Sonido.nuevoBus(); const t0 = Sonido.ac().currentTime + 0.12 + cuenta * A.pulsos * A.sub * dur;
  for (let q = 0; q < cuenta * A.pulsos; q++) Sonido.click(t0 - (cuenta * A.pulsos - q) * A.sub * dur, q % A.pulsos === 0, bus.out, 0.3);
  xs.forEach((x, j) => {
    const T = t0 + x.t; const acc = grAcento(A, x.comp, x.cel);
    if (metro && x.cel % A.sub === 0) Sonido.click(T, x.cel === 0, bus.out, x.cel === 0 ? 0.22 : 0.13);
    if (acentos && acc !== ".") Sonido.golpe(T, 0.1, bus.out, acc === "X" ? 0.5 : 0.28, acc === "X");
    if (acordes && x.ev && !x.ev.nc) {
      const a = parsearAc(x.ev.txt); if (a) {
        let k = j + 1; while (k < xs.length && !xs[k].ev) k++; const d = Math.min(4, (k - j) * dur);
        midisCn(a, trans).forEach((m, q) => Sonido.nota(m, T + (inst === "guitarra" ? q * 0.015 : 0), d * 0.95, 0.17, bus.out, inst === "guitarra" ? "guitarra" : "piano"));
      }
    }
  });
  let prev = null; const cursores = new Map();
  const anim = () => {
    if (!CN.sonando) return;
    const tt = Sonido.ac().currentTime - t0; const idx = Math.floor(tt / dur);
    if (tt > fin + 0.3) { cnParar(); alFin && alFin(); return; }
    if (idx >= 0 && idx < xs.length && idx !== prev) {
      prev = idx; const x = xs[idx];
      document.querySelectorAll(".gr-cur:not([hidden])").forEach(e => e.hidden = true);
      const box = document.querySelector(`[data-comp="${x.comp}"]`);
      if (box) {
        let cur = cursores.get(x.comp); if (!cur) { cur = box.querySelector(".gr-cur"); cursores.set(x.comp, cur); }
        cur.hidden = false; cur.style.gridColumn = `${x.cel + 1}`;
        if (x.cel === 0) { const rr = box.getBoundingClientRect(); if (rr.top < 90 || rr.bottom > innerHeight - 110) window.scrollBy({ top: rr.top - innerHeight / 3, behavior: "smooth" }); }
      }
      alPulso && alPulso(x);
    }
    CN.sonando.raf = requestAnimationFrame(anim);
  };
  CN.sonando = { timers: [], raf: requestAnimationFrame(anim), grilla: { t0, dur, xs } };
}
// Marcar en vivo: cuenta un compás y en cada toque (espacio o el botón) la sílaba siguiente cae donde está sonando
function grVivo(c, G, cont, { trans, inst, fijarMov }) {
  const sils = G.silabas.slice().sort((a, b) => a.id - b.id); if (!sils.length) return;
  const mov = {}; let n = 0;
  const d = document.createElement("div"); d.className = "gr-vivo";
  d.innerHTML = `<div class="gr-vivo-box"><b>Marcar en vivo</b><span class="small">Cuento un compás. Después tocá la barra espaciadora (o el botón) justo en cada sílaba, cantando o con la grabación al mismo tempo.</span>
    <div class="gr-vivo-sig" id="grvSig">${esc(sils[0].txt)}</div><button class="btn primary gr-vivo-tap" id="grvTap">Tocar en la sílaba</button>
    <div class="row" style="justify-content:center"><button class="btn sm" id="grvFin">Terminar y guardar</button><button class="btn sm ghost" id="grvX">Cancelar</button></div></div>`;
  document.body.appendChild(d);
  const sig = () => { const s = sils[n]; d.querySelector("#grvSig").textContent = s ? s.txt + (s.fin ? "" : "-") : "¡Listo!"; };
  const tocar = () => {
    const S = CN.sonando?.grilla; if (!S || n >= sils.length) return;
    const tt = Sonido.ac().currentTime - S.t0; if (tt < -S.dur) return; const idx = Math.max(0, Math.min(S.xs.length - 1, Math.round(tt / S.dur)));
    const x = S.xs[idx]; mov[sils[n].id] = { r: x.r, cel: x.k * G.A.cc + x.cel }; n++; sig();
    const e = cont.querySelector(`[data-sil="${sils[n - 1].id}"]`); if (e) e.classList.add("marcada");
    if (n >= sils.length) terminar(true);
  };
  const tecla = ev => { if (ev.code === "Space") { ev.preventDefault(); tocar(); } else if (ev.key === "Escape") terminar(false); };
  const terminar = ok => { document.removeEventListener("keydown", tecla); d.remove(); cnParar(); if (ok && Object.keys(mov).length) { fijarMov({ ...((c.grilla?.firma === grFirma(c) && c.grilla?.mov) || {}), ...mov }); toast(`Listo: ${Object.keys(mov).length} sílabas en su lugar`); } };
  document.addEventListener("keydown", tecla);
  d.querySelector("#grvTap").onpointerdown = ev => { ev.preventDefault(); tocar(); };
  d.querySelector("#grvFin").onclick = () => terminar(true);
  d.querySelector("#grvX").onclick = () => terminar(false);
  grTocar(G, { trans, inst, metro: true, acentos: false, acordes: c.grilla?.acordes !== false, cuenta: 1, alFin: () => terminar(true) });
}
