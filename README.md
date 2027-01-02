# Estudio Musical

App web instalable (PWA) para estudiar, practicar, componer y registrar el avance. Está publicada en https://pieromusica.github.io/estudio-musical/ y se está llevando de a etapas a la versión 2.0.

La navegación se agrupa en **Practicar** (Hoy, Entrenar, Partituras, Canciones), **Estudiar** (Asistente, Libros, Cursos, Mapa mental, Componer, Referentes, Acordes, Bocetos), **Letras** (Poesía, Lectura) y **Progreso** (Niveles, Registro). En el celu la barra inferior muestra Hoy, Entrenar, Partituras, Libros y "Más".

## Cómo abrirla
- **En la compu, ya:** doble clic en `index.html`. Funciona todo menos la instalación offline.
- **Para instalarla en el celu y la compu** hay que servirla desde una dirección https (por ejemplo GitHub Pages, Netlify o Vercel). Después, en el navegador: menú → "Instalar app" / "Agregar a pantalla de inicio".

## Qué hay
- **Hoy:** rutina generada según tu nivel en cada área y el instrumento del día (piano, guitarra, bajo o producción), con temporizador, metrónomo, tareas y práctica libre. Los bloques suman exactamente el tiempo elegido. «Listo» anota el tiempo real: el del temporizador o, si no se usó, los minutos que escribas. El punto de nivel se suma si practicaste al menos la mitad del bloque.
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
- **Canciones:** cifrados propios y de los cancioneros, con tonalidad, funciones, transporte, grilla de tempo, letra traducida al lado y Spotify.
- **Mandar canciones desde Spotify:** con la extensión de Chrome/Edge (`extension/`), Compartir en Android o un enlace pegado. Si la canción ya está en tus canciones, cancioneros o armonías, se abre; si no, la app saca los acordes escuchándola (micrófono o audio de la compu). El audio no se graba ni sale del dispositivo. Reconoce mayores, menores, 7, m7, maj7 y sus4; hay que revisar el resultado. También se puede elegir entre las versiones de La Cuerda (con la extensión), traer lo que se ve en Cifra Club o Ultimate Guitar, o armar el cifrado con el MIDI que se baja de Songsterr Plus (la app no consulta Songsterr: no admite pedidos automáticos).
- **Asistente:** preguntas de música y búsqueda de canciones. Usa la clave de Claude de cada persona, guardada sólo en su dispositivo.
- **Cursos:** videos de cursos desde una carpeta de la computadora, con avance y notas.
- **Mapa mental, Componer y Referentes:** mapa de la teoría, asistente de composición con los libros (no necesita clave) y compositores con sus obras.
- **Letras:** Poesía (métrica en castellano, formas, antología) y Lectura (libros, citas, tiempo de lectura y lector .epub).
- **Registro:** racha (mínimo 10 min por día), calendario de 12 semanas, minutos por área, notas de cada sesión, exportar e importar una copia. Al importar se revisa el archivo antes de cambiar nada y lo que había queda guardado para volver atrás.

## Archivos
- `content.js`: todo el plan de estudio (objetivos y ejercicios). Es el archivo a editar para cambiar contenidos.
- `audio.js`: síntesis de sonido, metrónomo y lectura de cifrados.
- `app.js`: datos, rutina, navegación y pantallas de Hoy, Niveles, Oído, Bocetos y Registro.
- `sesion.js`: ingreso con email y contraseña (Firebase Authentication por REST).
- `cuentas.js`: cuenta activa y sincronización con la nube (Firestore por REST).
- `ingreso.js`, `perfil.js`, `administracion.js`: pantallas de ingreso, «Tu cuenta» y el panel Cuentas.
- `cuenta-anterior.js`: cuentas viejas por nombre y cómo pasan a email. Se quita cuando la base anterior esté cerrada y pasada.
- `firebase/`: reglas de acceso a la nube. `firestore.rules` son las definitivas; `firestore-transicion.rules` deja abierta la base anterior mientras se pasa la cuenta. Se publican a mano en la consola de Firebase.
- `entrada.js`: teclado MIDI (Web MIDI) y teclado de la compu.
- `cascada.js`: animación de notas que caen y partículas.
- `libros-datos.js`: contenido de los libros (resúmenes, ejemplos, ejercicios, preguntas). Para sumar un libro se agrega un objeto a `LIBROS`.
- `libros.js`: pantallas de libros, lector de PDF y herramientas de los capítulos.
- `ritmo.js`: generador de ejercicios rítmicos, partitura de una línea y puntaje.
- `acordes.js`: buscador de acordes y "¿Qué acorde es?".
- `partituras.js`: lector de MIDI/MusicXML, reproductor y explicación gráfica. La partitura se dibuja con OpenSheetMusicDisplay (`lib/`, licencia BSD-3). Los PDF se muestran con pdf.js (`lib/`, licencia Apache 2.0).
- `canciones.js`, `grilla.js`, `traduccion.js`, `revisar.js`, `spotify.js`, `armonias-datos.js`: Canciones.
- `asistente.js`, `compositor.js`, `componer.js`, `arreglo.js`, `mapa.js`: asistente, composición y mapa.
- `cursos.js`, `biblioteca.js`, `referentes.js` (con sus archivos `-datos`): cursos, biblioteca y referentes.
- `poesia.js`, `metrica.js`, `lectura.js`: Letras.
- `sw.js`: lista de archivos para usar la app sin conexión. Al agregar un archivo o publicar cambios hay que actualizarla y subir el número de `CACHE`.
- `programa-windows/`: programa que queda junto al reloj y manda lo que suena en el programa de Spotify (Ctrl + Alt + M). Cómo compilarlo está en `instalador.nsi`; GitHub lo arma y lo prueba en Windows con cada cambio.
- `recibir.js`, `escucha-acordes.js`: canciones que llegan de Spotify y acordes sacados de oído. `extension/`: la extensión (si se cambia, rehacer el .zip: `cd extension && rm *.zip && zip -qr estudio-musical-spotify.zip estudio-musical-spotify`).
- `pruebas/`: pruebas automáticas (ver abajo). No forman parte de la app.
- `DESIGN.md`: sistema de diseño.

