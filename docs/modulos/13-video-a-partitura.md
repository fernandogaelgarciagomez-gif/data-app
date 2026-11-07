# Módulo 13 · Video a partitura

Función experimental (2026-11-05): convierte un video de notas que caen sobre un teclado (tipo Synthesia) en una partitura para practicar. Está en **Herramientas → Video a partitura**. Era la idea original de Fer: subir un video de cascada y aprenderlo en la app.

## Pasos
1. **Subir el video** (MP4, WebM o MOV; máx. 200 MB y 6 min). Solo archivos: los enlaces de YouTube o TikTok no funcionan (descargar de esas plataformas va contra sus reglas y el navegador lo bloquea).
2. **Buscar el teclado:** se toman 41 cuadros repartidos en todo el video y la mediana de cada píxel da un cuadro "sin notas". En ese cuadro se busca, fila por fila, la franja de las teclas negras: tramos oscuros en grupos de 2 y 3 que se alternan. Si hay varios teclados (por ejemplo, el dibujado y el de la cámara), gana el que tiene las negras del mismo ancho y movimiento justo encima, donde caen las notas; los otros quedan para elegirlos a mano.
3. **Nombrar las teclas:** por su lugar en el teclado, no por los letreros del video, así que da igual si el video dice Do-Re-Mi o C-D-E. Los grupos de 2 son Do# y Re#; los de 3, Fa#, Sol# y La#. El ancho de una blanca sale de una octava (7 blancas, 3 huecos cortos y 2 largos entre negras).
4. **Octava:** el video no dice cuál es el Do central. Si se ve un teclado completo de tamaño conocido (88, 76, 61 o 49 teclas) se usa ese; si no, el Do más cercano al centro es el Do4. El alumno lo puede subir o bajar con los botones de Octava.
5. **Leer las notas por la zona de caída** (2026-11-07, lo que se usa si los bloques tienen color y caen). Es lo más preciso: en cada cuadro (20 por segundo) se ve cada bloque completo, con su largo, su color y el hueco que lo separa del siguiente.
   - **La zona:** desde justo encima del teclado (o del destello) hacia arriba, mientras haya movimiento.
   - **Bloques de cada cuadro:** en cada fila se buscan tramos de color y cada uno va a su tecla. Luego, tecla por tecla de arriba abajo, el bloque sigue mientras no aparezca un hueco oscuro: una fila más oscura que el 60 % de lo más claro que tiene arriba y abajo. La letra del bloque (clara, en una cajita gris o con borde oscuro) no lo corta, porque a sus lados sigue el color del bloque. Así salen separadas dos notas iguales pegadas, que en estos videos solo separa un borde oscuro de 2 píxeles.
   - **Velocidad:** una recta por cada bloque seguido varios cuadros; la mediana de todas.
   - **Cuadros desparejos:** los videos de TikTok no tienen los cuadros parejos y el navegador a veces repite uno o se salta otro. Como todos los bloques caen juntos, lo que bajaron desde el cuadro anterior dice cuánto tiempo pasó de verdad; se usa solo como corrección de cada cuadro respecto a sus vecinos (se le quita la deriva lenta con la mediana de ±40 cuadros), para que el redondeo no se acumule.
   - **Grabaciones que se congelan:** si la computadora va ocupada al grabar (como en la prueba de interfaz), el video puede repetir el mismo cuadro varias veces y luego saltar de golpe al instante real. Si después de cuadros iguales todos los bloques bajan juntos mucho más de lo normal, y lo confirman más bloques que un paso normal, esos cuadros vuelven al instante en que se congeló y el salto se suma completo. Para el mínimo de estimaciones solo cuentan los cuadros que cambiaron (2026-11-07).
   - **Inicio y fin:** la orilla de abajo de un bloque dice cuándo tocará el teclado (empieza la nota) y la de arriba cuándo termina. Cada bloque se ve en unos 40 cuadros, así que sus estimaciones se juntan alrededor de un instante. Un grupo cuenta si tiene al menos el 40 % de las estimaciones posibles a ±0.03 s. Un logo quieto, un letrero o un cuadro donde dos bloques se ven pegados no llegan, y solo cuentan los bloques que se ven caer de un cuadro a otro.
   - **Qué es caer (2026-11-07):** en un cuadro cercano (±4) la misma tecla tiene un bloque donde debía estar según el tiempo que pasó, y movido entero: si se ven las dos orillas, bajan lo mismo (±2 px). Si en tantos cuadros cercanos como esos el bloque aparece idéntico aunque pasó el tiempo, está quieto. Así no cuentan un logo de dos partes, donde la parte de arriba queda unos cuadros después donde estaba la de abajo, ni un bloque de la animación del final que crece hacia abajo con la orilla de arriba fija. En el video de TikTok, después del cambio de la grabación congelada, salían por eso dos Re2 del logo antes de la música y una nota después de que acaba el video (293 notas y 57 compases).
   - **Manos por color:** si los bloques tienen dos tonos bien distintos (azul y verde, por ejemplo), la mano izquierda es la del tono con las notas más graves. Con un solo color, las manos van por altura.
   - Si no hay bloques de color cayendo (por ejemplo, videos que solo encienden las teclas), se usa la lectura de abajo.
