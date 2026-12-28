# Módulo 13 · Video a partitura

Función experimental (2026-11-05; última medición, 2026-11-11): convierte un video de notas que caen sobre un teclado (tipo Synthesia) en una partitura para practicar. Está en **Canciones → Video a partitura** (antes Herramientas). Era la idea original de Fer: subir un video de cascada y aprenderlo en la app.

## Pasos
1. **Subir el video** (MP4, WebM o MOV; máx. 200 MB y 6 min). Solo archivos: los enlaces de YouTube o TikTok no funcionan (descargar de esas plataformas va contra sus reglas y el navegador lo bloquea).
2. **Buscar el teclado:** se toman 41 cuadros repartidos en todo el video y la mediana de cada píxel da un cuadro "sin notas". Si en un píxel al menos una cuarta parte de los cuadros no tiene color (fondo negro o gris, teclas blancas o negras), la mediana sale solo de esos (2026-11-07): si no, una nota que suena más de la mitad del tiempo (un bajo largo, un acorde que se repite) dejaba su color como fondo y el bloque se confundía con él. Y si un píxel todavía quedó de color, pero en al menos 2 cuadros se vio como el resto de su fila, su fondo es ese (2026-11-08): así no desaparece una tecla que suena casi todo el video, también con fondos de color. Un logo de color quieto sigue siendo fondo. En ese cuadro se busca, fila por fila, la franja de las teclas negras: tramos oscuros en grupos de 2 y 3 que se alternan. Si hay varios teclados (por ejemplo, el dibujado y el de la cámara), gana el que tiene las negras del mismo ancho y movimiento justo encima, donde caen las notas; los otros quedan para elegirlos a mano.
   - **Cuadros sin teclado (2026-11-11):** en la intro, el final o una transición no se ve el teclado. Esos cuadros solo sirven para encontrarlo: el fondo, el movimiento y el color de los bloques salen de los demás, y al leer no se buscan bloques en ellos. Antes, cuatro cuadros de una pantalla de título bastaban para que un video de bloques rosas se leyera como de bloques blancos.
   - **Teclados con sombra o en 3D (2026-11-11):** fila por fila, el gris de las teclas blancas puede confundir la búsqueda en parte del teclado, y la franja quedaba más corta (los bloques se buscaban dentro del teclado). Una vez encontrada, la franja sigue hacia arriba y hacia abajo mientras casi todas las negras se vean más oscuras que sus lados.
   - **Fondo que cambia (2026-11-11):** si en el cuadro de muestra típico cambia más del 40 % de lo de encima del teclado, el video tiene varias imágenes de fondo (una por canción, por ejemplo). Entonces se mira un cuadro por segundo, se parte donde dos seguidos son muy distintos y cada tramo saca su propio fondo. La pantalla avisa que se leyó por partes. En un video normal cambia entre 2 y 20 %.
