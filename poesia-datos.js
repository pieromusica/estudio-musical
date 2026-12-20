// =====================================================================
//  Poesía · datos: formas (estrofas), antología de dominio público,
//  recursos (figuras) y consignas diarias. Textos de autores fallecidos
//  hace más de 80 años; las explicaciones son propias.
// =====================================================================

// Estrofas: id coincide con MT.ESTROFAS cuando la app las reconoce sola
const FORMAS = [
  { id: "copla", nombre: "Copla", medida: "4 octosílabos", rima: "-a-a (asonante)", plantilla: [8, 8, 8, 8],
    idea: "La estrofa del canto popular: cuatro versos de ocho sílabas donde riman sólo el segundo y el cuarto, casi siempre en asonante (sólo las vocales).",
    musica: "Es la base de la baguala, la vidala, la chacarera y las coplas de carnaval del noroeste. Cada verso entra justo en dos compases de 2/4 o de 6/8: probalo en Cantar.",
    consejo: "Pensá la copla como pregunta (versos 1 y 2) y respuesta (versos 3 y 4). El remate del cuarto verso es lo que la gente recuerda." },
  { id: "cuarteta", nombre: "Cuarteta", medida: "4 octosílabos", rima: "abab (consonante)", plantilla: [8, 8, 8, 8],
    idea: "Cuatro octosílabos con rima cruzada: el primero con el tercero y el segundo con el cuarto.",
    musica: "Muy común en letras de canción popular y de folklore: la rima cruzada sostiene una melodía en dos frases que se responden.",
    consejo: "Si la rima consonante te fuerza palabras raras, pasá a asonante: suena igual de bien cantada." },
  { id: "redondilla", nombre: "Redondilla", medida: "4 octosílabos", rima: "abba (consonante)", plantilla: [8, 8, 8, 8],
    idea: "Rima abrazada: el primero con el cuarto, el segundo con el tercero. Las dos rimas del medio quedan \"envueltas\".",
    musica: "Las cuatro primeras líneas de la décima son una redondilla. En canción da una sensación de vuelta al punto de partida.",
    consejo: "Escribí primero los versos 1 y 4 (la idea y su cierre) y después rellená el medio." },
  { id: "decima", nombre: "Décima espinela", medida: "10 octosílabos", rima: "abbaaccddc", plantilla: [8, 8, 8, 8, 8, 8, 8, 8, 8, 8],
    idea: "Diez octosílabos con un orden de rimas fijo y una pausa fuerte después del cuarto verso. La fijó Vicente Espinel a fines del siglo XVI.",
    musica: "Es la estrofa de la payada: en el Río de la Plata se improvisa sobre la milonga; en Cuba es el punto guajiro y en México el son jarocho y el huasteco la usan también.",
    consejo: "Los cuatro primeros versos plantean, los seis últimos desarrollan y rematan. El décimo verso tiene que cerrar como un acorde final." },
  { id: "sextina-hernandiana", nombre: "Sextina del Martín Fierro", medida: "6 octosílabos", rima: "-aabba", plantilla: [8, 8, 8, 8, 8, 8],
    idea: "La estrofa que José Hernández hizo famosa: el primer verso queda libre y los otros cinco riman aabba.",
    musica: "Se dice y se canta sobre milonga o cifra, con la guitarra marcando entre estrofa y estrofa.",
    consejo: "El verso libre del principio sirve para presentar; la rima arranca recién en el segundo." },
  { id: "seguidilla", nombre: "Seguidilla", medida: "7-5-7-5", rima: "-a-a (asonante)", plantilla: [7, 5, 7, 5],
    idea: "Versos cortos que alternan siete y cinco sílabas; riman los pares.",
    musica: "Las sevillanas se cantan sobre seguidillas (con un estribillo de 5-7-5). El cambio de largo de verso le da su vaivén.",
    consejo: "Leela marcando el pulso con la mano: el verso de 5 cae siempre en el mismo lugar del compás." },
  { id: "romance", nombre: "Romance", medida: "octosílabos sin límite", rima: "asonante en los pares", plantilla: [8, 8, 8, 8, 8, 8, 8, 8],
    idea: "Una tira de octosílabos de largo libre: los impares quedan sueltos y los pares mantienen la misma asonancia de principio a fin.",
    musica: "Los romances viejos se cantaban; de ellos vienen el corrido mexicano y muchas canciones narrativas. Ideal para contar una historia.",
    consejo: "Elegí la asonancia al principio (por ejemplo, á-o: \"llano\", \"caballo\") y sostenela." },
  { id: "soneto", nombre: "Soneto", medida: "14 endecasílabos", rima: "ABBA ABBA CDC DCD", plantilla: [11, 11, 11, 11, 0, 11, 11, 11, 11, 0, 11, 11, 11, 0, 11, 11, 11],
    idea: "Dos cuartetos y dos tercetos de once sílabas. Los cuartetos presentan y desarrollan; los tercetos dan el giro y el cierre.",
    musica: "No se canta, pero su arquitectura es la de una canción: estrofa, estrofa, puente que cambia de rumbo y final.",
    consejo: "Pensá el primer terceto como el puente de una canción: tiene que cambiar algo (el punto de vista, el tiempo, el tono)." },
  { id: "cuarteto", nombre: "Cuarteto", medida: "4 endecasílabos", rima: "ABBA", plantilla: [11, 11, 11, 11],
    idea: "La redondilla en arte mayor: cuatro endecasílabos de rima abrazada. Es la primera mitad del soneto.",
    musica: "El endecasílabo tiene acentos en 6ª y 10ª (o 4ª, 8ª y 10ª): marcalos y vas a sentir su pulso.",
    consejo: "Contá con la app y mirá dónde caen los acentos: si no hay acento en 6ª o en 4ª, el verso suena flojo." },
  { id: "serventesio", nombre: "Serventesio", medida: "4 endecasílabos", rima: "ABAB", plantilla: [11, 11, 11, 11],
    idea: "Cuatro endecasílabos con rima cruzada.", musica: "Más fluido que el cuarteto: la rima cruzada empuja hacia adelante.", consejo: "Usalo cuando el poema tiene que avanzar, no volver." },
  { id: "lira", nombre: "Lira", medida: "7-11-7-7-11", rima: "aBabB", plantilla: [7, 11, 7, 7, 11],
    idea: "Combina versos de 7 y de 11; la usaron Garcilaso, fray Luis y san Juan de la Cruz.",
    musica: "Alternar largos y cortos es como alternar frases de dos y de cuatro compases.", consejo: "Que el verso largo cierre cada idea." },
  { id: "terceto", nombre: "Terceto", medida: "3 endecasílabos", rima: "A-A", plantilla: [11, 11, 11], idea: "Tres endecasílabos; riman el primero y el tercero.", musica: "Encadenados (ABA BCB CDC…) forman los tercetos de Dante.", consejo: "El verso del medio prepara la rima del terceto siguiente." },
  { id: "quintilla", nombre: "Quintilla", medida: "5 octosílabos", rima: "dos rimas, sin pareado final", plantilla: [8, 8, 8, 8, 8], idea: "Cinco octosílabos con dos rimas; no pueden rimar tres seguidos ni terminar en pareado.", musica: "Da frases de cinco versos: una más que la copla, para estirar la tensión antes del cierre.", consejo: "Probá abaab o aabba." },
  { id: "haiku", nombre: "Haiku", medida: "5-7-5", rima: "sin rima", plantilla: [5, 7, 5],
    idea: "Tres versos breves que vienen de la tradición japonesa: una imagen concreta, casi siempre de la naturaleza o de una estación, y un corte que sorprende.",
    musica: "Entrena la economía: decir mucho con poco, como un motivo de tres notas.", consejo: "Nada de explicar: mostrá una sola imagen y dejá que el lector la complete." },
  { id: "libre", nombre: "Verso libre", medida: "sin medida fija", rima: "sin rima fija", plantilla: [],
    idea: "Sin medida ni rima obligadas: el ritmo lo dan la respiración, las repeticiones y el corte de cada verso.",
    musica: "Como un rubato: el pulso existe, pero lo maneja quien canta.", consejo: "Cortá el verso donde quieras que se respire. Leelo en voz alta y ajustá." },
];
const FORMA = id => FORMAS.find(f => f.id === id);
const NOMBRE_FORMA = id => FORMA(id)?.nombre || ({ soledad: "Soleá", sextilla: "Sextilla" })[id] || id;

