# Módulo 3 · Modo práctica

## Modos
| Modo | Avance | Califica tiempo | Para qué |
|---|---|---|---|
| Espera (en la app: **A mi ritmo**) | Solo al tocar la nota correcta | No | Aprender las notas |
| Tiempo (en la app: **Con el pulso**) | Con el metrónomo | Sí | Tocar como en una presentación |
| Escuchar | La app toca sola | No | Oír cómo debe sonar |
| Una mano | Con el metrónomo; la app toca la otra mano | Sí, solo tu mano | Preparar cada mano |

Desde el 2026-11-21 la app los llama **A mi ritmo**, **Con el pulso** y **Solo ver**; en el código y en esta documentación siguen siendo espera, tiempo y ver. Los controles van en el panel lateral de la práctica (`../07-pantallas.md`, "Panel lateral").

## Algoritmo de calificación (modo Tiempo)
1. Convertir la partitura en notas esperadas con tiempo absoluto: `tEsperado = inicio + inicioBeats × (60000 / BPM)`.
2. Al llegar un `notaOn`, buscar la nota esperada **no calificada** con el mismo `midi` cuyo `tEsperado` esté más cerca y dentro de la ventana máxima (±250 ms en principiante).
3. Diferencia `d = tReal − tEsperado` (ya corregida por la latencia calibrada).
4. Clasificar:

| Resultado | Principiante | Intermedio | Avanzado | Color + forma |
|---|---|---|---|---|
| A tiempo | \|d\| ≤ 100 ms | ≤ 70 ms | ≤ 40 ms | Verde ✓ |
| Fuera de tiempo | ≤ 250 ms | ≤ 150 ms | ≤ 100 ms | Amarillo ◷ |
| Nota equivocada | otra nota en la ventana | | | Rojo ✗ |
| Omitida | pasó la ventana sin tocarla | | | Gris ○ |
| Extra | nota sin pareja | | | Marca roja pequeña |

5. Las ventanas se escalan con el tempo: a menos de 60 BPM se multiplican por `60 / BPM` (máx. ×1.5).
6. **Duración (opcional):** al llegar `notaOff`, comparar la duración real con la esperada; menos del 50 % = "soltaste antes".
7. **Acordes:** las notas con el mismo `acordeId` son correctas si todas llegan dentro de la ventana; la dispersión entre ellas se tolera hasta 80 ms.
8. **Dinámica (opcional):** mapa de velocidad: pp < 30, p 30–50, mp 50–65, mf 65–85, f 85–105, ff > 105. Se califica aparte, sin afectar las estrellas.

## Puntuación
- Precisión = (a tiempo × 1 + fuera de tiempo × 0.5) / notas esperadas.
- Las notas extra restan 0.25 cada una (mínimo 0): precisión = (a tiempo + 0.5 × fuera de tiempo − 0.25 × extras) / notas esperadas.
- Si tocas una nota equivocada y la corriges dentro de la ventana, la nota cuenta como correcta y la equivocada como extra.
- Estrellas: 1 ★ ≥ 60 %, 2 ★ ≥ 80 %, 3 ★ ≥ 95 %.
- Una lección se desbloquea con ≥ 80 %.

## Pantalla de resultados
- Precisión, estrellas, notas a tiempo / tarde / equivocadas / omitidas.
- Mapa de compases coloreado por errores; clic en un compás → practicar ese compás en loop.
- Comparación con el mejor intento.
- Sugerencia automática: "Fallaste más en los compases 5–6. ¿Practicamos solo esos al 70 %?"

## Herramientas
- **Loop A–B:** elegir compás de inicio y fin; repetir N veces o infinito.
- **Velocidad:** 50–120 % del tempo original, en pasos de 5 %.
- **Subida automática:** si logras ≥ 90 % en el loop, sube 5 % sola.
- **Conteo previo:** 1 compás (configurable 0–2).
- **Manos:** ambas, derecha, izquierda; la mano no elegida la toca la app (o se silencia).

