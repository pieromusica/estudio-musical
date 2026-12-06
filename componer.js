// =====================================================================
//  COMPONER: asistente de composición que usa lo que dicen uno, varios o
//  todos los libros (resúmenes propios de libros-datos.js) y lo que el
//  usuario ya estudió. Reutiliza iaPedir/mdHTML (asistente.js),
//  reproducirEjemplo/leerSecuencia (libros.js) y los bocetos (app.js).
// =====================================================================
const CLAVE_COMP = "estudio-musical-componer";
const claveComp = () => { const c = typeof cuentaActiva === "function" && cuentaActiva(); return c ? `${CLAVE_COMP}:${c.id}` : CLAVE_COMP; };
const CP = { fuentes: null, soloEstudiado: false, inst: "piano", largo: "16", boceto: "", pedido: "", cargando: false, inicio: 0, error: "", lista: null, actual: 0, conv: null, sonando: null };
const CP_INST = [["piano", "Piano"], ["guitarra", "Guitarra"], ["bajo", "Bajo"], ["banda", "Banda"]];
const CP_LARGO = [["8", "8 compases"], ["16", "16"], ["32", "32"]];
const CP_SUGS = ["Una balada nostálgica en menor, que termine con esperanza", "Algo modal y misterioso para piano, con un ostinato", "Una zamba con sesquiáltera y una frase bien de Vega", "Un tema pop con estribillo luminoso usando préstamo modal"];

function cpLista() { if (!CP.lista) { try { CP.lista = JSON.parse(localStorage.getItem(claveComp())) || []; } catch { CP.lista = []; } } return CP.lista; }
function cpGuardar() { try { localStorage.setItem(claveComp(), JSON.stringify(cpLista().slice(0, 15))); } catch { /* sin espacio: queda en memoria */ } }
function cpFuentes() { return CP.fuentes ||= LIBROS.map(l => l.id); }

