// =====================================================================
//  ASISTENTE: preguntas y respuestas con Claude (clave de API del
//  usuario, guardada sólo en este navegador) y búsqueda de canciones en
//  internet comparando versiones. Llamadas HTTP directas a la API de
//  Anthropic (sin SDK, para no sumar dependencias a la app sin build).
// =====================================================================
const CLAVE_IA = "estudio-musical-claude";        // { clave, modelo, web } — nunca va a db ni a la nube
const claveIA = () => { const c = typeof cuentaActiva === "function" && cuentaActiva(); return c?.uid ? `${CLAVE_IA}:${c.uid}` : CLAVE_IA; }; // cada cuenta con email usa la suya
const CLAVE_CHAT = "estudio-musical-asistente";   // historial para mostrar
const claveChat = () => { const c = typeof cuentaActiva === "function" && cuentaActiva(); return c ? `${CLAVE_CHAT}:${c.id}` : CLAVE_CHAT; }; // uno por cuenta
const IA_URL = "https://api.anthropic.com/v1/messages";
const IA_MODELOS = [["claude-opus-5-5", "Opus 5.5"], ["claude-sonnet-5-5", "Sonnet 5.5"], ["claude-haiku-5-5", "Haiku 5.5"]];
const IA_DESC = { "claude-opus-5-5": "El más capaz. Recomendado.", "claude-sonnet-5-5": "Más rápido y a mitad de precio.", "claude-haiku-5-5": "El más barato, para preguntas simples." };
const IA_PRECIO = { "claude-opus-5-5": [4, 20], "claude-sonnet-5-5": [2, 10], "claude-haiku-5-5": [0.1, 0.5] }; // US$ por millón de tokens
const AS = { msgs: [], hist: null, cargando: false, inicio: 0, ajustes: false, prefill: "", busq: { q: "", cargando: false, res: null, error: "" } };

function iaConfig() { try { return JSON.parse(localStorage.getItem(claveIA())) || {}; } catch { return {}; } }
function iaGuardarConfig(c) { localStorage.setItem(claveIA(), JSON.stringify(c)); }
const iaLista = () => !!iaConfig().clave;
const iaModelo = () => iaConfig().modelo || "claude-opus-5-5";
function asHist() {
  if (!AS.hist) { try { AS.hist = JSON.parse(localStorage.getItem(claveChat())) || []; } catch { AS.hist = []; } }
  return AS.hist;
}
function asGuardarHist() { try { localStorage.setItem(claveChat(), JSON.stringify(asHist().slice(-60))); } catch { /* sin espacio: queda en memoria */ } }

function iaSistema() {
  const p = (typeof db !== "undefined" && db.progreso?.[db.usuarioActual]) || {};
  const niveles = AREAS.map(a => `${a.nombre} ${p[a.id]?.nivel ?? "?"}/6`).join(", ");
  return `Sos el asistente de "Estudio Musical", una app para estudiar música. Respondés dudas de un músico de nivel intermedio alto que retoma después de un tiempo sin practicar: toca piano y guitarra, algo de bajo y hace algo de producción. Quiere avanzar a la vez en técnica, teoría, oído, armonía y composición. Sus niveles en la app (de 1 a 6): ${niveles}.

Cómo responder:
- En español rioplatense, claro y directo, sin relleno. Respuestas cortas para preguntas simples; más largas sólo si la pregunta lo pide.
- Cuando sirva, terminá con algo concreto para practicar hoy (un ejercicio, una progresión, una escala), en piano o guitarra.
- Escribí los acordes en cifrado americano entre comillas invertidas, por ejemplo \`Dm7\` o \`G7\`, para que la app los muestre. Podés agregar el nombre en Do-Re-Mi.
- Usá Markdown simple: párrafos, listas y negritas. Nada de tablas largas.
- Si algo puede haber cambiado o no estás seguro (fechas, discografías, datos de una canción, frases célebres), buscá en internet y citá las fuentes. Si no encontrás confirmación, decilo.
- Frases célebres: sólo con fuente verificable; si una frase circula sin fuente o está mal atribuida, aclaralo.
- Letras de canciones: nunca copies una letra completa ni fragmentos largos; podés dar acordes, estructura, tonalidad y un enlace a la letra.
- La app tiene estas secciones que podés recomendar: Hoy (rutina diaria), Entrenar (Oído y Ritmo), Partituras, Canciones (lee cifrados pegados y los analiza), Libros (Composición Integral de De María, Fraseología de Vega, Armonía de Piston), Mapa mental (toda la teoría conectada), Componer (la app arma ideas con los recursos de los libros, sin IA), Referentes, Acordes (buscador de posiciones), Bocetos y Niveles.`;
}

