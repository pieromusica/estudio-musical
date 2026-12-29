// Puente con la app: le avisa que la extensión está y le contesta búsquedas (ver rbPedirExt en recibir.js).
(() => {
const marca = document.documentElement.dataset; if (marca.estudioExt === chrome.runtime.getManifest().version && globalThis.estudioPuente) return;
globalThis.estudioPuente = true; marca.estudioExt = chrome.runtime.getManifest().version;
const doc = h => new DOMParser().parseFromString(h || "", "text/html");
const TIPO = { R: "acordes", T: "tablatura", B: "bajo", P: "piano", H: "armónica" };
// Resultados de La Cuerda: cada canción trae "TRB-123" (tipo y número de cada versión). Los nombres de página vienen en un script
// que no siempre está en el mismo orden que la lista: el nombre se arma con el título y se usa si figura ahí; si no, el enlace va al artista.
const nombrePagina = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim().replace(/ /g, "_");
function leerLaCuerda(html) {
  const lista = t => [...(html.match(new RegExp(`var ${t}=\\[([^\\]]*)\\]`))?.[1] || "").matchAll(/'([^']*)'/g)].map(m => m[1]), temas = lista("fns"), out = [];
  doc(html).querySelectorAll("#s_main li[lcd]").forEach(li => {
    const [tipos, nros = ""] = li.getAttribute("lcd").split("-"), a = li.closest("tr")?.querySelector("td a"), banda = a?.getAttribute("href").match(/^\/([a-z0-9_]+)\/$/)?.[1]; if (!banda) return;
    const titulo = li.textContent.trim(), base = { titulo, artista: a.textContent.trim() }, u = `https://acordes.lacuerda.net/${banda}/`;
    const tema = nombrePagina(titulo); if (!temas.includes(tema)) return out.push({ ...base, tipo: "en la página del artista", url: u });
    [...tipos].forEach((t, k) => { const n = +(nros[k] || k + 1); out.push({ ...base, tipo: [TIPO[t], tipos.length > 1 ? `versión ${n}` : ""].filter(Boolean).join(", "), url: `${u}${tema}${n > 1 ? `-${n}` : ""}.shtml` }); });
  });
  return out;
}
window.addEventListener("message", async ev => {
  const m = ev.data; if (ev.source !== window || ev.origin !== location.origin || m?.para !== "estudio-ext") return; let r = null;
  try {
    if (m.pide === "artista") r = doc(await chrome.runtime.sendMessage({ tipo: "artista", id: m.id })).title.match(/ [-–] [^-–]+ (?:by|de|por) (.+) \| Spotify$/)?.[1] || null;
    if (m.pide === "buscar") { const hs = (await chrome.runtime.sendMessage({ tipo: "buscar", titulo: m.titulo, artista: m.artista }) || []).filter(Boolean); if (hs.length) r = [...new Map(hs.flatMap(leerLaCuerda).map(x => [x.url, x])).values()]; }
    if (m.pide === "traer") r = [...doc(await chrome.runtime.sendMessage({ tipo: "traer", url: m.url })).querySelectorAll("#t_body pre, pre")].map(p => p.textContent).sort((a, b) => b.length - a.length)[0]?.trim() || null;
  } catch (e) {}
  window.postMessage({ para: "estudio-app", n: m.n, r }, location.origin);
});
})();
