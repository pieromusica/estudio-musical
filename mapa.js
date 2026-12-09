// =====================================================================
//  MAPA MENTAL: toda la teoría de la app en un árbol (rama → tema), con
//  qué es, cómo aplicarlo, un ejemplo para escuchar, los capítulos de los
//  libros donde se explica y la sección de la app donde se practica.
//  Texto propio. Ejemplos en el formato de libros-datos.js (reproducirEjemplo).
// =====================================================================
const MAPA = [
{ id: "fund", t: "Fundamentos", area: "teoria", d: "El material con el que se construye todo lo demás: intervalos, escalas, modos y acordes.", hojas: [
  { id: "intervalos", t: "Intervalos y consonancia", caps: ["ci-01", "pi-01"], ir: [["oido", "Oído"]],
    que: "La distancia entre dos notas. Van de más relajados (octava, 5ª, 4ª) a más tensos (7ª mayor, 2ª menor, tritono). La tensión es la materia prima de la armonía.",
    aplicar: "Antes de elegir un acorde, pensá cuánta tensión querés. En el piano tocá el mismo intervalo en distintos registros: abajo suena más áspero. En guitarra, una 5ª (power chord) es neutra; sumale una 2ª y aparece la fricción.",
    oir: { i: ["8J", "5J", "4J", "3M", "6m", "7m", "TT", "2m"] } },
  { id: "escalas", t: "Escala mayor y menores", caps: ["ci-01", "ci-02", "pi-01", "pi-04"], ir: [["oido", "Oído"]],
    que: "La mayor da el sistema tonal básico. Las menores (natural, armónica y melódica) suman colores: la armónica trae la sensible y un salto de 2ª aumentada muy expresivo.",
    aplicar: "Para un tema en menor, usá la natural en la melodía y la armónica cuando vas al V (Mi7 en La menor). Practicá las tres en piano a dos manos y en guitarra en una posición fija.",
    oir: { esc: "menor armonica", raiz: 57 } },
  { id: "modos", t: "Modos", caps: ["ci-06", "pi-05", "bk-01"], ir: [["oido", "Oído"]],
    que: "Las siete rotaciones de la escala mayor. Cada uno tiene una nota característica: la 6ª mayor del dórico, la 2ª menor del frigio, la 4ª aumentada del lidio, la 7ª menor del mixolidio.",
    aplicar: "Para que un modo se escuche, dejá un pedal de la tónica y subrayá la nota característica. Ej: dórico en Re con Dm7–G7 alternados (el Si de G7 es la 6ª mayor).",
    oir: { esc: "dorico", raiz: 62 } },
  { id: "acordes", t: "Tríadas y cuatríadas", caps: ["ci-02", "pi-02", "pi-15", "gr-05"], ir: [["acordes", "Acordes"]],
    que: "Superponiendo terceras salen las tríadas (mayor, menor, disminuida, aumentada) y las cuatríadas (maj7, 7, m7, m7b5, dim7). Cada tipo tiene un peso emocional y una función típica.",
    aplicar: "Armá los siete acordes de una tonalidad en cuatríadas y tocalos en orden. En guitarra usá formas con bajo en 6ª y 5ª cuerda; en piano, la mano izquierda con fundamental y 7ª, la derecha con 3ª y 5ª.",
    oir: { p: "C Cm Cdim Cmaj7 C7 Cm7 Cm7b5", pulsos: 2, bpm: 90 } },
  { id: "notacion", t: "Lectura y notación", caps: ["vg-1", "vg-2"], ir: [["partituras", "Partituras"]],
    que: "La partitura es un mapa aproximado: fija alturas y duraciones, pero el fraseo, la articulación y el pulso real los pone el intérprete.",
    aplicar: "Leé de a frases y no de a notas: buscá primero dónde respira cada frase y dónde está su punto más alto.",
    oir: null },
]},
{ id: "arm", t: "Armonía funcional", area: "armonia", d: "Cómo se ordenan los acordes para crear reposo, movimiento y tensión dentro de una tonalidad.", hojas: [
  { id: "funciones", t: "Grados y funciones", caps: ["ci-01", "pi-03", "pi-05", "ro-05", "ro-07", "gr-04"], ir: [["acordes", "Acordes"], ["bocetos", "Bocetos"]],
    que: "Cada grado cumple una función: tónica (I, vi, iii) es reposo, subdominante (IV, ii) es salida, dominante (V, vii°) es tensión que pide volver.",
    aplicar: "Escribí cualquier progresión pensando T → S → D → T y después cambiá cada acorde por otro de la misma función. C F G C se vuelve Am Dm G7 C sin perder el sentido.",
    oir: { p: "C F G7 C Am Dm G7 C", pulsos: 2, bpm: 96 } },
  { id: "cadencias", t: "Cadencias", caps: ["ci-04", "pi-11", "ro-06"], ir: [["bocetos", "Bocetos"]],
    que: "Los finales de frase: auténtica (V–I, cierra), plagal (IV–I, amén), rota (V–vi, engaña) y semicadencia (termina en V, deja abierto).",
    aplicar: "Usá semicadencia al final de la primera frase y auténtica al final de la segunda: es la pregunta y respuesta básica. La rota sirve para estirar una canción antes del final.",
    oir: { p: "Dm G7 C Dm G7 Am F C", pulsos: 2, bpm: 92 } },
  { id: "inversiones", t: "Inversiones y bajo", caps: ["pi-06", "pi-10", "gr-08"], ir: [["acordes", "Acordes"]],
    que: "Cambiar la nota del bajo cambia el peso del acorde. La primera inversión aliviana; la segunda (6/4) suena inestable y se usa de paso o antes de la cadencia.",
    aplicar: "Hacé que el bajo camine por grado conjunto: C – G/B – Am – Am/G – F. En guitarra, usá acordes con barra (C/E, G/B) para que el bajo cante.",
    oir: { p: "C G/B Am Am/G F C/E Dm G", pulsos: 2, bpm: 88 } },
  { id: "conduccion", t: "Conducción de voces", caps: ["ci-03", "pi-03", "bk-05", "bk-11", "gr-05", "gr-07"], ir: [["partituras", "Partituras"]],
    que: "Pasar de un acorde a otro moviendo cada voz lo menos posible y manteniendo las notas comunes. Así los acordes se escuchan como líneas y no como bloques.",
    aplicar: "En el piano, dejá fija la mano izquierda y en la derecha buscá la inversión más cercana del acorde siguiente. Probá I–vi–IV–V moviendo como máximo un tono por voz.",
    oir: { n: "[C3 E4 G4 C5]:2 [A2 E4 A4 C5]:2 [F2 F4 A4 C5]:2 [G2 D4 G4 B4]:2 [C3 E4 G4 C5]:3", bpm: 80 } },
  { id: "formulas", t: "Fórmulas armónicas", caps: ["gr-04", "gr-09", "gr-10", "gr-11", "gr-12"], ir: [["bocetos", "Bocetos"]],
    que: "Progresiones cortas que se usan una y otra vez (I vi ii V, iii vi ii V, I iii IV V, el ciclo de cuartas). Son los ladrillos de canciones y obras; los temas largos combinan varias.",
    aplicar: "Aprendé cada fórmula con grados y llevala a todas las tonalidades. Para un final o una intro, encadená dos fórmulas cortas y hacé que la nota de arriba arme una melodía.",
    oir: { p: "Cmaj7 Am7 Dm7 G7 Em7 A7b9 Dm9 G13 Cmaj9", pulsos: 2, bpm: 96 } },
  { id: "voicings", t: "Voicings y escalas de acordes", caps: ["gr-05", "gr-06", "gr-07", "gr-03"], ir: [["acordes", "Acordes"]],
    que: "Un voicing es la manera de repartir las notas del acorde. En una escala de acordes cada voz sube a la nota siguiente de la escala y salen todos los acordes de la tonalidad con la misma disposición.",
    aplicar: "En guitarra, armá la escala de séptimas drop 2 en las cuerdas 4-3-2-1 y pasala a 5-4-3-2 (transferencia de cuerdas). Después decorala: retardos y una voz que se mueve mientras las otras quedan.",
    oir: { p: "Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7b5 Cmaj7", pulsos: 1, bpm: 100 } },
  { id: "ritmoarm", t: "Ritmo armónico", caps: ["pi-12", "pi-13"], ir: [["bocetos", "Bocetos"]],
    que: "Cada cuánto cambian los acordes. Acelerar el cambio de acordes antes de la cadencia genera empuje; frenarlo da calma.",
    aplicar: "Hacé 6 compases con un acorde cada dos compases y en los últimos dos, dos acordes por compás. Escuchá cómo la frase se apura hacia el final.",
    oir: { p: "C C F F C C Dm G7 C", pulsos: 2, bpm: 110 } },
]},
{ id: "color", t: "Color y cromatismo", area: "armonia", d: "Acordes que salen de la tonalidad para sumar color, tensión o sorpresa sin perder el centro.", hojas: [
  { id: "secundarias", t: "Dominantes secundarias", caps: ["pi-16", "pi-17", "ci-04", "bk-08", "gr-12", "gr-13", "gr-14"], ir: [["bocetos", "Bocetos"]],
    que: "El V de otro grado (V/vi, V/ii, V/V). Por un momento ese grado se vuelve tónica y la progresión gana dirección.",
    aplicar: "Antes de cualquier acorde menor de tu progresión, agregá su dominante: C Am Dm G → C E7 Am A7 Dm G7. En guitarra son formas abiertas cómodas.",
    oir: { p: "C E7 Am A7 Dm G7 C", pulsos: 2, bpm: 96 } },
  { id: "prestamo", t: "Préstamo modal", caps: ["pi-14", "ci-04"], ir: [["bocetos", "Bocetos"]],
    que: "Tomar acordes del modo paralelo: en Do mayor, Fm, Ab, Bb o Eb salen de Do menor. Aportan melancolía o épica sin cambiar de tonalidad.",
    aplicar: "Cambiá el IV por iv al final de una frase (F → Fm → C) o subí con bVI–bVII–I (Ab Bb C) para un estribillo grande.",
    oir: { p: "C F Fm C Ab Bb C", pulsos: 2, bpm: 90 } },
  { id: "disminuidos", t: "Disminuidos y napolitana", caps: ["pi-21", "pi-26"], ir: [["acordes", "Acordes"]],
    que: "El dim7 funciona como dominante sin fundamental y conecta acordes por semitono. La sexta napolitana (bII) es un subdominante dramático, muy de la música clásica y el tango.",
    aplicar: "Pasá de C a Dm por C#dim7: el bajo sube cromático. Para un final intenso en menor, probá Bb/D – E7 – Am en La menor.",
    oir: { p: "C C#dim7 Dm G7 Am Bb/D E7 Am", pulsos: 2, bpm: 84 } },
  { id: "cromaticos", t: "Sextas aumentadas", caps: ["pi-27", "pi-28", "pi-32"], ir: [["acordes", "Acordes"]],
    que: "Acordes que abren por movimiento contrario hacia la dominante (bVI con 6ª aumentada). En la práctica suenan como un séptima sobre bVI.",
    aplicar: "En La menor, tocá F7 → E7 → Am: el bajo baja medio tono y la voz de arriba sube. Funciona también en baladas pop como sustituto del iv.",
    oir: { p: "Am Dm F7 E7 Am", pulsos: 2, bpm: 80 } },
  { id: "extensiones", t: "Novenas, oncenas y trecenas", caps: ["pi-22", "pi-23", "pi-24", "bk-04", "bk-06", "gr-04"], ir: [["acordes", "Acordes"]],
    que: "Notas agregadas arriba de la séptima. No cambian la función: le dan brillo, densidad y el color del jazz o la bossa.",
    aplicar: "En el piano, mano izquierda fundamental + 7ª, derecha 3ª + 9ª (o 13ª). En guitarra, quitá la fundamental y dejá que la toque el bajo.",
    oir: { p: "Dm9 G13 Cmaj9 A7b9 Dm9 G13 Cmaj9", pulsos: 2, bpm: 76 } },
]},
{ id: "mod", t: "Modulación", area: "armonia", d: "Cambiar de centro tonal para renovar la energía de una obra.", hojas: [
  { id: "pivote", t: "Acorde pivote", caps: ["ci-05", "pi-14"], ir: [["bocetos", "Bocetos"]],
    que: "Un acorde que pertenece a las dos tonalidades sirve de puente: Am es vi de Do y ii de Sol.",
    aplicar: "Buscá acordes comunes entre la tonalidad de origen y la de destino, llegá a uno de ellos y seguí con la dominante de la nueva.",
    oir: { p: "C F Am D7 G C D7 G", pulsos: 2, bpm: 96 } },
  { id: "directa", t: "Modulación directa", caps: ["ci-05"], ir: [["bocetos", "Bocetos"]],
    que: "Saltar a la nueva tonalidad sin preparación. Funciona mejor en el comienzo de una sección (el clásico subir un tono en el último estribillo).",
    aplicar: "Repetí el estribillo final medio tono o un tono más arriba. Para suavizarlo, metete con la dominante de la nueva tonalidad en el compás anterior.",
    oir: { p: "C Am F G C Am F A7 D Bm G A D", pulsos: 2, bpm: 104 } },
  { id: "secuencia", t: "Secuencias", caps: ["pi-20", "gr-11"], ir: [["bocetos", "Bocetos"]],
    que: "Repetir un patrón armónico o melódico subiendo o bajando por grados. La de quintas recorre toda la tonalidad y es el esqueleto de muchos standards.",
    aplicar: "Armá un motivo de dos compases sobre Cmaj7–Fmaj7 y transportalo: Bm7b5–E7, Am7–Dm7, G7–Cmaj7. Sirve para puentes.",
    oir: { p: "Cmaj7 Fmaj7 Bm7b5 E7 Am7 Dm7 G7 Cmaj7", pulsos: 2, bpm: 100 } },
]},
{ id: "mel", t: "Melodía y frase", area: "composicion", d: "Cómo se arma una línea que se recuerde y cómo se organiza en frases y períodos.", hojas: [
  { id: "motivo", t: "Motivo y variación", caps: ["ci-15", "pi-07", "ro-10", "ro-09"], ir: [["bocetos", "Bocetos"]],
    que: "Una idea corta (ritmo + contorno) que se repite transformada: transportada, invertida, aumentada, fragmentada. Da unidad sin aburrir.",
    aplicar: "Inventá un motivo de 3 o 4 notas y escribí cuatro versiones: igual, transportada, invertida y con el ritmo cambiado. Ya tenés una frase.",
    oir: { n: "E4:0.5 G4:0.5 C5:1 _:1 F4:0.5 A4:0.5 D5:1 _:1 C5:0.5 A4:0.5 F4:1 _:1 E4:0.5 G4:0.5 C5:2", bpm: 100 } },
  { id: "extranas", t: "Notas extrañas", caps: ["pi-08"], ir: [["partituras", "Partituras"]],
    que: "Notas que no son del acorde: de paso, bordaduras, retardos, apoyaturas. Son las que le dan expresión a la melodía.",
    aplicar: "Tomá una melodía hecha sólo con notas del acorde y agregale una apoyatura en cada tiempo fuerte (la nota de arriba que resuelve bajando).",
    oir: { p: "C G7 C", pulsos: 4, n: "D5:1 C5:1 E4:0.5 F4:0.5 G4:1 F4:1.5 E4:0.5 D4:1 B3:1 D5:1 C5:3", bpm: 84 } },
  { id: "cardinales", t: "Puntos cardinales", caps: ["ci-08"], ir: [["libros", "Libros"]],
    que: "La melodía apoyada en pocas notas estructurales (los puntos cardinales) y el resto como relleno que las conecta.",
    aplicar: "Elegí 4 notas importantes (una por compás) y después uní cada par con notas de paso. El oído recuerda los puntos, no el relleno.",
    oir: null },
  { id: "frase", t: "La frase (Vega)", caps: ["vg-4", "vg-5", "vg-7", "vg-8", "vg-9", "ro-01"], ir: [["libros", "Libros"]],
    que: "Para Vega la frase se organiza por puntos de compresión y reposo, en fórmulas que se reconocen en el folklore y la música popular. Verso y frase forman el período.",
    aplicar: "Cantá una frase de 4 compases que respire al final del segundo (verso) y cierre en el cuarto. Fijate si la frase es perfecta (cierra en tiempo fuerte) o imperfecta.",
    oir: null },
  { id: "armonizar", t: "Armonizar una melodía", caps: ["pi-09", "pi-13"], ir: [["canciones", "Canciones"]],
    que: "Elegir acordes que contengan las notas importantes de la melodía, respetando la función de cada momento de la frase.",
    aplicar: "Marcá la nota de cada tiempo fuerte y buscá los tres acordes de la tonalidad que la contienen. Elegí según hacia dónde va la frase: tónica al principio, dominante antes del final.",
    oir: { p: "C F C G C F G C", pulsos: 2, n: "E4:1 G4:1 F4:1 A4:1 G4:1 E4:1 D4:2 E4:1 C5:1 A4:1 F4:1 D4:1 B3:1 C4:2", bpm: 96 } },
]},
{ id: "cp", t: "Contrapunto y textura", area: "teoria", d: "Varias líneas a la vez y cómo se reparten los roles entre ellas.", hojas: [
  { id: "especies", t: "Contrapunto de especies", caps: ["ci-09"], ir: [["partituras", "Partituras"]],
    que: "Escribir una segunda voz contra una melodía dada, de a una regla por vez: nota contra nota, dos contra una, síncopas, libre.",
    aplicar: "En el piano, la izquierda toca una melodía lenta y la derecha inventa una voz en movimiento contrario, con 3as, 6as y 5as en los tiempos fuertes.",
    oir: { v: [{ n: "C4:2 D4:2 F4:2 E4:2 D4:2 C4:4" }, { n: "C5:2 B4:2 A4:2 G4:2 B4:2 C5:4" }], bpm: 90 } },
  { id: "imitacion", t: "Imitación y canon", caps: ["ci-10", "ci-11"], ir: [["partituras", "Partituras"]],
    que: "Una voz repite la idea de otra un poco después. Es la base de la fuga y una forma fácil de generar densidad con un solo material.",
    aplicar: "Grabá una melodía de dos compases y tocala encima desfasada un compás (o una octava abajo). Ajustá las notas que choquen.",
    oir: { v: [{ n: "C4:1 E4:1 G4:1 E4:1 F4:1 D4:1 C4:2" }, { n: "C4:1 E4:1 G4:1 E4:1 F4:1 D4:1 C4:2", desde: 2, tr: 12 }], bpm: 100 } },
  { id: "textura", t: "Textura y capas", caps: ["pi-18", "ci-14", "ro-11"], ir: [["bocetos", "Bocetos"]],
    que: "Cómo se reparten los roles: melodía, bajo, relleno armónico y ritmo. Monofonía, homofonía o polifonía cambian la sensación aunque los acordes sean los mismos.",
    aplicar: "Arreglá la misma progresión de tres maneras: acordes plaqueados, arpegio con melodía arriba y dos voces independientes. Elegí la que mejor cuente lo que querés.",
    oir: null },
]},
{ id: "ritmo", t: "Ritmo y compás", area: "teoria", d: "El tiempo: pulso, subdivisión, acentos y cómo se agrupan.", hojas: [
  { id: "pulso", t: "Pulso, binario y ternario", caps: ["ci-12", "vg-3"], ir: [["ritmo", "Ritmo"]],
    que: "El pulso es la base; la subdivisión puede ser binaria (en dos) o ternaria (en tres). Cambiar de una a otra transforma el carácter de la misma melodía.",
    aplicar: "Tocá una escala con corcheas parejas y después con swing (ternario). Practicá en Ritmo los niveles de 2/4 y 6/8.",
    oir: { g: "!1 0.5 0.5 1 0.5 0.5 !0.67 0.33 0.67 0.33 0.67 0.33 0.67 0.33", bpm: 90 } },
  { id: "sesquialtera", t: "Polirritmia y sesquiáltera", caps: ["ci-12"], ir: [["ritmo", "Ritmo"]],
    que: "Dos agrupaciones a la vez o alternadas: 3 contra 2, o 6/8 contra 3/4 (sesquiáltera), base de la chacarera y la zamba.",
    aplicar: "Mano izquierda marcando 3 negras, derecha 2 negras con puntillo. En guitarra, rasguido de chacarera alternando acento cada 2 y cada 3 corcheas.",
    oir: { g: "!1 1 1 !1.5 1.5 !1 1 1 !1.5 1.5", bpm: 160 } },
  { id: "aditivo", t: "Compás aditivo", caps: ["ci-13", "bk-09"], ir: [["ritmo", "Ritmo"]],
    que: "Compases que suman grupos desiguales: 7/8 como 2+2+3, 5/4 como 3+2. Dan un andar rengo que engancha.",
    aplicar: "Contá en voz alta 1-2 1-2 1-2-3 y tocá el acorde en cada 1. Después hacé un riff en 7/8 sobre un solo acorde.",
    oir: { g: "!1 1 !1 1 !1 1 1 !1 1 !1 1 !1 1 1", bpm: 220 } },
  { id: "subdivision", t: "Contracción y subdivisión", caps: ["vg-6"], ir: [["ritmo", "Ritmo"]],
    que: "Una misma frase puede comprimirse o subdividirse sin perder su identidad: cambia la densidad, no la idea.",
    aplicar: "Tomá un motivo en negras y reescribilo en corcheas (contracción) y con cada negra partida en dos notas distintas (subdivisión).",
    oir: { n: "C4:1 E4:1 G4:1 C5:1 C4:0.5 E4:0.5 G4:0.5 C5:0.5 C4:0.5 D4:0.5 E4:0.5 F4:0.5 G4:0.5 B4:0.5 C5:1", bpm: 90 } },
]},
{ id: "xx", t: "Siglo XX y sistemas", area: "composicion", d: "Recursos que salen de la tonalidad tradicional para buscar otros colores y formas de organizar.", hojas: [
  { id: "cuartas", t: "Cuartas y clusters", caps: ["ci-07", "pi-31"], ir: [["acordes", "Acordes"]],
    que: "Acordes construidos por cuartas o por notas juntas (clusters). Suenan abiertos, modernos y sin una función tonal clara.",
    aplicar: "En el piano, apilá cuartas desde cualquier nota de la escala (Re-Sol-Do-Fa) y movelas en bloque. En guitarra, las tres cuerdas agudas en el mismo traste ya dan cuartas.",
    oir: { n: "[D4 G4 C5 F5]:2 [E4 A4 D5 G5]:2 [F4 B4 E5 A5]:2 [D4 G4 C5 F5]:3", bpm: 70 } },
  { id: "escalasnuevas", t: "Escalas no tradicionales", caps: ["pi-31", "pi-32"], ir: [["oido", "Oído"]],
    que: "Tonos enteros, octatónica, pentatónicas, escalas sintéticas. Cada una tiene un color fuerte y sirve para salir de lo previsible.",
    aplicar: "Improvisá 8 compases sólo con tonos enteros sobre un pedal grave y escuchá la sensación de flotar.",
    oir: { n: "C4:0.5 D4:0.5 E4:0.5 F#4:0.5 G#4:0.5 A#4:0.5 C5:2", bpm: 100 } },
  { id: "serie", t: "Dodecafonismo y series", caps: ["ci-16"], ir: [["libros", "Libros"]],
    que: "Ordenar las 12 notas en una serie y derivar todo de ella (original, inversión, retrógrado). Evita un centro tonal.",
    aplicar: "Generá una serie con el widget del libro y usá sólo los primeros 4 sonidos como motivo de una pieza tonal: es una forma suave de probar el recurso.",
    oir: null },
  { id: "minimal", t: "Minimalismo y azar controlado", caps: ["ci-17"], ir: [["libros", "Libros"]],
    que: "Patrones cortos repetidos que cambian muy de a poco, o notas elegidas al azar dentro de reglas fijas.",
    aplicar: "Tocá un patrón de 6 corcheas en la derecha durante un minuto y cambiá una sola nota cada 8 repeticiones.",
    oir: { azar: { notas: ["C4", "E4", "G4", "B4", "D5"], seg: 6 } } },
]},
{ id: "emo", t: "Emoción y dimensiones", area: "composicion", d: "Cómo cada decisión musical inyecta una emoción y cómo combinarlas a propósito.", hojas: [
  { id: "dimensiones", t: "Las 14 dimensiones", caps: ["ci-00", "ci-18"], ir: [["libros", "Libros"]],
    que: "Sistema, grados, disonancia, melodía, contrapunto, tempo, compás, ritmo, fraseo, ataque, intensidad, densidad, timbre y nombre: cada una suma o resta a la emoción.",
    aplicar: "Antes de escribir, elegí una emoción y anotá qué vas a hacer en al menos seis dimensiones. Si querés ambigüedad, poné dos en contra.",
    oir: null },
  { id: "grados-emo", t: "Emoción de los grados", caps: ["ci-01"], ir: [["oido", "Oído"]],
    que: "Cada grado tiene un carácter: el I calma, IV y V activos, ii, iii y vi melancólicos, vii° inestable.",
    aplicar: "Para una sección triste en mayor, apoyate en vi y iii; para una luminosa, en IV y V. Escuchá cada grado precedido del I y poné tus palabras.",
    oir: { p: "C Am C Em C F C G", pulsos: 2, bpm: 100 } },
  { id: "formula", t: "Fórmula por capas", caps: ["ci-14", "ro-11", "ro-14"], ir: [["bocetos", "Bocetos"]],
    que: "Una obra como suma de capas: ritmo, armonía, polifonía y melodía. Se pueden diseñar por separado y después unir.",
    aplicar: "Escribí primero el patrón rítmico del acompañamiento, después la progresión, después una línea interna y recién al final la melodía.",
    oir: null },
  { id: "tension", t: "Tensión continua", caps: ["ci-11"], ir: [["libros", "Libros"]],
    que: "Bach resuelve seguido; Wagner posterga la resolución todo lo posible. Son dos estrategias para manejar la expectativa del oyente.",
    aplicar: "Escribí una progresión que evite llegar al I durante 8 compases (encadenando dominantes o cadencias rotas) y resolvé recién al final.",
    oir: { p: "C A7 Dm B7 Em C#7 F#m7b5 B7 Em C D7 G7 C", pulsos: 2, bpm: 92 } },
]},
];
const MP = { sel: null, abiertas: null, sonando: false };
const mpRama = id => MAPA.find(r => r.id === id);
const mpHoja = id => { for (const r of MAPA) { const h = r.hojas.find(x => x.id === id); if (h) return { r, h }; } return null; };
// Estado de estudio de una hoja según los capítulos que la explican
function mpEstado(h) {
  let n = 0;
  h.caps.forEach(id => { const f = cpCap(id); if (f && estLibro(f.l.id).caps[id]?.estudiado) n++; });
  return n === 0 ? "" : n === h.caps.length ? "ok" : "medio";
}

