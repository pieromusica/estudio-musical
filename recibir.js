// =====================================================================
//  Recibir una canción desde Spotify: la extensión de Chrome/Edge
//  (carpeta extension/), el menú Compartir del celular o un link pegado.
//  Si ya está en tus canciones o en tus cancioneros se abre; si no, se
//  genera el cifrado escuchándola (escucha-acordes.js).
//  También busca versiones en internet para elegir (La Cuerda, con la extensión;
//  en los demás sitios, un acceso directo) y lee el MIDI que da Songsterr Plus.
//  Entrada: ?spotify=ID o link &titulo= &artista= (o lo mismo después de #enviar?).
// =====================================================================
const CLAVE_RB = "estudio-musical-recibida"; // sessionStorage: sobrevive a la pantalla de ingreso
const RB = { artistas: [], versiones: null, r: null, estado: "", opciones: [], oye: null, error: "", turno: 0 };
const RB_EXT = "extension/estudio-musical-spotify.zip";

// "Let It Be - Remastered 2009" y "Tema (feat. X)" → el título como figura en un cancionero
const rbTitulo = t => String(t || "").replace(/\s+[-–—]\s+[^-–—]*\b(remaster\w*|remix|mix|live|en vivo|ao vivo|en directo|version|versión|edit|mono|stereo|ac[uú]stic\w*|unplugged|bonus|single|deluxe|demo|sesi[oó]n|session)\b.*$/i, "").replace(/\s*[([](feat|ft|con|with)\b[^)\]]*[)\]]/i, "").trim();
function rbLeer(params) {
  const g = k => (params.get(k) || "").trim().slice(0, 300), junto = [g("spotify"), g("url"), g("text"), g("title")].join(" ");
  const id = spotifyId(g("spotify")) || spotifyId(junto), corto = junto.match(/https:\/\/(?:spotify\.link|spotify\.app\.link)\/[\w-]+/)?.[0] || "";
  const texto = (params.get("texto") || "").slice(0, 60000), url = /^https:\/\//.test(g("fuente")) ? g("fuente") : "";
  return id || corto || g("titulo") || texto.trim() ? { id, corto, titulo: rbTitulo(g("titulo")), artista: g("artista"), ...(texto.trim() ? { texto, url } : {}) } : null;
}
function rbTomarDireccion() {
  const enHash = location.hash.startsWith("#enviar?"), texto = enHash ? location.hash.slice(8) : location.search.slice(1); if (!texto) return;
  const r = rbLeer(new URLSearchParams(texto)); if (!r) return; if (enHash) r.porExt = true; // así manda la extensión
  history.replaceState(null, "", location.pathname); try { sessionStorage.setItem(CLAVE_RB, JSON.stringify(r)); } catch (e) {}
  rbEsperar(r);
}
// Espera a que la cuenta esté abierta y comparada con la nube: antes, lo que se agregue podría pisarse
let rbReloj = 0;
function rbEsperar(r) {
  clearInterval(rbReloj);
  const ver = () => { if (!cuentaActiva() || tab === "ingreso" || !db.ajustes?.configurado || (nubeLista() && !CUENTA.sincronizado)) return; clearInterval(rbReloj); try { sessionStorage.removeItem(CLAVE_RB); } catch (e) {} rbProcesar(r); };
  rbReloj = setInterval(ver, 200); ver();
}