function iaError(status, j) {
  const m = j?.error?.message || "";
  if (status === 401) return new Error("La clave no es válida. Revisala en los ajustes del asistente.");
  if (status === 403) return new Error("Tu clave no tiene permiso para usar este modelo.");
  if (status === 429) return new Error("Demasiadas preguntas seguidas. Esperá un minuto y probá de nuevo.");
  if (status === 529 || status === 503) return new Error("Los servidores de Claude están saturados. Probá en un rato.");
  if (/credit balance/i.test(m)) return new Error("Tu cuenta de Anthropic no tiene saldo. Cargá crédito en console.anthropic.com, en Billing.");
  const e = new Error(m || `Error ${status}`); e.status = status; return e;
}

// Pide una respuesta completa. Resuelve las pausas de las herramientas del servidor (pause_turn).
async function iaPedir({ system, messages, tools, effort = "medium", max_tokens = 16000, simple = false }) {
  const cfg = iaConfig(); const modelo = cfg.modelo || "claude-opus-5-5";
  if (!cfg.clave) throw new Error("Falta tu clave de API.");
  const headers = { "content-type": "application/json", "x-api-key": cfg.clave, "anthropic-version": "2026-10-21", "anthropic-dangerous-direct-browser-access": "true" };
  const body = { model: modelo, max_tokens, system, output_config: { effort } };
  if (tools?.length) body.tools = tools;
  if (!simple) {
    body.cache_control = { type: "ephemeral" };
    if (modelo !== "claude-haiku-5-5") { headers["anthropic-beta"] = "server-side-fallback-2026-07-01"; body.fallbacks = "default"; }
  }
  const conv = messages.slice(); const uso = { in: 0, out: 0, cacheW: 0, cacheR: 0, busquedas: 0 }; let container = null;
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    body.messages = conv; if (container) body.container = container;
    let r;
    try { r = await fetch(IA_URL, { method: "POST", headers, body: JSON.stringify(body) }); }
    catch { throw new Error("No hay conexión con Claude. Revisá internet."); }
    const j = await r.json().catch(() => null);
    if (!r.ok) {
      const e = iaError(r.status, j);
      if (r.status === 400 && !simple && vuelta === 0 && !/saldo/.test(e.message)) return iaPedir({ system, messages, tools, effort, max_tokens, simple: true }); // reintento sin extras opcionales
      throw e;
    }
    const u = j.usage || {}; uso.in += u.input_tokens || 0; uso.out += u.output_tokens || 0; uso.cacheW += u.cache_creation_input_tokens || 0; uso.cacheR += u.cache_read_input_tokens || 0; uso.busquedas += u.server_tool_use?.web_search_requests || 0;
    if (j.container?.id) container = j.container.id;
    conv.push({ role: "assistant", content: j.content });
    if (j.stop_reason === "pause_turn") continue;
    const [pin, pout] = IA_PRECIO[j.model] || IA_PRECIO[modelo] || [4, 20];
    uso.costo = ((uso.in + uso.cacheW * 1.25 + uso.cacheR * 0.1) * pin + uso.out * pout) / 1e6;
    return { resp: j, conv, uso, modelo: j.model || modelo };
  }
  throw new Error("La respuesta quedó a medias. Probá de nuevo.");
}
// Texto y fuentes de todos los mensajes del asistente que se agregaron en este turno
function iaTextoYFuentes(nuevos) {
  let txt = ""; const fuentes = new Map();
  nuevos.forEach(m => (Array.isArray(m.content) ? m.content : []).forEach(b => {
    if (b.type === "text") { txt += b.text; (b.citations || []).forEach(c => c.url && !fuentes.has(c.url) && fuentes.set(c.url, c.title || c.url)); }
    if (b.type === "web_fetch_tool_result" && b.content?.url && !fuentes.has(b.content.url)) fuentes.set(b.content.url, b.content.content?.title || b.content.url);
  }));
  return { txt: txt.trim(), fuentes: [...fuentes].map(([url, title]) => ({ url, title })) };
}
const herramientasWeb = (busquedas = 5, lecturas = 4) => [
  { type: "web_search_20260318", name: "web_search", max_uses: busquedas },
  { type: "web_fetch_20260318", name: "web_fetch", max_uses: lecturas, max_content_tokens: 12000 },
];

