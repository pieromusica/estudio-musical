// Botón "Traer a Estudio Musical" en los sitios de acordes: manda el cifrado que estás viendo (o lo que seleccionaste).
const ROTULO = "Traer a Estudio Musical";
function cifrado() {
  const s = String(getSelection()).trim(); if (s.length > 40) return s;
  return [...document.querySelectorAll("pre")].filter(p => p.offsetParent).map(p => p.innerText).sort((a, b) => b.length - a.length)[0]?.trim() || "";
}
const b = document.createElement("button"); b.type = "button"; b.id = "estudio-musical-traer"; b.textContent = ROTULO;
b.style.cssText = "position:fixed;right:16px;bottom:110px;z-index:2147483000;display:none;padding:12px 18px;border:0;border-radius:999px;background:#c8102e;color:#fff;font:600 14px/1.3 system-ui,sans-serif;box-shadow:0 4px 16px rgb(0 0 0/.35);cursor:pointer";
b.onmousedown = ev => ev.preventDefault(); // no perder la selección
function mandar() {
  const texto = cifrado(); let t = "Acá no encontré un cifrado"; if (texto) try { chrome.runtime.sendMessage({ tipo: "enviar", cancion: { texto, titulo: document.querySelector("h1")?.textContent.trim() || "", fuente: location.origin + location.pathname } }); return; } catch (e) { t = "Recargá esta página"; }
  b.style.display = "block"; b.textContent = t; setTimeout(() => b.textContent = ROTULO, 2500);
}
b.onclick = mandar;
const ver = () => { if (!b.isConnected) document.body.append(b); if (b.textContent === ROTULO) b.style.display = cifrado().length > 40 ? "block" : "none"; };
setInterval(ver, 1500); ver(); chrome.runtime.onMessage.addListener(m => { if (m?.tipo === "pedir") mandar(); });