// ---------------- Dibujo del árbol (SVG) ----------------
function mpSVG(ancho) {
  const cv = (mpSVG.cv ||= document.createElement("canvas").getContext("2d"));
  const medir = (txt, f) => { cv.font = f; return Math.ceil(Math.max(...txt.map(t => cv.measureText(t).width))); };
  const fuente = getComputedStyle(document.body).fontFamily;
  const W = { raiz: 104, rama: medir(MAPA.map(r => r.t), `600 13.5px ${fuente}`) + 58, hoja: medir(MAPA.flatMap(r => r.hojas.map(h => h.t)), `13px ${fuente}`) + 40 };
  let G = 40; const movil = W.raiz + W.rama + W.hoja + 2 * G > ancho;
  if (movil) { W.raiz = 0; G = 24; }
  const FH = 30, FR = 38;
  const xR = 0, xB = movil ? 0 : W.raiz + G, xH = xB + W.rama + G, total = xH + W.hoja;
  let y = 8; const ramas = [];
  MAPA.forEach(r => {
    const ab = MP.abiertas.has(r.id); const hs = ab ? r.hojas : [];
    const alto = Math.max(FR, hs.length * FH);
    const y0 = y; const yc = y0 + alto / 2;
    ramas.push({ r, y: yc, hojas: hs.map((h, i) => ({ h, y: y0 + i * FH + FH / 2 + (alto - hs.length * FH) / 2 })) });
    y += alto + (ab ? 14 : 4);
  });
  const H = y + 4, yRaiz = H / 2;
  const curva = (x1, y1, x2, y2) => { const mx = (x1 + x2) / 2; return `M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`; };
  let s = `<svg class="mp-svg" viewBox="0 0 ${total} ${H}" width="${total}" height="${H}" role="tree" aria-label="Mapa de la teoría">`;
  ramas.forEach(({ r, y: yb, hojas }) => {
    if (!movil) s += `<path class="mp-l" d="${curva(xR + W.raiz, yRaiz, xB, yb)}"/>`;
    hojas.forEach(({ y: yh }) => s += `<path class="mp-l area-${r.area}" d="${curva(xB + W.rama, yb, xH, yh)}"/>`);
  });
  if (!movil) s += `<g class="mp-raiz"><rect x="${xR}" y="${yRaiz - 22}" width="${W.raiz}" height="44" rx="12"/><text x="${xR + W.raiz / 2}" y="${yRaiz + 5}" text-anchor="middle">Teoría</text></g>`;
  ramas.forEach(({ r, y: yb, hojas }) => {
    const ab = MP.abiertas.has(r.id); const sel = MP.sel === r.id;
    s += `<g class="mp-n mp-rama area-${r.area}${sel ? " sel" : ""}" data-mp="${r.id}" tabindex="0" role="treeitem" aria-expanded="${ab}"><rect x="${xB}" y="${yb - 15}" width="${W.rama}" height="30" rx="8"/><circle cx="${xB + 14}" cy="${yb}" r="4"/><text x="${xB + 26}" y="${yb + 4.5}">${esc(r.t)}</text><text class="mp-cnt" x="${xB + W.rama - 12}" y="${yb + 4.5}" text-anchor="end">${ab ? "–" : r.hojas.length}</text></g>`;
    hojas.forEach(({ h, y: yh }) => {
      const e = mpEstado(h);
      s += `<g class="mp-n mp-hoja${MP.sel === h.id ? " sel" : ""}" data-mp="${h.id}" tabindex="0" role="treeitem"><rect x="${xH}" y="${yh - 12}" width="${W.hoja}" height="24" rx="6"/><text x="${xH + 10}" y="${yh + 4.5}">${esc(h.t)}</text>${e ? `<circle class="mp-est ${e}" cx="${xH + W.hoja - 12}" cy="${yh}" r="4.5"/>` : ""}</g>`;
    });
  });
  return s + "</svg>";
}