## Modo espera
- La nota esperada se ilumina en el teclado y en la partitura.
- Si tocas otra nota: la tecla parpadea en rojo, no avanza, sin penalización de tiempo.
- Acordes: espera a que estén presionadas todas las notas al mismo tiempo.
- Al final: número de errores y tiempo total.
- Precisión en modo espera = posiciones correctas / (correctas + errores); usa las mismas estrellas (60 / 80 / 95 %) y el mismo mínimo de 80 % que el modo tiempo. Un acorde cuenta como una posición.
- Pista amable al equivocarse: "Esa fue Re4. Busca Mi4."

## Estado (5 de noviembre de 2026)
- **Motor de calificación:** `src/practice/grader.ts` (14 pruebas), conectado al modo tiempo.
- **Modo espera:** en la pantalla de Partituras (`src/practice/waitMode.ts`, 10 pruebas).
- **Solo ver:** el cursor se mueve con ← y →, sin calificar. No es el modo Escuchar: la app todavía no toca la partitura sola.
- **Modo tiempo (hecho):** botón ▶ Empezar o Espacio; conteo previo con luces amarillas ("Prepárate… 4, 3, 2, 1"); metrónomo con acento (se puede apagar); el cursor avanza solo y llega a cada nota 0.25 tiempos antes para que se vea qué sigue; el teclado ilumina las notas de la posición; cada nota se califica al momento (contadores A tiempo, Tarde, Errores y tecla roja si no era). Al final se califica con el motor y salen los resultados. R vuelve a empezar.
- **Herramientas del modo tiempo (hechas):** velocidad 50–120 % en pasos de 5 %; manos (ambas, derecha, izquierda; solo aparece si la partitura usa las dos), la otra mano la toca la app por la salida de sonido elegida; loop A–B con "Desde" y "Hasta" (compases); "Repetir" vuelve a empezar el tramo con su conteo y muestra la precisión de cada pasada; "Subir sola" sube 5 % cuando la pasada sale con ≥ 90 %, sin pasar del 100 %. Desde el 2026-11-05, Manos, Desde y Hasta también están en modo espera (ver abajo); la velocidad, Repetir y Subir sola son solo del modo tiempo.
- **Resultados (hechos):** aparecen encima de la partitura con precisión, estrellas, a tiempo / fuera de tiempo / equivocadas / omitidas / extra, mapa de compases coloreado (clic en un compás → practicarlo en loop), sugerencia con el tramo más débil ("Fallaste más en los compases 5–6. ¿Practicamos solo esos al 70 %?") y comparación con el mejor intento de la partitura completa con ambas manos al 100 % del tempo (se guarda en IndexedDB, tabla `intentos`). Cada intento terminado se guarda con sus conteos y la precisión por compás.
- **Ajustes:** exigencia (principiante, intermedio, avanzado) y conteo previo (0, 1 o 2 compases) en la pestaña Ajustes.
- **Código:** `src/practice/session.ts` (tramo, manos, mapa de compases, sugerencia, subida automática; 11 pruebas) y `src/screens/score/useTimedPractice.ts` (reloj, cursor, calificación en vivo). El reloj es el del metrónomo (`src/audio/clock.ts`).
- **Repeticiones:** la línea de tiempo desenrolla las barras de repetición (`playbackOrder` en `src/score/timeline.ts`) y el cursor de OSMD también las sigue; el visor cuenta el tiempo como suena para que el modo tiempo no se pierda al repetir. En el mapa de compases y en Desde/Hasta cada compás aparece una vez. Las casillas de primera y segunda vez todavía no se leen.
- **Probado con el PSR-E383 (2026-10-31):** modo espera, modo tiempo, herramientas y resultados funcionan con el teclado real.
- **Vista cascada (2026-11-02, pedido de Fer; desde el 2026-11-21 se llama Notas que caen):** selector Vista (Partitura o Notas que caen) en el panel de la práctica; se recuerda en los ajustes y funciona con cualquier partitura: las del contenido, las importadas de MusicXML, MIDI o PDF y las de MP3 a piano, también dentro de las lecciones. Cada nota cae en la columna de su tecla, con su nombre en Do-Re-Mi o A-B-C según Ajustes, y su largo muestra cuánto dura. Mano derecha en morado e izquierda en rosa; las notas en teclas negras, más oscuras. En Espera la cascada se detiene con la nota sobre la línea hasta que la tocas; en Tiempo cae con el reloj del metrónomo, y cada nota toma el color y la marca de su resultado (✓ a tiempo, ~ tarde, ✗ equivocada, ○ omitida). Si practicas una mano, la otra se ve apagada. Las notas fuera del teclado elegido no se dibujan y se avisa cuántas son. La partitura sigue montada pero oculta, porque su cursor es el que lleva la práctica; se mueve una sola capa, sin redibujar cada nota. Desde el 2026-11-21 cada nota mide al menos 18 px, con 3 px entre notas seguidas en la misma tecla, y el nombre llega a 14 px: si la nota más corta no alcanza ese alto, la cascada se estira (siempre con al menos dos negras a la vista). Si un nombre no cabe a lo ancho se achica; en teclas negras angostas el sostenido pasa a un segundo renglón ("Sol" y "♯"), y si ni así cabe no se muestra (teclas negras con 88 teclas). Tamaño − / + del panel agranda las notas. Código: `src/practice/cascade.ts` y `src/screens/score/Cascade.tsx`. Falta probarla con el PSR-E383.
- **Notas ligadas (corregido el 2026-11-02):** en modo espera ya no se pide volver a tocar la nota que sigue por una ligadura de valor; antes la app contradecía la lección 4.2, que dice "Tocas la nota una sola vez". El modo tiempo ya las calificaba bien.
- **Atajos:** las flechas y R funcionan aunque acabes de hacer clic en un botón; sobre un botón, Espacio y Enter lo presionan.
- **Lección automática (2026-11-05, idea de Fer; desde el 2026-11-21 el botón dice Aprender paso a paso):** botón 🎓 Aprender paso a paso en cualquier partitura, incluidas las importadas (`/partituras/:id/leccion` y `/partituras/mias/:id/leccion`). Ver abajo.
- **Modo espera con tramo y mano (2026-11-05):** en Partituras, el modo espera también tiene Manos, Desde y Hasta (al cambiarlos se empieza de nuevo). El cursor empieza en el tramo, termina al pasar su último compás y, con una mano, solo pide las notas de esa mano: las posiciones donde solo toca la otra se saltan solas, como un silencio. La otra mano no suena. Código: `waitTarget` en `src/practice/waitMode.ts`.
- **Partituras de una sola mano (corregido el 2026-11-05):** un pentagrama solo se lee como mano derecha aunque esté en clave de Fa, y los pasos con `"manos": "izq"` (lecciones 3.2, 8.3, A.1, A.2 y A.3) dejaban la pasada en modo tiempo sin notas que calificar: la app tocaba toda la melodía y el paso salía con 100 % sin tocar nada. Ahora, en una partitura de una sola mano, la mano elegida no aplica.
- **Tramos con repeticiones (2026-11-05):** Desde/Hasta toma la vez en que el tramo suena seguido. Antes, en una pieza con la repetición de los compases 1–8, practicar 1–4 tomaba desde el primer 1 hasta el último 4, o sea 1–8 y otra vez 1–4.
- **Escuchar tu pasada (2026-11-14):** el resultado del modo tiempo tiene **Escuchar → ▶ Mi pasada** y **▶ Cómo va**. La primera reproduce lo que tocaste, con la fuerza y la duración de cada nota; la segunda, la partitura a ese mismo tempo. Suenan por la salida de sonido elegida y se pueden detener. La pasada no se guarda: se pierde al cerrar el resultado. Código: `src/practice/playback.ts` (8 pruebas).
- **La otra mano la toca la app:** al practicar una sola mano en modo tiempo, la app toca la otra (`accompaniment` en `src/practice/session.ts`). Ya existía desde la semana 4.
- **Pendiente:** modo escuchar antes de tocar, calificación de duración y dinámica y colorear las notas en la partitura.