3. **Nombrar las teclas:** por su lugar en el teclado, no por los letreros del video, así que da igual si el video dice Do-Re-Mi o C-D-E. Los grupos de 2 son Do# y Re#; los de 3, Fa#, Sol# y La#. El ancho de una blanca sale de una octava (7 blancas, 3 huecos cortos y 2 largos entre negras).
4. **Octava:** el video no dice cuál es el Do central. Si se ve un teclado completo de tamaño conocido (88, 76, 61 o 49 teclas) se usa ese; si no, el Do más cercano al centro es el Do4. El alumno lo puede subir o bajar con los botones de Octava.
5. **Leer las notas por la zona de caída** (2026-11-07, lo que se usa si los bloques tienen color y caen). Es lo más preciso: en cada cuadro (20 por segundo) se ve cada bloque completo, con su largo, su color y el hueco que lo separa del siguiente.
   - **La zona:** desde justo encima del teclado (o del destello) hacia arriba, mientras haya movimiento y el fondo siga igual (2026-11-07). Se detiene donde empieza otra cosa encima, como la franja blanca con la partitura que corre en algunos videos: lo que se mueve ahí no cae y los bloques que entran se ven cortados por ella. Una raya (como la línea donde suenan las notas) no la corta: hace falta otro fondo en al menos el ancho de una tecla blanca.
   - **Bloques de cada cuadro:** en cada fila se buscan tramos de color y cada uno va a su tecla. Luego, tecla por tecla de arriba abajo, el bloque sigue mientras no aparezca un hueco oscuro: una fila más oscura que el 60 % de lo más claro que tiene arriba y abajo. Así salen separadas dos notas iguales pegadas, que en estos videos solo separa un borde oscuro de 2 píxeles. La letra del bloque no lo corta:
     - Lo más claro de cada fila se mide en todo el ancho del bloque de esa tecla, no solo en el centro (2026-11-07). Una letra con contorno oscuro (una «E» blanca con borde) cruza el centro con rayas oscuras, pero a sus lados sigue el color del bloque; el hueco entre dos notas no tiene color en todo el ancho.
     - Lo claro sin color (la cajita de la letra) sigue siendo parte del bloque hasta 1.3 anchos de blanca abajo de su color, y 0.4 hacia arriba: las letras van abajo del bloque y a veces en una cajita gris más alta que ancha.
   - **Destello al llegar:** una orilla de abajo a menos de ¾ del ancho de una blanca del final de la zona no es la del bloque; ya llegó al teclado o se metió en el destello que marca la nota, que en algunos videos queda unas filas arriba (2026-11-07). Se toma como cortada y la nota se mide con su orilla de arriba.
   - **Distinto del fondo (2026-11-11):** un píxel es de un bloque si su color está lejos del del fondo, o si tiene color claro donde el fondo no tiene, aunque en luz se parezcan: un bloque azul oscuro sobre una imagen gris. El halo tenue de un bloque no llega a tener color claro, así que no cuenta.
   - **Colores apagados (2026-11-11):** si con la regla de siempre (60 de diferencia entre el canal más alto y el más bajo) no hay una franja donde lo que cambia sea color, se prueba con una más suave en lo oscuro (una cuarta parte del canal más alto). Si así sí la hay, los bloques del video son de un color apagado y se leen con esa regla. No se usa en todos los videos: con ella las chispas tenues pasan por notas.
   - **El nombre de la nota debajo del bloque (2026-11-11):** Synthesia escribe el nombre de las teclas negras en la parte de abajo del bloque, con letras sueltas sobre un fondo oscuro. Esas filas no llenan el ancho del bloque. Pegadas debajo de un bloque son parte de él (la nota empieza donde terminan las letras); solas, o si a esa altura la tecla de al lado tiene un bloque, no son nada. Antes, cada nota de tecla negra salía a veces partida en dos y 0.1 s tarde.
   - **Lo quieto (2026-11-11):** un bloque idéntico durante medio segundo seguido no cae: es una marca de agua, un logo o la barra de avance del programa, y se quita antes de medir. Solo cuentan los cuadros donde algo cambió, para no confundirlo con una grabación congelada; una nota que se repite cada medio segundo pasa por el mismo lugar, pero no se queda.
   - **La barra de arriba (2026-11-11):** en Synthesia los bloques entran por debajo de la barra del programa, unas filas más abajo del principio de la zona. Un bloque que entra se queda con la orilla de arriba en esa fila mientras la de abajo baja, y parecía crecer en lugar de caer: se perdían las notas largas. La fila que junta muchas más orillas de arriba que las demás, en al menos 3 teclas, es el techo: los bloques que llegan a él cuentan como cortados y lo que queda entero por encima se descarta.
   - **Velocidad:** una recta por cada bloque seguido varios cuadros; la mediana de todas.
   - **Cuadros desparejos:** los videos de TikTok no tienen los cuadros parejos y el navegador a veces repite uno o se salta otro. Como todos los bloques caen juntos, lo que bajaron desde el cuadro anterior dice cuánto tiempo pasó de verdad; se usa solo como corrección de cada cuadro respecto a sus vecinos (se le quita la deriva lenta con la mediana de ±40 cuadros), para que el redondeo no se acumule.
   - **Grabaciones que se congelan:** si la computadora va ocupada al grabar (como en la prueba de interfaz), el video puede repetir el mismo cuadro varias veces y luego saltar de golpe al instante real. Si después de cuadros iguales todos los bloques bajan juntos mucho más de lo normal, y lo confirman más bloques que un paso normal, esos cuadros vuelven al instante en que se congeló y el salto se suma completo. Para el mínimo de estimaciones solo cuentan los cuadros que cambiaron (2026-11-07).
   - **Inicio y fin:** la orilla de abajo de un bloque dice cuándo tocará el teclado (empieza la nota) y la de arriba cuándo termina. Cada bloque se ve en unos 40 cuadros, así que sus estimaciones se juntan alrededor de un instante. Un grupo cuenta si tiene al menos el 40 % de las estimaciones posibles a ±0.03 s. Un logo quieto, un letrero o un cuadro donde dos bloques se ven pegados no llegan, y solo cuentan los bloques que se ven caer de un cuadro a otro.
   - **Qué es caer (2026-11-07):** en un cuadro cercano (±4) la misma tecla tiene un bloque donde debía estar según el tiempo que pasó, y movido entero: si se ven las dos orillas, bajan lo mismo (±2 px). Si en tantos cuadros cercanos como esos el bloque aparece idéntico aunque pasó el tiempo, está quieto, y un bloque que bajó menos de la mitad de lo esperado tampoco cae (la tolerancia de ±2.5 px es mayor que lo que baja en un cuadro lento). Así no cuentan un logo de dos partes, donde la parte de arriba queda unos cuadros después donde estaba la de abajo, ni un bloque de la animación del final que crece hacia abajo con la orilla de arriba fija. En el video de TikTok, después del cambio de la grabación congelada, salían por eso dos Re2 del logo antes de la música y una nota después de que acaba el video (293 notas y 57 compases).
   - **Manos por color:** si los bloques tienen dos tonos bien distintos (azul y verde, por ejemplo), la mano izquierda es la del tono con las notas más graves. Con un solo color, las manos van por altura.
   - **Bloques sin color** (2026-11-08): si lo que cambia encima del teclado es casi todo blanco o gris (al menos 70 %), los bloques son blancos o grises y se leen igual que los de color, sin manos por color. El halo alrededor de un bloque no cuenta: lo que no llegue al 70 % de la luz típica de los bloques del cuadro no es bloque.
   - Si no hay bloques cayendo (por ejemplo, videos que solo encienden las teclas), se usa la lectura de abajo.
