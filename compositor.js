// =====================================================================
//  COMPOSITOR PROPIO (sin clave ni internet). Arma una idea con forma,
//  armonía y melodía aplicando recursos de los libros elegidos, y cita el
//  capítulo de cada recurso. Devuelve el mismo formato que usaba la IA
//  (titulo, idea, tonalidad, compas, tempo, secciones, recursos, como_seguir,
//  ejercicio) para reutilizar la vista de componer.js.
// =====================================================================
const CM_CARACTER = [["alegre", "Alegre"], ["nostalgico", "Nostálgico"], ["tranquilo", "Tranquilo"], ["misterioso", "Misterioso"], ["epico", "Épico"], ["tenso", "Tenso"]];
const CM_ESTILO = [["libre", "Libre"], ["balada", "Balada"], ["pop", "Pop / rock"], ["zamba", "Zamba"], ["vals", "Vals"], ["blues", "Blues"], ["jazz", "Jazz / bossa"]];
const CM_PALABRAS = { // texto libre → carácter / estilo
  alegre: /alegr|feliz|lumin|brill|optim|fiesta|bailab/i, nostalgico: /nost[aá]lg|trist|melanc|recuerd|añor|pena|llanto/i,
  tranquilo: /tranq|calm|paz|suave|dulce|sereno|relaj|cuna/i, misterioso: /mister|oscur|modal|extra[nñ]|sombr|noche|enigm/i,
  epico: /[ée]pic|heroic|grand|triunf|himno|poderos/i, tenso: /tens|ansied|angust|miedo|suspens|dram[aá]t|urgen/i,
  balada: /balada/i, pop: /\bpop\b|rock|estribillo/i, zamba: /zamba|chacarera|folklore|folclore|sesqui/i, vals: /vals|valse|3\/4/i, blues: /blues/i, jazz: /jazz|bossa|swing/i,
};
const CM_MODOS = { mayor: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], dorico: [0, 2, 3, 5, 7, 9, 10], frigio: [0, 1, 3, 5, 7, 8, 10], lidio: [0, 2, 4, 6, 7, 9, 11], mixolidio: [0, 2, 4, 5, 7, 9, 10] };
const CM_MODO_NOMBRE = { mayor: "mayor", menor: "menor", dorico: "dórico", frigio: "frigio", lidio: "lidio", mixolidio: "mixolidio" };
const CM_SOST = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], CM_BEM = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const CM_IV = { M: [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aum: [0, 4, 8], maj7: [0, 4, 7, 11], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10], dim7: [0, 3, 6, 9], "9": [0, 4, 7, 10, 14], maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], "6": [0, 4, 7, 9], m6: [0, 3, 7, 9] };
const CM_SUF = { M: "", m: "m", dim: "dim", aum: "aug", maj7: "maj7", "7": "7", m7: "m7", m7b5: "m7b5", dim7: "dim7", "9": "9", maj9: "maj9", m9: "m9", "6": "6", m6: "m6" };

// Recursos: capítulos que los explican, en orden de preferencia para citar
const CM_REC = {
  funciones: ["pi-03", "ci-01", "un-06", "pi-05", "ro-07", "bk-01", "gr-04"], cadencias: ["pi-11", "ci-04", "un-07", "ro-05"], menor: ["pi-04", "ci-02", "ro-06"], modos: ["ci-06", "pi-05", "bk-01"],
  secundarias: ["pi-16", "ci-04", "bk-08", "gr-12", "gr-14"], prestamo: ["pi-14", "ci-04"], napolitana: ["pi-26"], dim7: ["pi-21"], inversiones: ["pi-06", "pi-10", "gr-08"],
  septimas: ["pi-23", "pi-24", "bl-03", "gr-05"], secuencia: ["pi-20", "ma-03", "gr-11"], modulacion: ["ci-05", "pi-14"], rota: ["pi-17", "pi-11"],
  motivo: ["ci-15", "pi-07", "ma-02", "ro-10", "ro-09"], cardinales: ["ci-08", "pi-07"], apoyatura: ["pi-08", "ma-04"], frase: ["vg-8", "vg-9", "vg-7", "pi-13", "ro-01"],
  dinamica: ["un-06", "ci-18", "ef-05", "ma-03"], climax: ["ma-03", "pi-07", "ro-14", "ro-13"], forma: ["un-07", "ci-15", "ro-02", "ro-03"], sesquialtera: ["ci-12"], aditivo: ["ci-13", "bk-09"], dimensiones: ["ci-18", "ci-00"],
  afectos: ["ma-07", "ma-08"], cuartas: ["ci-07", "pi-31"], blues: ["bl-01"], turnaround: ["bl-05", "bk-08", "gr-09", "gr-10"], shuffle: ["bl-06", "bl-02"], shell: ["bl-09", "bk-06"],
  textura: ["pi-18", "ci-14", "ro-11", "bk-11", "gr-07"], capas: ["ci-14", "ro-11", "ro-08"],
};

