// =====================================================================
//  Sacar los acordes de oído: recibe muestras de audio y devuelve el
//  cifrado con tempo y compases. Todo se calcula en el dispositivo; el
//  audio no se guarda ni se manda a ningún lado (sólo quedan 24 números
//  por décima de segundo). Sin dependencias y sin pantalla: la usa recibir.js.
//  Reconoce mayores, menores, 7, m7, maj7 y sus4. No distingue 9, 13 ni inversiones.
// =====================================================================
const EscuchaAcordes = (() => {
  const N = 8192, NOTAS_S = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"], NOTAS_B = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
  const COS = new Float32Array(N / 2), SEN = new Float32Array(N / 2), VENT = new Float32Array(N);
  for (let i = 0; i < N / 2; i++) { COS[i] = Math.cos(2 * Math.PI * i / N); SEN[i] = Math.sin(2 * Math.PI * i / N); }
  for (let i = 0; i < N; i++) VENT[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  function fft(re, im) {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const a = re[i]; re[i] = re[j]; re[j] = a; } }
    for (let t = 2; t <= N; t <<= 1) for (let i = 0, m = t >> 1, p = N / t; i < N; i += t) for (let k = 0; k < m; k++) {
      const c = COS[k * p], s = -SEN[k * p], a = i + k, b = a + m, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c;
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
    }
  }
  const media = v => v.reduce((a, b) => a + b, 0) / (v.length || 1);

  // Recibe el audio de a pedazos (Float32Array mono) y va anotando un cuadro cada 0,1 s aprox.
  function crear(sr) {
    const paso = Math.max(1, Math.round(sr / 11025)), fs = sr / paso, salto = Math.round(fs / 10), seg = salto / fs;
    const nf = paso * 12 + 1, filtro = new Float32Array(nf); let suma = 0; // pasabajos antes de bajar la frecuencia de muestreo
    for (let i = 0; i < nf; i++) { const x = i - (nf - 1) / 2, fc = 0.42 / paso; filtro[i] = (x ? Math.sin(2 * Math.PI * fc * x) / (Math.PI * x) : 2 * fc) * (0.54 - 0.46 * Math.cos(2 * Math.PI * i / (nf - 1))); suma += filtro[i]; }
    for (let i = 0; i < nf; i++) filtro[i] /= suma;
    let cola = new Float32Array(nf - 1), fase = 0, bajo = new Float32Array(N), nuevos = 0, total = 0;
    const cuadros = [], golpes = []; let energiaPrev = null, trozo = [], desvio = [0, 0];
    const re = new Float32Array(N), im = new Float32Array(N);
    function cuadro() {
      let rms = 0; for (let i = 0; i < N; i++) { re[i] = bajo[i] * VENT[i]; im[i] = 0; } for (let i = N - salto; i < N; i++) rms += bajo[i] * bajo[i];
      rms = Math.sqrt(rms / salto); fft(re, im);
      const mag = new Float32Array(N / 2); for (let i = 1; i < N / 2; i++) mag[i] = Math.hypot(re[i], im[i]);
      const picos = []; const k0 = Math.ceil(52 * N / fs), k1 = Math.min(N / 2 - 2, Math.floor(2100 * N / fs));
      for (let k = k0; k < k1; k++) if (mag[k] > mag[k - 1] && mag[k] >= mag[k + 1]) {
        let piso = 0; for (let j = Math.max(1, k - 14); j <= k + 14 && j < N / 2; j++) piso += mag[j]; piso /= 29; if (mag[k] < piso * 1.8) continue; // sólo picos claros: descarta batería y soplido
        const d = 0.5 * (mag[k - 1] - mag[k + 1]) / (mag[k - 1] - 2 * mag[k] + mag[k + 1] || 1), f = (k + d) * fs / N, m = 69 + 12 * Math.log2(f / 440);
        picos.push([m, mag[k]]); const fr = 2 * Math.PI * m; if (m > 45) { desvio[0] += Math.cos(fr) * mag[k]; desvio[1] += Math.sin(fr) * mag[k]; }
      }
      cuadros.push({ picos, rms });
    }
    function golpe(x) { // ataque: subida de energía cada 1/100 s
      const e = Math.log(1e-4 + Math.sqrt(x.reduce((a, b) => a + b * b, 0) / x.length)); golpes.push(energiaPrev === null ? 0 : Math.max(0, e - energiaPrev)); energiaPrev = e;
    }
    const nGolpe = Math.round(fs / 100); let prevS = 0;
    return {
      cuadros, golpes, seg, ventana: N / fs, segGolpe: nGolpe / fs, desvio: () => Math.atan2(desvio[1], desvio[0]) / (2 * Math.PI), segundos: () => total / fs,
      sumar(x) {
        const todo = new Float32Array(cola.length + x.length); todo.set(cola); todo.set(x, cola.length); const sal = [];
        let i = fase; for (; i + nf <= todo.length; i += paso) { let s = 0; for (let j = 0; j < nf; j++) s += todo[i + j] * filtro[j]; sal.push(s); }
        cola = todo.slice(todo.length - (nf - 1)); fase = i - (todo.length - (nf - 1));
        for (let q = 0; q < sal.length;) {
          const n = Math.min(sal.length - q, salto - nuevos); bajo.copyWithin(0, n); bajo.set(sal.slice(q, q + n), N - n); q += n; nuevos += n; total += n;
          if (nuevos === salto) { nuevos = 0; cuadro(); }
        }
        for (const s of sal) { trozo.push(s - 0.6 * prevS); prevS = s; if (trozo.length === nGolpe) { golpe(trozo); trozo = []; } }
      },
    };
  }
  // 12 alturas (con sus armónicos descontados a medias) + 12 del bajo
  function croma(c, desvio) {
    const v = new Float32Array(24); if (!c.picos.length) return v; const mx = Math.max(...c.picos.map(p => p[1]));
    for (const [m, a] of c.picos) {
      const x = m - desvio, r = Math.round(x), lejos = Math.abs(x - r); if (lejos > 0.4) continue; const p = ((r % 12) + 12) % 12, w = Math.sqrt(a / mx) * (1 - lejos);
      v[p] += w * Math.exp(-((r - 60) ** 2) / 450); if (r < 53) v[12 + p] += (a / mx) * (r < 48 ? 1 : 0.6);
    }
    return v;
  }
  const norma = (v, d = 0, h = v.length) => { let s = 0; for (let i = d; i < h; i++) s += v[i] * v[i]; s = Math.sqrt(s) || 1; const o = new Float32Array(h - d); for (let i = d; i < h; i++) o[i - d] = v[i] / s; return o; };
  const TIPOS = { "": [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7] };
  const COSTO = { "": 0, m: 0, 7: 0.035, m7: 0.035, maj7: 0.035, sus4: 0.05 }; // ante la duda, el acorde simple
  const MODELOS = []; for (let r = 0; r < 12; r++) for (const t in TIPOS) {
    const v = new Float32Array(12); TIPOS[t].forEach((i, k) => { const w = k === 3 ? 0.75 : 1; [[0, 1], [7, 0.22], [4, 0.1]].forEach(([a, p]) => v[(r + i + a) % 12] += w * p); }); MODELOS.push({ r, t, v: norma(v) });
  }
  function puntajes(v) { // parecido de un croma de 24 con cada acorde
    const a = norma(v, 0, 12), b = norma(v, 12, 24);
    return MODELOS.map(m => { let s = 0; for (let i = 0; i < 12; i++) s += a[i] * m.v[i]; return s - COSTO[m.t] + 0.13 * b[m.r] + 0.03 * b[(m.r + 7) % 12]; });
  }
  function camino(cromas, cambio) { // Viterbi: cambiar de acorde cuesta
    if (!cromas.length) return []; let prev = null; const atras = [];
    cromas.forEach((v, i) => {
      const e = puntajes(v), c = typeof cambio === "function" ? cambio(i) : cambio; if (!prev) { prev = e; atras.push(null); return; }
      let mj = 0; prev.forEach((x, k) => { if (x > prev[mj]) mj = k; }); const de = []; const act = e.map((x, k) => { const q = prev[k] >= prev[mj] - c ? k : mj; de.push(q); return x + (q === k ? prev[k] : prev[mj] - c); }); prev = act; atras.push(de);
    });
    let k = prev.indexOf(Math.max(...prev)); const out = []; for (let i = cromas.length - 1; i >= 0; i--) { out[i] = k; if (atras[i]) k = atras[i][k]; } return out;
  }
  function pulsos(g, seg) { // tempo por autocorrelación y pulsos por programación dinámica
    const m = media(g), suave = g.map((_, i) => ((g[i - 1] || 0) + 2 * g[i] + (g[i + 1] || 0)) / 4 - m); const n = suave.length;
    const ac = lag => { let s = 0; const l = Math.floor(lag), f = lag - l; for (let i = l + 1; i < n; i++) s += suave[i] * (suave[i - l] * (1 - f) + suave[i - l - 1] * f); return s / (n - l); };
    let mejor = [-Infinity, 100]; for (let bpm = 55; bpm <= 190; bpm += 0.5) { const l = 60 / bpm / seg, p = (ac(l) + 0.5 * ac(2 * l) + 0.25 * ac(4 * l)) * Math.exp(-0.5 * (Math.log2(bpm / 105) / 0.75) ** 2); if (p > mejor[0]) mejor = [p, bpm]; }
    const T = 60 / mejor[1] / seg, sd = Math.sqrt(media(suave.map(x => x * x))) || 1, C = new Float32Array(n), P = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) { let b = 0, q = -1; for (let j = Math.max(0, Math.round(i - 2 * T)); j <= i - T / 2; j++) { const s = C[j] - 100 * Math.log((i - j) / T) ** 2; if (q < 0 || s > b) { b = s; q = j; } } C[i] = suave[i] / sd + (q >= 0 && b > 0 ? b : 0); P[i] = q >= 0 && b > 0 ? q : -1; }
    let f = n - 1; for (let i = Math.max(0, Math.floor(n - T)); i < n; i++) if (C[i] > C[f]) f = i; const out = []; for (let i = f; i >= 0; i = P[i]) out.unshift(i * seg);
    const dif = out.slice(1).map((x, i) => x - out[i]).sort((a, b) => a - b); return { bpm: dif.length ? 60 / dif[dif.length >> 1] : mejor[1], t: out };
  }
  const promedio = xs => { const v = new Float32Array(24); xs.forEach(x => { for (let i = 0; i < 24; i++) v[i] += x[i]; }); return v; };

  function analizar(E) {
    const niv = E.cuadros.map(c => c.rms).sort((a, b) => a - b), piso = Math.max(4e-4, (niv[Math.floor(niv.length * 0.9)] || 0) * 0.04);
    let ini = E.cuadros.findIndex(c => c.rms > piso), fin = E.cuadros.length; while (fin > 0 && E.cuadros[fin - 1].rms <= piso) fin--;
    if (ini < 0 || (fin - ini) * E.seg < 8) return { error: "corto" };
    const d = E.desvio(), todos = E.cuadros.map(c => croma(c, d));
    // el cuadro i mira 0,74 s hacia atrás: su centro está media ventana antes
    const atraso = E.ventana / 2, centro = i => (i + 1) * E.seg - atraso, t0 = ini * E.seg, t1 = fin * E.seg;
    const p = pulsos(E.golpes.slice(Math.floor(t0 / E.segGolpe), Math.floor(t1 / E.segGolpe)), E.segGolpe), ts = p.t.map(x => x + t0); if (ts.length < 9) return { error: "corto" };
    const porPulso = []; for (let i = 0; i < ts.length; i++) { const a = ts[i], b = ts[i + 1] ?? a + 60 / p.bpm; let xs = todos.filter((_, k) => centro(k) >= a + 0.1 && centro(k) < b + 0.05); if (!xs.length) xs = [todos[Math.min(todos.length - 1, Math.max(0, Math.round(((a + b) / 2 + atraso) / E.seg - 1)))]]; porPulso.push(promedio(xs)); }
    let k = camino(porPulso, 0.32);
    // compás: el tiempo donde más se cambia de acorde es el primero
    const cambia = k.map((x, i) => i > 0 && x !== k[i - 1] ? 1 : 0); let mc = { s: -1 }; const nCam = cambia.reduce((a, b) => a + b, 0) || 1;
    for (const n of [4, 3]) for (let f = 0; f < n; f++) { let s = 0; cambia.forEach((x, i) => { if (x && i % n === f) s++; }); s = (s / nCam - 1 / n) * (n === 3 ? 0.95 : 1); if (s > mc.s + 1e-9) mc = { s, n, f }; }
    if (mc.s < 0.15) mc = { s: mc.s, n: 4, f: mc.n === 4 ? mc.f : 0 };
    const n = mc.n; k = camino(porPulso, i => (i - mc.f + 4 * n) % n === 0 ? 0.2 : n === 4 && (i - mc.f + 8) % 4 === 2 ? 0.34 : 0.6);
    const mods = k.map(x => MODELOS[x]), conf = media(porPulso.map((v, i) => { const q = puntajes(v); return q[k[i]]; }));
    const compases = []; for (let i = mc.f ? mc.f - n : 0; i < mods.length; i += n) { const c = []; for (let j = 0; j < n; j++) c.push(mods[i + j] || (i + j < 0 ? mods[0] : mods[mods.length - 1])); if (i + n <= mods.length || mods.length - i >= n / 2) compases.push(c); }
    return { bpm: Math.round(p.bpm), compas: `${n}/4`, confianza: conf, segundos: t1 - t0, compases: compases.map(c => c.map(nombrador(mods))) };
  }
  function nombrador(mods) {
    const grados = new Float32Array(12); mods.forEach(m => TIPOS[m.t].forEach((x, j) => grados[(m.r + x) % 12] += j ? 0.7 : 1)); // bemoles o sostenidos según la escala que mejor entra
    let ton = 0, mx = -1; for (let r = 0; r < 12; r++) { const s = [0, 2, 4, 5, 7, 9, 11].reduce((a, x) => a + grados[(r + x) % 12], 0); if (s > mx) { mx = s; ton = r; } }
    const NOM = [5, 10, 3, 8, 1].includes(ton) ? NOTAS_B : NOTAS_S; return m => NOM[m.r] + m.t;
  }
  // Compases a texto: "| Am | F G |". El acorde que sigue igual no se repite; puntos cuando cambia fuera de la mitad
  function texto(R) {
    const comp = R.compases.map(c => { const n = c.length; if (c.every(x => x === c[0])) return c[0]; if (n === 4 && c[0] === c[1] && c[2] === c[3]) return `${c[0]} ${c[2]}`; return c.map((x, i) => i && x === c[i - 1] ? "." : x).join(" "); });
    const filas = []; for (let i = 0; i < comp.length; i += 4) { const f = `| ${comp.slice(i, i + 4).join(" | ")} |`, u = filas[filas.length - 1]; if (u && u[0] === f) u[1]++; else filas.push([f, 1]); }
    return [`Tempo: ${R.bpm} · Compás: ${R.compas}`, "", ...filas.map(([f, n]) => n > 1 ? `${f} x${n}` : f)].join("\n");
  }
  // Lo mismo, pero desde las notas de un MIDI: no hay que adivinar qué suena, sólo ponerle nombre al acorde
  function deNotas({ notas, compases, bpm, compas = [4, 4] }) {
    if (!notas.length || !compases.length) return { error: "corto" };
    const comp8 = compas[1] === 8 && compas[0] % 3 === 0, pulsos = comp8 ? compas[0] / 3 : compas[0]; bpm = comp8 ? bpm * 2 / 3 : bpm * compas[1] / 4; // el tempo del MIDI viene en negras
    const fin = Math.max(...notas.map(n => n.t + n.d)), porPulso = [];
    compases.forEach((a, i) => { const b = compases[i + 1] ?? a + pulsos * 60 / bpm; if (a >= fin) return; for (let j = 0; j < pulsos; j++) porPulso.push([a + (b - a) * j / pulsos, a + (b - a) * (j + 1) / pulsos]); });
    const orden = notas.slice().sort((x, y) => x.t - y.t); let hueco = null;
    const cromas = porPulso.map(([a, b]) => { const v = new Float32Array(24), sue = orden.filter(n => n.t < b - 0.02 && n.t + n.d > a + 0.02); if (!sue.length) return hueco || v; const bajo = Math.min(...sue.map(n => n.midi));
      sue.forEach(n => { const w = Math.min(b, n.t + n.d) - Math.max(a, n.t); v[n.midi % 12] += Math.sqrt(w) * (n.midi > 76 ? 0.6 : 1); if (n.midi <= bajo + 2 && n.midi < 60) v[12 + n.midi % 12] += w; }); return hueco = v; });
    const k = camino(cromas, i => i % pulsos === 0 ? 0.12 : pulsos === 4 && i % 4 === 2 ? 0.22 : 0.45), mods = k.map(x => MODELOS[x]), filas = [];
    for (let i = 0; i < mods.length; i += pulsos) filas.push(mods.slice(i, i + pulsos)); const nombre = nombrador(mods);
    return { bpm: Math.round(bpm), compas: compas.join("/"), segundos: fin, compases: filas.map(c => c.map(nombre)) };
  }
  // Acorde del último segundo, para mostrar mientras escucha
  function ahora(E) { const u = E.cuadros.slice(-8); if (u.length < 8 || media(u.map(c => c.rms)) < 4e-4) return ""; const d = E.desvio(), s = puntajes(promedio(u.map(c => croma(c, d)))), i = s.indexOf(Math.max(...s)); return s[i] < 0.6 ? "" : NOTAS_S[MODELOS[i].r] + MODELOS[i].t; }
  return { crear, analizar, deNotas, texto, ahora };
})();
if (typeof module !== "undefined") module.exports = EscuchaAcordes;
