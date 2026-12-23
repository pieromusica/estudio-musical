// Cuenta inventada con algo de cada tipo de dato que guarda la app. No hay datos de nadie.
const U = "u-ejemplo", dia = "2026-01-01", momento = "2026-01-01T12:00:00.000Z";
const AREAS = ["tecnica", "teoria", "oido", "armonia", "composicion"];
module.exports = () => ({
  schema: 1, usuarioActual: U,
  usuarios: [{ id: U, nombre: "Ejemplo", rol: "alumno", instrumentos: ["piano", "guitarra"], profesorId: null, creado: momento }],
  progreso: { [U]: Object.fromEntries(AREAS.map(a => [a, { nivel: 2, puntos: 3, historial: [{ nivel: 2, fecha: dia, inicial: true }] }])) },
  sesiones: [
    { id: "s1", usuarioId: U, fecha: dia, minutos: 35, notas: "Salió bien el estribillo", animo: 2, tipo: "rutina", bloques: AREAS.map(area => ({ area, nivel: 2, titulo: "Bloque de " + area, minutos: 7, completado: true })) },
    { id: "s2", usuarioId: U, fecha: "2026-01-02", minutos: 20, notas: "", animo: null, tipo: "libre", bloques: [] },
  ],
  intentosOido: [{ usuarioId: U, fecha: dia, tipo: "intervalos", nivel: 2, correcta: true, k: "5J" }, { usuarioId: U, fecha: dia, tipo: "intervalos", nivel: 2, correcta: false, k: "3m" }],
  bocetos: [
    { id: "b1", usuarioId: U, titulo: "Balada", tonalidad: "Am", tempo: 72, compas: "4/4", acordes: "Am | F | C | G", notas: "Letra pendiente", estado: "idea", creado: momento, editado: momento },
    { id: "b2", usuarioId: U, titulo: "Sin acordes", tonalidad: "C", tempo: 120, compas: "3/4", acordes: "", notas: "", estado: "desarrollo", creado: momento, editado: momento },
  ],
  tareas: [{ id: "t1", asignadaA: U, asignadaPor: null, titulo: "Sacar una canción", area: "oido", descripcion: "De oído", vence: "2026-02-01", estado: "pendiente", creada: momento }],
  canciones: [{ id: "c1", usuarioId: U, titulo: "Tema de prueba", artista: "Nadie", texto: "C       G\nHola que tal\nAm      F\nbien y vos", trans: 0, capo: 2, creada: momento, editada: momento,
    fuente: { tipo: "libro", libro: "ejemplo", pag: 12, h: "h1" }, grilla: { bpm: 90, compas: "4/4", acentos: true }, trad: { de: "en", fecha: momento, motor: "app", t: { "Don't stop": "No pares" } } },
    { id: "c2", usuarioId: U, titulo: "Tema buscado", artista: "Nadie", texto: "Am  F\nHola", trans: 0, capo: null, creada: momento, editada: momento, spotify: "4uLU6hMCjMI75M1A2tKUQC",
      fuente: { tipo: "busqueda", consulta: "tema", anio: "1990", disco: "Disco", capo: 2, elegida: "Sitio", razon: "Es la más completa", recursos: ["cadencia"], letra: "https://ejemplo.invalid/letra", notas: "Nota", versiones: [{ sitio: "Sitio", url: "https://ejemplo.invalid/tema", tono: "Am", coincidencia: "alta", diferencias: "Ninguna" }] } }],
  poemas: [{ id: "p1", usuarioId: U, titulo: "Copla", texto: "En el patio de mi casa\nhay un árbol de limón", forma: "Copla", medida: "8", creado: momento, editado: momento }],
  lectura: {
    libros: [{ id: "l1", usuarioId: U, titulo: "Un libro", autor: "Alguien", paginas: 200, pag: 50, tipo: "Novela", estado: "leyendo", creado: momento, inicio: dia, ultimo: momento, citas: [{ id: "q1", txt: "Una cita", texto: "Una cita", pag: 10, fecha: dia }], notas: "Me gusta", nota: 4 },
      { id: "l2", usuarioId: U, titulo: "Otro", autor: "Alguien más", paginas: 100, pag: 100, tipo: "Ensayo", estado: "leido", creado: momento, inicio: dia, fin: dia, citas: [], notas: "", nota: 5 }],
    sesiones: [{ id: "ls1", usuarioId: U, fecha: dia, libroId: "l1", min: 25, desde: 20, hasta: 50 }], meta: { anual: 12, diaria: 20 },
  },
  libros: { ci: { caps: { "ci-01": { visto: dia, estudiado: dia, quiz: { 0: 1 }, notas: "Repasar" } }, ultimo: "ci-01", ultimoFecha: momento, desfase: 2, pdfNombre: null, portada: null } },
  ritmo: { nivel: 2, compas: "3/4", num: 3, bpm: 80, guia: false, metro: true, latencia: 40, mejores: { "2|3/4|1": 90 }, seg: { [dia]: 300 } },
  cursos: { "curso-1": { v: dia, n: "Nota del video" } },
  digitaciones: { "0|m7|": { fr: [-1, 3, 2, 0, 1, 0], dedos: [null, 3, 2, null, 1, null], nombre: "Cm7", fecha: dia } },
  revisados: { x1: "ok" },
  reportes: [{ id: "r-1", fecha: momento, tipo: "cancion", donde: "Tema de prueba", ref: { id: "c1" }, cat: "Acorde", que: "El segundo acorde", estado: "abierto" }],
  rutinaHoy: null,
  ajustes: { minutosRutina: 30, instrumentoHoy: "piano", bpm: 70, configurado: true, entrenar: "oido" },
});
