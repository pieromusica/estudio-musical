# Sistema de diseño · Estudio Musical

Referencia elegida por el usuario (6 dic 2026): la app **DailyArt** vista en Refero. Se toma su lenguaje (títulos serif de alto contraste, rojo carmín para la acción, imágenes grandes, opciones en bloques suaves), no sus marcas ni imágenes.
Personalidad: **editorial, cálida, sofisticada**. Un cuaderno de estudio con papel tibio y retratos de quienes hicieron la música.

## Principios
1. Papel cálido de fondo (nunca blanco puro de página); las tarjetas son un blanco tibio con sombra suave.
2. Un solo color de acción: rojo carmín. El resto, neutros cálidos.
3. Títulos en serif (Playfair Display); todo lo demás en sans (Inter / sistema).
4. Las imágenes (retratos) van grandes y sin marco, con su crédito encima.
5. El color de cada área aparece sólo como punto o barra fina.
6. Íconos de línea (1.75 px). Nada de emojis en la interfaz.
7. Nunca `confirm/prompt/alert` del navegador: siempre la ventana propia (`dialogo`, `confirmar`, `avisar` en app.js).

## Colores
| Rol | Valor |
|---|---|
| Fondo (papel) | `#fbf8f3` |
| Tarjetas | `#fffefc` |
| Barra lateral / superficies suaves | `#f2ede5` (hover `#e9e2d6`) |
| Texto | `#1c1714` · secundario `#7f766b` |
| Líneas | `#ebe4d9` · fuertes `#d8cebf` |
| Acción (carmín) | `#c8102e` (hover `#a30c25`, fondo suave `#fcecee`) |
| Éxito / error | `#2f8a5e` / `#c2453f` |
| Áreas | Técnica `#4a6fb5` · Teoría `#8a5cb0` · Oído `#3d8a5f` · Armonía `#c98232` · Composición `#c8507e` |

## Tipografía
- Títulos: `Playfair Display` 700 (lib/playfair.woff2, OFL, subconjunto latino), cifras de forro (`lining-nums`).
- Texto: `Inter, system-ui, "Segoe UI", Roboto`.
- Página 32 · Sección 18 · Texto 15 · Secundario 13. Temporizador 72, nombre de acorde 44.
- Rótulos de grupo: 11 px, mayúsculas, espaciado .12em.

## Forma, sombras y movimiento
- Radios: botones y campos 10 px, tarjetas 16 px, ventanas 22 px (en celu, hoja desde abajo de 24 px).
- Sombra de tarjeta `--sombra` (dos capas tibias). Sombra flotante `--sombra-flota` para ventanas, hoja "Más", avisos y reproductores.
- Fondo de ventanas: marrón translúcido con desenfoque.
- Tacto: todo lo tocable se achica a 0.97 al presionarlo; entradas con curva `cubic-bezier(.2,.9,.25,1)`.

## Época (pedido del usuario: "más diseños de época")
- Papel con grano sutil (`--grano`, ruido SVG) en el fondo, la barra lateral, ventanas y hoja.
- Oro viejo `#b08d4f` sólo para filetes y ornamentos; paspartú `#f6efe2`.
- Bajo cada título de página: filete – rombo – filete en oro. Los `h2` llevan un rombo chico.
- Rótulos de grupo de la navegación en Playfair cursiva.
- Retratos: lámina con paspartú crema y doble filete dorado, foto con un leve sepia; medallones ovalados con aro dorado; leyenda en cursiva.
- Biografías con capitular carmín; citas en Playfair cursiva con comillas grandes de imprenta.
- Referentes abre con una "galería del día" de 6 retratos enmarcados (3 en celu).
- Tapas de libros con filete dorado interior.

## Componentes
- **Navegación:** compu, barra lateral cálida de 240 px con grupos; el activo es una tarjeta blanca con ícono carmín. Celu, barra inferior translúcida; el activo con ícono carmín.
- **Botón primario:** carmín lleno con sombra roja suave. **Secundario:** tarjeta con borde. **Peligro:** rojo de error lleno.
- **Selector compacto (pills):** grupo gris cálido; la opción activa es blanca con contorno y texto carmín (como la opción elegida en DailyArt).
- **Pestañas internas:** texto gris, la activa carmín con subrayado de 2 px.
- **Retratos (Referentes):** se piden a Wikipedia (`pageimages`, sólo imágenes libres de Wikimedia Commons), se guardan en el dispositivo (`estudio-musical-fotos`) y llevan enlace "Foto: Wikimedia Commons" al archivo. Sin foto, iniciales.
- **Referente del día (Hoy):** tarjeta con retrato a la izquierda, etiqueta "Referente del día", nombre en serif y una cita.
- **Diagramas** (acordes, diapasón, teclado): líneas grises, puntos negros, la fundamental en carmín.
- **Formularios de ingreso:** una columna de hasta 400 px, rótulo arriba de cada campo, foco con borde carmín, un solo botón primario a todo el ancho y las otras opciones abajo en gris. El error va entre los campos y el botón, en una línea, y dice qué hacer.
- **Vacíos:** recuadro punteado con ícono, título y qué hacer.
- **Excepción:** la Cascada usa fondo oscuro, sólo dentro de su lienzo; el lector de Lectura ofrece tema Noche y Sepia sólo dentro de la página de lectura.
