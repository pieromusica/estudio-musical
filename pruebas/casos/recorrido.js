// Abre las 17 pantallas y controla que carguen, sin errores de JavaScript ni desborde horizontal
const { SECCIONES } = require("../entorno.js");
module.exports = ["celu", "compu"].flatMap(pantalla => [["cuenta nueva", false], ["cuenta con datos", true]].map(([tipo, conDatos]) => ({
  nombre: `Recorrido de ${SECCIONES.length} pantallas · ${pantalla} · ${tipo}`, opciones: { pantalla },
  async correr({ d, espero, cuentaEjemplo }) {
    if (conDatos) d.nube.poner("ejemplo", "Ejemplo", cuentaEjemplo());
    const p = await d.entrar(conDatos ? "Ejemplo" : "Prueba");
    for (const s of SECCIONES) {
      d.errores.length = 0; await d.ir(s); await p.waitForTimeout(250);
      const r = await p.evaluate(() => ({ tab, texto: document.querySelector("#view").innerText.trim().length, sobra: document.documentElement.scrollWidth - innerWidth }));
      espero(r.tab === s && r.texto > 40, `${s}: la pantalla tiene contenido`); espero(r.sobra <= 0, `${s}: no se desborda (sobran ${r.sobra} px)`); espero(!d.errores.length, `${s}: sin errores (${d.errores[0]})`);
    }
  },
})));