## Datos
- Cada cuenta es un solo conjunto de datos: se guarda en el navegador (localStorage) y se copia a la nube (Firestore, documento `datos/{uid}`). Los PDF, libros y videos quedan sólo en el dispositivo.
- **Quién puede ver qué** lo deciden las reglas del servidor, no la app:

| Colección | Qué tiene | Quién lee | Quién escribe |
|---|---|---|---|
| `datos/{uid}` | todo el progreso | su dueño | su dueño (el administrador sólo puede borrar el de una cuenta de baja) |
| `perfiles/{uid}` | nombre y última actividad | su dueño y el administrador | su dueño |
| `permisos/{uid}` | `admin` y `profesor` (true o false) | su dueño | nadie desde la app: se cambia en la consola |
| `bajas/{uid}` | cuentas suspendidas | su dueño y el administrador | el administrador |
| `cuentas/{nombre}` | la base anterior, sin contraseña | nadie, una vez publicadas las reglas definitivas | nadie |

- Hace falta tener el email confirmado para leer o guardar en la nube. La contraseña va directo a Firebase y no se guarda en el dispositivo; queda una credencial que renueva el ingreso (`estudio-musical-sesion`).
- La clave de Claude, el chat del asistente y las composiciones viven sólo en cada dispositivo, separados por cuenta.
- **Paso de una cuenta anterior:** se copia, se vuelve a leer de la nube y se compara. Hasta aceptar, el documento nuevo queda con `paso: "copiando"` y se sigue usando la anterior, que nunca se modifica.
- Todo lo que llega de la nube, de un archivo o del propio dispositivo pasa por `prepararDatos` (en `app.js`), que revisa la estructura y limpia los valores. Un campo nuevo que sea número o identificador se agrega a `CAMPOS_NUMERO` o `CAMPOS_INTERNOS`. Los textos se muestran siempre con `esc()`.
- Si una cuenta no se puede leer, no se pisa: se avisa y no se sube nada hasta poder leerla.
- Con el temporizador en marcha se guarda sólo en el dispositivo. A la nube se sube al pausar, al terminar cada bloque o al salir de la app.
- **Límite conocido:** si se usan dos dispositivos a la vez, el último que guarda pisa al otro. Se resuelve en la etapa 3 de la versión 2.0 (guardado por registro).

## Pruebas
Con [Node](https://nodejs.org) y Playwright instalados (`npm i -g playwright && npx playwright install chromium`):

```
NODE_PATH=$(npm root -g) node pruebas/correr.js            # todo, en menos de un minuto
NODE_PATH=$(npm root -g) node pruebas/correr.js rutina     # sólo los casos con "rutina" en el nombre
NODE_PATH=$(npm root -g) node pruebas/correr.js --respaldo copia.json   # además, restaura un respaldo
```

Recorren las 17 pantallas y los flujos principales en celular (390 px) y computadora (1366 px), y repiten los errores ya corregidos para que no vuelvan. Usan una nube falsa en memoria y el navegador no tiene salida a internet, así que no pueden tocar cuentas reales. Los respaldos tienen datos personales: nunca se guardan en este repositorio, que es público.

Las cuentas se prueban además contra los emuladores oficiales de Firebase, con las reglas de verdad (necesitan Java y `npm i -g firebase-tools`; usan el proyecto inventado `demo-estudio`):

```
cd firebase && firebase emulators:start --only auth,firestore --project demo-estudio
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node pruebas/reglas.js
NODE_PATH=$(npm root -g) node pruebas/correr.js --emulador
```