// ---------------- Panel de detalle ----------------
function mpDetalleHTML() {
  const rama = mpRama(MP.sel); const f = !rama && mpHoja(MP.sel);
  if (!rama && !f) return `<div class="mp-det-vacio"><b>Tocá un tema del mapa</b><p class="muted">Cada rama se abre en temas. En cada tema vas a ver qué es, cómo aplicarlo, un ejemplo para escuchar y dónde se estudia.</p>
    <div class="mp-ley small muted"><span><i class="mp-est ok"></i>Estudiado en los libros</span><span><i class="mp-est medio"></i>A medias</span></div></div>`;
  if (rama) return `<div class="mp-det area-${rama.area}"><div class="mp-det-k"><span class="dot"></span>Rama</div><h2>${esc(rama.t)}</h2><p>${esc(rama.d)}</p>
    <div class="list">${rama.hojas.map(h => { const e = mpEstado(h); return `<button class="lrow lrow-btn mp-fila" data-mpsel="${h.id}"><span class="mp-ic">${e ? `<i class="mp-est ${e}"></i>` : `<i class="mp-est"></i>`}</span><span class="t">${esc(h.t)}</span><span class="num">${ic("siguiente", 16)}</span></button>`; }).join("")}</div></div>`;
  const { r, h } = f;
  return `<div class="mp-det area-${r.area}"><button class="btn ghost sm mp-det-k" data-mpsel="${r.id}"><span class="dot"></span>${esc(r.t)}</button><h2>${esc(h.t)}</h2>
    <h4>Qué es</h4><p>${esc(h.que)}</p>
    <h4>Cómo aplicarlo</h4><p>${esc(h.aplicar)}</p>
    ${h.oir ? `<button class="ej" id="mpOir"><span class="pb">${ic("play", 16)}</span><span class="ej-txt"><b>Escuchar un ejemplo</b><span>${h.oir.p ? esc(h.oir.p) : h.oir.esc ? esc(Sonido.NOMBRE_ESCALA?.[h.oir.esc] || h.oir.esc) : "Ejemplo sonoro"}</span></span><span class="ej-prog"><i></i></span></button>` : ""}
    <h4>Dónde se estudia</h4>
    <div class="mp-caps">${h.caps.map(id => { const c = cpCap(id); if (!c) return ""; const est = estLibro(c.l.id).caps[id]?.estudiado; return `<button class="mp-cap" data-mpcap="${c.l.id}|${id}"><span class="dot area-${c.c.area}"></span><span class="grow"><b>${esc(c.c.t)}</b><small class="muted">${esc(c.l.titulo)} · cap. ${esc(c.c.n)}</small></span>${est ? `<span class="mp-ok">${ic("check", 14)}</span>` : ""}</button>`; }).join("")}</div>
    <div class="row mp-acc">${h.ir.map(([t, n]) => `<button class="btn sm" data-mpir="${t}">${ic(t === "oido" ? "oido" : t, 16)}Practicar en ${esc(n)}</button>`).join("")}
      <button class="btn primary sm" id="mpComp">${ic("bocetos", 16)}Componer con esto</button></div></div>`;
}

