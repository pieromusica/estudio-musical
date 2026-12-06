// =====================================================================
//  Cascada: notas que caen hacia el teclado, brillo y partículas.
//  También muestra lo que tocás en tu teclado MIDI (notas que suben).
// =====================================================================
const CAS = { raf: null, part: [], subidas: [], golpeadas: new Set(), ultimaPos: 0, lo: 36, hi: 96, tam: null };
const CAS_COLOR = { R: [196, 216, 255], L: [255, 214, 160], YO: [150, 235, 255], MAL: [255, 120, 120] };

function rangoCascada() {
  let lo = 36, hi = 96;
  if (P.pieza) { lo = Math.min(48, Math.floor((P.pieza.lo - 2) / 12) * 12); hi = Math.max(84, Math.ceil((P.pieza.hi + 2) / 12) * 12); }
  MIDI_IN.activas.forEach((_, m) => { lo = Math.min(lo, Math.floor(m / 12) * 12); hi = Math.max(hi, Math.ceil((m + 1) / 12) * 12); });
  CAS.lo = lo; CAS.hi = hi;
}
const esNegra = m => [1, 3, 6, 8, 10].includes(m % 12);
function geometria(w) {
  const blancas = []; for (let m = CAS.lo; m <= CAS.hi; m++) if (!esNegra(m)) blancas.push(m);
  const kw = w / blancas.length, g = {};
  blancas.forEach((m, i) => g[m] = { x: i * kw, w: kw, negra: false });
  for (let m = CAS.lo; m <= CAS.hi; m++) if (esNegra(m) && g[m - 1]) g[m] = { x: g[m - 1].x + kw * 0.68, w: kw * 0.64, negra: true };
  return { g, kw };
}

function iniciarCascada() {
  if (CAS.raf) return;
  const loop = () => {
    const cv = document.getElementById("pCasc");
    if (!cv || cv.offsetParent === null && !document.fullscreenElement) { CAS.raf = null; return; }
    dibujarCascada(cv);
    CAS.raf = requestAnimationFrame(loop);
  };
  CAS.raf = requestAnimationFrame(loop);
}

function rgba(c, a) { return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
// Estilos (se eligen en Partituras): cristal, neón, aurora o simple
const casEst = () => typeof casEstilo === "function" ? casEstilo() : "cristal";
const CAS_NEON = new Map([[CAS_COLOR.R, [70, 200, 255]], [CAS_COLOR.L, [255, 90, 200]], [CAS_COLOR.YO, [120, 255, 170]], [CAS_COLOR.MAL, [255, 70, 70]]]);
function gema(g, x, y, w, h, color, alpha, brillo) {
  if (h < 3) h = 3;
  const r = Math.min(6, w / 3, h / 2), est = casEst();
  if (est === "simple") { g.save(); g.fillStyle = rgba(color, 0.92 * alpha); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore(); return; }
  if (est === "neon") {
    const c = CAS_NEON.get(color) || color; g.save();
    g.shadowColor = rgba(c, alpha); g.shadowBlur = brillo * 1.4; g.fillStyle = rgba(c, 0.16 * alpha); g.strokeStyle = rgba(c, alpha); g.lineWidth = 2;
    g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, r); g.fill(); g.stroke();
    g.shadowBlur = 0; g.fillStyle = rgba([255, 255, 255], 0.9 * alpha); g.fillRect(x + 3, y + h - 3, w - 6, 2); g.restore(); return;
  }
  if (est === "aurora") {
    g.save(); const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, rgba(color, 0)); gr.addColorStop(0.7, rgba(color, 0.55 * alpha)); gr.addColorStop(1, rgba([255, 255, 255], 0.95 * alpha));
    g.shadowColor = rgba(color, 0.8 * alpha); g.shadowBlur = brillo; g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.restore(); return;
  }
  g.save();
  g.shadowColor = rgba(color, 0.9 * alpha); g.shadowBlur = brillo;
  const gr = g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, rgba([255, 255, 255], 0.95 * alpha)); gr.addColorStop(0.45, rgba(color, 0.55 * alpha)); gr.addColorStop(1, rgba([255, 255, 255], 0.8 * alpha));
  g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill();
  g.shadowBlur = 0;
  // Facetas: un marco interior y un reflejo, para que parezca un cristal
  g.strokeStyle = rgba([255, 255, 255], 0.85 * alpha); g.lineWidth = 1.2; g.beginPath(); g.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, r); g.stroke();
  if (w > 10 && h > 12) { g.fillStyle = rgba([20, 24, 34], 0.55 * alpha); g.beginPath(); g.roundRect(x + w * 0.22, y + Math.min(6, h * 0.2), w * 0.56, h - Math.min(12, h * 0.4), r / 2); g.fill();
    g.strokeStyle = rgba(color, 0.9 * alpha); g.stroke(); }
  g.restore();
}
function chispas(x, y, color, n = 14, fuerza = 1) {
  const est = casEst(); if (est === "simple") return;
  if (est === "neon") color = CAS_NEON.get(color) || color;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = (40 + Math.random() * 160) * fuerza;
    CAS.part.push({ x: x + (Math.random() - 0.5) * 10, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, max: 0.6 + Math.random() * 0.9, r: 0.6 + Math.random() * 1.8, color });
  }
  if (CAS.part.length > 450) CAS.part.splice(0, CAS.part.length - 450);
}

