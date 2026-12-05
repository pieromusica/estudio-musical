# Sistema de diseño · Estudio Musical

Referencia: herramienta de gestión de tareas clara (estilo Refero/Linear), elegida por el usuario.
Personalidad: **clara, ordenada, silenciosa**. La app es un cuaderno de estudio, no un juego: la música la ponés vos.

## Principios
1. Mucho blanco y líneas finas en vez de tarjetas con sombra.
2. Un solo color de acento (azul) para acciones y selección. El resto, grises.
3. El color de cada área aparece solo como un punto o una barra fina, nunca de fondo.
4. Íconos de línea (trazo 1.75 px). Nada de emojis en la interfaz.
5. Las listas se ven como tablas: filas con check circular, separadas por una línea.

## Colores (modo claro)
| Rol | Valor |
|---|---|
| Fondo principal | `#ffffff` |
| Barra lateral / superficies suaves | `#f4f4f2` |
| Texto | `#1f2328` |
| Texto secundario | `#8b9098` |
| Líneas | `#ebebe8` |
| Acento | `#2b6fe8` (hover `#1f5fd6`, fondo suave `#eaf1fd`) |
| Éxito / error | `#2f9e6b` / `#d9534f` |
| Áreas | Técnica `#4f86e8` · Teoría `#9a6fdc` · Oído `#2f9e6b` · Armonía `#e08a2e` · Composición `#df5f8a` |

## Tipografía
- Sistema: `Inter, system-ui, -apple-system, "Segoe UI", Roboto`.
- Título de página 26/600 · Sección 17/600 · Texto 15/400 · Secundario 13/400.
- Números grandes (temporizador) con cifras tabulares, peso 300, 64 px.

## Espaciado y forma
- Escala: 4 · 8 · 12 · 16 · 24 · 32 · 48.
- Radios: botones y campos 8 px, contenedores 12 px, selección de navegación 8 px.
- Filas de lista: 52 px de alto, separador 1 px.
- Sombras: solo para elementos flotantes (avisos), `0 8px 24px rgb(0 0 0 / .08)`.

## Componentes
- **Navegación:** en compu, barra lateral gris de 232 px; el ítem activo es una píldora azul con texto blanco. En celu, barra inferior blanca y el activo en azul.
- **Pestañas internas:** texto gris, la activa en azul con subrayado de 2 px.
- **Botón primario:** azul lleno, texto blanco. **Secundario:** blanco con borde.
- **Check:** círculo de 20 px con borde gris; hecho = tilde azul y texto tachado gris.
- **Encabezado de sección:** chevron + título en negrita, como "Pendientes / Hechos".
