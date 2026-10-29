# 15. Diseño visual

**Dirección:** sci-fi oscuro, como la interfaz de una nave o un laboratorio: fondo casi negro, líneas finas, cuadrículas, luces cian y detalles tipo HUD. Inspirado en la estética de ciencia ficción del álbum *DATA* de Tainy como referencia de ambiente; no se copia su portada, logotipo ni tipografía.

## Principios
1. **La partitura manda:** todo lo demás es secundario y más tenue.
2. **Luz = información:** el brillo se usa solo para lo que importa ahora (tecla siguiente, nota actual, resultado).
3. **Legible primero:** el efecto sci-fi nunca baja el contraste del texto ni de las notas.
4. **Movimiento con propósito:** animaciones cortas (150–300 ms); opción "reducir movimiento".

## Paleta (tokens)
| Token | Hex | Uso |
|---|---|---|
| `--fondo` | #07090C | Fondo general |
| `--superficie` | #0E131A | Tarjetas, paneles |
| `--superficie-2` | #151C26 | Paneles elevados, teclado virtual |
| `--linea` | #233040 | Bordes, cuadrícula |
| `--texto` | #E8EEF5 | Texto principal |
| `--texto-2` | #8A9BB0 | Texto secundario |
| `--primario` | #33E6FF | Acento principal (cian): botones, cursor, tecla siguiente |
| `--secundario` | #8C7BFF | Acento secundario (violeta): logros, Bit |
| `--ok` | #3DFFA2 | A tiempo ✓ |
| `--tarde` | #FFC23D | Fuera de tiempo ◷ |
| `--error` | #FF4D6D | Error ✗ |
| `--omitida` | #5B6573 | Omitida ○ |
Contraste: texto principal sobre fondo ≥ 12:1; todos los colores de estado ≥ 4.5:1 sobre `--superficie`.

## Partitura
- Pentagrama en líneas `--texto` al 85 % sobre `--superficie`; notas en `--texto`.
- Nota actual con halo cian; notas calificadas con su color de estado + forma.
- Opción "Papel": partitura con fondo claro para quien lea mejor así.

## Tipografía (Google Fonts, licencia OFL)
| Uso | Fuente | Tamaño |
|---|---|---|
| Títulos y logotipo | Space Grotesk 600–700 | 24–40 px |
| Texto | Inter 400–500 | 16 px (mín. 14) |
| Datos (BPM, %, compás, nota) | JetBrains Mono 500 | 13–20 px |

## Logotipo
"DATA" en mayúsculas con Space Grotesk espaciado amplio; la letra A central puede llevar una línea horizontal tipo tecla. Versión icono: cuadrado con 3 teclas estilizadas y un punto cian. **[PENDIENTE: diseño final]**

## Componentes
| Componente | Estilo |
|---|---|
| Botón principal | Fondo `--primario`, texto `--fondo`, esquinas 6 px, brillo suave al pasar el ratón |
| Botón secundario | Borde 1 px `--linea`, texto `--texto` |
| Tarjeta | `--superficie`, borde 1 px `--linea`, esquinas cortadas (chaflán) en una esquina |
| Indicadores (BPM, precisión) | Números en JetBrains Mono con etiqueta pequeña en mayúsculas |
| Barra de progreso | Segmentada, como batería |
| Teclado virtual | Teclas blancas gris claro mate, negras grafito; tecla siguiente con borde y halo cian; número de dedo en la tecla |
| Fondo | Cuadrícula muy tenue (3 % opacidad) y ruido sutil |
| Transiciones | Barrido de línea de escaneo al cambiar de pantalla (desactivable) |

## Sonido de interfaz
Clics y confirmaciones cortos y sintéticos, a bajo volumen; desactivables.

## Modo claro
No en el prototipo; solo la opción "Papel" para la partitura.

## Accesibilidad
- Estados con color + forma.
- Navegación completa con teclado de computadora; foco visible en cian.
- "Reducir movimiento" respeta la preferencia del sistema.
- Tamaño de texto ajustable (100–150 %).
