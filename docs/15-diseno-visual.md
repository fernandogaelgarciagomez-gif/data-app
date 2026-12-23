# 15. Diseño visual

**Dirección:** sci-fi oscuro y **morado neón**, dinámico: nebulosas que se mueven, estrellas, un piso de cuadrícula en perspectiva, líneas de escaneo y paneles tipo HUD con bordes de luz. Inspirado en la estética de ciencia ficción del álbum *DATA* de Tainy como referencia de ambiente; no se copia su portada, logotipo ni tipografía. (Versión 2, 2026-10-29: Fer pidió morado y más movimiento; la versión 1 era cian.)

## Principios
1. **La partitura manda:** todo lo demás es secundario y más tenue.
2. **Luz = información:** el brillo más fuerte se usa para lo que importa ahora (tecla presionada, nota actual, resultado).
3. **Legible primero:** el efecto sci-fi nunca baja el contraste del texto ni de las notas.
4. **Siempre vivo, nunca molesto:** el fondo se mueve despacio todo el tiempo; las respuestas a lo que tocas son rápidas (150–450 ms). Con "reducir movimiento" del sistema, todo queda quieto.

## Paleta (tokens, en `src/index.css`)
| Token | Hex | Uso |
|---|---|---|
| `--fondo` | #08050F | Fondo general (negro violáceo) |
| `--superficie` | #110B1F | Tarjetas, paneles |
| `--superficie-2` | #1A1130 | Paneles elevados, teclado virtual |
| `--linea` | #2D2150 | Bordes, cuadrícula |
| `--texto` | #F0EBFF | Texto principal |
| `--texto-2` | #A197C9 | Texto secundario |
| `--primario` | #B46CFF | Acento principal (morado neón): botones, teclas presionadas, haces |
| `--secundario` | #FF4FD8 | Acento secundario (magenta): degradados, Do central, detalles |
| `--acento` | #42E8FF | Toque cian: visor y antena de Bit, órbitas |
| `--ok` | #3DFFA2 | A tiempo ✓ |
| `--tarde` | #FFC23D | Fuera de tiempo ◷ (en la cascada, ~) |
| `--error` | #FF4D6D | Error ✗ |
| `--omitida` | #8579A3 | Omitida ○ |
Contraste (medido el 2026-11-02): texto principal sobre fondo, 17.4:1; sobre `--superficie`, `--ok` 14.7:1, `--tarde` 11.9:1 y `--error` 6.0:1 y `--omitida` 4.8:1. Todos quedan en 4.5:1 o más, también sobre `--superficie-2` y `--fondo`.

## Movimiento
| Elemento | Efecto |
|---|---|
| Fondo | Nebulosas moradas, magenta y cian que se desplazan; estrellas que suben y titilan; piso de cuadrícula que avanza; líneas de escaneo |
| Cambio de pantalla | Barrido de luz de arriba abajo y entrada del contenido con desenfoque |
| Tarjetas | Borde de luz que gira solo al pasar el ratón (2026-12-23: con las 72 tarjetas de Canciones girando, un celular simulado bajaba a 20 cuadros por segundo), esquinas de mira, entrada escalonada, se elevan al pasar el ratón |
| Al tocar una nota | Haz de luz que crece sobre la tecla mientras la sostienes y sube flotando al soltarla; la nota aparece con un destello y anillos de onda |
| Indicador de conexión | Anillo que late (verde conectado, ámbar buscando, rojo con problema) |
| Inicio | Título con degradado que se desplaza, Bit flotando entre órbitas, ecualizador |

**Efectos (2026-12-23):** Ajustes → Pantalla → Efectos: Automático, Completos o Ligeros. En Ligeros el fondo queda quieto y sin desenfoque, los botones y títulos no laten y Bit se dibuja a 15 cuadros por segundo; las respuestas a lo que tocas siguen. En Automático, `src/ui/effects.ts` mide 1.2 s cada 8 s y pasa a Ligeros si dos muestras seguidas bajan de 40 cuadros por segundo, por ejemplo con el ahorro de batería. Dura hasta recargar la página.

**Mientras tocas (2026-12-23):** el fondo se queda quieto y vuelve a moverse 2.5 segundos después de la última nota (`pauseWhilePlaying` en `src/ui/effects.ts`), para que el equipo atienda primero lo que tocas. Al tocar se redibuja solo la tecla que cambia, no las 61 (`src/ui/VirtualKeyboard.tsx`).

## Partitura
- Pentagrama en líneas `--texto` al 85 % sobre `--superficie`; notas en `--texto`.
- Nota actual con halo cian; notas calificadas con su color de estado + forma.
- Número de compás solo al inicio de cada renglón: en cada compás se encimaba con la digitación de la primera nota.
- Opción "Papel": partitura con fondo claro para quien lea mejor así.

## Tipografía (licencia OFL, instaladas con `@fontsource` para funcionar sin internet)
| Uso | Fuente | Tamaño |
|---|---|---|
| Títulos y logotipo | Space Grotesk 600–700 | 24–40 px |
| Texto | Inter 400–500 | 16 px (mín. 14) |
| Datos (BPM, %, compás, nota) | JetBrains Mono 500 | 14–20 px |

