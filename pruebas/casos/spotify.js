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
    d.nube.poner("ana", "Ana"); await llega(d.p, d.url, { spotify: ID, titulo: "Tema <b>nuevo</b>", artista: "Nadie" }); await d.entrar("Ana", { bienvenida: false }); await d.p.click("#bOk"); await esperar(d.p, "recibida"); // no pasa por Hoy: va directo a la canción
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
  { nombre: "Spotify: propone el artista y las versiones de internet", opciones: { pantalla: "celu" }, correr: async ({ d, espero }) => {
    const p = await d.entrar(), n = (t, a) => ({ trackName: t, artistName: a });
    await p.route("https://itunes.apple.com/**", r => r.fulfill({ json: { results: [n("Tema Nuevo", "Ana & Beto"), n("Tema nuevo (En vivo)", "Ana & Beto"), n("Otro tema", "Nadie"), n("Tema nuevo", "Tribute Band")] } }));
    await p.addInitScript(() => { document.addEventListener("DOMContentLoaded", () => document.documentElement.dataset.estudioExt = "1.1"); // hace de extensión
      addEventListener("message", ev => { const m = ev.data; if (m?.para !== "estudio-ext") return; const v = (titulo, artista, url) => ({ titulo, artista, url, tipo: "acordes" }), u = "https://acordes.lacuerda.net/";
        postMessage({ para: "estudio-app", n: m.n, r: m.pide === "traer" ? "[Intro]\nC  G  Am\n<b>la</b>" : m.pide === "buscar" ? [v("Tema nuevo", "Otra Persona", u + "b"), v("Tema <i>nuevo", "Ana", u + "ana/tema_nuevo.shtml"), v("Nuevo", "Ana", u + "c"), v("Tema nuevo", "Ana", "javascript:alert(1)")] : null }, "*"); }); });
    await llega(p, d.url, { titulo: "Tema nuevo" }); await esperar(p, "recibida"); await p.waitForSelector("[data-rb-art]");
    espero(await p.locator("[data-rb-art]").count() === 1, "propone un solo artista, sin tributos ni otros temas"); await p.click("[data-rb-art]"); await p.waitForFunction(() => RB.versiones && !RB.versiones.buscando);
    const vs = await p.$$eval(".rb-web .list .lrow", fs => fs.map(f => f.querySelector("b").textContent + f.querySelectorAll("button").length)); espero(JSON.stringify(vs) === JSON.stringify(["Tema <i>nuevo1"]), `lista las que corresponden (${vs})`);
    espero((await p.getAttribute(".rb-web .row a", "href")).includes("Tema%20nuevo%20Ana%20%26%20Beto"), "los enlaces buscan título y artista");
    await p.evaluate(() => { location.hash = "#enviar?" + new URLSearchParams({ texto: "C   G\nla la", titulo: "Pagina", fuente: "https://acordes.lacuerda.net/a" }); }); await p.waitForSelector("#cnTxt");
    espero(await p.inputValue("#cnTit") === "Tema nuevo" && await p.inputValue("#cnTxt") === "C   G\nla la", "lo traído entra al editor con el título de la canción"); await p.click("#cnGuardar"); await p.waitForFunction(() => CN.vista === "ver"); espero(await p.isVisible('a[href="https://acordes.lacuerda.net/a"]'), "queda el enlace a la página");
    await p.evaluate(() => rbProcesar({ titulo: "Tema nuevo", artista: "Ana, Beto", id: "", corto: "" })); await p.waitForFunction(() => CN.vista === "ver"); await p.evaluate(() => { db.canciones = []; rbProcesar({ titulo: "Tema nuevo", artista: "Ana", id: "", corto: "" }); }); await p.click("[data-rb-traer]"); await p.waitForFunction(() => CN.vista === "ver");
    espero(await p.evaluate(() => cnActual().texto.includes("C  G  Am") && cnActual().fuente.url.endsWith("tema_nuevo.shtml") && db.canciones.length === 1), "Traer guarda la versión elegida"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Spotify: avisa si la extensión es la vieja", opciones: { pantalla: "compu" }, correr: async ({ d, espero }) => {
    const p = await d.entrar(); await p.evaluate(() => { location.hash = "#enviar?titulo=Tema+nuevo&artista=Ana"; }); await esperar(p, "recibida"); espero((await p.textContent("#view")).includes("Tu extensión es la versión anterior"), "avisa y dice cómo actualizarla");
    await p.evaluate(() => { document.documentElement.dataset.estudioExt = "1.2"; render(); }); espero(!(await p.textContent("#view")).includes("versión anterior"), "con la nueva no avisa");
  } },
  { nombre: "Cifrado: lee todos los acordes aunque el texto copiado traiga caracteres invisibles", opciones: { pantalla: "compu" }, correr: async ({ d, espero }) => {
    const p = await d.entrar(), r = await p.evaluate(() => {
      const L = ["Tom :G#", "Intro: (G# - Fm7 - C#maj7 - C#m7) X 2", "", "G#        Fm7", "  una letra de prueba", "Cm7       Fm7", "otra letra más", "G#", "      C#m7(b5)", "y una (con aclaración) final"], ver = t => { const x = leerCancion(t); return JSON.stringify([x.lineas.map(o => o.t), x.acordes.map(a => a.txt), x.lineas.flatMap(o => (o.segs || []).map(s => s.col))]); };
      const bien = ver(L.join("\n"));
      return { bien, iguales: ["\u200b", "\ufeff", "\u2060", "\u00ad"].map(c => ver(L.map(l => c + l).join("\n")) === bien), mayus: leerCancion("SOL#  FAm7  LAm/DO#\nLA CASA DE MI AMOR").acordes.map(a => a.txt).join(" "), duros: ver(L.join("\n").replace(/ /g, "\u00a0")) === bien, acs: leerCancion(L.join("\n")).acordes.length }; });
    espero(r.acs === 10, `lee los 10 acordes, también los que están entre paréntesis: ${r.bien}`); espero(r.iguales.every(Boolean), `con caracteres invisibles da lo mismo: ${r.iguales}`); espero(r.mayus === "Sol# Fam7 Lam/Do#", `solfeo en mayúsculas: ${r.mayus}`); espero(r.duros, "con espacios duros da lo mismo");
  } },
  { nombre: "Spotify: arma el cifrado con un MIDI", opciones: { pantalla: "compu" }, correr: async ({ d, espero }) => {
    const p = await d.entrar(); await llega(p, d.url, { spotify: ID, titulo: "Tema nuevo", artista: "Nadie" }); await esperar(p, "recibida");
    const ev = [[0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20], [0, 0xff, 0x58, 4, 4, 2, 24, 8]]; // Am F | C G7, a 120, con el bajo
    [[45, 57, 60, 64], [41, 57, 60, 65], [36, 55, 60, 64], [43, 55, 59, 65]].flatMap(a => [a, a]).concat([[45, 57, 60, 64], [45, 57, 60, 64]]).forEach(a => { a.forEach(m => ev.push([0, 0x90, m, 80])); a.forEach((m, i) => ev.push([i ? 0 : 96, 0x80, m, 0])); }); ev.push([0, 0xff, 0x2f, 0]);
    const t = ev.flat(), u32 = n => [n >> 24 & 255, n >> 16 & 255, n >> 8 & 255, n & 255], buffer = Buffer.from([..."MThd"].map(c => c.charCodeAt(0)).concat(u32(6), [0, 0, 0, 1, 0, 96], [..."MTrk"].map(c => c.charCodeAt(0)), u32(t.length), t));
    await p.setInputFiles("#rbTabF", { name: "tema.mid", mimeType: "audio/midi", buffer }); await esperar(p, "ver"); const c = await p.evaluate(() => cnActual());
    espero(/Tempo: 120 · Compás: 4\/4\n\n\| Am F \| C G7? \| Am/.test(c.texto), `acordes del MIDI (${c.texto})`); espero(c.fuente.tipo === "midi" && c.spotify === ID, "queda con su link"); espero(await p.evaluate(() => P.pieza.notas.length === 40), "y abierto en Partituras"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Spotify: sin sonido no inventa acordes", correr: async ({ espero }) => { const e = EscuchaAcordes.crear(48000); for (let i = 0; i < 200; i++) e.sumar(new Float32Array(4096)); espero(EscuchaAcordes.analizar(e).error === "corto", "avisa que no escuchó nada"); } },
];