6. **Leer las notas por las teclas** (la lectura de antes, de respaldo). Hay dos pistas y se juntan:
   - **La tecla se enciende:** su color se aleja del de reposo (la mediana de sus cuadros menos coloridos). Es el momento exacto de la nota, pero hay videos que no encienden todas las teclas: en el de Fer, varias notas Mi3 no encendían su tecla.
   - **El bloque pasa encima del teclado:** en tres filas arriba del teclado se buscan tramos de color distinto al fondo; cada tramo va a la tecla más cercana a su centro (uno muy ancho son varias blancas juntas). Así un bloque de una blanca no marca la negra de al lado, que era el problema del primer experimento, y el letrero del bloque no lo parte.
   - **Destellos (2026-11-07):** muchos videos (por ejemplo, los de TikTok) dibujan un destello blanco justo encima de la tecla que suena, más ancho que la tecla. Leído ahí, marcaba también a las 2 o 3 vecinas. Ahora, con los cuadros de muestra, se elige la franja más cercana al teclado donde lo que cambia es sobre todo color (los bloques) y no blanco (el destello), y si los bloques tienen color, lo blanco o gris que pase (destellos, chispas, letreros) no cuenta. Con bloques blancos o sin destello se lee justo encima del teclado, como antes. Código: `tuneFallRows`.
   - **Medio cuadro (2026-11-11):** una tecla que se ve encendida en un cuadro se encendió en algún momento desde el anterior, así que el inicio se pone medio cuadro antes (25 ms). Con eso los inicios dejan de salir tarde por sistema.
   - Cuando las dos ven la misma nota manda la tecla, y la duración es la más larga de las dos. Los bloques sueltos se corren lo que suelen adelantarse a la tecla: la diferencia más común entre una tecla que se enciende y un bloque de esa tecla. Un bloque que pasa en un solo cuadro no cuenta.
   - **Notas repetidas:** hay videos donde la tecla se queda encendida mientras la nota se repite; cada bloque que llega mientras sigue encendida es una nota nueva.
   - Una tecla que se enciende menos de 0.15 s sin ningún bloque encima es el brillo de la vecina y no cuenta.
   - **Cortes de escena:** si más del 40 % de las teclas cambia a la vez (intro, final, transición), esos cuadros no cuentan.
7. **Partitura:** las notas pasan por el arreglo de **piano solo** de MP3 a piano (`modulos/07-mp3-a-piano.md`) en modo exacto, porque vienen de bloques y no de escuchar un audio:
   - No se quitan las notas cortas ni se unen dos iguales seguidas (una nota repetida deja un hueco de 0.03 s).
   - **Tempo y compás** (`inferPulse`, 2026-11-08): sin suponer cuál es la nota corta típica. La rejilla es el periodo más grande en que casi todos los inicios caen (al menos 90 %). El tiempo es la división de esa rejilla más cercana a un tempo común (100 BPM); agrupar de a 3 solo si las notas lo muestran. Desde el 2026-11-11 la rejilla solo se parte en mitades (antes también en tercios, y una pieza a 78 con puras blancas salía a 117) y pierde puntos el tempo en que casi todas las notas durarían dos tiempos o más (una pieza a 66 con puras negras ya no sale a 132). El compás, 3/4 o 4/4, sale de cada cuánto cambia la armonía, caen las notas largas y se repite su ritmo; en la duda, 4/4. Si los inicios no siguen una rejilla, se usa la estimación de antes. En la pantalla, botones ½ y ×2 para el tempo y un selector de compás.
   - El tempo se afina con decimales (±1.5 BPM) hasta que los inicios caen justo en la rejilla de corcheas. En el video de TikTok era 132, no 133: con 133 la rejilla se corría medio tiempo en 100 s y las negras salían con puntillo.
   - El compás empieza donde caen las notas largas del bajo; lo de antes queda como anacrusa, sin compases vacíos.
   - **Tresillos:** tiempo por tiempo se elige la rejilla normal o la de tresillos (tercios), solo si la normal claramente no encaja. Se escriben con su marca de tresillo (`time-modification` 3:2 y corchete) en el MusicXML, que ahora usa 12 divisiones por negra.
   - Una nota que termina un poco antes que la siguiente de su mano se alarga hasta ella (estos videos dibujan las notas un 4 % más cortas): una redonda sale redonda y no de 3¾.
   - Cada nota va en la mano de su color si se supo; si no, por altura (Do4 hacia arriba, derecha).
   - El alumno puede cambiar el tempo y llevarla a una tonalidad sencilla.
8. **Guardar:** con el **nombre de la pieza** que escribe el alumno. Se sugiere el del archivo sin guiones; si el archivo se llama como lo nombra la cámara, WhatsApp o una descarga (`VID_2026…`, `1a9dcf79…`), el campo queda vacío y se guarda como "Mi video" si no se escribe nada (`src/import/title.ts`). Queda en Mis canciones como "Importada de un video", con cascada, lección automática y editor de corrección como cualquier otra. Con **Guardar y corregir en notas que caen** (2026-12-27) se abre directo el editor en esa vista, que se parece al video (`06-importar.md`).

