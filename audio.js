// Audio generado en el navegador (Web Audio API). Sin archivos de sonido.
const Sonido = (() => {
  let ctx = null, master = null, vivo = null, volVivo = 1;
  // Baja latencia (por defecto): pide el búfer más chico que acepte la placa de audio
  const bajaLatencia = () => typeof AUD === "undefined" || AUD.bajaLatencia !== false;
  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      try { ctx = bajaLatencia() ? new AC({ latencyHint: 0, renderSizeHint: 64 }) : new AC({ latencyHint: "interactive" }); } catch (e) { ctx = new AC(); }
      master = ctx.createGain(); master.gain.value = 0.5;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp); comp.connect(ctx.destination);
      // Notas tocadas en vivo: sin compresor (respeta la dinámica), sólo un limitador contra la saturación
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1;
      vivo = ctx.createGain(); vivo.gain.value = 0.55 * volVivo; vivo.connect(lim); lim.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function setVolVivo(v) { volVivo = v; if (vivo) vivo.gain.setTargetAtTime(0.55 * v, ctx.currentTime, 0.02); }
  // Cierra el contexto para volver a crearlo con otra latencia
  async function reiniciar() {
    callar(); metroStop(); const viejo = ctx; ctx = null; master = null; vivo = null;
    if (viejo) try { await viejo.close(); } catch (e) {}
  }
  // Tiempo de audio (contextTime) que se estaba escuchando en el instante performance.now() = ms
  function tiempoEn(ms) {
    const c = ac();
    if (c.getOutputTimestamp) { const ts = c.getOutputTimestamp(); if (ts.contextTime) return ts.contextTime + (ms - ts.performanceTime) / 1000; }
    return c.currentTime - (performance.now() - ms) / 1000;
  }
  const latenciaSalida = () => ctx ? Math.round(((ctx.baseLatency || 0) + (ctx.outputLatency || 0)) * 1000) : null;

  // Audio del instrumento (USB o entrada de línea) directo a la salida, sin procesar
  let mon = null;
  async function monitor(deviceId, vol = 1) {
    monitorOff();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: deviceId ? { exact: deviceId } : undefined,
      echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: 0, channelCount: { ideal: 2 } } });
    const c = ac(); const src = c.createMediaStreamSource(stream); const g = c.createGain(); g.gain.value = vol;
    const an = c.createAnalyser(); an.fftSize = 512;
    src.connect(g); g.connect(c.destination); src.connect(an);
    const tr = stream.getAudioTracks()[0];
    mon = { stream, src, g, an, nombre: tr?.label || "", id: tr?.getSettings?.().deviceId || deviceId || "" };
    return mon;
  }
  function monitorOff() { if (!mon) return; mon.stream.getTracks().forEach(t => t.stop()); try { mon.src.disconnect(); mon.g.disconnect(); } catch (e) {} mon = null; }
  function monitorVol(v) { if (mon) mon.g.gain.setTargetAtTime(v, ac().currentTime, 0.02); }
  function monitorNivel() {
    if (!mon) return 0; const a = new Float32Array(mon.an.fftSize); mon.an.getFloatTimeDomainData(a);
    let p = 0; for (const x of a) p = Math.max(p, Math.abs(x)); return p;
  }
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);

  // Sonido tipo "piano eléctrico" simple: dos osciladores + envolvente
  // Bus detenible: todo lo que se programa en un bus se puede cortar de golpe (ej. al cambiar de ejemplo)
  let busActual = null;
  function bus() {
    const c = ac(); const g = c.createGain(); g.connect(master);
    const b = { out: g, stop() { try { g.gain.setTargetAtTime(0.0001, c.currentTime, 0.02); setTimeout(() => g.disconnect(), 300); } catch (e) {} } };
    return b;
  }
  function nuevoBus() { busActual?.stop(); busActual = bus(); return busActual; }
  function callar() { busActual?.stop(); busActual = null; }
  function nota(midi, t, dur = 1, vel = 0.35, dest = null) {
    const c = ac();
    const g = c.createGain();
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2200 + midi * 10;
    const o1 = c.createOscillator(); o1.type = "triangle"; o1.frequency.value = freq(midi);
    const o2 = c.createOscillator(); o2.type = "sine"; o2.frequency.value = freq(midi) * 2;
    const g2 = c.createGain(); g2.gain.value = 0.25;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(f); f.connect(dest || master);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.01);
    g.gain.exponentialRampToValueAtTime(vel * 0.4, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.4);
    o1.start(t); o2.start(t); o1.stop(t + dur + 0.5); o2.stop(t + dur + 0.5);
  }
  function tocar(midis, { arpegio = false, dur = 1.2, gap = 0.45, offset = 0 } = {}) {
    const t0 = ac().currentTime + 0.05 + offset;
    midis.forEach((m, i) => nota(m, arpegio ? t0 + i * gap : t0, dur, midis.length > 3 && !arpegio ? 0.22 : 0.35));
    return (arpegio ? midis.length * gap : 0) + dur;
  }
  function click(t, acento, dest = null, vol = 0.25) {
    const c = ac(); const o = c.createOscillator(); const g = c.createGain();
    o.frequency.value = acento ? 1500 : 1000; o.type = "square";
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + 0.06);
  }
  // Golpe tipo "wood block" para leer ritmo
  function golpe(t, dur = 0.12, dest = null, vel = 0.5, alto = false) {
    const c = ac(); const o = c.createOscillator(); const g = c.createGain(); const f = c.createBiquadFilter();
    o.type = "sine"; o.frequency.setValueAtTime(alto ? 1250 : 880, t); o.frequency.exponentialRampToValueAtTime(alto ? 900 : 620, t + 0.05);
    f.type = "bandpass"; f.frequency.value = alto ? 1100 : 800; f.Q.value = 2;
    const sus = Math.min(0.6, Math.max(0.06, dur));
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(vel * 0.25, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + sus);
    o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + sus + 0.05);
  }
  function campana() {
    const t = ac().currentTime + 0.02;
    [76, 79, 84].forEach((m, i) => nota(m, t + i * 0.18, 0.6, 0.3));
  }

  // Metrónomo con programación anticipada (preciso aunque la pestaña esté ocupada)
  const metro = { on: false, bpm: 70, compas: 4, next: 0, beat: 0, timer: null };
  function metroTick() {
    const c = ac();
    while (metro.next < c.currentTime + 0.1) {
      click(metro.next, metro.beat % metro.compas === 0);
      metro.next += 60 / metro.bpm; metro.beat++;
    }
  }
  function metroStart(bpm, compas = 4) {
    metro.bpm = bpm; metro.compas = compas;
    if (metro.on) return;
    metro.on = true; metro.beat = 0; metro.next = ac().currentTime + 0.05;
    metro.timer = setInterval(metroTick, 25);
  }
  function metroStop() { metro.on = false; clearInterval(metro.timer); }
  function metroBpm(b) { metro.bpm = b; }

  // ---- Teoría para generar audio ----
  const NOMBRES = ["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
  const LATINO = { C:"Do","C#":"Do#",Db:"Reb",D:"Re","D#":"Re#",Eb:"Mib",E:"Mi",F:"Fa","F#":"Fa#",Gb:"Solb",G:"Sol","G#":"Sol#",Ab:"Lab",A:"La","A#":"La#",Bb:"Sib",B:"Si" };
  const PC = { C:0,"B#":0,"C#":1,Db:1,D:2,"D#":3,Eb:3,E:4,Fb:4,F:5,"E#":5,"F#":6,Gb:6,G:7,"G#":8,Ab:8,A:9,"A#":10,Bb:10,B:11,Cb:11 };
  const LAT2EN = { Do:"C",Re:"D",Mi:"E",Fa:"F",Sol:"G",La:"A",Si:"B" };

  const INTERVALOS = { "2m":1,"2M":2,"3m":3,"3M":4,"4J":5,"TT":6,"5J":7,"6m":8,"6M":9,"7m":10,"7M":11,"8J":12 };
  const NOMBRE_INTERVALO = { "2m":"2ª menor","2M":"2ª mayor","3m":"3ª menor","3M":"3ª mayor","4J":"4ª justa","TT":"Tritono","5J":"5ª justa","6m":"6ª menor","6M":"6ª mayor","7m":"7ª menor","7M":"7ª mayor","8J":"Octava" };
  const ACORDES = {
    "M":[0,4,7], "m":[0,3,7], "aum":[0,4,8], "dim":[0,3,6], "sus2":[0,2,7], "sus4":[0,5,7],
    "maj7":[0,4,7,11], "7":[0,4,7,10], "m7":[0,3,7,10], "m7b5":[0,3,6,10], "dim7":[0,3,6,9],
    "mMaj7":[0,3,7,11], "7sus4":[0,5,7,10], "6":[0,4,7,9], "m6":[0,3,7,9],
    "9":[0,4,7,10,14], "maj9":[0,4,7,11,14], "m9":[0,3,7,10,14], "add9":[0,4,7,14],
    "7b9":[0,4,7,10,13], "7#9":[0,4,7,10,15], "13":[0,4,10,14,21], "m11":[0,3,10,14,17],
  };
  const NOMBRE_ACORDE = { "M":"Mayor","m":"Menor","aum":"Aumentado","dim":"Disminuido","maj7":"Maj7","7":"Dominante 7","m7":"Menor 7","m7b5":"Semidisminuido (m7b5)","dim7":"Disminuido 7","mMaj7":"Menor maj7","7sus4":"7sus4" };
  const ESCALAS = {
    "mayor":[0,2,4,5,7,9,11,12], "menor":[0,2,3,5,7,8,10,12], "dorico":[0,2,3,5,7,9,10,12],
    "frigio":[0,1,3,5,7,8,10,12], "lidio":[0,2,4,6,7,9,11,12], "mixolidio":[0,2,4,5,7,9,10,12],
    "menor armonica":[0,2,3,5,7,8,11,12], "locrio":[0,1,3,5,6,8,10,12],
  };
  const NOMBRE_ESCALA = { "mayor":"Mayor (jónico)","menor":"Menor natural (eólico)","dorico":"Dórico","frigio":"Frigio","lidio":"Lidio","mixolidio":"Mixolidio","menor armonica":"Menor armónica","locrio":"Locrio" };
  const GRADOS = { "I":[0,"M"],"ii":[2,"m"],"iii":[4,"m"],"IV":[5,"M"],"V":[7,"M"],"vi":[9,"m"],"vii°":[11,"dim"],"bVII":[10,"M"],"bVI":[8,"M"],"iv":[5,"m"] };

  // Voicing cercano: acomoda las notas del acorde cerca de la nota de referencia
  function voicing(raiz, intervalos, centro = 60) {
    let r = raiz; while (r < centro - 6) r += 12; while (r > centro + 6) r -= 12;
    return [r - 12, ...intervalos.map(i => r + i)];
  }

  // Parser de cifrado: C, Am, F#m7, Bbmaj7, G7b9, Dm7b5, Cdim, Csus4, C/E, y también Do, Rem7, Solb...
  function parseAcorde(s) {
    s = s.trim(); if (!s) return null;
    let m = s.match(/^(Do|Re|Mi|Fa|Sol|La|Si)/);
    let raiz, resto;
    if (m) {
      let acc = s.slice(m[1].length).match(/^(#|b)?/)[0];
      raiz = LAT2EN[m[1]] + acc; resto = s.slice(m[1].length + acc.length);
    } else {
      m = s.match(/^([A-Ga-g])(#|b)?/); if (!m) return null;
      raiz = m[1].toUpperCase() + (m[2] || ""); resto = s.slice(m[0].length);
    }
    let bajo = null;
    const sl = resto.split("/"); resto = sl[0];
    if (sl[1]) { const b = parseAcorde(sl[1]); if (b) bajo = b.raiz; }
    const map = [
      [/^(maj9|M9|Δ9)$/, "maj9"], [/^(maj7|M7|Δ7|Δ)$/, "maj7"], [/^(m7b5|ø|ø7|-7b5)$/, "m7b5"], [/^(dim7|°7|o7)$/, "dim7"],
      [/^(dim|°|o)$/, "dim"], [/^(aug|\+|aum)$/, "aum"], [/^(m\(?maj7\)?|mM7|-Δ7)$/, "mMaj7"], [/^(m9|-9)$/, "m9"], [/^(m11|-11)$/, "m11"],
      [/^(m7|-7|min7)$/, "m7"], [/^(m6|-6)$/, "m6"], [/^(m|-|min)$/, "m"], [/^7sus4?$/, "7sus4"], [/^sus4?$/, "sus4"], [/^sus2$/, "sus2"],
      [/^7b9$/, "7b9"], [/^7#9$/, "7#9"], [/^13$/, "13"], [/^9$/, "9"], [/^add9$/, "add9"], [/^6$/, "6"], [/^7$/, "7"], [/^$/, "M"],
    ];
    let tipo = null;
    for (const [re, t] of map) if (re.test(resto)) { tipo = t; break; }
    if (!tipo || PC[raiz] === undefined) return null;
    return { raiz, tipo, bajo, pc: PC[raiz], bajoPc: bajo ? PC[bajo] : null };
  }
  function midisDeAcorde(a, centro = 60) {
    const v = voicing(a.pc + 48, ACORDES[a.tipo], centro);
    if (a.bajoPc !== null) { v[0] = 36 + a.bajoPc; if (v[0] < 36) v[0] += 12; }
    return v;
  }
  function tocarProgresion(lista, bpm = 80, pulsosPorAcorde = 4, dest = null) {
    const seg = 60 / bpm * pulsosPorAcorde;
    lista.forEach((a, i) => {
      const t = ac().currentTime + 0.05 + i * seg;
      midisDeAcorde(a).forEach(m => nota(m, t, seg * 0.9, 0.2, dest));
    });
    return lista.length * seg;
  }

  // Notas sostenidas (teclado MIDI): suenan hasta que se suelta la tecla
  function notaOn(midi, vel = 0.7) {
    const c = ac(), t = c.currentTime;
    const g = c.createGain(); const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1800 + vel * 2600 + midi * 8;
    const o1 = c.createOscillator(); o1.type = "triangle"; o1.frequency.value = freq(midi);
    const o2 = c.createOscillator(); o2.type = "sine"; o2.frequency.value = freq(midi) * 2;
    const g2 = c.createGain(); g2.gain.value = 0.22;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(f); f.connect(vivo);
    const pico = 0.04 + 0.42 * vel * vel; // curva de velocidad: el toque suave suena suave
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + 0.008);
    g.gain.exponentialRampToValueAtTime(pico * 0.45, t + 0.35); g.gain.exponentialRampToValueAtTime(pico * 0.12, t + 4);
    o1.start(t); o2.start(t);
    return { g, o1, o2 };
  }
  function notaOff(h) {
    if (!h) return; const t = ac().currentTime;
    h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0.0001, t, 0.08);
    h.o1.stop(t + 0.6); h.o2.stop(t + 0.6);
  }

  return { ac, reiniciar, tiempoEn, latenciaSalida, setVolVivo, monitor, monitorOff, monitorVol, monitorNivel, get monitorActivo() { return mon; },
    nota, notaOn, notaOff, tocar, campana, click, golpe, bus, nuevoBus, callar, metroStart, metroStop, metroBpm, get metroOn() { return metro.on; },
    NOMBRES, LATINO, INTERVALOS, NOMBRE_INTERVALO, ACORDES, NOMBRE_ACORDE, ESCALAS, NOMBRE_ESCALA, GRADOS,
    parseAcorde, midisDeAcorde, tocarProgresion, voicing };
})();
