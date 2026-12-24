// Los flujos principales, de punta a punta, en celular y compu
const flujo = (nombre, correr) => ["celu", "compu"].map(pantalla => ({ nombre: `${nombre} · ${pantalla}`, opciones: { pantalla }, correr }));
module.exports = [
  ...flujo("Practicar: oído, ritmo y partitura", async ({ d, espero }) => {
    const p = await d.entrar();
    await d.ir("oido"); await p.click("#oNueva"); await p.evaluate(() => document.querySelector(`[data-r="${CSS.escape(O.pregunta.k)}"]`).click());
    espero(await p.evaluate(() => db.intentosOido.length === 1 && db.intentosOido[0].correcta), "la respuesta de oído queda guardada");
    await d.ir("ritmo"); await p.waitForSelector("#view svg"); espero(await p.evaluate(() => !!RT.ej), "ritmo arma un ejercicio");
    await d.ir("partituras"); await p.evaluate(() => cargarEjemplo()); await p.waitForFunction(() => P.pieza?.notas.length > 0); await p.waitForSelector("#pScore svg", { state: "attached", timeout: 15000 });
    espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  }),
  ...flujo("Aprender: capítulo de libro y acorde", async ({ d, espero }) => {
    const p = await d.entrar();
    await d.ir("libros"); await p.evaluate(() => { const l = LIBROS[0]; abrirCap(l.id, capsDe(l)[0].id); render(); }); await p.click("#cHecho");
    const s = await p.evaluate(() => db.sesiones.at(-1)); espero(s?.tipo === "libro" && s.minutos > 0, "el capítulo estudiado queda anotado");
    await d.ir("acordes"); espero(await p.evaluate(() => document.querySelectorAll("#view svg").length > 1), "acordes dibuja las posiciones"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  }),
  ...flujo("Crear: boceto, canción, composición y poema", async ({ d, espero }) => {
    const p = await d.entrar();
    await d.ir("bocetos"); await p.click("#bNuevo"); await p.fill("#eTitulo", "Idea"); await p.fill("#eTempo", "104"); await p.fill("#eAcordes", "Dm7 | G7 | Cmaj7");
    espero(/ii7 – V7 – Imaj7/.test(await p.textContent("#eAnalisis")), "el análisis muestra los grados"); await p.click("#eVolver"); espero((await p.textContent("#view")).includes("Idea"), "el boceto aparece en la lista");
    await d.ir("canciones"); await p.click("#cnNueva"); await p.fill("#cnTxt", "C       G\nHola que tal\nAm      F\nbien y vos"); await p.evaluate(() => [...document.querySelectorAll("#view .btn.primary")].at(-1).click());
    await p.waitForFunction(() => db.canciones?.length === 1 && CN.vista === "ver");
    await d.ir("componer"); await p.evaluate(() => [...document.querySelectorAll("#view .btn.primary")][0].click()); await p.waitForFunction(() => cpLista().length === 1);
    await d.ir("poesia"); await p.fill("#poTexto", "En el patio de mi casa\nhay un árbol de limón"); await p.evaluate(() => { PO.texto = document.querySelector("#poTexto").value; poGuardar(); }); espero(await p.evaluate(() => db.poemas.length === 1), "el poema queda guardado");
    espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  }),
  ...flujo("Tareas: agregar y marcar como hecha", async ({ d, espero }) => {
    const p = await d.entrar();
    await p.fill("#tNueva", "Sacar un estribillo"); await p.press("#tNueva", "Enter"); await p.click("[data-tarea]");
    espero(await p.evaluate(() => db.tareas.length === 1 && db.tareas[0].estado === "hecha"), "la tarea queda hecha"); espero(!d.errores.length, `sin errores (${d.errores[0]})`);
  }),
];