// ---------------- Markdown mínimo y seguro ----------------
function mdHTML(t) {
  const enl = s => s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const inl = s => enl(s
    .replace(/`([^`]+)`/g, (m, c) => { const a = c.trim(); const ok = /^[A-G][#b]?[^\s]{0,8}$/.test(a) && typeof Sonido !== "undefined" && Sonido.parseAcorde(a.replace(/\/.*$/, "")); return ok ? `<button class="as-ac" data-asac="${a}">${a}</button>` : `<code>${c}</code>`; })
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<i>$2</i>"));
  const L = esc(t).split("\n"); let out = "", lista = null, code = null;
  const cerrar = () => { if (lista) { out += `</${lista}>`; lista = null; } };
  for (const l of L) {
    if (/^```/.test(l)) { if (code === null) { cerrar(); code = ""; } else { out += `<pre class="as-pre">${code}</pre>`; code = null; } continue; }
    if (code !== null) { code += l + "\n"; continue; }
    let m;
    if ((m = l.match(/^#{1,4}\s+(.*)/))) { cerrar(); out += `<h4>${inl(m[1])}</h4>`; continue; }
    if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (lista !== "ul") { cerrar(); out += "<ul>"; lista = "ul"; } out += `<li>${inl(m[1])}</li>`; continue; }
    if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (lista !== "ol") { cerrar(); out += "<ol>"; lista = "ol"; } out += `<li>${inl(m[1])}</li>`; continue; }
    if (!l.trim()) { cerrar(); continue; }
    if (/^\s*(---|\*\*\*)\s*$/.test(l)) { cerrar(); out += "<hr>"; continue; }
    cerrar(); out += `<p>${inl(l)}</p>`;
  }
  cerrar(); if (code !== null) out += `<pre class="as-pre">${code}</pre>`;
  return out;
}
function abrirAcordeTexto(a) {
  const p = Sonido.parseAcorde(a); if (!p || !AC_GR[p.tipo]) return;
  AC.raiz = p.pc; AC.tipo = p.tipo; AC.bajo = p.bajoPc; AC.modo = "buscar"; irA("acordes");
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-asac]"); if (b) abrirAcordeTexto(b.dataset.asac); });

