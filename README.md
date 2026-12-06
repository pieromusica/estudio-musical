# Estudio Musical · versión 1

App web instalable (PWA) para retomar el estudio: rutina diaria, niveles por área, oído, bocetos y registro.

## Cómo abrirla
- **En la compu, ya:** doble clic en `index.html`. Funciona todo menos la instalación offline.
- **Para instalarla en el celu y la compu** hay que servirla desde una dirección https (por ejemplo GitHub Pages, Netlify o Vercel). Después, en el navegador: menú → "Instalar app" / "Agregar a pantalla de inicio".

## Qué hay
- **Hoy:** rutina generada según tu nivel en cada área y el instrumento del día (piano, guitarra, bajo o producción), con temporizador, metrónomo, tareas y práctica libre.
- **Niveles:** 6 escalones por área (Reactivación → Aplicación). Se sube con 6 bloques practicados y confirmando los objetivos. Ningún área puede pasar más de un nivel a la más baja. Oído además exige 80% en los últimos 20 ejercicios.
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
- `partituras.js`: lector de MIDI/MusicXML, reproductor y explicación gráfica. La partitura se dibuja con OpenSheetMusicDisplay (`lib/`, licencia BSD-3). Los PDF se muestran con pdf.js (`lib/`, licencia Apache 2.0).
- `DESIGN.md`: sistema de diseño.

## Datos y futuro modo profesor
Se guardan en el navegador del dispositivo (localStorage). El modelo ya tiene `usuarios` con `rol` y `profesorId`, progreso y sesiones por `usuarioId`, y tareas con `asignadaA` / `asignadaPor`, para que más adelante un profesor pueda asignar tareas sin rehacer la estructura. Para sincronizar entre dispositivos hoy: Registro → Exportar / Importar.
