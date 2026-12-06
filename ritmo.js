// =====================================================================
//  Lectura rítmica: ejercicios generados por niveles (2/4, 3/4, 4/4, 6/8),
//  dibujados con OSMD en una línea, para escuchar y tocar encima con puntaje.
// =====================================================================
const DIVR = 12; // divisiones por negra
const NIVELES_RITMO = [
  { n: 1, t: "Negras y blancas", celdas: { q: 6, h: 2 } },
  { n: 2, t: "Corcheas", celdas: { q: 4, h: 1, ee: 5 } },
  { n: 3, t: "Silencios y puntillo largo", celdas: { q: 4, h: 1, ee: 4, rq: 3, "h.": 1 } },
  { n: 4, t: "Semicorcheas", celdas: { q: 3, ee: 3, rq: 1, ssss: 3, ess: 3, sse: 3 } },
  { n: 5, t: "Ligaduras y negra con puntillo", celdas: { q: 3, ee: 3, ssss: 1, "q.e": 4, liga: 3, rq: 1 } },
  { n: 6, t: "Contratiempo", celdas: { q: 3, ee: 3, re: 4, er: 2, "q.e": 2, ssss: 1, rq: 1 } },
  { n: 7, t: "Síncopa", celdas: { q: 2, ee: 3, eqe: 4, ses: 3, re: 2, "q.e": 1, liga: 2 } },
  { n: 8, t: "Corchea con puntillo y tresillos", celdas: { q: 2, ee: 2, "e.s": 3, "se.": 1, tres: 3, ssss: 1, re: 1 } },
  { n: 9, t: "Compás de 6/8", celdas: { "q.": 4, qe: 4, eq: 3, eee: 5, "e.se": 2, ree: 2 }, compuesto: true },
];
// Celdas: lista de figuras {d (en divisiones), r: silencio, liga: ligada a la siguiente, tres: tresillo}
const CELDAS = {
  q: [{ d: 12 }], h: [{ d: 24 }], "h.": [{ d: 36 }], w: [{ d: 48 }], rq: [{ d: 12, r: 1 }],
  ee: [{ d: 6 }, { d: 6 }], ssss: [{ d: 3 }, { d: 3 }, { d: 3 }, { d: 3 }], ess: [{ d: 6 }, { d: 3 }, { d: 3 }], sse: [{ d: 3 }, { d: 3 }, { d: 6 }],
  "q.e": [{ d: 18 }, { d: 6 }], liga: [{ d: 6 }, { d: 6, liga: 1 }, { d: 6 }, { d: 6 }], re: [{ d: 6, r: 1 }, { d: 6 }], er: [{ d: 6 }, { d: 6, r: 1 }],
  eqe: [{ d: 6 }, { d: 12 }, { d: 6 }], ses: [{ d: 3 }, { d: 6 }, { d: 3 }], "e.s": [{ d: 9 }, { d: 3 }], "se.": [{ d: 3 }, { d: 9 }],
  tres: [{ d: 4, tres: 1 }, { d: 4, tres: 1 }, { d: 4, tres: 1 }],
  // 6/8 (pulso = negra con puntillo = 18)
  "q.": [{ d: 18 }], qe: [{ d: 12 }, { d: 6 }], eq: [{ d: 6 }, { d: 12 }], eee: [{ d: 6 }, { d: 6 }, { d: 6 }], "e.se": [{ d: 9 }, { d: 3 }, { d: 6 }], ree: [{ d: 6, r: 1 }, { d: 6 }, { d: 6 }],
};
const largoCelda = k => CELDAS[k].reduce((s, f) => s + f.d, 0);
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function generarRitmo(nivel, compas, num) {
  const N = NIVELES_RITMO[nivel - 1]; const [beats, tipo] = compas.split("/").map(Number);
  const pulso = tipo === 8 ? 18 : 12; const pulsos = tipo === 8 ? beats / 3 : beats; const largo = pulsos * pulso;
  const r = rng(nivel * 100003 + beats * 1009 + tipo * 17 + num * 7919);
  const elegir = opciones => { const tot = opciones.reduce((s, [, w]) => s + w, 0); let x = r() * tot; for (const [k, w] of opciones) { x -= w; if (x <= 0) return k; } return opciones[0][0]; };
  const compases = [];
  for (let c = 0; c < 8; c++) {
    const figs = []; let pos = 0;
    const ultimo = c === 7;
    while (pos < largo) {
      const resto = largo - pos;
      if (ultimo && (resto <= pulso * 2 || (pulsos <= 2 && pos === 0))) { // cierre con nota larga
        figs.push({ d: resto }); pos += resto; break;
      }
      const ops = Object.entries(N.celdas).filter(([k]) => {
        const l = largoCelda(k); if (l > resto) return false;
        if (l === pulso * 2 && pos % (pulso * 2) !== 0 && pulsos !== 3) return false; // celdas de 2 pulsos empiezan en tiempo 1 o 3
        if (l === pulso * 2 && pulsos === 3 && pos !== 0) return false;
        if (l === pulso * 3 && pos !== 0) return false;
        return true;
      });
      const k = ops.length ? elegir(ops) : (N.compuesto ? "q." : "q");
      CELDAS[k].forEach(f => figs.push({ ...f })); pos += largoCelda(k);
    }
    compases.push(figs);
  }
  // no terminar un compás con una ligadura colgando
  compases.forEach(cm => { const u = cm[cm.length - 1]; if (u.liga) delete u.liga; });
  return { nivel, compas, num, pulso, largo, compases, compuesto: !!N.compuesto };
}