// ---------------- Vista del asistente ----------------
function abrirAsistente(texto = "") { AS.prefill = texto; irA("asistente"); }
function asConfigHTML(primera) {
  const cfg = iaConfig();
  return `<div class="card as-conf">
    ${primera ? `<h3 style="margin-bottom:8px">Conectá tu clave de Claude</h3>
    <ol class="as-pasos">
      <li>Entrá a <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> con tu cuenta (es distinta de la de claude.ai; si no tenés, se crea ahí).</li>
      <li>En <b>Billing</b> cargá crédito: se paga por uso, sin abono mensual.</li>
      <li>En <b>API Keys</b> tocá <b>Create Key</b>, ponele un nombre (por ejemplo “Estudio Musical”) y copiala. Empieza con <code>sk-ant-</code>.</li>
      <li>Pegala acá abajo.</li>
    </ol>` : `<h3 style="margin-bottom:8px">Ajustes del asistente</h3>`}
    <label>Clave de API</label>
    <div class="row"><input id="asClave" type="password" autocomplete="off" spellcheck="false" placeholder="${cfg.clave ? "•••• guardada (pegá otra para cambiarla)" : "sk-ant-..."}" style="flex:1;min-width:200px"><button class="btn primary" id="asClaveOk">${ic("llave", 16)}Guardar y probar</button></div>
    <p class="small muted" id="asClaveMsg" style="margin:8px 0 0">Se guarda sólo en este navegador. No se sube a tu cuenta de la app, ni a la nube, ni al repositorio. No la compartas con nadie.</p>
    ${cfg.clave ? `<div style="margin-top:16px"><label>Modelo</label>${segHTML("modelo", IA_MODELOS, iaModelo())}<p class="small muted" style="margin:6px 0 0" id="asModDesc">${IA_DESC[iaModelo()]}</p></div>
    <div class="row" style="margin-top:16px"><button class="btn bad sm" id="asBorrarClave">${ic("basura", 16)}Borrar la clave de este dispositivo</button>${!primera ? `<button class="btn sm" id="asCerrarConf">Listo</button>` : ""}</div>` : ""}
  </div>`;
}
function asEnlazarConfig(v) {
  $("#asClaveOk").onclick = async () => {
    const k = $("#asClave").value.trim(); const msg = $("#asClaveMsg");
    if (!k && iaConfig().clave) { AS.ajustes = false; render(); return; }
    if (!/^sk-ant-/.test(k)) { msg.textContent = "Esa no parece una clave de API de Anthropic (empiezan con sk-ant-)."; msg.style.color = "var(--bad)"; return; }
    msg.textContent = "Probando la clave…"; msg.style.color = "";
    try {
      const r = await fetch(`https://api.anthropic.com/v1/models/${iaModelo()}`, { headers: { "x-api-key": k, "anthropic-version": "2026-10-21", "anthropic-dangerous-direct-browser-access": "true" } });
      if (r.status === 401) { msg.textContent = "La clave no es válida. Copiala de nuevo desde la consola."; msg.style.color = "var(--bad)"; return; }
    } catch { msg.textContent = "No pude comprobarla (¿sin conexión?). La guardo igual."; }
    iaGuardarConfig({ ...iaConfig(), clave: k }); AS.ajustes = false; toast("Clave guardada en este dispositivo"); render();
  };
  const conf = v.querySelector(".as-conf");
  if (conf.querySelector("[data-pill='modelo']")) enlazarPills(conf, { modelo: iaModelo() }, () => { const m = conf.querySelector("[data-pill='modelo'] .on").dataset.v; iaGuardarConfig({ ...iaConfig(), modelo: m }); $("#asModDesc").textContent = IA_DESC[m]; });
  $("#asBorrarClave") && ($("#asBorrarClave").onclick = async () => { if (!await confirmar("¿Borrar la clave de este dispositivo?", "", { ok: "Borrar", peligro: true })) return; const c = iaConfig(); delete c.clave; iaGuardarConfig(c); render(); });
  $("#asCerrarConf") && ($("#asCerrarConf").onclick = () => { AS.ajustes = false; render(); });
}
const AS_SUGERENCIAS = ["¿Qué es un ii–V–I y cómo lo practico en el piano?", "Armame una rutina de 20 minutos para retomar la guitarra", "¿Cómo se siente la sesquiáltera en una chacarera?", "Explicame el préstamo modal con ejemplos del rock argentino", "¿Qué escalas uso para improvisar sobre un blues en La?"];
function vistaAsistente(v) {
  const hist = asHist(); const listo = iaLista();
  v.innerHTML = `
  <div class="page-head as-head"><div class="grow"><h1>Asistente</h1><p class="lead">Preguntale lo que quieras de técnica, teoría, armonía, composición o producción. Si hace falta, busca en internet y te dice de dónde sacó la información.</p></div>
    ${listo ? `<button class="btn ghost sm" id="asConfBtn" aria-label="Ajustes del asistente">${ic("llave", 16)}Ajustes</button>` : ""}</div>
  ${!listo || AS.ajustes ? asConfigHTML(!listo) : ""}
  ${listo ? `
  <div class="as-chat" id="asChat">${hist.length ? hist.map(asMsgHTML).join("") : `<div class="as-vacio"><span class="muted">${ic("chat", 26)}</span><b>¿En qué te ayudo?</b><div class="as-sugs">${AS_SUGERENCIAS.map(s => `<button class="as-sug">${esc(s)}</button>`).join("")}</div></div>`}${AS.cargando ? asPensandoHTML() : ""}</div>
  <div class="as-entrada">
    <textarea id="asTxt" rows="1" placeholder="Escribí tu pregunta…">${esc(AS.prefill)}</textarea>
    <button class="btn primary" id="asEnviar" ${AS.cargando ? "disabled" : ""} aria-label="Enviar">${ic("enviar", 18)}</button>
  </div>
  <div class="as-pie small muted">
    <label class="tgl"><input type="checkbox" id="asWeb" ${iaConfig().web !== false ? "checked" : ""}> Buscar en internet</label>
    <span>${esc(IA_MODELOS.find(m => m[0] === iaModelo())?.[1] || "")}</span>
    ${hist.length ? `<button class="btn ghost sm" id="asNueva">${ic("mas", 14)}Nueva conversación</button>` : ""}
  </div>` : ""}`;
  AS.prefill = "";
  if (!listo || AS.ajustes) asEnlazarConfig(v);
  if (!listo) return;
  $("#asConfBtn").onclick = () => { AS.ajustes = !AS.ajustes; render(); };
  const ta = $("#asTxt"); const crecer = () => { ta.style.height = "auto"; ta.style.height = Math.min(220, ta.scrollHeight + 2) + "px"; };
  ta.oninput = crecer; crecer();
  ta.onkeydown = ev => { if (ev.key === "Enter" && !ev.shiftKey && !matchMedia("(pointer:coarse)").matches) { ev.preventDefault(); asEnviar(); } };
  $("#asEnviar").onclick = asEnviar;
  $("#asWeb").onchange = ev => iaGuardarConfig({ ...iaConfig(), web: ev.target.checked });
  $("#asNueva") && ($("#asNueva").onclick = async () => { if (!await confirmar("¿Empezar una conversación nueva?", "La actual se borra.", { ok: "Empezar de nuevo" })) return; AS.hist = []; AS.msgs = []; asGuardarHist(); render(); });
  v.querySelectorAll(".as-sug").forEach(b => b.onclick = () => { ta.value = b.textContent; asEnviar(); });
  if (hist.length || AS.cargando) requestAnimationFrame(() => { const c = $("#asChat"); c?.lastElementChild?.scrollIntoView({ block: "end" }); });
  if (ta.value) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}
