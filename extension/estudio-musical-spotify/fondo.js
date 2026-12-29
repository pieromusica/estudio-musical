// Abre Estudio Musical con la canción. No guarda nada. Sólo consulta La Cuerda y la página de la canción en Spotify, cuando la app lo pide.
const APP = "https://pieromusica.github.io/estudio-musical/";
async function enviar(c) {
  const p = new URLSearchParams(); for (const k of ["spotify", "titulo", "artista", "fuente", "texto"]) if (c?.[k]) p.set(k, String(c[k]).slice(0, k === "texto" ? 60000 : 300));
  const url = `${APP}#enviar?${p}`, [abierta] = await chrome.tabs.query({ url: APP + "*" });
  if (!abierta) return chrome.tabs.create({ url });
  await chrome.tabs.update(abierta.id, { url, active: true }); chrome.windows.update(abierta.windowId, { focused: true }); // la misma pestaña, sin recargar
}
chrome.runtime.onMessage.addListener(m => { if (m?.tipo === "enviar") enviar(m.cancion); });
// Pedidos de la app (app.js). Devuelve el HTML; lo lee app.js
const pagina = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(9000) }); return r.ok ? r.text() : ""; };
chrome.runtime.onMessage.addListener((m, de, contestar) => {
  if (!de.url?.startsWith(APP)) return;
  if (m?.tipo === "artista" && /^[A-Za-z0-9]{22}$/.test(m.id)) { pagina(`https://open.spotify.com/track/${m.id}`).then(contestar, () => contestar("")); return true; }
  if (m?.tipo === "traer" && /^https:\/\/acordes\.lacuerda\.net\/[a-z0-9_]+\/[a-z0-9_]+(-\d+)?\.shtml$/.test(m.url)) { pagina(m.url).then(contestar, () => contestar("")); return true; }
  if (m?.tipo === "buscar" && m.titulo) {
    const q = [...(m.artista ? [`${m.titulo} ${m.artista}`] : []), m.titulo].map(x => `https://acordes.lacuerda.net/busca.php?exp=${encodeURIComponent(String(x).slice(0, 200))}`);
    (async () => { const r = []; for (const u of q) r.push(await pagina(u).catch(() => "")); return r; })().then(contestar); return true; // de a una, para no cargar el sitio
  }
});
// Al instalar o actualizar: las pestañas de la app que ya estaban abiertas también se conectan
chrome.runtime.onInstalled.addListener(async () => { for (const t of await chrome.tabs.query({ url: APP + "*" })) chrome.scripting.executeScript({ target: { tabId: t.id }, files: ["app.js"] }).catch(() => {}); });
chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.removeAll(() => chrome.contextMenus.create({ id: "enviar", title: "Enviar a Estudio Musical", contexts: ["link"], targetUrlPatterns: ["https://open.spotify.com/track/*", "https://open.spotify.com/*/track/*"] })));
chrome.contextMenus.onClicked.addListener(i => enviar({ spotify: i.linkUrl }));
// El ícono de la barra: en Spotify manda la canción; en otra página abre Spotify
chrome.action.onClicked.addListener(async t => {
  if (!/^https:\/\/(open\.spotify\.com|acordes\.lacuerda\.net|www\.cifraclub\.com(\.br)?|tabs\.ultimate-guitar\.com)\//.test(t.url || "")) return chrome.tabs.create({ url: "https://open.spotify.com/" });
  try { await chrome.tabs.sendMessage(t.id, { tipo: "pedir" }); } catch (e) { chrome.tabs.reload(t.id); } // pestaña abierta antes de instalar la extensión
});
