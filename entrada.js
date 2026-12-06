// =====================================================================
//  Entrada MIDI: reconoce teclados MIDI (USB o Bluetooth) con Web MIDI.
//  Funciona en Chrome y Edge (compu y Android). Safari/iPhone no lo soporta.
// =====================================================================
const MIDI_IN = {
  acceso: null, estado: "apagado", // apagado | pidiendo | conectado | sin-dispositivo | no-soportado | denegado
  nombre: "", activas: new Map(), // midi -> { vel, t }
  sonidos: new Map(), pedal: false, soltadasConPedal: new Set(),
  oyentes: new Set(),
  get sonido() { return fuenteSonido() === "app"; },
};
// Qué suena en la compu al tocar: "app" (piano de la app), "instrumento" (audio del piano) o "nada"
// Ajustes de audio de ESTE dispositivo (no viajan con la cuenta: cada compu tiene su placa y su teclado)
const CLAVE_AUD = "estudio-musical-audio";
const AUD = (() => { try { return JSON.parse(localStorage.getItem(CLAVE_AUD)) || {}; } catch (e) { return {}; } })();
const guardarAud = () => { try { localStorage.setItem(CLAVE_AUD, JSON.stringify(AUD)); } catch (e) {} };
const fuenteSonido = () => AUD.midiFuente || (db.ajustes.midiSonido === false ? "nada" : "app");
// Corrección del teclado MIDI en ms (se mide con "Calibrar"); si no hay, usa la de Ritmo
const latenciaMidi = () => AUD.latenciaMidi ?? (db.ritmo?.latencia || 0);
const midiSoportado = () => typeof navigator !== "undefined" && !!navigator.requestMIDIAccess;

async function conectarMIDI(silencioso = false) {
  if (!midiSoportado()) { MIDI_IN.estado = "no-soportado"; avisarMIDI(); return; }
  MIDI_IN.estado = "pidiendo"; avisarMIDI();
  try {
    MIDI_IN.acceso = await navigator.requestMIDIAccess({ sysex: false });
    MIDI_IN.acceso.onstatechange = () => { enlazarEntradas(); };
    enlazarEntradas();
    db.ajustes.midiRecordar = true; guardar();
  } catch (e) {
    MIDI_IN.estado = "denegado"; avisarMIDI();
    if (!silencioso) toast("El navegador no dio permiso para MIDI");
  }
}
function enlazarEntradas() {
  const ins = [...MIDI_IN.acceso.inputs.values()].filter(i => i.state !== "disconnected");
  ins.forEach(i => i.onmidimessage = mensajeMIDI);
  const antes = MIDI_IN.estado;
  MIDI_IN.estado = ins.length ? "conectado" : "sin-dispositivo";
  MIDI_IN.nombre = ins.map(i => i.name).join(", ");
  if (antes !== MIDI_IN.estado && MIDI_IN.estado === "conectado") toast(`Teclado conectado: ${MIDI_IN.nombre}`);
  avisarMIDI();
}
function mensajeMIDI(e) {
  const [st, d1, d2] = e.data; const tipo = st & 0xf0;
  if (tipo === 0x90 && d2 > 0) notaEntra(d1, d2 / 127, e.timeStamp || performance.now());
  else if (tipo === 0x80 || (tipo === 0x90 && d2 === 0)) notaSale(d1);
  else if (tipo === 0xb0 && d1 === 64) pedal(d2 >= 64);
}
function notaEntra(midi, vel, ts = performance.now()) {
  Sonido.ac();
  if (MIDI_IN.sonidos.has(midi)) Sonido.notaOff(MIDI_IN.sonidos.get(midi));
  if (MIDI_IN.sonido) MIDI_IN.sonidos.set(midi, Sonido.notaOn(midi, vel));
  MIDI_IN.soltadasConPedal.delete(midi);
  MIDI_IN.activas.set(midi, { vel, t: ts });
  MIDI_IN.oyentes.forEach(f => f("on", midi, vel, ts));
}
function notaSale(midi) {
  MIDI_IN.activas.delete(midi);
  if (MIDI_IN.pedal) MIDI_IN.soltadasConPedal.add(midi);
  else { Sonido.notaOff(MIDI_IN.sonidos.get(midi)); MIDI_IN.sonidos.delete(midi); }
  MIDI_IN.oyentes.forEach(f => f("off", midi));
}
function pedal(abajo) {
  MIDI_IN.pedal = abajo;
  if (!abajo) { MIDI_IN.soltadasConPedal.forEach(m => { Sonido.notaOff(MIDI_IN.sonidos.get(m)); MIDI_IN.sonidos.delete(m); }); MIDI_IN.soltadasConPedal.clear(); }
}
// Teclado de la compu como teclado MIDI de emergencia (A W S E D F T G Y H U J K = Do a Do)
const TECLAS_PC = "awsedftgyhujk";
let octavaPC = 60;
document.addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
  if (!db.ajustes.tecladoPC || tab !== "partituras") return;
  const i = TECLAS_PC.indexOf(e.key.toLowerCase());
  if (e.key === "z") { octavaPC = Math.max(24, octavaPC - 12); return; }
  if (e.key === "x") { octavaPC = Math.min(96, octavaPC + 12); return; }
  if (i >= 0) { e.preventDefault(); notaEntra(octavaPC + i, 0.7); }
});
document.addEventListener("keyup", e => {
  if (!db.ajustes.tecladoPC) return;
  const i = TECLAS_PC.indexOf(e.key.toLowerCase());
  if (i >= 0) notaSale(octavaPC + i);
});

