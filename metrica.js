// =====================================================================
//  Métrica del verso en castellano (para Poesía y para las letras de canciones)
//  Separa en sílabas, aplica sinalefas, cuenta sílabas métricas (aguda +1,
//  esdrújula −1), marca los acentos, calcula la rima y reconoce la estrofa.
//  Funciones puras: no tocan la interfaz (se prueban en Node).
// =====================================================================
const MT = (() => {
  const CON_TILDE = { "á": "a", "é": "e", "í": "i", "ó": "o", "ú": "u", "ü": "u" };
  const VOCALES = "aeiouáéíóúü";
  const esVocal = c => VOCALES.includes(c);
  const fuerte = c => "aeoáéóíú".includes(c); // í/ú con tilde rompen el diptongo (hiato)
  const sinTilde = s => s.replace(/[áéíóúü]/g, c => CON_TILDE[c]);
  const GRUPOS = new Set(["pr", "br", "fr", "cr", "gr", "kr", "tr", "dr", "pl", "bl", "fl", "cl", "gl", "kl"]);
  // Palabras que se dicen sin acento propio (se apoyan en la siguiente)
  const ATONAS = new Set(("el la lo los las un una unos unas de del a al en y e o u ni que se me te le les nos os mi mis tu tus su sus " +
    "por con sin para tan cual cuan pues si don sobre entre hacia hasta desde como cuando donde mas pero aunque porque").split(" "));

  // Unidades: letras o dígrafos; cada una es vocal (V) o consonante (C)
  function unidades(w) {
    const u = [];
    for (let i = 0; i < w.length;) {
      const c = w[i], d = w.slice(i, i + 2), sig = w[i + 2] || "";
      if (d === "ch" || d === "ll" || d === "rr") { u.push({ t: "C", s: d, i }); i += 2; continue; }
      if ((d === "qu" || d === "gu") && "eiéí".includes(sig)) { u.push({ t: "C", s: d, i }); i += 2; continue; }
      if (c === "y") {
        const vocalAntes = i > 0 && esVocal(w[i - 1]), alFinal = i === w.length - 1;
        if (w.length === 1 || (alFinal && vocalAntes)) { u.push({ t: "V", s: c, i, debil: true }); i++; continue; }
        u.push({ t: "C", s: c, i }); i++; continue;
      }
      if (esVocal(c)) u.push({ t: "V", s: c, i, debil: !fuerte(c) });
      else u.push({ t: "C", s: c, i });
      i++;
    }
    return u;
  }

  // Sílabas de una palabra (en minúsculas): [{ a, z }] posiciones en la palabra
  function silabasDe(w) {
    const u = unidades(w);
    // núcleos: vocales seguidas que forman diptongo/triptongo (no dos fuertes juntas)
    const nucleos = [];
    for (let k = 0; k < u.length; k++) {
      if (u[k].t !== "V") continue;
      const prev = nucleos[nucleos.length - 1];
      if (prev && prev.fin === k - 1 && !(fuerteU(u[prev.fin]) && fuerteU(u[k]))) prev.fin = k;
      else nucleos.push({ ini: k, fin: k });
    }
    if (!nucleos.length) return [{ a: 0, z: w.length }];
    const cortes = []; // índice de unidad donde empieza cada sílaba (desde la segunda)
    for (let n = 0; n < nucleos.length - 1; n++) {
      const a = nucleos[n].fin + 1, b = nucleos[n + 1].ini, cons = u.slice(a, b), k = cons.length;
      let corte;
      if (k <= 1) corte = a;
      else if (k === 2) corte = GRUPOS.has(cons[0].s + cons[1].s) ? a : a + 1;
      else if (k === 3) corte = GRUPOS.has(cons[1].s + cons[2].s) ? a + 1 : a + 2;
      else corte = a + 2;
      cortes.push(corte);
    }
    const ini = [0, ...cortes.map(c => u[c].i)], out = [];
    ini.forEach((p, i) => out.push({ a: p, z: i + 1 < ini.length ? ini[i + 1] : w.length }));
    return out;
  }
  const fuerteU = x => !x.debil;

  // Sílaba tónica (índice) de una palabra ya separada
  function tonicaDe(w, sil) {
    const t = sil.findIndex(s => /[áéíóú]/.test(w.slice(s.a, s.z)));
    if (t >= 0) return t;
    if (sil.length === 1) return 0;
    return /[aeiouns]$/.test(w) ? sil.length - 2 : sil.length - 1;
  }

  // Palabra → datos para la métrica
  function palabra(orig) {
    const w = orig.toLowerCase();
    const sil = silabasDe(w), ton = tonicaDe(w, sil), u = unidades(w);
    // empieza con vocal (o con h muda + vocal); "hie-", "hue-" suenan a consonante
    const empiezaVocal = u[0]?.t === "V" || (w[0] === "h" && u[1]?.t === "V" && !(u[1].debil && u[2]?.t === "V"));
    // "hoy", "soy", "muy": la y final suena a consonante delante de vocal (so-yun), no hace sinalefa
    const terminaVocal = u[u.length - 1]?.t === "V" && !(w.length > 1 && w.endsWith("y"));
    // hiatos dentro de la palabra (dos vocales fuertes juntas): admiten sinéresis como licencia
    const hiatos = sil.slice(1).filter(x => esVocal(w[x.a]) && x.a > 0 && esVocal(w[x.a - 1])).length;
    return { orig, w, sil: sil.map(s => orig.slice(s.a, s.z)), ton, atona: ATONAS.has(sinTilde(w)) && sil.length <= 2 && !/[áéíóú]/.test(w), empiezaVocal, terminaVocal, hiatos };
  }

  const palabrasDe = verso => (verso.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g) || []);

  // Verso → sílabas fonéticas (con sinalefas), cuenta métrica, acentos y rima
  function verso(texto, { sinalefa = true, cesura = true } = {}) {
    const ps = palabrasDe(texto).map(palabra);
    if (!ps.length) return null;
    const sil = [], uP = ps.length - 1;
    ps.forEach((p, pi) => p.sil.forEach((s, si) => sil.push({ t: s, pal: pi, tonica: si === p.ton && !p.atona, ini: si === 0, fin: si === p.sil.length - 1,
      v0: si === 0 && p.empiezaVocal, v1: si === p.sil.length - 1 && p.terminaVocal, tonUlt: pi === uP && si === p.ton })));
    const ult = ps[uP]; // la última palabra siempre lleva acento
    const fon = [], sinalefas = []; let cadenas = 0;
    for (const s of sil) {
      const prev = fon[fon.length - 1];
      if (sinalefa && prev && prev.fin && prev.v1 && s.ini && s.v0 && prev.unida) cadenas++; // tres vocales: se decide en licencias()
      if (sinalefa && prev && prev.fin && prev.v1 && s.ini && s.v0 && !prev.unida) { // sin encadenar tres vocales (rosa‿y azucena)
        prev.t += "‿" + s.t; prev.tonica = prev.tonica || s.tonica; prev.tonUlt = prev.tonUlt || s.tonUlt; prev.fin = s.fin; prev.v1 = s.v1; prev.unida = true;
        sinalefas.push(fon.length - 1); continue;
      }
      fon.push({ ...s });
    }
    const posTon = fon.findIndex(f => f.tonUlt); // sílaba (fonética) del acento final
    fon.forEach(f => { if (f.tonUlt) f.tonica = true; });
    const tras = ult.sil.length - 1 - ult.ton; // sílabas después de la tónica en la última palabra
    const tipo = tras === 0 ? "aguda" : tras === 1 ? "llana" : "esdrújula";
    const ajuste = tipo === "aguda" ? 1 : tipo === "esdrújula" ? -1 : 0;
    const metricas = fon.length + ajuste;
    const acentos = fon.map((f, i) => f.tonica ? i + 1 : 0).filter(Boolean);
    // Alejandrino: dos hemistiquios de 7 con la cesura en el medio (cada mitad se cuenta sola)
    if (cesura && metricas >= 13 && metricas <= 16) {
      const pal = palabrasDe(texto);
      for (let k = 2; k < pal.length - 1; k++) {
        const a = verso(pal.slice(0, k).join(" "), { sinalefa, cesura: false }), b = verso(pal.slice(k).join(" "), { sinalefa, cesura: false });
        const vale = h => h.metricas === 7 || (h.metricas === 6 && h.sinalefas.length); // 6 con una sinalefa: se lee con hiato
        if (vale(a) && vale(b)) {
          const silabas = [...a.silabas, ...b.silabas.map(x => ({ ...x, pal: x.pal + k }))]; silabas[a.silabas.length - 1].cesura = true;
          return { ...b, texto, palabras: ps, hiatos: a.hiatos + b.hiatos, silabas, reales: sil.length, metricas: 14, hemistiquios: [7, 7], licencia: a.metricas === 6 || b.metricas === 6 ? "hiato" : undefined, posTon: a.silabas.length + b.posTon,
            acentos: silabas.map((f, i) => f.tonica ? i + 1 : 0).filter(Boolean), sinalefas: [...a.sinalefas, ...b.sinalefas.map(i => i + a.silabas.length)] };
        }
      }
    }
    return { texto, palabras: ps, hiatos: ps.reduce((n, p) => n + p.hiatos, 0), cadenas, silabas: fon, reales: sil.length, metricas, ajuste, tipo, posTon, acentos, sinalefas, rima: rimaDe(ult) };
  }

  // Rima: desde la vocal tónica de la última palabra
  function rimaDe(p) {
    const w = p.w, sil = silabasDe(w), s = sil[p.ton];
    const silT = w.slice(s.a, s.z);
    // vocal tónica dentro de la sílaba: la que tiene tilde, si no la fuerte, si no la última débil
    let k = [...silT].findIndex(c => /[áéíóú]/.test(c));
    if (k < 0) k = [...silT].findIndex(c => "aeo".includes(c));
    if (k < 0) { const vs = [...silT].map((c, i) => esVocal(c) || (c === "y" && i === silT.length - 1 && s.z === w.length) ? i : -1).filter(i => i >= 0); k = vs[vs.length - 1] ?? 0; }
    const cola = w.slice(s.a + k);
    const cons = sinTilde(cola).replace(/h/g, "").replace(/gu([ei])/g, "g$1").replace(/g([ei])/g, "j$1").replace(/qu/g, "k").replace(/c([ei])/g, "s$1")
      .replace(/z/g, "s").replace(/c/g, "k").replace(/v/g, "b").replace(/ll/g, "y").replace(/y$/, "i").replace(/x/g, "ks");
    const vs = [...sinTilde(cola).replace(/y$/, "i")].filter(esVocal);
    const tras = sil.length - 1 - p.ton;
    let ason = vs[0] || "";
    if (tras > 0) {
      // vocal final: en diptongo final cuenta la fuerte
      const lastSil = w.slice(sil[sil.length - 1].a); const vf = [...sinTilde(lastSil)].filter(esVocal);
      const fuerteFinal = vf.filter(c => "aeo".includes(c)); ason += (fuerteFinal.length ? fuerteFinal[fuerteFinal.length - 1] : vf[vf.length - 1] || "");
    }
    // diptongo tónico (ie, ue...): cuenta la fuerte
    return { cola, consonante: cons, asonante: ason };
  }

  // Esquema de rima de un grupo de versos (array de resultados de verso()).
  // Primero agrupa las rimas consonantes; después, entre los versos que quedaron sueltos, las asonantes
  // (así "derecho" no se mezcla con "aprieto" en un soneto, pero "sea" y "pelean" sí riman entre sí).
  function esquema(vs) {
    const LET = "abcdefghijklmnopqrstuvwxyz";
    const grupo = vs.map(() => null), tipo = vs.map(() => null); let g = 0;
    const agrupar = (clave, t) => vs.forEach((v, i) => {
      if (!v || grupo[i] !== null) return;
      const iguales = vs.map((o, k) => k).filter(k => k !== i && vs[k] && grupo[k] === null && vs[k].rima[clave] && vs[k].rima[clave] === v.rima[clave]);
      if (!iguales.length) return;
      [i, ...iguales].forEach(k => { grupo[k] = g; tipo[k] = t; }); g++;
    });
    agrupar("consonante", "consonante");
    agrupar("asonante", "asonante");
    // letras en orden de aparición
    const letra = {}; let n = 0;
    return vs.map((v, i) => {
      if (grupo[i] === null) return { letra: "-", tipo: null, mostrar: "–" };
      if (letra[grupo[i]] === undefined) letra[grupo[i]] = LET[n++ % 26];
      const l = letra[grupo[i]];
      return { letra: l, tipo: tipo[i], mostrar: v.metricas > 8 ? l.toUpperCase() : l }; // mayúscula: arte mayor
    });
  }

  // ¿El esquema (letras) cumple el patrón? En el patrón, "-" = cualquiera
  function cumple(letras, patron) {
    if (letras.length !== patron.length) return false;
    const map = {}, usados = {};
    for (let i = 0; i < patron.length; i++) {
      const p = patron[i].toLowerCase(), l = letras[i];
      if (p === "-") continue;
      if (l === "-") return false;
      if (map[p] === undefined) { if (usados[l] !== undefined && usados[l] !== p) return false; map[p] = l; usados[l] = p; }
      else if (map[p] !== l) return false;
    }
    return true;
  }

  // Estrofas conocidas: n versos, medidas, patrón de rima
  const ESTROFAS = [
    { id: "haiku", n: 3, med: [5, 7, 5], rima: null },
    { id: "terceto", n: 3, med: 11, rima: "A-A" },
    { id: "soledad", n: 3, med: 8, rima: "a-a" },
    { id: "redondilla", n: 4, med: 8, rima: "abba" },
    { id: "cuarteta", n: 4, med: 8, rima: "abab" },
    { id: "seguidilla", n: 4, med: [7, 5, 7, 5], rima: "-a-a" },
    { id: "copla", n: 4, med: 8, rima: "-a-a" },
    { id: "cuarteto", n: 4, med: 11, rima: "ABBA" },
    { id: "serventesio", n: 4, med: 11, rima: "ABAB" },
    { id: "lira", n: 5, med: [7, 11, 7, 7, 11], rima: "aBabB" },
    { id: "quintilla", n: 5, med: 8, rima: null, quintilla: true },
    { id: "sextina-hernandiana", n: 6, med: 8, rima: "-aabba" },
    { id: "sextilla", n: 6, med: 8, rima: null },
    { id: "decima", n: 10, med: 8, rima: "abbaaccddc" },
    { id: "soneto", n: 14, med: 11, rima: null, soneto: true },
  ];
  const medidaOk = (vs, med) => vs.every((v, i) => v && v.metricas === (Array.isArray(med) ? med[i] : med));

  // Reconoce la estrofa de un grupo de versos
  function estrofa(vs) {
    const letras = esquema(vs).map(r => r.letra);
    for (const e of ESTROFAS) {
      if (vs.length !== e.n || !medidaOk(vs, e.med)) continue;
      if (e.soneto) { if (cumple(letras.slice(0, 8), "abbaabba") || cumple(letras.slice(0, 8), "ababcdcd") || cumple(letras.slice(0, 8), "abbaacca")) return e.id; continue; }
      if (e.quintilla) { const ok = letras.every(l => l !== "-") && new Set(letras).size === 2 && letras[3] !== letras[4] && !letras.some((l, i) => i >= 2 && l === letras[i - 1] && l === letras[i - 2]); if (ok) return e.id; continue; }
      if (!e.rima || cumple(letras, e.rima)) return e.id;
    }
    // romance: octosílabos con rima en los pares
    if (vs.length >= 4 && vs.length % 2 === 0 && medidaOk(vs, 8)) {
      const pares = vs.filter((_, i) => i % 2 === 1), as = pares[0].rima.asonante;
      if (pares.every(v => v.rima.asonante === as)) return "romance";
    }
    return null;
  }

  // Poema completo: estrofas separadas por renglón en blanco
  function poema(texto) {
    const estrofas = String(texto || "").replace(/\r/g, "").split(/\n\s*\n/).map(b => b.split("\n").map(l => l.trim()).filter(Boolean)).filter(b => b.length);
    const est = estrofas.map(lineas => ({ lineas, versos: lineas.map(l => verso(l)) }));
    const todos = est.flatMap(e => e.versos);
    licencias(todos.filter(Boolean));
    est.forEach(e => e.forma = estrofa(e.versos.filter(Boolean)));
    const esq = esquema(todos); let k = 0;
    est.forEach(e => e.esquema = e.versos.map(() => esq[k++]));
    // forma del poema
    let forma = null;
    const ns = est.map(e => e.lineas.length);
    if ((ns.join() === "4,4,3,3" || ns.join() === "14") && todos.every(v => v && v.metricas === 11)) forma = "soneto";
    else if (est.length && est.every(e => e.forma && e.forma === est[0].forma)) forma = est[0].forma;
    else if (todos.length >= 4 && todos.every(v => v && v.metricas === 8)) { const pares = todos.filter((_, i) => i % 2 === 1); if (pares.every(v => v.rima.asonante === pares[0].rima.asonante)) forma = "romance"; }
    const medidas = todos.filter(Boolean).map(v => v.metricas);
    const reg = medidas.length && medidas.every(m => m === medidas[0]) ? medidas[0] : null;
    return { estrofas: est, forma, medida: reg, versos: todos };
  }

  // Licencias: si casi todos los versos miden m, el que da m+1 con un hiato se lee con sinéresis
  // y el que da m−1 con una sinalefa se lee con hiato (así lo cuenta el poeta)
  function licencias(vs) {
    if (vs.length < 3) return;
    const cuenta = {}; vs.forEach(v => cuenta[v.metricas] = (cuenta[v.metricas] || 0) + 1);
    const [m, n] = Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0];
    if (n / vs.length < 0.6) return;
    vs.forEach(v => {
      if (v.metricas === +m + 1 && v.cadenas) { v.licencia = "sinalefa triple"; v.metricas = +m; }
      else if (v.metricas === +m + 1 && v.hiatos) { v.licencia = "sinéresis"; v.metricas = +m; }
      else if (v.metricas === +m - 1 && v.sinalefas.length) { v.licencia = "hiato"; v.metricas = +m; }
    });
  }

  const NOMBRE_MEDIDA = { 2: "bisílabo", 3: "trisílabo", 4: "tetrasílabo", 5: "pentasílabo", 6: "hexasílabo", 7: "heptasílabo", 8: "octosílabo", 9: "eneasílabo", 10: "decasílabo", 11: "endecasílabo", 12: "dodecasílabo", 13: "tridecasílabo", 14: "alejandrino" };

  return { silabasDe: w => silabasDe(w.toLowerCase()).map(s => w.slice(s.a, s.z)), palabra, verso, esquema, estrofa, poema, cumple, ESTROFAS, NOMBRE_MEDIDA, sinTilde };
})();
if (typeof module !== "undefined") module.exports = MT;