## Lección automática
Convierte cualquier partitura en una lección por pasos, con el método de siempre: por tramos, cada mano, lento y luego a tiempo. Usa el modo espera y el modo tiempo con las herramientas que ya existían (tramo, manos, velocidad).

1. **Tramos:** de 2 a 4 compases; si en un tramo de 2 o más compases ya hay más de 16 momentos con notas, se corta antes. Un compás suelto al final o un tramo sin notas se juntan con su vecino. Con repeticiones, cada compás cuenta una vez.
2. **Cada tramo, a dos manos:** mano derecha nota por nota (modo espera) y luego con el metrónomo por la escalera corta (la otra mano la toca la app); lo mismo con la izquierda; después las dos juntas nota por nota, y las dos juntas por la escalera completa. Si en ese tramo solo toca una mano: nota por nota y la escalera completa.
   - **Escalera de velocidades (2026-12-12, idea de Fer):** las velocidades dependen del tempo de la pieza y la última es siempre la suya. A 60 BPM: 40, 50, 60. A 80: 40, 50, 60, 70, 80. A 120: 50, 70, 85, 105, 120. Una mano sola sube hasta el 70 % (a 120 BPM: 50, 70, 85). Al lograr una velocidad sube a la siguiente y el conteo empieza solo; al segundo intento fallido en la misma, baja una. También se puede elegir cualquiera en la fila de velocidades, y el conteo arranca con ese clic. Todo pasa dentro del mismo paso, que se supera con la última.
