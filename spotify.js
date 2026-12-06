// Escuchar las canciones con el reproductor de Spotify (iFrame API, sin cuenta de desarrollador).
// Suena completa si la persona tiene la sesión de Spotify abierta en ese navegador; si no, Spotify da 30 segundos.
const SP = { api: null, cargando: null, ctrl: null, uri: "", titulo: "", sonando: false, panel: false, buscando: false };

// Acepta links de open.spotify.com (con /intl-xx/ o ?si=…), spotify:track:… o el id suelto
function spotifyId(txt) {
  const m = String(txt || "").trim().match(/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})/) || String(txt || "").trim().match(/^([A-Za-z0-9]{22})$/);
  return m ? m[1] : "";
}
const spBuscarURL = c => `https://open.spotify.com/search/${encodeURIComponent([c.titulo, c.artista].filter(Boolean).join(" "))}`;

function spCargarApi() {
  if (SP.api) return Promise.resolve(SP.api);
  if (SP.cargando) return SP.cargando;
  SP.cargando = new Promise((ok, mal) => {
    window.onSpotifyIframeApiReady = api => { SP.api = api; ok(api); };
    const s = document.createElement("script"); s.src = "https://open.spotify.com/embed/iframe-api/v1"; s.async = true;
    s.onerror = () => { SP.cargando = null; mal(new Error("No pude cargar Spotify. Revisá la conexión.")); };
    document.head.appendChild(s);
  });
  return SP.cargando;
}

// Reproductor fijo abajo: sigue sonando aunque cambies de pantalla
function spDock() {
  let d = $("#spDock");
  if (!d) {
    d = document.createElement("div"); d.id = "spDock"; d.className = "sp-dock"; d.hidden = true;
    d.innerHTML = `<div class="sp-cab"><span class="sp-pt"></span><b class="sp-tit"></b><button class="btn ghost sm" id="spCerrar" aria-label="Cerrar el reproductor">${ic("x", 16)}</button></div><div class="sp-marco"><div id="spEmbed"></div></div>`;
    document.body.appendChild(d);
    d.querySelector("#spCerrar").onclick = spCerrar;
  }
  return d;
}
async function spReproducir(c) {
  const id = c.spotify; if (!id) return;
  const uri = `spotify:track:${id}`; const d = spDock();
  d.hidden = false; d.querySelector(".sp-tit").textContent = [c.titulo, c.artista].filter(Boolean).join(" · ");
  document.body.classList.add("con-sp");
  if (typeof cnParar === "function") cnParar(); // no mezclar con los acordes sintetizados
  try {
    const api = await spCargarApi();
    if (SP.ctrl && SP.uri === uri) { SP.ctrl.togglePlay(); return; }
    if (SP.ctrl) { SP.uri = uri; SP.ctrl.loadUri(uri); SP.ctrl.play(); return; }
    SP.uri = uri;
    api.createController($("#spEmbed"), { uri, width: "100%", height: 80 }, ctrl => {
      SP.ctrl = ctrl;
      ctrl.addListener("ready", () => ctrl.play());
      ctrl.addListener("playback_update", e => { SP.sonando = !e.data.isPaused; d.classList.toggle("on", SP.sonando); spPintarBoton(); });
    });
  } catch (e) { toast(e.message); }
}
function spCerrar() {
  if (SP.ctrl) { try { SP.ctrl.destroy(); } catch { /* ya no estaba */ } }
  SP.ctrl = null; SP.uri = ""; SP.sonando = false;
  const d = $("#spDock"); if (d) { d.hidden = true; d.classList.remove("on"); d.querySelector(".sp-marco").innerHTML = `<div id="spEmbed"></div>`; }
  document.body.classList.remove("con-sp"); spPintarBoton();
}
function spPintarBoton() {
  const b = $("#spPlay"); if (!b) return;
  const esta = SP.uri && SP.uri.endsWith(b.dataset.id || "-");
  b.innerHTML = `${ic(esta && SP.sonando ? "pausa" : "play", 16)}${esta && SP.sonando ? "Pausa" : "Escuchar"}`;
}

