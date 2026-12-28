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
- **Velocidad:** en pulsos por minuto, de 30 a 240: − y + de 5 en 5, o el número escrito (desde el 2026-12-12; antes, 50–120 % del tempo original).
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

## Estado (24 de diciembre de 2026)
- **Motor de calificación:** `src/practice/grader.ts` (14 pruebas), conectado al modo tiempo.
- **Modo espera:** en la pantalla de Partituras (`src/practice/waitMode.ts`, 10 pruebas).
- **Solo ver:** el cursor se mueve con ← y →, sin calificar. No es el modo Escuchar: la app todavía no toca la partitura sola.
- **Modo tiempo (hecho):** botón ▶ Empezar o Espacio; conteo previo con luces amarillas ("Prepárate… 4, 3, 2, 1"); metrónomo con acento (se puede apagar); el cursor avanza solo y llega a cada nota 0.25 tiempos antes para que se vea qué sigue; el teclado ilumina las notas de la posición; cada nota se califica al momento (contadores A tiempo, Tarde, Errores y tecla roja si no era). Al final se califica con el motor y salen los resultados. R vuelve a empezar.
- **Herramientas del modo tiempo (hechas):** velocidad en BPM, de 30 a 240 (hasta el 2026-12-12 era de 50 a 120 % del tempo); manos (ambas, derecha, izquierda; solo aparece si la partitura usa las dos), la otra mano la toca la app por la salida de sonido elegida; loop A–B con "Desde" y "Hasta" (compases); "Repetir" vuelve a empezar el tramo con su conteo y muestra la precisión de cada pasada; "Subir sola" sube 5 % cuando la pasada sale con ≥ 90 %, sin pasar del 100 %. Desde el 2026-11-05, Manos, Desde y Hasta también están en modo espera (ver abajo); la velocidad, Repetir y Subir sola son solo del modo tiempo.
- **Resultados (hechos):** aparecen encima de la partitura con precisión, estrellas, a tiempo / fuera de tiempo / equivocadas / omitidas / extra, mapa de compases coloreado (clic en un compás → practicarlo en loop), sugerencia con el tramo más débil ("Fallaste más en los compases 5–6. ¿Practicamos solo esos al 70 %?") y comparación con el mejor intento de la partitura completa con ambas manos al 100 % del tempo (se guarda en IndexedDB, tabla `intentos`). Cada intento terminado se guarda con sus conteos y la precisión por compás.
- **Ajustes:** exigencia (principiante, intermedio, avanzado) y conteo previo (0, 1 o 2 compases) en la pestaña Ajustes.
- **Código:** `src/practice/session.ts` (tramo, manos, mapa de compases, sugerencia, subida automática; 11 pruebas) y `src/screens/score/useTimedPractice.ts` (reloj, cursor, calificación en vivo). El reloj es el del metrónomo (`src/audio/clock.ts`).
- **Repeticiones:** la línea de tiempo desenrolla las barras de repetición (`playbackOrder` en `src/score/timeline.ts`) y el cursor de OSMD también las sigue; el visor cuenta el tiempo como suena para que el modo tiempo no se pierda al repetir. En el mapa de compases y en Desde/Hasta cada compás aparece una vez. Las casillas de primera y segunda vez todavía no se leen.
- **Probado con el PSR-E383 (2026-10-31):** modo espera, modo tiempo, herramientas y resultados funcionan con el teclado real.
- **Vista cascada (2026-11-02, pedido de Fer; desde el 2026-11-21 se llama Notas que caen):** selector Vista (Partitura o Notas que caen) en el panel de la práctica; se recuerda en los ajustes y funciona con cualquier partitura: las del contenido, las importadas de MusicXML, MIDI o PDF y las de MP3 a piano, también dentro de las lecciones. Cada nota cae en la columna de su tecla, con su nombre en Do-Re-Mi o A-B-C según Ajustes, y su largo muestra cuánto dura. Mano derecha en morado e izquierda en rosa; las notas en teclas negras, más oscuras. En Espera la cascada se detiene con la nota sobre la línea hasta que la tocas; en Tiempo cae con el reloj del metrónomo, y cada nota toma el color y la marca de su resultado (✓ a tiempo, ~ tarde, ✗ equivocada, ○ omitida). Si practicas una mano, la otra se ve apagada. Las notas fuera del teclado elegido no se dibujan y se avisa cuántas son. La partitura sigue montada pero oculta, porque su cursor es el que lleva la práctica; se mueve una sola capa, sin redibujar cada nota. Desde el 2026-11-21 cada nota mide al menos 18 px, con 3 px entre notas seguidas en la misma tecla, y el nombre llega a 14 px: si la nota más corta no alcanza ese alto, la cascada se estira (siempre con al menos dos negras a la vista). Si un nombre no cabe a lo ancho se achica; en teclas negras angostas el sostenido pasa a un segundo renglón ("Sol" y "♯"), y si ni así cabe no se muestra (teclas negras con 88 teclas). Tamaño − / + del panel agranda las notas. Código: `src/practice/cascade.ts` y `src/screens/score/Cascade.tsx`. Probada con el PSR-E383 el 2026-12-07.
- **Notas ligadas (corregido el 2026-11-02):** en modo espera ya no se pide volver a tocar la nota que sigue por una ligadura de valor; antes la app contradecía la lección 4.2, que dice "Tocas la nota una sola vez". El modo tiempo ya las calificaba bien.
- **Atajos:** las flechas y R funcionan aunque acabes de hacer clic en un botón; sobre un botón, Espacio y Enter lo presionan.
- **Lección automática (2026-11-05, idea de Fer; desde el 2026-11-21 el botón dice Aprender paso a paso):** botón 🎓 Aprender paso a paso en cualquier partitura, incluidas las importadas (`/partituras/:id/leccion` y `/partituras/mias/:id/leccion`). Ver abajo.
- **Modo espera con tramo y mano (2026-11-05):** en Partituras, el modo espera también tiene Manos, Desde y Hasta (al cambiarlos se empieza de nuevo). El cursor empieza en el tramo, termina al pasar su último compás y, con una mano, solo pide las notas de esa mano: las posiciones donde solo toca la otra se saltan solas, como un silencio. La otra mano no suena. Código: `waitTarget` en `src/practice/waitMode.ts`.
- **Partituras de una sola mano (corregido el 2026-11-05):** un pentagrama solo se lee como mano derecha aunque esté en clave de Fa, y los pasos con `"manos": "izq"` (lecciones 3.2, 8.3, A.1, A.2 y A.3) dejaban la pasada en modo tiempo sin notas que calificar: la app tocaba toda la melodía y el paso salía con 100 % sin tocar nada. Ahora, en una partitura de una sola mano, la mano elegida no aplica.
- **Tramos con repeticiones (2026-11-05):** Desde/Hasta toma la vez en que el tramo suena seguido. Antes, en una pieza con la repetición de los compases 1–8, practicar 1–4 tomaba desde el primer 1 hasta el último 4, o sea 1–8 y otra vez 1–4.
- **Escuchar tu pasada (2026-11-14):** el resultado del modo tiempo tiene **Escuchar → ▶ Mi pasada** y **▶ Cómo va**. La primera reproduce lo que tocaste, con la fuerza y la duración de cada nota; la segunda, la partitura a ese mismo tempo. Suenan por la salida de sonido elegida y se pueden detener. La pasada no se guarda: se pierde al cerrar el resultado. Código: `src/practice/playback.ts` (8 pruebas).
- **La otra mano la toca la app:** al practicar una sola mano en modo tiempo, la app toca la otra (`accompaniment` en `src/practice/session.ts`). Ya existía desde la semana 4.
- **BPM a elección (2026-12-12, pedido de Fer):** en Con el pulso, debajo de ▶ Empezar, − y + cambian de 5 en 5 y el número se puede escribir (30 a 240); "Volver a N BPM" regresa al de la canción. Reemplaza el selector de porcentaje que estaba en Opciones. En Aprender paso a paso sigue la fila de velocidades.
- **De memoria (2026-12-12, pedido de Fer):** casilla "De memoria (sin ver)" en cualquier canción, en A mi ritmo y Con el pulso. Ver "Tocar de memoria".
- **Mis compases difíciles (2026-12-24):** botón 🎯 en la canción cuando hay compases que cuestan. Ver abajo.
- **Repaso del día (2026-12-24):** botón 🧠 en la canción cuando toca repasar de memoria lo que ya se sabía. Ver abajo.
- **Pendiente:** modo escuchar antes de tocar, calificación de duración y dinámica y colorear las notas en la partitura.

