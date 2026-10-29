# Módulo 5 · Motor de lecciones

## Estructura fija de una lección
1. **Explicación** (máx. una pantalla; texto corto + imagen/animación).
2. **Pruébalo:** mini ejercicio inmediato ("toca el Do central").
3. **Ejercicios** calificados (2–4).
4. **Canción** que usa lo aprendido (en la última lección de la unidad).
5. **Cápsula de cultura** (≈1 minuto de lectura; en la última lección de la unidad).

Duración objetivo: 10–15 minutos por lección.

## Tipos de paso
| Tipo | Qué hace | Se completa cuando |
|---|---|---|
| `explicacion` | Muestra markdown, imágenes, audio de ejemplo | El usuario pulsa "Siguiente" |
| `pruebalo` | Pide tocar una nota, una secuencia corta o varias teclas juntas (`acorde`) | Lo toca correctamente |
| `ejercicio` | Partitura en modo práctica | Alcanza el mínimo (por defecto 80 %) |
| `cancion` | Partitura completa | Alcanza el mínimo |
| `quiz` | Pregunta de opción múltiple | Responde bien (puede reintentar) |
| `oido` | La app toca algo, el usuario responde | Acierta N de M |
| `lectura` | Notas aleatorias en un rango | N aciertos seguidos |
| `ritmo` | Tocar un ritmo con una sola tecla | Alcanza el mínimo |
| `capsula` | Texto de cultura | "Siguiente" |

## Estado
El motor de lecciones se programa en la semana 5. El formato de cada paso está en `06-modelo-de-datos.md` y ya hay 24 lecciones escritas con él (Unidades 1 a 6).

## Reglas
- La siguiente lección se desbloquea al completar todos los pasos obligatorios.
- Se puede repetir cualquier lección ya desbloqueada.
- Botón "Saltar unidad" con prueba de nivel (para quien ya sabe).
- Repaso: cada 3 lecciones, un paso mezcla conceptos anteriores.
- Retroalimentación con texto amable y concreto ("Te adelantaste en el compás 3").

## Imágenes y animaciones
- SVG propios (pentagrama, teclado, manos y dedos).
- Animaciones simples con CSS (no video) para no pesar.
- Narración con voz sintética masculina en cada explicación (ver `11-mascota-y-narracion.md`).
- Videos 3D de manos para técnicas clave (postura, posiciones, paso del pulgar).
- El oso guía presenta cada lección y reacciona a los resultados.
