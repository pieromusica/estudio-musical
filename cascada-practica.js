// =====================================================================
//  Cascada para practicar: estilos, arpegios y licks que caen como cristales,
//  y "Grabar y comparar": lo que tocás en el teclado MIDI (tiempo y fuerza)
//  contra la pieza, con un informe de qué mejorar.
//  Los licks son frases propias, escritas para la app.
// =====================================================================
const CX = { arp: { ton: 0, tipo: "mayor", patron: "subeBaja", oct: 2, mano: "derecha", fig: 0.5, bpm: 80, din: "parejo" }, lickTon: {}, grabando: null, informe: null };
const CX_ESTILOS = [["cristal", "Cristal"], ["neon", "Neón"], ["aurora", "Aurora"], ["simple", "Simple"]];
const casEstilo = () => (typeof db !== "undefined" && db.ajustes?.cascadaEstilo) || "cristal";
const CX_TONOS = ["Do", "Re♭", "Re", "Mi♭", "Mi", "Fa", "Fa♯", "Sol", "La♭", "La", "Si♭", "Si"];
const CX_ACORDES = { mayor: ["Mayor", [0, 4, 7]], menor: ["Menor", [0, 3, 7]], "7": ["Séptima (7)", [0, 4, 7, 10]], maj7: ["Mayor 7 (maj7)", [0, 4, 7, 11]], m7: ["Menor 7 (m7)", [0, 3, 7, 10]], m7b5: ["Semidisminuido (m7♭5)", [0, 3, 6, 10]], dim7: ["Disminuido (°7)", [0, 3, 6, 9]], sus4: ["Suspendido (sus4)", [0, 5, 7]] };
const CX_PATRONES = { sube: "Sube", subeBaja: "Sube y baja", quebrado: "Quebrado (1-5-3-8)", inversiones: "Inversiones en bloque" };
const CX_FIGURAS = [[0.5, "Corcheas"], [1 / 3, "Tresillos"], [0.25, "Semicorcheas"]];
const CX_DIN = { parejo: "Parejo", crescendo: "Crescendo al subir", acento: "Acento en la fundamental" };

