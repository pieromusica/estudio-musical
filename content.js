// Contenido del plan de estudio. Separado de la lógica para poder editarlo
// (y a futuro, para que un profesor cargue su propio plan).
// inst: "todos" | "piano" | "guitarra" | "bajo" | "produccion"

const AREAS = [
  { id: "tecnica",     nombre: "Técnica",     emoji: "🖐️" },
  { id: "teoria",      nombre: "Teoría",      emoji: "📘" },
  { id: "oido",        nombre: "Oído",        emoji: "👂" },
  { id: "armonia",     nombre: "Armonía",     emoji: "🎹" },
  { id: "composicion", nombre: "Composición", emoji: "✍️" },
];

const NIVELES = [
  { n: 1, nombre: "Reactivación",   desc: "Volver a poner las manos y la cabeza en marcha sin lastimarse." },
  { n: 2, nombre: "Consolidación",  desc: "Recuperar lo que ya sabías y hacerlo estable." },
  { n: 3, nombre: "Fluidez",        desc: "Tocar y pensar en todas las tonalidades sin trabarse." },
  { n: 4, nombre: "Ampliación",     desc: "Sumar color: tensiones, modos, dominantes secundarios." },
  { n: 5, nombre: "Dominio",        desc: "Rearmonizar, improvisar y escribir con intención." },
  { n: 6, nombre: "Aplicación",     desc: "Proyectos completos y material que podrías enseñar." },
];

// Puntos (bloques completados en el área) para poder subir de nivel
const PUNTOS_POR_NIVEL = 6;

