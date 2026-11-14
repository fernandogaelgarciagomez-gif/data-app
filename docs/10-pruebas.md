# 10. Pruebas

## Estado (13 de noviembre de 2026)
`pnpm verificar` (2026-11-13) es el comando de antes de subir cambios: corre el lint (`pnpm lint`, oxlint), los tipos (`pnpm tipos`), las pruebas unitarias y la revisión de la documentación (`pnpm docs:revisar`), y se detiene en lo primero que falle. GitHub Actions lo repite en cada push y pull request, junto con las pruebas del servidor (`.github/workflows/ci.yml`); el detalle está en `17-entorno-de-desarrollo.md`, "Calidad del código".

`pnpm test` corre **513 pruebas unitarias** en 41 archivos. Desde el 2026-11-10 corren sin navegador simulado, salvo los 18 archivos que lo piden con `// @vitest-environment jsdom` en la primera línea; una prueba nueva que use `document`, `DOMParser` o IndexedDB necesita esa línea. En la última corrida completa (2026-11-14) pasaron las 513:

| Archivo | Qué prueba |
|---|---|
| `src/midi/messages.test.ts` | Mensajes MIDI: nota encendida y apagada (también 0x90 con velocidad 0), filtro de canal 1, ritmo en canales 9 y 10, pedal, active sensing |
| `src/midi/echo.test.ts` | Filtro de eco de la salida MIDI |
| `src/midi/pcKeyboard.test.ts` | Teclado de la computadora: notas, teclas negras, octavas, repetición automática |
| `src/music/notes.test.ts` | Nombres de notas, teclas negras, lectura de "C4" / "F#4" / "Bb3" |
| `src/audio/routing.test.ts` | Por dónde suena cada nota (teclado, laptop o ambos) |
| `src/audio/ui.test.ts` | Sonidos de interfaz: qué clic toca cada botón o enlace, el de confirmar del botón principal y los que se callan |
| `src/score/liveNotes.test.ts` | Pentagrama en vivo: acordes, claves, formato de VexFlow, octavas de OSMD, notas que siguen por una ligadura y el ritmo con metrónomo (cuantizar a corcheas, tempo, figura de cada duración) |
| `src/score/timeline.test.ts` | MusicXML a notas esperadas, incluidas **las 72 partituras del contenido**, y repeticiones desenrolladas |
| `src/practice/grader.test.ts` | Motor de calificación: perfecta, ±50/150/300 ms, extras, omitidas, equivocadas, acordes, latencia, otros tempos |
| `src/practice/latency.test.ts` | Calibración de latencia: emparejar toques con clics, mediana, toques sueltos, rechazos (pocos, dispersos, fuera de rango) |
| `src/practice/metronome.test.ts` | Metrónomo: límites de tempo, pulsos por compás (también 5/4 y 12/8), compás del MusicXML, tap tempo, nota y fuerza del clic por MIDI para cada sonido, patrón de acentos, subida automática, compases mudos y nombre del tempo |
| `src/practice/session.test.ts` | Sesión del modo tiempo: tramo de compases, una mano (la otra la toca la app), mapa de compases, tramo más débil, subida automática, compases y fracción de compás del MusicXML |
| `src/practice/pulse.test.ts` | Tu pulso: diferencia con el pulso o la subdivisión más cercana, a tiempo, adelantada, atrasada o fuera, ventanas a tempo rápido y resumen de la tendencia |
| `src/practice/waitMode.test.ts` | Modo espera: aciertos, errores, acordes, resultado; con tramo y una mano, qué notas pide, posiciones de la otra mano que se saltan y el final del tramo |
| `src/practice/autoLesson.test.ts` | Lección automática: tramos de 2 a 4 compases (más cortos con muchas notas, sin compases sueltos ni tramos vacíos, repeticiones), pasos por mano, juntas, unir y toda la pieza; en las 72 partituras, que los tramos cubran todos los compases y que cada paso tenga notas y una velocidad del selector; tramos que cruzan una barra de repetición |
| `src/practice/cascade.test.ts` | Cascada: cada nota en la columna de su tecla, notas fuera del teclado, id único en todo el contenido, qué nota toca, tamaño del nombre para que quepa, cuánto se ve, movimiento suave y resultado en vivo sin marcar omitida una nota que apenas viene |
| `src/progress/activeProfile.test.ts` | Esperar el perfil activo mientras la app abre, y el mensaje si nunca carga |
| `src/lessons/images/images.test.tsx` | Imágenes de las lecciones: existen las 69 que piden las lecciones y no sobra ninguna, cada una con su descripción, las de teclado y las demás se dibujan como SVG, y un nombre que no existe no dibuja nada |
| `src/lessons/notes.test.ts` | Pasos Pruébalo (en orden, alguna, todas en 61 teclas, rango, acorde, fuerza, octava equivocada), juego de lectura, rondas de oído y que todas las notas de las 45 lecciones se puedan leer |
| `src/progress/rules.test.ts` | Racha (días seguidos, riesgo, cambio de mes), últimos 7 días, tiempo de práctica, candados, estrellas de la lección, unidades completas, logros |
| `src/progress/progress.test.ts` | IndexedDB con `fake-indexeddb`: primer perfil (sin duplicados al abrir dos veces), intentos y mejor intento, lecciones, logros con aviso, minutos, perfiles separados y borrado, exportar e importar; un archivo que no es respaldo, uno cortado o uno de una versión más nueva se rechazan con su mensaje (un `UserError`) y el progreso no cambia; `toastError` avisa lo que falló |
| `src/import/import.test.ts` | Figuras, nombres con sostenidos o bemoles, MusicXML que la app vuelve a leer igual (silencios y ligaduras al cruzar la barra), clave de Fa para una sola mano grave, ida y vuelta de una partitura del contenido, bemoles en un pasaje de Si♭, Mi♭ y La♭, tresillos que se vuelven a leer en su lugar, MIDI (cuantizar, manos, acordes, sin batería) y .mxl |
| `src/import/explain.test.ts` | Título, tempo y armadura; tonalidad, compás y tempo en palabras; acordes en cifrado; posición de la mano; símbolos; dificultad |
| `src/import/edit.test.ts` | Editor: notas por compás, transponer, alargar y recorrer, reemplazar, borrar, agregar, cambiar de mano; páginas del PDF |
| `src/music/chords.test.ts` | Detector de acordes (55 pruebas): tríadas mayores y menores en las 12 tonalidades, disminuidos y aumentados, séptimas y sus inversiones, notas dobladas y abiertas, novena agregada, nombre en español y en cifrado americano, teclas de un acorde, nombres de intervalos |
| `src/tools/scales.test.ts` | Escalas y arpegios: las 12 mayores, 7 menores y 9 arpegios; notas de cada una; un dedo por nota; el pulgar nunca en tecla negra; caben en 61 teclas; sube y baja sin repetir la nota de arriba; y la práctica (avanza con la correcta, cuenta errores, tiempo y si salió limpia) |
| `src/tools/rhythm.test.ts` | Lectura de ritmo: cada compás suma cuatro tiempos, figuras por nivel, corcheas de dos en dos, ningún compás empieza con silencio; tiempos de cada golpe; y la calificación (a tiempo, adelantado, atrasado, sin tocar, golpes de más, un golpe no vale para dos notas) |
| `src/practice/playback.test.ts` | Escuchar la pasada: cada nota con su fuerza y duración, teclas sin soltar o pegadas, la partitura al tempo de la pasada, y la reproducción (a tiempo, sin el silencio de antes, detenerla, notas repetidas encimadas) |
| `src/tools/tools.test.ts` | Oído (intervalos, acordes, melodías y su largo) y lectura (teclas blancas del rango, estadísticas por nota) |
| `src/compose/compose.test.ts` | Componer: de milisegundos a negras con conteo y latencia, legato por mano, cuantizar a la figura más corta, acordes, compases vacíos del principio, armadura; exportar a MIDI y volverlo a leer igual, del MusicXML al modelo y nombres de archivo válidos |
| `src/ui/bit3d/parts.test.ts` | Bit: qué mejora se ve con cada unidad completada y qué tecla del teclado flotante se ilumina con cada nota |
| `src/ui/bit3d/reactions.test.ts` | Reacciones de Bit: avisos a los Bit en pantalla y estado de la voz para un Bit que aparece mientras habla |
| `src/video/cascade.test.ts` | Video a partitura con videos dibujados: encontrar el teclado (negras centradas y como en el video de Fer, 88 teclas, el dibujado antes que el de la cámara), nombrar las teclas, bloques que caen (una blanca no marca la negra de al lado, dos blancas juntas), teclas que no se encienden, notas repetidas (también con la tecla encendida todo el tiempo), destello blanco sobre la tecla que suena, bloques blancos, brillo de la vecina, cortes de escena y la partitura final; y la lectura por la zona de caída (55 pruebas en total, con una grabación que se congela y luego salta): bloques con borde y letra, dos notas iguales pegadas, corcheas cortas donde la letra ocupa casi todo el bloque, un logo que salta y uno quieto de dos partes (también con las partes separadas justo lo que caen los bloques en unos cuadros), un bloque que crece sin caer en la animación del final, una nota que suena más de la mitad del video, una tecla que suena casi todo el video (con fondo oscuro y de color), bloques blancos y grises, letras con contorno y cajitas de letra altas, una franja clara arriba y una raya encima del teclado, una orilla de abajo que se atora en el destello, el destello, cuadros desparejos (videos de 15 y 25 cuadros por segundo), el reloj que no se desvía, las manos por color y bloques que no caen; y el video completo como lo lee la app (`readFrames`, 2026-11-11): intro y final sin teclado, marca de agua quieta, barra del programa encima de la zona, bloques de color apagado, fondo que cambia, teclado con sombra, el nombre de la nota debajo del bloque, y lo quieto contra una grabación congelada |
| `src/import/title.test.ts` | Nombre de la pieza: el del archivo sin guiones, nombres de cámara, WhatsApp o descarga que no sirven, nombres muy largos y nombre vacío |
| `src/mp3/arrange.test.ts` | MP3 a piano con una canción inventada: limpieza, tempo, tonalidad, simplificar, melodía, los tres niveles y piano solo; huecos chicos que se cierran y silencios que no; y el modo exacto de Video a partitura: notas repetidas, tempo con decimales en 100 s, compás con anacrusa, tresillos y la mano de cada nota; tempo y compás de las notas de un video (solo negras, semicorcheas, redondas, vals, video largo, sin rejilla y compás elegido) |
| `src/ui/VirtualKeyboard.test.tsx`, `src/ui/Tabs.test.tsx` | Teclado virtual (61 y 88 teclas, ratón) y pestañas (flechas) |
| `src/ui/ErrorBoundary.test.tsx` | Barrera de errores: si una pantalla falla al dibujarse sale el aviso y el error se reporta, Intentar otra vez la vuelve a dibujar (o sigue el aviso si vuelve a fallar) y al cambiar de pantalla se quita; si lo que falló fue descargar el archivo de la pantalla, solo ofrece recargar (como lo dicen Chrome, Firefox, Safari y Vite) |
| `src/errors.test.ts` | Mensajes de error: uno escrito para el alumno (`UserError`) se muestra tal cual; uno del navegador o de una biblioteca se cambia por el mensaje de respaldo y va a la consola; sin espacio para guardar lo dice, aunque el error venga envuelto |
| `src/pwa/offline.test.ts` | Proteger lo guardado: se le pide al navegador que no lo borre, no se vuelve a pedir si ya está protegido y la app sigue si el navegador dice que no, no sabe o falla |
| `src/ui/sections.test.ts` | Título de la pestaña del navegador: el de `index.html` en Inicio, el nombre de la sección en las demás (también con una partitura o una lección abierta) y el de Inicio en una dirección que no existe |

