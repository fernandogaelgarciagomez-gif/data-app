# 4. Plan de contenidos

10 unidades de nivel principiante con 40 lecciones, más una unidad extra de acordes con 5 (45 en total). Los tres libros son el **mapa** de qué enseñar y en qué orden; todo el texto y los ejercicios son propios (ver `05-derechos-de-autor.md`).

## Libros guía
| Libro | Rol |
|---|---|
| Michael Aaron, *Curso para Piano, Libro 1* (edición bilingüe) | Orden de la práctica: posiciones de mano, primeras piezas, digitación |
| Vanesa Cordantonopulos, *Curso completo de Teoría de la Música* (lapalanca.com) | Orden de la teoría, niveles I–X |
| F. Beyer, *Escuela Preparatoria de Piano Op. 101* (ed. Pozzoli, Ricordi) | Ejercicios y piezas; muchos con parte del maestro a 4 manos (la app la toca) |

## Proceso de producción de cada lección
1. Claude redacta borrador (explicación, pruébalo, ejercicios, canción, cápsula) en el formato JSON + MusicXML.
2. Fer la prueba en el teclado como alumno principiante.
3. Se anotan dudas y partes difíciles; se reescribe.
4. Revisión del maestro de música que conoce Fer (por unidad).
5. Se marca como lista.

## Estado del contenido (1 de noviembre de 2026)
| Unidades | Estado |
|---|---|
| 1–5 | Borrador listo: 20 lecciones en `public/contenido/lecciones/`, 33 partituras y 5 cápsulas. Pasan la revisión automática de redacción. Falta la prueba de Fer, la revisión del maestro y los videos (las imágenes están desde el 2026-11-01) |
| 6 | Borrador listo (2026-10-29): 4 lecciones, 9 partituras y la cápsula del Barroco. Pasa la revisión automática de redacción. Falta lo mismo que en las Unidades 1–5 |
| 7–8 | Borrador listo (2026-10-29): 8 lecciones, 9 partituras y 2 cápsulas (son y huapango; intervalos en canciones). Pasan la revisión automática de redacción. Las canciones del temario se reemplazaron por piezas propias hasta verificar sus melodías (ver abajo) |
| 9–10 | Borrador listo (2026-10-29): 8 lecciones, 11 partituras y 2 cápsulas (los tres acordes; el director de orquesta). Pasan la revisión automática de redacción. Con esto, las 10 unidades tienen borrador |
| Extra · Acordes | Borrador listo (2026-10-31): 5 lecciones (A.1–A.5), 10 partituras, la canción Canta con Bit y la cápsula de los cuatro acordes. Es opcional: se abre al terminar la Unidad 9 y no bloquea la 10. Pasa la revisión automática de redacción |

**Canciones de las lecciones (2026-12-23):** las 10 tienen ahora una pasada despacio con el pulso, y las 6 a dos manos, cada mano por separado antes de juntarlas (`modulos/05-lecciones.md`). Falta que el maestro revise el orden y las velocidades.

## Unidades y lecciones

### Unidad 1 · El teclado y el sonido
Fuentes: Teoría nivel I · Aaron p. 5–6
| Lección | Contenido | Pruébalo / ejercicio |
|---|---|---|
| 1.1 Conoce tu teclado | Teclas blancas y negras, grupos de 2 y 3 negras | Tocar todos los grupos de 2 negras |
| 1.2 Los nombres de las notas | Do Re Mi Fa Sol La Si; ubicar Do junto a las 2 negras | Encuentra todos los Do, luego todos los Fa |
| 1.3 Agudo y grave, octavas | Propiedades del sonido: altura, duración, intensidad, timbre | Tocar fuerte/suave (la app mide la fuerza) |
| 1.4 Postura y dedos | Sentarse, mano curva, dedos 1–5 | "Toca con el dedo 3 de la derecha" |
Canción: juego "encuentra la nota". Cultura: de dónde viene el piano (Cristofori, 1700).

### Unidad 2 · Pentagrama y clave de Sol
Fuentes: Teoría I · Aaron p. 6–9 · Beyer primeros ejercicios
| Lección | Contenido | Ejercicio |
|---|---|---|
| 2.1 El pentagrama | Líneas, espacios, líneas adicionales | Quiz: ¿línea o espacio? |
| 2.2 Clave de Sol | Do4 a Sol4 en clave de Sol | Lectura: Do–Sol aleatorias |
| 2.3 Redonda, blanca, negra | Valores y su duración en tiempos | Ritmo con una tecla y metrónomo |
| 2.4 Compás de 4/4 | Línea divisoria, doble barra, contar 1-2-3-4 | Melodía Do–Sol mano derecha |
Canción: Oda a la alegría (fragmento simplificado). Cultura: Guido d'Arezzo y el nombre de las notas.