const PLAN = {
  tecnica: {
    1: { objetivos: ["Tocar 5 minutos relajado, sin tensión en hombros ni muñecas", "Escalas mayores de 1 octava a negra = 70"],
      ej: [
        { inst: "piano", t: "Cinco dedos + escala de Do", d: "Ejercicio de 5 dedos (Do-Sol) manos separadas, luego escala de Do 1 octava. Metrónomo 60-70. Foco: muñeca suelta, sonido parejo." },
        { inst: "guitarra", t: "Cromático 1-2-3-4 y escala mayor", d: "Cromático 1-2-3-4 en todas las cuerdas con púa alternada, luego escala mayor posición 1 (forma de Sol). 60-70 bpm, corcheas." },
        { inst: "bajo", t: "Cromático y pulso con los dedos", d: "1-2-3-4 alternando índice y medio. Después negras sobre la tónica 2 minutos, perfectamente a tempo. 70 bpm." },
        { inst: "todos", t: "Pulso interno", d: "Metrónomo a 60, tocá una nota cada pulso. Bajá el volumen del metrónomo y mirá si seguís en tiempo cuando vuelve." },
      ]},
    2: { objetivos: ["Escalas mayores en 6 tonalidades, 2 octavas, a 80", "Arpegios de tríadas limpios"],
      ej: [
        { inst: "piano", t: "Escalas y arpegios manos juntas", d: "Do, Sol, Re, Fa, Sib, La: escala 2 octavas manos juntas + arpegio de la tríada. 80 bpm corcheas." },
        { inst: "guitarra", t: "Sistema CAGED: tríadas", d: "Tríadas mayores y menores en las 5 formas CAGED de una tonalidad. Arpegiá cada forma, después conectalas." },
        { inst: "bajo", t: "Arpegios y octavas", d: "Arpegio 1-3-5-8 mayor y menor en 4 tonalidades. Después líneas de octavas en corcheas con el metrónomo en 2 y 4." },
        { inst: "todos", t: "Subdivisión", d: "Metrónomo a 70. Cambiá cada 4 compases: negras, corcheas, tresillos, semicorcheas. Sin acelerar." },
      ]},
    3: { objetivos: ["Las 12 escalas mayores a 100", "Menores armónica y melódica en 6 tonalidades"],
      ej: [
        { inst: "piano", t: "Ciclo de quintas", d: "Escala 2 octavas por el ciclo de quintas, una tonalidad por día rotando. Agregá contrario (manos en direcciones opuestas)." },
        { inst: "guitarra", t: "3 notas por cuerda", d: "Escala mayor 3 notas por cuerda en las 7 posiciones. Púa económica o alternada a 90-100." },
        { inst: "bajo", t: "Escalas en 2 octavas y ghost notes", d: "Escala mayor 2 octavas con cambio de posición. Groove de 16avos con notas muertas a 85." },
        { inst: "todos", t: "Velocidad controlada", d: "Elegí un pasaje difícil. Tocalo a una velocidad perfecta, subí 4 bpm, repetí hasta el primer error y volvé 8 bpm atrás." },
      ]},
    4: { objetivos: ["Voicings de 4 notas cómodos en todas las tonalidades", "Independencia de manos / ritmo de mano derecha"],
      ej: [
        { inst: "piano", t: "Voicings sin fundamental", d: "Voicings tipo A y B (3-5-7-9 / 7-9-3-5) en ii-V-I por las 12 tonalidades. Mano izquierda sola, después con bajo." },
        { inst: "guitarra", t: "Drop 2 en cuerdas 1-4", d: "Acordes maj7, 7, m7, m7b5 en drop 2 con las 4 inversiones. Conducción de voces en un ii-V-I." },
        { inst: "bajo", t: "Walking básico", d: "Walking de 2 negras por acorde sobre ii-V-I: fundamental, nota de paso cromática. Después 4 negras." },
        { inst: "produccion", t: "Gain staging y escucha crítica", d: "Una sesión: niveles a -18 dBFS por pista, sin plugins. Balance solo con faders y paneo en 15 minutos." },
      ]},
    5: { objetivos: ["Tocar a 120+ con soltura", "Repertorio de 3 piezas exigentes en marcha"],
      ej: [
        { inst: "piano", t: "Estudio técnico", d: "Un estudio (Czerny op. 299/740, Burgmüller o uno moderno) trabajado por secciones de 4 compases." },
        { inst: "guitarra", t: "Legato y sweep", d: "Legato 3 notas por cuerda y sweep de tríadas en 3 cuerdas. Siempre con metrónomo y sin ruido de cuerdas al aire." },
        { inst: "bajo", t: "Slap y fills", d: "Slap básico (pulgar + pop) en octavas, después un fill de 1 compás cada 4 de groove." },
        { inst: "todos", t: "Transcripción tocada", d: "Sacá de oído 8 compases de un solo que te guste y tocalo a la par de la grabación." },
      ]},
    6: { objetivos: ["Tener rutina técnica propia y saber enseñarla"],
      ej: [
        { inst: "todos", t: "Diseñá tu calentamiento", d: "Escribí un calentamiento de 10 minutos para un alumno de nivel 2. Probalo vos mismo y ajustalo." },
        { inst: "todos", t: "Repertorio de presentación", d: "Una pieza lista para grabar: tocala completa 3 veces seguidas sin parar. Grabate la tercera." },
        { inst: "produccion", t: "Grabación propia", d: "Grabá una toma de tu instrumento con buena señal, editala y dejala mezclable." },
      ]},
  },

  teoria: {
    1: { objetivos: ["Nombrar intervalos y armar escalas mayores sin dudar", "Leer en clave de sol y fa (lento)"],
      ej: [
        { inst: "todos", t: "Armaduras", d: "Escribí las armaduras de las 12 tonalidades mayores y su relativa menor. Usá el ciclo de quintas. Cronometrate." },
        { inst: "todos", t: "Intervalos en papel", d: "Sobre 10 notas al azar, escribí 3ª M, 3ª m, 5ª J, 7ª M y 7ª m hacia arriba." },
        { inst: "todos", t: "Lectura lenta", d: "5 minutos de lectura a primera vista muy fácil. Sin parar aunque te equivoques." },
      ]},
    2: { objetivos: ["Construir tríadas y cuatríadas en cualquier nota", "Grados de la escala mayor (I ii iii IV V vi vii°)"],
      ej: [
        { inst: "todos", t: "Acordes por grados", d: "Elegí una tonalidad y escribí las 7 cuatríadas diatónicas. Tocalas en tu instrumento diciendo su función." },
        { inst: "todos", t: "Escalas menores", d: "Natural, armónica y melódica de La, Mi y Re. Marcá qué nota cambia en cada una y por qué." },
        { inst: "todos", t: "Compases y figuras", d: "Escribí 4 compases en 6/8 y 4 en 7/8 con figuras variadas. Palmealos con el metrónomo." },
      ]},
    3: { objetivos: ["Los 7 modos de la mayor, con su color", "Análisis de funciones en una canción"],
      ej: [
        { inst: "todos", t: "Modos por color", d: "Tocá Do jónico, Do dórico, Do frigio… sobre un pedal de Do. Anotá una palabra que describa cada uno." },
        { inst: "todos", t: "Análisis de canción", d: "Elegí una canción que conozcas. Escribí los acordes y debajo el grado y la función (T, SD, D)." },
        { inst: "todos", t: "Lectura rítmica", d: "Lectura de síncopas y ligaduras: 8 compases a 70 bpm, palmeando." },
      ]},
    4: { objetivos: ["Dominantes secundarios e intercambio modal", "Escalas de la menor melódica"],
      ej: [
        { inst: "todos", t: "Dominantes secundarios", d: "En Do mayor, escribí el V7 de cada grado (V7/ii, V7/iii, …). Encontralos en un standard o canción pop." },
        { inst: "todos", t: "Intercambio modal", d: "Listá los acordes que Do mayor puede tomar de Do menor (bVI, bVII, iv, ii°). Probalos en cadencias." },
        { inst: "todos", t: "Modos de la menor melódica", d: "Lidio dominante, alterado y locrio #2: cuándo se usan. Una escala por día." },
      ]},
    5: { objetivos: ["Contrapunto básico a 2 voces", "Forma musical: analizar estructuras completas"],
      ej: [
        { inst: "todos", t: "Contrapunto de primera especie", d: "Sobre un cantus firmus de 8 notas, escribí una voz superior nota contra nota respetando consonancias." },
        { inst: "todos", t: "Análisis de forma", d: "Analizá la forma de un tema completo (AABA, verso-estribillo, rondó). Marcá dónde está la tensión máxima." },
      ]},
    6: { objetivos: ["Explicar cualquier tema de niveles 1-5 a otra persona"],
      ej: [
        { inst: "todos", t: "Armar una clase", d: "Prepará una mini clase de 15 minutos sobre un tema de teoría: explicación, ejemplo y 3 ejercicios." },
        { inst: "todos", t: "Análisis profundo", d: "Analizá una obra o canción compleja: armonía, forma, melodía, orquestación." },
      ]},
  },

  oido: {
    1: { objetivos: ["Reconocer intervalos de 2ª, 3ª, 5ª y 8ª", "Mayor vs menor"], juego: { tipo: "intervalos", set: ["2m","2M","3m","3M","5J","8J"] },
      ej: [
        { inst: "todos", t: "Juego de intervalos", d: "Usá la pestaña Oído en el nivel actual. Meta: 20 respuestas con 80% de acierto." },
        { inst: "todos", t: "Cantar la escala", d: "Tocá una nota y cantá la escala mayor desde ahí con números (1-2-3…). Verificá con el instrumento." },
      ]},
    2: { objetivos: ["Todos los intervalos simples", "Tríadas mayor, menor, aumentada, disminuida"], juego: { tipo: "intervalos", set: ["2m","2M","3m","3M","4J","TT","5J","6m","6M","7m","7M","8J"] },
      ej: [
        { inst: "todos", t: "Intervalos completos", d: "Pestaña Oído: los 12 intervalos. Asociá cada uno a una canción de referencia." },
        { inst: "todos", t: "Melodías cortas de oído", d: "Sacá de oído una melodía infantil o un jingle en tu instrumento, en dos tonalidades." },
      ]},
    3: { objetivos: ["Calidad de cuatríadas", "Bajo de progresiones I-IV-V-vi"], juego: { tipo: "acordes", set: ["M","m","aum","dim","maj7","7","m7"] },
      ej: [
        { inst: "todos", t: "Juego de acordes", d: "Pestaña Oído: tríadas y cuatríadas. Escuchá primero el color general, después la séptima." },
        { inst: "bajo", t: "Sacar líneas de bajo", d: "Elegí una canción pop y sacá la línea de bajo del estribillo." },
        { inst: "todos", t: "Dictado de bajo", d: "Escuchá una canción y escribí sólo las fundamentales del estribillo como grados." },
      ]},
    4: { objetivos: ["Modos por el oído", "Cuatríadas completas incluyendo m7b5 y dim7"], juego: { tipo: "acordes", set: ["maj7","7","m7","m7b5","dim7","mMaj7","7sus4"] },
      ej: [
        { inst: "todos", t: "Juego de acordes avanzados", d: "Pestaña Oído: cuatríadas completas." },
        { inst: "todos", t: "Identificá el modo", d: "Juego de escalas en la pestaña Oído o tocá un modo sobre pedal y adiviná sin mirar (con alguien o grabándote)." },
      ]},
    5: { objetivos: ["Reconocer escalas y modos", "Transcribir progresiones de 4 acordes"], juego: { tipo: "escalas", set: ["mayor","menor","dorico","frigio","lidio","mixolidio","menor armonica"] },
      ej: [
        { inst: "todos", t: "Juego de escalas", d: "Pestaña Oído: escalas y modos." },
        { inst: "todos", t: "Transcripción armónica", d: "Transcribí la progresión de una canción con al menos un acorde fuera de la tonalidad." },
      ]},
    6: { objetivos: ["Transcribir con fluidez y enseñar a escuchar"], juego: { tipo: "progresiones", set: ["I-IV-V-I","I-vi-IV-V","ii-V-I","I-V-vi-IV","vi-IV-I-V","I-bVII-IV-I"] },
      ej: [
        { inst: "todos", t: "Juego de progresiones", d: "Pestaña Oído: progresiones comunes." },
        { inst: "todos", t: "Transcripción completa", d: "Melodía + acordes de una canción entera, escrita en partitura o cifrado." },
      ]},
  },

  armonia: {
    1: { objetivos: ["Tocar I-IV-V-I en 4 tonalidades", "Tríadas en estado fundamental e inversiones"],
      ej: [
        { inst: "piano", t: "Cadencia con inversiones", d: "I-IV-I-V-I con conducción de voces (inversiones cercanas) en Do, Sol, Fa, Re. Mano izquierda toca el bajo." },
        { inst: "guitarra", t: "Acordes abiertos y con cejilla", d: "I-IV-V-I en Sol, Do, Re, La con acordes abiertos; después las mismas con cejilla en forma de Mi y La." },
        { inst: "bajo", t: "Raíz, quinta y aproximación", d: "Sobre I-IV-V-I tocá raíz-quinta, y antes de cada cambio una nota de aproximación por semitono." },
      ]},
    2: { objetivos: ["Progresiones diatónicas con cuatríadas", "ii-V-I mayor en 6 tonalidades"],
      ej: [
        { inst: "piano", t: "ii-V-I con séptimas", d: "Dm7-G7-Cmaj7 con guía de 3as y 7as en la mano izquierda. Ciclo: Do, Fa, Sib, Mib, Lab, Reb." },
        { inst: "guitarra", t: "Shell voicings", d: "ii-V-I con voicings de 3 notas (raíz-3-7) en 6ª y 5ª cuerda." },
        { inst: "bajo", t: "Arpegios sobre ii-V-I", d: "Arpegio de cuatríada sobre cada acorde del ii-V-I, conectando por la nota más cercana." },
        { inst: "todos", t: "Armonizar una melodía", d: "Armonizá una melodía sencilla sólo con I, IV, V y vi. Probá dos versiones." },
      ]},
    3: { objetivos: ["ii-V-I mayor y menor en 12 tonalidades", "Dominantes secundarios tocados"],
      ej: [
        { inst: "todos", t: "ii-V-I menor", d: "Bm7b5-E7-Am en 6 tonalidades. Escuchá la diferencia con el mayor." },
        { inst: "todos", t: "Cadena de dominantes", d: "E7-A7-D7-G7-C: tocala con conducción de voces mínima." },
        { inst: "todos", t: "Progresiones pop", d: "I-V-vi-IV y vi-IV-I-V en 6 tonalidades, con ritmo y variación de voicings." },
      ]},
    4: { objetivos: ["Tensiones (9, 11, 13) y alteraciones", "Sustitución tritonal"],
      ej: [
        { inst: "piano", t: "Voicings con tensiones", d: "Cmaj9, Dm11, G13, G7b9 en mano izquierda; mano derecha improvisa con la escala." },
        { inst: "guitarra", t: "Acordes con tensiones", d: "Am9, D13, Gmaj9, y G7#9 en posiciones cercanas. Aplicalos a un ii-V-I." },
        { inst: "todos", t: "Sustituto tritonal", d: "Reemplazá el V7 por bII7 en un ii-V-I (Dm7-Db7-Cmaj7). Escribí 3 progresiones propias que lo usen." },
      ]},
    5: { objetivos: ["Rearmonizar una melodía de 3 formas distintas"],
      ej: [
        { inst: "todos", t: "Rearmonización", d: "Tomá una canción conocida y rearmonizá el estribillo: 1) intercambio modal, 2) dominantes secundarios, 3) cromatismo en el bajo." },
        { inst: "todos", t: "Armonía modal", d: "Componé un vamp de 4 compases en dórico y otro en lidio que no suene a tonal." },
      ]},
    6: { objetivos: ["Arreglar un tema completo"],
      ej: [
        { inst: "todos", t: "Arreglo", d: "Hacé un arreglo completo de una canción para tu instrumento solo: intro, voicings, puente reharmonizado." },
        { inst: "produccion", t: "Arreglo en DAW", d: "Arreglá la armonía para 3 instrumentos virtuales (pad, bajo, keys) sin que choquen en registro." },
      ]},
  },

  composicion: {
    1: { objetivos: ["Escribir un boceto cada semana, aunque sea corto", "Melodías de 4 compases"],
      ej: [
        { inst: "todos", t: "Motivo de 4 compases", d: "Creá un motivo de 4 compases sobre I-IV-V-I. Guardalo en Bocetos aunque no te convenza." },
        { inst: "todos", t: "Improvisación libre grabada", d: "3 minutos improvisando sobre una sola tonalidad. Grabalo y anotá en Bocetos el mejor momento." },
      ]},
    2: { objetivos: ["Pregunta-respuesta (8 compases)", "Variar un motivo"],
      ej: [
        { inst: "todos", t: "Pregunta y respuesta", d: "Frase de 4 compases que termine en V (pregunta) + 4 que terminen en I (respuesta)." },
        { inst: "todos", t: "Variaciones de un motivo", d: "Tomá un motivo y escribí 4 variaciones: ritmo, inversión, transposición, aumentación." },
      ]},
    3: { objetivos: ["Forma de canción completa (verso-estribillo)", "Melodía con contorno y clímax"],
      ej: [
        { inst: "todos", t: "Verso y estribillo", d: "Escribí un verso y un estribillo que contrasten en registro, ritmo o armonía." },
        { inst: "todos", t: "Componer con restricción", d: "Una pieza de 16 compases usando sólo 3 acordes y una sola figura rítmica principal." },
        { inst: "produccion", t: "Loop a canción", d: "Hacé un loop de 8 compases en el DAW y convertilo en estructura intro-A-B-A-outro." },
      ]},
    4: { objetivos: ["Usar color armónico con intención", "Bajo y melodía en contrapunto"],
      ej: [
        { inst: "todos", t: "Componer con intercambio modal", d: "Una sección que use bVI o iv para cambiar el clima. Anotá qué querías expresar." },
        { inst: "bajo", t: "Melodía desde el bajo", d: "Componé primero la línea de bajo y después una melodía que la complemente." },
        { inst: "todos", t: "Modulación", d: "Escribí una pieza corta que module a la relativa o a la dominante y vuelva." },
      ]},
    5: { objetivos: ["Terminar piezas completas", "Desarrollo temático"],
      ej: [
        { inst: "todos", t: "Pieza completa", d: "Terminá una pieza de 2-3 minutos. Fecha límite de 2 semanas. Terminada > perfecta." },
        { inst: "produccion", t: "Producción completa", d: "Llevá un boceto a demo producida: arreglo, mezcla básica y exportación." },
      ]},
    6: { objetivos: ["Proyecto: EP, repertorio o material didáctico propio"],
      ej: [
        { inst: "todos", t: "Proyecto de 3 piezas", d: "Tres piezas con una identidad común. Planificalo en Bocetos." },
        { inst: "todos", t: "Material para alumnos", d: "Componé 3 estudios cortos que enseñen algo concreto (un ritmo, un voicing, un modo)." },
      ]},
  },
};

// Pistas de referencia para intervalos (canciones conocidas en español/inglés)
const REF_INTERVALOS = {
  "2m": "Tiburón", "2M": "Cumpleaños feliz (Fe-liz)", "3m": "Greensleeves", "3M": "Oh when the saints",
  "4J": "Marcha nupcial", "TT": "Los Simpsons", "5J": "Star Wars", "6m": "The Entertainer (salto)",
  "6M": "My Way (And now)", "7m": "Star Trek (tema original)", "7M": "Take on me (estribillo)", "8J": "Somewhere over the rainbow",
};