El servidor tiene sus propias pruebas con pytest (`servidor/tests/`, 15 pruebas sin Audiveris real): salud, flujo completo hasta el resultado, rechazo de archivos que no son PDF y de más de 10 páginas, tareas que no existen, páginas, confianza por compás y cómo se le pasan a Audiveris las páginas y el PDF. Además, en `test_tuplets.py`, la corrección del dedo 3 leído como tresillo: se quita el tresillo que deja corta su voz, uno de verdad se queda, con dos voces se ajusta el regreso, acordes, digitación conservada, y el compás corregido sale marcado para revisarlo.

**Lectura de PDF medida (2026-11-02):** Audiveris 5.11.0 en la imagen de Docker, con 4 partituras del contenido grabadas a PDF digital con LilyPond y comparadas contra su MusicXML (169 notas, una página cada una, 15–18 s por página). Alturas: 100 %. Altura y figura: 92.9 % (85–100 % por partitura), por debajo de la meta de 95 %, porque toma el dedo 3 de la digitación como tresillo; las dos partituras afectadas, sin digitación, dan 100 %. La confianza por compás no siempre lo marca: en Martinillo no marcó ningún compás. Faltan PDFs de MuseScore y escaneados.

**Tresillos falsos (2026-11-05):** el servidor ya corrige el dedo 3 leído como tresillo (`servidor/app/tuplets.py`): en una voz que se queda corta, quita el tresillo que la deja exacta y marca el compás con confianza 0.6 para que se revise. Probado con MusicXML armado a mano como los que da Audiveris; falta volver a medir los 4 PDFs con Audiveris real (Docker estaba apagado).

