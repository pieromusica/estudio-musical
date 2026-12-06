// =====================================================================
//  Fichas de libros y partituras conocidos, para ordenar "Tu biblioteca".
//  m: se busca en el nombre del archivo (minúsculas, sin acentos).
//  tipo: "libro" (Libros) o "partitura" (Partituras) · g: grupo · inst: piano, guitarra o general
//  libro: id de un libro de libros-datos.js (abre su resumen y le vincula el PDF)
//  Las descripciones son propias; no hay texto copiado de los libros.
// =====================================================================
const BIB_GRUPOS = {
  libro: ["Teoría y armonía", "Composición y creatividad", "Métodos", "Técnica y ejercicios", "Oído, lectura y ritmo", "Folklore y tango", "Historia y estilos", "Apuntes de cursos", "Otros"],
  partitura: ["Para tocar con la app", "Obras y estudios", "Repertorio didáctico", "Música de cámara", "Tango y folklore", "Real Books y jazz", "Cancioneros", "Otras"],
};
const BIB_DATOS = [
  // ---------- Libros que ya tienen resumen en la app ----------
  { m: /composicion integral/, libro: "ci" },
  { m: /fraseologia/, libro: "vega" },
  { m: /piston.*armonia|armonia.*piston/, libro: "piston" },

  // ---------- Teoría y armonía ----------
  { m: /figuras.*retorica|02marin/, tipo: "libro", g: "Teoría y armonía", t: "Figuras, gesto, afecto y retórica en la música", a: "Fernando Marín Corbí", s: "Cómo la retórica del Barroco dio nombre a figuras musicales que expresan afectos." },
  { m: /apuntes de catedra/, tipo: "libro", g: "Teoría y armonía", t: "Apuntes de cátedra: curso de nivelación", a: "Facultad de Artes, UNC", s: "Apunte de ingreso a la carrera de música: lectura, ritmo, intervalos, escalas y acordes." },
  { m: /harmony for guitar/, tipo: "libro", g: "Teoría y armonía", inst: "guitarra", t: "Harmony for Guitar", a: "Lance Bosman", s: "Armonía pensada en el diapasón: acordes, inversiones y conducción de voces." },
  { m: /chord finder/, tipo: "libro", g: "Teoría y armonía", inst: "guitarra", t: "Incredible Chord Finder", a: "Hal Leonard", s: "Diccionario de acordes con varias posiciones para cada uno." },
  { m: /joe pass.*chord/, tipo: "libro", g: "Teoría y armonía", inst: "guitarra", t: "Guitar Chords", a: "Joe Pass", s: "Acordes de jazz en distintas posiciones y cómo enlazarlos." },
  { m: /dominio de los acordes/, tipo: "libro", g: "Teoría y armonía", inst: "guitarra", t: "Dominio de los acordes para guitarra jazz", a: "Joseph Alexander", s: "Voicings de jazz, de los básicos a extensiones y sustituciones." },

  // ---------- Composición y creatividad ----------
  { m: /como escribir canciones/, tipo: "libro", g: "Composición y creatividad", t: "Cómo escribir canciones y componer música", a: "", s: "Guía práctica para escribir canciones: idea, letra, melodía, armonía y forma." },
  { m: /creative practic/, tipo: "libro", g: "Composición y creatividad", t: "The Jazz Musician's Guide to Creative Practicing", a: "David Berkman", s: "Cómo practicar jazz de forma creativa: escalas, voicings, temas e improvisación." },

  // ---------- Historia y estilos ----------
  { m: /historia.*jazz/, tipo: "libro", g: "Historia y estilos", t: "Historia del jazz", a: "Ted Gioia", s: "El jazz desde Nueva Orleans hasta hoy: músicos, estilos y discos clave." },
  { m: /musica popular argentina/, tipo: "libro", g: "Historia y estilos", t: "La música popular argentina: canciones y danzas criollas", a: "Carlos Vega", s: "Origen, forma y rasgos musicales de las danzas y canciones criollas." },

  // ---------- Folklore y tango ----------
  { m: /folclore para armar/, tipo: "libro", g: "Folklore y tango", t: "Folclore para armar", a: "María del Carmen Aguilar", s: "Propuesta para enseñar y crear con los ritmos y las formas del folklore." },
  { m: /guitarra en el folklore/, tipo: "libro", g: "Folklore y tango", inst: "guitarra", t: "La guitarra en el folklore argentino", a: "Héctor Tortosa", s: "Rasguidos, bordoneos y acompañamientos de las danzas en la guitarra." },
  { m: /polirritmia/, tipo: "libro", g: "Folklore y tango", inst: "guitarra", t: "Polirritmia en la guitarra folklórica", a: "Néstor Gómez", s: "Los ritmos superpuestos del folklore (6/8 contra 3/4) explicados desde cero." },
  { m: /ritmos folcloricos/, tipo: "libro", g: "Folklore y tango", t: "Ritmos folclóricos argentinos", a: "Burucúa y Peña", s: "Patrones rítmicos de las principales danzas para tocar y reconocer." },
  { m: /lenguaje del tango/, tipo: "libro", g: "Folklore y tango", inst: "guitarra", t: "El lenguaje del tango en la guitarra", a: "Hugo Romero", s: "Marcato, arrastres, síncopa y fraseo del tango en la guitarra." },
  { m: /acompanamiento de tango/, tipo: "libro", g: "Folklore y tango", inst: "guitarra", t: "Acompañamiento de tango en la guitarra", a: "Matías Zloto", s: "Patrones de acompañamiento, bajos y variantes para tocar tango." },

  // ---------- Métodos ----------
  { m: /sagreras/, tipo: "libro", g: "Métodos", inst: "guitarra", a: "Julio Sagreras", s: "Método clásico en seis libros, de las primeras posiciones a piezas de concierto." },
  { m: /aguado/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Nuevo método para guitarra", a: "Dionisio Aguado", s: "Método del siglo XIX con lecciones y estudios progresivos de técnica clásica." },
  { m: /sor.*coste.*metodo/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Método para guitarra", a: "Fernando Sor y Napoléon Coste", s: "El método de Sor revisado por Coste: ejercicios de técnica y lectura." },
  { m: /nicola.*pedreira/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Método de guitarra. Primer curso", a: "Isaac Nicola y Martín Pedreira", s: "Método de la escuela cubana, con ejercicios graduados y obras breves." },
  { m: /hector ayala.*metodo/, tipo: "libro", g: "Métodos", inst: "guitarra", a: "Héctor Ayala", s: "Método inicial con lecciones cortas y piezas sencillas." },
  { m: /ramirez ayala/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Guitarra: método breve", a: "Ramírez Ayala", s: "Método corto para empezar a leer y digitar." },
  { m: /martinez zarate/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Mi primer libro de guitarra", a: "Jorge Martínez Zárate", s: "Método infantil para los primeros pasos en lectura y técnica." },
  { m: /rosati/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Cartilla de la guitarra", a: "O. Rosati", s: "Cartilla inicial de lectura y primeras piezas." },
  { m: /arenas.*escuela de la guitarra/, tipo: "libro", g: "Métodos", inst: "guitarra", a: "R. Arenas", s: "Método progresivo de lectura y técnica clásica." },
  { m: /basic classical guitar method/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Basic Classical Guitar Method", a: "Scott Tennant", s: "Postura, lectura y piezas cortas para empezar." },
  { m: /gainza.*kantor/, tipo: "libro", g: "Métodos", inst: "guitarra", a: "Violeta Gainza y Eva Kantor", s: "Método para chicos con canciones, juegos y primeras nociones de guitarra." },
  { m: /seis cuerdas/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Seis cuerdas (guitarra eléctrica)", a: "Gustavo Gregorio y Miguel Botafogo Vilanova", s: "Método de guitarra eléctrica: técnica, escalas, blues y rock." },
  { m: /mel bay s complete jazz/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Complete Jazz Guitar Method", a: "Mel Bay", s: "Método de jazz: acordes, escalas, lectura y solos." },
  { m: /complete jazz guitar method/, tipo: "libro", g: "Métodos", inst: "guitarra", a: "Mel Bay", s: "Método de jazz: acordes, escalas, lectura y solos." },
  { m: /introduction to jazz blues guitar/, tipo: "libro", g: "Métodos", inst: "guitarra", s: "El blues de jazz en la guitarra: acordes, arpegios y frases." },
  { m: /introduction to jazz guitar soloing/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Introduction to Jazz Guitar Soloing", a: "Joseph Alexander", s: "Primeros pasos para improvisar jazz con arpegios y notas guía." },
  { m: /complete guide to blues guitar/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "The Complete Guide to Blues Guitar: Rhythm Guitar", a: "Joseph Alexander", s: "Ritmo de blues: shuffle, comping y variantes del blues de 12 compases." },
  { m: /guitarra funk/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Dominio de la guitarra funk", a: "Joseph Alexander", s: "Rasguido de semicorcheas, apagados, acordes y riffs de funk." },
  { m: /101 rock licks/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "101 Rock Licks You Must Know", a: "Wolf Marshall", s: "Frases de rock de grandes guitarristas, explicadas una por una." },
  { m: /jazz blues guitar licks/, tipo: "libro", g: "Métodos", inst: "guitarra", t: "Jazz Blues Guitar Licks and Solos", s: "Frases y solos de blues con sabor a jazz para estudiar e imitar." },

  // ---------- Técnica y ejercicios ----------
  { m: /carlevaro.*exposicion/, tipo: "libro", g: "Técnica y ejercicios", inst: "guitarra", t: "Escuela de la guitarra: exposición de la teoría instrumental", a: "Abel Carlevaro", s: "La técnica de Carlevaro: postura, fijación y uso del cuerpo al tocar." },
  { m: /carlevaro/, tipo: "libro", g: "Técnica y ejercicios", inst: "guitarra", a: "Abel Carlevaro", s: "Cuadernos de técnica: escalas, arpegios y mano izquierda." },
  { m: /segovia|escalas diatonicas/, tipo: "libro", g: "Técnica y ejercicios", inst: "guitarra", t: "Escalas diatónicas mayores y menores", a: "Andrés Segovia", s: "Las escalas de Segovia en todas las tonalidades: la rutina clásica de técnica." },
  { m: /kappel|bible of classical guitar/, tipo: "libro", g: "Técnica y ejercicios", inst: "guitarra", t: "The Bible of Classical Guitar Technique", a: "Hubert Käppel", s: "Manual completo de técnica clásica con ejercicios para cada aspecto." },
  { m: /eduardo fernandez/, tipo: "libro", g: "Técnica y ejercicios", inst: "guitarra", t: "Técnica, mecanismo, aprendizaje", a: "Eduardo Fernández", s: "Cómo estudiar técnica entendiendo el mecanismo y el aprendizaje." },
  { m: /pumping nylon/, tipo: "libro", g: "Técnica y ejercicios", inst: "guitarra", t: "Pumping Nylon", a: "Scott Tennant", s: "Rutinas de técnica: arpegios, escalas, ligados y mano derecha." },
  { m: /hanon/, tipo: "libro", g: "Técnica y ejercicios", inst: "piano", a: "Charles-Louis Hanon", s: "Ejercicios de independencia y fuerza de dedos para el piano." },
  { m: /czerny/, tipo: "libro", g: "Técnica y ejercicios", inst: "piano", t: "Estudios op. 139", a: "Carl Czerny", s: "Estudios cortos y progresivos de técnica pianística." },

  // ---------- Oído, lectura y ritmo ----------
  { m: /melodias.*auditiva/, tipo: "libro", g: "Oído, lectura y ritmo", t: "120 melodías para la práctica auditiva", s: "Melodías para entonar y para dictado, ordenadas por dificultad." },
  { m: /^\d+[ -]ejercicios/, tipo: "libro", g: "Oído, lectura y ritmo", s: "Ejercicios de lectura rítmica para leer con metrónomo." },
  { m: /sight reading/, tipo: "libro", g: "Oído, lectura y ritmo", inst: "guitarra", a: "Robert Benedict", s: "Lectura a primera vista en guitarra, por niveles." },

  // ---------- Partituras: colecciones y obras ----------
  { m: /library of musicians/, tipo: "partitura", g: "Real Books y jazz", t: "Library of Musicians: Jazz", s: "Standards de jazz con melodía y cifrado." },
  { m: /irish music/, tipo: "partitura", g: "Repertorio didáctico", inst: "guitarra", t: "Irish Music for Guitar", s: "Melodías irlandesas tradicionales arregladas para guitarra." },
  { m: /real ?book|thebook|jazz ltd|library of musicians/, tipo: "partitura", g: "Real Books y jazz", s: "Standards de jazz con melodía y cifrado." },
  { m: /real.*beatles songbook/, tipo: "partitura", g: "Cancioneros", t: "The Real Beatles Songbook", s: "Las canciones de los Beatles con melodía, letra y acordes." },
  { m: /folkloreishon|folcloreishon/, tipo: "partitura", g: "Cancioneros", t: "Folkloreishon", s: "Cancionero de folklore con letra, acordes y ritmo de cada tema." },
  { m: /cancionero/, tipo: "partitura", g: "Cancioneros", s: "Canciones con letra y acordes para guitarra." },
  { m: /sting anthology/, tipo: "partitura", g: "Cancioneros", t: "Sting Anthology", s: "Canciones de Sting para voz, piano y guitarra." },
  { m: /songbook|100 songs for kids|easy pop melodies/, tipo: "partitura", g: "Cancioneros" },
  { m: /sor.*complete works/, tipo: "partitura", g: "Obras y estudios", inst: "guitarra", a: "Fernando Sor", s: "Obra para guitarra de Sor: estudios, sonatas y variaciones." },
  { m: /ultimate colection|ultimate collection/, tipo: "partitura", g: "Obras y estudios", inst: "guitarra", t: "The Ultimate Collection: Classical Guitar Music", s: "Gran antología de obras clásicas para guitarra." },
  { m: /royal conservatory/, tipo: "partitura", g: "Repertorio didáctico", inst: "guitarra", s: "Repertorio por niveles, con estudios y obras de cada grado." },
  { m: /10 fun|25 short|60 progressive|easy classical guitar pieces|treausury|treasury|repertorio 1 para la ensenanza/, tipo: "partitura", g: "Repertorio didáctico", inst: "guitarra", s: "Piezas cortas y graduadas para avanzar con repertorio." },
  { m: /clementi/, tipo: "partitura", g: "Obras y estudios", inst: "piano", t: "Sonatinas op. 36", a: "Muzio Clementi", s: "Sonatinas clásicas, base del repertorio de piano intermedio." },
  { m: /ambach|anna magdalena/, tipo: "partitura", g: "Obras y estudios", inst: "piano", t: "Cuaderno de Anna Magdalena Bach (21 piezas)", a: "J. S. Bach y otros", s: "Minuetos y piezas breves del Barroco para empezar con Bach." },
  { m: /nocturno.*op.*9.*parte.*2/, tipo: "partitura", g: "Obras y estudios", inst: "piano", t: "Nocturno op. 9 n.º 2 (parte 2)", a: "Frédéric Chopin" },
  { m: /nocturno.*op.*9/, tipo: "partitura", g: "Obras y estudios", inst: "piano", t: "Nocturno op. 9 n.º 2", a: "Frédéric Chopin" },
  { m: /schumann/, tipo: "partitura", g: "Obras y estudios", inst: "piano", t: "Álbum para la juventud op. 68", a: "Robert Schumann", s: "Piezas cortas de carácter, de fáciles a intermedias." },
  { m: /khachaturian/, tipo: "partitura", g: "Obras y estudios", inst: "piano", t: "Aventuras de Iván", a: "Aram Khachaturian", s: "Piezas infantiles del siglo XX con armonías modernas." },
  { m: /chopin.*prelud/, tipo: "partitura", g: "Obras y estudios", inst: "piano", t: "Preludio op. 28 n.º 4", a: "Frédéric Chopin" },
  { m: /brouwer.*estudios/, tipo: "partitura", g: "Obras y estudios", inst: "guitarra", t: "Nuevos estudios sencillos", a: "Leo Brouwer" },
  { m: /cardoso.*24 piezas/, tipo: "partitura", g: "Tango y folklore", inst: "guitarra", t: "24 piezas sudamericanas", a: "Jorge Cardoso" },
  { m: /beatles.*classical guitar/, tipo: "partitura", g: "Obras y estudios", inst: "guitarra", t: "Beatles para guitarra clásica", a: "arr. L. Beekman" },
  { m: /aranjuez/, tipo: "partitura", g: "Obras y estudios", inst: "guitarra", t: "Concierto de Aranjuez (reducción de piano)", a: "Joaquín Rodrigo" },
];