function vistaMapa(v) {
  MP.abiertas ||= new Set(matchMedia("(max-width:620px)").matches ? [] : ["arm"]);
  v.innerHTML = `
  <div class="page-head row" style="align-items:flex-start"><div class="grow"><h1>Mapa mental</h1><p class="lead">Toda la teoría de la app conectada: qué es cada tema, cómo se aplica en el instrumento y en tus composiciones, y en qué capítulo se estudia.</p></div>
    <button class="btn ghost sm" id="mpTodo">${MP.abiertas.size === MAPA.length ? "Cerrar todo" : "Abrir todo"}</button></div>
  <div class="mp-wrap"><div class="mp-arbol" id="mpArbol"></div><aside class="mp-panel" id="mpPanel">${mpDetalleHTML()}</aside></div>`;
  const dibujar = () => { const a = $("#mpArbol"); a.innerHTML = mpSVG(a.clientWidth || 600); enlazarArbol(); };
  const enlazarArbol = () => $("#mpArbol").querySelectorAll("[data-mp]").forEach(g => {
    const ir = () => mpElegir(g.dataset.mp, dibujar);
    g.onclick = ir; g.onkeydown = ev => (ev.key === "Enter" || ev.key === " ") && (ev.preventDefault(), ir());
  });
  dibujar(); mpEnlazarPanel(dibujar);
  $("#mpTodo").onclick = () => { MP.abiertas = MP.abiertas.size === MAPA.length ? new Set() : new Set(MAPA.map(r => r.id)); render(); };
  MP.dibujar = dibujar;
}
addEventListener("resize", () => { clearTimeout(MP.tRs); MP.tRs = setTimeout(() => tab === "mapa" && $("#mpArbol") && MP.dibujar?.(), 150); });
function mpElegir(id, dibujar) {
  Sonido.callar(); MP.sonando = false;
  if (mpRama(id)) { if (MP.abiertas.has(id) && MP.sel === id) MP.abiertas.delete(id); else MP.abiertas.add(id); }
  else MP.abiertas.add(mpHoja(id).r.id);
  MP.sel = id; dibujar();
  $("#mpPanel").innerHTML = mpDetalleHTML(); mpEnlazarPanel(dibujar);
  if (matchMedia("(max-width:899px)").matches) $("#mpPanel").scrollIntoView({ behavior: "smooth", block: "start" });
}
function mpEnlazarPanel(dibujar) {
  const p = $("#mpPanel");
  p.querySelectorAll("[data-mpsel]").forEach(b => b.onclick = () => mpElegir(b.dataset.mpsel, dibujar));
  p.querySelectorAll("[data-mpcap]").forEach(b => b.onclick = () => { const [l, id] = b.dataset.mpcap.split("|"); abrirCap(l, id); });
  p.querySelectorAll("[data-mpir]").forEach(b => b.onclick = () => irA(b.dataset.mpir));
  const f = mpHoja(MP.sel);
  const oir = $("#mpOir");
  if (oir && f) oir.onclick = () => {
    const barra = oir.querySelector(".ej-prog i"); const marcar = (on, dur = 0) => { MP.sonando = on; oir.classList.toggle("on", on); oir.querySelector(".pb").innerHTML = ic(on ? "stop" : "play", 16); barra.style.transition = "none"; barra.style.width = "0"; if (on) { barra.offsetWidth; barra.style.transition = `width ${dur}s linear`; barra.style.width = "100%"; } };
    if (MP.sonando) { Sonido.callar(); clearTimeout(MP.tSon); return marcar(false); }
    const dur = reproducirEjemplo(f.h.oir); marcar(true, dur); clearTimeout(MP.tSon); MP.tSon = setTimeout(() => marcar(false), dur * 1000);
  };
  $("#mpComp") && ($("#mpComp").onclick = () => {
    const libros = [...new Set(f.h.caps.map(id => cpCap(id)?.l.id).filter(Boolean))];
    const FOCO = { secundarias: "secundarias", prestamo: "prestamo", disminuidos: "napolitana", cromaticos: "dim7", extensiones: "septimas", pivote: "modulacion", directa: "modulacion", secuencia: "secuencia", modos: "modos", sesquialtera: "sesquialtera", aditivo: "aditivo", inversiones: "inversiones", cadencias: "rota", cuartas: "cuartas", motivo: "motivo", cardinales: "cardinales", extranas: "apoyatura", frase: "frase", dimensiones: "dimensiones", funciones: "funciones", escalas: "menor" };
    abrirComponer(f.h.t, libros, FOCO[f.h.id] || null);
  });
}