const rbMias = r => cnLista().find(c => r.id && c.spotify === r.id) || (r.titulo && r.artista ? cnLista().find(c => c.artista && spNorm(rbTitulo(c.titulo)) === spNorm(r.titulo) && spMismoArtista(c.artista, r.artista)) : null);
// Filas del catálogo: por link (seguro), por título y artista, o sólo por título (hay que preguntar)
function rbCatalogo(r) {
  const t = spNorm(r.titulo), porId = r.id ? SP_CATALOGO.filter(x => x[2] === r.id) : []; if (porId.length) return { seguras: porId, dudosas: [] };
  const mismas = t ? SP_CATALOGO.filter(x => spNorm(x[0]) === t) : []; if (!r.artista) return { seguras: [], dudosas: mismas };
  const seguras = mismas.filter(x => (x[1] && spMismoArtista(x[1], r.artista)) || (x[4] && spMismoArtista(x[4], r.artista))); return { seguras, dudosas: seguras.length ? [] : mismas };
}
function rbAbrir(c) { if (typeof ARM_LIBRO !== "undefined" && c.fuente?.libro === ARM_LIBRO) CN.grilla = true; CN.id = c.id; CN.vista = "ver"; CN.scroll = 0; CN.borrador = null; RB.r = null; irA("canciones"); }
function rbAbrirFila(x, r) {
  const cf = cifDe(x), c = cnDeCancionero({ titulo: x[0], artista: x[1] || x[4] || "", texto: cf.texto, libro: cf.libro, pag: cf.pag, spotify: r.id || x[2] });
  if (r.id && !c.spotify) { c.spotify = r.id; guardar(); } toast(cf.libro === (typeof ARM_LIBRO !== "undefined" ? ARM_LIBRO : "") ? "Está en las armonías de la app" : "Está en tus cancioneros"); rbAbrir(c);
}
// La extensión, si está instalada en este navegador, deja una marca en la página y contesta mensajes (extension/…/app.js)
const rbHayExt = () => !!document.documentElement.dataset.estudioExt;
function rbPedirExt(pide, datos) {
  if (!rbHayExt()) return Promise.resolve(null); const n = uid();
  return new Promise(ok => {
    const fin = x => { clearTimeout(t); removeEventListener("message", oir); ok(x); }, t = setTimeout(() => fin(null), 12000);
    const oir = ev => { if (ev.source === window && ev.origin === location.origin && ev.data?.para === "estudio-app" && ev.data.n === n) fin(ev.data.r ?? null); };
    addEventListener("message", oir); postMessage({ para: "estudio-ext", n, pide, ...datos }, location.origin);
  });
}
const rbEsta = r => RB.r === r && !RB.oye && RB.estado === "generar" && tab === "canciones" && CN.vista === "recibida";
// El enlace de Spotify no dice el artista: con la extensión se lee de la página de la canción; si no, se proponen los de iTunes
async function rbArtistas(r) {
  RB.artistas = []; if (r.artista || !r.titulo) return;
  try {
    const q = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ term: r.titulo, entity: "song", limit: "40", country: "AR" })}`, { signal: AbortSignal.timeout(8000) }), t = spNorm(r.titulo);
    const de = (await q.json()).results.filter(x => spNorm(rbTitulo(x.trackName)) === t && !/karaoke|tribut|cover|piano|instrumental|lullab|made famous/i.test(x.artistName + x.trackName)).map(x => x.artistName);
    if (RB.r === r && !r.artista) { RB.artistas = [...new Set(de)].slice(0, 5); if (rbEsta(r)) render(); }
  } catch (e) {}
}
// Versiones publicadas de la canción: [{ titulo, artista, url, tipo }]
async function rbVersiones(r) {
  if (!rbHayExt() || !r.titulo) { RB.versiones = null; return; } const clave = `${r.titulo}|${r.artista}`; if (RB.versiones?.clave === clave) return;
  const V = RB.versiones = { clave, buscando: true, lista: [] }; if (rbEsta(r)) render();
  const res = await rbPedirExt("buscar", { titulo: r.titulo, artista: r.artista }), t = spNorm(r.titulo), pal = t.split(" ");
  V.buscando = false; V.fallo = !Array.isArray(res);
  V.lista = (Array.isArray(res) ? res : []).filter(x => /^https:\/\/acordes\.lacuerda\.net\//.test(x.url)).filter(x => { const y = spNorm(x.titulo).split(" "); return pal.every(p => y.includes(p)) && (!r.artista || spMismoArtista(x.artista, r.artista) || spNorm(x.titulo) === t); })
    .sort((a, b) => r.artista ? spMismoArtista(b.artista, r.artista) - spMismoArtista(a.artista, r.artista) : 0).slice(0, 12);
  if (r.artista && V.lista.some(x => spMismoArtista(x.artista, r.artista))) V.lista = V.lista.filter(x => spMismoArtista(x.artista, r.artista)); // si está la del artista, las demás sobran
  if (RB.versiones === V && rbEsta(r)) render();
}
// Elegir una versión de La Cuerda: la extensión lee la página y la canción queda guardada con el enlace a la fuente
async function rbTraer(i) {
  const r = RB.r, V = RB.versiones, x = V?.lista[i]; if (!x || V.trayendo) return; V.trayendo = x.url; RB.error = ""; render();
  const t = await rbPedirExt("traer", { url: x.url }); V.trayendo = ""; if (RB.r !== r || RB.versiones !== V) return;
  if (typeof t !== "string" || !leerCancion(t).acordes.length) { RB.error = "No pude traer esa versión. Abrila en La Cuerda con el enlace y tocá ahí «Traer a Estudio Musical»."; if (rbEsta(r)) render(); return; }
  const ahora = new Date().toISOString(), c = { id: uid(), titulo: r.titulo || x.titulo, artista: r.artista || x.artista, texto: t.slice(0, 60000), trans: 0, capo: null, creada: ahora, editada: ahora, fuente: { tipo: "pegada", url: x.url }, ...(r.id ? { spotify: r.id } : {}) };
  cnLista().push(c); guardar(); CN.grilla = false; rbAbrir(c); toast("Listo: la versión de La Cuerda está en tus canciones");
}
const RB_SITIOS = [["Songsterr", q => `https://www.songsterr.com/?pattern=${q}`], ["Cifra Club", q => `https://www.cifraclub.com/?q=${q}`], ["Ultimate Guitar", q => `https://www.ultimate-guitar.com/search.php?search_type=title&value=${q}`], ["La Cuerda", q => `https://acordes.lacuerda.net/busca.php?exp=${q}`]];
const rbLink = (r, i) => RB_SITIOS[i][1](encodeURIComponent([r.titulo, i === 3 ? "" : r.artista].filter(Boolean).join(" ")));
function rbGuardarNueva(R, fuente) {
  const r = RB.r, ahora = new Date().toISOString(), c = { id: uid(), titulo: r.titulo || "Canción de Spotify", artista: r.artista || "", texto: EscuchaAcordes.texto(R), trans: 0, capo: null, creada: ahora, editada: ahora, fuente, ...(r.id ? { spotify: r.id } : {}) };
  cnLista().push(c); guardar(); CN.grilla = true; rbAbrir(c);
}
// El archivo que se baja de Songsterr: del MIDI salen los acordes; el MusicXML se abre en Partituras
async function rbArchivoTab(f) {
  if (!/\.midi?$/i.test(f.name)) { if (!/\.(mxl|musicxml|xml)$/i.test(f.name)) return toast("Elegí el archivo MIDI o MusicXML"); irA("partituras"); return abrirArchivo(f); }
  let R, p; try { p = leerMIDI(await f.arrayBuffer(), RB.r.titulo || f.name.replace(/\.[^.]+$/, "")); R = EscuchaAcordes.deNotas({ notas: p.notas, compases: p.compases, bpm: p.bpm, compas: p.compas }); } catch (e) { RB.error = "No pude leer ese MIDI."; return render(); }
  if (R.error) { RB.error = "Ese MIDI no tiene notas para sacar acordes."; return render(); }
  pPausa(); Object.assign(P, { fuente: null, osmd: null, pieza: p, panel: "cascada", tituloArchivo: p.titulo, pos: 0, loop: null, pasoIdx: 0 }); // queda abierto en Partituras
  rbGuardarNueva(R, { tipo: "midi" }); toast("Listo. El MIDI quedó abierto en Partituras");
}
async function rbNombre(r) { // el título, si no vino: servicio público de Spotify, sin cuenta (no dice el artista)
  if (r.titulo || (!r.id && !r.corto)) return;
  try {
    const q = await fetch("https://open.spotify.com/oembed?url=" + encodeURIComponent(r.id ? `https://open.spotify.com/track/${r.id}` : r.corto), { signal: AbortSignal.timeout(8000) }); if (!q.ok) return;
    const j = await q.json(); r.titulo = rbTitulo(j.title); if (!r.id) r.id = spotifyId(String(j.iframe_url || j.html || "").match(/track\/[A-Za-z0-9]{22}/)?.[0]?.replace("track/", "spotify:track:"));
  } catch (e) {}
}
async function rbProcesar(r) {
  if (r.texto) { const a = RB.r || {}; CN.borrador = { titulo: a.titulo || r.titulo, artista: a.artista || r.artista, texto: r.texto, spotify: a.id || r.id, url: r.url }; CN.id = null; CN.vista = "nueva"; escCancelar(); irA("canciones"); return; } // traído desde un sitio de acordes: se revisa antes de guardar
  escCancelar(); const turno = ++RB.turno; Object.assign(RB, { r, estado: "buscando", opciones: [], error: "", artistas: [], versiones: null }); CN.vista = "recibida"; irA("canciones");
  await Promise.all([rbNombre(r), CIF.mapa ? null : cifCargar(), r.id && !r.artista ? rbPedirExt("artista", { id: r.id }).then(a => { if (typeof a === "string" && !r.artista) r.artista = a.slice(0, 200); }) : null]); if (turno !== RB.turno || RB.r !== r) return;
  if (!r.artista && r.id) r.artista = SP_CATALOGO.find(x => x[2] === r.id)?.[1] || "";
  rbBuscar();
}
function rbBuscar() {
  const r = RB.r, mia = rbMias(r); if (mia) { if (r.id && !mia.spotify) { mia.spotify = r.id; guardar(); } toast("Ya la tenías en tus canciones"); return rbAbrir(mia); }
  const { seguras, dudosas } = rbCatalogo(r), con = seguras.find(cifDe); if (con) return rbAbrirFila(con, r);
  RB.opciones = dudosas.filter(cifDe).slice(0, 6); RB.faltanCifrados = !CIF.mapa; RB.enCatalogo = seguras[0] || null;
  RB.estado = "generar"; if (tab === "canciones" && CN.vista === "recibida") render();
  rbArtistas(r); rbVersiones(r);
}
// Pegar un link copiado (iPhone, o la app de Spotify de la compu)
async function rbPegar() {
  let t = ""; try { t = await navigator.clipboard.readText(); } catch (e) {}
  let r = rbLeer(new URLSearchParams({ text: t }));
  if (!r) { const v = await dialogo({ titulo: "Traer de Spotify", texto: "En Spotify: los tres puntos de la canción, Compartir, Copiar enlace. Pegalo acá.", ok: "Traer", campos: [{ label: "Enlace de la canción", valor: "" }] }); if (!v) return; r = rbLeer(new URLSearchParams({ text: v[0] })); }
  if (!r) return toast("Ese enlace no es de una canción de Spotify"); rbProcesar(r);
}

