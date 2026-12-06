// =====================================================================
//  Grabadora MIDI: graba lo que tocás en el teclado y lo baja como .mid
//  (para FL Studio, Ableton, Reaper…). También baja la pieza abierta en Partituras.
//  Las tomas quedan en este dispositivo (localStorage), las últimas 12.
// =====================================================================
const CLAVE_TOMAS = "estudio-musical-tomas";
const GRAB = {
  on: false, t0: 0, ev: [], conMetro: true, timer: null,
  tomas: (() => { try { return JSON.parse(localStorage.getItem(CLAVE_TOMAS)) || []; } catch (e) { return []; } })(),
  bpm: (() => { try { return JSON.parse(localStorage.getItem(CLAVE_AUD))?.bpmGrab || 100; } catch (e) { return 100; } })(),
};
const guardarTomas = () => { try { localStorage.setItem(CLAVE_TOMAS, JSON.stringify(GRAB.tomas.slice(0, 12))); } catch (e) { toast("No hay lugar para guardar más tomas: borrá alguna"); } };

// ---------- Archivo MIDI estándar (tipo 1, 480 pulsos por negra) ----------
// pistas: [{ nombre, notas: [{ t, d, midi, vel }], pedal: [{ t, on }] }] con tiempos en segundos
function archivoMIDI(pistas, bpm = 120, titulo = "") {
  const PPQ = 480, tick = s => Math.max(0, Math.round(s * bpm / 60 * PPQ));
  const vlq = n => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
  const texto = (tipo, s) => { const b = [...new TextEncoder().encode(s)]; return [0xff, tipo, ...vlq(b.length), ...b]; };
  const pista = evs => { // evs: [tick, orden, bytes]
    evs.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const out = []; let ult = 0;
    for (const [t, , b] of evs) { out.push(...vlq(t - ult), ...b); ult = t; }
    out.push(0, 0xff, 0x2f, 0);
    return [0x4d, 0x54, 0x72, 0x6b, ...[24, 16, 8, 0].map(s => (out.length >> s) & 0xff), ...out];
  };
  const us = Math.round(60e6 / bpm);
  const cabeza = [[0, 0, texto(3, titulo || "Estudio Musical")], [0, 0, [0xff, 0x51, 3, (us >> 16) & 0xff, (us >> 8) & 0xff, us & 0xff]], [0, 0, [0xff, 0x58, 4, 4, 2, 24, 8]]];
  const datos = pistas.map((p, i) => {
    const ch = i % 16, evs = [[0, 0, texto(3, p.nombre)]];
    p.notas.forEach(n => {
      const a = tick(n.t), b = Math.max(a + 1, tick(n.t + n.d)), v = Math.max(1, Math.min(127, Math.round((n.vel ?? 0.7) * 127)));
      evs.push([a, 2, [0x90 | ch, n.midi, v]], [b, 1, [0x80 | ch, n.midi, 0]]);
    });
    (p.pedal || []).forEach(e => evs.push([tick(e.t), e.on ? 3 : 0, [0xb0 | ch, 64, e.on ? 127 : 0]]));
    return pista(evs);
  });
  const h = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, datos.length + 1, PPQ >> 8, PPQ & 0xff];
  return new Uint8Array([...h, ...pista(cabeza), ...datos.flat()]);
}
const nombreArchivo = s => (s || "toma").replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, " ").trim().slice(0, 60) || "toma";
function bajarMIDI(bytes, nombre) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "audio/midi" }));
  const a = document.createElement("a"); a.href = url; a.download = `${nombreArchivo(nombre)}.mid`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// Arrastrar el archivo fuera del navegador (Chrome y Edge): al escritorio, a una carpeta o a la DAW
function arrastrableMIDI(el, bytes, nombre) {
  el.draggable = true;
  el.ondragstart = e => {
    let bin = ""; bytes.forEach(b => bin += String.fromCharCode(b));
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("DownloadURL", `audio/midi:${nombreArchivo(nombre)}.mid:data:audio/midi;base64,${btoa(bin)}`);
  };
}

// ---------- Toma → pistas ----------
const pistasDeToma = tm => [{ nombre: tm.nombre, notas: tm.notas, pedal: tm.pedal }];
const bytesToma = tm => archivoMIDI(pistasDeToma(tm), tm.bpm, tm.nombre);
function pistasDePieza(pz) {
  const manos = [...new Set(pz.notas.map(n => n.mano || "R"))];
  const nom = { R: "Mano derecha", L: "Mano izquierda" };
  return manos.map(m => ({ nombre: nom[m] || "Piano", notas: pz.notas.filter(n => (n.mano || "R") === m) }));
}
function bajarPieza() {
  const pz = P.pieza; if (!pz) return;
  bajarMIDI(archivoMIDI(pistasDePieza(pz), pz.bpm || 120, pz.titulo), pz.titulo);
}

