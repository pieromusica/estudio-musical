// Canciones mandadas desde Spotify: la que ya está se abre; la que no, se genera escuchándola
const EscuchaAcordes = require("../../escucha-acordes.js");
const ID = "0123456789abcdefghijAB"; // link inventado
const llega = (p, url, q) => p.goto(`${url}/index.html?${new URLSearchParams(q)}`);
const esperar = (p, vista) => p.waitForFunction(v => tab === "canciones" && CN.vista === v && RB.estado !== "buscando" || (v === "ver" && CN.vista === "ver" && tab === "canciones"), vista);
module.exports = [
  { nombre: "Spotify: la canción que ya está se abre", opciones: { pantalla: "celu" }, correr: async ({ d, espero }) => {
    const p = await d.entrar(); await p.evaluate(id => { db.canciones = [{ id: "c1", titulo: "Mi tema", artista: "Alguien", texto: "C G", creada: "", editada: "", spotify: id }]; guardar(); }, ID); await p.waitForTimeout(300);
    await llega(p, d.url, { text: `Escuchá esto https://open.spotify.com/intl-es/track/${ID}?si=abc` }); await esperar(p, "ver"); // así comparte Android
    espero(await p.evaluate(() => CN.id === "c1" && db.canciones.length === 1), "abre la que ya estaba, sin repetirla"); espero(!(await p.evaluate(() => location.search)), "la dirección queda limpia");
    await p.evaluate(() => { location.hash = "#enviar?titulo=Mi+tema+-+En+Vivo&artista=Alguien"; }); await p.waitForTimeout(600); espero(await p.evaluate(() => CN.vista === "ver" && CN.id === "c1"), "la reconoce por título y artista, sin recargar");
    espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Spotify: abre el cifrado del cancionero", opciones: { pantalla: "compu" }, correr: async ({ d, espero }) => {
    const p = await d.entrar(); const x = await p.evaluate(async () => { const x = SP_CATALOGO.find(x => x[2] && x[1] && !armDe(x)); await PDFS.put("_cifrados", { canciones: [{ t: x[0], a: x[1], g: x[3], texto: "| Am | F |", libro: "Libro de prueba", pag: 3 }] }); return x; });
    await llega(p, d.url, { spotify: x[2], titulo: x[0], artista: x[1] }); await esperar(p, "ver");
    espero(await p.evaluate(id => { const c = cnActual(); return c.fuente.libro === "Libro de prueba" && c.spotify === id && db.canciones.length === 1; }, x[2]), "entra con el cifrado y el link");
    await llega(p, d.url, { titulo: x[0], artista: "Otro Totalmente Distinto" }); await esperar(p, "recibida"); espero(await p.locator("[data-rb-op]").count() >= 1, "mismo título y otro artista: pregunta"); espero(await p.evaluate(() => db.canciones.length === 1), "y no agrega nada sola");
    espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Spotify: espera a que se ingrese a la cuenta", opciones: { pantalla: "celu" }, correr: async ({ d, espero }) => {
    d.nube.poner("ana", "Ana"); await llega(d.p, d.url, { spotify: ID, titulo: "Tema <b>nuevo</b>", artista: "Nadie" }); await d.entrar("Ana"); await esperar(d.p, "recibida");
    espero((await d.p.textContent("#view h1")) === "Tema <b>nuevo</b>", "muestra el título tal cual, sin interpretarlo"); espero(await d.p.isVisible("#rbMic"), "ofrece escucharla");
  } },
  { nombre: "Spotify: genera el cifrado escuchando", opciones: { pantalla: "compu" }, correr: async ({ d, espero }) => {
    const p = await d.entrar(); await llega(p, d.url, { spotify: ID, titulo: "Tema nuevo", artista: "Nadie" }); await esperar(p, "recibida");
    await p.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { // un "micrófono" que toca C G Am F, un compás cada uno, a 120
      const c = new AudioContext(), sal = c.createMediaStreamDestination(), t0 = c.currentTime + 0.3;
      for (let b = 0; b < 48; b++) { const a = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]][Math.floor(b / 4) % 4]; [a[0] - 12, ...a, ...a.map(x => x + 12)].forEach(m => { const o = c.createOscillator(), g = c.createGain(), t = t0 + b / 2; o.type = "triangle"; o.frequency.value = 440 * 2 ** ((m - 69) / 12); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.01, t + 0.45); o.connect(g); g.connect(sal); o.start(t); o.stop(t + 0.48); }); }
      window.micro = sal.stream; return sal.stream; }; });
    await p.click("#rbMic"); await p.waitForFunction(() => RB.oye?.sono > 17, null, { timeout: 30000 }); await p.click("#escFin"); await esperar(p, "ver");
    const c = await p.evaluate(() => cnActual()); espero(/\| C \| G \| Am \| F \|/.test(c.texto), `saca los acordes (${c.texto})`); espero(/Tempo: 1(19|20|21)/.test(c.texto), "y el tempo"); espero(c.fuente.tipo === "escucha" && c.spotify === ID, "queda guardada con su link");
    espero(await p.evaluate(() => window.micro.getTracks().every(t => t.readyState === "ended")), "suelta el micrófono"); espero(await p.isVisible(".gr-compas"), "se ve en la grilla"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Spotify: sin sonido no inventa acordes", correr: async ({ espero }) => { const e = EscuchaAcordes.crear(48000); for (let i = 0; i < 200; i++) e.sumar(new Float32Array(4096)); espero(EscuchaAcordes.analizar(e).error === "corto", "avisa que no escuchó nada"); } },
];
