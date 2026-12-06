# Estudio Musical · versión 1

App web instalable (PWA) para retomar el estudio: rutina diaria, niveles por área, oído, lectura rítmica, partituras, libros, buscador de acordes, bocetos y registro.

La navegación se agrupa en **Practicar** (Hoy, Entrenar, Partituras), **Estudiar** (Libros, Acordes, Bocetos) y **Progreso** (Niveles, Registro). En el celu la barra inferior muestra Hoy, Entrenar, Partituras, Libros y "Más".

## Cómo abrirla
- **En la compu, ya:** doble clic en `index.html`. Funciona todo menos la instalación offline.
- **Para instalarla en el celu y la compu** hay que servirla desde una dirección https (por ejemplo GitHub Pages, Netlify o Vercel). Después, en el navegador: menú → "Instalar app" / "Agregar a pantalla de inicio".

## Qué hay
- **Hoy:** rutina generada según tu nivel en cada área y el instrumento del día (piano, guitarra, bajo o producción), con temporizador, metrónomo, tareas y práctica libre.
- **Niveles:** 6 escalones por área (Reactivación → Aplicación). Se sube con 6 bloques practicados y confirmando los objetivos. Ningún área puede pasar más de un nivel a la más baja. Oído además exige 80% en los últimos 20 ejercicios.
- **Más para hoy:** debajo de la rutina, accesos al ejercicio de ritmo que toca, al capítulo de libro que sigue y a un acorde del día.
- **Entrenar → Ritmo:** lectura rítmica en 9 niveles (negras y blancas, corcheas, silencios, semicorcheas, ligaduras, contratiempo, síncopa, puntillo y tresillos, 6/8), en 2/4, 3/4 y 4/4, con ejercicios de 8 compases que se generan sin fin. Se escucha, se toca encima (pantalla, barra espaciadora o teclado MIDI) y la app colorea cada nota según lo justa que fue, con porcentaje y tendencia a adelantarse o atrasarse. Tiene calibración de demora para parlantes Bluetooth. Superar un ejercicio con 85% suma a Teoría.
- **Libros:** resúmenes con palabras propias de *Composición Integral* (Mauro De María), *Fraseología* (Carlos Vega) y *Armonía* (Walter Piston). Cada capítulo tiene la idea central, el resumen, ejemplos para escuchar, un ejercicio para aplicar (que se puede mandar a Tareas o a Bocetos), preguntas para comprobar y notas propias. Algunos capítulos traen herramientas: las dimensiones de la música, el generador de puntos cardinales, series dodecafónicas, el mapa de progresiones de Piston y un entrenador de fórmulas de la frase (anacrúsica, tética, acéfala; masculina, femenina, atélica). Los PDF de los libros se vinculan en cada dispositivo y se leen dentro de la app (no se suben a ningún lado).
- **Acordes:** buscador para guitarra (posiciones calculadas con digitación y cejilla, diagrama con dedos, notas o grados, mapa en todo el diapasón), piano (inversiones) y bajo. Acepta cifrado escrito (F#m7, Sib7, Do/Mi). Modo "¿Qué acorde es?": se arma en el diapasón o en el teclado (también con teclado MIDI) y la app lo nombra.
- **Oído:** intervalos (asc/desc/juntos), acordes, escalas y progresiones, con audio generado en el navegador.
- **Partituras:** abre MIDI (.mid) y MusicXML (.musicxml, .xml, .mxl). Dibuja la partitura, la reproduce con cursor, tempo regulable, bucle de compases y cada mano por separado, y explica gráficamente qué se toca: teclado, diapasón de guitarra o bajo, piano roll, nombre del acorde, grado y función en la tonalidad. Se puede avanzar paso a paso.
- **PDF:** se abren para leer y practicar (zoom, modo atril a pantalla completa, pasar página con flechas, espacio o pedal Bluetooth). Para que la app los toque y explique hay que pasarlos a MusicXML (MuseScore → Importar PDF, o Audiveris); si abrís el MusicXML con el PDF abierto, quedan los dos para comparar.
- **Teclado MIDI:** botón "Conectar teclado MIDI" (Chrome o Edge en compu o Android; Safari/iPhone no soportan MIDI). Lo que tocás se marca en el teclado, suena (se puede apagar) y respeta el pedal. Si no tenés teclado a mano, el de la compu sirve (A W S E D F T G Y H U J K).
- **Modo práctica:** la reproducción espera a que toques las notas de tu mano (derecha, izquierda o las dos) y cuenta aciertos y errores; la otra mano la toca la app.
- **Cascada:** vista oscura con notas que caen como cristales hacia el teclado, brillo y partículas al sonar; lo que tocás sube desde las teclas. Funciona también sin partitura ("Tocar libre") y a pantalla completa.
- **Bocetos:** progresión de acordes que se puede escuchar (acepta C, Am7, Bbmaj7, G7b9, Dm7b5, C/E y también Do, Lam, Solb), análisis por grados, notas y letra.
- **Registro:** racha (mínimo 10 min por día), calendario de 12 semanas, minutos por área, notas de cada sesión, exportar/importar copia.

## Archivos
- `content.js`: todo el plan de estudio (objetivos y ejercicios). Es el archivo a editar para cambiar contenidos.
- `audio.js`: síntesis de sonido, metrónomo y lectura de cifrados.
- `app.js`: pantallas y datos.
- `entrada.js`: teclado MIDI (Web MIDI) y teclado de la compu.
- `cascada.js`: animación de notas que caen y partículas.
- `libros-datos.js`: contenido de los libros (resúmenes, ejemplos, ejercicios, preguntas). Para sumar un libro se agrega un objeto a `LIBROS`.
- `libros.js`: pantallas de libros, lector de PDF y herramientas de los capítulos.
- `ritmo.js`: generador de ejercicios rítmicos, partitura de una línea y puntaje.
- `acordes.js`: buscador de acordes y "¿Qué acorde es?".
- `partituras.js`: lector de MIDI/MusicXML, reproductor y explicación gráfica. La partitura se dibuja con OpenSheetMusicDisplay (`lib/`, licencia BSD-3). Los PDF se muestran con pdf.js (`lib/`, licencia Apache 2.0).
- `DESIGN.md`: sistema de diseño.

## Datos y futuro modo profesor
Se guardan en el navegador del dispositivo (localStorage). El modelo ya tiene `usuarios` con `rol` y `profesorId`, progreso y sesiones por `usuarioId`, y tareas con `asignadaA` / `asignadaPor`, para que más adelante un profesor pueda asignar tareas sin rehacer la estructura. Para sincronizar entre dispositivos hoy: Registro → Exportar / Importar.

## Instalador para Windows
`instalador-windows/instalador.nsi` arma `Instalar-Estudio-Musical.exe` (`makensis instalador.nsi`). Crea accesos directos en el escritorio y el menú Inicio que abren la app publicada en ventana propia con Chrome o Edge, sin permisos de administrador, y aparece en "Aplicaciones instaladas" para desinstalarla.
