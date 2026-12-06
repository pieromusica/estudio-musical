// =====================================================================
//  Entrada MIDI: reconoce teclados MIDI (USB o Bluetooth) con Web MIDI.
//  Funciona en Chrome y Edge (compu y Android). Safari/iPhone no lo soporta.
// =====================================================================
const MIDI_IN = {
  acceso: null, estado: "apagado", // apagado | pidiendo | conectado | sin-dispositivo | no-soportado | denegado
  nombre: "", activas: new Map(), // midi -> { vel, t }
  sonidos: new Map(), pedal: false, soltadasConPedal: new Set(),
  oyentes: new Set(),
  get sonido() { return db.ajustes.midiSonido !== false; },
};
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
  if (tipo === 0x90 && d2 > 0) notaEntra(d1, d2 / 127);
  else if (tipo === 0x80 || (tipo === 0x90 && d2 === 0)) notaSale(d1);
  else if (tipo === 0xb0 && d1 === 64) pedal(d2 >= 64);
}
function notaEntra(midi, vel) {
  Sonido.ac();
  if (MIDI_IN.sonidos.has(midi)) Sonido.notaOff(MIDI_IN.sonidos.get(midi));
  if (MIDI_IN.sonido) MIDI_IN.sonidos.set(midi, Sonido.notaOn(midi, vel));
  MIDI_IN.soltadasConPedal.delete(midi);
  MIDI_IN.activas.set(midi, { vel, t: performance.now() });
  MIDI_IN.oyentes.forEach(f => f("on", midi, vel));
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
  if (!db.ajustes?.midiRecordar || !midiSoportado()) return;
  navigator.permissions?.query({ name: "midi" }).then(p => { if (p.state === "granted") conectarMIDI(true); }).catch(() => {});
}
