// Restaurar un respaldo: se carga en la nube falsa, se entra a cada cuenta y se compara con el original
const fs = require("fs");
const contar = d => Object.fromEntries(["sesiones", "intentosOido", "bocetos", "tareas", "canciones", "poemas"].map(k => [k, d[k]?.length || 0]));
// Lo que estaba en el original y no está igual en lo restaurado (la app puede agregar valores iniciales, pero no perder ni cambiar nada)
const perdido = (a, b, donde = "") => a && typeof a === "object" ? Object.keys(a).flatMap(k => perdido(a[k], b?.[k], donde ? `${donde}.${k}` : k)) : a === b ? [] : [donde];
const sinRed = { nombre: "Entorno: aunque no se intercepte nada, el navegador no llega a internet", async correr({ d, espero }) {
  const ctx = await d.p.context().browser().newContext(); const p = await ctx.newPage(); await p.goto(d.url + "/icon.svg");
  espero(await p.evaluate(() => fetch("https://www.googleapis.com/generate_204", { mode: "no-cors" }).then(() => false, () => true)), "un pedido salió a internet"); await ctx.close();
} };
module.exports = ruta => [sinRed, ...[["una cuenta de ejemplo", null], ...(ruta ? [["el archivo indicado", ruta]] : [])].map(([que, archivo]) => ({
  nombre: `Respaldo: se restaura ${que} y pasa entero a una cuenta con email`,
  async correr({ d, otro, espero, paso, cuentaEjemplo, CLAVE_PRUEBA }) {
    const n = d.nube; if (archivo) { n.anteriorAbierta = true; JSON.parse(fs.readFileSync(archivo, "utf8")).documents.forEach(x => n.docs["cuentas/" + x.name.split("/").pop()] = x.fields); } else n.ponerAnterior("ejemplo", "Ejemplo", cuentaEjemplo());
    const ids = Object.keys(n.docs).filter(k => k.startsWith("cuentas/") && !k.startsWith("cuentas/_")).map(k => k.slice(8)); espero(ids.length > 0, "el respaldo tiene cuentas"); const antes = JSON.stringify(Object.fromEntries(ids.map(i => [i, n.docs["cuentas/" + i]])));
    for (const [i, id] of ids.entries()) {
      paso(`cuenta ${i + 1}`); const viejo = n.docs[`cuentas/${id}`], original = JSON.parse(viejo.datos.stringValue), x = await otro({ nube: n }), p = x.p; await x.abrir();
      if (n.docs["cuentas/_admin"]) { const clave = await p.evaluate(k => hashClave(k, "sal"), CLAVE_PRUEBA); Object.assign(n.docs["cuentas/_admin"], { clave: { stringValue: clave }, sal: { stringValue: "sal" } }); }
      await x.crear(`nueva${i}`); n.confirmar(`nueva${i}`); await p.click("#inOk"); await p.waitForSelector("#paNombre"); await p.fill("#paNombre", viejo.nombre.stringValue); if (await p.isVisible("#paClave")) await p.fill("#paClave", CLAVE_PRUEBA);
      await p.click("#inOk"); await p.waitForSelector(".in-tabla"); espero(!await p.$(".in-tabla .mal") && /completo/.test(await p.textContent("h1")), `cuenta ${i + 1}: la comparación da igual`); await p.click("#inOk"); await p.waitForSelector("#mBtn"); const datos = await p.evaluate(() => db);
      espero(JSON.stringify(contar(datos)) === JSON.stringify(contar(original)), `cuenta ${i + 1}: están todas las cosas guardadas`);
      const falta = perdido(original, datos).filter(k => !k.startsWith("rutinaHoy")); espero(!falta.length, `cuenta ${i + 1}: no volvió igual ${falta.slice(0, 4).join(", ")}`); espero(!x.errores.length, `cuenta ${i + 1}: sin errores (${x.errores[0]})`);
    }
    espero(JSON.stringify(Object.fromEntries(ids.map(i => [i, n.docs["cuentas/" + i]]))) === antes, "las cuentas anteriores quedan como estaban");
  },
}))];
