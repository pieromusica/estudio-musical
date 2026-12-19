// =====================================================================
//  COMPONER: arma ideas con los recursos de uno, varios o todos los libros
//  y lo que el usuario ya estudió. Por defecto usa el compositor propio
//  (compositor.js, sin clave ni internet); con clave de Claude se puede
//  pedir también a la IA. Reutiliza iaPedir/mdHTML (asistente.js),
//  reproducirEjemplo/leerSecuencia (libros.js) y los bocetos (app.js).
// =====================================================================
const CLAVE_COMP = "estudio-musical-componer";
const claveComp = () => { const c = typeof cuentaActiva === "function" && cuentaActiva(); return c ? `${CLAVE_COMP}:${c.id}` : CLAVE_COMP; };
const CP = { caracter: "auto", estilo: "auto", fuentes: null, soloEstudiado: false, inst: "piano", largo: "16", boceto: "", pedido: "", cargando: false, inicio: 0, error: "", lista: null, actual: 0, conv: null, sonando: null };
const CP_INST = [["piano", "Piano"], ["guitarra", "Guitarra"], ["bajo", "Bajo"], ["banda", "Banda"]];
const CP_LARGO = [["8", "8 compases"], ["16", "16"], ["32", "32"]];
const CP_SUGS = ["Una balada nostálgica", "Algo misterioso y modal", "Una zamba con sesquiáltera", "Un pop épico con estribillo grande", "Un blues tranquilo"];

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