### Unidad 3 · Clave de Fa y mano izquierda
Fuentes: Teoría I–II · Aaron p. 10–14
| Lección | Contenido | Ejercicio |
|---|---|---|
| 3.1 Clave de Fa | Do3 a Sol3 | Lectura en clave de Fa |
| 3.2 Mano izquierda en posición de Do | Dedos 5→1 | Escala de 5 notas izquierda |
| 3.3 Silencios | Silencio de redonda, blanca, negra | Ritmos con silencios |
| 3.4 Compás de 3/4 y blanca con puntillo | Puntillo | Melodía en 3/4 manos alternadas |
Canción: "El vals de Bit", melodía propia en 3/4 con las manos alternadas. Cultura: qué es un vals. *La Canción de cuna de Brahms queda pendiente: su melodía sube hasta Do5 y no cabe en la posición de Do; decidir con el maestro si va en la Unidad 6 o con cambio de posición.*

### Unidad 4 · Legato y manos juntas
Fuentes: Teoría II · Aaron p. 15–18 · Beyer ejercicios a 4 manos
| Lección | Contenido | Ejercicio |
|---|---|---|
| 4.1 Legato | Ligadura de expresión | Escala de 5 notas ligada |
| 4.2 Ligadura de valor | Sumar duraciones | Ritmo con ligaduras |
| 4.3 Tiempos fuertes y débiles | Acentos del compás | Tocar acentuando el 1 (fuerza) |
| 4.4 Manos juntas | Movimiento paralelo y contrario | Ejercicio Beyer con parte del maestro |
Canción: Martinillo, a dos manos (en el borrador el ritmo de "Sol La Sol Fa" va en negras, porque la corchea llega en la Unidad 7). Cultura: el canon y la ronda. *El ejercicio de Beyer con parte del maestro se reemplazó por un ejercicio propio al estilo de Beyer hasta transcribir uno de una edición de dominio público.*

### Unidad 5 · Sostenidos, bemoles y medios tonos
Fuentes: Teoría II y IV · Aaron p. 20–21
| Lección | Contenido | Ejercicio |
|---|---|---|
| 5.1 Tono y semitono | Distancias en el teclado | Tocar semitonos y tonos desde cualquier tecla |
| 5.2 Sostenido y bemol | ♯ y ♭, enarmonía | Encuentra Fa♯ / Si♭ |
| 5.3 Becuadro y alteraciones accidentales | Duran hasta la barra | Lectura con alteraciones |
| 5.4 Patrón de la escala mayor | T-T-S-T-T-T-S | Construir Do mayor y Re mayor |
Canciones: inicio de Para Elisa (Beethoven), por el Mi–Re♯; melodía propia con teclas negras. Cultura: por qué 12 teclas por octava.

### Unidad 6 · Sol mayor y transporte
Fuentes: Teoría IV · Aaron p. 22–28
| Lección | Contenido | Ejercicio |
|---|---|---|
| 6.1 Posición de Sol | Mano en Sol | Escala de 5 notas en Sol |
| 6.2 Escala de Sol mayor y armadura | Fa♯ en la armadura | Escala completa con paso del pulgar |
| 6.3 Transportar | Misma melodía en Do y en Sol | Transportar Oda a la alegría |
| 6.4 Repaso | Mezcla de unidades 4–6 | Lectura a primera vista |
Canción: Minueto en Sol (Petzold), versión simplificada. Cultura: Bach y el Barroco.

*Borrador:* la posición de Sol es Sol4–Re5 para la derecha y Sol2–Re3 para la izquierda. La escala de 6.2 usa el paso del pulgar en una octava con la mano derecha. En 6.3 se transporta "Subir y bajar" (Unidad 2) y la Oda a la alegría. La lectura a primera vista de 6.4 son pasos de `lectura` en la posición de Sol. El Minueto va solo para la mano derecha y sin corcheas, que llegan en la Unidad 7: de cada par de corcheas queda la primera como negra. Sale de la posición en los compases 3–4, 7 y 11–12; la digitación la revisa el maestro.

### Unidad 7 · Corcheas y puntillos
Fuentes: Teoría I–III · Aaron p. 26–30
| Lección | Contenido | Ejercicio |
|---|---|---|
| 7.1 La corchea | Contar "1 y 2 y" | Ritmos de corcheas |
| 7.2 Negra con puntillo | Negra con puntillo + corchea | Ritmos con puntillo |
| 7.3 Tempo y metrónomo | Indicaciones de movimiento (Allegro, Andante) | Misma pieza a 3 tempos |
| 7.4 Síncopa (introducción) | Contratiempo | Ritmos sincopados simples |
Canciones: La cucaracha y Can-can (Offenbach), versión fácil. Cultura: son y huapango.