Mínimo de 14 px en toda la interfaz (2026-11-02). Excepciones: los nombres dentro de las teclas del teclado virtual (7 a 11 px, según el ancho de la tecla) y de los bloques de la cascada (7 a 11 px; si ni así caben, no se muestran), la carita del avatar de oso, y el texto dentro de las imágenes y las partituras, que crece y se encoge con el dibujo.

## Logotipo
"DATA PIANO" en mayúsculas con Space Grotesk espaciado amplio (hasta el 2026-11-14 decía "DATA"; en Inicio va DATA en grande y PIANO debajo); la letra A central puede llevar una línea horizontal tipo tecla. Versión icono (2026-10-31): el mismo símbolo de la barra de arriba, un rombo morado (`primario`) con un punto rosa (`secundario`) que brilla, sobre el fondo oscuro; fuente en `public/icono.svg` y `public/iconos/maskable.svg`, y PNG de 192, 512 y 180 px para instalar la app. Reemplaza el de 3 teclas cian de la versión 1. **[PENDIENTE: diseño final del logotipo]**

## Componentes
| Componente | Estilo |
|---|---|
| Botón principal | Degradado `--primario` → `--secundario`, texto `--fondo`, esquinas 6 px, brillo que late |
| Botón secundario | Borde 1 px `--linea`, texto `--texto` |
| Tarjeta | `--superficie` translúcida, borde de luz (morado → magenta) que gira al pasar el ratón, esquina cortada (chaflán) y esquinas de mira abajo |
| Indicadores (BPM, precisión) | Números en JetBrains Mono con etiqueta pequeña en mayúsculas |
| Barra de progreso | Segmentada, como batería |
| Teclado virtual | Teclas blancas lavanda mate, negras violeta oscuro; tecla presionada con degradado morado-magenta y halo; escenario de haces de luz encima |
| Fondo | Ver "Movimiento": nebulosas, estrellas, piso de cuadrícula y líneas de escaneo |
| Transiciones | Barrido de línea de escaneo al cambiar de pantalla (se quita con Movimiento → Tranquilo) |
| Pestañas de secciones | Si no caben, se desvanecen en la orilla donde hay más y la pestaña activa se desplaza a la vista |
| Avisos | "No encontramos…" y "todavía tiene candado" van en una tarjeta centrada con un botón para volver |
| Etiqueta de origen (Mis canciones) | Píldora con borde y fondo translúcido del color del origen: Video en cian (`--acento`), MP3 a piano en magenta, PDF en ámbar, MIDI en verde, MusicXML en morado y Grabación en rojo |
| Panel lateral de la práctica | Tarjeta de 256 px a la izquierda; se pliega con « a una tira de 56 px con el botón principal y la nota que sigue escrita en vertical |

## Sin scroll (2026-11-21)
Ninguna pantalla tiene scroll de página (pedido de Fer). La app ocupa justo la ventana (`h-dvh`), sin pie de página, y cada pantalla usa:
- **`Screen`** (`src/ui/Screen.tsx`): título en una franja delgada (etiqueta, título de 30 px, descripción y botones en la misma línea) y el contenido en lo que sobra.
- **`FitBox`** (`src/ui/FitBox.tsx`): si el contenido no cabe, lo achica con `zoom` en pasos de 2.5 %, hasta 85 %; si ni así cabe, se desplaza dentro de la caja. No baja de 85 %: más abajo, la letra de 14 px quedaría por debajo de 12 px.
- **Pestañas con `fill`** (`src/ui/Tabs.tsx`): el panel de la pestaña recibe el alto que sobra.
- Las listas largas (la Biblioteca, Mis canciones, las unidades de Lecciones) se desplazan dentro de su panel.
- El teclado virtual va siempre en su versión `compact`, que se ajusta al alto de la ventana.

## Sonido de interfaz
Clics y confirmaciones cortos y sintéticos, a bajo volumen; desactivables en Ajustes → Sonido (`src/audio/ui.ts`). Un tono de 1760 Hz al usar botones, pestañas y enlaces, y dos tonos subiendo (1320 y 1980 Hz) en el botón principal. Suenan solo por la laptop, con su volumen. Los botones que tocan música por sí mismos (Escuchar, Probar sonido, Iniciar el metrónomo, Empezar en modo tiempo, los sonidos del metrónomo) llevan `data-sonido="no"` para no mezclarse con ella.

## Modo claro
No en el prototipo; solo la opción "Papel" para la partitura (Ajustes → Pantalla → Partitura: fondo `#F7F3EA` y tinta `#1A1130`).

## Accesibilidad
- Estados con color + forma.
- Excepción a la letra mínima de 14 px: cuando una pantalla no cabe, `FitBox` la achica hasta 85 % (letra de unos 12 px) antes de desplazarla por dentro; con Ajustes → Pantalla → Tamaño del texto en 115 % o más, la letra sigue en 14 px o más.
- Navegación completa con teclado de computadora; foco visible en cian.
- "Reducir movimiento" respeta la preferencia del sistema; además, Ajustes → Pantalla → Movimiento → Tranquilo deja quietos el fondo, los barridos, los bordes que giran y a Bit aunque el sistema no lo pida.
- Tamaño de texto ajustable (100–150 %) en Ajustes → Pantalla: cambia el tamaño base de la página, así que crece todo lo que está en `rem`; todo el texto de la app está en `rem` (también las pestañas y los datos chicos). La partitura y el pentagrama tienen su propio tamaño.