// Antología: dominio público
const POEMAS = [
  { id: "becquer-liii", autor: "Gustavo Adolfo Bécquer", titulo: "Rima LIII", anio: 1871, forma: "Silva de 11 y 7", texto:
`Volverán las oscuras golondrinas
en tu balcón sus nidos a colgar,
y otra vez con el ala a sus cristales
jugando llamarán.

Pero aquellas que el vuelo refrenaban
tu hermosura y mi dicha a contemplar,
aquellas que aprendieron nuestros nombres...
¡esas... no volverán!`, nota: "Alterna endecasílabos y heptasílabos; riman en asonante aguda (á) los versos pares. Fijate cómo el verso corto funciona como un remate." },
  { id: "becquer-xxi", autor: "Gustavo Adolfo Bécquer", titulo: "Rima XXI", anio: 1871, forma: "Cuarteta de 11 y 7", texto:
`¿Qué es poesía?, dices mientras clavas
en mi pupila tu pupila azul.
¿Qué es poesía? ¿Y tú me lo preguntas?
Poesía... eres tú.`, nota: "Cuatro versos: la pregunta se repite y la respuesta llega en el verso más corto. El silencio de los puntos suspensivos es parte del ritmo." },
  { id: "machado-xxix", autor: "Antonio Machado", titulo: "Proverbios y cantares, XXIX", anio: 1912, forma: "Octosílabos (romance)", texto:
`Caminante, son tus huellas
el camino y nada más;
caminante, no hay camino,
se hace camino al andar.
Al andar se hace camino,
y al volver la vista atrás
se ve la senda que nunca
se ha de volver a pisar.
Caminante, no hay camino,
sino estelas en la mar.`, nota: "Octosílabos con rima aguda en á en los pares. Las repeticiones (caminante, camino, andar) funcionan como un motivo musical que vuelve variado." },
  { id: "lope-soneto", autor: "Lope de Vega", titulo: "Soneto de repente", anio: 1613, forma: "soneto", texto:
`Un soneto me manda hacer Violante,
que en mi vida me he visto en tanto aprieto;
catorce versos dicen que es soneto;
burla burlando van los tres delante.

Yo pensé que no hallara consonante,
y estoy a la mitad de otro cuarteto;
mas si me veo en el primer terceto,
no hay cosa en los cuartetos que me espante.

Por el primer terceto voy entrando,
y parece que entré con pie derecho,
pues fin con este verso le voy dando.

Ya estoy en el segundo, y aun sospecho
que voy los trece versos acabando;
contad si son catorce, y está hecho.`, nota: "Un soneto que explica cómo se hace un soneto mientras se escribe. Ideal para aprender la forma: contá con la app y mirá el esquema ABBA ABBA CDC DCD." },
  { id: "quevedo-amor", autor: "Francisco de Quevedo", titulo: "Amor constante más allá de la muerte", anio: 1648, forma: "soneto", texto:
`Cerrar podrá mis ojos la postrera
sombra que me llevare el blanco día,
y podrá desatar esta alma mía
hora a su afán ansioso lisonjera;

mas no de esotra parte en la ribera
dejará la memoria, en donde ardía:
nadar sabe mi llama la agua fría,
y perder el respeto a ley severa.

Alma, a quien todo un dios prisión ha sido,
venas, que humor a tanto fuego han dado,
médulas, que han gloriosamente ardido,

su cuerpo dejará, no su cuidado;
serán ceniza, mas tendrá sentido;
polvo serán, mas polvo enamorado.`, nota: "El último verso es uno de los más citados del castellano. Mirá cómo el terceto final repite la estructura \"X serán, mas…\" para crecer hasta el cierre." },
  { id: "calderon-decima", autor: "Pedro Calderón de la Barca", titulo: "La vida es sueño (décima)", anio: 1635, forma: "decima", texto:
`Cuentan de un sabio que un día
tan pobre y mísero estaba,
que sólo se sustentaba
de unas hierbas que cogía.
¿Habrá otro, entre sí decía,
más pobre y triste que yo?;
y cuando el rostro volvió
halló la respuesta, viendo
que iba otro sabio cogiendo
las hierbas que él arrojó.`, nota: "Una décima espinela perfecta: abbaaccddc, con la pausa después del cuarto verso y un remate que da vuelta la historia." },
  { id: "marti-i", autor: "José Martí", titulo: "Versos sencillos, I (comienzo)", anio: 1891, forma: "cuarteta", texto:
`Yo soy un hombre sincero
de donde crece la palma,
y antes de morirme quiero
echar mis versos del alma.`, nota: "Cuarteta abab. Estos versos se cantan en \"Guantanamera\": probá cantarlos sobre la grilla." },
  { id: "marti-xxxix", autor: "José Martí", titulo: "Versos sencillos, XXXIX", anio: 1891, forma: "redondilla", texto:
`Cultivo una rosa blanca
en julio como en enero,
para el amigo sincero
que me da su mano franca.

Y para el cruel que me arranca
el corazón con que vivo,
cardo ni ortiga cultivo:
cultivo la rosa blanca.`, nota: "Dos redondillas (abba). El último verso repite el primero: la forma se cierra sobre sí misma, como una canción que vuelve al tema." },
  { id: "hernandez-1", autor: "José Hernández", titulo: "Martín Fierro (comienzo)", anio: 1872, forma: "sextina-hernandiana", texto:
`Aquí me pongo a cantar
al compás de la vigüela,
que el hombre que lo desvela
una pena estraordinaria
como la ave solitaria
con el cantar se consuela.

Pido a los santos del cielo
que ayuden mi pensamiento;
les pido en este momento
que voy a cantar mi historia
me refresquen la memoria
y aclaren mi entendimiento.`, nota: "Sextinas: el primer verso libre y después aabba. \"Estraordinaria\" se lee con sinéresis (tra-or en una sílaba) para que el verso dé ocho: la app lo marca." },
  { id: "hernandez-hermanos", autor: "José Hernández", titulo: "La vuelta de Martín Fierro (consejos)", anio: 1879, forma: "sextina-hernandiana", texto:
`Los hermanos sean unidos
porque esa es la ley primera;
tengan unión verdadera
en cualquier tiempo que sea,
porque si entre ellos pelean
los devoran los de ajuera.`, nota: "Una de las estrofas más citadas del poema. Rima: libre, a, a, b (asonante é-a), b, a." },
  { id: "sorjuana-hombres", autor: "Sor Juana Inés de la Cruz", titulo: "Hombres necios (comienzo)", anio: 1689, forma: "redondilla", texto:
`Hombres necios que acusáis
a la mujer sin razón,
sin ver que sois la ocasión
de lo mismo que culpáis:

si con ansia sin igual
solicitáis su desdén,
¿por qué queréis que obren bien
si las incitáis al mal?`, nota: "Redondillas (abba) con rimas agudas: cada verso termina con acento y la app le suma una sílaba." },
  { id: "lorca-jinete", autor: "Federico García Lorca", titulo: "Canción de jinete", anio: 1927, forma: "Octosílabos con estribillo", texto:
`Córdoba.
Lejana y sola.

Jaca negra, luna grande,
y aceitunas en mi alforja.
Aunque sepa los caminos
yo nunca llegaré a Córdoba.

Por el llano, por el viento,
jaca negra, luna roja.
La muerte me está mirando
desde las torres de Córdoba.

¡Ay qué camino tan largo!
¡Ay mi jaca valerosa!
¡Ay que la muerte me espera,
antes de llegar a Córdoba!

Córdoba.
Lejana y sola.`, nota: "Lorca escribe como se canta: un estribillo que abre y cierra, coplas de octosílabos con asonancia ó-a y la palabra \"Córdoba\" (esdrújula) que vuelve al final de cada estrofa." },
  { id: "dario-sonatina", autor: "Rubén Darío", titulo: "Sonatina (comienzo)", anio: 1896, forma: "Alejandrinos", texto:
`La princesa está triste... ¿qué tendrá la princesa?
Los suspiros se escapan de su boca de fresa,
que ha perdido la risa, que ha perdido el color.
La princesa está pálida en su silla de oro,
está mudo el teclado de su clave sonoro,
y en un vaso, olvidada, se desmaya una flor.`, nota: "Alejandrinos: catorce sílabas partidas en dos mitades de siete (la app marca la cesura). El título ya es musical: Darío buscaba que el verso sonara como una pieza." },
  { id: "dario-cancion", autor: "Rubén Darío", titulo: "Canción de otoño en primavera (comienzo)", anio: 1905, forma: "Eneasílabos", texto:
`Juventud, divino tesoro,
¡ya te vas para no volver!
Cuando quiero llorar, no lloro...
y a veces lloro sin querer...`, nota: "Versos de nueve sílabas, poco comunes, con rima cruzada. El estribillo vuelve varias veces en el poema completo, como en una canción." },
  { id: "storni-blanca", autor: "Alfonsina Storni", titulo: "Tú me quieres blanca (comienzo)", anio: 1918, forma: "Hexasílabos", texto:
`Tú me quieres alba,
me quieres de espumas,
me quieres de nácar.
Que sea azucena
sobre todas, casta.
De perfume tenue.
Corola cerrada.`, nota: "Versos de seis sílabas, cortos y cortantes, con asonancia á-a. La repetición de \"me quieres\" arma un crescendo." },
  { id: "app-haiku", autor: "Ejemplo de la app", titulo: "Haiku de la guitarra", anio: null, forma: "haiku", texto:
`Cae la tarde,
la guitarra en la silla
guarda el silencio.`, nota: "Escrito para la app como ejemplo de 5-7-5: una imagen concreta y un corte." },
];

