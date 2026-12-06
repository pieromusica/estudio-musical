// =====================================================================
//  REFERENTES: fichas de compositores, intérpretes y autores.
//  Biografías y consejos escritos en palabras propias. Las frases
//  textuales llevan su fuente; las "ideas" son paráfrasis y se marcan así.
//  Para sumar alguien: agregar un objeto a REFERENTES.
// =====================================================================
const REF_CATS = [["todos", "Todos"], ["clasica", "Clásica"], ["argentina", "Argentina"], ["jazz", "Jazz"], ["pop", "Pop, rock y más"], ["instrumentos", "Guitarra y bajo"], ["maestros", "Maestros y autores"]];

const REFERENTES = [
  // ---------------- Clásica ----------------
  { id: "bach", nombre: "Johann Sebastian Bach", anios: "1685–1750", pais: "Alemania", cat: "clasica", rol: "Compositor y organista del Barroco",
    bio: ["Fue organista, maestro de capilla y, durante sus últimos 27 años, cantor de la iglesia de Santo Tomás en Leipzig. En vida se lo conocía más como intérprete que como compositor; su obra se volvió central recién en el siglo XIX, cuando Mendelssohn reestrenó la Pasión según San Mateo en 1829.",
      "Su música es la gran síntesis del contrapunto: varias melodías independientes que, sumadas, forman una armonía perfecta. Casi todo lo que se enseña hoy en un curso de armonía (cómo se mueven las voces, qué intervalos evitar, cómo se prepara una cadencia) sale de analizar sus corales."],
    estudiar: [
      { t: "Corales a cuatro voces", d: "Son el modelo de la conducción de voces que explica Piston. Tocá la voz del bajo y la soprano juntas y después agregá las del medio.", ir: { libro: "piston" } },
      { t: "Invenciones a dos voces", d: "Quince piezas cortas pensadas por él mismo para que sus alumnos aprendan a tocar dos melodías independientes, una en cada mano." },
      { t: "El clave bien temperado", d: "Un preludio y una fuga en cada una de las 24 tonalidades. El Preludio en Do mayor del Libro I es una progresión de acordes arpegiados: ideal para analizar grado por grado." },
    ],
    escuchar: [["El clave bien temperado, Libro I", "1722"], ["Suites para violonchelo solo", "c. 1720"], ["Conciertos de Brandeburgo", "1721"], ["Pasión según San Mateo", "1727"], ["Variaciones Goldberg", "1741"]],
    frases: [{ txt: "El fin de toda música debería ser la gloria de Dios y el recreo del espíritu.", fuente: "Atribuida a sus reglas de bajo continuo (1738), copiadas por sus alumnos", tipo: "cita" }],
    rel: ["schumann", "mozart", "piston"] },

  { id: "mozart", nombre: "Wolfgang Amadeus Mozart", anios: "1756–1791", pais: "Austria", cat: "clasica", rol: "Compositor del Clasicismo",
    bio: ["Niño prodigio que su padre llevó de gira por las cortes de Europa, terminó independizándose en Viena como compositor, pianista y profesor. Escribió en todos los géneros de su época: sinfonías, conciertos, óperas, música de cámara y sacra.",
      "Su sello es la claridad: frases de cuatro y ocho compases que se responden como pregunta y respuesta, melodías cantables sobre acompañamientos simples. Es el mejor lugar para entender qué es un período musical."],
    estudiar: [
      { t: "Frase y período", d: "Buscá en cualquier tema suyo la pregunta (antecedente, termina en semicadencia) y la respuesta (consecuente, termina en el I). Es lo que estudia Vega en Fraseología.", ir: { libro: "vega" } },
      { t: "Sonata en Do mayor K. 545", d: "Escrita “para principiantes”, es un manual de forma sonata en miniatura y de bajo Alberti para la mano izquierda." },
      { t: "Forma sonata", d: "Exposición (dos temas en tonalidades distintas), desarrollo y reexposición. Seguila con la partitura del primer movimiento de la K. 545." },
    ],
    escuchar: [["Sonata para piano K. 545", "1788"], ["Concierto para piano n.º 21, K. 467", "1785"], ["Sinfonía n.º 40, K. 550", "1788"], ["Don Giovanni", "1787"], ["Réquiem, K. 626", "1791, inconcluso"]],
    frases: [{ txt: "Un término medio entre lo demasiado difícil y lo demasiado fácil.", fuente: "Carta a su padre sobre sus conciertos para piano K. 413–415, 28 de diciembre de 1782", tipo: "cita" }],
    rel: ["bach", "beethoven"] },

  { id: "beethoven", nombre: "Ludwig van Beethoven", anios: "1770–1827", pais: "Alemania (vivió en Viena)", cat: "clasica", rol: "Compositor, puente entre Clasicismo y Romanticismo",
    bio: ["Llegó a Viena a los 21 años y se hizo famoso como pianista improvisador antes que como compositor. Alrededor de los 30 empezó a perder la audición, y aun así escribió la mayor parte de su obra más ambiciosa, incluida la Novena sinfonía, con una sordera casi total.",
      "Llevó las formas de Haydn y Mozart al límite: desarrollos larguísimos, contrastes de dinámica bruscos y obras enteras construidas a partir de un motivo mínimo, como las cuatro notas del comienzo de la Quinta."],
    estudiar: [
      { t: "Desarrollo motívico", d: "Tomá las cuatro notas iniciales de la Quinta sinfonía y seguí cuántas veces aparecen transformadas en el primer movimiento. Después probá hacer lo mismo con un motivo tuyo en Bocetos." },
      { t: "Sonata “Patética”, op. 13", d: "El segundo movimiento es una melodía cantable de nivel intermedio: trabajá el legato y que la melodía suene por encima del acompañamiento." },
      { t: "Dinámica como recurso de composición", d: "Sus sforzandi y subito piano son parte de la idea, no adornos. Escuchá qué pasaría si se tocaran parejos." },
    ],
    escuchar: [["Sinfonía n.º 5", "1808"], ["Sonata op. 13 “Patética”", "1798"], ["Sonata op. 27 n.º 2 “Claro de luna”", "1801"], ["Sinfonía n.º 9", "1824"], ["Cuarteto de cuerdas op. 131", "1826"]],
    frases: [{ txt: "Sólo ella, el arte, me retuvo.", fuente: "Testamento de Heiligenstadt, carta a sus hermanos sobre su sordera (1802)", tipo: "cita" }],
    rel: ["mozart", "schumann"] },

  { id: "schumann", nombre: "Robert Schumann", anios: "1810–1856", pais: "Alemania", cat: "clasica", rol: "Compositor y crítico romántico",
    bio: ["Quería ser concertista, pero una lesión en la mano lo hizo dedicarse a componer y a escribir: fundó una revista de música desde la que defendió a Chopin y, años después, al joven Brahms. Estuvo casado con Clara Wieck, una de las grandes pianistas de su tiempo.",
      "Su piano está hecho de piezas cortas con personajes y climas muy marcados. Para su hija escribió el Álbum para la juventud y le agregó unas reglas para jóvenes músicos que siguen siendo un plan de estudio vigente."],
    estudiar: [
      { t: "Álbum para la juventud, op. 68", d: "Cuarenta y tres piezas de dificultad creciente. Las del final son perfectas para alguien que retoma el piano con nivel intermedio." },
      { t: "Sus reglas para jóvenes músicos", d: "Educar el oído, cantar a primera vista, tocar a Bach todos los días: son la misma idea de esta app, escrita en 1850.", ir: { tab: "oido" } },
    ],
    escuchar: [["Escenas de niños, op. 15 (“Ensueño”)", "1838"], ["Álbum para la juventud, op. 68", "1848"], ["Carnaval, op. 9", "1835"], ["Concierto para piano, op. 54", "1845"]],
    frases: [
      { txt: "Lo más importante es educar el oído.", fuente: "Reglas para jóvenes músicos (1850), traducción propia", tipo: "cita" },
      { txt: "Tocá siempre como si te escuchara un maestro.", fuente: "Reglas para jóvenes músicos (1850), traducción propia", tipo: "cita" },
      { txt: "Que El clave bien temperado sea tu pan de cada día.", fuente: "Reglas para jóvenes músicos (1850), traducción propia", tipo: "cita" },
      { txt: "El aprendizaje no tiene fin.", fuente: "Reglas para jóvenes músicos (1850), última regla, traducción propia", tipo: "cita" },
    ],
    rel: ["bach", "chopin"] },

  { id: "chopin", nombre: "Frédéric Chopin", anios: "1810–1849", pais: "Polonia (vivió en París)", cat: "clasica", rol: "Compositor y pianista romántico",
    bio: ["Nació cerca de Varsovia y a los 20 años se instaló en París, de donde no volvió. Casi toda su obra es para piano solo, y casi siempre la estrenaba en salones privados más que en grandes salas.",
      "Inventó una manera de cantar con el piano: melodías largas sobre acompañamientos amplios sostenidos con pedal, rubato (estirar y recuperar el tiempo) y una armonía cromática muy avanzada para su época."],
    estudiar: [
      { t: "Preludio op. 28 n.º 4 en Mi menor", d: "La mano izquierda baja por semitonos cambiando de a una nota por vez: es una clase de conducción de voces cromática. Lo tenés para leer en Partituras.", ir: { tab: "partituras" } },
      { t: "Rubato", d: "Probá tocar una melodía estirando un poco las notas importantes y recuperando el tiempo después, con la mano izquierda estable." },
      { t: "Estudios op. 10 y op. 25", d: "Cada uno trabaja un problema técnico concreto (arpegios, terceras, octavas) dentro de una pieza musical de verdad." },
    ],
    escuchar: [["Preludios op. 28", "1839"], ["Nocturno op. 9 n.º 2", "1832"], ["Balada n.º 1, op. 23", "1835"], ["Estudio op. 10 n.º 3", "1832"]],
    frases: [],
    rel: ["schumann", "debussy"] },

  { id: "debussy", nombre: "Claude Debussy", anios: "1862–1918", pais: "Francia", cat: "clasica", rol: "Compositor, abrió la puerta a la música del siglo XX",
    bio: ["Estudió en el Conservatorio de París, donde se peleaba con las reglas de armonía de sus profesores. Le influyeron la música de Wagner, el gamelán javanés que escuchó en la Exposición Universal de 1889 y la poesía simbolista.",
      "Usó los acordes por su color y no por su función: acordes que se mueven en paralelo, novenas que no resuelven, escalas de tonos enteros y pentatónicas. Mucha armonía de jazz y de música de cine viene de ahí."],
    estudiar: [
      { t: "Escala de tonos enteros", d: "Seis notas separadas por tonos (Do Re Mi Fa♯ Sol♯ La♯). No tiene tónica clara: por eso suena a sueño o a flotar." },
      { t: "Acordes paralelos", d: "Tocá un acorde de 9ª y movelo entero, sin cambiar la forma, por la escala. Es el “planeo” de Debussy.", ir: { acorde: "C9" } },
      { t: "“La fille aux cheveux de lin”", d: "Preludio corto, lento y pentatónico: muy accesible para trabajar el color y el pedal." },
    ],
    escuchar: [["Clair de lune (Suite bergamasque)", "1905"], ["Preludio a la siesta de un fauno", "1894"], ["La mer", "1905"], ["Preludios para piano, Libro I", "1910"]],
    frases: [{ txt: "Intento hacer “otra cosa” […] lo que los imbéciles llaman “impresionismo”.", fuente: "Carta a su editor Jacques Durand, marzo de 1908", tipo: "cita" }],
    rel: ["ravel", "chopin", "evans"] },

  { id: "ravel", nombre: "Maurice Ravel", anios: "1875–1937", pais: "Francia", cat: "clasica", rol: "Compositor y orquestador",
    bio: ["Contemporáneo de Debussy, aunque mucho más clásico en la forma: su música es precisa, calculada, casi de relojería. Es considerado uno de los mejores orquestadores de la historia.",
      "Su versión orquestal de Cuadros de una exposición de Mussorgsky (1922) y el Bolero son clases de cómo un mismo material cambia según qué instrumentos lo tocan. Viajó a Estados Unidos y el jazz se nota en su Concierto en Sol."],
    estudiar: [
      { t: "Orquestación en el Bolero", d: "Es la misma melodía repetida 18 veces; lo único que cambia es quién la toca y cuántos instrumentos se suman. Anotá en qué orden entran." },
      { t: "Acordes de séptima mayor y novena", d: "Su armonía usa muchos acordes con 7ª mayor y 9ª que después adoptó el jazz.", ir: { acorde: "Cmaj9" } },
    ],
    escuchar: [["Bolero", "1928"], ["Pavana para una infanta difunta", "1899"], ["Concierto para piano en Sol", "1931"], ["Cuadros de una exposición (orquestación)", "1922"]],
    frases: [],
    rel: ["debussy", "stravinsky"] },

  { id: "stravinsky", nombre: "Igor Stravinsky", anios: "1882–1971", pais: "Rusia (vivió en Francia y EE. UU.)", cat: "clasica", rol: "Compositor, revolucionó el ritmo",
    bio: ["Saltó a la fama con los ballets que compuso para la compañía de Diaghilev en París. El estreno de La consagración de la primavera, en 1913, terminó en escándalo por su ritmo violento y su disonancia.",
      "Después cambió varias veces de estilo (neoclasicismo, y al final de su vida, música serial), pero siempre con una obsesión por el ritmo y la construcción."],
    estudiar: [
      { t: "Compases que cambian", d: "En la Consagración el compás cambia casi en cada compás. Practicá en Ritmo contar 2+3 y 3+2 para sentir pulsos irregulares.", ir: { tab: "ritmo" } },
      { t: "El acorde de Petrushka", d: "Do mayor y Fa♯ mayor al mismo tiempo: dos tonalidades a un tritono. Probalo con una mano cada una." },
    ],
    escuchar: [["El pájaro de fuego", "1910"], ["Petrushka", "1911"], ["La consagración de la primavera", "1913"], ["Sinfonía de los salmos", "1930"]],
    frases: [{ txt: "Cuanto más controlado, limitado y trabajado es el arte, más libre es.", fuente: "Poética musical, lecciones dadas en Harvard (1939–40)", tipo: "cita" }],
    rel: ["ravel", "bartok", "schoenberg"] },

  { id: "schoenberg", nombre: "Arnold Schoenberg", anios: "1874–1951", pais: "Austria (vivió en EE. UU.)", cat: "clasica", rol: "Compositor y teórico, creador del dodecafonismo",
    bio: ["Empezó escribiendo música romántica tardía y fue abandonando la tonalidad hasta proponer, a comienzos de la década de 1920, un método para componer con las doce notas tratadas por igual: la serie dodecafónica.",
      "Fue también un profesor enorme. Sus libros de armonía y de composición explican con mucha claridad las formas de frase (la “oración” y el “período”) que se siguen usando en cualquier estilo."],
    estudiar: [
      { t: "La serie de doce sonidos", d: "Ordená las 12 notas sin repetir y usala al derecho, al revés, invertida y retrógrada invertida. Tenés el juego en Libros.", ir: { libro: "ci" } },
      { t: "Oración y período", d: "Dos maneras de armar una frase de 8 compases: idea + repetición + desarrollo, o pregunta + respuesta." },
    ],
    escuchar: [["Noche transfigurada, op. 4", "1899"], ["Pierrot lunaire, op. 21", "1912"], ["Suite para piano, op. 25", "1923"]],
    frases: [],
    rel: ["stravinsky", "demaria"] },

  { id: "bartok", nombre: "Béla Bartók", anios: "1881–1945", pais: "Hungría", cat: "clasica", rol: "Compositor, pianista e investigador del folclore",
    bio: ["Junto con Zoltán Kodály recorrió pueblos de Hungría, Rumania y Eslovaquia grabando miles de canciones campesinas con un fonógrafo. Esa música, con sus modos y sus ritmos irregulares, se volvió la base de su lenguaje.",
      "Es un modelo de cómo una investigación del folclore puede convertirse en música de vanguardia, algo parecido a lo que hizo Carlos Vega con la música argentina desde la musicología."],
    estudiar: [
      { t: "Mikrokosmos", d: "153 piezas para piano ordenadas de lo más fácil a lo más difícil, cada una con un problema técnico o musical. Es un método completo." },
      { t: "Ritmos “búlgaros”", d: "Compases como 5/8 (2+3) o 7/8 (2+2+3). Practicalos marcando el pulso desigual.", ir: { tab: "ritmo" } },
    ],
    escuchar: [["Mikrokosmos", "1926–1939"], ["Allegro barbaro", "1911"], ["Música para cuerdas, percusión y celesta", "1936"], ["Concierto para orquesta", "1943"]],
    frases: [],
    rel: ["stravinsky", "vega", "ginastera"] },

  // ---------------- Argentina ----------------
  { id: "ginastera", nombre: "Alberto Ginastera", anios: "1916–1983", pais: "Argentina", cat: "argentina", rol: "Compositor académico",
    bio: ["Uno de los compositores académicos más importantes de América. En su primera etapa tomó ritmos del folclore argentino, sobre todo el malambo, y los llevó a la sala de concierto; después fue hacia lenguajes más abstractos.",
      "Fue profesor de Astor Piazzolla antes de que este viajara a París. Un detalle famoso de su música: usa como símbolo el acorde de las seis cuerdas al aire de la guitarra (Mi La Re Sol Si Mi)."],
    estudiar: [
      { t: "Danzas argentinas, op. 2", d: "Tres piezas para piano. La tercera, “Danza del gaucho matrero”, es un malambo furioso con acentos que cambian." },
      { t: "Sesquiáltera", d: "La alternancia entre 6/8 y 3/4 que está en el malambo, la chacarera y la zamba. Practicala en Ritmo.", ir: { tab: "ritmo" } },
      { t: "El acorde de la guitarra", d: "Tocá las seis cuerdas al aire y escuchá ese acorde de cuartas con una tercera en el medio." },
    ],
    escuchar: [["Danzas argentinas, op. 2", "1937"], ["Estancia, op. 8 (Malambo)", "1941"], ["Sonata para piano n.º 1", "1952"], ["Sonata para guitarra, op. 47", "1976"]],
    frases: [],
    rel: ["piazzolla", "guastavino", "bartok"] },

  { id: "guastavino", nombre: "Carlos Guastavino", anios: "1912–2000", pais: "Argentina (Santa Fe)", cat: "argentina", rol: "Compositor de canciones de cámara",
    bio: ["Pianista y compositor santafesino que eligió un camino a contramano de la vanguardia de su tiempo: melodías líricas, armonía tonal amplia y una mirada muy cercana a la canción popular argentina.",
      "Sus canciones de cámara, como “La rosa y el sauce” o “Se equivocó la paloma” (sobre un poema de Rafael Alberti), son de las obras argentinas más cantadas en el mundo."],
    estudiar: [
      { t: "Acompañamiento pianístico de canción", d: "Mirá cómo el piano no sólo hace acordes: dialoga con la voz y completa la melodía en los silencios." },
      { t: "Melodía y prosodia", d: "Fijate cómo los acentos de la música caen sobre los acentos naturales de las palabras." },
    ],
    escuchar: [["La rosa y el sauce", "1942"], ["Se equivocó la paloma", "1941"], ["Pueblito, mi pueblo", "1941"], ["Bailecito (piano)", ""]],
    frases: [],
    rel: ["ginastera", "ramirez"] },

  { id: "piazzolla", nombre: "Astor Piazzolla", anios: "1921–1992", pais: "Argentina (Mar del Plata)", cat: "argentina", rol: "Bandoneonista y compositor, creador del nuevo tango",
    bio: ["Pasó su infancia en Nueva York, tocó en la orquesta de Aníbal Troilo y estudió composición con Ginastera. En 1954 ganó una beca para estudiar en París con Nadia Boulanger, y ahí decidió volver al tango con todo lo que había aprendido.",
      "Mezcló el tango con el contrapunto barroco, la armonía del jazz y la música académica. En su momento fue muy resistido por los tangueros tradicionales; hoy es el compositor argentino más tocado en el mundo."],
    estudiar: [
      { t: "El 3-3-2", d: "Las ocho corcheas de un compás agrupadas como 3+3+2. Es el motor rítmico de casi todo su repertorio.", ir: { tab: "ritmo" } },
      { t: "Bajos que bajan por grado", d: "Muchos de sus temas lentos tienen un bajo que desciende nota por nota mientras arriba la armonía cambia de color. Buscalo en “Oblivion”." },
      { t: "Fuga y contrapunto en el tango", d: "Escuchá “Fuga y misterio”: una fuga barroca hecha tango." },
    ],
    escuchar: [["Adiós Nonino", "1959"], ["Verano porteño", "1965"], ["Libertango", "1974"], ["Oblivion", "1982"], ["Fuga y misterio", "1968"]],
    frases: [{ txt: "Según contó él mismo, Nadia Boulanger le dijo que su verdadero camino no estaba en imitar a los europeos sino en el tango.", fuente: "Idea contada por Piazzolla en entrevistas; no es una cita textual", tipo: "idea" }],
    rel: ["ginastera", "boulanger", "gardel"] },

  { id: "gardel", nombre: "Carlos Gardel", anios: "1890–1935", pais: "Argentina", cat: "argentina", rol: "Cantor y compositor de tango",
    bio: ["La voz que definió el tango canción. Grabó cientos de temas y protagonizó películas que lo hicieron famoso en toda América y en Europa. Murió en un accidente de avión en Medellín en 1935.",
      "Con el letrista Alfredo Le Pera compuso varios de los tangos más conocidos de la historia. Es una gran escuela de fraseo: cómo estirar, adelantar y atrasar una melodía sin perder el pulso."],
    estudiar: [
      { t: "Fraseo cantado", d: "Escuchá “Volver” y anotá dónde la voz se adelanta o se atrasa respecto del acompañamiento. Después tocá la melodía en el piano con ese mismo fraseo." },
      { t: "Armonía del tango canción", d: "Mucho i–iv–V7 en menor, dominantes secundarias y cambios al relativo mayor en el estribillo." },
    ],
    escuchar: [["Mi Buenos Aires querido", "1934"], ["Volver", "1935"], ["Por una cabeza", "1935"], ["El día que me quieras", "1935"]],
    frases: [],
    rel: ["piazzolla"] },

  { id: "yupanqui", nombre: "Atahualpa Yupanqui", anios: "1908–1992", pais: "Argentina", cat: "argentina", rol: "Guitarrista, cantor y compositor del folclore",
    bio: ["Héctor Roberto Chavero eligió su nombre artístico y pasó años recorriendo el norte argentino a caballo, aprendiendo de los cantores y guitarreros de cada región. Vivió buena parte de su vida en Francia.",
      "Su guitarra es un modelo de economía: pocas notas, bordoneos en los graves, silencios. Muchos de sus temas son la base del repertorio de cualquier guitarrista de folclore."],
    estudiar: [
      { t: "Bordoneo", d: "Melodía en las cuerdas graves con el pulgar mientras las agudas suenan de fondo. Es la técnica central de su guitarra." },
      { t: "Ritmos del norte", d: "Zamba, vidala y chacarera tienen la sesquiáltera (6/8 contra 3/4) en el centro.", ir: { tab: "ritmo" } },
      { t: "Menor con pocos acordes", d: "Muchos temas giran sobre i, iv, V y el relativo mayor. Pegá un cifrado suyo en Canciones y mirá las funciones.", ir: { tab: "canciones" } },
    ],
    escuchar: [["Camino del indio", "1926"], ["Luna tucumana", "1949"], ["El arriero", "1944"], ["Los ejes de mi carreta (con Romildo Risso)", ""]],
    frases: [],
    rel: ["sosa", "vega", "ramirez"] },

  { id: "sosa", nombre: "Mercedes Sosa", anios: "1935–2009", pais: "Argentina (Tucumán)", cat: "argentina", rol: "Cantante",
    bio: ["Fue parte del Movimiento del Nuevo Cancionero, lanzado en Mendoza en 1963, que buscaba renovar la canción folclórica. Con los años se volvió la voz de América Latina y grabó con músicos de todos los géneros, del folclore al rock nacional.",
      "No era compositora: su arte era elegir canciones y cantarlas como si fueran propias. Es una referencia para estudiar interpretación, respiración y dicción."],
    estudiar: [
      { t: "Interpretación", d: "Elegí una canción que te guste, cantala o tocala, y después escuchá cómo la hace ella: dónde respira, qué palabra subraya, qué deja en silencio." },
    ],
    escuchar: [["Alfonsina y el mar (Ramírez–Luna)", "1969"], ["Gracias a la vida (Violeta Parra)", "1971"], ["Canción con todos (Isella–Tejada Gómez)", "1969"], ["Todo cambia (Julio Numhauser)", "1984"]],
    frases: [],
    rel: ["yupanqui", "ramirez"] },

  { id: "ramirez", nombre: "Ariel Ramírez", anios: "1921–2010", pais: "Argentina (Santa Fe)", cat: "argentina", rol: "Pianista y compositor",
    bio: ["Pianista santafesino que llevó los ritmos del folclore a obras de gran formato. Su Misa Criolla, de 1964, es una misa católica con ritmos de vidala, carnavalito, chacarera, estilo pampeano y carnaval cochabambino.",
      "Con el historiador Félix Luna compuso Mujeres argentinas, de donde salió “Alfonsina y el mar”."],
    estudiar: [
      { t: "Piano folclórico", d: "Cómo la mano izquierda marca el ritmo de la danza (zamba, chacarera) mientras la derecha armoniza la melodía." },
    ],
    escuchar: [["Misa Criolla", "1964"], ["Alfonsina y el mar", "1969"], ["La peregrinación", "1964"]],
    frases: [],
    rel: ["sosa", "guastavino"] },

  { id: "spinetta", nombre: "Luis Alberto Spinetta", anios: "1950–2012", pais: "Argentina", cat: "argentina", rol: "Compositor, guitarrista y cantante de rock",
    bio: ["Con Almendra, a fines de los sesenta, fue uno de los fundadores del rock en castellano. Siguió con Pescado Rabioso, Invisible, Spinetta Jade y una larga carrera solista, siempre cambiando de sonido.",
      "Su armonía es de las más ricas del rock: acordes con séptimas mayores y novenas, giros que no van a donde uno espera, melodías largas que flotan sobre la guitarra. Sus letras vienen de la poesía y la plástica."],
    estudiar: [
      { t: "Acordes con 7ª mayor y 9ª en la guitarra", d: "Son el color típico de sus canciones. Practicá las posiciones de maj7 y add9 en Acordes.", ir: { acorde: "Amaj7" } },
      { t: "Analizá una canción suya", d: "Pegá el cifrado de “Muchacha (ojos de papel)” en Canciones y mirá cuántos acordes caen fuera de la tonalidad.", ir: { tab: "canciones" } },
    ],
    escuchar: [["Muchacha (ojos de papel) — Almendra", "1969"], ["Barro tal vez — Pescado Rabioso", "1973"], ["Durazno sangrando — Invisible", "1975"], ["Seguir viviendo sin tu amor", "1986"]],
    frases: [],
    rel: ["garcia", "cerati"] },

  { id: "garcia", nombre: "Charly García", anios: "1951", pais: "Argentina", cat: "argentina", rol: "Compositor, pianista y cantante de rock",
    bio: ["Pasó por Sui Generis, La Máquina de Hacer Pájaros y Serú Girán antes de su carrera solista. Tuvo formación clásica de piano desde chico y se dice que tiene oído absoluto.",
      "Sus canciones mezclan la estructura de los Beatles con una armonía muy pianística: acordes prestados del modo menor, ii–V que llevan a otros grados, bajos que caminan por grado. Es una mina para estudiar armonía en el rock."],
    estudiar: [
      { t: "Préstamo modal", d: "Buscá en sus canciones el IV mayor que se vuelve menor (como Do → Do menor en Sol). Pegá un cifrado en Canciones y la app te lo marca.", ir: { tab: "canciones" } },
      { t: "Piano y voz", d: "Muchas de sus canciones se sostienen sólo con piano. Tocá los acordes con la izquierda en bajo + acorde y cantá arriba." },
    ],
    escuchar: [["Canción para mi muerte — Sui Generis", "1972"], ["Rasguña las piedras — Sui Generis", "1973"], ["Desarma y sangra — Serú Girán", "1980"], ["Los dinosaurios", "1983"], ["Demoliendo hoteles", "1984"]],
    frases: [],
    rel: ["spinetta", "paez", "beatles"] },

  { id: "cerati", nombre: "Gustavo Cerati", anios: "1959–2014", pais: "Argentina", cat: "argentina", rol: "Guitarrista, compositor y productor",
    bio: ["Líder de Soda Stereo, la banda que llevó el rock argentino a toda América Latina en los ochenta y noventa. Después hizo una carrera solista muy influida por la electrónica.",
      "Además de canciones, es un modelo de sonido: cómo un riff simple, un efecto o una textura de producción pueden ser el centro de un tema."],
    estudiar: [
      { t: "Riffs y arpegios con cuerdas al aire", d: "Muchos de sus temas usan acordes sus2, sus4 y add9 que dejan sonar cuerdas al aire.", ir: { acorde: "Dsus2" } },
      { t: "Producción", d: "Escuchá “Puente” con auriculares y anotá qué instrumentos y efectos entran en cada parte." },
    ],
    escuchar: [["Persiana americana — Soda Stereo", "1986"], ["En la ciudad de la furia — Soda Stereo", "1988"], ["De música ligera — Soda Stereo", "1990"], ["Puente", "1999"], ["Crimen", "2006"]],
    frases: [],
    rel: ["spinetta", "eno"] },

  { id: "paez", nombre: "Fito Páez", anios: "1963", pais: "Argentina (Rosario)", cat: "argentina", rol: "Compositor, pianista y cantante",
    bio: ["Rosarino, tocó con Juan Carlos Baglietto y con Charly García antes de su carrera solista. El amor después del amor (1992) es uno de los discos más vendidos de la historia del rock argentino.",
      "Compone casi siempre desde el piano, con canciones largas, armonía de raíz beatle y mucha influencia de la música popular latinoamericana."],
    estudiar: [
      { t: "Canción desde el piano", d: "Tocá “11 y 6” o “Yo vengo a ofrecer mi corazón” y fijate cómo el piano hace bajo, ritmo y armonía a la vez." },
    ],
    escuchar: [["11 y 6", "1985"], ["Yo vengo a ofrecer mi corazón", "1985"], ["El amor después del amor", "1992"], ["Mariposa tecknicolor", "1994"]],
    frases: [],
    rel: ["garcia"] },

  // ---------------- Jazz ----------------
  { id: "ellington", nombre: "Duke Ellington", anios: "1899–1974", pais: "Estados Unidos", cat: "jazz", rol: "Pianista, compositor y director de orquesta",
    bio: ["Dirigió su orquesta durante casi cincuenta años y escribió para los músicos concretos que tenía, aprovechando el sonido personal de cada uno. Junto con Billy Strayhorn compuso cientos de temas.",
      "Es el gran ejemplo de compositor de jazz: orquestación, forma y swing al servicio de una idea."],
    estudiar: [
      { t: "Voicings de orquesta en el piano", d: "Escuchá cómo reparte las notas de un acorde entre los vientos y probá esas mismas aperturas en el piano." },
      { t: "Swing", d: "Corcheas desiguales, acento en 2 y 4. Practicá con el metrónomo marcando sólo esos tiempos." },
    ],
    escuchar: [["Mood Indigo", "1930"], ["It Don't Mean a Thing (If It Ain't Got That Swing)", "1932"], ["In a Sentimental Mood", "1935"], ["Take the “A” Train (Strayhorn)", "1941"]],
    frases: [{ txt: "No significa nada si no tiene swing.", fuente: "Título de su tema “It Don't Mean a Thing (If It Ain't Got That Swing)”, 1932", tipo: "cita" }],
    rel: ["monk", "davis"] },

  { id: "monk", nombre: "Thelonious Monk", anios: "1917–1982", pais: "Estados Unidos", cat: "jazz", rol: "Pianista y compositor",
    bio: ["Fue parte del nacimiento del bebop en Nueva York en los años cuarenta, aunque su manera de tocar no se parece a nadie: disonancias, silencios, ritmos que parecen tropezar y siempre caen justo.",
      "Sus temas (“’Round Midnight”, “Blue Monk”, “Straight, No Chaser”) son de los más tocados del jazz. En 1960 el saxofonista Steve Lacy anotó en un papel los consejos que Monk le daba a su banda."],
    estudiar: [
      { t: "Segundas menores y tonos enteros", d: "Tocá dos notas vecinas a la vez (Si y Do) como si fuera un adorno: es su color más reconocible." },
      { t: "El silencio como parte del ritmo", d: "Tocá un blues de 12 compases dejando compases enteros vacíos. Lo que no tocás también se escucha." },
    ],
    escuchar: [["’Round Midnight", "1944"], ["Blue Monk", "1954"], ["Straight, No Chaser", "1951"], ["Ruby, My Dear", "1947"]],
    frases: [
      { txt: "No toques todo (ni todo el tiempo); dejá pasar algunas cosas.", fuente: "Consejos anotados por Steve Lacy, 1960, traducción propia", tipo: "cita" },
      { txt: "Dejá de tocar esas notas raras, ¡tocá la melodía!", fuente: "Consejos anotados por Steve Lacy, 1960, traducción propia", tipo: "cita" },
    ],
    rel: ["ellington", "davis", "coltrane"] },

  { id: "davis", nombre: "Miles Davis", anios: "1926–1991", pais: "Estados Unidos", cat: "jazz", rol: "Trompetista y líder de bandas",
    bio: ["Tocó bebop con Charlie Parker, y después lideró varios de los cambios más grandes del jazz: el cool, el jazz modal, la fusión con el rock. Muchos de los grandes músicos de jazz pasaron por sus bandas.",
      "Kind of Blue (1959), el disco de jazz más vendido de la historia, se basa en modos en vez de en cambios rápidos de acordes: improvisar sobre una escala durante muchos compases."],
    estudiar: [
      { t: "Jazz modal: el dórico", d: "“So What” son 16 compases en Re dórico, 8 en Mi♭ dórico y vuelta. Improvisá sobre Re menor usando las teclas blancas.", ir: { acorde: "Dm7" } },
      { t: "El acorde de “So What”", d: "Tres cuartas apiladas y una tercera arriba (Mi La Re Sol Si). Movelo en paralelo." },
    ],
    escuchar: [["So What (Kind of Blue)", "1959"], ["Blue in Green (Kind of Blue)", "1959"], ["Freddie Freeloader (Kind of Blue)", "1959"], ["Bitches Brew", "1970"]],
    frases: [],
    rel: ["evans", "coltrane", "monk"] },

  { id: "evans", nombre: "Bill Evans", anios: "1929–1980", pais: "Estados Unidos", cat: "jazz", rol: "Pianista",
    bio: ["Pianista de formación clásica que tocó en Kind of Blue con Miles Davis. Su trío con Scott LaFaro y Paul Motian cambió la idea del trío de jazz: los tres conversan en lugar de que el bajo y la batería sólo acompañen.",
      "Su manera de armar los acordes en el piano (sin la fundamental, con 3ª y 7ª abajo y tensiones arriba) es la base de cómo se toca jazz en el piano hoy."],
    estudiar: [
      { t: "Voicings sin fundamental", d: "En un ii–V–I en Do: para Dm7 tocá Fa La Do Mi; para G7, Fa La Si Mi; para Cmaj7, Mi Sol Si Re. Casi no movés la mano.", ir: { acorde: "Dm9" } },
      { t: "“Peace Piece”", d: "Una improvisación sobre dos acordes que se repiten: ideal para soltarse con poco material." },
    ],
    escuchar: [["Peace Piece", "1958"], ["Waltz for Debby", "1961"], ["Sunday at the Village Vanguard", "1961"], ["Blue in Green (con Miles Davis)", "1959"]],
    frases: [{ txt: "Es mejor tocar algo simple de verdad que algo complicado de manera aproximada.", fuente: "Idea que desarrolla en el documental The Universal Mind of Bill Evans (1966); no es cita textual", tipo: "idea" }],
    rel: ["davis", "debussy", "jobim"] },

  { id: "coltrane", nombre: "John Coltrane", anios: "1926–1967", pais: "Estados Unidos", cat: "jazz", rol: "Saxofonista y compositor",
    bio: ["Tocó con Miles Davis y con Thelonious Monk antes de formar su propio cuarteto con McCoy Tyner, Jimmy Garrison y Elvin Jones. Era famoso por estudiar horas y horas todos los días.",
      "“Giant Steps” es un tema que cambia de tonalidad cada uno o dos tiempos, recorriendo tres tónicas separadas por terceras mayores. A Love Supreme es una suite espiritual que tocó con su cuarteto."],
    estudiar: [
      { t: "El ciclo de terceras mayores", d: "Si, Sol y Mi♭: tres tónicas a distancia de tercera mayor, conectadas por sus dominantes. Es el esqueleto de “Giant Steps”." },
      { t: "Disciplina de estudio", d: "Su leyenda es la constancia. Usá la rutina de Hoy y la racha como tu propio método." , ir: { tab: "hoy" } },
    ],
    escuchar: [["Giant Steps", "1960"], ["Naima", "1960"], ["My Favorite Things", "1961"], ["A Love Supreme", "1965"]],
    frases: [],
    rel: ["davis", "monk"] },

  { id: "jobim", nombre: "Antônio Carlos Jobim", anios: "1927–1994", pais: "Brasil", cat: "jazz", rol: "Compositor y pianista, padre de la bossa nova",
    bio: ["Pianista de Río de Janeiro que, con el poeta Vinicius de Moraes y el guitarrista João Gilberto, dio forma a la bossa nova a fines de los cincuenta. La grabación de “Chega de saudade” por João Gilberto (1958) suele marcarse como el comienzo.",
      "Su armonía es de jazz, su ritmo es de samba suavizada y sus melodías se cantan con naturalidad aunque sean difíciles. Muchos de sus temas son estándares del jazz."],
    estudiar: [
      { t: "La batida de bossa en la guitarra", d: "El pulgar marca el bajo en 1 y 3 mientras los otros dedos tocan el acorde sincopado. Empezá lento con el metrónomo." },
      { t: "“Samba de uma nota só”", d: "La melodía se queda en una nota mientras los acordes cambian por debajo: es la mejor demostración de cómo la armonía cambia el sentido de una nota." },
      { t: "Acordes con 9ª y 13ª", d: "Son el color de la bossa.", ir: { acorde: "G13" } },
    ],
    escuchar: [["Chega de saudade (João Gilberto)", "1958"], ["Desafinado", "1959"], ["Garota de Ipanema", "1962"], ["Wave", "1967"], ["Águas de março", "1972"]],
    frases: [],
    rel: ["evans", "wonder"] },

  // ---------------- Pop, rock y más ----------------
  { id: "beatles", nombre: "The Beatles", anios: "1960–1970", pais: "Inglaterra", cat: "pop", rol: "Banda (Lennon, McCartney, Harrison, Starr)",
    bio: ["En siete años de grabaciones pasaron de canciones de rock and roll de dos minutos a discos que usaban el estudio como un instrumento más. El productor George Martin, con formación clásica, escribió muchos de sus arreglos de cuerdas y vientos.",
      "Son la gran escuela de la canción: estructuras claras, puentes que cambian de color, acordes prestados del modo menor y melodías que se cantan solas."],
    estudiar: [
      { t: "Acordes prestados", d: "♭VI, ♭VII y iv en canciones en mayor. Pegá el cifrado de “In My Life” o “Yesterday” en Canciones y mirá cuáles marca como préstamo.", ir: { tab: "canciones" } },
      { t: "Arreglo de cuerdas", d: "“Eleanor Rigby” es sólo voz y un octeto de cuerdas: escuchá cómo las cuerdas hacen ritmo y no sólo colchón." },
    ],
    escuchar: [["Yesterday", "1965"], ["In My Life", "1965"], ["Eleanor Rigby", "1966"], ["A Day in the Life", "1967"], ["Something (George Harrison)", "1969"]],
    frases: [],
    rel: ["garcia", "wonder", "eno"] },

  { id: "wonder", nombre: "Stevie Wonder", anios: "1950", pais: "Estados Unidos", cat: "pop", rol: "Compositor, cantante y multiinstrumentista",
    bio: ["Ciego desde bebé, firmó con Motown a los 11 años. En los setenta grabó una serie de discos en los que tocaba casi todos los instrumentos y usaba sintetizadores de manera pionera.",
      "Su armonía es de las más ricas del pop y el soul: novenas, oncenas, trecenas, modulaciones inesperadas y grooves muy sincopados."],
    estudiar: [
      { t: "El groove de “Superstition”", d: "El riff de clavinet es una clase de semicorcheas sincopadas: tocalo con la mano derecha sola y después sumá la izquierda." },
      { t: "Acordes de 11ª y 13ª", d: "Color típico de sus baladas.", ir: { acorde: "Dm11" } },
    ],
    escuchar: [["Superstition", "1972"], ["You Are the Sunshine of My Life", "1972"], ["Sir Duke", "1976"], ["Isn't She Lovely", "1976"]],
    frases: [],
    rel: ["beatles", "jamerson", "jobim"] },

  { id: "eno", nombre: "Brian Eno", anios: "1948", pais: "Inglaterra", cat: "pop", rol: "Músico y productor",
    bio: ["Empezó en Roxy Music y después se volvió uno de los productores más influyentes (David Bowie, Talking Heads, U2, Coldplay). Con Music for Airports (1978) le puso nombre a la música ambient.",
      "Con el pintor Peter Schmidt creó las Estrategias Oblicuas (1975): cartas con consignas para destrabar el trabajo creativo en el estudio."],
    estudiar: [
      { t: "Restricciones creativas", d: "Antes de componer, poné una regla (sólo tres acordes, sólo una cuerda, sólo el registro grave) y respetala. Probalo en Bocetos.", ir: { tab: "bocetos" } },
      { t: "El estudio como instrumento", d: "Grabá una idea, cortala, dala vuelta, repetila. La producción también es composición." },
    ],
    escuchar: [["Music for Airports", "1978"], ["Another Green World", "1975"], ["Apollo: Atmospheres and Soundtracks", "1983"]],
    frases: [{ txt: "Honrá tu error como una intención oculta.", fuente: "Estrategias Oblicuas, con Peter Schmidt (1975), traducción propia", tipo: "cita" }],
    rel: ["beatles", "cerati"] },

  // ---------------- Guitarra y bajo ----------------
  { id: "hendrix", nombre: "Jimi Hendrix", anios: "1942–1970", pais: "Estados Unidos", cat: "instrumentos", rol: "Guitarrista y compositor",
    bio: ["Antes de ser famoso tocó como guitarrista de acompañamiento para músicos de R&B y soul. En 1966 se fue a Londres, armó The Jimi Hendrix Experience y en cuatro años cambió para siempre la guitarra eléctrica.",
      "Además del volumen y los efectos, era un guitarrista rítmico extraordinario: acordes con adornos de dos cuerdas, uso del pulgar en el bajo y una mezcla de blues, soul y psicodelia."],
    estudiar: [
      { t: "El acorde 7♯9", d: "Se lo llama “acorde Hendrix” por “Purple Haze”: un acorde de séptima con la tercera menor arriba. Tiene algo de mayor y de menor a la vez.", ir: { acorde: "E7#9" } },
      { t: "Adornos de doble cuerda", d: "En “Little Wing” la mano izquierda adorna cada acorde con notas de la pentatónica. Escuchalo lento." },
    ],
    escuchar: [["Purple Haze", "1967"], ["The Wind Cries Mary", "1967"], ["Little Wing", "1967"], ["Voodoo Child (Slight Return)", "1968"]],
    frases: [],
    rel: ["pacodelucia", "wonder"] },

  { id: "pacodelucia", nombre: "Paco de Lucía", anios: "1947–2014", pais: "España", cat: "instrumentos", rol: "Guitarrista flamenco",
    bio: ["Guitarrista de Algeciras que llevó la técnica del flamenco a otro nivel y lo abrió al jazz y a la música brasileña. Grabó con el cantaor Camarón de la Isla y con guitarristas de jazz como John McLaughlin y Al Di Meola.",
      "“Entre dos aguas” (1973), una rumba casi improvisada, lo hizo conocido en todo el mundo."],
    estudiar: [
      { t: "La cadencia andaluza", d: "La menor, Sol, Fa, Mi (i–♭VII–♭VI–V). Es el corazón armónico del flamenco. La app la detecta si pegás un cifrado.", ir: { tab: "canciones" } },
      { t: "Picado", d: "Escalas alternando índice y medio apoyando en la cuerda de abajo. Empezá con el metrónomo muy lento." },
    ],
    escuchar: [["Entre dos aguas", "1973"], ["Río Ancho", "1976"], ["Mediterranean Sundance (con Al Di Meola)", "1977"]],
    frases: [],
    rel: ["hendrix", "brouwer"] },

  { id: "brouwer", nombre: "Leo Brouwer", anios: "1939", pais: "Cuba", cat: "instrumentos", rol: "Compositor y guitarrista",
    bio: ["Uno de los compositores más importantes para la guitarra clásica del siglo XX. Su obra va de lo vanguardista a lo minimalista y lo popular cubano.",
      "Sus Estudios sencillos son usados en todo el mundo para aprender guitarra: cada uno trabaja una técnica en una pieza corta y muy musical."],
    estudiar: [
      { t: "Estudios sencillos", d: "Empezá por el primero (arpegios con el pulgar) y el sexto (arpegio sobre una cuerda al aire). Son de nivel intermedio y suenan a música de verdad." },
    ],
    escuchar: [["Estudios sencillos", "1961–1983"], ["Un día de noviembre", "1972"], ["El decamerón negro", "1981"]],
    frases: [],
    rel: ["pacodelucia", "yupanqui"] },

  { id: "jamerson", nombre: "James Jamerson", anios: "1936–1983", pais: "Estados Unidos", cat: "instrumentos", rol: "Bajista de Motown",
    bio: ["Bajista de la banda de sesión de Motown (los Funk Brothers) durante los sesenta. Tocó en cientos de éxitos sin figurar en los créditos de los discos durante años.",
      "Cambió el rol del bajo eléctrico: en lugar de marcar sólo la fundamental, tocaba líneas melódicas, sincopadas y con cromatismos, casi siempre con un solo dedo."],
    estudiar: [
      { t: "Notas de paso cromáticas", d: "Para ir de un acorde al siguiente, llegá a la fundamental nueva desde un semitono abajo o arriba." },
      { t: "Síncopa en el bajo", d: "Tocá corcheas anticipando el primer tiempo del compás siguiente." },
    ],
    escuchar: [["My Girl — The Temptations", "1964"], ["Bernadette — Four Tops", "1967"], ["I Was Made to Love Her — Stevie Wonder", "1967"], ["What's Going On — Marvin Gaye", "1971"]],
    frases: [],
    rel: ["pastorius", "wonder"] },

  { id: "pastorius", nombre: "Jaco Pastorius", anios: "1951–1987", pais: "Estados Unidos", cat: "instrumentos", rol: "Bajista y compositor",
    bio: ["Le sacó los trastes a su bajo eléctrico y lo hizo cantar como un instrumento melódico. Tocó con Weather Report y con Joni Mitchell.",
      "Su primer disco solista (1976) arranca con una versión de “Donna Lee” de Charlie Parker en bajo solo, algo impensado hasta ese momento."],
    estudiar: [
      { t: "Armónicos", d: "“Portrait of Tracy” está hecho casi todo con armónicos naturales y artificiales. Probá los armónicos en los trastes 12, 7 y 5." },
      { t: "Semicorcheas con notas fantasma", d: "Las notas apagadas entre las notas reales son las que dan el groove funk." },
    ],
    escuchar: [["Donna Lee", "1976"], ["Portrait of Tracy", "1976"], ["Teen Town — Weather Report", "1977"], ["Birdland — Weather Report", "1977"]],
    frases: [],
    rel: ["jamerson"] },

  // ---------------- Maestros y autores ----------------
  { id: "boulanger", nombre: "Nadia Boulanger", anios: "1887–1979", pais: "Francia", cat: "maestros", rol: "Profesora de composición",
    bio: ["Probablemente la profesora de composición más influyente del siglo XX. Por su clase en París pasaron Aaron Copland, Astor Piazzolla, Philip Glass, Quincy Jones, Egberto Gismonti y Daniel Barenboim, entre muchísimos otros.",
      "Su método era exigente: armonía, contrapunto, lectura y análisis de Bach todos los días, pero siempre buscando que cada alumno encontrara su propia voz."],
    estudiar: [
      { t: "Contrapunto y armonía diarios", d: "Como ella pedía: un poco todos los días. El área de Armonía de tu rutina es eso.", ir: { libro: "piston" } },
    ],
    escuchar: [["Grabaciones de Monteverdi dirigidas por ella", "1937"], ["Lux aeterna (de su hermana Lili Boulanger)", "1916"]],
    frases: [],
    rel: ["piazzolla", "piston"] },

  { id: "piston", nombre: "Walter Piston", anios: "1894–1976", pais: "Estados Unidos", cat: "maestros", rol: "Compositor y profesor, autor de Armonía",
    bio: ["Fue profesor en la Universidad de Harvard durante más de treinta años; entre sus alumnos estuvo Leonard Bernstein. Estudió en París con Nadia Boulanger.",
      "Escribió tres libros que todavía se usan en todo el mundo: Armonía, Contrapunto y Orquestación. Su enfoque es describir lo que hacen los compositores en lugar de dictar reglas."],
    estudiar: [
      { t: "Su libro, en Libros", d: "Tenés los capítulos resumidos con ejemplos para escuchar y ejercicios.", ir: { libro: "piston" } },
    ],
    escuchar: [["The Incredible Flutist (ballet)", "1938"], ["Sinfonía n.º 3", "1947"]],
    frases: [],
    rel: ["boulanger", "bach"] },

  { id: "vega", nombre: "Carlos Vega", anios: "1898–1966", pais: "Argentina", cat: "maestros", rol: "Musicólogo, autor de Fraseología",
    bio: ["Fundador de la musicología argentina. Durante décadas recorrió el país grabando y transcribiendo música tradicional, y escribió los estudios de referencia sobre las danzas y canciones argentinas. El Instituto Nacional de Musicología lleva su nombre.",
      "En Fraseología propone que la música se organiza en unidades parecidas al lenguaje (pies, frases, períodos) y que esa organización es la que le da sentido al ritmo y a la melodía."],
    estudiar: [
      { t: "Su libro, en Libros", d: "Las fórmulas de la frase y los ejemplos para escuchar.", ir: { libro: "vega" } },
      { t: "Danzas argentinas", d: "Sus estudios sobre la zamba, la chacarera y el gato son la base de cómo se enseñan hoy." },
    ],
    escuchar: [["Grabaciones de campo del Instituto Nacional de Musicología", ""]],
    frases: [],
    rel: ["bartok", "yupanqui", "ginastera"] },

  { id: "demaria", nombre: "Mauro De María", anios: "contemporáneo", pais: "Argentina", cat: "maestros", rol: "Compositor y docente, autor de Composición Integral",
    bio: ["Compositor y docente argentino. Su libro Composición Integral, que tenés resumido en Libros, propone ponerle nombre y medida a lo que nos hace sentir cada recurso musical.",
      "Recorre desde la escala mayor y la conducción de voces hasta la modulación, los modos y las técnicas del siglo XX, siempre pensando en el compositor que tiene que lograr un efecto concreto."],
    estudiar: [
      { t: "Su libro, en Libros", d: "Las 14 dimensiones, los puntos cardinales y la serie dodecafónica tienen juegos interactivos.", ir: { libro: "ci" } },
    ],
    escuchar: [],
    frases: [],
    rel: ["schoenberg", "piston"] },
];