// ---------- Grabar ----------
// Tiempo (en segundos de audio) en que se tocó, descontando el delay medido del teclado
const tiempoToque = ts => Sonido.tiempoEn(ts ?? performance.now()) - latenciaMidi() / 1000;
MIDI_IN.oyentes.add((tipo, midi, vel, ts) => {
  if (!GRAB.on || (tipo !== "on" && tipo !== "off")) return;
  GRAB.ev.push({ tipo, midi, vel, t: tiempoToque(ts) });
  pintarGrabando();
});
MIDI_IN.oyentesPedal.add(abajo => { if (GRAB.on) GRAB.ev.push({ tipo: "pedal", on: abajo, t: tiempoToque() }); });

function empezarGrabacion() {
  Sonido.ac(); GRAB.ev = []; GRAB.on = true;
  if (GRAB.conMetro) { GRAB.t0 = Sonido.ac().currentTime + 0.05; Sonido.metroStart(GRAB.bpm); } else GRAB.t0 = null;
  clearInterval(GRAB.timer); GRAB.timer = setInterval(pintarGrabando, 250);
}
function terminarGrabacion() {
  GRAB.on = false; clearInterval(GRAB.timer); if (GRAB.conMetro) Sonido.metroStop();
  const ev = GRAB.ev; const fin = tiempoToque();
  if (!ev.some(e => e.tipo === "on")) return toast("No llegó ninguna nota: conectá el teclado y tocá");
  // Sin metrónomo, el archivo empieza en la primera nota. Con metrónomo, en el primer clic (así cae justo en la grilla de la DAW)
  const t0 = GRAB.t0 ?? ev.find(e => e.tipo === "on").t;
  const abiertas = new Map(), notas = [], pedal = [];
  for (const e of ev) {
    const t = Math.max(0, e.t - t0);
    if (e.tipo === "on") { if (abiertas.has(e.midi)) { const n = abiertas.get(e.midi); n.d = Math.max(0.02, t - n.t); } const n = { t, d: 0, midi: e.midi, vel: +e.vel.toFixed(3) }; notas.push(n); abiertas.set(e.midi, n); }
    else if (e.tipo === "off") { const n = abiertas.get(e.midi); if (n) { n.d = Math.max(0.02, t - n.t); abiertas.delete(e.midi); } }
    else pedal.push({ t, on: e.on });
  }
  abiertas.forEach(n => n.d = Math.max(0.02, fin - t0 - n.t));
  notas.forEach(n => { n.t = +n.t.toFixed(4); n.d = +n.d.toFixed(4); });
  const f = new Date(), hh = `${f.getHours()}`.padStart(2, "0") + "h" + `${f.getMinutes()}`.padStart(2, "0");
  GRAB.tomas.unshift({ id: Date.now(), nombre: `Toma ${f.getDate()}-${f.getMonth() + 1} ${hh}`, bpm: GRAB.bpm, metro: GRAB.conMetro, notas, pedal });
  GRAB.tomas = GRAB.tomas.slice(0, 12); guardarTomas();
}
const durToma = tm => Math.max(0, ...tm.notas.map(n => n.t + n.d));
const mmss = s => `${Math.floor(s / 60)}:${`${Math.round(s % 60)}`.padStart(2, "0")}`;
function pintarGrabando() {
  const el = document.getElementById("grabEstado"); if (!el || !GRAB.on) return;
  const n = GRAB.ev.filter(e => e.tipo === "on").length;
  el.textContent = `Grabando · ${mmss(Math.max(0, tiempoToque() - (GRAB.t0 ?? GRAB.ev[0]?.t ?? tiempoToque())))} · ${n} ${n === 1 ? "nota" : "notas"}`;
}
// Escuchar una toma con el sonido elegido (o en la DAW si está activa)
function escucharToma(tm) {
  const bus = Sonido.nuevoBus(), t0 = Sonido.ac().currentTime + 0.08;
  tm.notas.forEach(n => Sonido.nota(n.midi, t0 + n.t, Math.max(0.08, n.d), 0.1 + 0.32 * n.vel, bus.out));
}
// Abrir la toma en el reproductor de Partituras (cascada, piano roll, repetir compases)
function abrirTomaEnReproductor(tm) {
  const compas = 60 / tm.bpm * 4, dur = durToma(tm), compases = [];
  for (let t = 0; t < dur; t += compas) compases.push(t);
  pPausa();
  P.fuente = null; P.osmd = null; P.pdf = null; P.panel = "roll"; P.pos = 0; P.loop = null; P.pasoIdx = 0;
  P.pieza = armarPieza({ titulo: tm.nombre, tipo: "toma", bpm: tm.bpm, tonalidad: null, compases,
    notas: tm.notas.map(n => ({ ...n, mano: n.midi < 60 ? "L" : "R", compas: Math.floor(n.t / compas) + 1 })),
    nota: "Tu toma grabada. Mano izquierda = notas debajo del Do central." });
  window.scrollTo(0, 0); render();
}