6. **Leer las notas por las teclas** (la lectura de antes, de respaldo). Hay dos pistas y se juntan:
   - **La tecla se enciende:** su color se aleja del de reposo (la mediana de sus cuadros menos coloridos). Es el momento exacto de la nota, pero hay videos que no encienden todas las teclas: en el de Fer, varias notas Mi3 no encendían su tecla.
   - **El bloque pasa encima del teclado:** en tres filas arriba del teclado se buscan tramos de color distinto al fondo; cada tramo va a la tecla más cercana a su centro (uno muy ancho son varias blancas juntas). Así un bloque de una blanca no marca la negra de al lado, que era el problema del primer experimento, y el letrero del bloque no lo parte.
   - **Destellos (2026-11-07):** muchos videos (por ejemplo, los de TikTok) dibujan un destello blanco justo encima de la tecla que suena, más ancho que la tecla. Leído ahí, marcaba también a las 2 o 3 vecinas. Ahora, con los cuadros de muestra, se elige la franja más cercana al teclado donde lo que cambia es sobre todo color (los bloques) y no blanco (el destello), y si los bloques tienen color, lo blanco o gris que pase (destellos, chispas, letreros) no cuenta. Con bloques blancos o sin destello se lee justo encima del teclado, como antes. Código: `tuneFallRows`.
   - Cuando las dos ven la misma nota manda la tecla, y la duración es la más larga de las dos. Los bloques sueltos se corren lo que suelen adelantarse a la tecla: la diferencia más común entre una tecla que se enciende y un bloque de esa tecla. Un bloque que pasa en un solo cuadro no cuenta.
   - **Notas repetidas:** hay videos donde la tecla se queda encendida mientras la nota se repite; cada bloque que llega mientras sigue encendida es una nota nueva.
   - Una tecla que se enciende menos de 0.15 s sin ningún bloque encima es el brillo de la vecina y no cuenta.
   - **Cortes de escena:** si más del 40 % de las teclas cambia a la vez (intro, final, transición), esos cuadros no cuentan.
7. **Partitura:** las notas pasan por el arreglo de **piano solo** de MP3 a piano (`modulos/07-mp3-a-piano.md`) en modo exacto, porque vienen de bloques y no de escuchar un audio:
   - No se quitan las notas cortas ni se unen dos iguales seguidas (una nota repetida deja un hueco de 0.03 s).
   - El tempo se afina con decimales (±1.5 BPM) hasta que los inicios caen justo en la rejilla de corcheas. En el video de TikTok era 132, no 133: con 133 la rejilla se corría medio tiempo en 100 s y las negras salían con puntillo.
   - El compás empieza donde caen las notas largas del bajo; lo de antes queda como anacrusa, sin compases vacíos.
   - **Tresillos:** tiempo por tiempo se elige la rejilla normal o la de tresillos (tercios), solo si la normal claramente no encaja. Se escriben con su marca de tresillo (`time-modification` 3:2 y corchete) en el MusicXML, que ahora usa 12 divisiones por negra.
   - Una nota que termina un poco antes que la siguiente de su mano se alarga hasta ella (estos videos dibujan las notas un 4 % más cortas): una redonda sale redonda y no de 3¾.
   - Cada nota va en la mano de su color si se supo; si no, por altura (Do4 hacia arriba, derecha).
   - El alumno puede cambiar el tempo y llevarla a una tonalidad sencilla.
