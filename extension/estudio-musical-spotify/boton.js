// Botón "Enviar a Estudio Musical" en open.spotify.com. Lee la canción que suena o, si no suena nada, la de la página.
const txt = e => (e?.textContent || "").trim();
const idDe = u => { try { u = decodeURIComponent(u || ""); } catch (e) {} return u.match(/(?:\/track\/|spotify:track:)([A-Za-z0-9]{22})/)?.[1] || ""; };
function sonando() {
  const w = document.querySelector('[data-testid="now-playing-widget"]'); let titulo = "", artista = "", spotify = "";
  if (w) {
    titulo = txt(w.querySelector('[data-testid="context-item-info-title"]')) || txt(w.querySelector('[data-testid="context-item-link"]'));
    artista = [...new Set([...w.querySelectorAll('a[href*="/artist/"]')].map(txt).filter(Boolean))].join(", ") || txt(w.querySelector('[data-testid="context-item-info-artist"]'));
    spotify = [...w.querySelectorAll("a[href]")].map(a => idDe(a.getAttribute("href"))).find(Boolean) || "";
  }
  const t = document.title.match(/^(.+) • (.+)$/); if (!titulo && t) { titulo = t[1]; artista = t[2]; } // mientras suena, la pestaña se llama "Canción • Artista"
  const m = navigator.mediaSession?.metadata; if (!titulo && m?.title) { titulo = m.title; artista = m.artist || ""; }
  return titulo || spotify ? { titulo, artista, spotify } : null;
}
function pagina() {
  const spotify = idDe(location.pathname); if (!spotify) return null;
  const cab = document.querySelector('main [data-testid="entityTitle"]') || document.querySelector("main h1");
  const t = document.title.match(/^(.+?) [-–] [^-–]+ (?:by|de|por) (.+) \| Spotify$/); // por si cambia la página
  return { spotify, titulo: txt(cab?.querySelector("h1") || cab) || t?.[1] || "", artista: [...document.querySelectorAll('main [data-testid="creator-link"]')].map(txt).filter(Boolean).join(", ") || t?.[2] || "" };
}
const cual = () => sonando() || pagina();
function mandar() { const c = cual(); if (!c) return aviso("Poné una canción primero"); try { chrome.runtime.sendMessage({ tipo: "enviar", cancion: c }); } catch (e) { aviso("Recargá esta página"); } }
const b = document.createElement("button"); b.type = "button"; b.id = "estudio-musical-enviar";
b.style.cssText = "position:fixed;right:16px;bottom:96px;z-index:9999;display:none;max-width:260px;padding:10px 16px;border:0;border-radius:999px;background:#c8102e;color:#fff;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 4px 16px rgb(0 0 0/.4);cursor:pointer;text-align:left";
const ROTULO = "Enviar a Estudio Musical"; b.textContent = ROTULO; b.onclick = mandar;
let reloj; function aviso(t) { b.style.display = "block"; b.textContent = t; clearTimeout(reloj); reloj = setTimeout(() => { b.textContent = ROTULO; pintar(); }, 2500); }
function pintar() { if (!b.isConnected) document.body.append(b); const c = cual(); if (b.textContent === ROTULO) b.style.display = c ? "block" : "none"; b.title = c ? [c.titulo, c.artista].filter(Boolean).join(" · ") : ""; }
setInterval(pintar, 1500); pintar();
chrome.runtime.onMessage.addListener(m => { if (m?.tipo === "pedir") mandar(); });