// Licks: [tiempo en pulsos, duración, semitonos desde la tónica (Do4 = 0), mano]
const CX_LICKS = [
  { id: "blues", t: "Blues: frase con blue note", estilo: "Blues", bpm: 84, ton: 0, sobre: "La tercera menor que se arrastra a la mayor (Mi♭ a Mi) es el sonido del blues. Tocala ligada y sin apuro.",
    n: [[0, .5, 7, "R"], [.5, .5, 10, "R"], [1, .5, 12, "R"], [1.5, .25, 15, "R"], [1.75, .25, 16, "R"], [2, 1, 19, "R"], [3, .5, 16, "R"], [3.5, .5, 12, "R"], [4, .5, 10, "R"], [4.5, .5, 7, "R"], [5, 3, 12, "R"],
      [0, 4, -12, "L"], [0, 4, -2, "L"], [4, 4, -7, "L"], [4, 4, -3, "L"]] },
  { id: "bebop", t: "Bebop: ii-V-I con aproximación cromática", estilo: "Jazz", bpm: 100, ton: 0, sobre: "Línea de corcheas sobre Rem7, Sol7 y Do: arpegio, escala y un rodeo cromático que cae en la tercera del acorde final.",
    n: [[0, .5, 9, "R"], [.5, .5, 12, "R"], [1, .5, 16, "R"], [1.5, .5, 19, "R"], [2, .5, 17, "R"], [2.5, .5, 16, "R"], [3, .5, 14, "R"], [3.5, .5, 12, "R"],
      [4, .5, 11, "R"], [4.5, .5, 14, "R"], [5, .5, 17, "R"], [5.5, .5, 21, "R"], [6, .5, 20, "R"], [6.5, .5, 19, "R"], [7, .5, 17, "R"], [7.5, .5, 15, "R"], [8, 4, 16, "R"],
      [0, 4, -10, "L"], [0, 4, 0, "L"], [4, 4, -17, "L"], [4, 4, -7, "L"], [8, 4, -12, "L"], [8, 4, -1, "L"]] },
  { id: "balada", t: "Balada pop: arpegio 1-5-8-10 en la izquierda", estilo: "Pop", bpm: 72, ton: 0, sobre: "I-V-vi-IV con la mano izquierda abierta (fundamental, quinta, octava y décima). La derecha sostiene el acorde: escuchá que la izquierda no la tape.",
    n: (() => { const out = []; [[-12, [4, 7, 12]], [-17, [2, 7, 11]], [-15, [0, 4, 9]], [-19, [0, 5, 9]]].forEach(([r, ac], c) => {
      [0, 7, 12, 16, 12, 7, 12, 7].forEach((iv, k) => out.push([c * 4 + k * .5, .5, r + iv, "L"])); ac.forEach(m => out.push([c * 4, 4, m + 12, "R"])); }); return out; })() },
  { id: "rock", t: "Rock: pentatónica menor en tresillos", estilo: "Rock", bpm: 76, ton: 9, sobre: "Grupos de tres notas que bajan por la pentatónica de La menor. Marcá el primer tresillo de cada grupo.",
    n: (() => { const esc = [12, 10, 7, 5, 3, 0, -2, -5]; const out = []; for (let g = 0; g < 6; g++) for (let k = 0; k < 3; k++) out.push([g * 2 / 3 * 1.5 + k / 3, 1 / 3, esc[g + k] + 12, "R"]);
      out.push([6, 2, 0 + 12, "R"]); out.push([0, 4, -24, "L"], [0, 4, -17, "L"], [4, 4, -24, "L"], [4, 4, -17, "L"]); return out; })() },
  { id: "gospel", t: "Gospel: cuarta y tercera sobre el IV-I", estilo: "Soul", bpm: 70, ton: 0, sobre: "El acorde de Fa sobre bajo de Do resuelve a Do, con una nota de paso cromática. Es el 'amén' de la música de iglesia.",
    n: [[0, 1, 9, "R"], [0, 1, 12, "R"], [0, 1, 17, "R"], [1, 1, 7, "R"], [1, 1, 12, "R"], [1, 1, 16, "R"], [2, .5, 9, "R"], [2, .5, 12, "R"], [2, .5, 17, "R"], [2.5, .5, 8, "R"], [2.5, .5, 12, "R"], [2.5, .5, 15, "R"], [3, 1, 7, "R"], [3, 1, 12, "R"], [3, 1, 16, "R"],
      [0, 4, -24, "L"], [0, 4, -12, "L"]] },
  { id: "montuno", t: "Montuno: patrón de son en octavas", estilo: "Latino", bpm: 96, ton: 0, sobre: "La derecha toca en octavas un patrón que anticipa los acordes (Do, Fa, Sol, Fa). Contá en corcheas y no acentúes el tiempo fuerte.",
    n: (() => { const linea = [7, 12, 16, 7, 9, 5, 12, 9, 7, 2, 11, 7, 9, 5, 12, 9]; const out = []; linea.forEach((m, k) => { out.push([k * .5, .5, m, "R"], [k * .5, .5, m + 12, "R"]); });
      out.push([0, 1.5, -24, "L"], [1.5, 1, -17, "L"], [2.5, 1.5, -19, "L"], [4, 1.5, -17, "L"], [5.5, 1, -22, "L"], [6.5, 1.5, -19, "L"]); return out; })() },
  { id: "contrario", t: "Escala en movimiento contrario", estilo: "Técnica", bpm: 80, ton: 0, sobre: "Las dos manos parten de Do y se separan: la derecha sube y la izquierda baja. Los pulgares pasan a la vez. Buscá que las dos suenen igual de fuertes.",
    n: (() => { const may = [0, 2, 4, 5, 7, 9, 11, 12]; const out = []; [...may, ...may.slice(0, -1).reverse()].forEach((iv, k) => { out.push([k * .5, .5, iv, "R"], [k * .5, .5, -12 - iv, "L"]); }); out.push([7.5, 1.5, 0, "R"], [7.5, 1.5, -12, "L"]); return out; })() },
  { id: "rootless", t: "Jazz: voicings sin fundamental", estilo: "Jazz", bpm: 80, ton: 0, sobre: "Rem9, Sol13 y Domaj9 con la izquierda sin tocar la fundamental: sólo tercera, séptima y tensiones. Cambian muy poco de un acorde a otro.",
    n: [[0, 4, -7, "L"], [0, 4, -3, "L"], [0, 4, 0, "L"], [0, 4, 4, "L"], [4, 4, -7, "L"], [4, 4, -3, "L"], [4, 4, -1, "L"], [4, 4, 4, "L"], [8, 4, -8, "L"], [8, 4, -5, "L"], [8, 4, -1, "L"], [8, 4, 2, "L"],
      [0, 2, 17, "R"], [2, 2, 16, "R"], [4, 2, 14, "R"], [6, 2, 17, "R"], [8, 4, 16, "R"]] },
];