// ---------------- MusicXML de una línea ----------------
const TIPO = { 48: ["whole", 0], 36: ["half", 1], 24: ["half", 0], 18: ["quarter", 1], 12: ["quarter", 0], 9: ["eighth", 1], 6: ["eighth", 0], 4: ["eighth", 0], 3: ["16th", 0] };
function xmlRitmo(ej, colores = []) {
  const [beats, tipo] = ej.compas.split("/");
  let idx = 0; let out = "";
  ej.compases.forEach((cm, ci) => {
    // haces por pulso
    let pos = 0; const pulsoDe = []; cm.forEach(f => { pulsoDe.push(Math.floor(pos / ej.pulso)); f._pos = pos; pos += f.d; });
    const beam = cm.map(() => ({}));
    const grupos = {}; cm.forEach((f, i) => { if (!f.r && f.d < 12) (grupos[pulsoDe[i]] ||= []).push(i); });
    Object.values(grupos).forEach(g => {
      // separar en tramos consecutivos (un silencio corta el haz)
      const tramos = []; let cur = [];
      g.forEach(i => { if (cur.length && i !== cur[cur.length - 1] + 1) { tramos.push(cur); cur = []; } cur.push(i); }); if (cur.length) tramos.push(cur);
      tramos.filter(t => t.length > 1).forEach(t => {
        t.forEach((i, j) => beam[i][1] = j === 0 ? "begin" : j === t.length - 1 ? "end" : "continue");
        t.forEach((i, j) => {
          if (cm[i].d !== 3) return;
          const prev = j > 0 && cm[t[j - 1]].d === 3, next = j < t.length - 1 && cm[t[j + 1]].d === 3;
          beam[i][2] = prev && next ? "continue" : prev ? "end" : next ? "begin" : j === 0 ? "forward hook" : "backward hook";
        });
      });
    });
    out += `<measure number="${ci + 1}">`;
    if (ci === 0) out += `<attributes><divisions>${DIVR}</divisions><key><fifths>0</fifths></key><time><beats>${beats}</beats><beat-type>${tipo}</beat-type></time><clef><sign>percussion</sign></clef><staff-details><staff-lines>1</staff-lines></staff-details></attributes>`;
    let tresK = 0;
    cm.forEach((f, i) => {
      const [ty, dot] = TIPO[f.d] || ["quarter", 0];
      const col = colores[idx]; const ligadaDesde = i > 0 && cm[i - 1].liga;
      if (!f.r) idx++;
      out += `<note${col && !f.r ? ` color="${col}"` : ""}>`;
      out += f.r ? `<rest><display-step>B</display-step><display-octave>4</display-octave></rest>` : `<unpitched><display-step>B</display-step><display-octave>4</display-octave></unpitched>`;
      out += `<duration>${f.d}</duration>`;
      if (f.liga) out += `<tie type="start"/>`; if (ligadaDesde) out += `<tie type="stop"/>`;
      out += `<type>${ty}</type>${dot ? "<dot/>" : ""}`;
      if (f.tres) out += `<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>`;
      if (!f.r) out += `<stem>up</stem>`;
      if (beam[i][1]) out += `<beam number="1">${beam[i][1]}</beam>`; if (beam[i][2]) out += `<beam number="2">${beam[i][2]}</beam>`;
      const nots = [];
      if (f.liga) nots.push(`<tied type="start"/>`); if (ligadaDesde) nots.push(`<tied type="stop"/>`);
      if (f.tres) { if (tresK % 3 === 0) nots.push(`<tuplet type="start" bracket="no"/>`); if (tresK % 3 === 2) nots.push(`<tuplet type="stop"/>`); tresK++; }
      if (nots.length) out += `<notations>${nots.join("")}</notations>`;
      out += `</note>`;
    });
    if (ci === 7) out += `<barline location="right"><bar-style>light-heavy</bar-style></barline>`;
    out += `</measure>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name print-object="no">Ritmo</part-name></score-part></part-list><part id="P1">${out}</part></score-partwise>`;
}
// Ataques (en pulsos desde el inicio) de las notas que se tocan (sin silencios ni continuaciones de ligadura)
function ataquesRitmo(ej) {
  const at = []; let t = 0;
  ej.compases.forEach(cm => cm.forEach((f, i) => {
    const prevLiga = i > 0 ? cm[i - 1].liga : false;
    if (!f.r && !prevLiga) at.push({ t: t / ej.pulso, d: f.d / ej.pulso });
    else if (prevLiga && at.length) at[at.length - 1].d += f.d / ej.pulso;
    t += f.d;
  }));
  return at;
}

// ---------------- Estado y vista ----------------
const RT = { ej: null, osmd: null, modo: null, t0: 0, toques: [], res: null, timer: null, raf: null, calib: null };
function estRitmo() { return (db.ritmo ||= { nivel: 1, compas: "2/4", num: 1, bpm: 70, guia: false, metro: true, latencia: 0, mejores: {}, seg: {} }); }
const claveEj = e => `${e.nivel}|${e.compas}|${e.num}`;
function dominioNivel(n) { const m = estRitmo().mejores; return Object.entries(m).filter(([k, v]) => k.startsWith(n + "|") && v >= 85).length; }

function vistaRitmo(v) {
  const R = estRitmo(); const N = NIVELES_RITMO[R.nivel - 1];
  if (N.compuesto) R.compas = "6/8"; else if (R.compas === "6/8") R.compas = "4/4";
  RT.ej = generarRitmo(R.nivel, R.compas, R.num);
  const mejor = R.mejores[claveEj(RT.ej)];
  v.innerHTML = `
  ${cabeceraEntrenar("ritmo")}
  <div class="page-head"><h1>Lectura rítmica</h1><p class="lead">Leé, escuchá y tocá encima. La app compara cada golpe tuyo con la partitura.</p></div>
  <div class="niv-ritmo">${NIVELES_RITMO.map(n => { const d = dominioNivel(n.n); return `<button data-niv="${n.n}" class="${n.n === R.nivel ? "on" : ""}" title="${esc(n.t)}"><b>${n.n}</b><span>${esc(n.t)}</span><i class="dom">${[0, 1, 2].map(k => `<u class="${k < d ? "ok" : ""}"></u>`).join("")}</i></button>`; }).join("")}</div>
  <div class="ritmo-bar">
    ${N.compuesto ? `<span class="chip">6/8</span>` : segHTML("compas", [["2/4", "2/4"], ["3/4", "3/4"], ["4/4", "4/4"]], R.compas)}
    <div class="ej-nav"><button class="btn sm" id="rtAnt" ${R.num <= 1 ? "disabled" : ""} aria-label="Ejercicio anterior">${ic("anterior", 16)}</button><span>Ejercicio <b>${R.num}</b></span><button class="btn sm" id="rtSig" aria-label="Ejercicio siguiente">${ic("siguiente", 16)}</button></div>
    <div class="tempo"><span class="small muted">Tempo${N.compuesto ? " (negra con puntillo)" : ""}</span><input type="range" id="rtBpm" min="40" max="160" value="${R.bpm}"><b id="rtBpmV">${R.bpm}</b></div>
  </div>
  <div class="partitura-ritmo" id="rtScore"><div class="muted small" style="padding:24px">Dibujando…</div></div>
  <div class="ritmo-acciones">
    <button class="btn" id="rtEsc">${ic("play", 16)}Escuchar</button>
    <button class="btn primary" id="rtTocar">${ic("diana", 16)}Tocar encima</button>
    <label class="tgl"><input type="checkbox" id="rtGuia" ${R.guia ? "checked" : ""}> Guía sonora</label>
    <label class="tgl"><input type="checkbox" id="rtMetro" ${R.metro ? "checked" : ""}> Metrónomo</label>
    <span class="grow"></span>
    <span class="small muted">${mejor !== undefined ? `Tu mejor: <b>${mejor}%</b>` : "Sin intentos todavía"} · nivel dominado con 3 ejercicios ≥ 85%</span>
  </div>
  <div class="pad" id="rtPad" tabindex="0"><span id="rtPadTxt">Tocá acá, la barra espaciadora o cualquier tecla de tu teclado MIDI</span><i id="rtPulso"></i></div>
  <div id="rtRes">${RT.res && RT.res.clave === claveEj(RT.ej) ? resultadoHTML(RT.res) : ""}</div>
  <details class="small" style="margin-top:18px"><summary class="muted">Si sentís que la app te marca siempre adelantado o atrasado</summary>
    <p class="muted">Los parlantes Bluetooth y algunos navegadores agregan demora. Calibrá: escuchás 8 clics y tocás junto con cada uno.</p>
    <div class="row"><button class="btn sm" id="rtCal">Calibrar</button><span class="small">Corrección actual: <b>${Math.round(R.latencia)} ms</b></span></div></details>`;
  enlazarPills(v, R, () => { R.num = 1; RT.res = null; guardar(); render(); });
  document.querySelectorAll("[data-niv]").forEach(b => b.onclick = () => { pararRitmo(); R.nivel = +b.dataset.niv; R.num = 1; RT.res = null; guardar(); render(); });
  $("#rtAnt").onclick = () => { pararRitmo(); R.num = Math.max(1, R.num - 1); RT.res = null; guardar(); render(); };
  $("#rtSig").onclick = () => { pararRitmo(); R.num++; RT.res = null; guardar(); render(); };
  $("#rtBpm").oninput = ev => { R.bpm = +ev.target.value; $("#rtBpmV").textContent = R.bpm; };
  $("#rtBpm").onchange = guardar;
  $("#rtGuia").onchange = ev => { R.guia = ev.target.checked; guardar(); };
  $("#rtMetro").onchange = ev => { R.metro = ev.target.checked; guardar(); };
  $("#rtEsc").onclick = () => RT.modo ? pararRitmo() : empezarRitmo("escuchar");
  $("#rtTocar").onclick = () => RT.modo ? pararRitmo() : empezarRitmo("tocar");
  $("#rtCal").onclick = calibrar;
  $("#rtPad").onpointerdown = ev => { ev.preventDefault(); toque(); };
  { const tira = v.querySelector(".niv-ritmo"), on = tira?.querySelector(".on"); if (on && on.offsetLeft + on.offsetWidth > tira.clientWidth) tira.scrollLeft = on.offsetLeft - tira.clientWidth / 2 + on.offsetWidth / 2; }
  dibujarRitmo();
}
async function dibujarRitmo(colores = []) {
  const cont = document.getElementById("rtScore"); if (!cont || !RT.ej) return;
  await cargarOSMD();
  const O = window.opensheetmusicdisplay;
  cont.innerHTML = "";
  const osmd = new O.OpenSheetMusicDisplay(cont, { autoResize: false, backend: "svg", drawTitle: false, drawPartNames: false, drawMeasureNumbers: true, drawMeasureNumbersOnlyAtSystemStart: true, autoBeam: false, drawingParameters: "compacttight" });
  await osmd.load(xmlRitmo(RT.ej, colores));
  osmd.zoom = cont.clientWidth < 600 ? 0.75 : 1.0;
  osmd.render(); RT.osmd = osmd;
  if (RT.res && RT.res.clave === claveEj(RT.ej)) pintarNotas(RT.res.marcas);
}
function notasGraficas() {
  const out = []; if (!RT.osmd) return out;
  for (const ml of RT.osmd.GraphicSheet.MeasureList) for (const gm of ml) for (const se of gm.staffEntries) for (const gve of se.graphicalVoiceEntries) for (const n of gve.notes) {
    if (n.sourceNote.isRest()) continue;
    if (n.sourceNote.NoteTie && n.sourceNote.NoteTie.StartNote !== n.sourceNote) continue;
    out.push(n);
  }
  return out;
}
function pintarNotas(marcas) {
  const ns = notasGraficas();
  ns.forEach((n, i) => { const g = n.getSVGGElement?.(); const c = marcas[i]; if (!g || !c) return; g.querySelectorAll("path").forEach(p => { p.setAttribute("fill", c); p.setAttribute("stroke", c); }); });
}
function iluminarNota(i) {
  const ns = notasGraficas();
  ns.forEach((n, k) => { const g = n.getSVGGElement?.(); if (g) g.classList.toggle("vf-actual", k === i); });
}

// ---------------- Reproducir y tocar ----------------
function tiempoAudioAhora() {
  const c = Sonido.ac();
  if (c.getOutputTimestamp) { const ts = c.getOutputTimestamp(); if (ts.contextTime) return ts.contextTime + (performance.now() - ts.performanceTime) / 1000; }
  return c.currentTime;
}
function empezarRitmo(modo) {
  const R = estRitmo(); const ej = RT.ej; const c = Sonido.ac();
  const spb = 60 / R.bpm; const pulsosCompas = ej.largo / ej.pulso;
  const bus = Sonido.nuevoBus(); RT.bus = bus;
  const t0 = c.currentTime + 0.15 + pulsosCompas * spb; // un compás de cuenta
  const at = ataquesRitmo(ej); const total = 8 * pulsosCompas;
  for (let b = -pulsosCompas; b < total; b++) if (b < 0 || R.metro || modo === "escuchar") Sonido.click(t0 + b * spb, ((b % pulsosCompas) + pulsosCompas) % pulsosCompas === 0, bus.out, b < 0 ? 0.25 : 0.12);
  if (modo === "escuchar" || R.guia) at.forEach(a => Sonido.golpe(t0 + a.t * spb, a.d * spb, bus.out, modo === "escuchar" ? 0.55 : 0.2));
  RT.modo = modo; RT.t0 = t0; RT.spb = spb; RT.at = at; RT.toques = []; RT.fin = t0 + total * spb;
  const pad = $("#rtPad"); pad?.classList.add("activo"); pad?.focus({ preventScroll: true });
  $("#rtPadTxt").textContent = modo === "tocar" ? "Cuenta de un compás… y tocá" : "Escuchando";
  actualizarBotonesRitmo();
  const tick = () => {
    const ahora = c.currentTime; if (!RT.modo) return;
    const b = (ahora - t0) / spb; const pul = $("#rtPulso");
    if (pul) { const fr = b - Math.floor(b); pul.style.opacity = fr < 0.15 ? 1 - fr / 0.15 : 0; }
    if (b >= 0) { let i = -1; at.forEach((a, k) => { if (a.t <= b + 0.02) i = k; }); iluminarNota(i); }
    if (ahora > RT.fin + 0.4) { terminarRitmo(); return; }
    RT.raf = requestAnimationFrame(tick);
  };
  RT.raf = requestAnimationFrame(tick);
}
function actualizarBotonesRitmo() {
  const e = $("#rtEsc"), t = $("#rtTocar"); if (!e || !t) return;
  e.innerHTML = RT.modo === "escuchar" ? `${ic("stop", 16)}Parar` : `${ic("play", 16)}Escuchar`;
  t.innerHTML = RT.modo === "tocar" ? `${ic("stop", 16)}Parar` : `${ic("diana", 16)}Tocar encima`;
  e.disabled = RT.modo === "tocar"; t.disabled = RT.modo === "escuchar";
}
function pararRitmo() {
  cancelAnimationFrame(RT.raf); RT.bus?.stop(); RT.modo = null; iluminarNota(-1);
  $("#rtPad")?.classList.remove("activo"); const tx = $("#rtPadTxt"); if (tx) tx.textContent = "Tocá acá, la barra espaciadora o cualquier tecla de tu teclado MIDI";
  actualizarBotonesRitmo();
}
function toque(ts) { // ts: momento exacto de la tecla MIDI (performance.now)
  if (RT.calib) return toqueCalib(ts);
  if (RT.modo !== "tocar") return;
  const R = estRitmo(); const t = ts !== undefined ? Sonido.tiempoEn(ts) - (Sonido.ac().outputLatency || 0) - latenciaMidi() / 1000
    : tiempoAudioAhora() - (Sonido.ac().outputLatency || 0) - R.latencia / 1000;
  RT.toques.push(t);
  const pad = $("#rtPad"); pad?.classList.remove("golpe"); void pad?.offsetWidth; pad?.classList.add("golpe");
  if (R.guia === false) Sonido.golpe(Sonido.ac().currentTime, 0.08, null, 0.25, true);
}
function terminarRitmo() {
  const modo = RT.modo; pararRitmo();
  if (modo !== "tocar") return;
  const R = estRitmo(); const res = puntuar(RT.at, RT.toques, RT.t0, RT.spb); res.clave = claveEj(RT.ej); RT.res = res;
  const k = res.clave; const antes = R.mejores[k];
  R.mejores[k] = Math.max(antes ?? 0, res.pct);
  const seg = Math.round((RT.fin - RT.t0) + 2); R.seg[hoyISO()] = (R.seg[hoyISO()] || 0) + seg;
  registrarMinutosRitmo();
  if (res.pct >= 85 && (antes ?? 0) < 85) { sumarPunto("teoria"); toast("Ejercicio superado"); }
  guardar(); $("#rtRes").innerHTML = resultadoHTML(res); pintarNotas(res.marcas);
}
function registrarMinutosRitmo() {
  const R = estRitmo(); const min = Math.floor((R.seg[hoyISO()] || 0) / 60); if (!min) return;
  let s = db.sesiones.find(x => x.usuarioId === db.usuarioActual && x.fecha === hoyISO() && x.tipo === "ritmo");
  if (!s) { s = { id: uid(), usuarioId: db.usuarioActual, fecha: hoyISO(), minutos: 0, bloques: [{ area: "teoria", nivel: miProgreso().teoria.nivel, titulo: "Lectura rítmica", minutos: 0, completado: true }], notas: "", animo: null, tipo: "ritmo" }; db.sesiones.push(s); }
  s.minutos = min; s.bloques[0].minutos = min;
}
function puntuar(at, toques, t0, spb) {
  const usados = new Set(); const marcas = []; let justas = 0, cerca = 0, lejos = 0, faltan = 0; const desv = [];
  const corta = Math.min(...at.map(a => a.d)) * spb;
  const ventana = Math.max(0.09, Math.min(0.18, corta * 0.55));
  at.forEach(a => {
    const te = t0 + a.t * spb; let mejor = -1, md = 1e9;
    toques.forEach((t, j) => { if (usados.has(j)) return; const d = Math.abs(t - te); if (d < md) { md = d; mejor = j; } });
    if (mejor >= 0 && md <= ventana) {
      usados.add(mejor); const d = toques[mejor] - te; desv.push(d);
      if (md <= 0.045) { justas++; marcas.push("#2f9e6b"); } else if (md <= 0.09) { cerca++; marcas.push("#e08a2e"); } else { lejos++; marcas.push("#e0a95e"); }
    } else { faltan++; marcas.push("#d9534f"); }
  });
  const extra = toques.filter((t, j) => !usados.has(j) && t > t0 - spb * 0.5 && t < t0 + (at[at.length - 1].t + at[at.length - 1].d) * spb).length;
  const n = at.length;
  const pct = Math.max(0, Math.round(100 * (justas + cerca * 0.75 + lejos * 0.4 - extra * 0.5) / n));
  const media = desv.length ? desv.reduce((s, x) => s + x, 0) / desv.length : 0;
  return { pct, justas, cerca, lejos, faltan, extra, media: Math.round(media * 1000), marcas, n };
}
function resultadoHTML(r) {
  const tend = Math.abs(r.media) < 15 ? "Vas bien centrado con el pulso." : r.media < 0 ? `Tendés a adelantarte unos ${-r.media} ms.` : `Tendés a atrasarte unos ${r.media} ms.`;
  return `<div class="res-ritmo ${r.pct >= 85 ? "ok" : ""}">
    <div class="res-pct"><b>${r.pct}%</b><span>${r.pct >= 85 ? "Superado" : r.pct >= 60 ? "Casi" : "A repetir más lento"}</span></div>
    <div class="res-det">
      <span><i style="background:#2f9e6b"></i>${r.justas} justas</span>
      <span><i style="background:#e08a2e"></i>${r.cerca + r.lejos} un poco corridas</span>
      <span><i style="background:#d9534f"></i>${r.faltan} faltaron</span>
      <span><i style="background:#8b9098"></i>${r.extra} de más</span>
      <div class="small muted" style="width:100%">${tend}${r.pct < 85 ? " Probá bajar el tempo 10 puntos." : ""}</div>
    </div></div>`;
}
// Teclas: barra espaciadora o cualquier letra mientras se toca
document.addEventListener("keydown", ev => {
  if (tab !== "ritmo" || ev.repeat || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
  if (!RT.modo && !RT.calib) return;
  if (ev.key === " " || /^[a-zñ0-9]$/i.test(ev.key) || ev.key === "Enter") { ev.preventDefault(); toque(); }
});
if (typeof MIDI_IN !== "undefined") MIDI_IN.oyentes.add((tipo, m, v, ts) => { if (tipo === "on" && tab === "ritmo") toque(ts); });

// ---------------- Calibración de latencia ----------------
function calibrar() {
  const c = Sonido.ac(); const spb = 0.6; const t0 = c.currentTime + 1.2; const bus = Sonido.nuevoBus();
  for (let i = 0; i < 12; i++) Sonido.click(t0 + i * spb, i < 4, bus.out, 0.3);
  RT.calib = { t0, spb, toques: [], midi: 0 };
  const tx = $("#rtPadTxt"); if (tx) tx.textContent = "Calibrando: escuchá 4 clics fuertes y tocá junto con los 8 siguientes";
  $("#rtPad")?.classList.add("activo");
  setTimeout(() => {
    const { toques, midi } = RT.calib; RT.calib = null; $("#rtPad")?.classList.remove("activo");
    const med = medirDesfase(toques, t0, spb);
    if (med === null) { toast("No llegué a medir: probá de nuevo tocando junto con cada clic"); return render(); }
    estRitmo().latencia = Math.round(med * 1000);
    if (midi > toques.length / 2) { AUD.latenciaMidi = estRitmo().latencia; guardarAud(); } // calibró con el teclado MIDI
    guardar(); toast(`Listo: corrección de ${estRitmo().latencia} ms`); render();
  }, (1.2 + 12 * spb + 0.6) * 1000);
}
function toqueCalib(ts) { if (ts !== undefined) RT.calib.midi++; RT.calib.toques.push((ts !== undefined ? Sonido.tiempoEn(ts) : tiempoAudioAhora()) - (Sonido.ac().outputLatency || 0)); const pad = $("#rtPad"); pad?.classList.remove("golpe"); void pad?.offsetWidth; pad?.classList.add("golpe"); }
