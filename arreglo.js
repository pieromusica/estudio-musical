// =====================================================================
//  ARREGLO: toca una idea de Componer con acompañamiento según el
//  instrumento (piano, guitarra, bajo o banda con batería) y el estilo,
//  con dinámica por sección, crescendo por frase, acentos métricos,
//  articulación según el carácter, swing y un poco de ritardando final.
//  Usa Sonido (audio.js) y Timbres (sonidos.js).
// =====================================================================
const NIV_VEL = { pp: 0.38, p: 0.5, mp: 0.62, mf: 0.74, f: 0.87, ff: 1 };
const ACENTO = { 2: [1, 0.78], 3: [1, 0.72, 0.78], 4: [1, 0.74, 0.88, 0.76], 6: [1, 0.7, 0.75, 0.9, 0.7, 0.75], 7: [1, 0.72, 0.95, 0.72, 0.95, 0.72, 0.75] };
// Sonidos por defecto según el instrumento elegido
function arrDefaults(inst, estilo) {
  return {
    mel: inst === "guitarra" ? "guitarra" : inst === "banda" ? (estilo === "jazz" || estilo === "balada" ? "flauta" : estilo === "zamba" ? "guitarra" : "sinte") : "piano",
    arm: inst === "guitarra" ? "guitarra" : inst === "banda" ? (["pop", "blues", "zamba", "libre"].includes(estilo) ? "guitarra" : estilo === "jazz" ? "piano:electrico" : "piano") : "piano",
    bateria: inst === "banda",
  };
}
// Voicing de guitarra: bajo + notas del acorde hacia arriba, de 5 a 6 cuerdas entre Mi2 y Mi4
function vozGuitarra(a) {
  const iv = Sonido.ACORDES[a.tipo] || [0, 4, 7]; const pcs = iv.map(x => (a.pc + x) % 12);
  let b = 40 + (((a.bajoPc ?? a.pc) - 4 + 12) % 12); if (b > 47) b -= 12; // bajo en la 6ª o 5ª cuerda
  const out = [b]; let m = b;
  while (out.length < 6) { m++; if (m > 76) break; if (pcs.includes(m % 12) && m - out[out.length - 1] >= 3) out.push(m); }
  return out;
}
const vozPiano = a => { const v = Sonido.midisDeAcorde(a, 62); return v.slice(1).map(m => m < 55 ? m + 12 : m); };
const bajoDe = (a, base = 36) => { let b = base + ((a.bajoPc ?? a.pc) - base % 12 + 12) % 12; if (b > base + 7) b -= 12; return b; };