*Borrador:* los ritmos usan el Do central y las melodías la posición de Do. En 7.3 la misma melodía con puntillo se toca a 60, 76 y 90 BPM. La canción del borrador es **El son de Bit**, propia, a dos manos con síncopa. La cucaracha y Can-can quedan pendientes: no se encontró una fuente confiable de la melodía nota por nota, así que se verifican con el maestro antes de escribirlas, igual que Los pollitos dicen.

### Unidad 8 · Intervalos
Fuentes: Teoría V · Aaron p. 31 · Beyer
| Lección | Contenido | Ejercicio |
|---|---|---|
| 8.1 Qué es un intervalo | Contar notas | Quiz de intervalos en pentagrama |
| 8.2 2.ª a 5.ª | Melódicos y armónicos | Notas dobles mano derecha |
| 8.3 6.ª a 8.ª | Octava | Notas dobles mano izquierda |
| 8.4 Oído | Reconocer 2.ª, 3.ª, 5.ª, 8.ª | Entrenamiento auditivo |
Canciones: Aura Lee (1861) y una pieza de Beyer con notas dobles. Cultura: intervalos en canciones conocidas.

*Borrador:* las notas dobles van con la mano derecha en 8.2 (segunda a quinta desde Do) y con la izquierda en 8.3 (hasta la octava Do2–Do3). 8.4 es el primer paso de oído: segunda mayor, tercera mayor, quinta justa y octava, 10 rondas, mínimo 8. La canción del borrador es el **Vals de las terceras**, propio. Aura Lee y la pieza de Beyer quedan pendientes de verificar y transcribir de una edición de dominio público.

### Unidad 9 · Tríadas y acompañamiento
Fuentes: Teoría V · Aaron p. 33–36, 43
| Lección | Contenido | Ejercicio |
|---|---|---|
| 9.1 Qué es una tríada | Fundamental, tercera, quinta | Construir Do, Fa, Sol |
| 9.2 Mayor y menor | Diferencia de la tercera | Detector de acordes |
| 9.3 Cifrado americano | C, F, G, Am | Tocar acordes por cifrado |
| 9.4 Melodía + acordes | I–IV–V | Canción con acompañamiento |
Canciones: La bamba (I–IV–V) y Canon de Pachelbel (progresión), en Do. Cultura: los tres acordes del rock y la cumbia.

*Borrador:* tríadas de Do, Fa y Sol con los dedos 1-3-5; mayor contra menor con un paso de oído de terceras; cifrado americano con acordes en cualquier octava; acordes de la izquierda sin saltos (Do: Do-Mi-Sol, Fa: Do-Fa-La, Sol: Si-Re-Sol). La canción es **Tres acordes**, propia, con I–IV–V en la izquierda. La **progresión del Canon** va completa (solo armonía, de dominio público). La melodía de La bamba queda pendiente de verificar; la cápsula la menciona como ejemplo de I–IV–V.

### Unidad 10 · Expresión
Fuentes: Teoría III · Aaron p. 37–42
| Lección | Contenido | Ejercicio |
|---|---|---|
| 10.1 Compás de 6/8 | Subdivisión ternaria | Ritmos en 6/8 |
| 10.2 Staccato | Notas cortas | Staccato vs legato |
| 10.3 Dinámica | pp, p, mf, f, crescendo, diminuendo | Calificación de fuerza |
| 10.4 Signos de repetición | Barra de repetición, D.C., casillas | Pieza con repeticiones |
Canciones: Barcarola (Offenbach, 6/8), Sobre las olas (Rosas, vals) y pieza final: Minueto en Fa K. 2 (Mozart). Cultura: qué hace un director de orquesta.

*Borrador:* las canciones son propias hasta verificar las del temario: **Barcarola de Bit** (6/8, dos manos; en 10.1 se practica como ejercicio) y **La despedida de Bit**, la canción de la unidad y pieza final, con matices, staccato y una repetición de los compases 1–4. La dinámica se practica con pasos Pruébalo de fuerza (suave y fuerte); la partitura con matices se toca en modo espera porque la fuerza todavía no se califica dentro de una partitura. Las casillas de primera y segunda vez y el D.C. quedan para después.

### Unidad extra · Acordes para acompañar canciones
Lecciones de acordes para tocar y cantar (estilo pop/urbano). Es opcional: se abre al terminar la Unidad 9 y no bloquea la 10.
| Lección | Contenido |
|---|---|
| A.1 Los 4 acordes del pop | I–V–vi–IV en Do (C–G–Am–F) |
| A.2 Progresión menor del reggaetón y trap | i–VI–III–VII (Am–F–C–G) y variantes |
| A.3 Patrones de mano izquierda | Bajo en blancas, octavas, arpegio |
| A.4 Ritmos de acompañamiento | Balada, reggaetón (3-3-2), corrido/ranchera (bajo-acorde) |
| A.5 Leer cifrado de canciones | Cómo leer acordes sobre una letra |
Las progresiones de acordes no tienen dueño; se enseñan con ejemplos propios. Las canciones de los artistas favoritos (Latin Mafia, NSQK, Kanye West, Álvaro Díaz…) se practican con **MP3 a piano** para uso personal; no se incluyen en la app.

