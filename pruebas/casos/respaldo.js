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
  nombre: `Respaldo: se restaura ${que} en una cuenta simulada`,
  async correr({ d, otro, espero, cuentaEjemplo }) {
    const docs = {}; if (archivo) JSON.parse(fs.readFileSync(archivo, "utf8")).documents.forEach(x => docs[x.name.split("/").pop()] = x.fields); else d.nube.poner("ejemplo", "Ejemplo", cuentaEjemplo());
    Object.assign(d.nube.docs, docs); const ids = Object.keys(d.nube.docs).filter(k => !k.startsWith("_")); espero(ids.length > 0, "el respaldo tiene cuentas");
    for (const [i, id] of ids.entries()) {
      const original = d.nube.datos(id), x = await otro({ nube: d.nube }); await x.abrir();
      await x.p.evaluate(n => entrarComo(n), d.nube.docs[id].nombre.stringValue); const datos = await x.p.evaluate(() => db);
      espero(JSON.stringify(contar(datos)) === JSON.stringify(contar(original)), `cuenta ${i + 1}: están todas las cosas guardadas`);
      const falta = perdido(original, datos).filter(k => !k.startsWith("rutinaHoy")); espero(!falta.length, `cuenta ${i + 1}: no volvió igual ${falta.slice(0, 4).join(", ")}`);
    }
  },
}))];
