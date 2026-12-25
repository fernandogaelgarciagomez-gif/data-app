# Módulo 5 · Motor de lecciones

## Estructura fija de una lección
1. **Explicación** (máx. una pantalla; texto corto + imagen/animación).
2. **Pruébalo:** mini ejercicio inmediato ("toca el Do central").
3. **Ejercicios** calificados (2–4).
4. **Canción** que usa lo aprendido (en la última lección de la unidad).
5. **Cápsula de cultura** (≈1 minuto de lectura; en la última lección de la unidad).

Duración objetivo: 10–15 minutos por lección. Las que terminan con canción duran un poco más (hasta 20 minutos si se tocan los pasos que se pueden saltar).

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

## Estado (1 de noviembre de 2026)
- **Motor de lecciones (hecho):** pestaña **Lecciones** (`/lecciones`, la ruta) y `/lecciones/:id` (la lección). Las 45 lecciones se pueden jugar completas: las 40 de las Unidades 1–10 y las 5 de la unidad extra de acordes (A.1–A.5), que se abre al terminar la Unidad 9.
- **Pasos:** `explicacion` (texto con negritas, botón 🔊 y metrónomo de fondo si lo pide), `pruebalo` (`esperado` en orden, `algunaDe`, `todas` según el teclado de 61 u 88, `acorde`, `rango`, `fuerza`, pentagrama dibujado con VexFlow y pista después de dos errores; si tocas el nombre correcto en otra octava, avisa de la transposición), `quiz` (se puede reintentar), `ejercicio` y `cancion` (la misma práctica de Partituras con el modo, el tempo, la mano y el mínimo del paso), `ritmo` (modo tiempo; las partituras de ritmo ya usan la tecla del paso), `lectura` (notas blancas al azar del rango, en clave de Sol, de Fa o solo el nombre; N aciertos seguidos), `capsula` (markdown) y `oido` (la app toca dos notas por la salida de sonido elegida, con botón Otra vez; el alumno elige el intervalo; si no llega al mínimo, repite).
- **Reglas:** la lección se abre si la anterior está completada; "Siguiente" se habilita al resolver el paso; se puede volver a pasos ya hechos; las estrellas de la lección son las del paso calificado más bajo (3 si no tiene). Al completar una unidad, Bit consigue su mejora.
- **Narración:** Bit lee cada explicación con `speechSynthesis` del navegador (primero las voces instaladas en la computadora, que suenan sin internet); se apaga con "🔊 Voz de Bit". Los audios de Piper TTS siguen pendientes.
- **Sin soltar el piano (2026-12-12, idea de Fer):** las lecciones avanzan solas, porque las manos están en el teclado.
  - Cuando Bit termina de hablar o se resuelve un paso, cuenta tres segundos y sigue (seis después de una partitura, para ver el resultado; diez si la explicación lleva metrónomo). Con la voz apagada espera lo que toma leer el texto.
  - Tocar el piano vuelve a empezar la cuenta. El ratón, el teclado de la computadora o **Quedarme aquí** la detienen. Al regresar a un paso ya hecho no avanza solo.
  - **Desde el piano:** la tecla más aguda avanza y la más grave repite la explicación, o empieza y repite una partitura. Solo funcionan cuando no hay nada que tocar, para que nunca se confundan con una nota.
  - Las preguntas y el oído se contestan con las teclas blancas desde el Do central: Do es la primera opción, Re la segunda… Cada opción dice su tecla.
  - Se apaga en **Ajustes → Práctica y Bit → Avance automático en las lecciones**. Código: `src/ui/AutoAdvance.tsx` y `src/ui/usePianoControl.ts`; pruebas en `src/ui/AutoAdvance.test.tsx` y `e2e/hands-free.spec.ts`.
- **Continuar donde te quedaste (2026-12-23):** los pasos hechos se guardan por perfil y lección en el navegador (`src/progress/lessonDraft.ts`). Al volver, la lección se abre en el primer paso sin hacer, y con **↺ Desde el principio** se empieza de nuevo. Inicio y Lecciones dicen en qué paso vas. Se borra al terminar la lección, y no se usa si el contenido de la lección cambió.
- **Código:** `src/lessons/content.ts` (formato y carga), `src/lessons/notes.ts` (comparar notas, pasos Pruébalo, lectura y oído; 11 pruebas, una revisa todas las notas de las lecciones), `src/screens/lesson/` y `src/screens/lessons/RouteScreen.tsx`.
- **Bit en las lecciones (2026-10-31):** explica junto al texto con su voz, el mini Bit reacciona en Pruébalo, preguntas, lectura y oído, y al final celebra o estrena su mejora (`11-mascota-y-narracion.md`).
- **Imágenes (hecho, 2026-11-01):** las 69 que piden las explicaciones, en `src/lessons/images/`: teclados con las teclas, nombres, dedos y distancias marcadas (`KeyboardDiagram`), pentagramas con VexFlow y la misma fuente de música de la app (`StaffDiagram`), y las manos, las propiedades del sonido, el patrón de la escala y el cifrado. Siguen los colores de la app y los nombres de notas de Ajustes, y cada una tiene su descripción para lectores de pantalla. En pantallas anchas van a la derecha del texto; en las angostas, abajo. Todas se revisan juntas en `/imagenes` (no está en las pestañas), con la lección y el texto de cada una. Una prueba revisa que existan las 69 y que no sobre ninguna, y `pnpm contenido:revisar` avisa si una lección pide una imagen que no está dibujada.
- **Calentamientos de lectura y de oído (2026-11-14):** 18 lecciones empiezan, después de la primera explicación, con un paso corto de repaso: 12 de lectura (en 11 lecciones, de la 2.4 a la 10.3) y 7 de oído (de la 9.1 a la A.5). Solo usan rangos e intervalos de lecciones anteriores; llevan `"repaso": true` y el título empieza con "Calentamiento". Con ellos hay 18 pasos de lectura y 9 de oído en total (antes 6 y 2). *Son un borrador: falta que el maestro revise dónde van y cuántos aciertos piden.*
- **Pendiente:** los videos de manos (mientras no existan, el paso muestra solo el texto), "Saltar unidad" con prueba de nivel y la pantalla de resultados aparte (hoy hay una pantalla de fin de lección).

