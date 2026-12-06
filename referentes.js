// =====================================================================
//  REFERENTES y FRASES: vistas. Los datos están en referentes-datos.js
// =====================================================================
const RF = { sub: "referentes", cat: "todos", q: "", id: null };
const iniciales = n => { const w = n.replace(/^The /, "").split(/\s+/).filter(x => /^[A-ZÁÉÍÓÚ]/.test(x)); return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); };
const refPorId = id => REFERENTES.find(r => r.id === id);
const sinAcento = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const ytBuscar = (r, obra) => `https://www.youtube.com/results?search_query=${encodeURIComponent(`${obra.replace(/\s+—.*$/, "")} ${r.cat === "pop" && r.id === "beatles" ? "The Beatles" : r.nombre}`)}`;

function irDesdeReferente(ir) {
  if (ir.libro) { L.libro = ir.libro; L.cap = null; L.lector = false; irA("libros"); return; }
  if (ir.acorde) {
    const a = Sonido.parseAcorde(ir.acorde); if (!a || !AC_GR[a.tipo]) return;
    AC.raiz = a.pc; AC.tipo = a.tipo; AC.bajo = a.bajoPc; AC.modo = "buscar"; irA("acordes"); return;
  }
  if (ir.tab) irA(ir.tab);
}
const ETQ_IR = ir => ir.libro ? "Abrir el libro" : ir.acorde ? `Ver ${ir.acorde.replace("#", "♯").replace(/b(?=\d)/, "♭")} en Acordes` : ({ oido: "Ir a Oído", ritmo: "Ir a Ritmo", partituras: "Ir a Partituras", canciones: "Ir a Canciones", bocetos: "Ir a Bocetos", hoy: "Ir a Hoy" }[ir.tab] || "Abrir");

function todasLasFrases() {
  const out = []; REFERENTES.forEach(r => r.frases.forEach(f => out.push({ ...f, r }))); return out;
}
function fraseDelDia(fecha = new Date()) {
  const fs = todasLasFrases().filter(f => f.tipo === "cita"); const d = Math.floor((fecha - new Date(fecha.getFullYear(), 0, 0)) / 864e5);
  return fs[(d * 7) % fs.length];
}