// Figuras: las literarias y, cuando existe, su pariente musical (ver el libro de Marín en Libros)
const FIGURAS = [
  { n: "Anáfora", d: "Repetir la misma palabra al comienzo de varios versos.", ej: "\"me quieres alba, / me quieres de espumas, / me quieres de nácar\" (Storni).", mus: "En música, una secuencia que arranca siempre igual: la retórica barroca la llama también anáfora." },
  { n: "Aliteración", d: "Repetir un mismo sonido consonante para crear un efecto.", ej: "\"en el silencio sólo se escuchaba / un susurro de abejas que sonaba\" (Garcilaso).", mus: "Equivale a insistir en un mismo color o articulación." },
  { n: "Metáfora", d: "Nombrar una cosa con el nombre de otra con la que comparte algo.", ej: "\"nadar sabe mi llama la agua fría\" (Quevedo): el amor es una llama.", mus: "El madrigalismo: dibujar con la música lo que dice el texto (una escala que sube en la palabra \"cielo\")." },
  { n: "Hipérbaton", d: "Alterar el orden habitual de las palabras.", ej: "\"Cerrar podrá mis ojos la postrera / sombra\" (Quevedo).", mus: "Como una frase que empieza por el final del motivo: obliga a escuchar con atención." },
  { n: "Encabalgamiento", d: "La frase no termina con el verso y sigue en el siguiente.", ej: "\"la postrera / sombra que me llevare el blanco día\" (Quevedo).", mus: "Una frase musical que pasa por encima de la barra de compás o de la cadencia esperada." },
  { n: "Epífora", d: "Repetir una palabra al final de varios versos.", ej: "\"Córdoba\" al final de cada estrofa de la Canción de jinete (Lorca).", mus: "El estribillo o la cadencia que vuelve siempre igual." },
  { n: "Paralelismo", d: "Repetir una misma estructura con palabras distintas.", ej: "\"serán ceniza, mas tendrá sentido; / polvo serán, mas polvo enamorado\" (Quevedo).", mus: "Pregunta y respuesta: dos frases con el mismo ritmo y otra altura." },
  { n: "Antítesis", d: "Poner juntas dos ideas contrarias.", ej: "\"Cuando quiero llorar, no lloro... / y a veces lloro sin querer\" (Darío).", mus: "Contraste de dinámica o de modo (mayor y menor) en dos frases seguidas." },
  { n: "Hipérbole", d: "Exagerar para expresar con fuerza.", ej: "\"polvo serán, mas polvo enamorado\": el amor sobrevive a la muerte.", mus: "El clímax: llevar un registro o una dinámica al extremo." },
  { n: "Pregunta retórica", d: "Preguntar sin esperar respuesta, para afirmar algo.", ej: "\"¿Qué es poesía? ¿Y tú me lo preguntas?\" (Bécquer).", mus: "La interrogatio barroca: una frase que termina en suspenso (semicadencia)." },
  { n: "Sinestesia", d: "Mezclar sensaciones de distintos sentidos.", ej: "\"está mudo el teclado de su clave sonoro\" (Darío) juega con sonido y silencio.", mus: "Hablar de \"colores\" de un acorde o de un sonido \"cálido\"." },
  { n: "Onomatopeya", d: "Imitar un sonido con palabras.", ej: "El \"tic, tac\" de un reloj, el \"tolón\" de una campana.", mus: "La imitación de pájaros, campanas o pasos en la música descriptiva." },
];