**Respaldo con Docker probado (2026-11-02):** con el contenedor de la app apagado, Brave abre las lecciones y dibuja la partitura desde el service worker; de un PDF elegido en la app llega al editor con las notas correctas (en el navegador integrado de Claude, donde el service worker no se registra); y Audiveris lee un PDF en un contenedor sin red. No se probó la laptop completa sin wifi ni el sonido de piano sin internet.

Además, `pnpm contenido:revisar` revisa las lecciones contra la guía de redacción. `pnpm e2e` corre 77 pruebas de interfaz con Playwright (abajo). En la corrida completa del 2026-11-14 pasaron las 77. Pendientes: integración con grabaciones reales y pruebas con personas.

## Documentación (`pnpm docs:revisar`, 2026-11-13)
`scripts/docs/revisar.mjs` revisa los documentos de `docs/` y los README contra el proyecto: que exista cada archivo o carpeta que nombran entre comillas invertidas, que exista cada comando de pnpm, que el índice de `docs/README.md` los nombre a todos y que las cifras sean las de hoy (lecciones, partituras, cápsulas e imágenes, contadas en `public/contenido/`; pruebas de interfaz, listadas con Playwright; pruebas del servidor; archivos con jsdom; versión). Las pruebas unitarias las cuenta del resultado que deja `pnpm verificar` en `.vitest/resultado.json`; sin ese archivo, avisa y no revisa esa cifra. En `08-plan-de-trabajo.md`, `14-decisiones.md` y `18-backlog.md` no revisa rutas ni cifras, porque cuentan lo que pasó en su fecha. No revisa lo que no es un número o una ruta: que una explicación siga siendo cierta se revisa leyendo.