function vistaReferentes(v) {
  if (RF.id && refPorId(RF.id)) return refFicha(v, refPorId(RF.id));
  const f = fraseDelDia();
  v.innerHTML = `
  <div class="page-head"><h1>Referentes</h1><p class="lead">Compositores, intérpretes y autores que vale la pena estudiar: quiénes fueron, qué aprender de cada uno, qué escuchar y lo que dijeron (con la fuente).</p></div>
  <div class="seg" style="margin-bottom:20px">${[["referentes", "Referentes"], ["frases", "Frases"]].map(([k, t]) => `<button data-rfsub="${k}" class="${RF.sub === k ? "on" : ""}">${t}</button>`).join("")}</div>
  <div id="rfCuerpo"></div>`;
  v.querySelectorAll("[data-rfsub]").forEach(b => b.onclick = () => { RF.sub = b.dataset.rfsub; render(); });
  const c = $("#rfCuerpo");
  if (RF.sub === "frases") return refFrases(c, f);
  const q = sinAcento(RF.q.trim());
  const lista = REFERENTES.filter(r => (RF.cat === "todos" || r.cat === RF.cat) && (!q || sinAcento(`${r.nombre} ${r.rol} ${r.pais} ${r.escuchar.map(e => e[0]).join(" ")}`).includes(q)));
  c.innerHTML = `
  <div class="rf-frase"><span class="muted">${ic("comillas", 20)}</span><div><p>${esc(f.txt)}</p><small>${esc(f.r.nombre)} · ${esc(f.fuente)}</small></div></div>
  <div class="rf-filtros">
    <div class="ac-txt rf-buscar"><span class="muted">${ic("buscar", 16)}</span><input id="rfQ" placeholder="Buscar por nombre, estilo o una obra…" value="${esc(RF.q)}" autocomplete="off"></div>
    ${segHTML("cat", REF_CATS, RF.cat)}
  </div>
  <div class="rf-lista" id="rfLista">${refFilas(lista)}</div>
  ${typeof abrirAsistente === "function" ? `<div class="rf-falta"><span class="muted">${ic("chat", 18)}</span><span class="grow">¿No está quien buscás, o querés ir más a fondo? El asistente busca en internet y te arma la ficha.</span><button class="btn sm" id="rfAsis">Preguntar</button></div>` : ""}`;
  enlazarPills(c.querySelector(".rf-filtros"), RF, () => { $("#rfLista").innerHTML = refFilas(REFERENTES.filter(r => (RF.cat === "todos" || r.cat === RF.cat) && (!RF.q || sinAcento(`${r.nombre} ${r.rol} ${r.pais} ${r.escuchar.map(e => e[0]).join(" ")}`).includes(sinAcento(RF.q))))); enlazarFilas(); });
  $("#rfQ").oninput = ev => { RF.q = ev.target.value; const qq = sinAcento(RF.q.trim()); $("#rfLista").innerHTML = refFilas(REFERENTES.filter(r => (RF.cat === "todos" || r.cat === RF.cat) && (!qq || sinAcento(`${r.nombre} ${r.rol} ${r.pais} ${r.escuchar.map(e => e[0]).join(" ")}`).includes(qq)))); enlazarFilas(); };
  $("#rfAsis") && ($("#rfAsis").onclick = () => abrirAsistente(RF.q.trim() ? `Armame una ficha de estudio sobre ${RF.q.trim()}: quién es, qué aportó, qué estudiar de su música y qué escuchar.` : "Armame una ficha de estudio sobre "));
  enlazarFilas();
}
function refFilas(lista) {
  if (!lista.length) return `<div class="empty">${ic("referentes", 26)}<b>No encontré a nadie</b><span>Probá con otra palabra o preguntale al asistente.</span></div>`;
  return lista.map(r => `<button class="rf-fila" data-rf="${r.id}"><span class="rf-av">${esc(iniciales(r.nombre))}</span><span class="grow"><b>${esc(r.nombre)}</b><small>${esc(r.rol)} · ${esc(r.anios)}</small></span>${r.frases.length ? `<span class="rf-n" title="Frases">${ic("comillas", 14)}${r.frases.length}</span>` : ""}${ic("siguiente", 16)}</button>`).join("");
}
function enlazarFilas() { document.querySelectorAll("[data-rf]").forEach(b => b.onclick = () => { RF.id = b.dataset.rf; render(); window.scrollTo(0, 0); }); }