// Consignas: una por día
const CONSIGNAS = [
  { t: "Escribí una copla sobre el instrumento que tocás hoy.", forma: "copla" },
  { t: "Cuatro octosílabos que empiecen todos con la misma palabra (anáfora).", forma: "cuarteta" },
  { t: "Un haiku sobre un sonido que escuchaste esta mañana.", forma: "haiku" },
  { t: "Escribí la letra de un estribillo de cuatro versos y cantalo sobre la grilla en 6/8.", forma: "copla" },
  { t: "Una redondilla que termine con el mismo verso con que empieza.", forma: "redondilla" },
  { t: "Contá algo que te pasó esta semana en un romance de ocho versos con asonancia á-o.", forma: "romance" },
  { t: "Describí un acorde (por ejemplo, un maj7) sin nombrarlo: sólo con imágenes.", forma: "libre" },
  { t: "Una décima sobre volver a practicar después de mucho tiempo.", forma: "decima" },
  { t: "Tres versos libres: uno largo, uno corto y uno muy largo. Leelos en voz alta.", forma: "libre" },
  { t: "Una seguidilla (7-5-7-5) para una melodía en 3/4.", forma: "seguidilla" },
  { t: "Tomá un verso de la antología y escribí la respuesta, con la misma medida y rima.", forma: null },
  { t: "Escribí la primera estrofa de una zamba: dos coplas que pinten un paisaje.", forma: "copla" },
  { t: "Una copla con una pregunta retórica en el último verso.", forma: "copla" },
  { t: "Un cuarteto de endecasílabos con acento en la sexta sílaba en los cuatro versos.", forma: "cuarteto" },
  { t: "Cuatro versos con encabalgamiento: que ninguna frase termine donde termina el verso.", forma: "libre" },
  { t: "Un haiku sobre tu lugar de práctica.", forma: "haiku" },
  { t: "Una cuarteta con rimas agudas (palabras terminadas en -ar, -er, -or).", forma: "cuarteta" },
  { t: "Escribí sobre una canción que te marcó, sin decir cuál es.", forma: "libre" },
  { t: "Una sextina como la del Martín Fierro presentándote a vos mismo.", forma: "sextina-hernandiana" },
  { t: "Dos versos que se contradigan (antítesis) y dos que lo resuelvan.", forma: "cuarteta" },
  { t: "Reescribí la letra de una canción que te guste con otras palabras y la misma métrica.", forma: null },
  { t: "Un soneto en una semana: hoy, sólo el primer cuarteto.", forma: "cuarteto" },
  { t: "Una copla con onomatopeyas de instrumentos.", forma: "copla" },
  { t: "Escribí un estribillo de dos versos que puedas repetir tres veces sin que canse.", forma: "libre" },
  { t: "Un haiku de invierno, uno de verano: la misma imagen en dos estaciones.", forma: "haiku" },
  { t: "Una redondilla que use una metáfora musical para hablar de otra cosa.", forma: "redondilla" },
  { t: "Ocho versos de romance que cuenten una historia de un músico callejero.", forma: "romance" },
  { t: "Escribí cuatro versos para cantar sobre la progresión I-vi-IV-V.", forma: "cuarteta" },
  { t: "Leé un poema de la antología en voz alta tres veces y anotá qué cambió en cada lectura.", forma: null },
  { t: "Una quintilla sobre la disciplina: lo que cuesta y lo que da.", forma: "quintilla" },
];
