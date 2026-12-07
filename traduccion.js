// =====================================================================
//  TRADUCCIÓN AL ESPAÑOL de la letra, renglón por renglón, al lado del original.
//  Se traduce en tu dispositivo (traductor integrado de Chrome / Edge), con tu clave de Claude,
//  o pegás una traducción. Queda guardada con la canción en tu cuenta: nunca va al repositorio.
// =====================================================================
const TR = { panel: false, pegar: false, estado: "", trabajando: false };
const TR_NOMBRE = { en: "inglés", pt: "portugués", fr: "francés", it: "italiano", de: "alemán", es: "español" };
// Palabras frecuentes de cada idioma; sólo cuentan las que no se comparten con otro
const TR_PAL = (() => {
  const base = {
    es: "el la los las del y en que no es una pero por con para mi me te tu yo lo se como cuando muy está estoy porque hay más donde quiero sin sobre ya fue era nos les su sus esta este eso todo nada amor corazón vida noche siempre nunca hoy",
    en: "the and you to i a it of in my me is that your on all be for we with don't i'm it's love so what but this can when know like oh just one they will baby are was have no",
    pt: "não eu você é do da em um uma meu minha pra com mais seu sua tudo coração amor nao voce ela ele isso quero vou sem nós",
    fr: "je tu il elle nous vous les des est pas qui dans et un une mon ma pour sur ce avec mais moi toi suis",
    it: "che non di il e un una io tu mi ti è per con sono ma della cosa più amore questo quando sei",
    de: "ich du und der die das nicht ist ein eine mich dich mir dir wir sie es zu mit auf liebe",
  };
  const cuenta = {}; const sets = {};
  Object.entries(base).forEach(([l, t]) => { sets[l] = new Set(t.split(" ")); sets[l].forEach(w => cuenta[w] = (cuenta[w] || 0) + 1); });
  Object.values(sets).forEach(s => [...s].forEach(w => cuenta[w] > 1 && s.delete(w)));
  return sets;
})();
function trIdioma(lineas) {
  const ws = lineas.join(" ").toLowerCase().match(/[a-zà-ÿ']+/g) || []; if (ws.length < 8) return "?";
  const pts = Object.fromEntries(Object.keys(TR_PAL).map(l => [l, 0]));
  ws.forEach(w => Object.keys(TR_PAL).forEach(l => TR_PAL[l].has(w) && pts[l]++));
  const [mejor, n] = Object.entries(pts).sort((a, b) => b[1] - a[1])[0];
  return n >= 3 ? mejor : "?";
}
const trLetra = L => L.lineas.filter(o => o.t === "letra").map(o => o.txt.trim()).filter(Boolean);
const trClave = s => String(s || "").trim().replace(/\s+/g, " ");
const trDe = (c, txt) => c.trad?.t?.[trClave(txt)] ?? null;
const trLocalHay = () => typeof self !== "undefined" && "Translator" in self;

async function trConDispositivo(lineas, de) {
  const tarde = (ms, txt) => new Promise((_, mal) => setTimeout(() => mal(new Error(txt)), ms));
  const disp = await Promise.race([Translator.availability({ sourceLanguage: de, targetLanguage: "es" }), tarde(10000, "El traductor de este navegador no respondió. Probá otra opción.")]);
  if (disp === "unavailable") throw new Error(`El traductor de este navegador no tiene ${TR_NOMBRE[de] || de} → español.`);
  const tr = await Translator.create({ sourceLanguage: de, targetLanguage: "es", monitor(m) { m.addEventListener("downloadprogress", e => trEstado(`Bajando el traductor a este dispositivo… ${Math.round((e.loaded || 0) * 100)}%`)); } });
  const out = [];
  for (let i = 0; i < lineas.length; i++) { trEstado(`Traduciendo ${i + 1} de ${lineas.length}…`); out.push(await tr.translate(lineas[i])); }
  try { tr.destroy?.(); } catch (e) {}
  return out;
}
async function trConClaude(lineas, de) {
  const { resp } = await iaPedir({
    system: "Traducís letras de canciones al español rioplatense, natural y fiel al sentido (no literal palabra por palabra), para que un músico entienda qué dice cada renglón. Respondé SÓLO con un array JSON de strings: un elemento por renglón recibido, en el mismo orden y con la misma cantidad.",
    messages: [{ role: "user", content: `Idioma original: ${TR_NOMBRE[de] || "detectalo"}.\nRenglones (JSON):\n${JSON.stringify(lineas)}` }], effort: "low", max_tokens: 8000,
  });
  const txt = (resp.content || []).filter(b => b.type === "text").map(b => b.text).join("");
  let arr; try { arr = JSON.parse(txt.slice(txt.indexOf("["), txt.lastIndexOf("]") + 1)); } catch (e) { throw new Error("El asistente no devolvió la traducción en el formato esperado. Probá de nuevo."); }
  if (!Array.isArray(arr)) throw new Error("El asistente no devolvió la traducción.");
  return lineas.map((_, i) => String(arr[i] ?? ""));
}
function trGuardar(c, lineas, trad, motor, de) {
  const t = {}; lineas.forEach((l, i) => { if (trad[i] && trad[i].trim()) t[trClave(l)] = trad[i].trim(); });
  c.trad = { de, motor, fecha: new Date().toISOString(), t }; c.editada = c.editada || new Date().toISOString(); guardar();
}
function trEstado(txt) { TR.estado = txt; const el = $("#trEstado"); if (el) el.textContent = txt; }
const trGoogle = lineas => `https://translate.google.com/?sl=auto&tl=es&op=translate&text=${encodeURIComponent(lineas.join("\n").slice(0, 4500))}`;
const TR_MOTOR = { dispositivo: "traducida en este dispositivo", claude: "traducida por el asistente", pegada: "traducción pegada por vos" };

// Botón de la cabecera (sólo si la letra no está en español o ya hay traducción)
function trBotonHTML(c, L) {
  const de = trIdioma(trLetra(L)); if (!c.trad && (de === "es" || de === "?")) return "";
  return `<button class="btn sm ${CN.trad ? "sel" : ""}" id="cnTrad" title="Ver la letra traducida al español al lado">${ic("idioma", 16)}${CN.trad ? "Ocultar traducción" : "Traducción"}</button>`;
}
function trPanelHTML(c, L) {
  if (!CN.trad) return "";
  const lineas = trLetra(L); const de = c.trad?.de || trIdioma(lineas); if (!c.trad && (de === "es" || de === "?")) return ""; const local = trLocalHay(); const ia = typeof iaLista === "function" && iaLista();
  if (c.trad && !TR.pegar && !TR.panel) return `<div class="tr-barra small">${ic("idioma", 14)}<span class="grow">Del ${esc(TR_NOMBRE[de] || "original")} al español · ${esc(TR_MOTOR[c.trad.motor] || "traducción")}. Es una ayuda para entender la letra: revisala.</span><button class="btn sm ghost" id="trCorregir">${ic("lapiz", 14)}Corregir</button><button class="btn sm ghost" id="trRehacer">Rehacer</button></div>`;
  return `<div class="card tr-panel">
    <div class="sp-panel-cab"><b>Traducir al español</b><button class="btn ghost sm" id="trX" aria-label="Cerrar">${ic("x", 16)}</button></div>
    <p class="small muted" style="margin:4px 0 12px">${de !== "?" ? `La letra parece estar en ${esc(TR_NOMBRE[de] || de)}. ` : ""}Cada renglón aparece traducido al lado del original y queda guardado con la canción.</p>
    ${TR.pegar ? `<textarea id="trTexto" rows="10" placeholder="Pegá la traducción: un renglón por cada renglón de la letra, en el mismo orden">${esc(c.trad ? lineas.map(l => trDe(c, l) || "").join("\n") : "")}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn primary" id="trGuardarPegada">Guardar</button><button class="btn ghost" id="trVolverOps">Volver</button><span class="small muted">${lineas.length} renglones de letra</span></div>`
    : `<div class="row tr-ops">
      ${local ? `<button class="btn primary" id="trLocal" ${TR.trabajando ? "disabled" : ""}>${ic("idioma", 16)}Traducir en este dispositivo</button>` : ""}
      ${ia ? `<button class="btn ${local ? "" : "primary"}" id="trIA" ${TR.trabajando ? "disabled" : ""}>${ic("chat", 16)}Con el asistente</button>` : ""}
      <button class="btn ${local || ia ? "ghost" : "primary"}" id="trPegar">${ic("nota", 16)}Pegar una traducción</button>
      <a class="cb-link" href="${esc(trGoogle(lineas))}" target="_blank" rel="noopener">${ic("enlace", 14)}Abrir en Google Traductor</a></div>
    <p class="small muted" id="trEstado" style="margin:10px 0 0">${esc(TR.estado || (local ? "Gratis y sin conexión: el traductor de Chrome o Edge trabaja en tu compu." : `Este navegador no trae traductor integrado (Chrome o Edge en la compu sí).${ia ? " Podés usar el asistente con tu clave," : ""} Podés pegar una traducción o abrir la letra en Google Traductor y copiar el resultado.`))}</p>`}
  </div>`;
}
function trEnlazar(c, L) {
  const lineas = trLetra(L); const de = c.trad?.de || trIdioma(lineas);
  const correr = async (motor) => {
    TR.trabajando = true; trEstado("Preparando…"); render();
    try {
      const trad = motor === "dispositivo" ? await trConDispositivo(lineas, de === "?" ? "en" : de) : await trConClaude(lineas, de);
      trGuardar(c, lineas, trad, motor, de); TR.panel = false; TR.estado = ""; toast("Listo: letra traducida");
    } catch (e) { TR.estado = e.message || "No pude traducir"; }
    TR.trabajando = false; render();
  };
  $("#cnTrad") && ($("#cnTrad").onclick = () => {
    CN.trad = !CN.trad; TR.pegar = false; TR.panel = false; TR.estado = "";
    if (CN.trad && !c.trad && trLocalHay()) return correr("dispositivo"); // traduce directo, sin pasos de más
    render();
  });
  $("#trX") && ($("#trX").onclick = () => { if (c.trad) TR.panel = false; else CN.trad = false; TR.pegar = false; render(); });
  $("#trLocal") && ($("#trLocal").onclick = () => correr("dispositivo"));
  $("#trIA") && ($("#trIA").onclick = () => correr("claude"));
  $("#trPegar") && ($("#trPegar").onclick = () => { TR.pegar = true; render(); setTimeout(() => $("#trTexto")?.focus(), 0); });
  $("#trVolverOps") && ($("#trVolverOps").onclick = () => { TR.pegar = false; render(); });
  $("#trCorregir") && ($("#trCorregir").onclick = () => { TR.pegar = true; render(); });
  $("#trRehacer") && ($("#trRehacer").onclick = () => { TR.panel = true; TR.pegar = false; render(); });
  $("#trGuardarPegada") && ($("#trGuardarPegada").onclick = () => {
    const filas = $("#trTexto").value.replace(/\r/g, "").split("\n").map(s => s.trim()).filter(Boolean);
    if (!filas.length) return toast("Pegá la traducción primero");
    if (filas.length !== lineas.length) toast(`Pegaste ${filas.length} renglones y la letra tiene ${lineas.length}: se aparean en orden`);
    trGuardar(c, lineas, filas, c.trad?.motor === "pegada" || !c.trad ? "pegada" : c.trad.motor, de); TR.pegar = false; TR.panel = false; render();
  });
}