// ---------------- Escuchar y generar ----------------
const puedeAudioCompu = () => !!navigator.mediaDevices?.getDisplayMedia && !matchMedia("(pointer:coarse)").matches;
const ESC_TOPE = 12 * 60;
async function escEmpezar(origen) {
  const r = RB.r, turno = RB.turno; RB.error = ""; let flujo;
  try {
    const crudo = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    flujo = origen === "compu" ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: crudo, systemAudio: "include" }) : await navigator.mediaDevices.getUserMedia({ audio: crudo });
  } catch (e) { RB.error = origen === "compu" ? "No se compartió el audio. Elegí la pantalla o la pestaña de Spotify y dejá marcada la opción de compartir el audio." : "No tengo permiso para usar el micrófono. Permitilo desde el candado de la barra de direcciones."; return render(); }
  const parar = () => flujo.getTracks().forEach(t => t.stop());
  if (turno !== RB.turno || RB.r !== r) return parar();
  if (!flujo.getAudioTracks().length) { parar(); RB.error = "Se compartió la imagen pero no el sonido. Probá de nuevo y marcá la opción de compartir el audio."; return render(); }
  let ctx; try {
    ctx = new AudioContext(); await ctx.resume();
    const url = URL.createObjectURL(new Blob([`registerProcessor("oreja",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0}process(e){const c=e[0];if(c.length){for(let i=0;i<c[0].length;i++){let s=0;for(const x of c)s+=x[i];this.b[this.n++]=s/c.length;if(this.n===4096){this.port.postMessage(this.b);this.n=0}}}return true}})`], { type: "text/javascript" }));
    await ctx.audioWorklet.addModule(url); URL.revokeObjectURL(url);
  } catch (e) { parar(); ctx?.close(); RB.error = "Este navegador no deja analizar el sonido. Probá con Chrome o Edge."; return render(); }
  if (turno !== RB.turno || RB.r !== r) { parar(); return ctx.close(); }
  const E = EscuchaAcordes.crear(ctx.sampleRate), nodo = new AudioWorkletNode(ctx, "oreja"), mudo = ctx.createGain(); mudo.gain.value = 0;
  const O = RB.oye = { E, origen, sono: 0, callado: 0, cerrar() { nodo.port.onmessage = null; parar(); ctx.close().catch(() => {}); if (RB.oye === O) RB.oye = null; } };
  let prev = 0;
  nodo.port.onmessage = ev => {
    if (RB.oye !== O) return; E.sumar(ev.data);
    for (; prev < E.cuadros.length; prev++) { if (E.cuadros[prev].rms > 8e-4) { O.sono += E.seg; O.callado = 0; } else O.callado += E.seg; }
    escPintar(); if ((O.sono > 45 && O.callado > 4) || E.segundos() > ESC_TOPE) escTerminar();
  };
  flujo.getTracks().forEach(t => t.onended = () => RB.oye === O && escTerminar());
  ctx.createMediaStreamSource(flujo).connect(nodo); nodo.connect(mudo); mudo.connect(ctx.destination); render();
}
function escPintar() {
  const O = RB.oye, a = $("#escAcorde"); if (!O || !a) return; const s = Math.floor(O.E.segundos());
  a.textContent = EscuchaAcordes.ahora(O.E) || "…"; $("#escSeg").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  $("#escAviso").textContent = s > 6 && O.sono < 1 ? (O.origen === "compu" ? "No me llega sonido. Fijate que la canción esté sonando y que hayas compartido el audio." : "No me llega sonido. Subí el volumen o acercá el micrófono.") : O.sono < 30 ? "Dejala sonar desde el principio, sin hablar encima." : "Cuando termine la canción, corto sola.";
  $("#escFin").disabled = O.sono < 12;
}
function escCancelar() { RB.oye?.cerrar(); }
function escTerminar() {
  const O = RB.oye; if (!O) return; O.cerrar(); let R; try { R = EscuchaAcordes.analizar(O.E); } catch (e) { R = { error: "falla" }; }
  if (R.error) { RB.error = R.error === "corto" ? "Escuché muy poco para sacar los acordes. Dejala sonar al menos medio minuto." : "No pude sacar los acordes de lo que escuché. Probá de nuevo."; if (tab === "canciones") render(); return; }
  if (SP.sonando) SP.ctrl?.togglePlay(); rbGuardarNueva(R, { tipo: "escucha", segundos: Math.round(R.segundos) }); toast("Listo: revisá los acordes contra la canción");
}