## Código
- `src/video/cascade.ts`: todo lo de arriba sobre cuadros de píxeles, sin pantalla. El teclado: `findKeyboards`, `keyboardVisible`; la zona de caída: `fallZone`, `zoneBlocks`, `cutAtCeiling`, `dropStatic`, `fallSpeed`, `frameClock`, `steadyClock`, `handsByColor` y `notesFromBlocks`; la lectura por las teclas: `readFrame` y `detectNotes`; el fondo: `medianFrame`, `changedShare`. 55 pruebas en `cascade.test.ts` con videos dibujados:
  - El teclado: centrado y como el de Fer, 88 teclas, dos teclados.
  - La lectura por las teclas: teclas que no se encienden, notas repetidas, destello, brillo de la vecina, cortes de escena.
  - La zona de caída: bloques que caen con borde y letra; dos notas iguales pegadas; corcheas cortas donde la letra ocupa casi todo el bloque, con el borde oscuro de la letra y su interior gris; un logo que salta y uno quieto de dos partes (también con las partes separadas justo lo que caen los bloques en unos cuadros); un bloque que crece sin caer en la animación del final; una nota que suena más de la mitad del video; una tecla que suena casi todo el video, con fondo oscuro y de color; bloques blancos y grises; una letra con contorno que cruza el centro del bloque; una cajita de letra más alta que ancha; una franja clara arriba (una partitura que corre) y una raya encima del teclado; una nota larga cuya orilla de abajo se atora antes del final de la zona; el destello; cuadros desparejos (video de 15 y de 25 cuadros por segundo leído a 20); una grabación que se congela al principio y luego salta; el reloj que no se desvía; las manos por color; bloques que no caen.
  - El video completo, como lo lee la app (2026-11-11): una intro y un final en blanco; una marca de agua quieta con un silencio en medio; la barra del programa tapando el principio de la zona; bloques de color apagado; un video con tres imágenes de fondo; un teclado con sombra arriba de las blancas; el nombre de la nota en letras sueltas debajo de un bloque; lo quieto contra una grabación congelada y una nota repetida.
- `src/mp3/arrange.ts`: `inferPulse` (tempo y compás de las notas de un video) y el arreglo exacto (`exact`): `readableTempo`, `refineTempo`, `downbeatShift`, `toBeatsExact` (tresillos) y `closeSmallGaps`. Sus pruebas están en `arrange.test.ts`.
- `src/import/model.ts`: escribe los tresillos (`time-modification` y corchete) con 12 divisiones por negra y nombra con bemoles los pasajes de Si♭, Mi♭ y La♭ cuando no hay armadura.
- `src/video/read.ts`: `readCascadeVideo` abre el video en un `<video>` y saca los cuadros con un `<canvas>` (480 px de ancho como máximo). Los WebM grabados en el navegador no dicen cuánto duran: se busca el final para saberlo. La lectura en sí es `readFrames`, que recibe los cuadros de donde sea (el video, cuadros dibujados en las pruebas o cuadros guardados en las mediciones): `findScene` saca el fondo, el teclado y la zona; `splitByBackground`, los tramos si el fondo cambia. En cada cuadro lee la zona de caída y las teclas; al final usa la zona si dio al menos 4 notas.
- `scripts/video/`: las herramientas para medir el lector (`pnpm video:medir`), con su `README.md`. Ver «Cómo medir».
- `src/screens/tools/VideoTool.tsx`: la pantalla, con la vista del teclado encontrado (puntos sobre cada tecla, los Do con su nombre y el Do central en rosa) y una línea que dice de dónde salieron las notas y las manos.
- `e2e/video.spec.ts`: la prueba sube una grabación fija de una escala que cae (`e2e/fixtures/escala-cascada.webm`), revisa que las notas salieron de los bloques y guarda la partitura con el nombre que se le pone. La grabación se vuelve a hacer con `node e2e/fixtures/grabar-escala.mjs`, que la repite hasta que sale fluida.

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

Con 3 videos más de otros canales que bajó Fer (2026-11-07), para que funcione con cualquier video y no solo con uno:
- **Cómo se mide** (sin partitura de referencia): con las notas leídas se predice dónde debe verse cada bloque en cada cuadro y se compara con los bloques que de verdad se ven. **Cobertura**: qué parte de los bloques vistos explica alguna nota (baja = faltan notas). **Precisión**: qué parte de lo predicho se ve (baja = sobran notas). Lo que queda sin explicar se lista por segundo y tecla para revisarlo a ojo.

| Video | Estilo | Antes | Después |
|---|---|---|---|
| TikTok de la primera prueba (1:42) | Bloques azules y verdes con letra, destello | 290 notas · 94.2 % / 99.7 % | 290 notas, 132 BPM, 52 compases · 94.4 % / 99.7 % |
| Fondo gris (0:33) | Teclado ampliado (2½ octavas), líneas verticales, letras con contorno en cajitas tan anchas como el bloque, notas largas | 94 notas · 36.0 % / 63.5 % | 128 notas, 88 BPM, 3/4 · 96.0 % / 99.0 % |
| Partitura arriba (3:17) | Franja blanca con la partitura que corre encima de la caída, 88 teclas angostas (9 px), destello naranja | 1762 notas · 89.3 % / 58.8 % | 1803 notas · 91.2 % / 99.7 % |
| Spider-Man (1:00) | Bloques con circulito de letra, raya blanca encima del teclado, título dentro de la zona | 176 notas · 99.7 % / 98.0 % | 177 notas, 90 BPM, 3/4 · 99.8 % / 98.5 % |

