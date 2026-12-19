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

// ---------------- Links automáticos ----------------
// Orden: 1) catálogo de los cancioneros (spotify-catalogo.js), 2) ListenBrainz y 3) Wikidata (datos abiertos,
// sin clave ni costo), 4) el asistente (opcional, con la clave de Claude, unos centavos por canción).
const spNorm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’']/g, "").replace(/\([^)]*\)/g, " ")
  .replace(/[^a-z0-9 ]/g, " ").replace(/\b(the|los|las|el|la|y|and|&)\b/g, " ").replace(/\s+/g, " ").trim();
function spMismoArtista(a, b) {
  const x = spNorm(a), y = spNorm(b); if (!x || !y) return true;
  if (x.includes(y) || y.includes(x)) return true;
  const wy = new Set(y.split(" ")); return x.split(" ").some(w => w.length > 3 && wy.has(w));
}
function spDelCatalogo(c) {
  if (typeof SP_CATALOGO === "undefined") return "";
  const t = spNorm(c.titulo); if (!t) return "";
  const hit = SP_CATALOGO.find(([ti, ar, id, , int]) => id && spNorm(ti) === t && (spMismoArtista(ar, c.artista) || (int && spMismoArtista(int, c.artista))));
  return hit ? hit[2] : "";
}
// ListenBrainz Labs (MetaBrainz): título + artista → ids de Spotify. De a 40 canciones por pedido.
async function spDeListenBrainz(lista) {
  const ids = [];
  for (let i = 0; i < lista.length; i += 40) {
    const lote = lista.slice(i, i + 40);
    const r = await fetch("https://labs.api.listenbrainz.org/spotify-id-from-metadata/json", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(lote.map(c => ({ artist_name: String(c.artista || "").split(/\s*[\/,]\s*(?!DC)/)[0], release_name: "", track_name: c.titulo }))) });
    if (!r.ok) throw new Error("ListenBrainz " + r.status);
    (await r.json()).forEach((x, j) => ids[i + j] = (x.spotify_track_ids || [])[0] || "");
  }
  return ids;
}
async function spDeWikidata(c) {
  const q = String(c.titulo || "").replace(/[¿?¡!"“”]/g, "").trim(); if (!q || !c.artista) return "";
  const ids = new Set();
  for (const lang of ["es", "en"]) {
    const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(q)}&language=${lang}&uselang=${lang}&type=item&limit=25&format=json&origin=*`);
    ((await r.json()).search || []).forEach(x => { if ([x.label, x.match?.text, ...(x.aliases || [])].some(l => spNorm(l) === spNorm(q))) ids.add(x.id); });
  }
  if (!ids.size) return "";
  const sparql = `SELECT ?sp (GROUP_CONCAT(DISTINCT ?pl; separator="|") AS ?ps) WHERE { VALUES ?s { ${[...ids].map(i => "wd:" + i).join(" ")} } ?s wdt:P2207 ?sp.
    OPTIONAL { { ?s wdt:P175 ?p } UNION { ?s wdt:P86 ?p } UNION { ?s wdt:P676 ?p } ?p rdfs:label ?pl. FILTER(LANG(?pl) IN ("es","en")) } } GROUP BY ?sp`;
  const r = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(sparql));
  const filas = (await r.json()).results.bindings;
  const ok = filas.find(b => (b.ps?.value || "").split("|").some(p => p && spMismoArtista(p, c.artista)));
  return ok ? ok.sp.value : "";
}
SP.intentados = new Set();
async function spAutoLink(c) {
  if (c.spotify) return c.spotify;
  let id = spDelCatalogo(c);
  if (!id && c.artista) try { id = (await spDeListenBrainz([c]))[0]; } catch (e) { id = ""; }
  if (!id) try { id = await spDeWikidata(c); } catch (e) { id = ""; }
  return id;
}
// Al abrir una canción sin link: lo busca solo, una vez por sesión
function spAutoAlVer(c, guardarC) {
  if (c.spotify || SP.intentados.has(c.id)) return;
  SP.intentados.add(c.id);
  spAutoLink(c).then(id => { if (!id || c.spotify) return; c.spotify = id; guardarC(); if (tab === "canciones" && CN.vista === "ver" && CN.id === c.id) render(); });
}
// Completar todas las canciones guardadas que no tienen link
async function spCompletarTodas(lista, guardarTodo, alAvanzar) {
  const faltan = lista.filter(c => !c.spotify); let hallados = 0;
  const poner = (c, id) => { if (id && !c.spotify) { c.spotify = id; hallados++; } };
  faltan.forEach(c => poner(c, spDelCatalogo(c)));
  const conArtista = faltan.filter(c => !c.spotify && c.artista);
  if (conArtista.length) try { (await spDeListenBrainz(conArtista)).forEach((id, i) => poner(conArtista[i], id)); } catch (e) {}
  for (const c of faltan) { if (!c.spotify) try { poner(c, await spDeWikidata(c)); } catch (e) {} alAvanzar?.(); }
  if (hallados) guardarTodo();
  return { hallados, faltan: faltan.filter(c => !c.spotify) };
}

// ---------------- Repertorio de tus cancioneros ----------------
const SPR = { q: "", fuente: "", abierto: false };
function spRepertorioHTML() {
  if (typeof SP_CATALOGO === "undefined") return "";
  const fuentes = [...new Set(SP_CATALOGO.map(x => x[3]))];
  const q = spNorm(SPR.q);
  const res = SP_CATALOGO.filter(x => (!SPR.fuente || x[3] === SPR.fuente) && (!q || spNorm(x[0] + " " + x[1]).includes(q)))
    .map((x, i) => [x, cifDe(x) ? 0 : 1, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(y => y[0]); // primero las que ya tienen acordes
  const con = SP_CATALOGO.filter(x => x[2]).length;
  const nCif = CIF.mapa ? SP_CATALOGO.filter(cifDe).length : 0;
  return `<div class="sec-head sp-rep-cab" id="spRepCab" style="margin-top:32px">${ic("chevron", 16)}Repertorio <span class="n">${SP_CATALOGO.length}</span></div>
  ${SPR.abierto ? `<p class="small muted" style="margin:-4px 0 12px">Canciones de los cancioneros de tu carpeta y armonías de la app${typeof ARMONIAS !== "undefined" ? ` (${ARMONIAS.length}: ${[...new Set(ARMONIAS.map(x => x.g.toLowerCase()))].join(", ").replace(/, ([^,]*)$/, " y $1")}, con el tiempo de cada cambio para la grilla de tempo)` : ""}. ${con} ya tienen su link de Spotify y suenan directo; las demás se buscan solas cuando las agregás.</p>
  <div class="sp-cif">${CIF.mapa ? `${ic("canciones", 16)}<span><b>${nCif} con los acordes de tus cancioneros.</b> Tocá Abrir y la canción entra a tu lista con su cifrado.</span>${typeof vistaRevisar === "function" ? `<button class="btn sm" id="rvIr">${ic("ojo", 14)}Revisar uno por uno</button>` : ""}<button class="btn sm ghost" id="cifRecargar">Actualizar</button>`
    : `${ic("canciones", 16)}<span>Los acordes de tus cancioneros en PDF están en el archivo <b>${esc(CIF.nombre)}</b> de tu carpeta MUSICA. Cargalo una vez en este dispositivo.</span><button class="btn sm primary" id="cifCargar">Cargar acordes</button>`}
    <input type="file" id="cifArchivo" accept=".json,application/json" hidden></div>
  <div class="sp-rep-filtros"><div class="ac-txt rf-buscar"><span class="muted">${ic("buscar", 16)}</span><input id="spRepQ" placeholder="Buscar canción o artista" value="${esc(SPR.q)}" autocomplete="off"></div>
    <div class="pills" id="spRepF"><button data-f="" class="${!SPR.fuente ? "on" : ""}">Todos</button>${fuentes.map(f => `<button data-f="${esc(f)}" class="${SPR.fuente === f ? "on" : ""}">${esc(f)}</button>`).join("")}</div></div>
  <div class="list sp-rep" id="spRepLista">${res.slice(0, 60).map((x, i) => `<div class="lrow sp-rep-fila"><span class="grow"><b>${esc(x[0])}</b><small class="muted">${esc([x[1], x[4] && "versión de " + x[4]].filter(Boolean).join(" · ") || x[3])}</small></span>
      <span class="sp-rep-acc">${x[2] ? `<button class="btn sm" data-rep-play="${SP_CATALOGO.indexOf(x)}">${ic("play", 14)}Escuchar</button>` : ""}${cifDe(x) ? `<button class="btn sm primary" data-rep-add="${SP_CATALOGO.indexOf(x)}">${ic("canciones", 14)}Abrir</button>` : `<button class="btn sm ghost" data-rep-add="${SP_CATALOGO.indexOf(x)}">${ic("mas", 14)}Agregar</button>`}</span></div>`).join("")
    || `<div class="muted small" style="padding:12px 4px">No hay canciones con ese nombre.</div>`}
    ${res.length > 60 ? `<div class="muted small" style="padding:12px 4px">Y ${res.length - 60} más: escribí para filtrar.</div>` : ""}</div>` : ""}`;
}
function spRepertorioEnlazar(agregar) {
  const cab = $("#spRepCab"); if (!cab) return;
  cab.classList.toggle("abierto", SPR.abierto);
  cab.onclick = () => { SPR.abierto = !SPR.abierto; render(); };
  if (!SPR.abierto) return;
  const q = $("#spRepQ"); q.oninput = () => { SPR.q = q.value; const pos = q.selectionStart; render(); const q2 = $("#spRepQ"); q2.focus(); q2.setSelectionRange(pos, pos); };
  document.querySelectorAll("#spRepF [data-f]").forEach(b => b.onclick = () => { SPR.fuente = b.dataset.f; render(); });
  document.querySelectorAll("[data-rep-play]").forEach(b => b.onclick = () => { const x = SP_CATALOGO[+b.dataset.repPlay]; spReproducir({ titulo: x[0], artista: x[4] || x[1], spotify: x[2] }); });
  document.querySelectorAll("[data-rep-add]").forEach(b => b.onclick = () => { const x = SP_CATALOGO[+b.dataset.repAdd]; const cf = cifDe(x); agregar({ titulo: x[0], artista: x[1] || x[4] || "", spotify: x[2] || "", fuente: x[3], ...(cf ? { texto: cf.texto, libro: cf.libro, pag: cf.pag } : {}) }); });
  if (!CIF.mapa && !CIF.leido) { CIF.leido = true; cifCargar().then(() => { if (CIF.mapa) render(); }); }
  const arch = $("#cifArchivo");
  arch.onchange = async () => { const f = arch.files[0]; if (!f) return; try { toast(`Listo: ${await cifImportar(f)} cifrados cargados en este dispositivo`); render(); } catch (e) { toast(e.message || "No pude leer ese archivo"); } };
  const cargar = async () => {
    const f = await cifDesdeCarpeta();
    if (!f) { arch.click(); return; }
    try { toast(`Listo: ${await cifImportar(f)} cifrados cargados desde tu carpeta`); render(); } catch (e) { toast(e.message || "No pude leer el archivo"); }
  };
  $("#cifCargar") && ($("#cifCargar").onclick = cargar);
  $("#cifRecargar") && ($("#cifRecargar").onclick = cargar);
  $("#rvIr") && ($("#rvIr").onclick = () => { CN.vista = "revisar"; render(); window.scrollTo(0, 0); });
}

// ---------------- Acordes de tus cancioneros ----------------
// Los cifrados salen de los PDF de tu carpeta: viven en un archivo tuyo ("Cifrados de tus cancioneros.json")
// y en este dispositivo (IndexedDB). Nunca van al repositorio ni a la nube; a tu cuenta sólo pasa la canción que abrís.
const CIF = { mapa: null, porArtista: null, lista: null, leido: false, nombre: "Cifrados de tus cancioneros.json" };
const cifClave = (t, g) => spNorm(t) + "|" + g;
// Dos temas pueden dar la misma clave ("La flaca" y "Flaca"): con el artista se distinguen
function cifIndexar(d) { CIF.lista = d.canciones; CIF.mapa = new Map(d.canciones.map(c => [cifClave(c.t, c.g), c])); CIF.porArtista = new Map(d.canciones.map(c => [cifClave(c.t, c.g) + "|" + spNorm(c.a), c])); }
function cifDe(x) { const k = cifClave(x[0], x[3]); return CIF.porArtista?.get(k + "|" + spNorm(x[1])) || (x[4] && CIF.porArtista?.get(k + "|" + spNorm(x[4]))) || CIF.mapa?.get(k) || (typeof armDe === "function" ? armDe(x) : null); }
async function cifCargar() { try { const d = await PDFS.get("_cifrados"); if (d?.canciones) cifIndexar(d); } catch (e) {} }
async function cifImportar(file) {
  let d; try { d = JSON.parse(await file.text()); } catch (e) { throw new Error("Ese archivo no es el de los cifrados"); }
  if (!Array.isArray(d?.canciones) || !d.canciones.every(c => c && typeof c.t === "string" && typeof c.texto === "string")) throw new Error("Ese archivo no tiene cifrados");
  await PDFS.put("_cifrados", d); cifIndexar(d); return d.canciones.length;
}
async function cifDesdeCarpeta() {
  if (typeof bibCargar !== "function" || !window.showDirectoryPicker) return null;
  await bibCargar(); if (!BIB.raiz) return null;
  try { if (!(await bibPermiso())) return null; } catch (e) { return null; }
  for (const ruta of [[], ["MUSICA"]]) {
    try { let d = BIB.raiz; for (const p of ruta) d = await d.getDirectoryHandle(p); return await (await d.getFileHandle(CIF.nombre)).getFile(); } catch (e) {}
  }
  return null;
}