// Lo que la IA lee de cada libro: idea, puntos y ejercicio de cada capítulo (sin ejemplos de audio ni quiz)
function cpContexto() {
  const ids = cpFuentes(); let txt = "", n = 0;
  for (const l of LIBROS.filter(x => ids.includes(x.id))) {
    const caps = capsDe(l).filter(c => !CP.soloEstudiado || estLibro(l.id).caps[c.id]?.estudiado);
    if (!caps.length) continue;
    txt += `\n\n## Libro "${l.titulo}" (${l.autor}) [libro_id: ${l.id}]\n${l.sobre}\n`;
    caps.forEach(c => {
      const ec = estLibro(l.id).caps[c.id] || {};
      txt += `\n### [${c.id}] Cap. ${c.n}: ${c.t}${ec.estudiado ? " (ya lo estudió)" : ""}\nIdea: ${c.idea}\n${(c.puntos || []).map(p => `- ${p}`).join("\n")}\nEjercicio del capítulo: ${c.hacer || ""}${ec.notas ? `\nNotas propias del alumno: ${ec.notas}` : ""}\n`;
      n++;
    });
  }
  return { txt, n };
}
function cpSistema(ctx) {
  return `${iaSistema()}

Ahora trabajás como asistente de composición. El alumno te pide una idea musical y vos la componés aplicando SOLO los recursos de los libros que eligió (resúmenes abajo). Cada recurso que uses tiene que citar el capítulo de donde sale con su id exacto (por ejemplo ci-08 o pi-16). No inventes ids.

Reglas musicales para que la app lo pueda tocar:
- Acordes en cifrado americano (C, Am, F#m7b5, Bb/D, G7sus4...), UN acorde por compás, separados por espacio. Si querés dos acordes en un compás, poné más compases.
- La melodía en el formato de la app: notas como C4, F#4 o Bb3 con su duración en pulsos después de dos puntos (C4:1 D4:0.5 E4:0.5 G4:2). Silencio: _:1. Registro cómodo entre C4 y C6. La suma de duraciones de cada sección tiene que dar compases × pulsos del compás.
- El pulso es la negra en 2/4, 3/4 y 4/4, y la corchea en 6/8 y 12/8. El tempo es en pulsos por minuto.
- Pensá en el instrumento pedido y en un músico de nivel intermedio alto que está retomando: desafiante pero tocable.
- Explicá en castellano rioplatense, claro y breve.
- Entregá todo con la herramienta entregar_composicion, una sola vez.

Resúmenes de los libros elegidos (${ctx.n} capítulos):${ctx.txt}`;
}
const HERR_COMP = {
  name: "entregar_composicion", strict: true,
  description: "Entrega la composición terminada. Llamala una sola vez.",
  input_schema: {
    type: "object", additionalProperties: false,
    required: ["titulo", "idea", "tonalidad", "compas", "tempo", "secciones", "recursos", "como_seguir", "ejercicio"],
    properties: {
      titulo: { type: "string" },
      idea: { type: "string", description: "Qué emoción o imagen busca y cómo la consigue, en 2 a 4 oraciones" },
      tonalidad: { type: "string", description: "Ej: Am, C, D dórico" },
      compas: { type: "string", description: "Ej: 4/4, 3/4, 6/8" },
      tempo: { type: "integer", description: "Pulsos por minuto (corcheas en 6/8)" },
      secciones: { type: "array", items: { type: "object", additionalProperties: false, required: ["nombre", "acordes", "melodia", "como_tocarla"], properties: {
        nombre: { type: "string", description: "A, B, Intro, Estrofa, Estribillo..." },
        acordes: { type: "string", description: "Un acorde por compás separado por espacios. Ej: Am F C G" },
        melodia: { type: "string", description: "Formato de la app: C4:1 D4:0.5 _:1 ..." },
        como_tocarla: { type: "string", description: "Voicings, rasgueo o patrón de acompañamiento para el instrumento pedido" } } } },
      recursos: { type: "array", items: { type: "object", additionalProperties: false, required: ["recurso", "capitulo_id", "donde", "por_que"], properties: {
        recurso: { type: "string", description: "Nombre del recurso. Ej: dominante secundaria, punto cardinal, frase de Vega" },
        capitulo_id: { type: "string", description: "Id exacto del capítulo, ej: pi-16" },
        donde: { type: "string", description: "En qué sección o compás aparece" },
        por_que: { type: "string", description: "Qué aporta a la idea" } } } },
      como_seguir: { type: "array", items: { type: "string" }, description: "3 a 5 pasos concretos para desarrollarla" },
      ejercicio: { type: "string", description: "Un ejercicio corto para practicar hoy a partir de esta idea" },
    },
  },
};
function cpPedidoTexto() {
  const b = CP.boceto && db.bocetos.find(x => x.id === CP.boceto);
  return `${CP.pedido.trim() || "Sorprendeme con una idea que aplique lo más interesante de los libros."}

Instrumento: ${CP_INST.find(i => i[0] === CP.inst)[1]}. Largo total aproximado: ${CP.largo} compases.${b ? `

Partí de este boceto mío y desarrollalo (respetá lo que tiene de bueno):
Título: ${b.titulo || "sin título"} · Tonalidad: ${b.tonalidad} · Tempo: ${b.tempo} · Compás: ${b.compas}
Acordes: ${b.acordes || "(sin acordes)"}
Notas: ${b.notas || "(sin notas)"}` : ""}`;
}
async function cpComponer(cambios = "") {
  if (CP.cargando) return;
  const ctx = cpContexto();
  if (!ctx.n) { CP.error = CP.soloEstudiado ? "Todavía no marcaste capítulos como estudiados en esos libros. Destildá “Sólo lo que ya estudié” o elegí otro libro." : "Elegí al menos un libro."; render(); return; }
  const previo = cambios && CP.conv;
  let msgs;
  if (previo) { // pedir cambios sobre la última: se responde a la herramienta y se agrega el pedido
    const uso = CP.conv[CP.conv.length - 1].content.find(b => b.type === "tool_use");
    msgs = [...CP.conv, { role: "user", content: [{ type: "tool_result", tool_use_id: uso.id, content: "Recibido." }, { type: "text", text: `Hacé estos cambios y volvé a entregar la composición completa: ${cambios}` }] }];
  } else msgs = [{ role: "user", content: cpPedidoTexto() }];
  CP.cargando = true; CP.error = ""; CP.inicio = Date.now(); render();
  try {
    const r = await iaPedir({ system: cpSistema(ctx), messages: msgs, tools: [{ ...HERR_COMP }], effort: "high", max_tokens: 16000 });
    const uso = r.resp.content.find(b => b.type === "tool_use" && b.name === "entregar_composicion");
    if (uso) {
      const comp = { ...uso.input, id: uid(), fecha: new Date().toISOString(), pedido: previo ? `${cpLista()[CP.actual]?.pedido || ""} · Cambios: ${cambios}` : CP.pedido, fuentes: cpFuentes().slice(), soloEstudiado: CP.soloEstudiado, inst: CP.inst, costo: r.uso.costo, modelo: r.modelo };
      cpLista().unshift(comp); CP.actual = 0; CP.conv = r.conv; cpGuardar();
    } else if (r.resp.stop_reason === "refusal") CP.error = "Claude prefirió no responder ese pedido. Probá reformularlo.";
    else CP.error = iaTextoYFuentes(r.conv.slice(msgs.length)).txt || "No llegó una composición. Probá de nuevo.";
  } catch (e) { CP.error = e.message; }
  CP.cargando = false;
  if (tab === "componer") { render(); window.scrollTo(0, 0); } else toast("El asistente terminó la composición");
}