Instrumento: ${CP_INST.find(i => i[0] === CP.inst)[1]}.${CP.caracter !== "auto" ? ` Carácter: ${CM_CARACTER.find(c => c[0] === CP.caracter)[1]}.` : ""}${CP.estilo !== "auto" ? ` Estilo: ${CM_ESTILO.find(c => c[0] === CP.estilo)[1]}.` : ""} Largo total aproximado: ${CP.largo} compases.${b ? `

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
// Sonidos para escuchar: por instrumento, guardados en los ajustes ("" = el de siempre para ese instrumento)
const cpInstTocar = c => c.tocarCon || c.inst || "piano";
function cpSon(inst) { db.ajustes.compSon ||= {}; return (db.ajustes.compSon[inst] ||= { mel: "", arm: "", bat: null }); }
function cpTocar(clave, comp, secs) {
  if (CP.sonando === clave) { Sonido.callar(); cpMarcar(null); return; }
  Sonido.callar(); const inst = cpInstTocar(comp), so = cpSon(inst);
  const dur = arrTocar(comp, secs, { inst, mel: so.mel || undefined, arm: so.arm || undefined, bateria: so.bat ?? undefined }); cpMarcar(clave, dur);
}
function cpSonidosHTML(c) {
  const inst = cpInstTocar(c), so = cpSon(inst), def = arrDefaults(inst, c.estilo || "libre");
  const nomS = k => SONIDOS.find(x => x[0] === k)?.[1] || k;
  const sel = (id, val, ops, defv) => `<select id="${id}"><option value="">${esc(nomS(defv))} (recomendado)</option>${ops.filter(o => o[0] !== defv).map(([k, t]) => `<option value="${k}" ${k === val ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  const armOps = SONIDOS.filter(([k]) => !["flauta", "voz", "sinte", "marimba"].includes(k));
  return `<div class="cp-son">
    <div><label>Tocar con</label>${segHTML("cptoc", CP_INST, inst)}</div>
    <div><label for="cpSonMel">Melodía</label>${sel("cpSonMel", so.mel, SONIDOS, def.mel)}</div>
    <div><label for="cpSonArm">Acompañamiento</label>${sel("cpSonArm", so.arm, armOps, def.arm)}</div>
    <label class="tgl cp-bat"><input type="checkbox" id="cpSonBat" ${(so.bat ?? def.bateria) ? "checked" : ""}> Batería</label>
  </div>`;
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
// Compositor propio: mismo formato que la IA, guardado en la misma lista
function cpLocal(semilla) {
  const ctx = cpContexto();
  if (!ctx.n) { CP.error = CP.soloEstudiado ? "Todavía no marcaste capítulos como estudiados en esos libros. Destildá “Sólo lo que ya estudié” o elegí otro libro." : "Elegí al menos un libro."; render(); return; }
  const op = { libros: cpFuentes().slice(), soloEstudiado: CP.soloEstudiado, caracter: CP.caracter, estilo: CP.estilo, inst: CP.inst, largo: CP.largo, texto: CP.pedido, foco: CP.foco, semilla: semilla || (Date.now() ^ Math.floor(Math.random() * 1e9)) };
  const b = CP.boceto && db.bocetos.find(x => x.id === CP.boceto); if (b) op.boceto = { tonalidad: b.tonalidad, acordes: b.acordes };
  const comp = { ...componerLocal(op), id: uid(), fecha: new Date().toISOString(), pedido: CP.pedido, fuentes: op.libros, soloEstudiado: op.soloEstudiado, inst: op.inst, op };
  cpLista().unshift(comp); CP.actual = 0; CP.conv = null; CP.error = ""; cpGuardar(); Sonido.callar(); render();
  $(".cp-res")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function abrirComponer(pedido = "", fuentes = null, foco = null) { if (pedido) CP.pedido = pedido; if (fuentes) CP.fuentes = fuentes; CP.foco = foco; CP.focoNombre = foco ? pedido : ""; irA("componer"); }

function vistaComponer(v) {
  const lista = cpLista(); const comp = lista[CP.actual];
  const ids = cpFuentes();
  v.innerHTML = `
  <div class="page-head"><h1>Componer</h1><p class="lead">Elegí los libros, el carácter y el estilo. La app arma una idea con forma, acordes y melodía para escuchar, aplicando los recursos de esos libros, y te dice de qué capítulo sale cada uno. Funciona sin internet y sin clave.</p></div>
  <div class="card cp-form">
    <label>Con qué libros</label>
    <div class="cp-libros">${LIBROS.map(l => { const p = progresoLibro(l); return `<label class="cp-libro ${ids.includes(l.id) ? "on" : ""}"><input type="checkbox" data-cplib="${l.id}" ${ids.includes(l.id) ? "checked" : ""}><span class="dot area-${l.area}"></span><span class="grow"><b>${esc(l.titulo)}</b><small class="muted">${esc(l.autor.split("·")[0].trim())} · ${p.hechos}/${p.total} estudiados</small></span></label>`; }).join("")}</div>
    <div class="row cp-opts">
      <button class="btn ghost sm" id="cpTodos">${ids.length === LIBROS.length ? "Ninguno" : "Todos los libros"}</button>
      <label class="tgl"><input type="checkbox" id="cpEst" ${CP.soloEstudiado ? "checked" : ""}> Sólo lo que ya estudié</label>
    </div>
    <div class="cp-params">
      <div><label>Carácter</label>${segHTML("cpcar", [["auto", "Según el texto"], ...CM_CARACTER], CP.caracter)}</div>
      <div><label>Estilo</label>${segHTML("cpest", [["auto", "Según el texto"], ...CM_ESTILO], CP.estilo)}</div>
    </div>
    ${CP.foco ? `<div class="cp-foco small"><span>Recurso principal: <b>${esc(CP.focoNombre)}</b></span><button class="btn ghost sm" id="cpFocoX" aria-label="Quitar recurso principal">${ic("x", 14)}</button></div>` : ""}
    <label for="cpTxt">Idea o palabras clave (opcional)</label>
    <textarea id="cpTxt" rows="2" placeholder="Por ejemplo: una zamba nostálgica, algo épico para el final de un tema…">${esc(CP.pedido)}</textarea>
    <div class="cp-sugs">${CP_SUGS.map(s => `<button class="as-sug">${esc(s)}</button>`).join("")}</div>
    <div class="cp-params">
      <div><label>Instrumento</label>${segHTML("cpinst", CP_INST, CP.inst)}</div>
      <div><label>Largo</label>${segHTML("cplargo", CP_LARGO, CP.largo)}</div>
      ${db.bocetos.some(b => b.usuarioId === db.usuarioActual) ? `<div class="grow"><label for="cpBoc">Partir de un boceto</label><select id="cpBoc"><option value="">Ninguno, empezar de cero</option>${db.bocetos.filter(b => b.usuarioId === db.usuarioActual).map(b => `<option value="${b.id}" ${b.id === CP.boceto ? "selected" : ""}>${esc(b.titulo || "Sin título")}</option>`).join("")}</select></div>` : ""}
    </div>
    <div class="row" style="margin-top:16px"><button class="btn primary" id="cpIr">${ic("bocetos", 16)}Componer</button>${iaLista() ? `<button class="btn" id="cpIA" ${CP.cargando ? "disabled" : ""}>${ic("chat", 16)}Pedírselo a Claude</button><span class="small muted">Claude tarda 30 s a 2 min y usa tu clave</span>` : ""}</div>
  </div>
  ${CP.cargando ? `<div class="card cb-cargando"><span class="as-puntos"><i></i><i></i><i></i></span><div><b>Componiendo con los libros…</b><div class="small muted" id="cpSeg">Leyendo los capítulos y probando ideas.</div></div></div>` : ""}
  ${CP.error ? `<div class="card as-err-card">${mdHTML(CP.error)}</div>` : ""}
  ${comp ? cpResultadoHTML(comp) : ""}
  ${lista.length > 1 ? `<h3 style="margin-top:28px">Anteriores</h3><div class="list">${lista.map((c, i) => i === CP.actual ? "" : `<button class="lrow lrow-btn cp-ant" data-cpver="${i}"><span class="boc-ic">${ic("bocetos", 16)}</span><span class="t boc-t"><span>${esc(c.titulo)}</span><span class="boc-sub">${esc(c.tonalidad)} · ${esc(c.compas)} · ${c.tempo} bpm</span></span><span class="num">${c.fecha.slice(8, 10)}/${c.fecha.slice(5, 7)}</span></button>`).join("")}</div>` : ""}`;

  v.querySelectorAll("[data-cplib]").forEach(c => c.onchange = () => { CP.fuentes = [...v.querySelectorAll("[data-cplib]:checked")].map(x => x.dataset.cplib); c.closest(".cp-libro").classList.toggle("on", c.checked); $("#cpTodos").textContent = CP.fuentes.length === LIBROS.length ? "Ninguno" : "Todos los libros"; });
  $("#cpTodos").onclick = () => { CP.pedido = $("#cpTxt").value; CP.fuentes = CP.fuentes.length === LIBROS.length ? [] : LIBROS.map(l => l.id); render(); };
  $("#cpEst").onchange = ev => CP.soloEstudiado = ev.target.checked;
  $("#cpTxt").oninput = ev => CP.pedido = ev.target.value;
  $("#cpBoc") && ($("#cpBoc").onchange = ev => CP.boceto = ev.target.value);
  const pill = k => v.querySelector(`[data-pill='${k}'] .on`).dataset.v;
  v.querySelectorAll(".cp-params").forEach(g => enlazarPills(g, {}, () => { CP.inst = pill("cpinst"); CP.largo = pill("cplargo"); CP.caracter = pill("cpcar"); CP.estilo = pill("cpest"); }));
  v.querySelectorAll(".cp-sugs .as-sug").forEach(b => b.onclick = () => { $("#cpTxt").value = CP.pedido = b.textContent; });
  $("#cpIr").onclick = () => cpLocal();
  $("#cpFocoX") && ($("#cpFocoX").onclick = () => { CP.foco = null; render(); });
  $("#cpIA") && ($("#cpIA").onclick = () => { CP.conv = null; cpComponer(); });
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
    ${cpSonidosHTML(c)}
    <div class="cp-secs">${c.secciones.map((s, i) => `<div class="cp-sec">
      <button class="cp-pb" data-cpplay="s${i}" aria-label="Escuchar ${esc(s.nombre)}"><span class="pb">${ic("play", 16)}</span></button>
      <div class="grow"><div class="row"><span class="cn-sec" style="margin:0">${esc(s.nombre)}</span><code class="chordline">${esc(s.acordes)}</code></div>
      ${s.dinamica ? `<div class="cp-din small">${esc(s.dinamica)}</div>` : ""}
      <div class="small muted" style="margin-top:4px">${esc(s.como_tocarla)}</div></div>
      <div class="ej-prog"><i></i></div></div>`).join("")}</div>
    ${malos.length ? `<p class="small" style="color:var(--bad)">La app no sabe tocar: ${esc(malos.join(", "))}. Se saltean al escuchar.</p>` : ""}
    <h3>De dónde sale cada recurso</h3>
    <div class="list cp-recs">${c.recursos.map(r => { const f = cpCap(r.capitulo_id); return `<div class="cp-rec"><span class="dot area-${f?.c.area || "composicion"}"></span><div class="grow"><b>${esc(r.recurso)}</b> <span class="muted small">· ${esc(r.donde)}</span><div class="small">${esc(r.por_que)}</div></div>${f ? `<button class="btn ghost sm" data-cpcap="${f.l.id}|${f.c.id}" title="${esc(f.l.titulo)}: ${esc(f.c.t)}">${ic("libros", 14)}<span>${esc(f.l.titulo.split(/[\s,:·]/)[0])} ${esc(f.c.n)}</span></button>` : `<span class="small muted">${esc(r.capitulo_id)}</span>`}</div>`; }).join("")}</div>
    <h3>Cómo seguir</h3><ol class="cp-pasos">${c.como_seguir.map(p => `<li>${esc(p)}</li>`).join("")}</ol>
    <div class="card soft"><b>Para practicar hoy</b><div style="margin-top:4px">${esc(c.ejercicio)}</div></div>
    ${c.local ? `<div class="row" style="margin:16px 0 8px"><button class="btn" id="cpOtra">${ic("repetir", 16)}Otra versión con lo mismo</button><span class="small muted">Compuesto por la app con ${c.recursos.length} recursos de tus libros.</span></div>`
    : `<div class="cp-cambios"><input id="cpCambio" placeholder="Pedile cambios: más tensión en la B, otro final, menos notas…" autocomplete="off"><button class="btn" id="cpCambiar" ${CP.cargando || !iaLista() ? "disabled" : ""}>Rehacer</button></div>
    <p class="small muted">${esc(IA_MODELOS.find(m => m[0] === c.modelo)?.[1] || c.modelo || "")}${c.costo !== undefined ? ` · ≈ US$ ${c.costo.toFixed(3).replace(".", ",")}` : ""}</p>`}
  </div>`;
}
function cpEnlazarResultado(v, c) {
  const reSon = () => { const y = window.scrollY; Sonido.callar(); cpMarcar(null); render(); window.scrollTo(0, y); };
  enlazarPills(v.querySelector(".cp-son"), {}, () => { c.tocarCon = v.querySelector("[data-pill='cptoc'] .on").dataset.v; cpGuardar(); reSon(); });
  const so = () => cpSon(cpInstTocar(c));
  $("#cpSonMel").onchange = ev => { so().mel = ev.target.value; guardar(); Sonido.callar(); cpMarcar(null); };
  $("#cpSonArm").onchange = ev => { so().arm = ev.target.value; guardar(); Sonido.callar(); cpMarcar(null); };
  $("#cpSonBat").onchange = ev => { so().bat = ev.target.checked; guardar(); Sonido.callar(); cpMarcar(null); };
  v.querySelectorAll("[data-cpplay]").forEach(b => b.onclick = () => { const k = b.dataset.cpplay; cpTocar(k, c, k === "todo" ? c.secciones : [c.secciones[+k.slice(1)]]); });
  v.querySelectorAll("[data-cpcap]").forEach(b => b.onclick = () => { const [l, id] = b.dataset.cpcap.split("|"); abrirCap(l, id); });
  $("#cpBoceto").onclick = () => {
    const notas = [c.idea, "", ...c.secciones.map(s => `${s.nombre}: ${s.acordes}\nMelodía: ${s.melodia}${s.dinamica ? `\nDinámica: ${s.dinamica}` : ""}\n${s.como_tocarla}`), "", "Recursos:", ...c.recursos.map(r => `- ${r.recurso} (${r.capitulo_id}, ${r.donde}): ${r.por_que}`), "", "Cómo seguir:", ...c.como_seguir.map((p, i) => `${i + 1}. ${p}`)].join("\n");
    const id = nuevoBoceto(); const b = db.bocetos.find(x => x.id === id);
    Object.assign(b, { titulo: c.titulo, tonalidad: c.tonalidad.split(" ")[0], tempo: c.tempo, compas: c.compas, acordes: c.secciones.map(s => s.acordes).join(" | "), notas });
    guardar(); editando = id; irA("bocetos"); toast("Guardado en Bocetos");
  };
  const cambiar = () => { const t = $("#cpCambio").value.trim(); if (!t) return; if (!CP.conv) { CP.pedido = `${c.pedido || c.idea}\n\nPartí de esta idea anterior: ${c.titulo} (${c.tonalidad}, ${c.compas}). ${c.secciones.map(s => `${s.nombre}: ${s.acordes}`).join(" · ")}\nCambios: ${t}`; cpComponer(); } else cpComponer(t); };
  $("#cpCambiar") && ($("#cpCambiar").onclick = cambiar, $("#cpCambio").onkeydown = ev => ev.key === "Enter" && cambiar());
  $("#cpOtra") && ($("#cpOtra").onclick = () => { const o = c.op || {}; Object.assign(CP, { foco: o.foco || null, fuentes: o.libros || CP.fuentes, soloEstudiado: !!o.soloEstudiado, caracter: o.caracter || c.caracter || CP.caracter, estilo: o.estilo || c.estilo || CP.estilo, inst: o.inst || CP.inst, largo: o.largo || CP.largo, pedido: o.texto ?? CP.pedido }); cpLocal(); });
}
