// =====================================================================
//  Armonías de la app: cifrados SÓLO de acordes (sin letra), escritos para la grilla de tempo.
//  Cada compás se reparte en partes iguales:
//    "| Cm7 | F7 |"         un acorde por compás
//    "| Dm7 G7 |"          medio compás cada uno (en 4/4: tiempos 1 y 3)
//    "| C . . G |"         C en el 1 y G en el 4
//    "| C . . . . . . G |" G anticipado en la «y» del 4 (corcheas)
//    "%" repite el compás anterior. "Forma:" dice el orden de las partes.
//  Tempo, compás y estilo: los de la versión más conocida o los de la práctica del género.
//  Son transcripciones de la armonía (no se copian letras ni partituras).
// =====================================================================
const ARM_LIBRO = "Armonías de la app";
const ARMONIAS = [
  // ---------------- Standards de jazz ----------------
  { t: "Autumn Leaves", a: "Joseph Kosma", g: "Jazz standards", txt: `
Tempo: 120 · Compás: 4/4 · Estilo: swing
Tono: Gm
Forma: A A B C
Parte A:
| Cm7 | F7 | Bbmaj7 | Ebmaj7 |
| Am7b5 | D7 | Gm6 | Gm6 |
Parte B:
| Am7b5 | D7 | Gm6 | Gm6 |
| Cm7 | F7 | Bbmaj7 | Ebmaj7 |
Parte C:
| Am7b5 | D7 | Gm7 C7 | Fm7 Bb7 |
| Ebmaj7 | Am7b5 D7 | Gm6 | Gm6 |` },
  { t: "All the Things You Are", a: "Jerome Kern", g: "Jazz standards", txt: `
Tempo: 160 · Compás: 4/4 · Estilo: swing
Tono: Ab
Forma: A1 A2 B A3
Parte A1:
| Fm7 | Bbm7 | Eb7 | Abmaj7 |
| Dbmaj7 | G7 | Cmaj7 | Cmaj7 |
Parte A2:
| Cm7 | Fm7 | Bb7 | Ebmaj7 |
| Abmaj7 | Am7 D7 | Gmaj7 | Gmaj7 |
Parte B:
| Am7 | D7 | Gmaj7 | Gmaj7 |
| F#m7 | B7 | Emaj7 | C7(#5) |
Parte A3:
| Fm7 | Bbm7 | Eb7 | Abmaj7 |
| Dbmaj7 | Dbm7 | Cm7 | Bdim7 |
| Bbm7 | Eb7 | Abmaj7 | Gm7b5 C7 |` },
  { t: "Blue Bossa", a: "Kenny Dorham", g: "Jazz standards", txt: `
Tempo: 150 · Compás: 4/4 · Estilo: bossa nova
Tono: Cm
Parte A:
| Cm7 | Cm7 | Fm7 | Fm7 |
| Dm7b5 | G7 | Cm7 | Cm7 |
| Ebm7 | Ab7 | Dbmaj7 | Dbmaj7 |
| Dm7b5 | G7 | Cm7 | Dm7b5 G7 |` },
  { t: "Take the A Train", a: "Billy Strayhorn", g: "Jazz standards", txt: `
Tempo: 170 · Compás: 4/4 · Estilo: swing
Tono: C
Forma: A1 A2 B A2
Parte A1:
| C6 | C6 | D7(#11) | D7(#11) |
| Dm7 | G7 | C6 | Dm7 G7 |
Parte A2:
| C6 | C6 | D7(#11) | D7(#11) |
| Dm7 | G7 | C6 | C6 |
Parte B:
| Fmaj7 | Fmaj7 | Fmaj7 | Fmaj7 |
| D7 | D7 | Dm7 | G7 |` },
  { t: "Fly Me to the Moon", a: "Bart Howard", g: "Jazz standards", txt: `
Tempo: 120 · Compás: 4/4 · Estilo: swing
Tono: C
Forma: A B A C
Parte A:
| Am7 | Dm7 | G7 | Cmaj7 C7 |
| Fmaj7 | Bm7b5 | E7 | Am7 A7 |
Parte B:
| Dm7 | G7 | Cmaj7 | Am7 |
| Dm7 | G7 | Cmaj7 | Bm7b5 E7 |
Parte C:
| Dm7 | G7 | Em7 A7 | Dm7 |
| G7 | C6 | Bm7b5 | E7 |` },
  { t: "Summertime", a: "George Gershwin", g: "Jazz standards", txt: `
Tempo: 96 · Compás: 4/4 · Estilo: swing
Tono: Am
Parte A:
| Am6 E7 | Am6 | Am6 E7 | Am6 |
| Dm7 | Dm7 | F7 | E7 |
| Am6 E7 | Am6 | Am6 E7 | Am6 |
| C Am7 | Dm7 E7 | Am6 | Bm7b5 E7 |` },
  { t: "Satin Doll", a: "Duke Ellington / Billy Strayhorn", g: "Jazz standards", txt: `
Tempo: 120 · Compás: 4/4 · Estilo: swing
Tono: C
Forma: A A B A
Parte A:
| Dm7 G7 | Dm7 G7 | Em7 A7 | Em7 A7 |
| Am7 D7 | Abm7 Db7 | C6 | C6 |
Parte B:
| Gm7 C7 | Gm7 C7 | Fmaj7 | Fmaj7 |
| Am7 D7 | Am7 D7 | G7 | G7 |` },
  { t: "So What", a: "Miles Davis", g: "Jazz standards", txt: `
Tempo: 136 · Compás: 4/4 · Estilo: swing
Tono: Dm (dórico)
Forma: A A B A
Parte A:
| Dm7 | % | % | % |
| Dm7 | % | % | % |
Parte B:
| Ebm7 | % | % | % |
| Ebm7 | % | % | % |` },
  { t: "Cantaloupe Island", a: "Herbie Hancock", g: "Jazz standards", txt: `
Tempo: 112 · Compás: 4/4 · Estilo: rock
Tono: Fm
Parte A:
| Fm7 | % | % | % |
| Db7 | % | % | % |
| Dm7 | % | % | % |
| Fm7 | % | % | % |` },
  { t: "Solar", a: "Miles Davis", g: "Jazz standards", txt: `
Tempo: 160 · Compás: 4/4 · Estilo: swing
Tono: Cm
Parte A:
| Cm(maj7) | Cm(maj7) | Gm7 | C7 |
| Fmaj7 | Fmaj7 | Fm7 | Bb7 |
| Ebmaj7 | Ebm7 Ab7 | Dbmaj7 | Dm7b5 G7 |` },
  { t: "All of Me", a: "Gerald Marks / Seymour Simons", g: "Jazz standards", txt: `
Tempo: 130 · Compás: 4/4 · Estilo: swing
Tono: C
Forma: A B A C
Parte A:
| C6 | C6 | E7 | E7 |
| A7 | A7 | Dm7 | Dm7 |
Parte B:
| E7 | E7 | Am7 | Am7 |
| D7 | D7 | Dm7 | G7 |
Parte C:
| F6 | Fm6 | Em7 | A7 |
| Dm7 | G7 | C6 | Dm7 G7 |` },
  { t: "Stella by Starlight", a: "Victor Young", g: "Jazz standards", txt: `
Tempo: 120 · Compás: 4/4 · Estilo: swing
Tono: Bb
Forma: A B C D
Parte A:
| Em7b5 | A7 | Cm7 | F7 |
| Fm7 | Bb7 | Ebmaj7 | Ab7 |
Parte B:
| Bbmaj7 | Em7b5 A7 | Dm7 | Bbm7 Eb7 |
| Fmaj7 | Em7b5 A7 | Am7b5 | D7 |
Parte C:
| G7(#5) | G7(#5) | Cm7 | Cm7 |
| Ab7 | Ab7 | Bbmaj7 | Bbmaj7 |
Parte D:
| Em7b5 | A7 | Dm7b5 | G7 |
| Cm7b5 | F7 | Bbmaj7 | Bbmaj7 |` },
  { t: "Have You Met Miss Jones?", a: "Richard Rodgers", g: "Jazz standards", txt: `
Tempo: 150 · Compás: 4/4 · Estilo: swing
Tono: F
Forma: A1 A2 B A3
Parte A1:
| Fmaj7 | F#dim7 | Gm7 | C7 |
| Am7 | Dm7 | Gm7 | C7 |
Parte A2:
| Fmaj7 | F#dim7 | Gm7 | C7 |
| Am7 | Dm7 | Cm7 | F7 |
Parte B:
| Bbmaj7 | Abm7 Db7 | Gbmaj7 | Em7 A7 |
| Dmaj7 | Abm7 Db7 | Gbmaj7 | Gm7 C7 |
Parte A3:
| Fmaj7 | F#dim7 | Gm7 | C7 |
| Bb7 | Am7 D7 | Gm7 C7 | Fmaj7 |` },
  { t: "Song for My Father", a: "Horace Silver", g: "Jazz standards", txt: `
Tempo: 120 · Compás: 4/4 · Estilo: bossa nova
Tono: Fm
Forma: A A B
Parte A:
| Fm7 | Fm7 | Eb7 | Eb7 |
| Db7 | C7 | Fm7 | Fm7 |
Parte B:
| Eb7 | Eb7 | Fm7 | Fm7 |
| Eb7 | Db7 C7 | Fm7 | Fm7 |` },
  { t: "Equinox", a: "John Coltrane", g: "Jazz standards", txt: `
Tempo: 130 · Compás: 4/4 · Estilo: swing
Tono: C#m (blues menor)
Parte A:
| C#m7 | C#m7 | C#m7 | C#m7 |
| F#m7 | F#m7 | C#m7 | C#m7 |
| A7 | G#7 | C#m7 | C#m7 |` },
  { t: "Mr. P.C.", a: "John Coltrane", g: "Jazz standards", txt: `
Tempo: 240 · Compás: 4/4 · Estilo: swing
Tono: Cm (blues menor)
Parte A:
| Cm7 | Cm7 | Cm7 | Cm7 |
| Fm7 | Fm7 | Cm7 | Cm7 |
| Ab7 | G7 | Cm7 | G7 |` },
  { t: "I Got Rhythm", a: "George Gershwin", g: "Jazz standards", txt: `
Tempo: 180 · Compás: 4/4 · Estilo: swing
Tono: Bb ("rhythm changes")
Forma: A1 A2 B A2
Parte A1:
| Bb6 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 |
| Fm7 Bb7 | Eb7 Edim7 | Dm7 G7 | Cm7 F7 |
Parte A2:
| Bb6 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 |
| Fm7 Bb7 | Eb7 Edim7 | Cm7 F7 | Bb6 |
Parte B:
| D7 | D7 | G7 | G7 |
| C7 | C7 | F7 | F7 |` },
  { t: "Tenor Madness", a: "Sonny Rollins", g: "Jazz standards", txt: `
Tempo: 160 · Compás: 4/4 · Estilo: swing
Tono: Bb (blues)
Parte A:
| Bb7 | Eb7 | Bb7 | Fm7 Bb7 |
| Eb7 | Edim7 | Bb7 | G7 |
| Cm7 | F7 | Bb7 G7 | Cm7 F7 |` },

  // ---------------- Bossa nova ----------------
  { t: "Samba de uma nota só", a: "Antônio Carlos Jobim / Newton Mendonça", g: "Bossa nova", txt: `
Tempo: 140 · Compás: 4/4 · Estilo: bossa nova
Tono: Bb
Forma: A B A2
Parte A:
| Dm7 | Db7 | Cm7 | B7(b5) |
| Dm7 | Db7 | Cm7 | B7(b5) |
| Fm7 | E7(b5) | Eb7 | Ab7 |
| Dm7 | Db7 | Cm7 | B7(b5) |
Parte B:
| Ebm7 | Ab7 | Dbmaj7 | Db6 |
| Dbm7 | Gb7 | Bmaj7 | A7(b13) |
Parte A2:
| Dm7 | Db7 | Cm7 | B7(b5) |
| Fm7 | E7(b5) | Eb7 | Ab7 |
| Dm7 | Db7 | Cm7 B7(b5) | Bb6 |` },
];

// Mismo formato que los cifrados de tus cancioneros (t, a, g, texto, libro): así se abren, se revisan y se avisan igual
const ARM_LISTA = ARMONIAS.map(x => ({ t: x.t, a: x.a, g: x.g, texto: x.txt.trim(), libro: ARM_LIBRO, pag: null }));
let ARM_MAPA = null;
function armDe(x) { // x: fila del catálogo
  if (!ARM_MAPA) ARM_MAPA = new Map(ARM_LISTA.map(y => [cifClave(y.t, y.g), y]));
  return ARM_MAPA.get(cifClave(x[0], x[3])) || null;
}
// Suma las armonías al catálogo de canciones (sin repetir las que ya están en ese grupo)
(() => {
  if (typeof SP_CATALOGO === "undefined") return;
  const ya = new Set(SP_CATALOGO.map(x => cifClave(x[0], x[3])));
  ARMONIAS.forEach(x => { if (!ya.has(cifClave(x.t, x.g))) SP_CATALOGO.push([x.t, x.a, x.sp || "", x.g]); });
})();
