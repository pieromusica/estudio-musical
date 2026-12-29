// =====================================================================
//  Pruebas de Estudio Musical. Uso, desde la carpeta de la app:
//    node pruebas/correr.js                    todo
//    node pruebas/correr.js rutina             sólo los casos con "rutina" en el nombre
//    node pruebas/correr.js --respaldo x.json  además, restaura un respaldo real en la nube falsa
//    node pruebas/correr.js --emulador         los casos de cuentas, contra los emuladores oficiales de Firebase
//                                              y las reglas de verdad (hay que tenerlos andando: ver reglas.js)
//  No necesita internet y no puede tocar cuentas reales (ver entorno.js).
// =====================================================================
const { buscarPlaywright, servir, dispositivo, Nube, NubeEmulador, CLAVE_PRUEBA, SIN_RED } = require("./entorno.js");
const cuentaEjemplo = require("./cuenta-ejemplo.js");
const args = process.argv.slice(2), iE = args.indexOf("--emulador"), emulador = iE >= 0 && !!args.splice(iE, 1), iR = args.indexOf("--respaldo"), respaldo = iR >= 0 ? args.splice(iR, 2)[1] : null, filtro = (args[0] || "").toLowerCase();
const casos = [...require("./casos/recorrido.js"), ...require("./casos/flujos.js"), ...require("./casos/datos.js"), ...require("./casos/cuentas.js"), ...require("./casos/spotify.js"), ...require("./casos/respaldo.js")(respaldo)].filter(c => c.nombre.toLowerCase().includes(filtro) && (!emulador || c.emulador));

const TOPE = 45; // segundos por caso
(async () => {
  const { chromium } = buscarPlaywright(), app = await servir(), nav = await chromium.launch({ proxy: SIN_RED }); const t0 = Date.now(), fallas = []; let hechos = 0, nro = 0;
  if (emulador) await new NubeEmulador(0).reglas("firestore-transicion.rules");
  const uno = async c => {
    const nube = emulador ? new NubeEmulador(`${process.pid}-${++nro}`) : new Nube(), abiertos = [], otro = async o => { const d = await dispositivo(nav, app.url, { nube, ...o }); d.p.setDefaultTimeout(15000); abiertos.push(d); return d; }, malos = []; let reloj, paso = "";
    try { const d = await otro({ ...c.opciones }); const tope = new Promise((_, mal) => { reloj = setTimeout(() => mal(new Error(`pasó de ${TOPE} s, algo quedó trabado`)), TOPE * 1000); });
      await Promise.race([tope, c.correr({ d, otro, cuentaEjemplo, CLAVE_PRUEBA, espero: (ok, que) => { if (!ok) malos.push(que); }, paso: x => paso = x })]); }
    catch (e) { malos.push(`se cortó${paso ? ` en "${paso}"` : ""}: ${String(e.message).split("\n")[0]}`); }
    clearTimeout(reloj); await Promise.race([Promise.all(abiertos.map(d => d.cerrar().catch(() => {}))), new Promise(ok => setTimeout(ok, 3000))]); hechos++;
    console.log(`${malos.length ? "FALLA" : "bien "}  ${c.nombre}${malos.map(m => `\n         - ${m}`).join("")}`); if (malos.length) fallas.push(c.nombre);
  };
  const cola = casos.slice(); await Promise.all([1, 2, 3, 4].map(async () => { while (cola.length) await uno(cola.shift()); }));
  await Promise.race([nav.close(), new Promise(ok => setTimeout(ok, 3000))]); app.cerrar();
  console.log(`\n${hechos - fallas.length} de ${hechos} casos bien en ${Math.round((Date.now() - t0) / 1000)} s.`); process.exit(fallas.length || !hechos ? 1 : 0);
})();