## Lección automática
Convierte cualquier partitura en una lección por niveles, con el método de siempre: por tramos, cada mano, lento y luego a tiempo, y después de memoria. Usa el modo espera y el modo tiempo con las herramientas que ya existían (tramo, manos, velocidad).

### Niveles y partes (2026-12-12, pedido de Fer)
Fer importó una canción de unos 55 compases y la fila de pasos era tan larga que agobiaba; además, tocando sin la app se quedaba en blanco al pasar del compás 5 al 6. Por eso ahora hay niveles, memoria, cambios de posición y repasos que conectan.

1. **Partes:** tramos de 2 a 4 compases; si en un tramo de 2 o más compases ya hay más de 16 momentos con notas, se corta antes. Un compás suelto al final o un tramo sin notas se juntan con su vecino. Con repeticiones, cada compás cuenta una vez.
2. **Niveles:** de 2 a 5 partes cada uno, repartidas parejo. Hasta 3 partes, un solo nivel; con 14 partes (unos 55 compases), 4 niveles. El último es siempre **Toda la canción**.
3. **Mapa:** es la entrada, y se vuelve a él con 🗺 Niveles. Tiene una pestaña por nivel y, adentro, una tarjeta por parte con sus pasos y cuántos lleva. Nada está bloqueado: un clic lleva a cualquier paso. Al practicar, la barra de arriba solo muestra los pasos de la parte.