## Canciones mexicanas tradicionales o de dominio público (propuesta)
| Canción | Uso | Unidad |
|---|---|---|
| Los pollitos dicen | Primeras 5 notas | 2 |
| Naranja dulce | Mano derecha | 2–3 |
| De colores | Manos alternadas | 4 |
| La cucaracha | Corcheas | 7 |
| La bamba (son jarocho) | Ritmo y acordes I–IV–V | 9 |
| Las mañanitas (melodía tradicional) | 3/4, canción de cierre | 3 o 10 |
| La llorona | Tonalidad menor, 3/4 | Intermedio |
| La Adelita | Acompañamiento | 9 |
| Sobre las olas (Juventino Rosas, † 1894) | Vals completo | 10 |
| Las golondrinas (Narciso Serradell, † 1910) | Expresión, legato | 10 |
Cada una se transcribe y arregla de forma propia. Verificar autoría de cada una antes de incluirla (algunas versiones populares tienen arreglos protegidos). Se evita "Cielito lindo" hasta confirmar su situación.

## Piezas elegidas (todas de dominio público)
En los borradores ya van la Oda a la alegría, Martinillo, Para Elisa (inicio), el Minueto en Sol y la progresión del Canon. Las demás siguen elegidas pero todavía no están: mientras se verifican sus melodías van piezas propias (ver cada unidad y `12-preguntas-abiertas.md`).

| Unidad | Pieza | Compositor | Por qué |
|---|---|---|---|
| 2 | Oda a la alegría (fragmento) | Beethoven | 5 notas, mano derecha |
| 2–3 | Los pollitos dicen / Naranja dulce | Tradicional | Melodías conocidas |
| 3 | Canción de cuna | Brahms | 3/4 |
| 4 | Martinillo | Tradicional | Canon, manos juntas |
| 4 | De colores | Tradicional | Manos alternadas |
| 5 | Para Elisa (inicio) | Beethoven | Sostenidos |
| 6 | Minueto en Sol | Petzold | Sol mayor |
| 7 | La cucaracha | Tradicional | Corcheas |
| 7 | Can-can | Offenbach | Ritmo rápido |
| 8 | Aura Lee | Poulton | Intervalos |
| 9 | La bamba | Tradicional | I–IV–V |
| 9 | Canon en Re (en Do) | Pachelbel | Progresión de acordes |
| 10 | Barcarola | Offenbach | 6/8 |
| 10 | Sobre las olas | Juventino Rosas | Vals, expresión |
| 10 | Minueto en Fa K. 2 | Mozart | Pieza final |
| Bonus | Las mañanitas, La llorona, La Adelita, Las golondrinas | Tradicional / Serradell | Repertorio mexicano |

### Para niveles siguientes
Gymnopédie n.º 1 (Satie), Preludio en Mi menor Op. 28 n.º 4 (Chopin), Preludio en Do BWV 846 (Bach), Clair de lune (Debussy, versión simplificada), Marcha turca (Mozart, simplificada), Claro de luna 1.er mov. (Beethoven).

Todas se transcriben y arreglan de forma propia; se verifica cada fuente antes de publicar.

## Después del prototipo
| Nivel | Contenido | Fuente |
|---|---|---|
| Intermedio 1 | Escalas mayores con ♯ y ♭; círculo de quintas | Teoría IV; Aaron final; Beyer escalas |
| Intermedio 2 | Menores natural, armónica, melódica; relativas; pentatónica; cromática | Teoría IV; Beyer |
| Intermedio 3 | Séptimas, inversiones, arpegios, cifrado completo | Teoría V |
| Avanzado 1 | Campo armónico, funciones, cadencias (mayor y menor) | Teoría VI–VII |
| Avanzado 2 | Dominantes secundarios, sustitutos tritonales, intercambio modal | Teoría VIII |
| Avanzado 3 | Improvisación, modos, rearmonización, tensiones, transporte, modulación | Teoría IX–X |

## Cápsulas de cultura (borrador de lista)
Cristofori y el piano · Guido d'Arezzo · El vals · El canon · 12 notas por octava · Bach · Son y huapango · Intervalos famosos · Tres acordes · El director de orquesta · Cuatro acordes (unidad extra). Las 11 están escritas en `public/contenido/capsulas/`.
Se pueden reutilizar o enlazar con la cuenta de historia de la música de Fer (confirmado: se conectan).