// ---------------- Audio: acordes + melodía de una sección ----------------
const cpPulsos = c => +String(c || "4").split("/")[0] || 4; // en 6/8 el pulso es la corchea
function cpEjemplo(comp, secs) {
  const pulsos = cpPulsos(comp.compas);
  const p = secs.map(s => s.acordes).join(" ");
  const n = secs.map(s => { const tot = leerSecuencia(s.melodia).total; const falta = leerProgresion(s.acordes).acordes.length * pulsos - tot; return s.melodia + (falta > 0.01 ? ` _:${falta}` : ""); }).join(" ");
  return { p, n, pulsos, bpm: comp.tempo || 90 };
}
function cpTocar(clave, comp, secs) {
  if (CP.sonando === clave) { Sonido.callar(); cpMarcar(null); return; }
  Sonido.callar(); const dur = reproducirEjemplo(cpEjemplo(comp, secs)); cpMarcar(clave, dur);
}
function cpMarcar(clave, dur = 0) {
  CP.sonando = clave; clearTimeout(CP.tSon);
  document.querySelectorAll("[data-cpplay]").forEach(b => {
    const on = b.dataset.cpplay === clave; b.classList.toggle("on", on);
    b.querySelector(".pb")?.replaceChildren(document.createRange().createContextualFragment(ic(on ? "stop" : "play", 16)));
    const barra = b.closest(".cp-sec")?.querySelector(".ej-prog i");
    if (barra) { barra.style.transition = "none"; barra.style.width = "0"; if (on) { barra.offsetWidth; barra.style.transition = `width ${dur}s linear`; barra.style.width = "100%"; } }
  });
  if (clave) CP.tSon = setTimeout(() => cpMarcar(null), dur * 1000);
}