// ---------------- Armar piezas ----------------
function cxPieza(titulo, notas, bpm, ton, menor, nota) {
  const spb = 60 / bpm, fin = Math.max(...notas.map(n => n[0] + n[1]));
  const ns = notas.map(([b, d, m, mano, vel]) => ({ t: b * spb, d: d * spb * 0.97, midi: m, vel: vel ?? 0.6, mano, compas: Math.floor(b / 4 + 1e-6) + 1 })).sort((a, b) => a.t - b.t || a.midi - b.midi);
  const compases = []; for (let c = 0; c * 4 < fin - 1e-6; c++) compases.push(c * 4 * spb);
  pPausa(); P.fuente = null; P.osmd = null; P.pdf = null; P.panel = "cascada"; P.pos = 0; P.loop = null; P.pasoIdx = 0; P.tituloArchivo = titulo; CX.informe = null;
  P.pieza = armarPieza({ titulo, tipo: "ejercicio", bpm, tonalidad: { pc: ((ton % 12) + 12) % 12, menor }, notas: ns, compases, nota });
  P.vel = 1; render(); window.scrollTo(0, 0);
}
function cxArpegio() {
  const a = CX.arp, ivs = CX_ACORDES[a.tipo][1], raizR = 60 + a.ton, raizL = 48 + a.ton;
  let linea = [];
  if (a.patron === "inversiones") {
    const bloques = []; let ac = ivs.slice();
    for (let k = 0; k <= ivs.length * a.oct; k++) { bloques.push(ac.slice()); ac = [...ac.slice(1), ac[0] + 12]; }
    const notas = []; const dur = 1;
    bloques.concat(bloques.slice(0, -1).reverse()).forEach((b, k) => b.forEach(iv => {
      if (a.mano !== "izquierda") notas.push([k * dur, dur, raizR + iv, "R"]);
      if (a.mano !== "derecha") notas.push([k * dur, dur, raizL + iv - (a.mano === "ambas" ? 0 : 0), "L"]);
    }));
    return cxPieza(`Inversiones de ${CX_TONOS[a.ton]} ${CX_ACORDES[a.tipo][0].toLowerCase()}`, cxDinamica(notas, a), a.bpm, a.ton, /menor|m7|dim|m7b5/.test(a.tipo), "Acordes en bloque subiendo por inversiones. Mirá que los dedos cambien todos juntos.");
  }
  const sube = []; for (let o = 0; o < a.oct; o++) ivs.forEach(iv => sube.push(iv + 12 * o)); sube.push(12 * a.oct);
  if (a.patron === "sube") linea = sube;
  else if (a.patron === "subeBaja") linea = [...sube, ...sube.slice(0, -1).reverse()];
  else { // quebrado: 1-5-3-8 en cada octava
    const q = ivs.length === 3 ? [0, 2, 1, 3] : [0, 2, 1, 3, 4]; const tonos = [...sube];
    for (let o = 0; o < a.oct; o++) q.forEach(i => { const base = o * ivs.length; const v = tonos[base + i] ?? tonos.at(-1); linea.push(v); });
    linea.push(12 * a.oct);
  }
  const notas = [];
  linea.forEach((iv, k) => {
    const b = k * a.fig, d = k === linea.length - 1 ? Math.max(1, a.fig) : a.fig;
    if (a.mano !== "izquierda") notas.push([b, d, raizR + iv, "R"]);
    if (a.mano !== "derecha") notas.push([b, d, raizL + iv, "L"]);
  });
  cxPieza(`Arpegio de ${CX_TONOS[a.ton]} ${CX_ACORDES[a.tipo][0].toLowerCase()}`, cxDinamica(notas, a), a.bpm, a.ton, /menor|m7|dim|m7b5/.test(a.tipo),
    `${CX_PATRONES[a.patron]} · ${a.oct} octava${a.oct > 1 ? "s" : ""} · ${CX_FIGURAS.find(f => f[0] === a.fig)[1].toLowerCase()} · dinámica: ${CX_DIN[a.din].toLowerCase()}.`);
}
function cxDinamica(notas, a) {
  const lo = Math.min(...notas.map(n => n[2])), hi = Math.max(...notas.map(n => n[2]));
  return notas.map(n => { let v = 0.6;
    if (a.din === "crescendo") v = 0.35 + 0.5 * (n[2] - lo) / Math.max(1, hi - lo);
    if (a.din === "acento") v = (n[2] - a.ton) % 12 === 0 ? 0.9 : 0.45;
    return [...n.slice(0, 4), v]; });
}
function cxLick(id) {
  const l = CX_LICKS.find(x => x.id === id); const ton = CX.lickTon[id] ?? l.ton; const tr = ((ton - l.ton) % 12 + 12) % 12; const tr2 = tr > 6 ? tr - 12 : tr;
  cxPieza(`${l.t} (${CX_TONOS[ton]})`, l.n.map(([b, d, m, mano]) => [b, d, 60 + l.ton + m + tr2, mano]), l.bpm, ton, l.id === "rock", l.sobre);
}