## Unitarias (Vitest)
- Conversión MusicXML → notas esperadas (tiempos, manos, acordes).
- Motor de calificación con secuencias MIDI sintéticas: perfecta, desplazada ±50/150/300 ms, notas extra, omitidas, acordes dispersos.
- Filtro de canal: con el ritmo del acompañamiento mezclado (canales 9 y 10), la calificación no cambia.
- Notas apagadas que llegan como `0x90` con velocidad 0 (así lo hace el PSR-E383).
- Detector de acordes con 50 casos (mayores, menores, inversiones, séptimas). Hecho: 55 pruebas (2026-11-05).
- Cuantización del modo libre. Hecha (2026-11-05).

## Integración
- Grabaciones MIDI reales de Fer tocando cada ejercicio (bien y con errores) → resultados esperados.
- OMR: 10 PDFs de prueba (5 digitales, 5 escaneados) con su MusicXML correcto; medir % de notas correctas.
- MP3: 5 canciones de prueba de dominio público o propias.

## Interfaz (Playwright)
`pnpm e2e` (2026-11-02, unos 9 minutos) compila la versión de producción aparte, en `.playwright/`, y la prueba en Chromium a 1366×768. La primera vez hay que instalar el navegador con `pnpm exec playwright install chromium`. El teclado es un Web MIDI simulado con el nombre del PSR-E383, que apaga las notas con 0x90 y velocidad 0 (`e2e/support.ts`); las pruebas fallan si la página tiene un error no atrapado. El servidor de partituras también se simula.