// ---------------- Pantallas ----------------
function vistaRecibida(v) {
  const r = RB.r; if (!r) { CN.vista = "lista"; return vistaCanciones(v); }
  const O = RB.oye, V = RB.versiones, volver = `<button class="btn ghost sm" id="rbVolver" style="margin:-6px 0 10px -8px">${ic("atras", 16)}Canciones</button>`;
  const cab = `<h1>${esc(r.titulo || "Canción de Spotify")}</h1><p class="lead">${esc(r.artista || (RB.estado === "buscando" ? "" : "Llegó de Spotify sin el artista"))}</p>`;
  if (RB.estado === "buscando") v.innerHTML = `${volver}${cab}<div class="card cb-cargando"><span class="as-puntos"><i></i><i></i><i></i></span><b>Buscándola en tus canciones y cancioneros…</b></div>`;
  else if (O) v.innerHTML = `${volver}${cab}<div class="card rb-oye"><span class="small muted">Escuchando · <span id="escSeg">0:00</span></span><b class="rb-ac" id="escAcorde">…</b><p class="small muted" id="escAviso" aria-live="polite">Dejala sonar desde el principio, sin hablar encima.</p>
      <div class="row"><button class="btn primary" id="escFin" disabled>${ic("check", 16)}Terminar y ver los acordes</button><button class="btn ghost" id="escNo">Cancelar</button></div></div>${r.id && O.origen === "mic" ? `<button class="btn" id="rbSonar">${ic("play", 16)}Reproducirla acá</button>` : ""}`;
  else v.innerHTML = `${volver}${cab}
    ${RB.error ? `<div class="card as-err-card" role="alert">${esc(RB.error)}</div>` : ""}
    ${RB.opciones.length ? `<h2>¿Es una de estas?</h2><div class="list">${RB.opciones.map((x, i) => `<div class="lrow sp-rep-fila"><span class="grow"><b>${esc(x[0])}</b><small class="muted">${esc(x[1] || x[4] || x[3])}</small></span><button class="btn sm primary" data-rb-op="${i}">Abrir</button></div>`).join("")}</div>` : ""}
    ${RB.faltanCifrados ? `<div class="sp-cif">${ic("canciones", 16)}<span>${RB.enCatalogo ? "Esta canción figura en tus cancioneros, pero" : "Ojo:"} los acordes de tus cancioneros todavía no están cargados en este dispositivo.</span><button class="btn sm primary" id="rbCargar">Cargarlos</button><input type="file" id="rbArchivo" accept=".json,application/json" hidden></div>` : ""}
    <h2>${RB.opciones.length ? "Si no es ninguna, elegí de dónde sacarla" : RB.faltanCifrados ? "Elegí de dónde sacarla" : "No está en tus cancioneros: elegí de dónde sacarla"}</h2>
    <div class="cn-campos"><div><label for="rbTit">Título</label><input id="rbTit" value="${esc(r.titulo)}"></div><div><label for="rbArt">Artista</label><input id="rbArt" value="${esc(r.artista)}"></div></div>
    ${r.porExt && !rbHayExt() ? `<div class="sp-cif">${ic("alerta", 16)}<span><b>Tu extensión es la versión anterior</b>: manda la canción, pero no trae los cifrados. <a href="${RB_EXT}" download>Bajá la nueva</a>, descomprimila y, en <code>edge://extensions</code> o <code>chrome://extensions</code>, quitá la vieja y cargá esta con «Cargar descomprimida».</span></div>` : ""}
    ${RB.artistas.length && !r.artista ? `<div class="rb-art"><span class="small muted">¿De quién es?</span>${RB.artistas.map((a, i) => `<button class="btn sm" data-rb-art="${i}">${esc(a)}</button>`).join("")}</div>` : ""}
    <div class="card rb-web"><b>Versiones en internet</b>
      ${V?.buscando ? `<div class="rb-busca" role="status"><span class="as-puntos"><i></i><i></i><i></i></span><span class="small muted">Buscando en La Cuerda…</span></div>`
        : V?.lista.length ? `<p class="small muted">Encontradas en La Cuerda. Elegí una y la traigo.</p><div class="list">${V.lista.map((x, i) => `<div class="lrow sp-rep-fila"><span class="grow"><b>${esc(x.titulo)}</b><small class="muted">${esc([x.artista, x.tipo].filter(Boolean).join(" · "))}</small></span><span class="sp-rep-acc"><a class="btn sm ghost" href="${esc(x.url)}" target="_blank" rel="noopener">Ver</a>${/\.shtml$/.test(x.url) ? `<button class="btn sm primary" data-rb-traer="${i}" ${V.trayendo ? "disabled" : ""}>${V.trayendo === x.url ? "Trayendo…" : "Traer"}</button>` : ""}</span></div>`).join("")}</div>`
        : `<p class="small muted">${V ? (V.fallo ? "No pude consultar La Cuerda. " : "En La Cuerda no está. ") : ""}Buscala en estos sitios:</p>`}
      ${V?.lista.length ? `<p class="small muted">¿Ninguna te sirve? Buscala también en:</p>` : ""}
      <div class="row">${RB_SITIOS.slice(1, V && !V.fallo ? 3 : 4).map(([n], i) => `<a class="btn sm" href="${esc(rbLink(r, i + 1))}" target="_blank" rel="noopener">${ic("enlace", 14)}${n}</a>`).join("")}${iaLista() ? `<button class="btn sm" id="rbWeb">${ic("chat", 14)}Que las compare el asistente</button>` : ""}</div>
      <p class="small muted">${V ? "Al abrir el cifrado ahí, tocá el botón rojo «Traer a Estudio Musical»." : "Copiá el cifrado que elijas y volvé." + (puedeAudioCompu() ? ` Con <a href="${RB_EXT}" download>la extensión</a>, la lista de versiones aparece acá.` : "")} <button class="btn sm" id="rbTexto">${ic("nota", 14)}Pegar lo que copié</button></p></div>
    <div class="card"><b>Con tu Songsterr Plus</b><p class="small muted" style="margin:4px 0 12px">Abrí la canción, bajala en MIDI y elegí acá el archivo: la app arma el cifrado y la deja en Partituras. Si la bajás en MusicXML, se abre como partitura.</p>
      <div class="row"><a class="btn" href="${esc(rbLink(r, 0))}" target="_blank" rel="noopener">${ic("enlace", 16)}Buscar en Songsterr</a><button class="btn" id="rbTab">${ic("subir", 16)}Elegir el archivo</button><input type="file" id="rbTabF" accept=".mid,.midi,.mxl,.musicxml,.xml" hidden></div></div>
    <div class="card"><b>Escuchar la canción</b><p class="small muted" style="margin:4px 0 12px">Poné la canción y la app saca los acordes, el tempo y los compases de oído. No graba ni guarda el audio, y no trae la letra. Es una primera versión: puede confundir algún acorde.</p>
      <div class="row">${puedeAudioCompu() ? `<button class="btn primary" id="rbCompu">${ic("play", 16)}Con el audio de la compu</button>` : ""}<button class="btn ${puedeAudioCompu() ? "" : "primary"}" id="rbMic">${ic("oido", 16)}Con el micrófono</button></div></div>`;
  $("#rbVolver").onclick = () => { escCancelar(); RB.turno++; RB.r = null; CN.vista = "lista"; render(); };
  $("#escNo") && ($("#escNo").onclick = () => { escCancelar(); render(); });
  $("#escFin") && ($("#escFin").onclick = escTerminar);
  $("#rbSonar") && ($("#rbSonar").onclick = () => spReproducir({ titulo: r.titulo, artista: r.artista, spotify: r.id }));
  if (O) return escPintar(); if (RB.estado === "buscando") return;
  $("#rbTit").oninput = ev => r.titulo = ev.target.value.trim(); $("#rbArt").oninput = ev => r.artista = ev.target.value.trim();
  $("#rbTit").onchange = $("#rbArt").onchange = () => { if (r.titulo && r.artista) setTimeout(() => RB.r === r && !RB.oye && tab === "canciones" && CN.vista === "recibida" && !document.activeElement?.matches("#rbTit, #rbArt") && rbBuscar(), 250); };
  v.querySelectorAll("[data-rb-op]").forEach(b => b.onclick = () => rbAbrirFila(RB.opciones[+b.dataset.rbOp], r));
  $("#rbCompu") && ($("#rbCompu").onclick = () => escEmpezar("compu")); $("#rbMic").onclick = () => escEmpezar("mic");
  $("#rbWeb") && ($("#rbWeb").onclick = () => { const q = [r.titulo, r.artista].filter(Boolean).join(", "); CN.vista = "buscar"; if (AS.busq.cargando || !q) return render(); RB.paraWeb = { q, id: r.id }; cnBuscarWeb(q); });
  v.querySelectorAll("[data-rb-art]").forEach(b => b.onclick = () => { r.artista = RB.artistas[+b.dataset.rbArt]; rbBuscar(); });
  v.querySelectorAll("[data-rb-traer]").forEach(b => b.onclick = () => rbTraer(+b.dataset.rbTraer));
  $("#rbTab").onclick = () => $("#rbTabF").click(); $("#rbTabF").onchange = ev => ev.target.files[0] && rbArchivoTab(ev.target.files[0]);
  $("#rbTexto").onclick = async () => { let t = ""; try { t = await navigator.clipboard.readText(); } catch (e) {} if (!leerCancion(t).acordes.length) t = ""; if (RB.r !== r) return;
    CN.borrador = { titulo: r.titulo, artista: r.artista, texto: t, spotify: r.id }; CN.id = null; CN.vista = "nueva"; render(); };
  const arch = $("#rbArchivo"), cargar = async f => { try { await cifImportar(f); rbBuscar(); } catch (e) { toast(e.message || "No pude leer ese archivo"); } };
  if (arch) { arch.onchange = () => arch.files[0] && cargar(arch.files[0]); $("#rbCargar").onclick = async () => { const f = await cifDesdeCarpeta(); f ? cargar(f) : arch.click(); }; }
}
// En Canciones: traer una canción y cómo dejar el botón puesto en Spotify
const rbAyudaHTML = () => `<details class="rb-ayuda"><summary>${ic("enviar", 14)}Mandar canciones desde Spotify</summary>
  <p><b>En la compu (Spotify en el navegador):</b> <a href="${RB_EXT}" download>bajá la extensión</a> y descomprimila. En Chrome escribí <code>chrome://extensions</code> en la barra (en Edge, <code>edge://extensions</code>), activá «Modo de desarrollador», tocá «Cargar descomprimida» y elegí la carpeta. En open.spotify.com va a aparecer el botón «Enviar a Estudio Musical», y en La Cuerda, Cifra Club y Ultimate Guitar, «Traer a Estudio Musical».</p>
  <p><b>En Android:</b> instalá esta app desde el menú de Chrome. Después, en Spotify: Compartir, Más, Estudio.</p>
  <p><b>En iPhone o en el programa de Spotify para Windows:</b> Compartir, Copiar enlace, y acá «Traer de Spotify».</p></details>`;

window.addEventListener("hashchange", rbTomarDireccion);