8. **Guardar:** con el **nombre de la pieza** que escribe el alumno. Se sugiere el del archivo sin guiones; si el archivo se llama como lo nombra la cámara, WhatsApp o una descarga (`VID_2026…`, `1a9dcf79…`), el campo queda vacío y se guarda como "Mi video" si no se escribe nada (`src/import/title.ts`). Queda en Tus partituras como "Importada de un video", con cascada, lección automática y editor de corrección como cualquier otra.

## Código
- `src/video/cascade.ts`: todo lo de arriba sobre cuadros de píxeles, sin pantalla. La zona de caída: `fallZone`, `zoneBlocks`, `fallSpeed`, `frameClock`, `steadyClock`, `handsByColor` y `notesFromBlocks`; la lectura por las teclas: `readFrame` y `detectNotes`. 32 pruebas en `cascade.test.ts` con videos dibujados:
  - El teclado: centrado y como el de Fer, 88 teclas, dos teclados.
  - La lectura por las teclas: teclas que no se encienden, notas repetidas, destello, brillo de la vecina, cortes de escena.
  - La zona de caída: bloques que caen con borde y letra; dos notas iguales pegadas; corcheas cortas donde la letra ocupa casi todo el bloque, con el borde oscuro de la letra y su interior gris; un logo que salta y uno quieto de dos partes (también con las partes separadas justo lo que caen los bloques en unos cuadros); un bloque que crece sin caer en la animación del final; el destello; cuadros desparejos (video de 15 y de 25 cuadros por segundo leído a 20); una grabación que se congela al principio y luego salta; el reloj que no se desvía; las manos por color; bloques que no caen.
- `src/mp3/arrange.ts`: el arreglo exacto (`exact`): `readableTempo`, `refineTempo`, `downbeatShift`, `toBeatsExact` (tresillos) y `closeSmallGaps`. Sus pruebas están en `arrange.test.ts`.
- `src/import/model.ts`: escribe los tresillos (`time-modification` y corchete) con 12 divisiones por negra y nombra con bemoles los pasajes de Si♭, Mi♭ y La♭ cuando no hay armadura.
- `src/video/read.ts`: abre el video en un `<video>` y saca los cuadros con un `<canvas>` (480 px de ancho como máximo). Los WebM grabados en el navegador no dicen cuánto duran: se busca el final para saberlo. En cada cuadro lee la zona de caída y las teclas; al final usa la zona si dio al menos 4 notas.
- `src/screens/tools/VideoTool.tsx`: la pantalla, con la vista del teclado encontrado (puntos sobre cada tecla, los Do con su nombre y el Do central en rosa) y una línea que dice de dónde salieron las notas y las manos.
- `e2e/video.spec.ts`: la prueba graba en el navegador un video de una escala que cae, lo sube, revisa que las notas salieron de los bloques y guarda la partitura con el nombre que se le pone. Con la computadora ocupada falla (ver Pendiente).

## Lo que se midió
Con el video de Fer (576×1024, 25 s, un teclado dibujado arriba y la cámara del teclado real abajo):
- Eligió el teclado dibujado (antes de medir el ancho de las negras elegía el de la cámara).
- Salieron las notas de la melodía en La menor, también las tres Mi3 que no encienden su tecla y que con solo las teclas se perdían.
- Leerlo tarda unos 40 s en la laptop de Fer.
- No hay una partitura de referencia de esa canción, así que no hay un porcentaje de aciertos; las notas se revisaron contra los bloques del video en varios tramos.