3. **Unir:** con 3 tramos o más, cada dos tramos se tocan seguidos al 80 % del tempo.
4. **Toda la pieza:** al 80 % (si hay más de un tramo) y al final a tiempo, al 100 %.
5. **Para pasar:** 75 % en los pasos de una mano con metrónomo y 80 % en los demás (también en los de espera). Cada paso se puede saltar, y la barra de pasos lleva a cualquiera. Al llegar a un paso con metrónomo, el conteo empieza solo en cuanto la partitura está dibujada; con el avance automático apagado espera a **Empezar** (2026-12-12: Fer vio que el metrónomo no iniciaba).
6. **Avance:** se guarda en este navegador, por perfil y partitura. Si la partitura cambia (por ejemplo, al corregirla), se conserva el avance de los pasos que siguen siendo los mismos (desde el 2026-12-12; antes empezaba de cero). También recuerda en qué velocidad iba la escalera. Al abrir, ofrece "Continuar en el paso N" o "Empezar de nuevo". Al terminar: estrellas (las del peor paso superado, como en las lecciones) y Bit.

Código: `src/practice/autoLesson.ts` (tramos y pasos; 24 pruebas con las 72 partituras, que revisan que los tramos cubran todos los compases y que cada paso tenga notas) y `src/screens/score/AutoLessonScreen.tsx`. Pruebas de interfaz en `e2e/auto-lesson.spec.ts`. Falta probarla con el PSR-E383. Los pasos nota por nota se agregaron el 2026-11-05, cuando el modo espera aprendió a practicar un tramo y una mano. Desde la escalera, Martinillo tiene 17 pasos y la Oda a la alegría 6. Con el avance automático encendido, los pasos siguen solos (`05-lecciones.md`, "Sin soltar el piano").

## Criterios de aceptación
- [ ] Tocando con un MIDI grabado perfecto, la precisión es 100 %.
- [ ] Desplazando todo 150 ms, todas las notas salen amarillas en principiante.
- [ ] Un acorde de 3 notas tocado con 60 ms de dispersión cuenta como correcto.