- Lo que queda sin explicar son las pantallas finales (logo de TikTok, animación de cierre) y marcas quietas junto al teclado, que no son notas.
- Lo que se encontró y corrigió, todo de forma general: el fondo que tomaba el color de una nota larga, la zona de caída que se metía en la franja de la partitura, las letras con contorno y las cajitas altas que partían los bloques, y las orillas que se atoran en el destello. Cada caso tiene su prueba con videos dibujados que falla con el lector anterior.
- Se leyeron los 4 en la pantalla de la app y dan lo mismo que el análisis.
- **Qué tan confiable es esta medida** (no es un porcentaje de notas correctas):
  - Compara las notas contra los bloques que encontró el mismo lector. Un bloque que el lector no ve (un color que no reconoce, uno tapado por un efecto) no cuenta como perdido, y uno que puso en la tecla equivocada da una nota equivocada que la medida da por buena. Por eso puede salir más alta que el acierto real.
  - No revisa la partitura final: tempo, compás, octava y manos pueden estar mal con 99 % de precisión.
  - Los 4 videos son los mismos con los que se corrigió el lector. Con estilos nuevos, la primera lectura de dos de ellos fue de 36 % / 64 % y 89 % / 59 %: un estilo que no se ha visto puede fallar igual.
  - Para saber el acierto real hace falta un video del que se tenga la partitura o el MIDI exacto y que no se haya usado para corregir el lector, y comparar nota por nota. Eso se midió el 2026-11-08 (abajo).

### Acierto medido nota por nota (2026-11-08)
18 videos hechos a partir de notas conocidas, en 9 estilos, codificados en VP8 y leídos con `readCascadeVideo` sin ajustar el lector: estilos y calificación se fijaron antes de ver resultados. Cada estilo lleva una pieza del proyecto y una pieza densa generada (semicorcheas, acordes, arpegios, notas repetidas, teclas negras), de hasta 30 s. Nota correcta: misma tecla e inicio a ±50 ms, una a una, permitiendo corregir la octava de todo el video. F1 combina las notas que sobran y las que faltan. Los scripts no están en el repositorio.

| Estilo | Precisión | Recuperación | F1 | Videos con F1 ≥ 90 % |
|---|---|---|---|---|
| Clásico, 88 teclas | 100 % | 100 % | 100 % | 2 de 2 |
| Letras en el bloque | 100 % | 100 % | 100 % | 2 de 2 |
| Fondo claro | 100 % | 100 % | 100 % | 2 de 2 |
| Teclado ampliado | 99.3 % | 99.7 % | 99.5 % | 2 de 2 |
| Compresión fuerte (400 kbps, 24 cuadros) | 100 % | 96.0 % | 98.0 % | 1 de 2 |
| Fondo degradado, un solo color | 99.6 % | 95.6 % | 97.6 % | 1 de 2 |
| Partículas y destellos | 90.7 % | 91.4 % | 91.0 % | 1 de 2 |
| **Los 7 con bloques de color** | **98.6 %** | **97.6 %** | **98.1 %** | **11 de 14** |
| Bloques blancos o grises | 68.8 % | 59.3 % | 63.7 % | 1 de 2 |
| Solo se encienden las teclas | 77.3 % | 63.2 % | 69.5 % | 1 de 2 |
| **Todos** | **93.8 %** | **89.8 %** | **91.7 %** | **13 de 18** |

La partitura final sale peor que las notas:
- **Tempo:** correcto en 9 de 18; al doble o a la mitad en 6 (mismas notas, otra escritura); equivocado en 3.
- **Compás:** equivocado en 4 de 18.
- **Octava:** equivocada en los 2 de teclado ampliado; sin el botón de Octava, ninguna nota de esos dos coincide.

Fallas que encontró esta medición:
- **Una tecla que se repite casi todo el video desaparecía** (corregido el 2026-11-08): con color en más del 75 % de los cuadros, se tomaba como fondo y se perdían todas sus notas (12 de 40 en un video y 12 de 52 en otro). Ahora salen 40 de 40 y 52 de 52.
- **Partículas:** las notas salen, pero algunos inicios se adelantan hasta 77 ms; en una pieza, la mitad queda fuera de ±50 ms y el tempo y el compás salen mal.
- **Bloques blancos** (corregido el 2026-11-08): antes caían en la lectura de respaldo; ahora se leen como bloques.
- **Solo teclas:** usan la lectura de respaldo, que con música densa pierde cerca de un tercio de las notas.

**Segunda medición, después de esa corrección (2026-11-08):** 18 videos nuevos, con otras piezas y otras semillas, en los mismos 9 estilos y sin ajustar nada al verlos.

| Grupo | Precisión | Recuperación | F1 | Videos con F1 ≥ 90 % |
|---|---|---|---|---|
| Los 7 estilos con bloques de color | 99.9 % | 99.7 % | 99.8 % | 14 de 14 |
| Bloques blancos o grises | 78.3 % | 67.8 % | 72.7 % | 0 de 2 |
| Solo se encienden las teclas | 79.4 % | 65.3 % | 71.7 % | 0 de 2 |
| **Todos** | **96.0 %** | **92.8 %** | **94.4 %** | **14 de 18** |

Partitura final en esos 18: tempo correcto en 10, al doble o a la mitad en 5 y equivocado en 3; compás equivocado en 4; octava equivocada en 1. Los inicios adelantados con partículas no aparecieron en estos videos, pero no se corrigieron. Los 4 videos reales siguen igual: 290, 128, 177 notas; el de la partitura arriba pasó de 1803 a 1802.

**Tempo y compás, después de `inferPulse` (2026-11-08):** tercer juego de 18 videos, con piezas y semillas nuevas, tempos de 53 a 165 BPM y piezas densas en 3/4, sin ajustar nada al verlos.