function cmRng(semilla) { let a = semilla >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function componerLocal(op) {
  const R = cmRng(op.semilla || Date.now()); const elegir = a => a[Math.floor(R() * a.length)]; const si = p => R() < p;
  const disp = id => { const f = cpCap(id); return f && op.libros.includes(f.l.id) && (!op.soloEstudiado || estLibro(f.l.id).caps[id]?.estudiado); };
  const cap = k => CM_REC[k]?.find(disp) || null;
  const usados = []; const usar = (k, recurso, donde, por_que) => { const c = cap(k); if (!c) return false; if (!usados.some(u => u.capitulo_id === c && u.recurso === recurso)) usados.push({ recurso, capitulo_id: c, donde, por_que }); return true; };
  const tiene = k => !!cap(k);
  const foco = tiene(op.foco) ? op.foco : null; const F = k => foco === k;

  // ---- Carácter y estilo (de las pastillas o del texto) ----
  let { caracter, estilo } = op;
  const txt = op.texto || "";
  if (!caracter || caracter === "auto") caracter = CM_CARACTER.map(c => c[0]).find(c => CM_PALABRAS[c].test(txt)) || elegir(["alegre", "nostalgico", "tranquilo", "misterioso"]);
  if (!estilo || estilo === "auto") estilo = CM_ESTILO.map(c => c[0]).find(c => CM_PALABRAS[c]?.test(txt)) || "libre";

  // ---- Sistema: tónica y modo ----
  let modo = { alegre: "mayor", tranquilo: elegir(["mayor", "mayor", "lidio"]), nostalgico: "menor", misterioso: elegir(["dorico", "frigio", "menor"]), epico: "menor", tenso: "menor" }[caracter];
  if (F("modos")) modo = elegir(["dorico", "frigio", "lidio", "mixolidio"]);
  if (F("prestamo") || F("secuencia") || F("septimas") || F("modulacion")) modo = "mayor";
  if (F("napolitana") || F("dim7")) modo = "menor";
  if (F("sesquialtera")) estilo = "zamba";
  if (estilo === "blues") modo = "mixolidio";
  if ((modo === "dorico" || modo === "frigio" || modo === "lidio") && !tiene("modos")) modo = modo === "lidio" ? "mayor" : "menor";
  const tonicas = { mayor: [0, 7, 2, 5, 9, 10], menor: [9, 4, 2, 7, 0], dorico: [2, 9, 4], frigio: [4, 9, 11], lidio: [5, 0, 7], mixolidio: [9, 4, 7, 0] }[modo];
  let ton = elegir(tonicas);
  const bocAc = op.boceto?.acordes ? leerProgresion(op.boceto.acordes).acordes : [];
  if (op.boceto) { const t = Sonido.parseAcorde(op.boceto.tonalidad || ""); if (t) { ton = t.pc; if (modo === "mayor" || modo === "menor") modo = /^m(?!aj)/.test(t.tipo) ? "menor" : "mayor"; } }
  const esc = CM_MODOS[modo];
  const relMayor = (ton + ({ mayor: 0, menor: 3, dorico: -2, frigio: -4, lidio: -5, mixolidio: -7 }[modo]) + 12) % 12;
  const bemoles = [5, 10, 3, 8, 1, 6].includes(relMayor);
  const nom = pc => (bemoles ? CM_BEM : CM_SOST)[((pc % 12) + 12) % 12];
  const nombreTon = `${nom(ton)}${modo === "mayor" ? "" : modo === "menor" ? "m" : " " + CM_MODO_NOMBRE[modo]}`;

  // ---- Compás y tempo ----
  const compas = estilo === "zamba" ? "6/8" : estilo === "vals" ? "3/4" : F("aditivo") || caracter === "tenso" && tiene("aditivo") && si(0.35) ? "7/8" : "4/4";
  const P = +compas.split("/")[0];
  const tempo = estilo === "zamba" ? 168 : estilo === "vals" ? 138 : compas === "7/8" ? 200 : estilo === "blues" ? 76 : estilo === "jazz" ? 120 :
    Math.round({ alegre: 120, nostalgico: 70, tranquilo: 64, misterioso: 78, epico: 92, tenso: 108 }[caracter] + (R() - 0.5) * 10);

  // ---- Acordes: especificación { r: semitonos desde la tónica, q: calidad, bajo?: semitonos } ----
  const conSeptima = F("septimas") || ["tranquilo", "nostalgico"].includes(caracter) && estilo !== "zamba" || estilo === "jazz";
  const diat = (g, sept = conSeptima) => {
    const r = esc[g % 7], t = esc[(g + 2) % 7], q5 = esc[(g + 4) % 7], s7 = esc[(g + 6) % 7];
    const iv3 = (t - r + 12) % 12, iv5 = (q5 - r + 12) % 12, iv7 = (s7 - r + 12) % 12;
    let q = iv3 === 4 ? (iv5 === 8 ? "aum" : "M") : (iv5 === 6 ? "dim" : "m");
    if (sept) q = q === "M" ? (iv7 === 11 ? "maj7" : "7") : q === "m" ? "m7" : q === "dim" ? "m7b5" : q;
    return { r, q, g };
  };
  const dom = (r, sept = true) => ({ r: (r + 12) % 12, q: sept ? "7" : "M", dom: true });
  const V = () => (modo === "menor" || modo === "dorico") && !conSeptima ? dom(7, false) : modo === "menor" || modo === "dorico" ? dom(7) : modo === "frigio" ? diat(1) : modo === "mixolidio" ? diat(6) : diat(4);
  const nombreAc = c => `${nom(ton + c.r)}${CM_SUF[c.q]}${c.bajo !== undefined ? "/" + nom(ton + c.bajo) : ""}`;

  // Frases de 4 compases por grados (0 = I)
  const FR = {
    ant: [[0, 3, 1, "V"], [0, 5, 3, "V"], [0, 3, 0, "V"], [0, 4, 5, "V"], [0, 2, 3, "V"]],
    cons: [[0, 3, "V", 0], [5, 1, "V", 0], [3, 1, "V", 0], [0, 5, "V", 0]],
    contraste: [[5, 2, 3, "V"], [3, 3, 0, "V"], [5, 3, 0, "V"], [3, 5, 1, "V"]],
  };
  const MODAL = { dorico: [[0, 3, 0, 3], [0, 6, 3, 0]], frigio: [[0, 1, 0, 1], [0, 1, 6, 0]], lidio: [[0, 1, 0, 1], [0, 1, 4, 0]], mixolidio: [[0, 6, 3, 0], [0, 6, 0, 6]] };
  const frase = tipo => {
    const modal = MODAL[modo];
    const g = modal ? elegir(modal) : elegir(FR[tipo]);
    return g.map(x => x === "V" ? V() : diat(x));
  };

  // ---- Forma ----
  const largo = +op.largo || 16;
  const nombres = estilo === "pop" || estilo === "balada" ? ["Estrofa", "Estribillo"] : ["A", "B"];
  let plan;
  if (estilo === "blues") plan = [{ n: "Blues de 12", tipo: "blues" }].concat(largo >= 24 ? [{ n: "Segunda vuelta", tipo: "blues" }] : []);
  else if (largo <= 8) plan = [{ n: nombres[0], tipo: ["ant"] }, { n: nombres[0] + "′", tipo: ["cons"] }];
  else if (largo <= 16) plan = [{ n: nombres[0], tipo: ["ant", "cons"] }, { n: nombres[1], tipo: ["contraste", "cons"], b: true }];
  else plan = [{ n: nombres[0], tipo: ["ant", "cons"] }, { n: nombres[1], tipo: ["contraste", "cons"], b: true }, { n: nombres[0] + "′", tipo: ["ant", "cons"] }, { n: nombres[1] + "′", tipo: ["contraste", "cons"], b: true, final: true }];

  const secs = plan.map(s => {
    let ac;
    if (s.tipo === "blues") ac = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7].map((r, i) => dom(r, true));
    else ac = s.tipo.flatMap(frase);
    return { ...s, ac };
  });
  if (bocAc.length) { // partir del boceto: sus acordes reemplazan el comienzo
    const ac = bocAc.slice(0, secs[0].ac.length * 2).map(a => ({ r: (a.pc - ton + 12) % 12, q: CM_IV[a.tipo] ? a.tipo : "M", libre: true }));
    secs[0].ac = ac.length >= 4 ? ac : ac.concat(secs[0].ac.slice(ac.length));
  }
  if (estilo === "blues") {
    usar("blues", "Blues de 12 compases", "Toda la forma", "I7–IV7–V7 en tres frases de cuatro compases: la base de todo el blues.");
    usar("turnaround", "Turnaround", "Últimos dos compases", "El V7 del final devuelve al comienzo para la vuelta siguiente.");
  } else usar("funciones", "Funciones tónica, subdominante y dominante", `${secs[0].n}`, "Cada frase sale del I, pasa por la subdominante y llega a la dominante: el recorrido básico de tensión y reposo.");

  // ---- Recursos armónicos según los libros ----
  const todos = () => secs.flatMap((s, si_) => s.ac.map((c, i) => ({ s, si: si_, i, c })));
  if (secs.length > 1 && estilo !== "blues") usar("cadencias", "Semicadencia y cadencia auténtica", `Final de cada frase de ${secs[0].n}`, "La primera frase termina en V (pregunta) y la segunda en I (respuesta).");
  if (modo === "menor" && !bocAc.length) usar("menor", "Dominante mayor en menor (sensible)", "Cada V", "En menor el V se toma de la menor armónica para que la sensible empuje a la tónica.");
  if (MODAL[modo]) usar("modos", `Modo ${CM_MODO_NOMBRE[modo]}`, "Toda la obra", `Se evita la dominante tonal y se repite el acorde que tiene la nota característica del ${CM_MODO_NOMBRE[modo]}.`);
  if (conSeptima && estilo !== "blues") usar("septimas", estilo === "jazz" ? "Cuatríadas y novenas" : "Séptimas de color", "Todos los acordes", "Las séptimas suavizan y le dan una luz más íntima a los acordes.");
  const sec2 = (estilo !== "blues" && !MODAL[modo]) && (tiene("secundarias") || F("dim7")) && (F("secundarias") || F("dim7") || caracter !== "tranquilo" || si(0.5));
  if (sec2) { // V/x antes de un acorde diatónico no tónico
    const cands = todos().filter(x => x.i > 0 && !x.c.libre && x.c.g !== undefined && x.c.g !== 0 && x.c.q !== "dim" && x.c.q !== "m7b5" && !x.c.dom).filter(x => !x.s.ac[x.i - 1].dom && x.s.ac[x.i - 1].g !== 0 || x.i % 4 === 2);
    const x = cands.length ? elegir(cands) : null;
    if (x && x.i > 0) {
      const destino = nombreAc(x.c);
      if ((F("dim7") || caracter === "tenso" && !F("secundarias")) && tiene("dim7")) { x.s.ac[x.i - 1] = { r: (x.c.r + 11) % 12, q: "dim7" }; usar("dim7", "Disminuido de paso", `${x.s.n}, compás ${x.i}`, `${nombreAc(x.s.ac[x.i - 1])} sube por semitono a ${destino}: tensión sin salir de la tonalidad.`); }
      else { x.s.ac[x.i - 1] = dom(x.c.r + 7); usar("secundarias", "Dominante secundaria", `${x.s.n}, compás ${x.i}`, `${nombreAc(x.s.ac[x.i - 1])} es el V de ${destino}: por un momento lo vuelve tónica y la progresión gana dirección.`); }
    }
  }
  if (modo === "mayor" && estilo !== "blues" && tiene("prestamo") && (F("prestamo") || ["nostalgico", "epico", "tranquilo"].includes(caracter) || si(0.4))) {
    const s = secs.find(x => x.b) || secs[secs.length - 1];
    if (caracter === "epico" || si(0.4)) { const L = s.ac.length; s.ac.splice(L - 3, 3, { r: 8, q: "M" }, { r: 10, q: "M" }, diat(0)); usar("prestamo", "Préstamo modal bVI–bVII–I", `Final de ${s.n}`, "Dos acordes de la menor paralela llegan a la tónica por arriba: un cierre grande, de himno."); }
    else { const i = s.ac.findIndex((c, k) => c.g === 3 && k > 0); const k = i >= 0 ? i : s.ac.length - 3; s.ac[k] = { r: 5, q: conSeptima ? "m7" : "m" }; usar("prestamo", "Subdominante menor (iv)", `${s.n}, compás ${k + 1}`, "El iv prestado de la menor paralela pone una sombra melancólica justo antes de resolver."); }
  }
  if (modo === "menor" && (F("napolitana") || ["tenso", "epico"].includes(caracter)) && tiene("napolitana")) {
    const s = secs[secs.length - 1]; const i = s.ac.length - 3;
    s.ac[i] = { r: 1, q: "M", bajo: 5 }; usar("napolitana", "Sexta napolitana", `${s.n}, compás ${i + 1}`, `${nombreAc(s.ac[i])} (bII en primera inversión) es una subdominante dramática antes de la dominante.`);
  }
  if (secs.length >= 2 && secs[1].b && !MODAL[modo] && estilo !== "blues" && tiene("secuencia") && (F("secuencia") || largo >= 32 || si(0.35))) {
    const s = secs[1]; const g = [5, 1, 4, 0].map(x => diat(x)); s.ac.splice(0, 4, diat(3), diat(6, true), ...g.slice(0, 2));
    usar("secuencia", "Secuencia por quintas", `Comienzo de ${s.n}`, "El bajo baja por quintas (IV–vii–iii–vi…): un patrón que se repite y arrastra la armonía hacia la dominante.");
  }
  if (secs.length >= 2 && (largo >= 32 || F("modulacion")) && estilo !== "blues" && tiene("modulacion")) {
    const s = secs[secs.length - 1], prev = secs[secs.length - 2];
    s.tr = 2; prev.ac[prev.ac.length - 1] = dom(9); // V7 del nuevo tono
    usar("modulacion", "Modulación directa un tono arriba", `${s.n}`, "El último estribillo sube un tono, preparado por la dominante del nuevo tono: renueva la energía para el final.");
  }
  if (estilo !== "blues" && tiene("inversiones")) { // bajo por grado conjunto
    let n = 0;
    todos().forEach(({ s, i, c }) => {
      if (n >= 2 || i === 0 || c.bajo !== undefined || c.dom || c.q === "dim7") return;
      const prev = s.ac[i - 1]; const bPrev = prev.bajo ?? prev.r; const tercera = (c.r + CM_IV[c.q][1]) % 12;
      const dist = x => Math.min((x - bPrev + 12) % 12, (bPrev - x + 12) % 12);
      if (dist(tercera) <= 2 && dist(c.r) > 2) { c.bajo = tercera; n++; }
    });
    if (n) usar("inversiones", "Acordes invertidos", "Donde aparece la barra (ej. C/E)", "La tercera en el bajo hace que el bajo camine por grado conjunto y aliviana el acorde.");
  }
  const rota = secs.length >= 2 && !MODAL[modo] && estilo !== "blues" && tiene("rota") && (F("rota") || si(0.5));
  if (rota) { const s = secs[0]; const L = s.ac.length; if (L >= 8) { s.ac[L - 1] = diat(5); usar("rota", "Cadencia rota (V–vi)", `Final de ${s.n}`, "Donde el oído espera el I aparece el vi: la frase no cierra y pide seguir."); } }

  // ---- Melodía ----
  const escMel = (c) => { // escala para la melodía en ese acorde (en menor, sensible sobre el V)
    const e = esc.map(x => (x + ton) % 12);
    if (modo === "menor" && c.dom && c.r === 7) e[6] = (ton + 11) % 12;
    return e;
  };
  const tonos = c => CM_IV[c.q].map(x => (ton + c.r + x) % 12);
  const RIT = {
    4: [[1, 1, 2], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 1, 1], [1.5, 0.5, 1, 1], [1, 1, 1, 1], [0.5, 0.5, 0.5, 0.5, 1, 1]],
    3: [[1, 1, 1], [2, 1], [1, 0.5, 0.5, 1], [1.5, 0.5, 1]],
    6: [[2, 1, 2, 1], [1, 1, 1, 2, 1], [2, 2, 2], [3, 2, 1]], 7: [[2, 2, 3], [1, 1, 2, 3], [2, 2, 1, 2]],
  };
  const motivoR = elegir(RIT[P]); const motivoR2 = elegir(RIT[P]);
  const cierre = { 4: [[2, 2], [1, 3], [4]], 3: [[3], [2, 1]], 6: [[6], [3, 3]], 7: [[4, 3], [7]] }[P];
  const midiPc = (pc, cerca) => { let m = cerca - ((cerca - pc) % 12 + 12) % 12; if (cerca - m > 6) m += 12; return m; };
  const enEscala = (m, e) => e.includes(((m % 12) + 12) % 12);
  const paso = (m, dir, e) => { let x = m + dir; while (!enEscala(x, e)) x += dir; return x; };
  const lo = 62, hi = 81; // Re4 a La5
  const clamp = m => { while (m < lo) m += 12; while (m > hi) m -= 12; return m; };
  let ultimo = clamp(midiPc(ton, 67));
  const climaxSec = secs.findIndex(s => s.b) >= 0 ? secs.findIndex(s => s.b) : secs.length - 1;
  let apoy = 0, sesq = false, sinc = 0;
  secs.forEach((s, si_) => {
    const tr = s.tr || 0; const out = [];
    s.ac.forEach((c, i) => {
      const e = escMel(c).map(x => (x + tr) % 12); const ct = tonos(c).map(x => (x + tr) % 12);
      const posFrase = i % 4; const finFrase = posFrase === 3 || (s.tipo === "blues" && i === s.ac.length - 1);
      // punto cardinal del compás: nota del acorde cerca de la línea del contorno
      const arco = [0, 2, 4, -1][posFrase] + (si_ === climaxSec ? 3 : 0) + (i >= 4 && si_ === climaxSec ? 2 : 0);
      const objetivo = clamp(67 + arco + tr);
      let cand = ct.map(pc => clamp(midiPc(pc, (ultimo + objetivo) / 2)));
      if (finFrase && (s.tipo === "blues" ? true : s.tipo[Math.floor(i / 4)] !== "ant" && s.tipo[Math.floor(i / 4)] !== "contraste")) cand = [clamp(midiPc((ton + tr) % 12, ultimo))];
      const punto = cand.sort((a, b) => Math.abs(a - ultimo) - Math.abs(b - ultimo))[0];
      let rit = finFrase ? elegir(cierre) : (posFrase === 1 ? motivoR : posFrase === 2 && si_ === climaxSec ? motivoR2 : motivoR);
      if (P === 6 && estilo === "zamba" && !finFrase) { rit = posFrase % 2 ? [2, 2, 2] : [3, 1, 2]; sesq = true; }
      const notas = []; let m = punto;
      rit.forEach((d, k) => {
        if (k === 0) {
          if (rit.length > 1 && !finFrase && apoy < 3 && si(0.25)) { const ap = paso(punto, 1, e); notas.push([ap, d, true]); m = punto; apoy++; return; } // apoyatura: arriba y resuelve, acentuada
          notas.push([punto, d]); m = punto; return;
        }
        if (k === 1 && notas.length === 1 && notas[0][0] !== punto) { notas.push([punto, d]); return; }
        const dir = (objetivo - m) === 0 ? (si(0.5) ? 1 : -1) : Math.sign(objetivo - m);
        m = clamp(paso(m, si(0.75) ? dir : -dir, e)); notas.push([m, d]);
      });
      let pos = 0; notas.forEach(n => { if (pos % 1 && n[1] >= 1 && P !== 6) { n[2] = true; sinc++; } pos += n[1]; }); // síncopa: nota larga que entra a contratiempo
      ultimo = notas[notas.length - 1][0];
      out.push(...notas);
    });
    if (si_ === climaxSec && out.length) { const max = Math.max(...out.map(n => n[0])); const n = out.find(x => x[0] === max); n[2] = true; } // la nota más aguda, acentuada
    s.melodia = out.map(([m, d, acc]) => `${acc ? "!" : ""}${nom(m)}${Math.floor(m / 12) - 1}:${d}`).join(" ");
  });
  // ---- Dinámica y articulación por sección ----
  const NIV = ["pp", "p", "mp", "mf", "f", "ff"];
  const base = { tranquilo: 1, misterioso: 1, nostalgico: 2, alegre: 3, epico: 3, tenso: 3 }[caracter];
  const artic = { alegre: "picado y liviano", tenso: "marcado, con acentos", epico: "amplio y sostenido", nostalgico: "ligado, un poco por detrás del tiempo", tranquilo: "ligado y suave", misterioso: "ligado, casi sin ataque" }[caracter];
  secs.forEach((s, k) => {
    const ultima = k === secs.length - 1;
    let ini = base + (s.b ? 1 : 0) + (s.tr ? 1 : 0), fin = ini + (s.b ? 1 : 0);
    if (ultima) fin = caracter === "epico" ? Math.min(5, ini + 2) : Math.max(0, ini - 1);
    ini = Math.min(5, ini); fin = Math.min(5, Math.max(0, fin));
    s.din = { ini: NIV[ini], fin: NIV[fin], artic };
    s.dinTexto = `${NIV[ini]}${fin !== ini ? (fin > ini ? " → " : " ↘ ") + NIV[fin] : ""} · ${artic}. Cada frase crece hacia su tercer compás y se aquieta al cerrar.`;
  });
  if (sinc) usar("climax", "Acentos en síncopas y en la nota más aguda", "Notas marcadas con acento", "Las notas que entran a contratiempo y la cumbre de la melodía se tocan más fuerte para que la frase tenga relieve.");
  usar("dinamica", "Dinámica por secciones", secs.map(s => `${s.n} ${s.din.ini}`).join(" · "), "La intensidad sube en la sección de contraste y vuelve a bajar (o estalla) al final, siguiendo la emoción elegida.");
  if (apoy) usar("apoyatura", "Apoyaturas", "Algunos tiempos fuertes de la melodía", "La nota de arriba del acorde cae en el tiempo fuerte y resuelve bajando: expresión sin cambiar la armonía.");
  usar("motivo", "Motivo rítmico repetido y variado", "Toda la melodía", `El mismo ritmo (${motivoR.join("-")} pulsos) vuelve en cada compás sobre notas distintas: unidad sin monotonía.`);
  usar("cardinales", "Puntos cardinales", "Primer tiempo de cada compás", "Cada compás arranca en una nota del acorde y el resto conecta esas notas por grado conjunto.");
  if (estilo !== "blues") usar("frase", "Frase de cuatro compases (verso + verso)", "Cada frase", "Dos compases que preguntan y dos que responden; la frase final cierra en tiempo fuerte (perfecta).");
  if (secs.length > 1 && estilo !== "blues") usar("climax", "Punto culminante", `${secs[climaxSec].n}`, "La melodía sube a su nota más aguda en la sección de contraste y después baja para cerrar.");
  if (secs.length >= 3) usar("forma", "Forma con retorno", secs.map(s => s.n).join(" "), "Permanencia, cambio y retorno: lo conocido vuelve después del contraste.");
  if (sesq) usar("sesquialtera", "Sesquiáltera", "Melodía en 6/8", "Los compases alternan agrupación de 3+3 y 2+2+2: el vaivén típico de la zamba.");
  if (compas === "7/8") usar("aditivo", "Compás aditivo 7/8", "Toda la obra", "Agrupado 2+2+3: el pie rengo suma inquietud.");

  // ---- Cómo tocarla ----
  const T = {
    piano: { balada: "Izquierda: fundamental y quinta en blancas; derecha: la melodía arriba con una nota del acorde debajo.", pop: "Izquierda en octavas en negras; derecha acordes en corcheas con la melodía en la voz de arriba.", zamba: "Izquierda: bajo en el 1 y el 4 del 6/8; derecha: acorde en el 3 y el 6, acentuando la sesquiáltera.", vals: "Bajo en el 1 y acorde en el 2 y el 3, como un vals criollo.", blues: "Izquierda en shuffle (fundamental–quinta–sexta–quinta); derecha la melodía con notas de adorno.", jazz: "Izquierda con 3ª y 7ª (sin fundamental); derecha la melodía con la novena cuando cuadre.",
      libre: { alegre: "Izquierda en arpegios de corcheas; derecha la melodía staccato y luminosa.", nostalgico: "Arpegios lentos en la izquierda con pedal; melodía legato, un poco por detrás del tiempo.", tranquilo: "Acordes abiertos en la izquierda (fundamental–quinta–décima); melodía suave y legato.", misterioso: "Pedal grave de la tónica; derecha la melodía en registro medio y pianissimo.", epico: "Octavas graves en la izquierda; acordes plenos en la derecha y crescendo hacia el final.", tenso: "Acordes repetidos en corcheas en la izquierda; melodía marcada, con acentos." } },
    guitarra: { balada: "Arpegio p-i-m-a-m-i, un acorde por compás.", pop: "Rasgueo ↓ ↓↑ ↑↓↑ con acento en el 2 y el 4.", zamba: "Rasguido de zamba con chasquido en el 2, marcando la sesquiáltera.", vals: "Bajo en el 1 y rasgueo en el 2 y el 3.", blues: "Shuffle con cuerdas al aire: quinta y sexta alternadas sobre la fundamental.", jazz: "Voicings shell (fundamental, 3ª y 7ª) en las cuerdas 6-4-3 o 5-4-3; rasgueo corto tipo bossa.",
      libre: { alegre: "Rasgueo ágil en corcheas con apagados.", nostalgico: "Arpegio lento, dejando sonar las cuerdas.", tranquilo: "Arpegio p-i-m-a, con capo si querés un color más brillante.", misterioso: "Arpegio dejando la tónica al aire como pedal.", epico: "Rasgueo pleno en negras, con power chords en el clímax.", tenso: "Púa en corcheas apagadas con la palma y acentos." } },
    bajo: "Fundamental en el 1; en el último tiempo, una nota de aproximación (cromática o de la escala) hacia el acorde siguiente. Donde hay barra, tocá la nota de la barra.",
    banda: "Bajo en fundamentales, teclado o guitarra en acordes, batería marcando el estilo y la melodía en voz o instrumento solista; en el contraste cambiá la textura (más denso o más vacío).",
  };
  const comoTocar = (s, k) => {
    const base = op.inst === "bajo" || op.inst === "banda" ? T[op.inst] : (typeof T[op.inst][estilo] === "string" ? T[op.inst][estilo] : T[op.inst].libre[caracter]);
    const extra = s.b ? (op.inst === "banda" ? "" : " En esta sección tocá más denso y un poco más fuerte.") : "";
    const cuartas = (F("cuartas") || caracter === "misterioso" && op.inst === "piano") && k === 0 && usar("cuartas", "Voicings por cuartas", `${s.n}`, "Apilar cuartas (ej. Re–Sol–Do) da un color abierto y moderno sin función tonal clara.") ? " Probá los acordes como pilas de cuartas." : "";
    return base + extra + cuartas;
  };
  if (op.inst === "banda") usar("textura", "Textura por capas", "Toda la obra", "Cada instrumento tiene un rol (bajo, relleno, ritmo, melodía) y la sección de contraste cambia la textura.");
  if (estilo === "blues") usar("shuffle", "Ritmo shuffle", "Acompañamiento", "El ternario arrastrado es lo que hace sonar a blues.");
  if (estilo === "jazz") usar("shell", "Voicings shell", "Acompañamiento", "Sólo 3ª y 7ª: dejan lugar a la melodía y al bajo.");

  // ---- Texto ----
  const CAR = { alegre: "alegre y luminosa", nostalgico: "nostálgica", tranquilo: "tranquila", misterioso: "misteriosa", epico: "épica", tenso: "tensa" }[caracter];
  const dimOk = usar("dimensiones", "Varias dimensiones hacia la misma emoción", "Sistema, tempo, registro y ataque", `Para que suene ${CAR} se alinean el sistema (${CM_MODO_NOMBRE[modo]}), el tempo (${tempo}) y el tipo de acompañamiento.`);
  const afect = usar("afectos", "Carácter de la tonalidad y afecto", `${nombreTon}`, `Se eligió ${nombreTon} y un ${compas} pensando en el afecto ${CAR}, como proponían los tratados de retórica musical.`);
  const titulos = { alegre: ["Mañana clara", "Vuelta al sol", "Plaza", "Ventana abierta"], nostalgico: ["Lo que quedó", "Patio de invierno", "Carta sin mandar", "Viejo andén"], tranquilo: ["Agua quieta", "Siesta", "Hojas", "Despacio"], misterioso: ["Niebla", "Pasillo", "Luna baja", "Umbral"], epico: ["Travesía", "Cumbre", "Estandarte", "Horizonte"], tenso: ["Insomnio", "Cuenta regresiva", "Borde", "Persecución"] }[caracter];
  const idea = `Una pieza ${CAR} en ${nombreTon}, ${compas}, a ${tempo} pulsos por minuto${estilo !== "libre" ? `, con aire de ${CM_ESTILO.find(e => e[0] === estilo)[1].toLowerCase()}` : ""}. ${secs.length > 1 ? `La forma es ${secs.map(s => s.n).join(" – ")}: ` : ""}${estilo === "blues" ? "doce compases que giran sobre I7, IV7 y V7." : "la primera frase pregunta en la dominante y la segunda responde en la tónica; " + (secs.some(s => s.b) ? "la sección de contraste sube la melodía y lleva la tensión al punto más alto antes de volver." : "todo se construye sobre un motivo corto.")}${dimOk ? " Las decisiones de tempo, registro y acompañamiento van en la misma dirección emocional." : ""}`;
  const SEG = {
    secundarias: "Probá agregar otra dominante secundaria antes de otro acorde menor y escuchá cómo cambia la dirección.",
    prestamo: "Cambiá el préstamo de lugar: ponelo en la mitad de la frase en vez del final.",
    motivo: "Escribí una versión del motivo invertida (las subidas pasan a bajadas) para una sección nueva.",
    cardinales: "Dejá sólo las notas del primer tiempo de cada compás y rellená de otra manera: es otra melodía con el mismo esqueleto.",
    frase: "Alargá la última frase dos compases (extensión) y fijate cómo cambia el cierre.",
    modulacion: "Probá otra modulación: al relativo menor en lugar de un tono arriba.",
    inversiones: "Buscá una línea de bajo que baje por grado conjunto durante toda la primera sección.",
    blues: "Escribí una letra AAB sobre la forma y una respuesta de guitarra en cada pausa.",
    forma: "Agregá una introducción con los dos últimos compases de la B.",
  };
  const como_seguir = [...new Set(usados.map(u => Object.keys(CM_REC).find(k => CM_REC[k].includes(u.capitulo_id) && SEG[k] && cap(k) === u.capitulo_id)).filter(Boolean))].slice(0, 4).map(k => SEG[k]);
  if (como_seguir.length < 3) como_seguir.push("Grabala con la grabadora MIDI y escuchala al día siguiente: anotá qué cambiarías.", "Escribile una letra o un título que diga lo mismo que la música.");
  const ejercicio = `Tocá ${secs[0].n} a ${Math.round(tempo * 0.75)} pulsos por minuto, primero sólo los acordes${op.inst === "guitarra" ? " con el ritmo indicado" : ""}, después cantando la melodía, y por último con melodía y acompañamiento juntos.`;

  return {
    titulo: elegir(titulos), idea, tonalidad: nombreTon, compas, tempo,
    secciones: secs.map((s, k) => ({ nombre: s.n, acordes: s.ac.map(c => nombreAc(s.tr ? { ...c, r: c.r + s.tr, bajo: c.bajo !== undefined ? c.bajo + s.tr : undefined } : c)).join(" "), melodia: s.melodia, dinamica: s.dinTexto, din: s.din, como_tocarla: comoTocar(s, k) })),
    recursos: usados, como_seguir, ejercicio, local: true, caracter, estilo,
  };
}
