// =====================================================================
//  SONIDOS: más timbres para tocar ideas (Componer) además de los pianos
//  sampleados y las cuerdas de audio.js, y una batería sintetizada.
//  Todo con Web Audio, sin archivos. Si las notas van a la DAW
//  (Sonido.salida), se mandan como notas MIDI comunes.
// =====================================================================
const SONIDOS = [
  ["piano", "Piano (el elegido en Sonido)"], ["piano:cola", "Piano de cola"], ["piano:brillante", "Piano brillante"], ["piano:electrico", "Piano eléctrico"], ["piano:fm", "Piano eléctrico FM"],
  ["guitarra", "Guitarra"], ["flauta", "Flauta"], ["voz", "Voz (aah)"], ["cuerdas", "Cuerdas"], ["organo", "Órgano"], ["sinte", "Sintetizador"], ["marimba", "Marimba"],
];
const Timbres = (() => {
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);
  let ruido = null;
  const bufRuido = c => { if (ruido) return ruido; ruido = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return ruido; };
  const osc = (c, tipo, f, det = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.detune.value = det; return o; };
  // Envolvente ADSR sobre una ganancia
  function env(g, t, dur, vel, a, d, s, r) {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + a);
    g.gain.setTargetAtTime(vel * s, t + a, d / 3); g.gain.setValueAtTime(vel * s, t + Math.max(a, dur));
    g.gain.setTargetAtTime(0.0001, t + Math.max(a, dur), r / 3); return t + Math.max(a, dur) + r * 1.5;
  }
  function vibrato(c, t, os, prof, demora = 0.25) {
    const l = osc(c, "sine", 5.2); const lg = c.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(prof, t + demora + 0.3);
    l.connect(lg); os.forEach(o => lg.connect(o.detune)); return l;
  }
  const SINTES = {
    flauta(c, m, t, dur, vel, dest) {
      const g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 2500 + vel * 3000;
      const o1 = osc(c, "sine", freq(m)), o2 = osc(c, "triangle", freq(m) * 2); const g2 = c.createGain(); g2.gain.value = 0.12;
      o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(f); f.connect(dest);
      const aire = c.createBufferSource(); aire.buffer = bufRuido(c); const bp = c.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = freq(m) * 2; bp.Q.value = 3; const ga = c.createGain();
      ga.gain.setValueAtTime(vel * 0.25, t); ga.gain.setTargetAtTime(vel * 0.03, t + 0.05, 0.05); aire.connect(bp); bp.connect(ga); ga.connect(dest);
      const fin = env(g, t, dur, vel * 0.9, 0.06, 0.1, 0.85, 0.12); const l = vibrato(c, t, [o1, o2], 9);
      [o1, o2, l, aire].forEach(o => { o.start(t); o.stop(fin); });
    },
    voz(c, m, t, dur, vel, dest) {
      const o1 = osc(c, "sawtooth", freq(m)), o2 = osc(c, "sawtooth", freq(m), 6); const mix = c.createGain(); mix.gain.value = 0.5; o1.connect(mix); o2.connect(mix);
      const g = c.createGain(); g.connect(dest);
      [[800, 1, 8], [1150, 0.5, 9], [2900, 0.18, 10]].forEach(([fr, a, q]) => { const b = c.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = fr; b.Q.value = q; const ga = c.createGain(); ga.gain.value = a * 3; mix.connect(b); b.connect(ga); ga.connect(g); });
      const fin = env(g, t, dur, vel * 0.8, 0.12, 0.2, 0.9, 0.25); const l = vibrato(c, t, [o1, o2], 14, 0.3);
      [o1, o2, l].forEach(o => { o.start(t); o.stop(fin); });
    },
    cuerdas(c, m, t, dur, vel, dest) {
      const g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1400 + vel * 2600; f.Q.value = 0.5; g.connect(f); f.connect(dest);
      const os = [-9, 0, 8].map(d => osc(c, "sawtooth", freq(m), d)); os.forEach(o => { const x = c.createGain(); x.gain.value = 0.22; o.connect(x); x.connect(g); });
      const fin = env(g, t, dur, vel * 0.7, 0.22, 0.3, 0.9, 0.45); const l = vibrato(c, t, os, 6, 0.4);
      [...os, l].forEach(o => { o.start(t); o.stop(fin); });
    },
    organo(c, m, t, dur, vel, dest) {
      const g = c.createGain(); g.connect(dest);
      const os = [[1, 0.5], [2, 0.35], [3, 0.2], [4, 0.15], [8, 0.06]].map(([h, a]) => { const o = osc(c, "sine", freq(m) * h); const x = c.createGain(); x.gain.value = a; o.connect(x); x.connect(g); return o; });
      const trem = osc(c, "sine", 6.2); const tg = c.createGain(); tg.gain.value = vel * 0.06; trem.connect(tg); tg.connect(g.gain);
      const fin = env(g, t, dur, vel * 0.55, 0.01, 0.05, 1, 0.08);
      [...os, trem].forEach(o => { o.start(t); o.stop(fin); });
    },
    sinte(c, m, t, dur, vel, dest) {
      const g = c.createGain(), f = c.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 6; g.connect(f); f.connect(dest);
      f.frequency.setValueAtTime(600 + vel * 5000, t); f.frequency.setTargetAtTime(500 + vel * 1400, t + 0.02, 0.18);
      const os = [osc(c, "square", freq(m)), osc(c, "sawtooth", freq(m), 7)]; os.forEach(o => { const x = c.createGain(); x.gain.value = 0.3; o.connect(x); x.connect(g); });
      const fin = env(g, t, dur, vel * 0.6, 0.01, 0.2, 0.7, 0.15); const l = vibrato(c, t, os, 8, 0.35);
      [...os, l].forEach(o => { o.start(t); o.stop(fin); });
    },
    marimba(c, m, t, dur, vel, dest) {
      const g = c.createGain(); g.connect(dest); const d = Math.min(1.2, 0.35 + dur * 0.4);
      const o1 = osc(c, "sine", freq(m)), o2 = osc(c, "sine", freq(m) * 3.93); const g2 = c.createGain(); g2.gain.setValueAtTime(0.35, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      o1.connect(g); o2.connect(g2); g2.connect(g);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel * 1.1, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      [o1, o2].forEach(o => { o.start(t); o.stop(t + d + 0.05); });
    },
  };
  // Toca una nota con el timbre pedido. vel ≈ 0..0.5 como Sonido.nota
  function nota(timbre, m, t, dur, vel, dest) {
    if (Sonido.salida || !SINTES[timbre]) return Sonido.nota(m, t, dur, vel, dest, SINTES[timbre] ? "piano" : timbre);
    SINTES[timbre](Sonido.ac(), m, t, Math.max(0.05, dur), Math.min(0.9, vel), dest);
  }
  // Batería: bombo, redoblante, rim (aro), hi-hat cerrado/abierto, platillo
  function bateria(pieza, t, vel, dest) {
    const c = Sonido.ac();
    if (Sonido.salida) { const gm = { bombo: 36, redo: 38, rim: 37, hat: 42, hatA: 46, plato: 49, ride: 51 }[pieza]; return Sonido.salida(gm, t, 0.1, Math.min(1, vel), null); }
    const g = c.createGain(); g.connect(dest);
    const ruidoSrc = (hp, lp, dec, nivel) => { const s = c.createBufferSource(); s.buffer = bufRuido(c); const f1 = c.createBiquadFilter(); f1.type = "highpass"; f1.frequency.value = hp; const f2 = c.createBiquadFilter(); f2.type = "lowpass"; f2.frequency.value = lp; const x = c.createGain(); x.gain.setValueAtTime(nivel, t); x.gain.exponentialRampToValueAtTime(0.0001, t + dec); s.connect(f1); f1.connect(f2); f2.connect(x); x.connect(g); s.start(t, Math.random() * 0.5); s.stop(t + dec + 0.05); };
    g.gain.value = vel;
    if (pieza === "bombo") { const o = osc(c, "sine", 140); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); const x = c.createGain(); x.gain.setValueAtTime(1.4, t); x.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(x); x.connect(g); o.start(t); o.stop(t + 0.4); ruidoSrc(1000, 4000, 0.015, 0.3); }
    else if (pieza === "redo") { const o = osc(c, "triangle", 190); const x = c.createGain(); x.gain.setValueAtTime(0.6, t); x.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); o.connect(x); x.connect(g); o.start(t); o.stop(t + 0.12); ruidoSrc(1500, 9000, 0.18, 0.7); }
    else if (pieza === "rim") { const o = osc(c, "square", 820); const x = c.createGain(); x.gain.setValueAtTime(0.35, t); x.gain.exponentialRampToValueAtTime(0.0001, t + 0.03); o.connect(x); x.connect(g); o.start(t); o.stop(t + 0.05); ruidoSrc(2500, 8000, 0.03, 0.3); }
    else if (pieza === "hat") ruidoSrc(7000, 15000, 0.045, 0.35);
    else if (pieza === "hatA") ruidoSrc(6500, 15000, 0.3, 0.3);
    else if (pieza === "ride") { ruidoSrc(5000, 12000, 0.4, 0.18); const o = osc(c, "square", 3200); const x = c.createGain(); x.gain.setValueAtTime(0.03, t); x.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(x); x.connect(g); o.start(t); o.stop(t + 0.35); }
    else if (pieza === "plato") ruidoSrc(4000, 14000, 1.6, 0.4);
    else if (pieza === "legüero") { const o = osc(c, "sine", 95); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.2); const x = c.createGain(); x.gain.setValueAtTime(1.2, t); x.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(x); x.connect(g); o.start(t); o.stop(t + 0.55); ruidoSrc(200, 1200, 0.08, 0.4); }
    else if (pieza === "aro") { const o = osc(c, "triangle", 1400); const x = c.createGain(); x.gain.setValueAtTime(0.5, t); x.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); o.connect(x); x.connect(g); o.start(t); o.stop(t + 0.06); }
  }
  return { nota, bateria };
})();