// Frases que circulan con autor equivocado o sin fuente
const FRASES_DUDOSAS = [
  { txt: "La música es el espacio entre las notas.", dicen: "Debussy, Mozart o Miles Davis", verdad: "No hay ninguna fuente de época que la ponga en boca de ellos. La idea aparece por escrito en 1953, en un libro del clavecinista Ralph Kirkpatrick sobre Scarlatti, y se fue atribuyendo a distintos famosos después.", link: "https://barrypopik.com/blog/music_is_the_space_between_the_notes" },
  { txt: "Escribir sobre música es como bailar sobre arquitectura.", dicen: "Frank Zappa o Elvis Costello", verdad: "La investigación de Quote Investigator encontró la versión más parecida en 1979, atribuida al humorista y músico Martin Mull. Costello negó haberla inventado. Una idea parecida ya aparecía en 1918.", link: "https://quoteinvestigator.com/2010/11/08/writing-about-music/" },
  { txt: "Tocar una nota equivocada es insignificante; tocar sin pasión es imperdonable.", dicen: "Beethoven", verdad: "Circula en todos lados, pero no se conoce ninguna carta, cuaderno ni testimonio de época que la registre." },
  { txt: "Sin música, la vida sería un error.", dicen: "Nietzsche", verdad: "Ésta sí es real: está en El ocaso de los ídolos (1889), en la sección de sentencias.", real: true },
];