function asMsgHTML(h) {
  if (h.rol === "user") return `<div class="as-m as-u"><div>${esc(h.txt).replace(/\n/g, "<br>")}</div></div>`;
  if (h.rol === "error") return `<div class="as-m as-err">${ic("x", 16)}<span>${esc(h.txt)}</span></div>`;
  return `<div class="as-m as-a"><div class="as-md">${mdHTML(h.txt)}</div>
    ${h.fuentes?.length ? `<div class="as-fuentes"><span class="small muted">Fuentes</span>${h.fuentes.slice(0, 8).map((f, i) => `<a href="${esc(f.url)}" target="_blank" rel="noopener"><span>${i + 1}</span>${esc(f.title || f.url)}</a>`).join("")}</div>` : ""}
    ${h.costo !== undefined ? `<div class="as-costo small muted">${esc(IA_MODELOS.find(m => m[0] === h.modelo)?.[1] || h.modelo || "")} · ≈ US$ ${h.costo.toFixed(3).replace(".", ",")}${h.busquedas ? ` + ${h.busquedas} búsqueda${h.busquedas > 1 ? "s" : ""}` : ""}</div>` : ""}</div>`;
}
const asPensandoHTML = () => `<div class="as-m as-a as-pensando"><span class="as-puntos"><i></i><i></i><i></i></span><span class="small muted" id="asSeg">Pensando…</span></div>`;
let asReloj = 0;
async function asEnviar() {
  const ta = $("#asTxt"); const q = ta.value.trim(); if (!q || AS.cargando) return;
  const hist = asHist();
  if (!AS.msgs.length && hist.length) { // conversación anterior: se retoma como texto
    for (const h of hist) if (h.rol === "user" || h.rol === "assistant") { const last = AS.msgs[AS.msgs.length - 1]; if (last && last.role === h.rol) last.content += "\n\n" + h.txt; else AS.msgs.push({ role: h.rol, content: h.txt }); }
    if (AS.msgs.length && AS.msgs[AS.msgs.length - 1].role === "user") AS.msgs.pop();
  }
  hist.push({ rol: "user", txt: q }); asGuardarHist();
  AS.cargando = true; AS.inicio = Date.now(); ta.value = ""; if (tab === "asistente") render();
  clearInterval(asReloj); asReloj = setInterval(() => { const s = $("#asSeg"); if (s) { const seg = Math.round((Date.now() - AS.inicio) / 1000); s.textContent = seg < 6 ? "Pensando…" : `Pensando… ${seg} s${iaConfig().web !== false && seg > 12 ? " (puede estar buscando en internet)" : ""}`; } }, 1000);
  const msgs = [...AS.msgs, { role: "user", content: q }];
  try {
    const r = await iaPedir({ system: iaSistema(), messages: msgs, tools: iaConfig().web !== false ? herramientasWeb() : null, effort: "medium" });
    const nuevos = r.conv.slice(msgs.length);
    if (r.resp.stop_reason === "refusal") { hist.push({ rol: "error", txt: "Claude prefirió no responder esa pregunta. Probá reformularla." }); AS.msgs = msgs.concat(nuevos); }
    else {
      const { txt, fuentes } = iaTextoYFuentes(nuevos);
      hist.push({ rol: "assistant", txt: txt || "(Sin respuesta de texto.)", fuentes, costo: r.uso.costo, busquedas: r.uso.busquedas, modelo: r.modelo });
      AS.msgs = r.conv;
      if (r.resp.stop_reason === "max_tokens") hist.push({ rol: "error", txt: "La respuesta se cortó por larga. Pedile que siga o que lo resuma." });
    }
  } catch (e) { hist.push({ rol: "error", txt: e.message }); hist.splice(hist.length - 2, 1); AS.prefill = q; }
  AS.cargando = false; clearInterval(asReloj); asGuardarHist();
  if (tab === "asistente") render(); else toast("El asistente ya respondió");
}