| 18 videos sin usar para ajustar | Antes | Ahora |
|---|---|---|
| Tempo correcto | 10 | 11 |
| Al doble o a la mitad | 5 | 6 |
| Tempo equivocado | 3 | 1 |
| Compás correcto | 15 | 16 |

Con bloques de color (14 videos): tempo correcto de 7 a 8, equivocado de 2 a 0, compás de 12 a 13. De los 12 videos con tempo real entre 74 y 148 BPM, acertó 11; los 6 fuera de ese rango salieron al doble o a la mitad. En los 36 videos con los que se ajustó el método sube de 19 a 34 correctos en tempo y de 28 a 33 en compás, pero esa cifra está inflada por haber ajustado con ellos. En los videos reales, el de TikTok sigue en 132 BPM y 4/4; el de la partitura arriba pasó de 200 a 100 BPM; el de fondo gris pasó de 3/4 a 4/4, sin forma de comprobar cuál es el correcto.

**Bloques sin color, después de leerlos como bloques (2026-11-08):** 5 estilos que el lector no había visto, 10 videos.

| Estilo | F1 antes | F1 ahora |
|---|---|---|
| Blancos con letra oscura | 68.0 % | 99.8 % |
| Fondo gris con líneas | 77.1 % | 100 % |
| Gris medio | 78.7 % | 100 % |
| Crema | 43.8 % | 100 % |
| Blancos con partículas y destellos | 23.9 % | 90.3 % (aquí ya se había ajustado el halo) |

Con halo o destellos alrededor del bloque, sobre 6 videos nuevos: F1 de 90.3 % y 3 de 6 arriba de 90 %. Las teclas salen bien (663 de 674 notas a ±100 ms), pero varias empiezan unos 70–80 ms antes, porque el halo de abajo se confunde con el bloque; en piezas con pocas notas, eso deja la mitad o más fuera de ±50 ms y puede mover el tempo.

**Corrección del halo (2026-11-10; validada el 2026-11-11, ver «Videos de internet y medición definitiva»):** en el código, el bloque se recorta de las dos orillas lo que no llegue al 60 % de su luz típica, salvo una orilla que toca el límite de la zona. Primera medición, antes de esa salvedad: en 10 videos nuevos con halo (5 estilos, blancos y de color), F1 de 97.7 % y 10 de 10 arriba de 90 %; sin retrocesos en los conjuntos anteriores. Pero en los videos reales se perdían las 16 notas largas de v4 (177 → 161) y aparecía una nota falsa al final de v1: v4 oscurece la primera fila de la zona, y el recorte bajaba la orilla cortada de un bloque largo que aún entraba, que entonces parecía crecer en lugar de caer. Se agregó la salvedad, con su prueba, pero **la medición completa con ella se detuvo antes de terminar**: falta repetirla (videos reales y todos los conjuntos) antes de dar la corrección por buena. Dos piezas fáciles con halo sacaron el tempo mal, en proporción 3:2.

Las 2 notas que v2 ya no lee (54 a los 13.8 s y 51 a los 15.2 s) eran falsas: esa tecla no tiene bloque cayendo entonces, solo el destello de las vecinas.

Estas cifras son un techo, no una promesa: los videos son más limpios que uno real (velocidad constante, sin recomprimir varias veces, un dibujador propio) y son 18. Con videos reales de un estilo nuevo se han visto primeras lecturas de 36 % / 64 %.

### Videos de internet y medición definitiva (2026-11-11)
Pedido de Fer: que funcione con cualquier variación de video. Se buscaron videos de verdad con descarga directa y licencia o alojamiento abierto (no de YouTube ni de TikTok, `05-derechos-de-autor.md`): 1 de Wikimedia Commons y 12 de Internet Archive, de programas y canales distintos. Están en `referencias/video/internet/` y, junto con los 4 de Fer, en `referencias/video/medicion/reales/`; no se suben al repositorio.

Con ellos el lector de antes fallaba en cosas que los videos dibujados no tenían. Todo se corrigió de forma general (cada caso tiene su prueba con videos dibujados) y está descrito en Pasos:

