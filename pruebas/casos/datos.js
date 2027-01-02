// Datos confiables: cada caso repite una falla encontrada en la auditoría de la versión 2.0
const TRAMPA = `"'><img src=x onerror="window.__xss=1">`;
const importar = async (p, contenido) => p.setInputFiles("#rImport", { name: "copia.json", mimeType: "application/json", buffer: Buffer.from(contenido) });
const practicado = p => p.evaluate(() => ({ min: minutosPorDia()[hoyISO()] || 0, puntos: Object.values(miProgreso()).reduce((s, a) => s + a.puntos, 0), idx: db.rutinaHoy.idx }));
// Reemplaza los valores de una cuenta por una trampa: si alguna pantalla la escribe sin protegerla, se ejecuta
const envenenar = (x, clave = "") => Array.isArray(x) ? x.map(y => envenenar(y, clave)) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, envenenar(v, k)]))
  : ["schema", "usuarioActual", "usuarioId", "asignadaA", "configurado"].includes(clave) || x === null || typeof x === "boolean" ? x : TRAMPA;

module.exports = [
  { nombre: "Rutina: suma exactamente el tiempo elegido", async correr({ d, espero }) {
    const p = await d.entrar();
    const r = await p.evaluate(() => { const o = []; for (let m = 5; m <= 180; m++) for (const i of ["piano", "produccion"]) { const b = generarRutina(m, i).bloques; o.push([m, b.reduce((s, x) => s + x.minutos, 0), Math.min(...b.map(x => x.minutos)), b.length]); } return o; });
    const mal = r.filter(([m, s]) => m !== s); espero(!mal.length, `no coinciden: ${mal.slice(0, 5).map(([m, s]) => `${m} da ${s}`).join(", ")}`);
    espero(r.every(([, , min]) => min >= 1), "ningún bloque queda en cero"); espero(r.filter(([m]) => m >= 20).every(x => x[3] === 6), "desde 20 minutos están las cinco áreas y el calentamiento");
  } },
  { nombre: "Rutina: «Listo» sin haber practicado no suma minutos ni puntos", async correr({ d, espero }) {
    const p = await d.entrar(); const n = await p.evaluate(() => rutina().bloques.length);
    for (let i = 0; i < n; i++) { await p.click("#tListo"); await p.waitForTimeout(100); if (await p.$("dialog[open]")) { await p.click("dialog[open] .btn[value=si]"); await p.waitForTimeout(250); } }
    const r = await practicado(p); espero(r.min === 0, `anotó ${r.min} min`); espero(r.puntos === 0, `sumó ${r.puntos} puntos`); espero(r.idx === n, "igual se puede terminar la rutina"); espero(await p.evaluate(() => racha()) === 0, "no suma un día de racha");
  } },
  { nombre: "Rutina: con el temporizador anota el tiempo real", opciones: { reloj: true }, async correr({ d, espero }) {
    const p = await d.entrar(); const plan = await p.evaluate(() => rutina().bloques.map(b => b.minutos));
    await p.click("#tPlay"); await p.clock.runFor(plan[0] * 60000 + 1000); let r = await practicado(p); espero(r.min === plan[0] && r.idx === 1, `el bloque entero anota ${plan[0]} min (anotó ${r.min})`);
    await p.click("#tPlay"); await p.clock.runFor(2 * 60000); await p.click("#tListo"); r = await practicado(p); espero(r.min === plan[0] + 2 && r.puntos === 0, `2 de ${plan[1]} min anotan 2 y no suman punto (total ${r.min}, puntos ${r.puntos})`);
    await p.click("#tPlay"); await p.clock.runFor(60000); await p.click("#tPausa"); await p.clock.runFor(600000); await p.click("#tPlay"); await p.clock.runFor((plan[2] - 2) * 60000); await p.click("#tListo");
    r = await practicado(p); espero(r.min === plan[0] + 2 + plan[2] - 1 && r.puntos === 1, `la pausa no cuenta y más de la mitad suma punto (total ${r.min}, puntos ${r.puntos})`);
    await p.click("#tPlay"); await p.clock.runFor(2 * 60000); await p.click("#tSaltar"); r = await practicado(p); espero(r.min === plan[0] + 4 + plan[2] - 1 && r.puntos === 1, `saltar anota lo practicado, sin punto (total ${r.min})`);
    espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Rutina: sin temporizador se escriben los minutos", async correr({ d, espero }) {
    const p = await d.entrar(); await p.click("#tSaltar"); await p.click("#tListo"); await p.fill("#dlg0", "9"); await p.click("dialog[open] .btn[value=si]"); await p.waitForTimeout(250);
    let r = await practicado(p); espero(r.min === 9 && r.puntos === 1 && r.idx === 2, `anota lo escrito (${JSON.stringify(r)})`);
    await p.click("#tListo"); await p.click("dialog[open] .btn[value=no]"); await p.waitForTimeout(250); r = await practicado(p); espero(r.min === 9 && r.idx === 2, "cancelar no cambia nada");
  } },
  { nombre: "Rutina: lo practicado a medias no se pierde al rehacerla ni al cambiar de día", opciones: { reloj: true }, async correr({ d, espero }) {
    const p = await d.entrar(); await p.click("#tPlay"); await p.clock.runFor(2 * 60000); await p.selectOption("#hMin", "45"); await p.click("dialog[open] .btn[value=si]"); await p.clock.runFor(500);
    let r = await practicado(p); espero(r.min === 2 && r.idx === 0, `rehacer conserva los 2 min (${JSON.stringify(r)})`);
    await p.click("#tPlay"); await p.clock.runFor(3 * 60000); await p.click("#tPausa"); const ayer = await p.evaluate(() => hoyISO()); await p.clock.fastForward(24 * 3600000); await d.ir("hoy");
    r = await p.evaluate(a => [minutosPorDia()[a], minutosPorDia()[hoyISO()] || 0], ayer); espero(r[0] === 5 && r[1] === 0, `quedan en su día (${r})`);
  } },
  { nombre: "Rutina: practicar cruzando la medianoche", opciones: { reloj: true }, async correr({ d, espero }) {
    const p = await d.entrar(); const min = await p.evaluate(() => rutina().bloques[0].minutos); const dia = await p.evaluate(() => hoyISO());
    await p.clock.setSystemTime(new Date("2026-03-10T23:58:00-03:00")); await p.click("#tPlay"); await p.clock.runFor(60000); await d.ir("libros"); await p.clock.runFor(90000); await d.ir("hoy"); await p.clock.runFor(min * 60000);
    const r = await p.evaluate(a => ({ antes: minutosPorDia()[a] || 0, hoy: minutosPorDia()[hoyISO()] || 0, idx: db.rutinaHoy.idx, fecha: db.rutinaHoy.fecha === hoyISO(), ventana: !!document.querySelector("dialog[open]") }), dia);
    espero(r.antes === min && r.hoy === 0 && r.idx === 0 && r.fecha && !r.ventana, `el bloque queda en el día que empezó (${JSON.stringify(r)})`); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Nube: el temporizador no la usa mientras corre", opciones: { reloj: true }, async correr({ d, espero }) {
    const p = await d.entrar(); await p.evaluate(() => db.rutinaHoy = generarRutina(60, "piano")); await p.click("#tSaltar"); await p.clock.runFor(6000); await p.waitForTimeout(400); const antes = d.nube.escrituras;
    await p.click("#tPlay"); await p.clock.runFor(10 * 60000); espero(d.nube.escrituras === antes, `escribió ${d.nube.escrituras - antes} veces en 10 minutos`);
    const local = await p.evaluate(() => JSON.parse(localStorage.getItem(claveLocal())).rutinaHoy.bloques[1].restante); espero(local !== null && Math.abs(local - await p.evaluate(() => bloqueActual().restante)) <= 11, "pero queda guardado en el dispositivo");
    await p.click("#tPausa"); await p.clock.runFor(6000); await p.waitForTimeout(400); espero(d.nube.escrituras === antes + 1, `al pausar se sube una vez (${d.nube.escrituras - antes})`); espero(d.nube.datos("prueba").rutinaHoy.bloques[1].restante !== null, "la nube tiene lo practicado");
  } },
  ...[["sólo el número de versión", '{"schema":1}'], ["cortado por la mitad", null], ["sin la lista de sesiones", d => { delete d.sesiones; return JSON.stringify(d); }], ["de otra app", '{"schema":1,"usuarios":[],"items":[1,2]}'], ["de otra versión", d => JSON.stringify({ ...d, schema: 9 })]].map(([que, archivo]) => ({
    nombre: `Importar un archivo dañado no cambia nada · ${que}`, async correr({ d, espero, cuentaEjemplo }) {
      d.nube.poner("ejemplo", "Ejemplo", cuentaEjemplo()); const p = await d.entrar("Ejemplo"); await d.ir("registro"); await p.evaluate(() => guardar()); await d.subir();
      const foto = () => p.evaluate(() => localStorage.getItem(claveLocal())); const antes = await foto(), nube = d.nube.crudo("ejemplo");
      await importar(p, archivo === null ? JSON.stringify(cuentaEjemplo()).slice(0, 900) : typeof archivo === "function" ? archivo(cuentaEjemplo()) : archivo); await p.waitForTimeout(300);
      if (await p.$("dialog[open] .btn[value=no]")) { await p.click("dialog[open] .btn[value=si]"); await p.waitForTimeout(300); }
      espero(/No pude importarlo/.test(await p.textContent("dialog[open] h3").catch(() => "")), "avisa que no se pudo"); espero(await foto() === antes, "lo guardado en el dispositivo queda igual");
      await d.subir(); espero(d.nube.crudo("ejemplo") === nube, "la nube queda igual"); d.errores.length = 0; await p.reload(); await p.waitForTimeout(500);
      espero((await p.textContent("#view")).length > 200 && !d.errores.length, `al recargar, la app abre (${d.errores[0]})`);
    } })),
  { nombre: "Dos pestañas: la que quedó abierta no pisa lo guardado en la otra", async correr({ d, espero }) {
    const p = await d.entrar(), q = await p.context().newPage(), nota = (x, id) => x.evaluate(id => { db.bocetos.push({ id, usuarioId: db.usuarioActual, titulo: id, tonalidad: "", tempo: 80, compas: "4/4", acordes: "", notas: "", fecha: hoyISO() }); guardar(); }, id);
    await q.goto(d.url + "/index.html?titulo=Tema+nuevo&artista=Ana"); await q.waitForFunction(() => CN.vista === "recibida"); espero(!(await q.textContent("#view")).includes("versión anterior"), "lo que manda el programa de la PC no habla de la extensión");
    await nota(q, "de-la-nueva"); await p.waitForFunction(() => db.bocetos.some(b => b.id === "de-la-nueva")); await nota(p, "de-la-vieja"); await q.waitForFunction(() => db.bocetos.length === 2);
    espero(await p.evaluate(() => JSON.parse(localStorage.getItem(claveLocal())).bocetos.length === 2), "quedan las dos"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Importar: una copia buena entra completa y se puede volver atrás", async correr({ d, espero, cuentaEjemplo }) {
    const p = await d.entrar(); await d.ir("bocetos"); await p.click("#bNuevo"); await p.fill("#eTitulo", "Lo de antes"); await d.ir("registro");
    await importar(p, JSON.stringify(cuentaEjemplo())); espero(/2 sesiones/.test(await p.textContent("dialog[open] p")), "dice qué trae la copia"); await p.click("dialog[open] .btn[value=si]"); await p.waitForSelector("#rPrevia");
    espero(await p.evaluate(() => db.sesiones.length === 2 && db.bocetos.length === 2 && db.canciones.length === 2), "quedan los datos de la copia");
    await p.reload(); await p.waitForSelector("#mBtn"); await d.ir("registro"); await p.waitForSelector("#rPrevia"); await p.click("#rPrevia"); await p.click("dialog[open] .btn[value=si]"); await p.waitForFunction(() => db.bocetos.length === 1 && db.bocetos[0].titulo === "Lo de antes");
    espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  { nombre: "Importar: exportar e importar deja todo igual", async correr({ d, espero, cuentaEjemplo }) {
    d.nube.poner("ejemplo", "Ejemplo", cuentaEjemplo()); const p = await d.entrar("Ejemplo"); await d.ir("registro"); const antes = await p.evaluate(() => JSON.stringify(db));
    const [baja] = await Promise.all([p.waitForEvent("download"), p.click("#rExport")]); const texto = require("fs").readFileSync(await baja.path(), "utf8");
    await importar(p, texto); await p.click("dialog[open] .btn[value=si]"); await p.waitForSelector("#rPrevia"); espero(await p.evaluate(() => JSON.stringify(db)) === antes, "los datos son los mismos");
  } },
  { nombre: "Dispositivo: si lo guardado está dañado, se recupera de la nube", async correr({ d, espero, cuentaEjemplo }) {
    d.nube.poner("ejemplo", "Ejemplo", cuentaEjemplo()); const p = await d.entrar("Ejemplo"); await d.subir();
    for (const roto of ['{"schema":1}', '{"schema":1,"usu']) {
      await p.evaluate(r => { db = dbVacia(); localStorage.setItem(claveLocal(), r); }, roto); d.errores.length = 0; await p.reload(); await p.waitForFunction(() => db.bocetos.length === 2).catch(() => {});
      espero(await p.evaluate(() => db.bocetos?.length === 2 && !!document.querySelector("#mBtn")), `vuelve lo de la nube (${roto})`); espero(d.nube.datos("ejemplo").bocetos.length === 2, "la nube no se pisa"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
    }
  } },
  { nombre: "Nube: una cuenta que no se puede leer no se pisa", async correr({ d, espero }) {
    d.nube.poner("rota", "Rota", '{"schema":9,"algo":1}'); d.nube.poner("cortada", "Cortada", '{"schema":1,"usu');
    for (const n of ["Rota", "Cortada"]) { const antes = d.nube.crudo(n.toLowerCase()); await d.entrar(n, { bienvenida: false }); await d.p.waitForSelector("#inProbar"); espero(await d.p.evaluate(() => !cuentaActiva()), `${n}: no entra a una cuenta vacía`); espero(d.nube.crudo(n.toLowerCase()) === antes, `${n}: queda como estaba`); await d.p.click("#inSalir"); }
  } },
  { nombre: "Nube: si la cuenta deja de poder leerse, no se pisa y después se recupera", async correr({ d, espero, cuentaEjemplo }) {
    d.nube.poner("ejemplo", "Ejemplo", cuentaEjemplo()); const p = await d.entrar("Ejemplo"); d.nube.poner("ejemplo", "Ejemplo", '{"schema":9}', new Date(Date.now() + 1000).toISOString());
    await p.reload(); await p.waitForSelector("dialog[open]"); await p.click("dialog[open] .btn"); await p.waitForTimeout(250);
    for (const vez of ["antes", "después"]) { await p.evaluate(() => { db.bocetos[0].titulo = "Hecho mientras tanto"; guardar(); }); await d.subir(); espero(d.nube.crudo("ejemplo") === '{"schema":9}', `no se pisa ${vez} de recargar`); await p.reload(); await p.waitForSelector("#mBtn"); await p.waitForTimeout(300); }
    d.nube.poner("ejemplo", "Ejemplo", cuentaEjemplo()); await p.reload(); await p.waitForFunction(() => db.bocetos[0].titulo === "Balada"); await d.ir("registro"); await p.waitForSelector("#rPrevia:not([hidden])"); espero(await p.evaluate(async () => JSON.parse((await copiaPrevia()).datos).bocetos[0].titulo) === "Hecho mientras tanto", "lo hecho mientras tanto queda como copia");
    await p.evaluate(() => guardar()); await d.subir(); espero(d.nube.datos("ejemplo").bocetos.length === 2, "vuelve a subir normalmente"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  } },
  ...["celu", "compu"].map(pantalla => ({ nombre: `Seguridad: un dato extraño en una cuenta no ejecuta código · ${pantalla}`, opciones: { pantalla }, async correr({ d, espero, paso, cuentaEjemplo }) {
    const mala = envenenar(cuentaEjemplo()); mala.usuarios[0].id = mala.usuarioActual; mala.bocetos[1].acordes = ""; mala.canciones[0].id += "1"; mala.canciones[1].id += "2"; mala.canciones[1].fuente = { ...cuentaEjemplo().canciones[1].fuente, versiones: [{ sitio: TRAMPA, tono: TRAMPA, coincidencia: TRAMPA, diferencias: TRAMPA, url: "java\nscript:window.__xss=1" }] }; mala.libros.ci.portada = TRAMPA; mala.libros.ci.ultimo = "ci-01"; mala.ajustes = { ...mala.ajustes, compSon: { piano: { arm: TRAMPA, mel: TRAMPA } }, cascadaEstilo: TRAMPA };
    mala.rutinaHoy = { fecha: await d.p.evaluate(() => { const z = new Date(); return new Date(z - z.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }), usuarioId: mala.usuarioActual, instrumento: TRAMPA, minutos: TRAMPA, idx: 0, bloques: [{ area: TRAMPA, nivel: TRAMPA, titulo: TRAMPA, desc: TRAMPA, minutos: TRAMPA, restante: TRAMPA }] };
    d.nube.poner("mala", TRAMPA, mala); d.nube.ponerDoc("perfiles/mala", { nombre: { stringValue: TRAMPA }, actualizado: { timestampValue: "2026-01-02T00:00:00Z" } }); d.nube.ponerDoc("perfiles/otra", { nombre: { stringValue: TRAMPA } }); d.nube.ponerDoc("bajas/mas", { nombre: { stringValue: TRAMPA } }); d.nube.ponerDoc("permisos/mala", { admin: { booleanValue: true } }); const p = d.p;
    const revisar = async donde => { await p.waitForTimeout(120); const r = await p.evaluate(() => { const x = window.__xss; window.__xss = 0; return [x, [...document.querySelectorAll("a[href]")].some(a => a.protocol === "javascript:")]; }); espero(!r[0], `${donde}: ejecutó código`); espero(!r[1], `${donde}: hay un link que ejecuta código`); };
    await d.entrar("mala"); await revisar("al entrar"); await p.waitForFunction(() => esAdmin()); await d.ir("cuentas"); await p.waitForSelector("[data-readmitir]"); await revisar("panel de cuentas"); await d.ir("perfil"); await revisar("tu cuenta"); await d.ir("hoy");
    const { SECCIONES } = require("../entorno.js"); for (const s of SECCIONES) { paso(s); await p.evaluate(s => { try { irA(s); } catch (e) { window.__cae = (window.__cae || "") + ` ${s}: ${e.message}`; } }, s); await revisar(s); }
    const adentro = { "boceto abierto": () => { irA("bocetos"); editando = db.bocetos[0].id; render(); }, "canción abierta": () => { irA("canciones"); CN.id = db.canciones[0].id; CN.vista = "ver"; render(); }, "canción con grilla": () => { CN.grilla = true; render(); }, "editar canción": () => { CN.grilla = false; CN.vista = "nueva"; render(); }, "canción buscada": () => { CN.id = db.canciones[1].id; CN.vista = "ver"; render(); document.querySelectorAll("#view details").forEach(x => x.open = true); },
      "mis poemas": () => { irA("poesia"); PO.sub = "mios"; render(); }, "estante": () => { irA("lectura"); LE.sub = "estantes"; render(); }, "citas": () => { LE.sub = "citas"; render(); }, "ficha del libro": () => { LE.ficha = db.lectura.libros[0].id; render(); },
      "capítulo": () => { irA("libros"); abrirCap("ci", "ci-01"); render(); }, "avisos": () => rpVer(), "digitación propia": () => { irA("acordes"); AC.raiz = 0; AC.tipo = "m7"; render(); } };
    for (const [k, f] of Object.entries(adentro)) { paso(k); await p.evaluate(([k, f]) => { try { (0, eval)(`(${f})`)(); } catch (e) { window.__cae = (window.__cae || "") + ` ${k}: ${e.message}`; } }, [k, String(f)]); await revisar(k); }
    const cae = await p.evaluate(() => window.__cae); espero(!cae, `pantallas que no abren:${cae}`);
  } })),
  { nombre: "Seguridad: los bocetos se escriben protegidos aunque el dato llegue sin filtrar", async correr({ d, espero }) {
    const p = await d.entrar(); await p.evaluate(t => { db.bocetos = [{ id: t, usuarioId: db.usuarioActual, titulo: t, tonalidad: t, tempo: t, compas: t, acordes: "", notas: t, estado: t, creado: t, editado: t }]; irA("bocetos"); }, TRAMPA); await p.waitForTimeout(150);
    await p.evaluate(() => { editando = db.bocetos[0].id; render(); }); await p.waitForTimeout(150); espero(!await p.evaluate(() => window.__xss), "ejecutó código");
  } },
  { nombre: "Espacio: si el dispositivo se llena, avisa y lo último llega igual a la nube", async correr({ d, espero }) {
    const p = await d.entrar(); await d.subir(); d.errores.length = 0;
    await p.evaluate(() => { let n = 1 << 20, i = 0; while (n >= 1) { try { localStorage.setItem("relleno" + i++, "x".repeat(n)); } catch (e) { n = Math.floor(n / 2); } } });
    await p.evaluate(() => { db.bocetos.push({ id: "z", usuarioId: db.usuarioActual, titulo: "Con el espacio lleno", tonalidad: "C", tempo: 90, compas: "4/4", acordes: "", notas: "n".repeat(3000), estado: "idea", creado: "2026-01-01", editado: "2026-01-01" }); guardar(); });
    espero(!d.errores.length, `sin errores (${d.errores[0]})`); espero(/sin (lugar|espacio)/i.test(await p.textContent("dialog[open]").catch(() => "")), "muestra un aviso"); await p.evaluate(() => document.querySelectorAll("dialog").forEach(x => x.close("no"))); await d.subir();
    espero(d.nube.datos("prueba").bocetos.length === 1, "el boceto llegó a la nube"); await p.reload(); await p.waitForFunction(() => db.bocetos?.length === 1).catch(() => {}); espero(await p.evaluate(() => db.bocetos.length === 1), "al recargar vuelve el boceto"); await d.subir(); espero(d.nube.datos("prueba").bocetos.length === 1, "la nube no se pisa con lo viejo");
  } },
];