function avisarMIDI() {
  const el = document.getElementById("midiChip"); if (!el) return;
  const txt = { apagado: "Conectar teclado MIDI", pidiendo: "Pidiendo permiso…", conectado: MIDI_IN.nombre || "Teclado MIDI",
    "sin-dispositivo": "Enchufá tu teclado MIDI", "no-soportado": "MIDI no disponible en este navegador", denegado: "Permiso MIDI denegado" }[MIDI_IN.estado];
  el.innerHTML = `<span class="midi-dot ${MIDI_IN.estado}"></span>${esc(txt)}`;
  el.title = MIDI_IN.estado === "no-soportado" ? "Usá Chrome o Edge en la compu o en Android" : "";
  document.querySelectorAll("[data-midi-estado]").forEach(x => x.dataset.midiEstado = MIDI_IN.estado);
}
// Si ya dio permiso antes, reconecta solo al abrir la app (se llama desde app.js)
function reconectarMIDI() {
  Sonido.setVolVivo(AUD.volPiano ?? 1);
  if (fuenteSonido() === "instrumento") navigator.permissions?.query({ name: "microphone" }).then(p => { if (p.state === "granted") prenderMonitor(true); }).catch(() => {});
  if (!db.ajustes?.midiRecordar || !midiSoportado()) return;
  navigator.permissions?.query({ name: "midi" }).then(p => { if (p.state === "granted") conectarMIDI(true); }).catch(() => {});
}

// ---------------- Sonido del teclado: qué suena, volumen y delay ----------------
const SON = { panel: false, entradas: [], calTxt: "", error: "" };
async function prenderMonitor(silencioso = false) {
  try {
    const m = await Sonido.monitor(AUD.entradaAudio, AUD.volEntrada ?? 1);
    SON.error = "";
    if (m.id && m.id !== AUD.entradaAudio) { AUD.entradaAudio = m.id; guardarAud(); }
    // El navegador deja sonar el audio recién después de un clic o una tecla
    if (Sonido.ac().state !== "running") ["pointerdown", "keydown"].forEach(ev => document.addEventListener(ev, () => Sonido.ac(), { once: true }));
    await listarEntradas();
    return m;
  } catch (e) {
    SON.error = e.name === "NotAllowedError" ? "El navegador no dio permiso para la entrada de audio." : e.name === "OverconstrainedError" || e.name === "NotFoundError" ? "No encontré esa entrada de audio. Elegí otra." : "No pude abrir la entrada de audio.";
    if (e.name === "OverconstrainedError" || e.name === "NotFoundError") { AUD.entradaAudio = ""; guardarAud(); }
    if (!silencioso) toast(SON.error);
    return null;
  }
}
async function listarEntradas() {
  try { SON.entradas = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === "audioinput" && d.deviceId !== "communications"); } catch (e) { SON.entradas = []; }
}
const pareceMic = n => /micr[oó]fono|microphone|\bmic\b|webcam|headset|auricular/i.test(n || "");