| Video | Qué tenía | Qué pasaba | Ahora |
|---|---|---|---|
| Wii Party (Synthesia nuevo, bloques rosas, 0:22) | Pantalla de título al principio; barra del programa arriba | 4 cuadros de la intro bastaban para leerlo como «bloques blancos»: notas en lugares equivocados | 135 notas; los recuadros caen sobre los bloques |
| A Himitsu (teclado en 3D, 3:50) | Teclas con sombra | El teclado se encontraba 17 filas más abajo, sin zona de caída: lectura por teclas | Bloques, 2199 notas, 98.9 % / 97.5 % |
| Bach, Canon cangrejo (Synthesia clásico, 1:02) | Nombre de la nota debajo de los bloques de teclas negras | Cada nota de tecla negra, a veces partida en dos y 0.1 s tarde | 352 notas, 97.2 % / 95.9 %; las negras caen en la rejilla |
| Nickelback «impossible» (4:05) | Notas largas que entran por debajo de la barra | Se perdían las notas largas (82.8 % / 84.6 % en los primeros 70 s) | 2044 notas, 86.4 % / 91.5 % |
| Sad piano (imagen de fondo, bloques en tres tonos de azul apagado, 3:24) | Colores con poca diferencia entre canales; bloques oscuros parecidos al fondo | Se leía como «bloques blancos» (69.8 % / 86.9 %) | Color apagado, 1265 notas, 88.0 % / 88.0 % |
| Sonidos de Windows (recopilatorio, 3:30) | Una imagen de fondo distinta por canción | 31 notas | Por tramos, 448 notas, con aviso en pantalla |
| Geometry Dash (Sheet Music Boss, 4:16) | Humo y partículas sobre la caída | Ya se leía | 2834 notas; 52.9 % / 85.3 %: lo que no explica ninguna nota es el humo, y en las capturas todos los bloques quedan marcados |
| Calvin Harris (PlutaX), Gusty Garden, Lego Ninjago, Scary Teacher | Synthesia con destello, imagen de fondo tenue, barra | Ya se leían | 97.0 % / 97.1 %, 98.7 % / 96.3 %, 89.6 % / 93.5 %, 91.6 % / 94.2 % |
| C. P. E. Bach con partitura (2:25) | Solo se encienden las teclas; arriba hay una partitura, no bloques | Lectura por teclas | 620 notas por teclas, sin forma de medirlas |
| Bandera (fondo de video en movimiento, barras blancas con brillo, 2:24) | El fondo es una película | No se lee | Sigue sin leerse bien: 786 notas por teclas, no confiables |
| Meme de TikTok (0:14) | MP4 en H.265 | El navegador no lo abre | El mensaje ahora dice que hace falta H.264 o WebM |

De dónde salió cada uno (nombre del archivo en `referencias/video/internet/` → origen):
- `bach-crab-canon` → Wikimedia Commons, «Bach- Crab Canon from the Musical Offering.webm» (CC BY 3.0).
- Internet Archive (`archive.org/details/<identificador>`): `wii-minigame` → `minigame-rules-from-wii-party-ryo-nogamatsu-synthesia-piano-tutorial`; `gusty-garden` → `gusty-garden-galaxy-super-mario-galaxy-piano-tutorial-synthesia-ds-music`; `calvin-plutax` → `CalvinHarrisSummerEASYPianoTutorialByPlutaX`; `scary-teacher` → `scary-teacher-3d-theme-easy-piano-tutorial-watchvdhg5cgpbz6c`; `lego-ninjago` → `lego-ninjago-theme-song-the-fold-the-weekend-whip-synthesia-piano-tutorial`; `windows-sounds` → `youtube-CszCAqYArnQ`; `geometry-dash` → `at-the-speed-of-light-from-geometry-dash-piano-tutorial`; `cpe-bach-sheets` → `CPEBachLaCarolineH98.PianoTutorialSheets`; `sad-piano` → `youtube-SL00nuoiYaE`; `himitsu` → `dailymotion-x7613fy`; `party-flag` → `youtube-wkVmrjce1X0`; `nickelback-impossible` → `how-you-remind-me-by-nickelback-impossible-synthesia-piano-tutorial`; `tiktok-meme` → `tiktok_synthesia_midi_meme_7687051671893003540_scream_ah_omg_okay_meme_synthesia_piano_meme_fun`.

Los porcentajes de los videos reales son cobertura / precisión contra los bloques vistos (ver «Cómo se mide»), no notas correctas. Los 4 de Fer siguen igual o mejor: 290 notas (97.7 % / 98.2 %; desapareció la nota falsa del final), 127 (96.1 % / 98.8 %; antes 85.4 % de cobertura), 1786 (88.4 % / 96.4 %) y 177 (98.6 % / 97.0 %).

**Con notas conocidas** (los mismos 86 videos de antes, 10 706 notas, 19 estilos), con `pnpm video:medir`:

| Grupo | Antes (lector del 2026-11-10) | Ahora |
|---|---|---|
| 80 videos con bloques | F1 99.3 %, 80 de 80 arriba de 90 % | F1 99.3 % (precisión 99.2 %, recuperación 99.3 %), 80 de 80 arriba de 90 % y 71 arriba de 99 % |
| 6 videos que solo encienden teclas | F1 71.6 % (precisión 78.8 %, recuperación 65.7 %), 1 de 6 arriba de 90 % | F1 91.0 % (precisión 100 %, recuperación 83.4 %), 4 de 6 |
| Los 86 | F1 97.4 % | F1 98.7 % |
| Tempo correcto | 73 | 78 |
| Tempo al doble o a la mitad | 8 | 7 |
| Tempo equivocado | 5 | 1 |
| Compás equivocado | 5 | 4 |

- En los videos con bloques, la duración sale bien en el 99.7 % de las notas acertadas y la mano en el 99.9 %. La octava sale corrida en 3 de los 6 de teclado ampliado (se corrige con el botón).
- **Corrección del halo, validada:** los conjuntos con halo y destellos quedan en F1 96.1 % (destello), 99.0 % (halo gris), 97.5 % (halo con letras), 98.9 % (halo de color) y 98.7 % (chispas), todos los videos arriba de 90 %, y los 4 videos reales no pierden notas.
- **Solo teclas:** ya no sobran notas. Las que faltan son notas repetidas en la misma tecla sin que se apague entre una y otra: salen como una sola nota larga. En el video no hay nada que las separe.
- **Tempo:** los 7 al doble o a la mitad son 5 piezas con tempo real fuera de 74–148 BPM y 2 piezas fáciles a 66. El equivocado es de solo teclas (133 en vez de 128).
- **Qué tan confiable es:** los 86 videos son los mismos con los que se ha corregido el lector desde el 2026-11-08, y el tempo se ajustó mirándolos: no es una medición a ciegas. Los videos reales sí eran nuevos, pero se usaron para corregir. Un video de un estilo que no se ha visto puede fallar en su primera lectura, como fallaron 6 de estos 13.