// ---------------- Buscar una canción en internet (desde Canciones) ----------------
const HERR_CANCION = {
  name: "entregar_resultado", strict: true,
  description: "Entrega el resultado final de la búsqueda de la canción. Llamala una sola vez, al terminar de comparar las versiones.",
  input_schema: {
    type: "object", additionalProperties: false,
    required: ["titulo", "artista", "anio", "disco", "tonalidad", "capo", "compas", "estructura", "versiones", "version_elegida", "razon", "recursos", "letra_url", "spotify_url", "notas"],
    properties: {
      titulo: { type: "string" }, artista: { type: "string" }, anio: { type: "string", description: "Año de la grabación original, o vacío" },
      disco: { type: "string", description: "Disco de la grabación original, o vacío" },
      tonalidad: { type: "string", description: "Tonalidad de la grabación original en cifrado americano, por ejemplo G o Em" },
      capo: { type: "integer", description: "Capo que usa la versión elegida para tocarla con formas fáciles; 0 si no usa" },
      compas: { type: "string", description: "Por ejemplo 4/4 o 6/8" },
      estructura: { type: "array", items: { type: "object", additionalProperties: false, required: ["seccion", "acordes", "repeticiones", "nota"], properties: {
        seccion: { type: "string", description: "Intro, Estrofa, Estribillo, Puente, Solo, Final…" },
        acordes: { type: "string", description: "Los acordes de la sección en orden, separados por espacios, en cifrado americano y como suenan en la grabación (sin capo). Ej: G Em Am D" },
        repeticiones: { type: "integer" }, nota: { type: "string", description: "Riff, rasgueo o detalle importante de la sección, o vacío" } } } },
      versiones: { type: "array", items: { type: "object", additionalProperties: false, required: ["sitio", "url", "tono", "coincidencia", "diferencias"], properties: {
        sitio: { type: "string" }, url: { type: "string" }, tono: { type: "string" },
        coincidencia: { type: "string", enum: ["alta", "media", "baja"], description: "Qué tan fiel es a la grabación original" },
        diferencias: { type: "string", description: "En qué difiere de las otras versiones o de la grabación" } } } },
      version_elegida: { type: "string", description: "Sitio de la versión más fiel" },
      razon: { type: "string", description: "Por qué esa versión es la más fiel a la grabación original" },
      recursos: { type: "array", items: { type: "string" }, description: "Riffs, punteos, afinación, técnicas o datos útiles para tocarla. Sin letra." },
      letra_url: { type: "string", description: "Enlace a una página con la letra, o vacío" },
      spotify_url: { type: "string", description: "Enlace open.spotify.com/track/… de la grabación original, o vacío" },
      notas: { type: "string", description: "Cualquier aclaración: dudas, partes que no se pudieron confirmar" },
    },
  },
};
async function cnBuscarWeb(q) {
  const B = AS.busq; B.q = q; B.cargando = true; B.res = null; B.error = ""; B.inicio = Date.now(); render();
  const pedido = `Buscá la canción "${q}" en internet y armá el mejor cifrado posible.
1. Buscá al menos tres versiones del cifrado en sitios distintos (por ejemplo lacuerda.net, cifraclub, ultimate-guitar, acordes.net) y leé las más prometedoras.
2. Buscá datos de la grabación original: año, disco, tonalidad real, si hay capo o afinación distinta.
3. Compará las versiones entre sí y con esos datos: tonalidad, acordes de cada parte, estructura. Elegí la más fiel a la grabación original y explicá por qué.
4. No copies la letra: sólo acordes, estructura, riffs y datos para tocarla.
5. Si aparece, anotá el link de Spotify (open.spotify.com/track/…) de la grabación original.
6. Al final llamá a la herramienta entregar_resultado con todo.`;
  try {
    const r = await iaPedir({ system: iaSistema(), messages: [{ role: "user", content: pedido }], tools: [...herramientasWeb(6, 6), HERR_CANCION], effort: "high", max_tokens: 16000 });
    const uso = r.conv.flatMap(m => Array.isArray(m.content) ? m.content : []).find(b => b.type === "tool_use" && b.name === "entregar_resultado");
    if (uso) B.res = { ...uso.input, costo: r.uso.costo, busquedas: r.uso.busquedas, fuentes: iaTextoYFuentes(r.conv.slice(1)).fuentes };
    else if (r.resp.stop_reason === "refusal") B.error = "Claude prefirió no hacer esta búsqueda.";
    else B.error = iaTextoYFuentes(r.conv.slice(1)).txt || "No encontré información suficiente sobre esa canción.";
  } catch (e) { B.error = e.message; }
  B.cargando = false; if (tab === "canciones" && CN.vista === "buscar") render(); else toast("Terminó la búsqueda de la canción");
}
function textoDesdeBusqueda(R) {
  const out = [`Tono: ${R.tonalidad}`];
  R.estructura.forEach(s => { out.push("", `[${s.seccion}]`, `${s.acordes.trim().split(/\s+/).join("  ")}${s.repeticiones > 1 ? `  x${s.repeticiones}` : ""}`); });
  return out.join("\n");
}
function vistaBuscarCancion(v) {
  const B = AS.busq; const R = B.res;
  v.innerHTML = `
  <button class="btn ghost sm" id="cbVolver" style="margin:-6px 0 10px -8px">${ic("atras", 16)}Canciones</button>
  <h1>Buscar en internet</h1>
  <p class="lead">Escribí la canción y el artista. El asistente busca varias versiones del cifrado, las compara con lo que se sabe de la grabación original y te dice cuál es la más fiel. La letra no se copia: te deja el enlace.</p>
  ${!iaLista() ? `<div class="card"><p style="margin-top:0">Para buscar en internet hace falta conectar tu clave de Claude (se paga por uso, en tu cuenta de Anthropic).</p><button class="btn primary" id="cbConfig">${ic("llave", 16)}Conectar la clave</button></div>` : `
  <div class="cb-form"><div class="ac-txt rf-buscar"><span class="muted">${ic("buscar", 16)}</span><input id="cbQ" placeholder="Por ejemplo: Chipi chipi, Charly García" value="${esc(B.q)}" autocomplete="off" ${B.cargando ? "disabled" : ""}></div><button class="btn primary" id="cbIr" ${B.cargando ? "disabled" : ""}>Buscar</button></div>
  ${B.cargando ? `<div class="card cb-cargando"><span class="as-puntos"><i></i><i></i><i></i></span><div><b>Buscando y comparando versiones…</b><div class="small muted" id="cbSeg">Suele tardar entre 30 segundos y 2 minutos.</div></div></div>` : ""}
  ${B.error ? `<div class="card as-err-card">${mdHTML(B.error)}</div>` : ""}
  ${R ? `
  <div class="cb-res">
    <div class="cb-cab"><div class="grow"><h2 style="margin:0">${esc(R.titulo)}</h2><div class="muted">${esc(R.artista)}${R.disco ? ` · ${esc(R.disco)}` : ""}${R.anio ? ` · ${esc(R.anio)}` : ""}</div></div>
      <button class="btn primary" id="cbGuardar">${ic("check", 16)}Guardar en mis canciones</button></div>
    <div class="cb-datos"><div><span class="small muted">Tonalidad original</span><b>${esc(R.tonalidad)}</b></div><div><span class="small muted">Compás</span><b>${esc(R.compas || "—")}</b></div><div><span class="small muted">Capo en la versión elegida</span><b>${R.capo ? R.capo : "No"}</b></div></div>
    <h3>Estructura</h3>
    <div class="cb-est">${R.estructura.map(s => `<div><span class="cn-sec" style="margin:0">${esc(s.seccion)}</span><code>${esc(s.acordes)}${s.repeticiones > 1 ? ` ×${s.repeticiones}` : ""}</code>${s.nota ? `<small class="muted">${esc(s.nota)}</small>` : ""}</div>`).join("")}</div>
    ${cbVersionesHTML(R)}
    ${R.recursos?.length ? `<h3>Para tocarla</h3><ul class="cn-hall">${R.recursos.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
    ${R.notas ? `<p class="small muted">${esc(R.notas)}</p>` : ""}
    ${R.letra_url ? `<p><a class="cb-link" href="${esc(R.letra_url)}" target="_blank" rel="noopener">${ic("enlace", 14)}Ver la letra</a></p>` : ""}
    <p class="small muted">≈ US$ ${R.costo.toFixed(3).replace(".", ",")}${R.busquedas ? ` + ${R.busquedas} búsquedas` : ""}</p>
  </div>` : ""}`}`;
  $("#cbVolver").onclick = () => { CN.vista = "lista"; render(); };
  $("#cbConfig") && ($("#cbConfig").onclick = () => { AS.ajustes = true; irA("asistente"); });
  if (!iaLista()) return;
  const ir = () => { const q = $("#cbQ").value.trim(); if (q && !B.cargando) cnBuscarWeb(q); };
  $("#cbIr").onclick = ir; $("#cbQ").onkeydown = ev => ev.key === "Enter" && ir();
  if (B.cargando) { const t = setInterval(() => { const s = $("#cbSeg"); if (!s || !AS.busq.cargando) return clearInterval(t); s.textContent = `${Math.round((Date.now() - B.inicio) / 1000)} s · suele tardar entre 30 segundos y 2 minutos.`; }, 1000); }
  $("#cbGuardar") && ($("#cbGuardar").onclick = () => {
    const ahora = new Date().toISOString();
    const n = { id: uid(), titulo: R.titulo, artista: R.artista, texto: textoDesdeBusqueda(R), trans: 0, capo: null, creada: ahora, editada: ahora, ...((id => id ? { spotify: id } : {})((typeof RB !== "undefined" && RB.paraWeb?.q === B.q && RB.paraWeb.id) || spotifyId(R.spotify_url))),
      fuente: { tipo: "busqueda", consulta: B.q, anio: R.anio, disco: R.disco, capo: R.capo, versiones: R.versiones, elegida: R.version_elegida, razon: R.razon, recursos: R.recursos, letra: R.letra_url, notas: R.notas } };
    cnLista().push(n); guardar(); CN.id = n.id; CN.vista = "ver"; AS.busq.res = null; render(); window.scrollTo(0, 0); toast("Canción guardada");
  });
}
function cbVersionesHTML(R) {
  if (!R.versiones?.length) return "";
  return `<h3>Versiones comparadas</h3>
  <div class="cb-vers">${R.versiones.map(x => `<div class="cb-ver ${x.sitio === R.version_elegida || x.sitio === R.elegida ? "on" : ""}"><div class="row"><b class="grow">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.sitio)}</a>` : esc(x.sitio)}</b><span class="small muted">Tono ${esc(x.tono)}</span><span class="cb-tag cb-${esc(x.coincidencia)}">${{ alta: "Muy fiel", media: "Bastante fiel", baja: "Poco fiel" }[x.coincidencia] || esc(x.coincidencia)}</span></div><div class="small muted">${esc(x.diferencias)}</div></div>`).join("")}</div>
  ${R.razon ? `<p class="cb-razon"><b>La más fiel: ${esc(R.version_elegida || R.elegida)}.</b> ${esc(R.razon)}</p>` : ""}`;
}
