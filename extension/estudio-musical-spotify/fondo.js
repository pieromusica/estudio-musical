// Abre Estudio Musical con la canción. No guarda nada ni habla con otros servidores.
const APP = "https://pieromusica.github.io/estudio-musical/";
async function enviar(c) {
  const p = new URLSearchParams(); for (const k of ["spotify", "titulo", "artista"]) if (c?.[k]) p.set(k, String(c[k]).slice(0, 300));
  const url = `${APP}#enviar?${p}`, [abierta] = await chrome.tabs.query({ url: APP + "*" });
  if (!abierta) return chrome.tabs.create({ url });
  await chrome.tabs.update(abierta.id, { url, active: true }); chrome.windows.update(abierta.windowId, { focused: true }); // la misma pestaña, sin recargar
}
chrome.runtime.onMessage.addListener(m => { if (m?.tipo === "enviar") enviar(m.cancion); });
chrome.runtime.onInstalled.addListener(() => chrome.contextMenus.create({ id: "enviar", title: "Enviar a Estudio Musical", contexts: ["link"], targetUrlPatterns: ["https://open.spotify.com/track/*", "https://open.spotify.com/*/track/*"] }));
chrome.contextMenus.onClicked.addListener(i => enviar({ spotify: i.linkUrl }));
// El ícono de la barra: en Spotify manda la canción; en otra página abre Spotify
chrome.action.onClicked.addListener(async t => {
  if (!t.url?.startsWith("https://open.spotify.com/")) return chrome.tabs.create({ url: "https://open.spotify.com/" });
  try { await chrome.tabs.sendMessage(t.id, { tipo: "pedir" }); } catch (e) { chrome.tabs.reload(t.id); } // pestaña abierta antes de instalar la extensión
});