| Archivo | Qué prueba |
|---|---|
| `e2e/keyboard.spec.ts` | Reconocer el teclado y escribir la nota; solo cuenta el canal 1; detectarlo al conectarlo después; sin Web MIDI, avisar y tocar con el teclado de la computadora |
| `e2e/lesson.spec.ts` | De Inicio a terminar la lección 1.1, con el avance guardado al recargar y los candados; una nota del acompañamiento no aprueba un paso; el respaldo lleva el progreso a otro navegador |
| `e2e/import.spec.ts` | Importar un MusicXML y practicarlo en modo espera hasta el resultado; rechazar un archivo que no es partitura; leer un PDF (páginas, progreso, revisión, error de lectura y servidor apagado) |
| `e2e/timed.spec.ts` | Modo tiempo con la Oda a la alegría: conteo, metrónomo por el canal 10 y resultado con una nota tarde, una equivocada, una omitida y una extra (conteos, precisión, estrellas y mapa de compases); una pasada sin tocar que no aprueba y se compara con el intento guardado; descontar la latencia calibrada; detenerse en el conteo. Las notas llevan su hora exacta, como en Web MIDI, así que el resultado no depende de lo lenta que vaya la pantalla; al final, Escuchar → Mi pasada suena lo que se tocó (con la nota equivocada) y Cómo va suena la partitura |
| `e2e/cascade.spec.ts` | Vista cascada: cada columna alineada con su tecla y la nota que toca sobre la línea; cabe a 1366×768, se recuerda al recargar y se puede volver a la partitura; nombres en Do-Re-Mi o A-B-C; en espera se detiene hasta tocar la nota correcta; 4 partituras completas (dos manos, acordes, repeticiones y silencios) tocando solo lo que marca, sin un error; en tiempo cae al ritmo del reloj y marca cada resultado |
| `e2e/cascade-edge.spec.ts` | Casos difíciles de la cascada: cuatro tamaños de pantalla, cambiar el tamaño de la ventana, texto al 150 %, 88 teclas, nombres que no se recortan, que no tape los paneles, tocar con ratón y teclado de computadora, flechas en Solo ver, cambiar de vista sin perder lo avanzado, Otra vez, movimiento tranquilo, tramo a media velocidad, una sola mano, 3/4, Repetir, cerrar resultados, dentro de una lección (espera y ritmo), MIDI y PDF importados, notas fuera del teclado, recargar una partitura propia y notas ligadas en las dos vistas |
| `e2e/auto-lesson.spec.ts` | Lección automática: el primer paso nota por nota termina al final del tramo, avanzar, seguir donde te quedaste al recargar y empezar de nuevo; un tramo despacio con metrónomo aprueba y el segundo tramo solo cuenta sus notas; a dos manos, nota por nota con la izquierda solo pide sus notas; en Partituras, el modo espera con mano y tramo; una partitura que no existe |
| `e2e/video.spec.ts` | Video a partitura: la prueba sube una grabación fija de una escala que cae sobre un teclado dibujado (`e2e/fixtures/escala-cascada.webm`), revisa el teclado encontrado (Do3, Do central), que las notas salieron de los bloques que caen, la tonalidad y las 8 notas, le cambia el nombre a la pieza y la guarda con ese nombre, cambia el tempo a la mitad y el compás a 3/4 |
| `e2e/tools.spec.ts` | Herramientas: el detector dice el acorde y su inversión; en Oído, la respuesta correcta suma y la equivocada dice cuál era (la prueba sabe el intervalo por las notas que la app manda al teclado); en Lectura cada acierto trae otra nota; Componer graba con el metrónomo, exporta el MusicXML con las notas tocadas y guarda la composición; MP3 a piano convierte un audio de una escala (generado en la prueba) en partitura, en Do mayor, y la guarda con el nombre que se le pone; en Escalas, la nota que sigue con su dedo, la tecla equivocada, el resultado con errores y limpio, y otra escala con la otra mano; en Ritmo, el conteo y cada golpe calificado (a tiempo, atrasado y sin tocar) |
| `e2e/offline.spec.ts` | Abrir lecciones y dibujar una partitura sin internet, desde el service worker |
| `e2e/errors.spec.ts` | Si el archivo de una pantalla ya no está en el servidor: sale el aviso con Recargar la página (sin Intentar otra vez), las pestañas siguen funcionando, el aviso no se queda al cambiar de pantalla y recargar la abre; de paso, el título de la pestaña del navegador. Un respaldo que no sirve (un archivo cualquiera o uno cortado) se rechaza con su mensaje en pantalla |

`pnpm e2e:contenido` (`e2e/cascade-content.spec.ts`, unos 8 minutos) toca completas **las 72 partituras** siguiendo solo lo que marca la cascada, y exige llegar al final sin un error. Va aparte de `pnpm e2e` por lo que tarda; el 2026-11-03, el 2026-11-07 y el 2026-11-11 pasaron las 72.