Con un video de TikTok que bajó Fer (2026-11-07; 576×1024, 1:42, teclado completo de lado a lado, bloques azules y verdes con su letra y un destello blanco en cada tecla que suena):
- El teclado salió bien desde el principio (Do2 a Re6, con el Do central sobre el letrero C4 del video), pero las notas no: 1164 en 1:42, con racimos de teclas vecinas a la vez, porque los bloques se leían dentro del destello.
- Primera corrección (leer arriba del destello): 239 notas. Todavía faltaban unas 60, dos notas iguales seguidas salían como una sola larga y el ritmo no cuadraba.
- Con la lectura por la zona de caída salen **290 notas**: 218 de la mano derecha (verde) y 72 de la izquierda (azul). Cada nota sale una sola vez, sin pedazos.
  - El arreglo da **132 BPM, 4/4, Do mayor, 52 compases**: el bajo en redondas y blancas (Do4–Si3–La3–Sol3–Fa3–Mi3), la melodía en negras y corcheas, 18 tresillos de negra escritos como tresillos, y la parte central (compases 13–35) con La♭, Si♭ y Mi♭, como dicen las letras de los bloques.
  - Las 290 notas vuelven a salir al leer el MusicXML.
- Cómo se revisó: no hay partitura de referencia.
  - Con la versión de prueba de esta lectura, se compararon fila por fila y tecla por tecla, en los 1016 cuadros (a 10 por segundo), los bloques de color del video contra los que predicen las notas leídas. El 96 % de los píxeles de bloque queda explicado; el 4 % restante es la animación de cierre (98–101 s) y la de «suscrito» (37 s), que no son notas.
  - Se dibujó la partitura y se revisó contra los bloques en varios tramos.
- Lo que se encontró y corrigió en el camino:
  - El destello sobre la tecla.
  - La letra de cada bloque: blanca, en cajita gris o con borde oscuro.
  - Las corcheas pegadas que solo separa un borde oscuro.
  - El logo de TikTok de la intro, quieto y de dos partes.
  - Los cuadros desparejos del video.
  - El tempo con decimales (132, no 133), el tempo a la mitad (66 con todo en semicorcheas) y los tresillos.
  - El logo otra vez y la animación del final, que volvieron a dar notas después del cambio de la grabación congelada (293 notas, 57 compases). Corregido el 2026-11-07 en lo que cuenta como caer; se volvió a leer en la app: **290 notas, 132 BPM, 52 compases**, las mismas notas que antes (difieren 1–2 ms).
- Leerlo tarda unos 3½ min en la laptop de Fer (1:42 de video, a 20 cuadros por segundo).

## Pendiente
- **`e2e/video.spec.ts` con la computadora ocupada:** sola pasa (3 de 3 y otra vez tras la última corrección), pero en la corrida completa del 2026-11-07 (2 navegadores a la vez) leyó 9 notas en vez de 8, y con 4 a la vez ninguna de 8 grabaciones dio 8 notas. No es el lector: esas mismas grabaciones, releídas sin carga, dan lo mismo. La grabación que hace la prueba sale con 2 a 5 cuadros por segundo, huecos de hasta 1.7 s y tiempos corridos hasta 1 s, y cada nota dura 0.5 s. Solución propuesta: guardar una grabación limpia como archivo de la prueba en vez de grabarla cada vez.
- **Otros videos:** probar con videos de otros canales (otros colores, letreros y efectos), con videos que solo encienden las teclas (la lectura de respaldo) y con el PSR-E383.
- **Partitura:** cada mano lleva una sola voz (un bajo sostenido se acorta si la misma mano toca otra nota arriba); un pasaje en otra tonalidad no cambia la armadura, solo los sostenidos por bemoles; no hay tresillos de semicorcheas.
- **Tiempo de lectura:** unos 3½ min para 1:42 de video a 20 cuadros por segundo; se podría leer la zona de caída con menos cuadros.

## Límites a comunicar
- Solo videos de notas que caen o teclas que se encienden, con el teclado a la vista de lado a lado. Si solo se ve a alguien tocando, usar MP3 a piano con el audio.
- Cada canal usa otros colores, letreros y efectos: hay que probar con más videos. Los efectos de brillo o partículas sobre el teclado pueden dar notas falsas.
- Cada mano lleva una sola voz en la partitura: si el bajo se sostiene mientras esa misma mano toca otra nota arriba, el bajo se escribe hasta que empieza la otra.
- Los pasajes en otra tonalidad conservan la armadura del principio; solo se cambian sostenidos por bemoles donde se lee mejor.
- No es una partitura oficial; puede tener errores y se corrige en el editor.
- Derechos de autor: el video se lee solo en la computadora del alumno y el resultado es para su práctica personal (`05-derechos-de-autor.md`). Para la demo del concurso, usar un video propio o de una pieza de dominio público.