function grabadoraHTML() {
  return `<div class="card grab" id="grabBox">
    <div class="row" style="gap:12px">
      <div class="grow"><h3 style="margin:0">Grabar lo que tocás</h3>
        <div class="small muted">Se baja como archivo .mid para abrir o arrastrar en FL Studio, Ableton o cualquier DAW.</div></div>
      <button class="btn ${GRAB.on ? "danger" : "primary"}" id="grabBtn">${ic(GRAB.on ? "stop" : "grabar", 16)}${GRAB.on ? "Parar" : "Grabar"}</button>
    </div>
    <div class="row small" style="margin-top:12px;gap:16px">
      <label class="row" style="margin:0;gap:6px;color:var(--text)"><input type="checkbox" id="grabMetro" ${GRAB.conMetro ? "checked" : ""} ${GRAB.on ? "disabled" : ""} style="width:auto">Con metrónomo (queda en la grilla de la DAW)</label>
      <label class="row" style="margin:0;gap:6px"><span class="muted">Tempo</span><input type="number" id="grabBpm" min="40" max="240" value="${GRAB.bpm}" ${GRAB.on ? "disabled" : ""} style="width:72px"><span class="muted">BPM</span></label>
      <span class="grow"></span><b id="grabEstado" class="grab-estado">${GRAB.on ? "Grabando…" : ""}</b>
    </div>
    ${GRAB.tomas.length ? `<div class="grab-lista">${GRAB.tomas.map(tm => `<div class="grab-toma" data-toma="${tm.id}">
      <div class="grow"><b>${esc(tm.nombre)}</b><div class="small muted">${mmss(durToma(tm))} · ${tm.notas.length} notas · ${tm.bpm} BPM${tm.metro ? "" : " · sin metrónomo"}</div></div>
      <button class="btn sm ghost" data-acc="oir" title="Escuchar">${ic("play", 16)}</button>
      <button class="btn sm ghost" data-acc="ver" title="Ver en el reproductor">${ic("bocetos", 16)}</button>
      <span class="btn sm grab-arrastre" data-acc="arrastrar" title="Arrastralo a la DAW, al escritorio o a una carpeta">${ic("mano", 16)}Arrastrar</span>
      <button class="btn sm" data-acc="bajar">${ic("bajar", 16)}.mid</button>
      <button class="btn sm ghost" data-acc="borrar" title="Borrar">${ic("basura", 16)}</button>
    </div>`).join("")}</div>` : `<p class="small muted" style="margin:12px 0 0">Tocá Grabar, tocá en tu teclado y después Parar. Las tomas quedan guardadas en este dispositivo.</p>`}
    <p class="small muted" style="margin:12px 0 0">Para grabar directo en la DAW, en Sonido elegí "Mi DAW" y grabá en la pista de tu plugin.</p>
  </div>`;
}
function enlazarGrabadora() {
  const box = document.getElementById("grabBox"); if (!box) return;
  const repintar = () => { box.outerHTML = grabadoraHTML(); enlazarGrabadora(); };
  document.getElementById("grabBtn").onclick = () => {
    if (GRAB.on) terminarGrabacion();
    else { if (MIDI_IN.estado !== "conectado" && !db.ajustes.tecladoPC) conectarMIDI(); empezarGrabacion(); }
    repintar();
  };
  document.getElementById("grabMetro").onchange = e => { GRAB.conMetro = e.target.checked; };
  document.getElementById("grabBpm").onchange = e => { GRAB.bpm = Math.max(40, Math.min(240, +e.target.value || 100)); e.target.value = GRAB.bpm; AUD.bpmGrab = GRAB.bpm; guardarAud(); };
  box.querySelectorAll(".grab-toma").forEach(fila => {
    const tm = GRAB.tomas.find(x => x.id === +fila.dataset.toma); if (!tm) return;
    arrastrableMIDI(fila.querySelector('[data-acc="arrastrar"]'), bytesToma(tm), tm.nombre);
    fila.querySelector('[data-acc="oir"]').onclick = () => escucharToma(tm);
    fila.querySelector('[data-acc="ver"]').onclick = () => abrirTomaEnReproductor(tm);
    fila.querySelector('[data-acc="bajar"]').onclick = () => bajarMIDI(bytesToma(tm), tm.nombre);
    fila.querySelector('[data-acc="arrastrar"]').onclick = () => toast("Mantené apretado y arrastralo a FL Studio, Ableton o al escritorio");
    fila.querySelector('[data-acc="borrar"]').onclick = () => { GRAB.tomas = GRAB.tomas.filter(x => x !== tm); guardarTomas(); repintar(); };
  });
}