## Cómo medir
`pnpm video:medir` (herramientas y explicación en `scripts/video/README.md`): guarda los cuadros de cada video de `referencias/video/medicion/` una sola vez, los lee en Node con `readFrames` (el mismo código de la app) y califica. Los 86 videos con notas conocidas se generan con `node scripts/video/generar.cjs` (`SET=2` a `SET=7` para los demás conjuntos); los reales se copian a `reales/`. La medición completa tarda cerca de una hora la primera vez (guardar los cuadros de 103 videos) y unos 15 minutos después. Para revisar un video a ojo, `leer.mts --capturas` dibuja sobre los cuadros dónde deberían verse los bloques según las notas leídas. Se comprobó que la lectura en Node da lo mismo que dentro del navegador (135 notas en el video de Wii Party por los dos caminos).

Antes de cambiar el lector hay que medir antes y después: aceptar colores apagados en todos los videos arreglaba el de la imagen de fondo y hacía pasar las chispas por notas (de 11 a 25) en los de partículas.

## Pendiente
- **Fondo de video en movimiento** (una película detrás de las notas): no se lee. Haría falta encontrar los bloques por cómo se mueven y no por su diferencia con un fondo fijo.
- **Notas repetidas en videos que solo encienden teclas:** si la tecla no se apaga entre una y otra, salen como una sola.
- **Bloques en tonos pastel junto a otros de color vivo:** en el video de la imagen de fondo hay tres tonos; el más claro tiene tan poco color que a veces se toma por un letrero. Con el video completo se lee como color apagado y sale; con un tramo corto, no siempre.
- **Zona de caída con barra del programa:** la barra queda dentro de la zona y se descarta después (lo quieto y el techo). Sería más limpio que la zona empezara debajo de ella.
- **Fondo que cambia:** la zona de caída y el color salen del tramo más largo; en una transición lenta entre dos imágenes no se lee nada durante ese segundo.
- **Probar con el PSR-E383** las partituras que salen de un video.
- **Octava en teclados ampliados:** en el video de fondo gris solo se ven 2½ octavas y el lector las nombra una octava abajo (el video dice C4, C5 y C6 en las teclas). Sin leer esos letreros no hay forma segura: se probó usar las manos por color (la izquierda abajo del Do central) y elegiría la octava equivocada en ese mismo video. Se corrige con los botones de Octava.
- **Tempo y compás:** un tempo real fuera de unos 74–148 BPM sale al doble o a la mitad, porque con las mismas notas no hay forma de distinguirlos; se corrige con los botones ½ y ×2. Solo se detectan 3/4 y 4/4: un 6/8 sale como 3/4.
- **Partitura:** cada mano lleva una sola voz (un bajo sostenido se acorta si la misma mano toca otra nota arriba); un pasaje en otra tonalidad no cambia la armadura, solo los sostenidos por bemoles; no hay tresillos de semicorcheas.
- **Tiempo de lectura:** unos 3½ min para 1:42 de video a 20 cuadros por segundo; se podría leer la zona de caída con menos cuadros. Un video con fondo que cambia tarda un poco más (un cuadro extra por segundo).
- **Medición a ciegas:** generar un conjunto nuevo de videos con estilos y piezas que no se hayan usado para corregir, y medirlo sin tocar el lector.

## Límites a comunicar
- Solo videos de notas que caen o teclas que se encienden, con el teclado dibujado a la vista de lado a lado y un fondo quieto (liso o una imagen). Si solo se ve a alguien tocando, o detrás de las notas corre una película, usar MP3 a piano con el audio.
- Cada programa y cada canal usa otros colores, letreros y efectos. Se probó con 17 videos reales: 14 se leen bien por los bloques, 1 por tramos (su fondo cambia), 1 solo por las teclas y 1 no se lee (fondo de película). Un estilo nuevo puede fallar. El humo o las partículas sobre la caída no dieron notas falsas en lo probado, pero pueden darlas.
- Los videos que solo encienden las teclas pierden las notas repetidas pegadas; si hay bloques, salen todas.
- El video debe abrirse en el navegador: MP4 con H.264 o WebM. Algunos de TikTok vienen en H.265 y hay que convertirlos.
- Si el teclado del video no se ve completo, la octava puede salir corrida: se cambia con los botones de Octava. El tempo puede salir al doble o a la mitad: se cambia con los botones ½ y ×2. El compás se elige en la pantalla; solo 3/4 o 4/4.
- Cada mano lleva una sola voz en la partitura: si el bajo se sostiene mientras esa misma mano toca otra nota arriba, el bajo se escribe hasta que empieza la otra.
- Los pasajes en otra tonalidad conservan la armadura del principio; solo se cambian sostenidos por bemoles donde se lee mejor.
- No es una partitura oficial; puede tener errores y se corrige en el editor.
- Derechos de autor: el video se lee solo en la computadora del alumno y el resultado es para su práctica personal (`05-derechos-de-autor.md`). Para la demo del concurso, usar un video propio o de una pieza de dominio público.