## Cómo se aprende la canción de una lección
Desde el 2026-12-23, las lecciones que terminan con una canción (son 10) la enseñan de menos a más:

| Paso | Cómo se toca | ¿Se puede saltar? |
|---|---|---|
| Solo la mano derecha | A mi ritmo | Sí |
| Solo la mano izquierda | A mi ritmo | Sí |
| La pieza completa | A mi ritmo | No |
| La pieza completa, despacio | Con el pulso, a unos tres cuartos de la velocidad final: 72 → 55, 80 → 60 y 66 → 50 pulsos por minuto | Sí |
| La canción | Con el pulso, a su velocidad | No |

- Los dos pasos de una mano solo están en las 6 canciones a dos manos: Vals de Bit, Martinillo, El son de Bit, Tres acordes, La despedida de Bit y Canta con Bit.
- **Saltar paso:** los pasos nuevos llevan `"opcional": true`. Quien ya puede pasa de largo y su lección mide lo mismo que antes.
- **No cuentan para las estrellas ni para la precisión de la lección** (`lessonGrade` en `src/progress/rules.ts`): tocar un paso opcional nunca da menos que saltarlo.
- Una pasada más lenta que la pieza no se guarda como su mejor resultado, para no compararla con las que van a su velocidad.
- Una lección de estas que estaba a medias antes del cambio empieza de nuevo, porque sus pasos ya no son los mismos. Las completadas siguen completadas.
- Pruebas: `src/lessons/songs.test.ts` (el orden, las velocidades y que cada mano tenga qué tocar) y `e2e/lesson-songs.spec.ts`.
- **Falta que el maestro de música revise** este orden y las velocidades.

## Ayuda con las piezas de las lecciones
Idea de Fer (2026-12-23): hay piezas que se le complican, y Aprender paso a paso se hizo después de las unidades. Lo que se encontró al revisar las 45 lecciones:
- Las 10 lecciones con canción la pedían de la misma forma: primero **A mi ritmo** completa y luego **Con el pulso** completa, con 80 % para pasar, sin nada en medio.
- 6 de las 10 son a dos manos, y la lección nunca pedía cada mano por separado antes de juntarlas.
- El tempo del paso era fijo: quien no llegaba solo podía repetir la pieza entera. El Minueto en Sol tiene 16 compases.

**Ya programado (2026-12-23):**
- **🎓 Aprender paso a paso** arriba de la pieza, en todos los pasos de las 10 canciones y en los ejercicios de 8 compases o más. Al salir o al terminar se regresa al mismo paso (`/partituras/:id/leccion?volver=u02-l04&paso=12` y de vuelta `/lecciones/u02-l04?paso=12`). El avance es el mismo que el de Canciones.
- **Tras dos intentos sin llegar al mínimo**, el resultado ofrece, antes que nada, **Más despacio** (la pieza al 70 % de su velocidad), **Solo los compases** donde más se falló (también al 70 %) y Aprender paso a paso. Las dos primeras son para los pasos con el pulso; en A mi ritmo no hay velocidad que bajar. Un intento sin tocar nada no cuenta.
- **Es opcional y no aprueba el paso.** Lo que se toca con la ayuda dice "Práctica: no cuenta para el paso", y con **Tocar la pieza completa** se regresa. Así las estrellas miden lo mismo que antes, y a quien ya le sale no se le alarga la lección.
- Los pasos de ritmo solo ofrecen ir más despacio o repetir compases, y los ejercicios de 4 compases no llevan el botón: ya son del tamaño de una parte.
- Código: `ScorePractice.tsx` (`lessonHelp`) y `LessonScreen.tsx`; pruebas en `e2e/lesson-help.spec.ts`.

**Falta** (`18-backlog.md`): enseñar las herramientas nuevas (Notas que caen, De memoria y Mi pasada).

## Reglas
- La siguiente lección se desbloquea al completar todos los pasos. Los opcionales también se dan por hechos con **Saltar paso**.
- Se puede repetir cualquier lección ya desbloqueada.
- Botón "Saltar unidad" con prueba de nivel (para quien ya sabe).
- Repaso: cada unidad tiene al menos un paso que mezcla conceptos anteriores, marcado con `"repaso": true`.
- Retroalimentación con texto amable y concreto ("Te adelantaste en el compás 3").

## Imágenes y animaciones
- SVG propios (pentagrama, teclado, manos y dedos), dibujados en el código (ver Estado).
- Animaciones simples con CSS (no video) para no pesar.
- Narración con voz sintética masculina en cada explicación (ver `11-mascota-y-narracion.md`).
- Videos 3D de manos para técnicas clave (postura, posiciones, paso del pulgar).
- El oso guía presenta cada lección y reacciona a los resultados.