// Botón principal de la canción y panel para vincularla
function spBotonHTML(c) {
  return c.spotify
    ? `<button class="btn primary" id="spPlay" data-id="${esc(c.spotify)}">${ic("play", 16)}Escuchar</button>`
    : `<button class="btn primary" id="spVincular">${ic("play", 16)}Escuchar en Spotify</button>`;
}
function spPanelHTML(c) {
  if (!SP.panel) return "";
  return `<div class="card sp-panel">
    <div class="sp-panel-cab"><b>${c.spotify ? "Cambiar la canción de Spotify" : "Conectar con Spotify"}</b><button class="btn ghost sm" id="spPanelX" aria-label="Cerrar">${ic("x", 16)}</button></div>
    <p class="small muted" style="margin:4px 0 12px">Pegá el link de la canción (en Spotify: Compartir, Copiar enlace). Se guarda con la canción y la próxima vez suena directo.</p>
    <div class="row sp-form"><input id="spLink" placeholder="https://open.spotify.com/track/…" autocomplete="off" value="${c.spotify ? `https://open.spotify.com/track/${esc(c.spotify)}` : ""}"><button class="btn primary" id="spGuardar">Guardar</button></div>
    <div class="sp-otras">
      <a class="cb-link" href="${esc(spBuscarURL(c))}" target="_blank" rel="noopener">${ic("enlace", 14)}Buscarla en Spotify</a>
      ${typeof iaLista === "function" && iaLista() ? `<button class="btn sm" id="spIA" ${SP.buscando ? "disabled" : ""}>${ic("chat", 14)}${SP.buscando ? "Buscando…" : "Que la busque el asistente"}</button>` : ""}
      ${c.spotify ? `<button class="btn sm ghost" id="spQuitar">Quitar el link</button>` : ""}
    </div>
    <p class="small muted" style="margin:12px 0 0">Suena completa si tenés la sesión de Spotify abierta en este navegador; si no, Spotify deja escuchar 30 segundos.</p>
  </div>`;
}
function spEnlazar(c, guardarC) {
  const abrir = () => { SP.panel = true; render(); setTimeout(() => $("#spLink")?.focus(), 0); };
  $("#spVincular") && ($("#spVincular").onclick = abrir);
  $("#spCambiar") && ($("#spCambiar").onclick = abrir);
  $("#spPlay") && ($("#spPlay").onclick = () => spReproducir(c));
  spPintarBoton();
  if (!$(".sp-panel")) return;
  $("#spPanelX").onclick = () => { SP.panel = false; render(); };
  const guardarLink = () => {
    const id = spotifyId($("#spLink").value);
    if (!id) return toast("Ese link no parece de una canción de Spotify");
    c.spotify = id; SP.panel = false; guardarC(); render(); spReproducir(c);
  };
  $("#spGuardar").onclick = guardarLink; $("#spLink").onkeydown = ev => ev.key === "Enter" && guardarLink();
  $("#spQuitar") && ($("#spQuitar").onclick = () => { if (SP.uri.endsWith(c.spotify)) spCerrar(); delete c.spotify; SP.panel = false; guardarC(); render(); });
  $("#spIA") && ($("#spIA").onclick = async () => {
    SP.buscando = true; render();
    try { const id = await spBuscarConIA(c); if (id) { c.spotify = id; SP.panel = false; guardarC(); toast("Encontrada en Spotify"); spReproducir(c); } else toast("No la encontré. Probá buscarla en Spotify y pegar el link."); }
    catch (e) { toast(e.message); }
    SP.buscando = false; render();
  });
}
// El asistente busca el link oficial de la canción (una búsqueda web, unos centavos de dólar)
async function spBuscarConIA(c) {
  const q = [c.titulo, c.artista].filter(Boolean).join(" - ");
  const { resp, conv } = await iaPedir({
    system: "Buscás canciones en Spotify. Respondé sólo con el link open.spotify.com/track/… de la grabación original de estudio, sin texto extra. Si no la encontrás, respondé NO.",
    messages: [{ role: "user", content: `Canción: ${q}` }], tools: herramientasWeb(3, 2), effort: "low", max_tokens: 4000,
  });
  const ids = []; const ver = t => (String(t).match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/[A-Za-z0-9]{22}/g) || []).forEach(u => ids.push(spotifyId(u)));
  (resp.content || []).forEach(b => b.type === "text" && ver(b.text));          // primero lo que eligió
  if (!ids.length) conv.forEach(m => Array.isArray(m.content) && m.content.forEach(b => ver(JSON.stringify(b)))); // si no, cualquier resultado
  return ids[0] || "";
}