### Pasos de cada parte
1. **Cada mano, si la parte usa las dos:** nota por nota (modo espera); sus cambios de posición, si tiene alguno difícil; y con el metrónomo por la escalera corta (la otra mano la toca la app).
2. **Las dos juntas:** nota por nota y luego por la escalera completa. Si solo toca una mano: nota por nota, sus cambios de posición y la escalera.
   - **Escalera de velocidades (2026-12-12, idea de Fer):** las velocidades dependen del tempo de la pieza y la última es siempre la suya. A 60 BPM: 40, 50, 60. A 80: 40, 50, 60, 70, 80. A 120: 50, 70, 85, 105, 120. Una mano sola sube hasta el 70 % (a 120 BPM: 50, 70, 85). Al lograr una velocidad sube a la siguiente y el conteo empieza solo; al segundo intento fallido en la misma, baja una. También se puede elegir cualquiera en la fila de velocidades, y el conteo arranca con ese clic. Todo pasa dentro del mismo paso, que se supera con la última.
3. **De memoria:** la parte sin ver.
4. **Conecta con lo que ya sabes:** al 80 % del tempo, de corrido, desde el principio del nivel hasta esta parte. La primera parte de un nivel se conecta con la última del anterior.

**Cierre del nivel:** el nivel completo de memoria y, desde el segundo, la canción desde el principio hasta ahí al 80 %. Tocar desde el compás 1 se deja para el cierre porque hacerlo en cada parte repetiría casi toda la canción ya avanzada. **Toda la canción:** al 80 %, a tiempo, de memoria sin prisa, y de memoria con el metrónomo. Si un paso sería igual a otro (por ejemplo, conectar las dos únicas partes ya es tocar toda la canción), no se repite.

### Compás de entrada (2026-12-14, idea de Fer)
Cada parte nueva se empieza a tocar en el último compás de la anterior, que ya se sabe: así la mano ensaya cómo llega y no se pierde entre un compás y otro. Por ejemplo, la parte de los compases 5 a 8 empieza en el 4.

- **Dónde:** en cada mano sola, en las dos juntas, con el metrónomo y de memoria; también al pasar de un nivel al siguiente. No en la primera parte, ni en Cambios de posición, Conecta, los cierres y Toda la canción.
- **Cómo se ve:** más tenue y con la etiqueta "Ya te lo sabes", en la partitura y en las notas que caen. De memoria se queda a la vista: solo se nubla lo nuevo (2026-12-27).
- **No se califica:** si la nota no es, se avisa igual, pero ni los aciertos ni los errores de ese compás cuentan. La precisión, las estrellas, el mapa de compases y los compases en blanco salen solo de lo nuevo.
- **Cuándo no sale:** si todavía no se supera con las dos manos un paso que incluya ese compás (quien entra directo a una parte empieza en lo nuevo), si esa mano no toca nada en él o si, por una repetición, no suena justo antes de la parte.
- **Avance:** los pasos siguen siendo los mismos compases, así que lo guardado no cambia.
- **Código:** `entry` y `entryFor` en `src/practice/autoLesson.ts`, `leadBeats` en `planRun` (`src/practice/session.ts`), `fromBeat` en `src/practice/grader.ts` e `inLead` en `src/practice/waitMode.ts`.