function sonidoTecladoHTML() {
  if (!SON.panel) return "";
  const f = fuenteSonido(), m = Sonido.monitorActivo, lat = Sonido.latenciaSalida();
  const vol = f === "instrumento" ? AUD.volEntrada ?? 1 : AUD.volPiano ?? 1;
  const nombre = m?.nombre || "";
  return `<div class="card son-panel" id="sonPanel">
    <div class="son-fila">
      <div class="grow"><b>Qué suena en la compu</b><div class="small muted">Bajá el volumen del piano y escuchalo por la compu o los auriculares.</div></div>
      <div class="pills" id="sonFuente">${[["app", "Piano de la app"], ["instrumento", "Audio del piano"], ["nada", "Nada"]].map(([k, t]) => `<button data-f="${k}" class="${f === k ? "on" : ""}">${t}</button>`).join("")}</div>
    </div>
    ${f === "instrumento" ? `<div class="son-fila">
      <label class="son-campo grow"><span class="small muted">Entrada de audio</span>
        <select id="sonEntrada">${SON.entradas.length ? SON.entradas.map(d => `<option value="${esc(d.deviceId)}" ${d.deviceId === (m?.id || AUD.entradaAudio) ? "selected" : ""}>${esc(d.label || "Entrada de audio")}</option>`).join("") : `<option value="">${m ? esc(nombre || "Entrada predeterminada") : "Tocá Activar para ver las entradas"}</option>`}</select></label>
      ${m ? `<div class="son-nivel" title="Nivel de la señal"><i id="sonNivel"></i></div>` : `<button class="btn primary sm" id="sonActivar">Activar</button>`}
    </div>
    ${SON.error ? `<p class="small" style="color:var(--bad);margin:8px 0 0">${esc(SON.error)}</p>` : ""}
    ${m && pareceMic(nombre) ? `<p class="small" style="color:var(--bad);margin:8px 0 0">Eso parece un micrófono: usá auriculares para que no se acople.</p>` : ""}
    <p class="small muted" style="margin:8px 0 0">Si el piano va por USB y manda audio, aparece con su nombre. Si no aparece, usá un cable de la salida de auriculares (o Line Out) del piano a la entrada de línea de la compu o de tu placa.</p>` : ""}
    ${f !== "nada" ? `<div class="son-fila"><span class="small muted" style="width:64px">Volumen</span><input type="range" id="sonVol" min="0" max="150" step="5" value="${Math.round(vol * 100)}" class="grow"><b class="small" id="sonVolV" style="width:44px;text-align:right">${Math.round(vol * 100)}%</b></div>` : ""}
    <div class="son-fila son-lat">
      <div class="grow"><b>Delay</b><div class="small muted">Salida de audio: ${lat === null ? "se mide al sonar" : `${lat} ms`} · Corrección del teclado: ${latenciaMidi()} ms</div></div>
      <label class="row small" style="margin:0;gap:6px"><input type="checkbox" id="sonBaja" ${AUD.bajaLatencia !== false ? "checked" : ""} style="width:auto">Baja latencia</label>
      <button class="btn sm" id="sonCal">${ic("metronomo", 16)}Calibrar</button>
    </div>
    <div class="small muted" id="sonCalTxt">${esc(SON.calTxt || "Calibrar: escuchá 4 clics y tocá cualquier tecla junto con los 8 siguientes. La app descuenta ese delay al medir tus tiempos.")}</div>
  </div>`;
}
function enlazarSonidoTeclado(repintar) {
  const box = document.getElementById("sonPanel"); if (!box) return;
  box.querySelectorAll("#sonFuente button").forEach(b => b.onclick = async () => {
    AUD.midiFuente = b.dataset.f; guardarAud();
    if (b.dataset.f === "instrumento") await prenderMonitor(); else Sonido.monitorOff();
    repintar();
  });
  const sel = document.getElementById("sonEntrada");
  if (sel) sel.onchange = async () => { AUD.entradaAudio = sel.value; guardarAud(); await prenderMonitor(); repintar(); };
  const act = document.getElementById("sonActivar");
  if (act) act.onclick = async () => { await prenderMonitor(); repintar(); };
  const vol = document.getElementById("sonVol");
  if (vol) vol.oninput = () => {
    const v = +vol.value / 100; document.getElementById("sonVolV").textContent = `${vol.value}%`;
    if (fuenteSonido() === "instrumento") { AUD.volEntrada = v; Sonido.monitorVol(v); } else { AUD.volPiano = v; Sonido.setVolVivo(v); }
  };
  if (vol) vol.onchange = () => guardarAud();
  document.getElementById("sonBaja").onchange = async e => {
    AUD.bajaLatencia = e.target.checked; guardarAud();
    const conMonitor = !!Sonido.monitorActivo; Sonido.monitorOff(); await Sonido.reiniciar(); Sonido.ac(); Sonido.setVolVivo(AUD.volPiano ?? 1);
    if (conMonitor) await prenderMonitor(true);
    repintar();
  };
  document.getElementById("sonCal").onclick = () => {
    if (MIDI_IN.estado !== "conectado") return toast("Conectá el teclado MIDI para calibrar");
    SON.calTxt = "Calibrando: escuchá 4 clics fuertes y tocá junto con los 8 siguientes…"; document.getElementById("sonCalTxt").textContent = SON.calTxt;
    calibrarMIDI(ms => { SON.calTxt = ms === null ? "No llegué a medir: probá de nuevo tocando junto con cada clic." : `Listo: el teclado llega con ${ms} ms de delay y la app ya lo descuenta.`; repintar(); });
  };
  // Medidor de nivel de la entrada
  const nivel = () => { const i = document.getElementById("sonNivel"); if (!i) return; i.style.width = `${Math.min(100, Math.round(Math.sqrt(Sonido.monitorNivel()) * 100))}%`; requestAnimationFrame(nivel); };
  requestAnimationFrame(nivel);
}
// Desfase típico entre los clics y los toques (mediana), en segundos; null si no alcanzan
function medirDesfase(toques, t0, spb, desde = 4, hasta = 12) {
  const d = toques.map(t => { const k = Math.round((t - t0) / spb); return k >= desde && k < hasta ? t - (t0 + k * spb) : null; }).filter(x => x !== null && Math.abs(x) < 0.25);
  if (d.length < 5) return null;
  d.sort((a, b) => a - b); return d[Math.floor(d.length / 2)];
}
function calibrarMIDI(alTerminar) {
  const c = Sonido.ac(); const spb = 0.6; const t0 = c.currentTime + 1.2; const bus = Sonido.nuevoBus();
  for (let i = 0; i < 12; i++) Sonido.click(t0 + i * spb, i < 4, bus.out, 0.3);
  const toques = []; const oy = (tipo, m, v, ts) => { if (tipo === "on") toques.push(Sonido.tiempoEn(ts) - (c.outputLatency || 0)); };
  MIDI_IN.oyentes.add(oy);
  setTimeout(() => {
    MIDI_IN.oyentes.delete(oy);
    const med = medirDesfase(toques, t0, spb);
    if (med === null) return alTerminar(null);
    AUD.latenciaMidi = Math.round(med * 1000); guardarAud(); alTerminar(AUD.latenciaMidi);
  }, (1.2 + 12 * spb + 0.6) * 1000);
}
