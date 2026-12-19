// =====================================================================
//  Armonías de la app: cifrados SÓLO de acordes (sin letra), escritos para la grilla de tempo.
//  Cada compás se reparte en partes iguales:
//    "| Cm7 | F7 |"         un acorde por compás
//    "| Dm7 G7 |"          medio compás cada uno (en 4/4: tiempos 1 y 3)
//    "| C . . G |"         C en el 1 y G en el 4
//    "| C . . . . . . G |" G anticipado en la «y» del 4 (corcheas)
//    "%" repite el compás anterior. "Forma:" dice el orden de las partes.
//  Tempo, compás y estilo: los de la versión más conocida o los de la práctica del género.
//  Son transcripciones de la armonía (no se copian letras ni partituras). Cada tema dice de dónde sale en "Fuente:":
//    - jazz: escritos a mano y cotejados con iReal Pro;
//    - bossa nova, salsa y son, boleros y pop latino: cifrados de la comunidad de iReal Pro, compás por compás;
//    - rock nacional, Alejandro Sanz, Luis Miguel y folklore: acordes de lacuerda.net con los compases estimados
//      (largo de cada verso; en la zamba, su forma fija de 8 + 12 + 12 compases).
//  Evitar "Faug" (se lee Fa + ug): usar F+. Evitar CmMaj7, G7alt, Fmaj7#11, A9sus4 y N.C.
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
  // ---------------- Bossa nova ----------------
  { t: "Wave", a: "Antônio Carlos Jobim", g: "Bossa nova", txt: `
Tempo: 132 · Compás: 4/4 · Estilo: bossa nova
Tono: D
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Dmaj7 | Bbdim7 | Am7 | D7(b9) |
| Gmaj7 | Gm6 | F#13 F#7(b13) | B9 B7(b9) |
| E9 | Bb7 A7 | Dm7 G7 | Dm7 G7 |
Parte A:
| Dmaj7 | Bbdim7 | Am7 | D7(b9) |
| Gmaj7 | Gm6 | F#13 F#7(b13) | B9 B7(b9) |
| E9 | Bb7 A7 | Dm7 G7 | Dm7 G7 |
Parte B:
| Gm7/Bb | C7/Bb | Fmaj7/A | % |
| Fm7/Ab | Bb7/Ab | Ebmaj7/G | A7(b9) |
Parte A:
| Dmaj7 | Bbdim7 | Am7 | D7(b9) |
| Gmaj7 | Gm6 | F#13 F#7(b13) | B9 B7(b9) |
| E9 | Bb7 A7 | Dm7 G7 | Dm7 G7 |` },
  { t: "Meditação", a: "Antônio Carlos Jobim / Newton Mendonça", g: "Bossa nova", txt: `
Tempo: 128 · Compás: 4/4 · Estilo: bossa nova
Tono: C
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| C6 | % | B7sus4 | B7 |
| C6 | % | Em7 | A7(b13) |
| Dm7 | % | Fm6 | % |
| Em7 | A7(b13) | Dm7 | G7(#5) |
Parte A:
| C6 | % | B7sus4 | B7 |
| C6 | % | Em7 | A7(b13) |
| Dm7 | % | Fm6 | % |
| Em7 | A7(b13) | Dm7 | G7(#5) |
Parte B:
| Fmaj7 | % | Fm6 | % |
| Em7 | Ebdim7 | Dm7 | G7(#5) |
Parte A:
| C6 | % | B7sus4 | B7 |
| C6 | % | Em7 | A7(b13) |
| Dm7 | % | Fm6 | % |
| Em7 A7(b13) | Dm7 G7 | C6 | Dm7 G7 |` },
  { t: "Triste", a: "Antônio Carlos Jobim", g: "Bossa nova", txt: `
Tempo: 140 · Compás: 4/4 · Estilo: bossa nova
Tono: A
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Amaj7 | % | Fmaj7 | % |
| Amaj7 | % | C#m7 | F#7(b9) |
| Bm7 | G#m7b5 C#7(b9) | F#m7 | G#7(#9) |
| C#maj7 | D#m7 G#7 | C#maj7 F#7 | Bm7 E7 |
Parte B:
| Amaj7 | % | Am7 | D7 |
| Amaj7 | % | Em7 | A7 |
| Dmaj7 | G7 | C#m7 F#7 | B7 |
| Bm7 | E7 | Am7 D7 | Am7 D7 |
| Am7 D7 | Am7 D7 |` },
  { t: "Só danço samba", a: "Antônio Carlos Jobim / Vinicius de Moraes", g: "Bossa nova", txt: `
Tempo: 150 · Compás: 4/4 · Estilo: bossa nova
Tono: C
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| C6 | F7 | D7 | % |
| Dm7 | G7 | C6 | F7 |
Parte A:
| C6 | F7 | D7 | % |
| Dm7 | G7 | C6 | % |
Parte B:
| Gm7 | C7 | Fmaj7 | % |
| Am7 | D7 | G7 | % |
Parte A:
| C6 | F7 | D7 | % |
| Dm7 | G7 | C6 | F7 |` },
  { t: "Dindi", a: "Antônio Carlos Jobim / Aloysio de Oliveira", g: "Bossa nova", txt: `
Tempo: 100 · Compás: 4/4 · Estilo: bossa nova
Tono: Eb
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Verso:
| Ebmaj7 | Dbmaj7 | Ebmaj7 | Dbmaj7 |
| Cmaj7 | Am9 | Dm9 | G13 |
Verso:
| Ebmaj7 | Dbmaj7 | Ebmaj7 | Dbmaj7 |
| Cmaj7 | Am9 | Dm9 | G13 |
Parte A:
| Ebmaj7 | Dbmaj7 | Ebmaj7 | Bbm7 Eb7 |
| Abmaj7 | Abm(maj7) | Eb6 | Bbm7 |
Parte A:
| Ebmaj7 | Dbmaj7 | Ebmaj7 | Bbm7 Eb7 |
| Abmaj7 | Abm(maj7) | Eb6 | Am7b5 D7(b9) |
Parte B:
| Gm | Ebm6 | Gm Ebm6 | Gm7 C7(b9) |
| Fm | C#m6 | Fm C#m6 | Fm7 Bb7(b9) |
Parte A:
| Ebmaj7 | Dbmaj7 | Ebmaj7 | Bbm7 Eb7 |
| Abmaj7 | Abm(maj7) | Eb6 | Db7 |` },
  { t: "Água de beber", a: "Antônio Carlos Jobim / Vinicius de Moraes", g: "Bossa nova", txt: `
Tempo: 150 · Compás: 4/4 · Estilo: bossa nova
Tono: Dm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Dm7 | E7(#9) A7(b13) | Dm7 | E7(#9) A7(b13) |
| Dm7 | Bbmaj7 | Dm7 | % |
Intro:
| Dm7 | E7(#9) A7(b13) | Dm7 | E7(#9) A7(b13) |
| Dm7 | Bbmaj7 | Dm7 | % |
Parte A:
| E7(b9) | A7(#9) | Dm7 | G7 |
| Gm7 | C7 | Fmaj7 | % |
| E7 Eb7 | Dm7 Dbdim7 | F7/C | E7(#9)/B |
| E7(b9) | A7sus4 | Dm7 | D7(b9) |
Parte B:
| G7 | Gm7 | Dm7 | D7(b9) |
| G7 | Gm7 | Dm7 | A7(b13) |
Parte C:
| Dm7 | E7(#9) A7(b13) | Dm7 | E7(#9) A7(b13) |
| Dm7 | Bbmaj7 | Dm7 | % |` },
  { t: "A felicidade", a: "Antônio Carlos Jobim / Vinicius de Moraes", g: "Bossa nova", txt: `
Tempo: 140 · Compás: 4/4 · Estilo: bossa nova
Tono: Am
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Cmaj7 | % | Cmaj7 | % |
| Em7 | B7(b9) | Em7 A7 | Dm7 G7 |
Parte A:
| Cmaj7 | % | Cmaj7 | % |
| Em7 | B7(b9) | Em7 A7 | Dm7 G7 |
Parte B:
| Cmaj7 | % | Bm7b5 | E7(b9) |
| Am7 | % | Gm7 | C7 |
| Fmaj7 | Dm7 | Am7 | D7 |
| Am7 | Bm7b5 E7(b9) | Am7 | G7 |
Parte C:
| Cmaj7 | F7 | Cmaj7 | % |
| Gm7 | C7 | Fmaj7 | % |
| Dm7 | G7 | Cmaj7 | % |
| F#m7b5 | B7(b9) | Em7 A7 | Dm7 G7 |
Parte D:
| Am7 | Am7/G | D7/F# | Dm7/F |
| Am7 | Bm7b5 E7(b9) | Am7 | % |` },
  { t: "Samba de verão", a: "Marcos Valle / Paulo Sérgio Valle", g: "Bossa nova", txt: `
Tempo: 132 · Compás: 4/4 · Estilo: bossa nova
Tono: F
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Fmaj7 | % | Bm7 | E7(b13) |
| Bbmaj7 | % | Eb7 | % |
Parte B:
| Am7 | D7(b9) | Gm7 | Em7b5 A7(b13) |
| Dm7 | G7 | Gm7 | Db7 C7 |
Parte A:
| Fmaj7 | % | Bm7 | E7(b13) |
| Bbmaj7 | % | Eb7 | % |
Parte C:
| Am7 | D7(b9) | Gm7 | C7(b9) |
| Fmaj7 | Bb7 | F6 | Gm7 C7 |` },
  { t: "Fotografia", a: "Antônio Carlos Jobim", g: "Bossa nova", txt: `
Tempo: 116 · Compás: 4/4 · Estilo: bossa nova
Tono: C
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Cmaj7 | % | F7sus4 | F13 |
| Cmaj7 | % | Em7b5 | A7(b13) |
| Dm7 Dm7/C | Bm7b5 E7(b13) | Am7 | D7(#11) |
| Dm9 | G7(b9) | Cmaj7 | F13 |
Parte A:
| Cmaj7 | % | F7sus4 | F13 |
| Cmaj7 | % | Em7b5 | A7(b13) |
| Dm7 Dm7/C | Bm7b5 E7(b13) | Am7 | D7(#11) |
| Dm9 | G7(b9) | Cmaj7 | F13 |
| Cmaj7 | F13 |` },
  { t: "O grande amor", a: "Antônio Carlos Jobim / Vinicius de Moraes", g: "Bossa nova", txt: `
Tempo: 124 · Compás: 4/4 · Estilo: bossa nova
Tono: Am
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Am | Abdim7 | Gm7 | C7 |
| Bm7b5 | E7(b9) | Am | A7(b9) |
Parte B:
| Dm7 | G7 | Cmaj7 | Fmaj7 |
| Bbmaj7 | % | Bm7b5 | E7(b9) |
Parte A:
| Am | Abdim7 | Gm7 | C7 |
| Bm7b5 | E7(b9) | Em7b5 | A7(b9) |
Parte C:
| Dm7 | Ebdim7 | C/E | Fmaj7 |
| Bbmaj7 | Bm7b5 E7(b9) | Am | E7(b9) |` },
  { t: "Samba do avião", a: "Antônio Carlos Jobim", g: "Bossa nova", txt: `
Tempo: 140 · Compás: 4/4 · Estilo: bossa nova
Tono: D
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Dmaj7/F# | Fdim7 | Em9 | Fdim7 |
| F#m7 | F#7(b13) | Gmaj7 | Gm7 |
Parte B:
| Dmaj7/F# | Fdim7 | F#m7b5 | B7(b9) |
| E13 | % | Eb7(#11) | % |
Parte A:
| Dmaj7/F# | Fdim7 | Em9 | Fdim7 |
| F#m7 | F#7(b13) | Gmaj7 | Gm7 |
Parte C:
| Gmaj7 | Gm6 | Dmaj7/F# | Fdim7 |
| Gmaj7 | Gm6 | F#m7 B7(b9) | Em7 A7(b9) |
| F#m7 | B7(b9) | Em7 | % |
| Em7 | % | E13 | % |
| Eb7(#11) | % |` },
  { t: "Inútil paisagem", a: "Antônio Carlos Jobim / Aloysio de Oliveira", g: "Bossa nova", txt: `
Tempo: 110 · Compás: 4/4 · Estilo: bossa nova
Tono: Bb
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
| Bbmaj7 | Amaj7 | Abmaj7 | G7(b9) |
| Cm11 | % | Ebm7 | Ab7 |
| D7 | G7 | C7(#9) | F7 |
| Bb7 | Eb7 | Bbmaj7 | B7(#11) |` },
  { t: "Este seu olhar", a: "Antônio Carlos Jobim", g: "Bossa nova", txt: `
Tempo: 120 · Compás: 4/4 · Estilo: bossa nova
Tono: E
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Emaj7 | Gdim7 | F#m7 | Fdim7 |
| F#m7 | B6 | Emaj7 | B7 |
Parte A:
| Emaj7 | Fdim7 | F#m7 | Gdim7 |
| G#m7 | G#7(#5) | Amaj7 | Am6 |
| Emaj7/G# | Gdim7 | F#m7 | B/A |
| G#m7 | C#7(b9) | F#m7 | B7(b9) |
Parte A:
| Emaj7 | Fdim7 | F#m7 | Gdim7 |
| G#m7 | G#7(#5) | Amaj7 | Am6 |
| G#m7 | Gdim7 | F#m7 | Fdim7 |
| F#13 F#7 | F#m7 B7(b9) | Emaj7 | B7(#5) |
Parte A:
| Emaj7 | Fdim7 | F#m7 | Gdim7 |
| G#m7 | G#7(#5) | Amaj7 | Am6 |
| G#m7 | Gdim7 | F#m7 | Fdim7 |
| F#13 F#7 | F#m7 B7(b9) | Emaj7 | Emaj7 |` },
  { t: "Mas que nada", a: "Jorge Ben Jor", g: "Bossa nova", txt: `
Tempo: 112 · Compás: 4/4 · Estilo: bossa nova
Tono: Fm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Fm7 Bb7 | % | Bbm7 | Eb7 |
| Fm7 | C7sus4 | Fm7 Bb7 | % |
| Fm7 Bb7 | Fm7 . Cm Bm | Bbm7 | Eb7 |
| Fm7 | C7sus4 | Fm7 | C7(#9) |
Parte B:
| Fm7 | C7(#9) | Fm7 | C7(#9) |
| Fm7 | C7(#5) | Fm7 Bb7 | % |
Parte C:
| Bbm7 | Eb7 | Ab6 | % |
| Bb7/D | Eb7/Db C7(#9) | Fm7 | C7(#9) |
Parte D:
| Fm7 | C7(#9) | Fm7 | C7(#9) |
| Fm7 | C7(#5) | Fm7 Bb7 | % |` },
  { t: "Retrato em branco e preto", a: "Antônio Carlos Jobim / Chico Buarque", g: "Bossa nova", txt: `
Tempo: 110 · Compás: 4/4 · Estilo: bossa nova
Tono: Gm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Gm7 | % | D7(b9)/F# | % |
| Fm6 | . Emaj7 | Ebmaj7 | % |
| Cm7 | D7(b9) | Bbmaj7 | % |
| A7(b9) | % | Dmaj7 | Ab7(#11) |
Parte B:
| Gm7 | % | D7(b9)/F# | % |
| Fm6 | . Emaj7 | Ebmaj7 | % |
| Cm7 | C#dim7 | Gm/D | Ebmaj7 |
| Cm7 | Ebm7 D7 | Gm7 | Ebm7 |` },
  { t: "Brigas nunca mais", a: "Antônio Carlos Jobim / Vinicius de Moraes", g: "Bossa nova", txt: `
Tempo: 140 · Compás: 4/4 · Estilo: bossa nova
Tono: B
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| B6 | A#7 | A7 | G#7(b13) |
| C#m7 | A6 | C#m7 | F#7 |
| D#m7 | Ddim7 | C#m7 | Gb7 |
| G#m7 | C#7 | C#m7 | F#7(#5) |
Parte A:
| B6 | A#7 | A7 | G#7(b13) |
| C#m7 | A6 | C#m7 | F#7 |
| Bmaj7 | B7(#5) | Emaj7 | Em6 |
| D#m7 Bmaj7 | C#m7 F#7 | D#m7 Bmaj7 | C#m7 |
| D#m7 Bmaj7 | C#m7 F#7 | B6 | G9 |
Parte A:
| B6 | A#7 | A7 | G#7(b13) |
| C#m7 | A6 | C#m7 | F#7 |
| Bmaj7 | B7(#5) | Emaj7 | Em6 |
| D#m7 Bmaj7 | C#m7 F#7 | D#m7 Bmaj7 | C#m7 |
| D#m7 Bmaj7 | C#m7 F#7 | A7 | % |
| Cmaj7 | % | B6 |` },
  { t: "Samba de uma nota só", a: "Antônio Carlos Jobim / Newton Mendonça", g: "Bossa nova", txt: `
Tempo: 140 · Compás: 4/4 · Estilo: bossa nova
Tono: Bb
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Dm7 | Db7 | Cm7 | B7(#11) |
| Dm7 | Db7 | Cm7 | B7(#11) |
| Fm7 | Bb7 | Ebmaj7 | Ab7 |
| Dm7 | Db7 | Cm7 B7(#11) | Bb6 |
Parte B:
| Ebm7 | Ab7 | Dbmaj7 | % |
| C#m7 | F#7 | Bmaj7 | Cm7b5 F7 |
Parte A:
| Dm7 | Db7 | Cm7 | B7(#11) |
| Dm7 | Db7 | Cm7 | B7(#11) |
| Fm7 | Bb7 | Ebmaj7 | Ab7 |
| Db6 | C7 | Bmaj7 | Bb6 |` },
  // ---------------- Salsa y son ----------------
  { t: "Llorarás", a: "Oscar D'León", g: "Salsa y son", txt: `
Tempo: 190 · Compás: 4/4 · Estilo: salsa
Tono: Am
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
Intro:
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
Parte A:
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
Intro:
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
Parte A:
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
| Am7 G | C | Dm | E7 |
| Am . G F | E7 E7/G# | Am . G F | E7 E7/G# |
| Am . G F | E7 E7/G# | Am . G F | E7 E7/G# |
| Am |` },
  { t: "Oye cómo va", a: "Tito Puente", g: "Salsa y son", txt: `
Tempo: 120 · Compás: 4/4 · Estilo: chachachá
Tono: Am
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Am7 | D9 | Am7 | D9 |
Intro:
| Am7 | D9 | Am7 | D9 |
| Am7 | D9 | Am7 | D9 |
| Am7 | D9 | Am7 | D9 |
| Am | Am . D Am/E | Am | Am Am/E |
Parte A:
| Am7 | D9 | Am7 | D9 |
Parte A:
| Am7 | D9 | Am7 | D9 |
| Am | Am . D Am/E |
Parte B:
| Am7 | D9 | Am7 | D9 |
Parte B:
| Am7 | D9 | Am7 | D9 |
| Am7 | D9 | Am7 | D9 |
| Am7 | D9 | Am7 | D9 |
| Am7 | D9 | Am7 | D9 |
| Am7 | D9 | Am7 | D9 |
| Am | Am . D Am/E |
Parte A:
| Am7 | D9 | Am7 | D9 |
Parte A:
| Am7 | D9 | Am7 | D9 |
| E7 | % | E7 | % |
Parte C:
| Am | D9 | Am7 | D9 |
Parte C:
| Am | D9 | Am7 | D9 |
| Am | Am . D Am/E | Am | Am Am/E |
| Am |` },
  { t: "Chan Chan", a: "Compay Segundo", g: "Salsa y son", txt: `
Tempo: 80 · Compás: 4/4 · Estilo: son
Tono: Dm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
| Dm7 F | Gm A7 | Dm7 F | Gm A7 |` },
  { t: "El cuarto de Tula", a: "Sergio González Siaba", g: "Salsa y son", txt: `
Tempo: 190 · Compás: 4/4 · Estilo: son
Tono: Am
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Am | E7 | % | Am |
Intro:
| Am | E7 | % | Am |
| A7 | Dm | E7 | Am |
| A7 | Dm | E7 | Am |
Parte A:
| Am | G | F | E7 |
| Am | G | F | E7 |
Parte A:
| Am | G | F | E7 |
| Am | G | F | E7 |
Parte B:
| G | C | G | C |
| E7 | Am | E7 | Am |
Parte C:
| Am | E7 | % | Am |
Parte C:
| Am | E7 | % | Am |
| Am |
Intro:
| Am | E7 | % | Am |
| A7 | Dm | E7 | Am |
Parte A:
| Am | G | F | E7 |
| Am | G | F | E7 |
Parte B:
| G | C | G | C |
| E7 | Am | E7 | Am |` },
  { t: "Lágrimas negras", a: "Miguel Matamoros", g: "Salsa y son", txt: `
Tempo: 100 · Compás: 4/4 · Estilo: bolero
Tono: Bm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Bm | % | B7 | Em |
| % | F#7 | % | Bm |
Parte A:
| Bm Bm/C# | D Ebdim7 | Em Em/F# | G Abdim7 |
| A7sus4 | A7 | D | F#7 |
| Bm | % | Em | F#7 |
| Bm | % | C#7(b9) | F#7 |
| Bm | C#m7b5 F#7 |
Parte B:
| Bm Bm/C# | D Ebdim7 | Em Em/F# | G Abdim7 |
| A7sus4 | A7 | D | % |
| C#7 | % | F#7 | Em |
| Bm | % | C#7 | F#7 |
| Bm |
Parte C:
| Bm | % | C#7 | F#7 |
| Em | Bm | F#7 | Bm |
Parte C:
| Bm | % | C#7 | F#7 |
| Em | Bm | F#7 | Bm |` },
  { t: "Moliendo café", a: "Hugo Blanco", g: "Salsa y son", txt: `
Tempo: 112 · Compás: 4/4 · Estilo: son
Tono: Bm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Bm A | G F#7 | Bm A | G F#7 |
Intro:
| Bm A | G F#7 | Bm | % |
Parte A:
| Bm | % | Bm | Bm |
| Bm7 | F#m7b5 B7(b9) | Em7 | % |
| Em7 | C#m7b5 F#7(b9) | Bm7 | % |
| G9 | F#7(b9) | Bm7 | % |
Parte B:
| Em7 | A7 | D | Bm7 |
| Em7 | A7 | Dmaj7 | % |
| G9 | % | F#7(b9) | % |
Parte A:
| Bm | % | Bm | Bm |
| Bm7 | F#m7b5 B7(b9) | Em7 | % |
| Em7 | C#m7b5 F#7(b9) | Bm7 | % |
| G9 | F#7(b9) | Bm7 | % |
| Bm A | G F#7 | Bm A | G F#7 |
| Bm A | G F#7 | Bm A | G F#7 |
| Bm7 |` },
  // ---------------- Boleros ----------------
  { t: "Cómo fue", a: "Luis Miguel (Ernesto Duarte)", g: "Boleros", txt: `
Tempo: 84 · Compás: 4/4 · Estilo: bolero
Tono: D
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Dmaj7 | G13 | Dmaj7 | G13 |
| F#m7 B7(b9) | Em9 A13 |
Parte A:
| Dmaj7 | Am7 D7(b9) | Gmaj7 | Gm7 C9 |
| F#m7 B7(b9) | Em9 A13 | F#m7 B7(b9) | Em9 A7(#5) |
| Dmaj7 | Am7 D7(b9) | Gmaj7 | Gm7 C9 |
| F#m7 B7(b9) | Em9 A9 | Dmaj7 | Am7 D7 |
Parte B:
| Gmaj7 | A/G | F#m7 | Am7 D7 |
| Gmaj7 | Abm7b5 C#7(#9) | F#maj7 | Em7 A9 |
Parte A:
| Dmaj7 | Am7 D7 | Gmaj7 | Gm7 C9 |
| F#m7 B7(b9) | Em9 A9 | Dmaj7 | Em A7 |
Parte A:
| Dmaj7 | Am7 D7(b9) | Gmaj7 | Gm7 C9 |
| F#m7 B7(b9) | Em9 A13 | F#m7 B7(b9) | Em9 A7(#5) |
| Dmaj7 | Am7 D7(b9) | Gmaj7 | Gm7 C9 |
| F#m7 B7(b9) | Em9 A9 | Dmaj7 | Am7 D7 |
Parte B:
| Gmaj7 | A/G | F#m7 | Am7 D7 |
| Gmaj7 | Abm7b5 C#7(#9) | F#maj7 | Em7 A9 |
Parte A:
| Dmaj7 | Am7 D7 | Gmaj7 | Gm7 C9 |
| F#m7 B7(b9) | Em9 A9 | Dmaj7 | Bb C |
| Dmaj7 | Dmaj7 |` },
  { t: "Contigo aprendí", a: "Armando Manzanero", g: "Boleros", txt: `
Tempo: 80 · Compás: 4/4 · Estilo: bolero
Tono: A
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Amaj7 | % | G#m11 | C#7 C#7(b9) |
| F#m7 | % | Em7 | A7 A7(b13) |
Parte B:
| Dmaj7 | D/E | C#m7 | C#m7b5/G F#7(b13) |
| Bm7 | F#m7 B7 | Bm7 | E7 E7(b9) |
Parte A:
| Amaj7 | % | G#m11 | C#7 C#7(b9) |
| F#m7 | % | Em7 | A7 A7(b13) |
Parte B:
| Dmaj7 | D/E | C#m7 | C#m7b5/G F#7(b13) |
| Bm7 | E7 E/D | C#m7b5 | F#7 |
| Bm7 | E7 Dm/E | A6 | % |` },
  { t: "Somos novios", a: "Armando Manzanero", g: "Boleros", txt: `
Tempo: 76 · Compás: 4/4 · Estilo: bolero
Tono: G
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| G6 | % | F#m7b5 | B7 |
| Em7 | Gmaj7 | Bm7b5 | E7(b9) |
Parte B:
| Am7 | Cm | Bm7 | E7(b9) |
| Am7 | A13 | D9 | D7 |
Parte A:
| G6 | % | F#m7b5 | B7 |
| Em7 | Gmaj7 | Bm7b5 | E7(b9) |
Parte B:
| Am7 | Cm | Bm7 | E7(b9) |
| Am7 | D9 | G6 | % |` },
  { t: "Dos gardenias", a: "Isolina Carrillo", g: "Boleros", txt: `
Tempo: 80 · Compás: 4/4 · Estilo: bolero
Tono: Em
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Em Em/G | C7 B7 | Em B7 | Em |
Parte A:
| Em | Em B7 | Em | Em . Em/G Em |
| C B7 . . | B7 | F#m7b5 | B7 |
| Em | C7 B7 | Em | Bm7b5 E7 |
| Am | Am . Am/C Am/C# | Em Em/G | C7 B7 |
| Em B7 | Em |
Parte B:
| Em | % | F#7 | % |
| Am | B7 | Em | C7 B7 |
Parte C:
| Em | Bm7b5 E7 | Am | % |
| Em | C7 B7 | Em B7 | Em |
Parte C:
| Em | Bm7b5 E7 | Am | % |
| Em | C7 B7 | Em B7 | Em |
Parte B:
| Em | % | F#7 | % |
| Am | B7 | Em | C7 B7 |
Parte C:
| Em | Bm7b5 E7 | Am | % |
| Em | C7 B7 | Em E7 | Am Am/F# |
| Em/G Em | C B7 | Em Em/D | F#m7b5 B7 |
| Em | % |` },
  { t: "Quizás, quizás, quizás", a: "Osvaldo Farrés", g: "Boleros", txt: `
Tempo: 110 · Compás: 4/4 · Estilo: chachachá
Tono: Gm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Gm | Cm D7 | Gm | Cm D7 |
| Gm | Am7b5 D7 | Gm | Am7b5 D7 |
Parte A:
| Gm | Cm D7 | Gm | Cm D7 |
| Gm | Am7b5 D7 | Gm | % |
Parte B:
| Am7 D7 | % | G | G . Bm7 Bb7 |
| Am7 D7 | % | G | Am7b5 D7 |
Parte A:
| Gm | Cm D7 | Gm | Cm D7 |
| Gm | Am7b5 D7 | Gm | % |` },
  { t: "Obsesión", a: "Pedro Flores", g: "Boleros", txt: `
Tempo: 84 · Compás: 4/4 · Estilo: bolero
Tono: Dm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| Dm7 | Em7b5 A7(b9) | Dm7 | Em7b5 A7(b9) |
| Gm7 C7 | Fmaj7 Bbmaj7 | E7(b9) | A7(b9) |
| Dm7 | Em7b5 A7(b9) | Dm7 | Em7b5 A7(b9) |
| Gm7 C7 | Fmaj7 Bbmaj7 | E7(b9) A7(b9) | Dm |
Parte B:
| Gm7 C7 | Fmaj7 | Gm7 C7 | Fmaj7 F#dim7 |
| Gm7 C7 | Fmaj7 | E7(b9) | A7(b9) |
Parte C:
| Dm7 | Em7b5 A7(b9) | Dm7 | Em7b5 A7(b9) |
| Gm7 C7 | Fmaj7 Bbmaj7 | E7(b9) A7(b9) | Dm |` },
  { t: "Motivos", a: "Italo Pizzolante", g: "Boleros", txt: `
Tempo: 80 · Compás: 4/4 · Estilo: bolero
Tono: D
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| D6 Em7 | F#m7 Fdim7 | Em7 B7(b13) | Em7 |
| Em7 | A13 A7(b13) | D6 | Em7 A7 |
Parte B:
| D6 Em7 | F#m7 Fdim7 | Em7 | B7(b13) |
| E9 | % | Gm | A13 A7(b13) |
Parte C:
| D6 Em7 | F#m7 Fdim7 | Em7 B7(b13) | Em7 |
| C#m7b5 | F#7 | Bm . Bm7 Bbm | Am7 D7 |
Parte D:
| G | Gm6 | F#m7 | Fdim7 |
| Em | Gm A7(b13) | D6 | Em A |` },
  // ---------------- Pop latino ----------------
  { t: "Corazón partío", a: "Alejandro Sanz", g: "Pop latino", txt: `
Tempo: 100 · Compás: 4/4 · Estilo: rumba
Tono: F
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| F | Gm7 | C7 | F |
Intro:
| F | Gm7 | C7 | F |
Parte A:
| F Faug | F6 Bm7b5 | Am7 | Gm7 C9 |
| F Faug | F6 Bm7b5 | Am7 | Gm7 C9 |
| Am7 Ebdim D7 . | D7 | Csus4 |
Parte A:
| F Faug | F6 Bm7b5 | Am7 | Gm7 C9 |
| F Faug | F6 Bm7b5 | Am7 | Gm7 C9 |
| Am7 Ebdim D7 . | D7 |
Parte B:
| Gm7 | C7 | Am7 | D7 |
| Gm7 | C7 | Am7 | D7 |
Parte C:
| Gm7 | Gm7 Am7 | D7 | % |
| Csus4 | F | Gm7 | C7 |
| F |` },
  { t: "Mi historia entre tus dedos", a: "Gianluca Grignani", g: "Pop latino", txt: `
Tempo: 72 · Compás: 4/4 · Estilo: balada
Tono: Dm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Dm7 | G7 | Dm7 | G7 |
Parte A:
| Dm7 | G7 | Cmaj7 | Fmaj7 |
Parte A:
| Dm7 | G7 | Cmaj7 | Fmaj7 |
Parte A:
| Dm7 | G7 | Cmaj7 | Fmaj7 |
Parte A:
| Dm7 | G7 | Cmaj7 | Fmaj7 |
| Cmaj7 | Fmaj7 |
Parte A:
| Dm7 | G7 | Cmaj7 | Fmaj7 |
Parte A:
| Dm7 | G7 | Cmaj7 | Fmaj7 |
| Cmaj7 | Fmaj7 |
Parte B:
| Cmaj7 | % | G7 | % |
| Bbmaj7 | Am7 | Fmaj7 | G7 |
Parte B:
| Cmaj7 | % | G7 | % |
| Bbmaj7 | Am7 | Fmaj7 E7 | Am7 |` },
  { t: "Mariposa traicionera", a: "Maná", g: "Pop latino", txt: `
Tempo: 76 · Compás: 4/4 · Estilo: balada
Tono: Fm
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Fm | % | Eb7 | % |
| Db | % | Ab | % |
Parte A:
| Fm | % | Eb7 | % |
| Db | % | Ab | % |
Parte A:
| Fm | % | Eb7 | % |
| Db | % | Ab |
Parte B:
| Db | Eb7 | Ab | Fm |
| Db | Eb7 | C7 |
Parte C:
| F | % | % | C |
| Gm | C | % | F |
Parte D:
| F | % | F7 | Bb |
| % | F | C7 | F |
| Bb | F | C7 | F |` },
  { t: "Abrázame", a: "Julio Iglesias", g: "Pop latino", txt: `
Tempo: 70 · Compás: 4/4 · Estilo: balada
Tono: F#m
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| F#m7 | % | Bm7 | E7 |
| Amaj7 | Dmaj7 C#7 |
Parte A:
| F#m7 | % | Bm7 | E7 |
| Amaj7 | G#m7 C#7 | F#m7 Bbm7 |
Parte B:
| Bm7 | E7 | Amaj7 | Dmaj7 |
| Bm7 | G#m7 C#7 | F#m7 Bbm7 |
Parte B:
| Bm7 | E7 | Amaj7 | Dmaj7 |
| Bm7 | G#m7 C#7 | F#m7 | Dmaj7 C#7 |` },
  { t: "Amar y querer", a: "José José", g: "Pop latino", txt: `
Tempo: 72 · Compás: 4/4 · Estilo: balada
Tono: Em
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Intro:
| Em | Am7 | Em B7 | Em . F#m7b5 B7 |
Parte A:
| Em | Am7 | D7 | Gmaj7 |
| Cmaj7 | F#m7b5 B7 | Em . F#m7b5 B7 |
Parte A:
| Em | Am7 | D7 | Gmaj7 |
| Cmaj7 | F#m7b5 B7 | Em E7 |
Parte B:
| Bm7b5 E7 | Am7 Am7/G | D/F# D7 | G |
| F | Em | F#m7b5 B7 | Em . F#m7b5 B7 |
Parte C:
| Bm7b5 E7 | Am7 Am7/G | D/F# D7 | G |
| F | % | Em | % |
| F#m7b5 B7 | B7 | % | Em |
| Am7 | B7 . F#m7b5 B7 | Em |
Parte A:
| Em | Am7 | D7 | Gmaj7 |
| Cmaj7 | F#m7b5 B7 | Em E7 |
Parte B:
| Bm7b5 E7 | Am7 Am7/G | D/F# D7 | G |
| F | Em | F#m7b5 B7 | Em . F#m7b5 B7 |` },
  { t: "Cuando nadie me ve", a: "Alejandro Sanz", g: "Pop latino", txt: `
Tempo: 80 · Compás: 4/4 · Estilo: balada
Tono: Bm
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Intro, Verso, Pre-estribillo, Estribillo, Verso corto, Intro, Verso, Pre-estribillo, Estribillo, Estribillo, Verso corto
Intro:
| Bm | Em | Bm | Em |
Verso:
| Bm | A | G | D |
| Edim7 | Bm | A G | D |
| Em | F#m7 | Edim7 | Bm |
| A | G | D Em | F#m7 . Asus4 A |
Pre-estribillo:
| Em | F#m7 | Edim7 | % |
| Bm A | G | D | % |
| Em | F#m7 . Asus4 A |
Estribillo:
| G | F#m7 | Em | Edim7 |
| Bm | Am Caug | G | F#m7 Bm |
| Em | A |
Verso corto:
| Bm | A | G | D |
| Edim7 | Bm | A G | Bm |` },
  { t: "Mi soledad y yo", a: "Alejandro Sanz", g: "Pop latino", txt: `
Tempo: 72 · Compás: 4/4 · Estilo: balada
Tono: B
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Intro, Verso, Pre-estribillo, Estribillo, Intro, Verso, Pre-estribillo, Estribillo, Estribillo
Intro:
| G#m G#m7/F# | E B/D# | C#m | D# |
| G#m G#m7/F# | E B/D# | C#m D# | F#sus4 F# |
Verso:
| B | F#/A# | G#m | G#m7/F# |
| E | D#m | E | F#7 |
| B | F#/A# | G#m | G#m7/F# |
| E | D#m | E | F#7 |
Pre-estribillo:
| G#m G#m7/F# | E | B/D# C#m | D# |
| E F# | B F#/A# | E/G# F# | G#7 |
Estribillo:
| E | F# F#/E | D#m | G#sus4 |
| G# | E | F# | G#7 G# |
| E | F# F#/E | D#m | G#sus4 |
| G# | E | F# | G#m |` },
  { t: "Será que no me amas", a: "Luis Miguel", g: "Pop latino", txt: `
Tempo: 112 · Compás: 4/4 · Estilo: rock
Tono: D
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Intro, Verso, Estribillo, Verso, Estribillo, Puente, Estribillo, Verso, Estribillo
Intro:
| D Bm7 | Em7 A | D Bm7 | Em7 A |
| D Bm7 | Em7 A | D Bm7 | Em7 A |
Verso:
| Bm7 | % | D | % |
| G | % | D | % |
| Bm7 | % | D | % |
| G | % | Asus4 | % |
Estribillo:
| D | % | Bbmaj7 | % |
| C | % | D | % |
Puente:
| D | D/A | % | Asus4 |
| D | D/A | % | Asus4 |` },
  { t: "Te necesito", a: "Luis Miguel", g: "Pop latino", txt: `
Tempo: 68 · Compás: 4/4 · Estilo: balada
Tono: Bb
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Verso, Estribillo, Verso, Estribillo, Puente, Estribillo final
Verso:
| Bb | Dm | Cm | F7 |
| Bb | Dm | Cm | F7 |
Estribillo:
| Bb | % | Gm | % |
| Cm | % | F7 | % |
| Bb | % | Gm | % |
| Cm | % | F7 | % |
Puente:
| Dm | Gm | Cm | F7 |
| Dm | Gm | Cm | F7 F#7 |
Estribillo final:
| B | % | G#m | % |
| C#m | % | F#7 | % |
| B | % | G#m | % |
| C#m | % | F#7 | % |
| B | % | G#m | % |
| C#m | % | F#7 | Bmaj7 |` },
  { t: "Ahora te puedes marchar", a: "Luis Miguel", g: "Pop latino", txt: `
Tempo: 128 · Compás: 4/4 · Estilo: rock
Tono: E
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Riff, Estrofa, Estrofa, Riff 2, Puente, Estrofa, Estrofa, Riff 2, Puente, Estrofa, Final
Riff:
| E | C#m | E | C#m |
Estrofa:
| E | C#m | E | C#m |
| F#m B | F#m B | E | C#m |
| F#m E/G# | Bsus4 B | A B | E |
Riff 2:
| E | C | E | C |
Puente:
| C | % | E A | E |
| A B | G# C#m | B | % |
Final:
| F#m E/G# | Bsus4 B | A B | E |` },
  { t: "Culpable o no", a: "Luis Miguel", g: "Pop latino", txt: `
Tempo: 72 · Compás: 4/4 · Estilo: balada
Tono: Am
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Intro, Verso, Estribillo, Intro, Verso, Estribillo final
Intro:
| Am | Dm7 | G | Cmaj7 |
| Fmaj7 | Bm7b5 | Esus4 | E |
Verso:
| Am Am/C | Dm7 Dm7/C | G/B G/A G . | Cmaj7 . Bm7b5 E |
| Am Am/C | Dm7 Dm7/C | Bm7b5 | E7 |
| Am Am/C | Dm7 Dm7/C | G/B G/A G . | Cmaj7 . Bm7b5 E |
| Am Am/C | Dm7 Dm7/C | Bm7b5 | E7 |
Estribillo:
| Am | Dm7 | G7 | Cmaj7 |
| Fmaj7 | Bm7b5 E7 | Am | % |
| Am | Dm7 | G7 | Cmaj7 |
| Fmaj7 | Bb E7 | Am | % |
Estribillo final:
| Bbm | Ebm7 | Ab7 | Dbmaj7 |
| Gbmaj7 | Cm7b5 F7 | Bbm | % |
| Bbm | Ebm7 | Ab7 | Dbmaj7 |
| Gbmaj7 | B F7 | Bbm | % |` },
  // ---------------- Rock nacional ----------------
  { t: "Canción para mi muerte", a: "Sui Generis (Charly García)", g: "Rock nacional", txt: `
Tempo: 76 · Compás: 4/4 · Estilo: balada
Tono: G
Fuente: iReal Pro (cifrados de la comunidad), compás por compás
Parte A:
| G | % | F | % |
| C | % | Dsus4 | D |
Parte A:
| G | % | F | % |
| C | % | Dsus4 | D |
Parte B:
| Bm | Em | Bm | Em |
| Eb | Dsus4 D | G | G . G D/F# |
| Em | % | Am7 | D |
| G | % | G | % |
Parte A:
| G | % | F | % |
| C | % | Dsus4 | D |
Parte B:
| Bm | Em | Bm | Em |
| Eb | Dsus4 D | G | G . G D/F# |
| Em | % | Am7 | D |
| G | % | F | % |
| C | % | Dsus4 | D |
Parte A:
| G | % | F | % |
| C | % | Dsus4 | D |
Parte A:
| G | % | F | % |
| C | % | Dsus4 | D |
Parte B:
| Bm | Em | Bm | Em |
| Eb | Dsus4 D | G | G . G D/F# |
| Em | % | Am7 | D |
| G G/A | G/Bb G/B |
Parte B:
| Bm | Em | Bm | Em |
| Eb | Dsus4 D | G | G . G D/F# |
| Em | % | Am7 | D |
| G | F | Eb | D |
| G |` },
  { t: "El amor después del amor", a: "Fito Páez", g: "Rock nacional", txt: `
Tempo: 96 · Compás: 4/4 · Estilo: rock
Tono: G
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Intro Verso Estribillo Verso Estribillo
Intro:
| G | C/G | G | C/G |
Verso:
| G | C/G | G | C/G |
| G | C/G | G | C/G |
Estribillo:
| A7sus4 A | Dsus4 D | Em7 | A7sus4 A7 |
| C G/B | A7 D7sus4 | G C/G | G C/G |` },
  { t: "Al lado del camino", a: "Fito Páez", g: "Rock nacional", txt: `
Tempo: 80 · Compás: 4/4 · Estilo: rock
Tono: C
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Intro Verso Estribillo Intro Verso Estribillo Intro
Intro:
| C F | C Bdim | C F | C Bdim |
Verso:
| C | % | F | C |
| C | % | F | C C/B |
| Am | Am/G | F | C C/B |
| Am | Am/G | F | C |
Estribillo:
| C | C/B | F/A | Ab |
| C/G | D7/F# | Fm | C/E |
| Eb | D7 | Db | C |` },
  { t: "Trátame suavemente", a: "Soda Stereo (Daniel Melero)", g: "Rock nacional", txt: `
Tempo: 118 · Compás: 4/4 · Estilo: rock
Tono: D
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Intro, Verso, Coro, Verso 2, Coro 2, Interludio, Coro final, Final
Intro:
| G | % | G | % | G | % |
Verso:
| D | F#m | C | Bm A |
| D | F#m | C | Bm A |
| D | F#m | C | Bm A |
| D | F#m | C | Bm A |
Coro:
| G | A | F#m | E |
| G | A | F#m | Bm |
| G | A | C | % |
Verso 2:
| D | F#m | C | Bm A |
| D | F#m | C | Bm A |
Coro 2:
| G | A | F#m | E |
| G | A | F#m | Bm |
| G | A | Bm | C |
Interludio:
| Bm | C | Bm | C |
| Bm | C | Bm | C |
Coro final:
| G | A | F#m | E |
| G | A | F#m | Bm |
| G | A | D | E |
| G | A | D | E |
| G | A | Bm | Em F#m |
Final:
| Bm | Em F#m | Bm | Em F#m | Bm |` },
  { t: "Rasguña las piedras", a: "Sui Generis (Charly García)", g: "Rock nacional", txt: `
Tempo: 84 · Compás: 4/4 · Estilo: balada
Tono: G
Fuente: acordes de lacuerda.net · compases estimados por el largo de cada verso: confirmalos con la grabación
Forma: Verso, Coro, Verso, Coro, Puente, Coro
Verso:
| G | D | Em | Bm |
| C | G | F | D |
Coro:
| C | G | C | Em D |
| C G/B | Am | G D | F C |
| D | % |
Puente:
| Am | C D | Am | C D |
| Am | C D | Am | Dsus4 D |` },
  // ---------------- Folklore ----------------
  { t: "Zamba de mi esperanza", a: "Luis Profili", g: "Folklore", txt: `
Compás: 6/8 · Estilo: zamba
Tono: D
Fuente: acordes de lacuerda.net · forma de zamba: introducción 8, estrofa 12 y estribillo 12 compases
Forma: Intro Estrofa Estribillo Intro Estrofa Estribillo
Intro:
| D | % | A7 | D |
| G | D | A7 | D |
Estrofa:
| D | % | % | A7 |
| E | D | A7 | D |
| G | D | A7 | D |
Estribillo:
| D | A7 | % | D |
| D | % | A7 | D |
| G | D | A7 | D |` },
  { t: "Zamba de la candelaria", a: "Eduardo Falú", g: "Folklore", txt: `
Compás: 6/8 · Estilo: zamba
Tono: A
Fuente: acordes de lacuerda.net · forma de zamba: introducción 8, estrofa 12 y estribillo 12 compases
Forma: Intro Estrofa Estribillo Intro Estrofa Estribillo
Intro:
| G7 | C | B7 | E7 A7 |
| D | A | E7 | A |
Estrofa:
| A E9 | A | F B7 | E7 |
| D | A | E7 | A |
| D | A | E7 | A |
Estribillo:
| G7 | C | B7 | E7 A7 |
| D | A | E7 | A |
| D | A | E7 | A |` },
  { t: "Luna tucumana", a: "Atahualpa Yupanqui", g: "Folklore", txt: `
Compás: 6/8 · Estilo: zamba
Tono: Am
Fuente: acordes de lacuerda.net · forma de zamba: introducción 8, estrofa 12 y estribillo 12 compases
Forma: Intro Estrofa Estribillo Intro Estrofa Estribillo
Intro:
| Dm | Am | E7 | Am |
| Dm | Am | E7 | Am |
Estrofa:
| E7 | Am | E7 | Am A7 |
| Dm | Am | E7 | Am |
| Dm | Am | E7 | Am |
Estribillo:
| G | C | G7 F7 | C A7 |
| Dm | Am | E7 | Am A7 |
| Dm | Am | E7 | Am |` },
  { t: "Zamba para olvidarte", a: "Daniel Toro (Julio Fontana)", g: "Folklore", txt: `
Compás: 6/8 · Estilo: zamba
Tono: Bm
Fuente: acordes de lacuerda.net · forma de zamba: introducción 8, estrofa 12 y estribillo 12 compases
Forma: Intro Estrofa Estribillo Intro Estrofa Estribillo
Intro:
| G | F#7 | Em | F#7 |
| Bm A | Bm A | F#7 | Bm |
Estrofa:
| Bm A | Bm | Bm A | Bm G |
| G | F#m | Em | F#7 |
| G | F#7 | Bm A | Bm |
Estribillo:
| F#7 | G | Em | F#7 |
| G | % | Em | F#7 |
| Bm A | Bm A | F#7 | Bm |` },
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