### Cambios de posición
- **Cuáles:** por mano, entre dos momentos seguidos: un **salto** (el centro de la mano se mueve 8 semitonos o más; de 11 a 13 se dice "sube/baja una octava") o un **cambio de acorde** (dos o más notas nuevas). Se eligen los 2 más difíciles de cada mano en la parte, sin repetir. El que llega desde la parte anterior pesa más, porque ahí es donde uno se queda en blanco.
- **Cómo se ensayan:** cada cambio se toca en cuatro vueltas, de donde sale la mano a donde llega: con pausa de 2 s, con pausa de 1 s, sin pausa y sin ver las teclas. En la pausa la mano se mueve y se coloca; las teclas que roce no cuentan. En la vuelta sin ver, después de 2 equivocadas se enseñan las teclas.
- La app no sugiere qué dedos usar: eso queda pendiente (`../18-backlog.md`). Las piezas cortas del contenido casi no tienen cambios difíciles; donde no hay, el paso no aparece.

### Tocar de memoria
- **Primero se ve (2026-12-27, pedido de Fer: solo con el número de compás no sabía dónde empezaba):** la parte aparece clara, con «Empiezas aquí» en la primera nota. Lo que no es de esa parte está nublado desde el principio.
- **Luego se nubla:** al tocar la primera nota o, con el pulso, desde el conteo. Donde hay algo que tocar queda una marca borrosa: dice cuándo, no qué nota. Lo que se toca se va despejando. Un compás que se repite no se despeja hasta la última vez, porque se podría leer en la segunda vuelta.
- **En las dos vistas:** en la partitura, y en las notas que caen, donde cada momento es una franja de lado a lado. Las notas nubladas no se difuminan: se quitan del dibujo, para que no se alcancen a leer.
- **Avance:** una barra con un tramo por compás, sin números; en ámbar, donde hizo falta ayuda. Al terminar, **Ver dónde** los señala en la partitura.
- Con el pulso y de memoria, el conteo no empieza solo: primero hay que poder verla.
- **En A mi ritmo:** si pasan 10 segundos sin tocar, si hay 3 equivocadas en el mismo lugar o si se presiona **💡 No me acuerdo**, la app da la nota que sigue. Se despeja solo esa nota, cuenta como un error y el compás queda marcado; al final dice "Te quedaste en blanco en el compás 6. Repásalo desde el compás anterior". Las flechas no adelantan.
- **Con el pulso:** no hay ayuda, porque la música no se detiene.

### Para pasar y avance guardado
- **Para pasar:** 75 % en los pasos de una mano con metrónomo y en los cambios de posición, y 80 % en los demás. Cada paso se puede saltar. Al llegar a un paso con metrónomo, el conteo empieza solo en cuanto la partitura está dibujada; con el avance automático apagado espera a **Empezar** (2026-12-12: Fer vio que el metrónomo no iniciaba).
- **Avance:** se guarda en este navegador, por perfil y partitura. Si los pasos cambian (al corregir la partitura o con una versión nueva de la app), se conserva el avance de los que siguen siendo los mismos y se retoma en el paso en que iba o, si ya no existe, en el primero de esos compases. También recuerda en qué velocidad iba la escalera. Al abrir, ofrece "Continuar: Nivel 1 · Parte 2, paso 3"; "Empezar de nuevo" pregunta antes de borrar. Al terminar: estrellas (las del peor paso superado, como en las lecciones) y Bit. Con el avance automático encendido, los pasos siguen solos (`05-lecciones.md`, "Sin soltar el piano").

Código: `src/practice/autoLesson.ts` (niveles y pasos), `src/practice/moves.ts` (cambios de posición), `src/screens/score/AutoLessonScreen.tsx`, `LevelMap.tsx` (mapa), `MoveDrill.tsx` (ensayo de los cambios), `src/practice/memoryFog.ts` (qué se nubla) y `MemoryBar.tsx` (el avance). Pruebas: `autoLesson.test.ts`, `moves.test.ts`, `memoryFog.test.ts`, `waitMode.test.ts` y `e2e/auto-lesson.spec.ts`. **Falta probar lo nuevo con el PSR-E383 y con la canción de Fer.** Las ideas que siguen están en `../18-backlog.md`, "Para aprender mejor una canción".

## Mis compases difíciles
Pedido de Fer (2026-12-24), de la lista de ideas del 12 de diciembre: "siempre me trabo en el mismo compás y repito toda la parte".