function arrTocar(comp, secs, op = {}) {
  const inst = op.inst || comp.inst || "piano", estilo = comp.estilo || "libre", car = comp.caracter || "tranquilo";
  const def = arrDefaults(inst, estilo); const mel = op.mel || def.mel, arm = op.arm || def.arm, bateria = op.bateria ?? def.bateria;
  const P = +String(comp.compas || "4").split("/")[0] || 4; const spb = 60 / (comp.tempo || 90);
  const swing = estilo === "blues" || estilo === "jazz"; const sw = p => swing && P === 4 && Math.abs(p % 1 - 0.5) < 0.01 ? p + 0.17 : p;
  const legato = { alegre: 0.6, tenso: 0.7, epico: 0.95, nostalgico: 1.02, tranquilo: 1.02, misterioso: 1.05 }[car] ?? 0.9;
  const bus = Sonido.nuevoBus(); const c0 = Sonido.ac(); const t0 = c0.currentTime + 0.15;
  const comp_ = c0.createDynamicsCompressor(); comp_.threshold.value = -14; comp_.ratio.value = 4; comp_.attack.value = 0.005; comp_.release.value = 0.2;
  const dest = c0.createGain(); dest.gain.value = { banda: 0.6, bajo: 0.85, guitarra: 0.95 }[inst] ?? 1; dest.connect(comp_); comp_.connect(bus.out);
  // Compases de toda la selección (para el ritardando final)
  const datos = secs.map(s => ({ s, ac: s.acordes.trim().split(/\s+/).map(x => Sonido.parseAcorde(x)), mel: leerSecuencia(s.melodia) }));
  const total = datos.reduce((n, d) => n + d.ac.length * P, 0); const r0 = Math.max(0, total - 2 * P), L = total - r0 || 1;
  const T = p => t0 + spb * (p <= r0 ? p : r0 + (p - r0) + 0.3 * (p - r0) ** 2 / (2 * L)); // ritardando en los últimos 2 compases
  const hum = () => (Math.random() - 0.5) * 0.012, hv = () => 0.94 + Math.random() * 0.12;
  const toca = (timbre, m, p, dur, vel) => Timbres.nota(timbre, m, T(sw(p)) + hum(), Math.max(0.06, T(sw(p) + dur) - T(sw(p))), vel * hv(), dest);
  const rasgueo = (a, p, vel, arriba = false, corto = false) => { // guitarra: cuerdas una tras otra
    let v = vozGuitarra(a); if (arriba) v = v.slice(-4).reverse();
    v.forEach((m, k) => Timbres.nota("guitarra", m, T(sw(p)) + k * (arriba ? 0.009 : 0.013) + hum(), corto ? spb * 0.25 : spb * 1.6, vel * (arriba ? 0.7 : 1) * hv() * (1 - k * 0.03), dest));
  };
  const bloque = (timbre, a, p, dur, vel) => { if (timbre === "guitarra") return rasgueo(a, p, vel); vozPiano(a).forEach(m => toca(timbre, m, p, dur, vel * 0.75)); };
  let p0 = 0;
  datos.forEach(({ s, ac, mel: M }, si) => {
    const din = s.din || { ini: "mf", fin: "mf" };
    const nb = ac.length; const nivel = p => { const x = p / (nb * P); const base = NIV_VEL[din.ini] + (NIV_VEL[din.fin] - NIV_VEL[din.ini]) * x; const fr = (p / P) % 4; return base * (1 + 0.09 * Math.sin(Math.PI * Math.min(fr, 3.2) / 3.2) - (fr > 3.2 ? 0.06 : 0)); };
    const acc = p => (ACENTO[P] || ACENTO[4])[Math.floor(p % P)] ?? 0.8;
    // ---- Melodía ----
    M.ev.forEach(e => e.notas.forEach(m => {
      const p = p0 + e.t; const v = 0.4 * nivel(e.t) * acc(e.t) * (e.acento ? 1.28 : 1) * (1 + (m - 67) * 0.008);
      toca(mel, m, p, e.d * legato, Math.min(0.62, v));
    }));
    // ---- Acompañamiento por compás ----
    ac.forEach((a, b) => {
      if (!a) return; const p = p0 + b * P, q = b * P; const sig = ac[b + 1] || datos[si + 1]?.ac[0] || a;
      const v = x => 0.3 * nivel(q + x) * acc(x); const pr = (k, d, x, vv) => toca(arm, k, p + x, d, vv);
      const ultimoDeSec = b === nb - 1;
      if (arm !== "guitarra") { // teclado: piano, eléctrico, órgano, cuerdas…
        const T_ = estilo; const conBajo = inst !== "banda" && inst !== "bajo";
        const bj = bajoDe(a, 36);
        if (inst === "bajo") { vozPiano(a).forEach(m => pr(m, P * 0.98, 0, v(0) * 0.45)); }
        else if (T_ === "vals" || P === 3) { if (conBajo) pr(bj, 1, 0, v(0) * 1.1); bloque(arm, a, p + 1, 0.8, v(1)); bloque(arm, a, p + 2, 0.8, v(2)); }
        else if (P === 6) { if (conBajo) { pr(bj, 2.5, 0, v(0) * 1.1); pr(bj + 7, 2, 3, v(3)); } const alt = b % 2 === 0; (alt ? [2, 4] : [1, 2, 4, 5]).forEach(x => bloque(arm, a, p + x, 0.7, v(x) * (alt ? 1.1 : 0.9))); }
        else if (P === 7) { if (conBajo) [0, 2, 4].forEach(x => pr(bj, 1.8, x, v(x))); [1, 3, 5.5].forEach(x => bloque(arm, a, p + x, 0.6, v(x))); }
        else if (T_ === "blues") { if (conBajo) [0, 1, 2, 3].forEach(x => { pr(bj, 0.45, x, v(x)); pr(bj + (x % 2 ? 9 : 7), 0.4, x + 0.5, v(x) * 0.8); }); [1, 3].forEach(x => bloque(arm, a, p + x, 0.3, v(x) * 0.9)); }
        else if (T_ === "jazz") { if (conBajo) pr(bj, 1.8, 0, v(0)); [0.5, 2.5].forEach(x => bloque(arm, a, p + x, 0.7, v(x) * 0.85)); }
        else if (T_ === "pop" || car === "alegre" || car === "epico") { if (conBajo) { pr(bj, 0.9, 0, v(0) * 1.15); pr(bj - 12 >= 28 ? bj - 12 : bj, 0.9, 0, v(0) * 0.8); pr(bj, 0.9, 2, v(2)); pr(bj + 7, 0.9, 3, v(3) * 0.9); } [0, 1, 2, 3].forEach(x => bloque(arm, a, p + x, 0.85, v(x) * (x % 2 ? 1.05 : 0.9))); }
        else if (car === "tenso") { if (conBajo) [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach(x => pr(bj, 0.4, x, v(x) * (x % 1 ? 0.7 : 1))); [0, 1.5, 3].forEach(x => bloque(arm, a, p + x, 0.4, v(x))); }
        else if (car === "misterioso") { if (conBajo) pr(bj, P, 0, v(0) * 0.9); bloque(arm, a, p, P * 0.98, v(0) * 0.7); }
        else { // balada, tranquilo, nostálgico: bajo largo y arpegio en corcheas
          if (conBajo) pr(bj, P, 0, v(0) * 1.05);
          if (arm === "guitarra") { const g = vozGuitarra(a); [0, 2, 3, 4, 5, 4, 3, 2].slice(0, P * 2).forEach((k, i) => Timbres.nota("guitarra", g[Math.min(k, g.length - 1)], T(p + i * 0.5) + hum(), spb * 1.5, v(i * 0.5) * 0.85 * hv(), dest)); }
          else { const vp = vozPiano(a); const up = [...vp, vp[1] + 12, ...vp.slice().reverse()]; for (let i = 0; i < P * 2; i++) pr(up[i % up.length], 1.2, i * 0.5, v(i * 0.5) * 0.7); }
        }
      } else { // guitarra
        if (P === 3) { Timbres.nota("guitarra", vozGuitarra(a)[0], T(p) + hum(), spb * 1.8, v(0) * 1.2, dest); rasgueo(a, p + 1, v(1)); rasgueo(a, p + 2, v(2) * 0.9); }
        else if (P === 6) { const g = vozGuitarra(a); Timbres.nota("guitarra", g[0], T(p) + hum(), spb * 2.5, v(0) * 1.2, dest); rasgueo(a, p + 2, v(2)); rasgueo(a, p + 3, v(3), false, true); rasgueo(a, p + 4, v(4), true); rasgueo(a, p + 5, v(5)); }
        else if (estilo === "blues") { const r = vozGuitarra(a)[0]; [0, 1, 2, 3].forEach(x => { toca("guitarra", r, p + x, 0.45, v(x) * 1.1); toca("guitarra", r + 7, p + x, 0.45, v(x)); toca("guitarra", r + (x % 2 ? 9 : 7) + 0, p + x + 0.5, 0.4, v(x) * 0.8); toca("guitarra", r, p + x + 0.5, 0.4, v(x) * 0.8); }); }
        else if (estilo === "jazz") { [0, 1.5, 2.5].forEach(x => rasgueo(a, p + x, v(x) * 0.85, false, true)); }
        else if (["balada"].includes(estilo) || ["nostalgico", "tranquilo", "misterioso"].includes(car) && estilo !== "pop") { const g = vozGuitarra(a); [0, 2, 3, 4, 5, 4, 3, 2].slice(0, P * 2).forEach((k, i) => Timbres.nota("guitarra", g[Math.min(k, g.length - 1)], T(p + i * 0.5) + hum(), spb * 1.6, v(i * 0.5) * 0.9 * hv(), dest)); }
        else { [[0, 0], [1, 0], [1.5, 1], [2.5, 1], [3, 0], [3.5, 1]].forEach(([x, up]) => x < P && rasgueo(a, p + x, v(Math.floor(x)) * (x % 2 === 1 ? 1.1 : 1), !!up)); }
      }
      // ---- Bajo (instrumento bajo o banda) ----
      if (inst === "bajo" || inst === "banda") {
        const r = bajoDe(a, 31), rs = bajoDe(sig, 31); const vb = x => v(x) * 1.25;
        const aprox = rs + (rs > r ? -1 : 1);
        if (estilo === "blues" || estilo === "jazz") { const iv = Sonido.ACORDES[a.tipo] || [0, 4, 7]; [r, r + iv[1], r + 7, aprox].forEach((m, x) => toca("bajo", m, p + x, 0.9, vb(x))); }
        else if (P === 3) { toca("bajo", r, p, 1.8, vb(0)); toca("bajo", r + 7, p + 2, 0.9, vb(2) * 0.8); }
        else if (P === 6) { toca("bajo", r, p, 2.5, vb(0)); toca("bajo", r + 7, p + 3, 2.5, vb(3)); }
        else if (P === 7) { [0, 2, 4].forEach((x, k) => toca("bajo", k === 2 ? aprox : r, p + x, 1.8, vb(x))); }
        else if (estilo === "pop" || car === "alegre" || car === "tenso") { [0, 1, 2, 3].forEach(x => toca("bajo", r, p + x, 0.45, vb(x))); toca("bajo", r + 7, p + 2.5, 0.45, vb(2) * 0.7); toca("bajo", aprox, p + 3.5, 0.45, vb(3) * 0.8); }
        else { toca("bajo", r, p, 1.9, vb(0)); toca("bajo", r + 7, p + 2, 1.4, vb(2)); toca("bajo", aprox, p + 3.5, 0.45, vb(3) * 0.8); }
      }
      // ---- Batería ----
      if (bateria) {
        const d = (pz, x, vv) => Timbres.bateria(pz, T(sw(p + x)) + hum(), vv * nivel(q + x) * hv(), dest);
        if (b === 0 && P !== 6) d("plato", 0, 0.5);
        if (P === 6) { d("legüero", 0, 1); d("legüero", 3, 0.8); [1, 2, 4, 5].forEach(x => d("aro", x, x === 2 || x === 5 ? 0.7 : 0.45)); }
        else if (P === 3) { d("bombo", 0, 0.9); d("hat", 1, 0.5); d("hat", 2, 0.5); if (b % 2) d("rim", 2, 0.3); }
        else if (P === 7) { [0, 2, 4].forEach(x => d("bombo", x, 0.9)); [1, 3, 5, 6].forEach(x => d("hat", x, 0.4)); d("redo", 4, 0.7); }
        else if (estilo === "jazz") { [0, 1, 1.5, 2, 3, 3.5].forEach(x => d("ride", x, x % 1 ? 0.35 : 0.5)); [1, 3].forEach(x => d("hat", x, 0.3)); d("bombo", 0, 0.35); }
        else if (estilo === "balada" || car === "tranquilo" || car === "nostalgico") { d("bombo", 0, 0.8); d("rim", 2, 0.55); [0, 1, 2, 3].forEach(x => d("hat", x, 0.3)); if (b % 2) d("bombo", 2.5, 0.5); }
        else { d("bombo", 0, 1); d("bombo", 2, 0.85); if (car === "tenso" || estilo === "pop") d("bombo", 2.5, 0.6); d("redo", 1, 0.85); d("redo", 3, 0.9); for (let x = 0; x < 4; x += 0.5) d(x === 3.5 && b % 4 === 3 ? "hatA" : "hat", x, x % 1 ? 0.28 : 0.42); }
        if (ultimoDeSec && P === 4 && si < datos.length - 1) [3, 3.25, 3.5, 3.75].forEach((x, k) => d("redo", x, 0.4 + k * 0.15)); // redoble hacia la sección siguiente
      }
    });
    p0 += nb * P;
  });
  // Final: acorde largo
  const fin = datos[datos.length - 1]?.ac.slice(-1)[0];
  if (fin && !op.sinFinal) { if (arm === "guitarra" || inst === "guitarra") rasgueo(fin, total, 0.3 * NIV_VEL[datos[datos.length - 1].s.din?.fin || "mf"]); else vozPiano(fin).forEach(m => Timbres.nota(arm, m, T(total), 2.5, 0.2, dest)); if (bateria) Timbres.bateria("plato", T(total), 0.5, dest); if (inst === "bajo" || inst === "banda") Timbres.nota("bajo", bajoDe(fin, 31), T(total), 2.5, 0.35, dest); }
  return T(total) - t0 + 2.2;
}
