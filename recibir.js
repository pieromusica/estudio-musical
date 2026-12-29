// =====================================================================
//  Recibir una canción desde Spotify: la extensión de Chrome/Edge
//  (carpeta extension/), el menú Compartir del celular o un link pegado.
//  Si ya está en tus canciones o en tus cancioneros se abre; si no, se
//  genera el cifrado escuchándola (escucha-acordes.js).
//  Entrada: ?spotify=ID o link &titulo= &artista= (o lo mismo después de #enviar?).
// =====================================================================
const CLAVE_RB = "estudio-musical-recibida"; // sessionStorage: sobrevive a la pantalla de ingreso
const RB = { r: null, estado: "", opciones: [], oye: null, error: "", turno: 0 };
const RB_EXT = "extension/estudio-musical-spotify.zip";

// "Let It Be - Remastered 2009" y "Tema (feat. X)" → el título como figura en un cancionero
const rbTitulo = t => String(t || "").replace(/\s+[-–—]\s+[^-–—]*\b(remaster\w*|remix|mix|live|en vivo|ao vivo|en directo|version|versión|edit|mono|stereo|ac[uú]stic\w*|unplugged|bonus|single|deluxe|demo|sesi[oó]n|session)\b.*$/i, "").replace(/\s*[([](feat|ft|con|with)\b[^)\]]*[)\]]/i, "").trim();
function rbLeer(params) {
  const g = k => (params.get(k) || "").trim().slice(0, 300), junto = [g("spotify"), g("url"), g("text"), g("title")].join(" ");
  const id = spotifyId(g("spotify")) || spotifyId(junto), corto = junto.match(/https:\/\/(?:spotify\.link|spotify\.app\.link)\/[\w-]+/)?.[0] || "";
  return id || corto || g("titulo") ? { id, corto, titulo: rbTitulo(g("titulo")), artista: g("artista") } : null;
}
function rbTomarDireccion() {
  const enHash = location.hash.startsWith("#enviar?"), texto = enHash ? location.hash.slice(8) : location.search.slice(1); if (!texto) return;
  const r = rbLeer(new URLSearchParams(texto)); if (!r) return;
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
async function rbNombre(r) { // el título, si no vino: servicio público de Spotify, sin cuenta (no dice el artista)
  if (r.titulo || (!r.id && !r.corto)) return;
  try {
    const q = await fetch("https://open.spotify.com/oembed?url=" + encodeURIComponent(r.id ? `https://open.spotify.com/track/${r.id}` : r.corto), { signal: AbortSignal.timeout(8000) }); if (!q.ok) return;
    const j = await q.json(); r.titulo = rbTitulo(j.title); if (!r.id) r.id = spotifyId(String(j.iframe_url || j.html || "").match(/track\/[A-Za-z0-9]{22}/)?.[0]?.replace("track/", "spotify:track:"));
  } catch (e) {}
}
async function rbProcesar(r) {
  escCancelar(); const turno = ++RB.turno; Object.assign(RB, { r, estado: "buscando", opciones: [], error: "" }); CN.vista = "recibida"; irA("canciones");
  await Promise.all([rbNombre(r), CIF.mapa ? null : cifCargar()]); if (turno !== RB.turno || RB.r !== r) return;
  if (!r.artista && r.id) r.artista = SP_CATALOGO.find(x => x[2] === r.id)?.[1] || "";
  rbBuscar();
}
function rbBuscar() {
  const r = RB.r, mia = rbMias(r); if (mia) { if (r.id && !mia.spotify) { mia.spotify = r.id; guardar(); } toast("Ya la tenías en tus canciones"); return rbAbrir(mia); }
  const { seguras, dudosas } = rbCatalogo(r), con = seguras.find(cifDe); if (con) return rbAbrirFila(con, r);
  RB.opciones = dudosas.filter(cifDe).slice(0, 6); RB.faltanCifrados = !CIF.mapa; RB.enCatalogo = seguras[0] || null;
  RB.estado = "generar"; if (tab === "canciones" && CN.vista === "recibida") render();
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
  const O = RB.oye, r = RB.r; if (!O) return; O.cerrar(); let R; try { R = EscuchaAcordes.analizar(O.E); } catch (e) { R = { error: "falla" }; }
  if (R.error) { RB.error = R.error === "corto" ? "Escuché muy poco para sacar los acordes. Dejala sonar al menos medio minuto." : "No pude sacar los acordes de lo que escuché. Probá de nuevo."; if (tab === "canciones") render(); return; }
  const ahora = new Date().toISOString(), c = { id: uid(), titulo: r.titulo || "Canción de Spotify", artista: r.artista || "", texto: EscuchaAcordes.texto(R), trans: 0, capo: null, creada: ahora, editada: ahora, fuente: { tipo: "escucha", segundos: Math.round(R.segundos) }, ...(r.id ? { spotify: r.id } : {}) };
  cnLista().push(c); guardar(); if (SP.sonando) SP.ctrl?.togglePlay(); CN.grilla = true; rbAbrir(c); toast("Listo: revisá los acordes contra la canción");
}

// ---------------- Pantallas ----------------
function vistaRecibida(v) {
  const r = RB.r; if (!r) { CN.vista = "lista"; return vistaCanciones(v); }
  const O = RB.oye, volver = `<button class="btn ghost sm" id="rbVolver" style="margin:-6px 0 10px -8px">${ic("atras", 16)}Canciones</button>`;
  const cab = `<h1>${esc(r.titulo || "Canción de Spotify")}</h1><p class="lead">${esc(r.artista || (RB.estado === "buscando" ? "" : "Llegó de Spotify sin el artista"))}</p>`;
  if (RB.estado === "buscando") v.innerHTML = `${volver}${cab}<div class="card cb-cargando"><span class="as-puntos"><i></i><i></i><i></i></span><b>Buscándola en tus canciones y cancioneros…</b></div>`;
  else if (O) v.innerHTML = `${volver}${cab}<div class="card rb-oye"><span class="small muted">Escuchando · <span id="escSeg">0:00</span></span><b class="rb-ac" id="escAcorde">…</b><p class="small muted" id="escAviso" aria-live="polite">Dejala sonar desde el principio, sin hablar encima.</p>
      <div class="row"><button class="btn primary" id="escFin" disabled>${ic("check", 16)}Terminar y ver los acordes</button><button class="btn ghost" id="escNo">Cancelar</button></div></div>${r.id && O.origen === "mic" ? `<button class="btn" id="rbSonar">${ic("play", 16)}Reproducirla acá</button>` : ""}`;
  else v.innerHTML = `${volver}${cab}
    ${RB.error ? `<div class="card as-err-card" role="alert">${esc(RB.error)}</div>` : ""}
    ${RB.opciones.length ? `<h2>¿Es una de estas?</h2><div class="list">${RB.opciones.map((x, i) => `<div class="lrow sp-rep-fila"><span class="grow"><b>${esc(x[0])}</b><small class="muted">${esc(x[1] || x[4] || x[3])}</small></span><button class="btn sm primary" data-rb-op="${i}">Abrir</button></div>`).join("")}</div>` : ""}
    ${RB.faltanCifrados ? `<div class="sp-cif">${ic("canciones", 16)}<span>${RB.enCatalogo ? "Esta canción figura en tus cancioneros, pero" : "Ojo:"} los acordes de tus cancioneros todavía no están cargados en este dispositivo.</span><button class="btn sm primary" id="rbCargar">Cargarlos</button><input type="file" id="rbArchivo" accept=".json,application/json" hidden></div>` : ""}
    <h2>${RB.opciones.length ? "Si no es ninguna, generá el cifrado" : RB.faltanCifrados ? "Generar el cifrado" : "No está en tus cancioneros: generá el cifrado"}</h2>
    <div class="cn-campos"><div><label for="rbTit">Título</label><input id="rbTit" value="${esc(r.titulo)}"></div><div><label for="rbArt">Artista</label><input id="rbArt" value="${esc(r.artista)}"></div></div>
    <div class="card"><b>Escuchar la canción</b><p class="small muted" style="margin:4px 0 12px">Poné la canción y la app saca los acordes, el tempo y los compases de oído. No graba ni guarda el audio, y no trae la letra. Es una primera versión: puede confundir algún acorde.</p>
      <div class="row">${puedeAudioCompu() ? `<button class="btn primary" id="rbCompu">${ic("play", 16)}Con el audio de la compu</button>` : ""}<button class="btn ${puedeAudioCompu() ? "" : "primary"}" id="rbMic">${ic("oido", 16)}Con el micrófono</button></div></div>
    <div class="row" style="margin-top:16px">${iaLista() ? `<button class="btn" id="rbWeb">${ic("buscar", 16)}Buscarla en internet con el asistente</button>` : ""}<button class="btn" id="rbTexto">${ic("nota", 16)}Pegar un cifrado</button></div>`;
  $("#rbVolver").onclick = () => { escCancelar(); RB.turno++; RB.r = null; CN.vista = "lista"; render(); };
  $("#escNo") && ($("#escNo").onclick = () => { escCancelar(); render(); });
  $("#escFin") && ($("#escFin").onclick = escTerminar);
  $("#rbSonar") && ($("#rbSonar").onclick = () => spReproducir({ titulo: r.titulo, artista: r.artista, spotify: r.id }));
  if (O) return escPintar(); if (RB.estado === "buscando") return;
  $("#rbTit").oninput = ev => r.titulo = ev.target.value.trim(); $("#rbArt").oninput = ev => r.artista = ev.target.value.trim();
  $("#rbTit").onchange = $("#rbArt").onchange = () => { if (r.titulo && r.artista) setTimeout(() => RB.r === r && !RB.oye && tab === "canciones" && CN.vista === "recibida" && (rbMias(r) || rbCatalogo(r).seguras.some(cifDe)) && rbBuscar(), 250); };
  v.querySelectorAll("[data-rb-op]").forEach(b => b.onclick = () => rbAbrirFila(RB.opciones[+b.dataset.rbOp], r));
  $("#rbCompu") && ($("#rbCompu").onclick = () => escEmpezar("compu")); $("#rbMic").onclick = () => escEmpezar("mic");
  $("#rbWeb") && ($("#rbWeb").onclick = () => { const q = [r.titulo, r.artista].filter(Boolean).join(", "); CN.vista = "buscar"; if (AS.busq.cargando || !q) return render(); RB.paraWeb = { q, id: r.id }; cnBuscarWeb(q); });
  $("#rbTexto").onclick = () => { CN.borrador = { titulo: r.titulo, artista: r.artista, texto: "", spotify: r.id }; CN.id = null; CN.vista = "nueva"; render(); };
  const arch = $("#rbArchivo"), cargar = async f => { try { await cifImportar(f); rbBuscar(); } catch (e) { toast(e.message || "No pude leer ese archivo"); } };
  if (arch) { arch.onchange = () => arch.files[0] && cargar(arch.files[0]); $("#rbCargar").onclick = async () => { const f = await cifDesdeCarpeta(); f ? cargar(f) : arch.click(); }; }
}
// En Canciones: traer una canción y cómo dejar el botón puesto en Spotify
const rbAyudaHTML = () => `<details class="rb-ayuda"><summary>${ic("enviar", 14)}Mandar canciones desde Spotify</summary>
  <p><b>En la compu (Spotify en el navegador):</b> <a href="${RB_EXT}" download>bajá la extensión</a> y descomprimila. En Chrome escribí <code>chrome://extensions</code> en la barra (en Edge, <code>edge://extensions</code>), activá «Modo de desarrollador», tocá «Cargar descomprimida» y elegí la carpeta. En open.spotify.com va a aparecer el botón «Enviar a Estudio Musical».</p>
  <p><b>En Android:</b> instalá esta app desde el menú de Chrome. Después, en Spotify: Compartir, Más, Estudio.</p>
  <p><b>En iPhone o en el programa de Spotify para Windows:</b> Compartir, Copiar enlace, y acá «Traer de Spotify».</p></details>`;

window.addEventListener("hashchange", rbTomarDireccion);