// ---------------- Vista: ejercicios y estilo (en Partituras, sin pieza abierta) ----------------
function cxEstiloHTML() {
  return `<div class="cx-estilo" id="cxEstilo" role="group" aria-label="Estilo de la cascada">${CX_ESTILOS.map(([k, l]) => `<button data-est="${k}" class="${casEstilo() === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
}
function cxEjerciciosHTML() {
  const a = CX.arp, sel = (id, ops, val) => `<select id="${id}">${ops.map(([k, l]) => `<option value="${k}" ${String(k) === String(val) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
  return `<h2 style="margin-top:28px">Practicar en la cascada</h2>
  <p class="small muted" style="margin-top:-4px">Elegí un arpegio o un lick: cae como cristales, lo podés tocar en modo práctica y grabarlo para comparar tiempo y dinámica.</p>
  <div class="card cx-arp">
    <h3 style="margin:0 0 12px">Arpegios</h3>
    <div class="cx-campos">
      <label>Tonalidad${sel("cxTon", CX_TONOS.map((t, i) => [i, t]), a.ton)}</label>
      <label>Acorde${sel("cxTipo", Object.entries(CX_ACORDES).map(([k, v]) => [k, v[0]]), a.tipo)}</label>
      <label>Patrón${sel("cxPat", Object.entries(CX_PATRONES), a.patron)}</label>
      <label>Octavas${sel("cxOct", [[1, "1"], [2, "2"], [3, "3"]], a.oct)}</label>
      <label>Mano${sel("cxMano", [["derecha", "Derecha"], ["izquierda", "Izquierda"], ["ambas", "Las dos (octavas)"]], a.mano)}</label>
      <label>Figura${sel("cxFig", CX_FIGURAS.map(([v, l]) => [v, l]), a.fig)}</label>
      <label>Dinámica${sel("cxDin", Object.entries(CX_DIN), a.din)}</label>
      <label><span>Tempo <span class="muted"><span id="cxBpmV">${a.bpm}</span> bpm</span></span><input type="range" id="cxBpm" min="40" max="160" step="4" value="${a.bpm}"></label>
    </div>
    <button class="btn primary" id="cxArpGo" style="margin-top:14px">${ic("play", 16)}Practicar arpegio</button>
  </div>
  <h3 style="margin:24px 0 10px">Licks destacados</h3>
  <div class="cx-licks">${CX_LICKS.map(l => `<div class="card cx-lick">
    <div class="row" style="gap:8px"><span class="tag">${esc(l.estilo)}</span><span class="grow"></span><select data-lickton="${l.id}" aria-label="Tonalidad">${CX_TONOS.map((t, i) => `<option value="${i}" ${(CX.lickTon[l.id] ?? l.ton) === i ? "selected" : ""}>${t}</option>`).join("")}</select></div>
    <b>${esc(l.t)}</b><p class="small muted">${esc(l.sobre)}</p>
    <button class="btn sm" data-lick="${l.id}">${ic("play", 14)}Practicar</button></div>`).join("")}</div>`;
}
function cxEnlazar() {
  document.querySelectorAll("#cxEstilo [data-est]").forEach(b => b.onclick = () => { db.ajustes.cascadaEstilo = b.dataset.est; guardar(); CAS.part = []; document.querySelectorAll("#cxEstilo [data-est]").forEach(x => x.classList.toggle("on", x === b)); });
  const gb = $("#cxGrabar"); if (gb) { gb.onclick = cxGrabar; cxBoton(); }
  const ci = $("#cxCerrarInf"); if (ci) ci.onclick = () => { CX.informe = null; cxPintarInforme(); };
  if (!$("#cxArpGo")) return;
  const a = CX.arp; const on = (id, k, num) => { const el = $("#" + id); if (el) el.onchange = () => { a[k] = num ? +el.value : el.value; }; };
  on("cxTon", "ton", 1); on("cxTipo", "tipo"); on("cxPat", "patron"); on("cxOct", "oct", 1); on("cxMano", "mano"); on("cxFig", "fig", 1); on("cxDin", "din");
  $("#cxBpm").oninput = e => { a.bpm = +e.target.value; $("#cxBpmV").textContent = a.bpm; };
  $("#cxArpGo").onclick = cxArpegio;
  document.querySelectorAll("[data-lickton]").forEach(s => s.onchange = () => { CX.lickTon[s.dataset.lickton] = +s.value; });
  document.querySelectorAll("[data-lick]").forEach(b => b.onclick = () => cxLick(b.dataset.lick));
}

// ---------------- Grabar y comparar ----------------
function cxPosDe(ts) { // tiempo de la pieza en el que sonó una nota del teclado
  const lat = (Sonido.latenciaSalida?.() || 0) / 1000 + (typeof latenciaMidi === "function" ? latenciaMidi() : 0) / 1000;
  const t = ts && Sonido.tiempoEn ? Sonido.tiempoEn(ts) - lat : Sonido.ac().currentTime;
  return P.p0 + (t - P.t0) * P.vel;
}
const cxOyente = (tipo, midi, vel, ts) => {
  const g = CX.grabando; if (!g || !P.tocando) return;
  if (tipo === "on") g.notas.push({ midi, vel: vel ?? 0.5, t: cxPosDe(ts) }); // vel ya viene de 0 a 1
  else { const n = [...g.notas].reverse().find(x => x.midi === midi && x.fin === undefined); if (n) n.fin = cxPosDe(); }
};
if (typeof MIDI_IN !== "undefined") MIDI_IN.oyentes.add(cxOyente);
function cxGrabar() {
  if (CX.grabando) return cxTerminar();
  if (!P.pieza) return;
  if (MIDI_IN.estado !== "conectado" && !db.ajustes.tecladoPC) { toast("Conectá el teclado MIDI (o activá el teclado de la compu) para grabar"); return; }
  CX.informe = null; const desde = P.loop ? P.pieza.compases[P.loop[0] - 1] : (P.pos >= finActual() - 0.01 ? 0 : P.pos);
  irAPos(desde); CX.grabando = { notas: [], desde, espera: P.espera, vel: P.vel, ult: desde };
  pPlay(); cxBoton();
  clearInterval(CX.vigia); CX.vigia = setInterval(() => {
    const g = CX.grabando; if (!g) return;
    if (!P.tocando) return cxTerminar();
    const pos = posAhora(); if (pos < g.ult - 0.5) return cxTerminar(g.ult); // dio la vuelta (Repetir compases): una pasada por toma
    g.ult = Math.max(g.ult, pos);
  }, 100);
}
function cxTerminar(hastaVuelta) {
  const g = CX.grabando; if (!g) return; clearInterval(CX.vigia);
  const hasta = hastaVuelta ?? (P.tocando ? posAhora() : Math.min(P.pos, finActual())); if (P.tocando) pPausa();
  CX.grabando = null; cxBoton();
  if (!g.notas.length) { toast("No llegó ninguna nota del teclado"); return; }
  CX.informe = cxComparar(P.pieza.notas.filter(n => n.t >= g.desde - 0.01 && n.t < hasta && manoMia(n.mano)), g.notas, g);
  db.ajustes.ultimaToma = { titulo: P.pieza.titulo, fecha: new Date().toISOString(), ok: CX.informe.pctNotas, ms: CX.informe.msMedio };
  guardar(); cxPintarInforme(); cxVerInforme();
}
// Lleva el informe a la vista, debajo de los controles fijos del reproductor
function cxVerInforme() {
  const el = document.getElementById("cxInforme"); if (!el) return;
  const st = document.querySelector(".p-sticky"), fijo = st && getComputedStyle(st).position === "sticky" ? st.getBoundingClientRect().height : 0;
  window.scrollTo({ top: Math.max(0, scrollY + el.getBoundingClientRect().top - fijo - 76), behavior: "smooth" });
}
function cxBoton() { const b = $("#cxGrabar"); if (b) { b.classList.toggle("rec", !!CX.grabando); b.innerHTML = CX.grabando ? `${ic("stop", 16)}Terminar toma` : `${ic("diana", 16)}Grabar y comparar`; } }

function cxComparar(obj, toc, g) {
  const tol = 0.25 * g.vel, usados = new Set(), pares = [];
  for (const o of obj) {
    let mejor = -1, dmin = tol;
    toc.forEach((x, i) => { if (usados.has(i) || x.midi !== o.midi) return; const d = Math.abs(x.t - o.t); if (d < dmin) { dmin = d; mejor = i; } });
    if (mejor >= 0) { usados.add(mejor); pares.push({ o, x: toc[mejor], dt: (toc[mejor].t - o.t) / g.vel }); } else pares.push({ o, x: null });
  }
  const extras = toc.filter((_, i) => !usados.has(i));
  const ok = pares.filter(p => p.x), dts = ok.map(p => p.dt * 1000);
  const med = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
  const desv = a => { const m = med(a); return Math.sqrt(med(a.map(v => (v - m) ** 2))); };
  const porMano = m => ok.filter(p => p.o.mano === m).map(p => p.x.vel);
  const velR = porMano("R"), velL = porMano("L"), velObj = ok.map(p => p.o.vel), velToc = ok.map(p => p.x.vel);
  const varObj = new Set(obj.map(n => Math.round(n.vel * 20))).size > 1;
  const porCompas = {};
  pares.forEach(p => { const c = p.o.compas || 1; const e = (porCompas[c] ||= { c, faltan: 0, tarde: 0, n: 0, dts: [] }); e.n++; if (!p.x) e.faltan++; else { e.dts.push(p.dt * 1000); } });
  const compases = Object.values(porCompas).map(e => ({ ...e, ms: e.dts.length ? med(e.dts.map(Math.abs)) : 0 })).sort((a, b) => (b.faltan * 200 + b.ms) - (a.faltan * 200 + a.ms));
  const inf = { obj, toc, pares, extras, desde: g.desde, espera: g.espera, total: obj.length, bien: ok.length, pctNotas: obj.length ? Math.round(100 * ok.length / obj.length) : 0,
    msMedio: Math.round(med(dts)), msDesv: Math.round(desv(dts)), msAbs: Math.round(med(dts.map(Math.abs))), velMedia: med(velToc), velObjMedia: med(velObj),
    velDesv: desv(velToc), velR: med(velR), velL: med(velL), varObj, compases: compases.filter(c => c.faltan || c.ms > 60).slice(0, 3),
    corrVel: varObj && ok.length > 3 ? cxCorrelacion(velObj, velToc) : null };
  inf.consejos = cxConsejos(inf);
  return inf;
}
function cxCorrelacion(a, b) { const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let num = 0, da = 0, dbb = 0; for (let i = 0; i < n; i++) { num += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; dbb += (b[i] - mb) ** 2; } return da && dbb ? num / Math.sqrt(da * dbb) : 0; }
function cxConsejos(f) {
  const c = [];
  if (f.pctNotas < 85) c.push(`Faltaron ${f.total - f.bien} de ${f.total} notas. Bajá el tempo al 70% o repetí sólo ${f.compases[0] ? "el compás " + f.compases[0].c : "la parte difícil"} hasta que salga entera.`);
  if (f.extras.length > Math.max(2, f.total * 0.1)) c.push(`Hubo ${f.extras.length} notas de más o equivocadas. Mirá dónde caen en el gráfico: suelen ser los cambios de posición.`);
  if (!f.espera) {
    if (f.msMedio < -25) c.push(`Te adelantás en promedio ${-f.msMedio} ms. Escuchá el metrónomo de la pieza y esperá el pulso; contá en voz alta.`);
    else if (f.msMedio > 25) c.push(`Llegás tarde en promedio ${f.msMedio} ms. Prepará la mano antes de cada nota y mirá un poco más adelante en la cascada.`);
    if (f.msDesv > 45) c.push(`El tiempo es irregular (±${f.msDesv} ms entre notas). Tocalo más lento con metrónomo hasta que la distancia entre notas sea pareja.`);
    else if (f.bien > 4 && f.msDesv <= 25) c.push(`Muy buen pulso: tus notas están a ±${f.msDesv} ms del tiempo.`);
  }
  if (f.bien > 3) {
    const vd = Math.round(f.velDesv * 127);
    if (!f.varObj && vd > 14) c.push(`El volumen varía mucho (±${vd} de 127). Buscá que todas las notas suenen igual: brazo relajado y peso parejo en cada dedo.`);
    if (f.varObj && f.corrVel !== null && f.corrVel < 0.4) c.push(`La dinámica no sigue a la de la pieza. Exagerá los cambios: más suave donde cae fino y más fuerte en los acentos.`);
    if (f.velR && f.velL && f.velL > f.velR + 0.08) c.push(`La mano izquierda suena más fuerte que la derecha. Bajala para que la melodía quede adelante.`);
    const dif = Math.round((f.velMedia - f.velObjMedia) * 127);
    if (Math.abs(dif) > 18) c.push(dif > 0 ? `Tocás bastante más fuerte que el original (+${dif}). Probá con menos peso.` : `Tocás más suave que el original (${dif}). Dale un poco más de peso.`);
  }
  if (!c.length) c.push("Salió muy bien. Subí el tempo un 10% o probá en otra tonalidad.");
  return c;
}
function cxInformeHTML() {
  const f = CX.informe; if (!f) return `<div id="cxInforme"></div>`;
  return `<div id="cxInforme" class="card cx-inf">
    <div class="row"><h3 class="grow" style="margin:0">Cómo salió la toma</h3><button class="btn sm ghost" id="cxCerrarInf">${ic("x", 14)}Cerrar</button></div>
    <div class="cx-kpis">
      <div><b>${f.pctNotas}%</b><span>notas justas (${f.bien} de ${f.total})</span></div>
      ${f.espera ? `<div><b>—</b><span>tiempo: no se mide en modo práctica</span></div>` : `<div><b>${f.msMedio > 0 ? "+" : ""}${f.msMedio} ms</b><span>${Math.abs(f.msMedio) <= 15 ? "en tiempo" : f.msMedio < 0 ? "adelantado" : "atrasado"} · ±${f.msDesv} ms</span></div>`}
      <div><b>${Math.round(f.velMedia * 127)}</b><span>fuerza media (de 127) · ±${Math.round(f.velDesv * 127)}</span></div>
      <div><b>${f.extras.length}</b><span>notas de más</span></div>
    </div>
    ${cxGraficoSVG(f)}
    <div class="small muted cx-ley"><span><i class="cx-dot ok"></i>a tiempo</span><span><i class="cx-dot med"></i>±40-100 ms</span><span><i class="cx-dot mal"></i>más de 100 ms o equivocada</span><span><i class="cx-dot obj"></i>lo que había que tocar</span><span>Más opaco = más suave</span></div>
    <h4 style="margin:14px 0 6px">Qué mejorar</h4>
    <ul class="tight">${f.consejos.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
  </div>`;
}
function cxGraficoSVG(f) {
  const todas = [...f.obj.map(n => ({ t: n.t, fin: n.t + n.d, midi: n.midi })), ...f.toc.map(n => ({ t: n.t, fin: n.fin ?? n.t + 0.2, midi: n.midi }))];
  if (!todas.length) return "";
  const t0 = Math.min(...todas.map(n => n.t)), t1 = Math.max(...todas.map(n => n.fin)), lo = Math.min(...todas.map(n => n.midi)) - 1, hi = Math.max(...todas.map(n => n.midi)) + 1;
  const W = 900, H = Math.max(120, Math.min(260, (hi - lo) * 9)), x = t => 8 + (t - t0) / Math.max(0.5, t1 - t0) * (W - 16), y = m => 6 + (hi - m) / (hi - lo) * (H - 12), alto = Math.max(3, (H - 12) / (hi - lo) * 0.8);
  const color = p => p === null ? "#d64545" : Math.abs(p) <= 40 ? "#2f9e6e" : Math.abs(p) <= 100 ? "#e0a030" : "#d64545";
  const par = new Map(f.pares.filter(p => p.x).map(p => [p.x, p.dt * 1000]));
  return `<svg class="cx-graf" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Notas de la pieza y notas tocadas">
    ${f.obj.map(n => `<rect x="${x(n.t)}" y="${y(n.midi) - alto / 2}" width="${Math.max(3, x(n.t + n.d) - x(n.t))}" height="${alto}" rx="2" fill="#e6e8ee"/>`).join("")}
    ${f.toc.map(n => { const dt = par.get(n); return `<rect x="${x(n.t)}" y="${y(n.midi) - alto / 2 + 1}" width="${Math.max(3, x(n.fin ?? n.t + 0.2) - x(n.t))}" height="${Math.max(2, alto - 2)}" rx="2" fill="${color(dt === undefined ? null : dt)}" fill-opacity="${(0.3 + 0.7 * n.vel).toFixed(2)}"/>`; }).join("")}
  </svg>`;
}
function cxPintarInforme() { const el = document.getElementById("cxInforme"); if (!el) return; el.outerHTML = cxInformeHTML(); const b = $("#cxCerrarInf"); if (b) b.onclick = () => { CX.informe = null; cxPintarInforme(); }; }

// ---------------- Accesos desde otras pestañas (Cursos) ----------------
function cxAbrirArpegios() {
  pPausa(); P.pieza = null; P.fuente = null; P.osmd = null; P.pdf = null; CX.informe = null; irA("partituras");
  setTimeout(() => document.querySelector(".cx-arp")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
}
function cxAbrirGrabar() {
  irA("partituras");
  if (P.pieza) setTimeout(() => $("#cxGrabar")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  else { toast("Elegí un arpegio, un lick o una pieza y tocá «Grabar y comparar»"); setTimeout(() => document.querySelector(".cx-arp")?.scrollIntoView({ behavior: "smooth", block: "center" }), 60); }
}