Última corrida completa de `pnpm e2e` (2026-11-14, 11 minutos): **77 de 77**. `e2e/video.spec.ts` ya no graba su video en cada corrida: con dos navegadores a la vez la grabación salía trabada (2 a 5 cuadros por segundo) y se leían 9 notas en vez de 8. Ahora sube una grabación fija (`e2e/fixtures/escala-cascada.webm`). Las 2 pruebas del teclado que se desconecta a media sesión están en `e2e/keyboard.spec.ts`: el aviso, y que el modo tiempo se detiene sin calificar.

**Medición de Video a partitura (`pnpm video:medir`, 2026-11-11):** no es una prueba que pasa o falla, sino una medida que se repite antes y después de tocar el lector. Lee con el mismo código de la app 86 videos dibujados con notas conocidas (16 estilos) y 17 videos reales, y da precisión, recuperación y F1 nota por nota, tempo y compás, o cobertura y precisión contra los bloques vistos cuando no hay notas de referencia. Los videos y los cuadros viven en `referencias/video/medicion/`, fuera del repositorio; las herramientas, en `scripts/video/` (`scripts/video/README.md`). Resultados en `modulos/13-video-a-partitura.md`.

Se comprobó que detectan errores: se rompió el código a propósito de 16 maneras (filtro de canal, importar el respaldo, descuento de latencia, ventana de "a tiempo", esperar al perfil, y en la cascada alineación, omitidas adelantadas, ritmo, capas, ligaduras, tamaño de los nombres, nombres que no caben, atajos, otra mano, cambio de tamaño y marcas al cerrar) y al final todas fallan como deben. Dos roturas no se detectaron al principio (omitidas adelantadas y tamaño de los nombres) y obligaron a reforzar sus pruebas. Una rotura solo cuenta si la prueba pasa antes con el código real: dos resultados se tuvieron que repetir porque la prueba ya fallaba de por sí.

Sin cubrir: Melodías de Oído, el final de la cuenta regresiva de Lectura, MP3 a piano con canciones reales y con voz, video a partitura dentro de la app con videos reales (se miden aparte, con `pnpm video:medir`: 86 videos con notas conocidas y 17 reales, `modulos/13-video-a-partitura.md`), la pantalla final de la lección automática y que la app toque de verdad la otra mano. Las lecciones de la cascada usan una lección de prueba, no el contenido real.

### Errores que encontraron estas pruebas (2026-11-02 y 03, ya corregidos)
| Error | Desde cuándo | Qué pasaba |
|---|---|---|
| Notas ligadas en modo espera | Antes de la cascada | Pedía volver a tocar la nota que sigue por una ligadura, cuando la lección 4.2 dice "Tocas la nota una sola vez". Se atoraban 3 partituras con la cascada |
| Perfil sin cargar | Antes de la cascada | Elegir un archivo o recargar una partitura propia mientras abría la app podía fallar con "No hay un perfil activo" o no encontrar la partitura |
| Atajos tras un clic | Antes de la cascada | Las flechas y R no respondían justo después de hacer clic en un botón |
| Capas de la cascada | Cascada | La leyenda y la línea se dibujaban encima de los paneles de explicación y resultados |
| Nombres recortados u ocultos | Cascada | Con 88 teclas, "Re♯" no cabía en sus 13 px; con 61 teclas, "Sol♯" no se mostraba por reservar demasiado margen |
| Columnas corridas | Cascada | Hasta 19 px respecto a su tecla, por medir durante la animación de entrada y el marco en vez de las teclas |

Estas pruebas tampoco sustituyen la prueba con el PSR-E383, porque el teclado es simulado.

## Pruebas con personas
- 3–5 principiantes (amigos, familia, compañeros) hacen la Unidad 1–2 sin ayuda.
- Se mide: tiempo, dónde se atoran, qué no entienden.
- Probadores: compañeros de la universidad, amigos y familia de Fer; alumnos del maestro de música.

## Equipos de prueba
- Yamaha PSR-E383 (principal). Primera prueba de conexión hecha el 2026-10-28 con una página sencilla que muestra cada evento y un resumen por canal; resultados en `modulos/01-midi.md`. El 2026-10-31 Fer probó con el PSR-E383 lo de las semanas 1 a 6 y funciona; falta probar con el teclado lo de las semanas 7 y 8 (herramientas, Componer, Bit 3D y el pulido visual), y todavía no se midieron las metas en números (detección < 2 s, latencia < 50 ms, desfase del metrónomo).
- Si se consigue otro teclado MIDI prestado, probar compatibilidad; si no, usar un teclado MIDI virtual en la PC (por ejemplo VMPK + loopMIDI).