// ---------------- Vista ----------------
function cabeceraAsistente(sub) {
  return `<div class="seg seg-top">${[["asistente", "Preguntar", "chat"], ["componer", "Componer", "bocetos"]].map(([k, t, i]) => `<button data-asub="${k}" class="${k === sub ? "on" : ""}">${ic(i, 16)}${t}</button>`).join("")}</div>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-asub]"); if (b && b.dataset.asub !== tab) irA(b.dataset.asub); });
function abrirComponer(pedido = "", fuentes = null) { if (pedido) CP.pedido = pedido; if (fuentes) CP.fuentes = fuentes; irA("componer"); }

function vistaComponer(v) {
  const lista = cpLista(); const comp = lista[CP.actual];
  const ids = cpFuentes();
  v.innerHTML = `${cabeceraAsistente("componer")}
  <div class="page-head"><h1>Componer</h1><p class="lead">Contale qué querés escribir. El asistente compone una idea con acordes y melodía usando lo que dicen los libros que elijas, y te muestra de qué capítulo sale cada recurso.</p></div>
  ${!iaLista() ? `<div class="card"><p style="margin-top:0">Para componer con el asistente hace falta conectar tu clave de Claude (se paga por uso, en tu cuenta de Anthropic).</p><button class="btn primary" id="cpConfig">${ic("llave", 16)}Conectar la clave</button></div>` : `
  <div class="card cp-form">
    <label>Con qué libros</label>
    <div class="cp-libros">${LIBROS.map(l => { const p = progresoLibro(l); return `<label class="cp-libro ${ids.includes(l.id) ? "on" : ""}"><input type="checkbox" data-cplib="${l.id}" ${ids.includes(l.id) ? "checked" : ""}><span class="dot area-${l.area}"></span><span class="grow"><b>${esc(l.titulo)}</b><small class="muted">${esc(l.autor.split("·")[0].trim())} · ${p.hechos}/${p.total} estudiados</small></span></label>`; }).join("")}</div>
    <div class="row cp-opts">
      <button class="btn ghost sm" id="cpTodos">${ids.length === LIBROS.length ? "Ninguno" : "Todos los libros"}</button>
      <label class="tgl"><input type="checkbox" id="cpEst" ${CP.soloEstudiado ? "checked" : ""}> Sólo lo que ya estudié</label>
    </div>
    <label for="cpTxt">Qué querés componer</label>
    <textarea id="cpTxt" rows="3" placeholder="Emoción, estilo, para qué es, qué recurso querés probar…">${esc(CP.pedido)}</textarea>
    <div class="cp-sugs">${CP_SUGS.map(s => `<button class="as-sug">${esc(s)}</button>`).join("")}</div>
    <div class="cp-params">
      <div><label>Instrumento</label>${segHTML("cpinst", CP_INST, CP.inst)}</div>
      <div><label>Largo</label>${segHTML("cplargo", CP_LARGO, CP.largo)}</div>
      ${db.bocetos.some(b => b.usuarioId === db.usuarioActual) ? `<div class="grow"><label for="cpBoc">Partir de un boceto</label><select id="cpBoc"><option value="">Ninguno, empezar de cero</option>${db.bocetos.filter(b => b.usuarioId === db.usuarioActual).map(b => `<option value="${b.id}" ${b.id === CP.boceto ? "selected" : ""}>${esc(b.titulo || "Sin título")}</option>`).join("")}</select></div>` : ""}
    </div>
    <div class="row" style="margin-top:16px"><button class="btn primary" id="cpIr" ${CP.cargando ? "disabled" : ""}>${ic("bocetos", 16)}Componer</button><span class="small muted">${esc(IA_MODELOS.find(m => m[0] === iaModelo())?.[1] || "")} · suele tardar entre 30 segundos y 2 minutos</span></div>
  </div>
  ${CP.cargando ? `<div class="card cb-cargando"><span class="as-puntos"><i></i><i></i><i></i></span><div><b>Componiendo con los libros…</b><div class="small muted" id="cpSeg">Leyendo los capítulos y probando ideas.</div></div></div>` : ""}
  ${CP.error ? `<div class="card as-err-card">${mdHTML(CP.error)}</div>` : ""}
  ${comp ? cpResultadoHTML(comp) : ""}
  ${lista.length > 1 ? `<h3 style="margin-top:28px">Anteriores</h3><div class="list">${lista.map((c, i) => i === CP.actual ? "" : `<button class="lrow lrow-btn cp-ant" data-cpver="${i}"><span class="boc-ic">${ic("bocetos", 16)}</span><span class="t boc-t"><span>${esc(c.titulo)}</span><span class="boc-sub">${esc(c.tonalidad)} · ${esc(c.compas)} · ${c.tempo} bpm</span></span><span class="num">${c.fecha.slice(8, 10)}/${c.fecha.slice(5, 7)}</span></button>`).join("")}</div>` : ""}`}`;

  $("#cpConfig") && ($("#cpConfig").onclick = () => { AS.ajustes = true; irA("asistente"); });
  if (!iaLista()) return;
  v.querySelectorAll("[data-cplib]").forEach(c => c.onchange = () => { CP.fuentes = [...v.querySelectorAll("[data-cplib]:checked")].map(x => x.dataset.cplib); c.closest(".cp-libro").classList.toggle("on", c.checked); $("#cpTodos").textContent = CP.fuentes.length === LIBROS.length ? "Ninguno" : "Todos los libros"; });
  $("#cpTodos").onclick = () => { CP.pedido = $("#cpTxt").value; CP.fuentes = CP.fuentes.length === LIBROS.length ? [] : LIBROS.map(l => l.id); render(); };
  $("#cpEst").onchange = ev => CP.soloEstudiado = ev.target.checked;
  $("#cpTxt").oninput = ev => CP.pedido = ev.target.value;
  $("#cpBoc") && ($("#cpBoc").onchange = ev => CP.boceto = ev.target.value);
  enlazarPills(v.querySelector(".cp-params"), { cpinst: CP.inst, cplargo: CP.largo }, () => { CP.inst = v.querySelector("[data-pill='cpinst'] .on").dataset.v; CP.largo = v.querySelector("[data-pill='cplargo'] .on").dataset.v; });
  v.querySelectorAll(".cp-sugs .as-sug").forEach(b => b.onclick = () => { $("#cpTxt").value = CP.pedido = b.textContent; });
  $("#cpIr").onclick = () => { CP.conv = null; cpComponer(); };
  v.querySelectorAll("[data-cpver]").forEach(b => b.onclick = () => { CP.actual = +b.dataset.cpver; CP.conv = null; render(); $(".cp-res")?.scrollIntoView({ block: "start" }); });
  if (CP.cargando) { const t = setInterval(() => { const s = $("#cpSeg"); if (!s || !CP.cargando) return clearInterval(t); s.textContent = `${Math.round((Date.now() - CP.inicio) / 1000)} s · leyendo los capítulos y probando ideas.`; }, 1000); }
  if (comp) cpEnlazarResultado(v, comp);
}
function cpCap(id) { for (const l of LIBROS) { const c = capPorId(l, id); if (c) return { l, c }; } return null; }
function cpResultadoHTML(c) {
  const { malos } = leerProgresion(c.secciones.map(s => s.acordes).join(" "));
  return `<div class="cp-res">
    <div class="cb-cab"><div class="grow"><h2 style="margin:0">${esc(c.titulo)}</h2><div class="muted small">${c.fuentes.map(id => esc(libroPorId(id)?.titulo || id)).join(" · ")}${c.soloEstudiado ? " · sólo lo estudiado" : ""}</div></div>
      <button class="btn primary" id="cpBoceto">${ic("bocetos", 16)}Guardar como boceto</button></div>
    <p>${esc(c.idea)}</p>
    <div class="cb-datos"><div><span class="small muted">Tonalidad</span><b>${esc(c.tonalidad)}</b></div><div><span class="small muted">Compás</span><b>${esc(c.compas)}</b></div><div><span class="small muted">Tempo</span><b>${c.tempo} bpm</b></div></div>
    <div class="row" style="margin:4px 0 12px"><h3 class="grow" style="margin:0">Secciones</h3><button class="btn sm" data-cpplay="todo"><span class="pb">${ic("play", 16)}</span>Escuchar todo</button></div>
    <div class="cp-secs">${c.secciones.map((s, i) => `<div class="cp-sec">
      <button class="cp-pb" data-cpplay="s${i}" aria-label="Escuchar ${esc(s.nombre)}"><span class="pb">${ic("play", 16)}</span></button>
      <div class="grow"><div class="row"><span class="cn-sec" style="margin:0">${esc(s.nombre)}</span><code class="chordline">${esc(s.acordes)}</code></div>
      <div class="small muted" style="margin-top:4px">${esc(s.como_tocarla)}</div></div>
      <div class="ej-prog"><i></i></div></div>`).join("")}</div>
    ${malos.length ? `<p class="small" style="color:var(--bad)">La app no sabe tocar: ${esc(malos.join(", "))}. Se saltean al escuchar.</p>` : ""}
    <h3>De dónde sale cada recurso</h3>
    <div class="list cp-recs">${c.recursos.map(r => { const f = cpCap(r.capitulo_id); return `<div class="cp-rec"><span class="dot area-${f?.c.area || "composicion"}"></span><div class="grow"><b>${esc(r.recurso)}</b> <span class="muted small">· ${esc(r.donde)}</span><div class="small">${esc(r.por_que)}</div></div>${f ? `<button class="btn ghost sm" data-cpcap="${f.l.id}|${f.c.id}" title="${esc(f.l.titulo)}: ${esc(f.c.t)}">${ic("libros", 14)}<span>${esc(f.l.titulo.split(" ")[0])} ${esc(f.c.n)}</span></button>` : `<span class="small muted">${esc(r.capitulo_id)}</span>`}</div>`; }).join("")}</div>
    <h3>Cómo seguir</h3><ol class="cp-pasos">${c.como_seguir.map(p => `<li>${esc(p)}</li>`).join("")}</ol>
    <div class="card soft"><b>Para practicar hoy</b><div style="margin-top:4px">${esc(c.ejercicio)}</div></div>
    <div class="cp-cambios"><input id="cpCambio" placeholder="Pedile cambios: más tensión en la B, otro final, menos notas…" autocomplete="off"><button class="btn" id="cpCambiar" ${CP.cargando ? "disabled" : ""}>Rehacer</button></div>
    <p class="small muted">${esc(IA_MODELOS.find(m => m[0] === c.modelo)?.[1] || c.modelo || "")}${c.costo !== undefined ? ` · ≈ US$ ${c.costo.toFixed(3).replace(".", ",")}` : ""}</p>
  </div>`;
}
function cpEnlazarResultado(v, c) {
  v.querySelectorAll("[data-cpplay]").forEach(b => b.onclick = () => { const k = b.dataset.cpplay; cpTocar(k, c, k === "todo" ? c.secciones : [c.secciones[+k.slice(1)]]); });
  v.querySelectorAll("[data-cpcap]").forEach(b => b.onclick = () => { const [l, id] = b.dataset.cpcap.split("|"); abrirCap(l, id); });
  $("#cpBoceto").onclick = () => {
    const notas = [c.idea, "", ...c.secciones.map(s => `${s.nombre}: ${s.acordes}\nMelodía: ${s.melodia}\n${s.como_tocarla}`), "", "Recursos:", ...c.recursos.map(r => `- ${r.recurso} (${r.capitulo_id}, ${r.donde}): ${r.por_que}`), "", "Cómo seguir:", ...c.como_seguir.map((p, i) => `${i + 1}. ${p}`)].join("\n");
    const id = nuevoBoceto(); const b = db.bocetos.find(x => x.id === id);
    Object.assign(b, { titulo: c.titulo, tonalidad: c.tonalidad.split(" ")[0], tempo: c.tempo, compas: c.compas, acordes: c.secciones.map(s => s.acordes).join(" | "), notas });
    guardar(); editando = id; irA("bocetos"); toast("Guardado en Bocetos");
  };
  const cambiar = () => { const t = $("#cpCambio").value.trim(); if (!t) return; if (!CP.conv) { CP.pedido = `${c.pedido || c.idea}\n\nPartí de esta idea anterior: ${c.titulo} (${c.tonalidad}, ${c.compas}). ${c.secciones.map(s => `${s.nombre}: ${s.acordes}`).join(" · ")}\nCambios: ${t}`; cpComponer(); } else cpComponer(t); };
  $("#cpCambiar").onclick = cambiar; $("#cpCambio").onkeydown = ev => ev.key === "Enter" && cambiar();
}