- **Cuáles son:** un compás sale mal si en un intento queda por debajo de 80 % o si, de memoria, te quedaste en blanco en él. Entra a la lista si salió mal en alguno de sus dos últimos intentos, y **sale cuando te sale bien dos veces seguidas**. Se miran los últimos 30 días.
- **De dónde salen los datos:** de cualquier intento terminado de esa canción: suelta, en una lección o en Aprender paso a paso, en A mi ritmo y Con el pulso. No cuentan los que se dejan a medias, las pasadas de Repetir ni lo que se toca en el modo exposición.
- **En A mi ritmo**, el resultado de un compás es aciertos / (aciertos + errores). Antes esos errores no se guardaban por compás.
- **La práctica corta:** toma los tres más difíciles y toca cada uno con el compás anterior y el siguiente, porque casi siempre falla la unión. Si van seguidos se practican juntos. Son tres pasos por tramo: a mi ritmo, con el pulso al 70 % y a la velocidad de la canción. Se pasa con 80 % y cada paso se puede saltar.
- **La mano** es la del último intento en que falló.
- **Al terminar** dice cuáles ya salieron de la lista y cuáles faltan, según lo guardado y no según los pasos dados.
- Si cuesta más de la mitad de la canción (y son 5 compases o más), sugiere Aprender paso a paso.
- **Intentos de antes del 2026-12-24:** no decían de qué compás era cada resultado; solo se aprovechan los de la pieza completa Con el pulso.
- **Límite:** al corregir una partitura y mover compases, los intentos viejos siguen con el número anterior.
- **Código:** `src/practice/hardSpots.ts` (reglas), `src/progress/useHardMeasures.ts` y `src/screens/score/HardSpotsScreen.tsx` (`/partituras/:id/dificiles` y `/partituras/mias/:id/dificiles`). Pruebas: `hardSpots.test.ts` y `e2e/hard-spots.spec.ts`. **Falta probarlo con el PSR-E383**, sobre todo si 80 % y dos veces seguidas son buenos valores.

## Repaso del día
Pedido de Fer (2026-12-24), de la lista de ideas del 12 de diciembre: "ayer me salía y hoy ya no me acuerdo".

- **Qué se repasa:** las partes superadas **de memoria** en Aprender paso a paso. Superar de memoria un nivel o la canción completa cuenta para todas sus partes. Las que solo se tocaron viendo la partitura no entran.
- **Cuándo:** al día siguiente de aprenderla; si sale, a los 3 días y después cada 7. Si no sale, al día siguiente, y vuelve a empezar la cuenta. Las partes que ya estaban superadas antes de existir el repaso tocan desde el primer día.
- **Solo cuenta el primer resultado del día en que toca:** repetirla enseguida no cambia la fecha. Superarla otra vez en Aprender paso a paso cuenta igual.
- **Cómo:** en A mi ritmo, sin ver, con las mismas ayudas de "Tocar de memoria" y 80 % para pasar. Cinco partes como máximo por sesión, las más atrasadas, en el orden de la canción. Una parte saltada sigue pendiente.
- **Dónde avisa:** botón 🧠 Repaso del día en la canción y en el mapa de Aprender paso a paso, y en **Práctica de hoy** de Inicio, con la canción más atrasada. No se abre solo: quien entra a tocar otra cosa no queda atorado.
- **Empezar de nuevo** en Aprender paso a paso borra también las fechas. El respaldo las incluye.
- **Límite:** si una canción se corrige, sus partes se vuelven a leer hasta que se abre Aprender paso a paso; las que tengan compases que ya no existen no se piden.
- **Código:** `src/practice/review.ts` (reglas), `src/progress/reviewStore.ts` (fechas) y `src/screens/score/ReviewScreen.tsx` (`/partituras/:id/repaso` y `/partituras/mias/:id/repaso`). Pruebas: `review.test.ts`, `reviewStore.test.ts` y `e2e/daily-review.spec.ts`. **Falta probarlo varios días seguidos con el PSR-E383**, sobre todo si 1, 3 y 7 días son buenos plazos.

## Criterios de aceptación
- [ ] Tocando con un MIDI grabado perfecto, la precisión es 100 %.
- [ ] Desplazando todo 150 ms, todas las notas salen amarillas en principiante.
- [ ] Un acorde de 3 notas tocado con 60 ms de dispersión cuenta como correcto.