let casUltimo = performance.now();
function dibujarCascada(cv) {
  const ahora = performance.now(), dt = Math.min(0.05, (ahora - casUltimo) / 1000); casUltimo = ahora;
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  rangoCascada();
  const { g: geo, kw } = geometria(w);
  const kh = Math.min(130, Math.max(70, kw * 4.6)), H = h - kh;

  // Fondo
  const est = casEst();
  if (est === "simple") { g.fillStyle = "#10131b"; g.fillRect(0, 0, w, h); }
  else if (est === "neon") { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(70,200,255,0.07)"; g.lineWidth = 1; for (let y = (ahora / 40) % 32; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
  else {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#04050a"); bg.addColorStop(1, est === "aurora" ? "#071018" : "#0b0e17");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (est === "aurora") { // luces del norte que se mueven despacio
      const s = ahora / 1000;
      [[[40, 220, 170], 0.18, 0.13], [[120, 90, 255], 0.55, 0.09], [[60, 160, 255], 0.85, 0.11]].forEach(([c, px, vel], i) => {
        const cx = w * (px + 0.12 * Math.sin(s * vel * 2 + i)), cy = H * (0.25 + 0.1 * Math.cos(s * vel * 3 + i)), rad = Math.max(w, H) * 0.45;
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad); rg.addColorStop(0, rgba(c, 0.22)); rg.addColorStop(1, rgba(c, 0));
        g.fillStyle = rg; g.fillRect(0, 0, w, H);
      });
    }
  }
  g.strokeStyle = est === "neon" ? "rgba(70,200,255,0.12)" : "rgba(255,255,255,0.07)"; g.lineWidth = 1;
  for (let m = CAS.lo; m <= CAS.hi; m++) if (m % 12 === 0 && geo[m]) { g.beginPath(); g.moveTo(geo[m].x + 0.5, 0); g.lineTo(geo[m].x + 0.5, H); g.stroke(); }

  const luces = new Map(); // midi -> color
  // Notas de la pieza que caen
  if (P.pieza) {
    const pos = P.pos, pxs = H / 3.2;
    if (pos < CAS.ultimaPos - 0.05) CAS.golpeadas.clear();
    CAS.ultimaPos = pos;
    const ns = P.pieza.notas;
    for (let i = 0; i < ns.length; i++) {
      const n = ns[i]; if (n.t > pos + 3.3) break; if (n.t + n.d < pos - 0.3) continue;
      const k = geo[n.midi]; if (!k) continue;
      const yb = H - (n.t - pos) * pxs, yt = yb - n.d * pxs;
      const mia = P.espera && manoMia(n.mano);
      const color = CAS_COLOR[n.mano] || CAS_COLOR.R, alpha = audibleCas(n) || mia ? 1 : 0.4;
      const ancho = k.negra ? k.w : kw * 0.86, x = k.negra ? k.x : k.x + kw * 0.07;
      g.save(); g.beginPath(); g.rect(0, 0, w, H); g.clip();
      gema(g, x, yt, ancho, Math.max(4, yb - yt - 2), color, alpha, (n.t <= pos && n.t + n.d > pos ? 28 : 12) * (0.6 + 0.8 * (n.vel ?? 0.6))); // brillo según la fuerza (dinámica)
      g.restore();
      if (n.t <= pos && n.t + n.d > pos) {
        luces.set(n.midi, color);
        if (!CAS.golpeadas.has(i)) { CAS.golpeadas.add(i); chispas(k.x + k.w / 2, H, color, mia ? 6 : 14, 0.9); }
      }
    }
  }
  // Lo que tocás vos: cristales que suben
  MIDI_IN.activas.forEach((info, m) => luces.set(m, info.mal ? CAS_COLOR.MAL : CAS_COLOR.YO));
  CAS.subidas = CAS.subidas.filter(s => s.yb > -10);
  for (const s of CAS.subidas) {
    const k = geo[s.midi]; if (!k) continue;
    if (s.sostenida && MIDI_IN.activas.has(s.midi)) { s.h += 140 * dt; s.yb = H - 3; } else { s.sostenida = false; s.yb -= 150 * dt; }
    const ancho = k.negra ? k.w : kw * 0.8, x = k.negra ? k.x : k.x + kw * 0.1;
    const alpha = Math.max(0.1, Math.min(1, s.yb / H + 0.15));
    g.save(); g.beginPath(); g.rect(0, 0, w, H); g.clip();
    gema(g, x, s.yb - s.h, ancho, s.h, s.mal ? CAS_COLOR.MAL : CAS_COLOR.YO, alpha, 20);
    g.restore();
  }

  // Partículas con líneas tipo constelación
  g.save(); g.globalCompositeOperation = "lighter";
  const vivos = [];
  for (const p of CAS.part) {
    p.vida += dt; if (p.vida > p.max) continue;
    p.vx *= 0.985; p.vy = p.vy * 0.985 - 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const a = 1 - p.vida / p.max; vivos.push(p);
    g.fillStyle = rgba(p.color, a); g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
  }
  CAS.part = vivos;
  g.lineWidth = 0.6;
  const lim = Math.min(vivos.length, 220);
  for (let i = 0; i < lim; i++) for (let j = i + 1; j < lim; j++) {
    const a = vivos[i], b = vivos[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
    if (d2 < 900) { g.strokeStyle = rgba(a.color, (1 - d2 / 900) * 0.35 * (1 - a.vida / a.max)); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }
  }
  // Destellos sobre las teclas que suenan
  luces.forEach((c, m) => { const k = geo[m]; if (!k) return; const cx = k.x + k.w / 2;
    const rg = g.createRadialGradient(cx, H, 0, cx, H, kw * 2.4); rg.addColorStop(0, rgba([255, 255, 255], 0.95)); rg.addColorStop(0.25, rgba(c, 0.55)); rg.addColorStop(1, rgba(c, 0));
    g.fillStyle = rg; g.fillRect(cx - kw * 2.4, H - kw * 2.4, kw * 4.8, kw * 4.8); });
  g.restore();

  // Teclado
  g.fillStyle = "#161a24"; g.fillRect(0, H, w, kh);
  g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(0, H, w, 2);
  for (let m = CAS.lo; m <= CAS.hi; m++) { const k = geo[m]; if (!k || k.negra) continue;
    const c = luces.get(m); const gr = g.createLinearGradient(0, H, 0, h);
    if (c) { gr.addColorStop(0, rgba([255, 255, 255], 1)); gr.addColorStop(1, rgba(c, 1)); } else { gr.addColorStop(0, "#d9dbe2"); gr.addColorStop(1, "#ffffff"); }
    g.fillStyle = gr; g.beginPath(); g.roundRect(k.x + 1, H + 3, k.w - 2, kh - 5, [0, 0, 4, 4]); g.fill(); }
  for (let m = CAS.lo; m <= CAS.hi; m++) { const k = geo[m]; if (!k || !k.negra) continue;
    const c = luces.get(m); g.fillStyle = c ? rgba(c, 1) : "#0d0f15";
    g.beginPath(); g.roundRect(k.x, H + 2, k.w, kh * 0.62, [0, 0, 3, 3]); g.fill(); }
  g.fillStyle = "rgba(0,0,0,0.35)"; g.font = `${Math.max(8, Math.min(11, kw * 0.45))}px system-ui`; g.textAlign = "center";
  for (let m = CAS.lo; m <= CAS.hi; m++) if (m % 12 === 0 && geo[m]) g.fillText(`Do${m / 12 - 1}`, geo[m].x + kw / 2, h - 8);
}
const manoMia = mano => P.yoToco === "ambas" || (P.yoToco === "derecha" ? mano === "R" : mano === "L");
const audibleCas = n => typeof audible === "function" ? audible(n) : true;

// Eventos del teclado MIDI → efectos
MIDI_IN.oyentes.add((tipo, midi) => {
  if (tipo !== "on") return;
  const cv = document.getElementById("pCasc"); if (!cv) return;
  const w = cv.clientWidth, h = cv.clientHeight; const { g, kw } = geometria(w); const k = g[midi]; if (!k) return;
  const H = h - Math.min(130, Math.max(70, kw * 4.6));
  const mal = MIDI_IN.activas.get(midi)?.mal;
  CAS.subidas.push({ midi, h: 6, yb: H - 3, sostenida: true, mal });
  chispas(k.x + k.w / 2, H, mal ? CAS_COLOR.MAL : CAS_COLOR.YO, 18, 1.1);
});