function refFicha(v, r) {
  v.innerHTML = `
  <button class="btn ghost sm" id="rfVolver" style="margin:-6px 0 10px -8px">${ic("atras", 16)}Referentes</button>
  <div class="rf-cab"><span class="rf-av rf-av-g">${esc(iniciales(r.nombre))}</span><div><h1>${esc(r.nombre)}</h1><p class="lead" style="margin:0">${esc(r.rol)} · ${esc(r.anios)} · ${esc(r.pais)}</p></div></div>
  <div class="rf-bio">${r.bio.map(p => `<p>${esc(p)}</p>`).join("")}</div>
  ${r.estudiar.length ? `<h2>Qué estudiar</h2><div class="rf-est">${r.estudiar.map((e, i) => `<div class="rf-est-i"><span class="rf-num">${i + 1}</span><div class="grow"><b>${esc(e.t)}</b><p>${esc(e.d)}</p>${e.ir ? `<button class="btn sm" data-rfir="${i}">${esc(ETQ_IR(e.ir))}${ic("adelante", 14)}</button>` : ""}</div></div>`).join("")}</div>` : ""}
  ${r.escuchar.length ? `<h2>Para escuchar</h2><div class="rf-esc">${r.escuchar.map(([o, a]) => `<a class="rf-esc-i" href="${ytBuscar(r, o)}" target="_blank" rel="noopener"><span class="rf-play">${ic("play", 14)}</span><span class="grow">${esc(o)}</span><span class="muted small">${esc(a)}</span>${ic("enlace", 14)}</a>`).join("")}</div><p class="small muted">Los enlaces abren una búsqueda en YouTube.</p>` : ""}
  ${r.frases.length ? `<h2>Frases</h2>${r.frases.map(f => refFraseHTML(f)).join("")}` : ""}
  ${r.rel?.length ? `<h2>Conectado con</h2><div class="rf-rel">${r.rel.map(refPorId).filter(Boolean).map(x => `<button class="rf-chip" data-rf="${x.id}"><span class="rf-av rf-av-s">${esc(iniciales(x.nombre))}</span>${esc(x.nombre)}</button>`).join("")}</div>` : ""}
  ${typeof abrirAsistente === "function" ? `<div class="rf-falta" style="margin-top:28px"><span class="muted">${ic("chat", 18)}</span><span class="grow">Investigá más a fondo: el asistente busca en internet y te responde con fuentes.</span><button class="btn sm primary" id="rfInvestigar">Investigar a fondo</button></div>` : ""}`;
  $("#rfVolver").onclick = () => { RF.id = null; render(); };
  v.querySelectorAll("[data-rfir]").forEach(b => b.onclick = () => irDesdeReferente(r.estudiar[+b.dataset.rfir].ir));
  v.querySelectorAll("[data-rf]").forEach(b => b.onclick = () => { RF.id = b.dataset.rf; render(); window.scrollTo(0, 0); });
  $("#rfInvestigar") && ($("#rfInvestigar").onclick = () => abrirAsistente(`Investigá a fondo sobre ${r.nombre} (${r.rol}) para alguien que estudia piano y guitarra: su lenguaje musical, recursos concretos para practicar, obras clave para analizar y frases suyas verificadas con fuente.`));
}
function refFraseHTML(f, autor = false) {
  return `<figure class="rf-q ${f.tipo === "idea" ? "rf-idea" : ""}"><blockquote>${f.tipo === "idea" ? "" : "“"}${esc(f.txt)}${f.tipo === "idea" ? "" : "”"}</blockquote><figcaption>${autor ? `<button class="rf-link" data-rf="${f.r.id}">${esc(f.r.nombre)}</button> · ` : ""}${f.tipo === "idea" ? "<b>Idea, no cita textual.</b> " : ""}${esc(f.fuente)}</figcaption></figure>`;
}
function refFrases(c, hoy) {
  const fs = todasLasFrases();
  c.innerHTML = `
  <p class="muted" style="margin-top:0">Sólo frases con fuente conocida. Cuando la fuente está en otro idioma, la traducción es nuestra. Las que dicen “idea” resumen algo que la persona contó, sin ser palabras textuales.</p>
  <div class="rf-frases">${fs.map(f => refFraseHTML(f, true)).join("")}</div>
  <h2>¿Es de verdad?</h2>
  <p class="muted small">Frases muy compartidas que tienen el autor equivocado o no tienen fuente.</p>
  <div class="rf-dudosas">${FRASES_DUDOSAS.map(d => `<div class="rf-duda ${d.real ? "ok" : ""}"><b>“${esc(d.txt)}”</b><div class="small"><span class="rf-tag">${d.real ? "Verificada" : "Dudosa"}</span> Se la atribuyen a ${esc(d.dicen)}. ${esc(d.verdad)}${d.link ? ` <a href="${d.link}" target="_blank" rel="noopener">Ver la investigación</a>` : ""}</div></div>`).join("")}</div>`;
  c.querySelectorAll("[data-rf]").forEach(b => b.onclick = () => { RF.id = b.dataset.rf; RF.sub = "referentes"; render(); window.scrollTo(0, 0); });
}
