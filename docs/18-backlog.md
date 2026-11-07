# 18. Backlog

Formato: historia de usuario → criterio de "hecho". Se cargan como Issues de GitHub.

## Pendientes

### Herramientas (en este orden)
- [x] **Descargar e instalar Python 3.11.** Descargado el 2026-10-28 desde python.org, con firma y SHA256 verificados. Fer lo instaló con doble clic el 2026-10-29. La instalación silenciosa que lanzó Claude había fallado con el error 0x80070003.
- [x] Instalar pnpm: 12.16.1, el 2026-10-29.

### Contenido de las Unidades 1–10
- [ ] Fer prueba las 45 lecciones en el teclado con `revision/guion-lecciones.md` y anota dudas.
- [ ] Abrir las 72 partituras de `public/contenido/partituras/` en MuseScore 4 y revisar que se vean bien.
- [ ] Ajustar los límites de fuerza (suave ≤ 55, fuerte ≥ 85) con el PSR-E383.
- [ ] Verificar la melodía de "Los pollitos dicen" y si cabe en Do–Sol; si sí, agregarla a la Unidad 2.
- [ ] Revisar las decisiones nuevas: canción y cápsula solo al final de cada unidad, y los campos nuevos de lección (`06-modelo-de-datos.md`).
- [ ] Decidir con el maestro dónde va la Canción de cuna de Brahms (no cabe en la posición de Do).
- [ ] Transcribir un ejercicio de Beyer Op. 101 desde una edición de dominio público (IMSLP) para la lección 4.4.
- [ ] Revisar con el maestro la versión simplificada del Minueto en Sol y su digitación (Unidad 6).
- [ ] Verificar las melodías de La cucaracha, Can-can y Aura Lee con el maestro y escribirlas (Unidades 7 y 8).
- [ ] Verificar La bamba, la Barcarola de Offenbach, Sobre las olas y el Minueto K. 2 (Unidades 9 y 10).
- [x] Hacer las 69 imágenes (2026-11-01): dibujadas en `src/lessons/images/`, se revisan juntas en `/imagenes`. Falta que el maestro las revise junto con las unidades.
- [ ] Hacer los 4 videos de manos: postura, mano curva, posición de Do y legato.
- [ ] Revisión del maestro de música.

### Documento del proyecto final
- [x] Cuarta actualización de `Proyecto_final_Data.docx` (2026-11-05): la Introducción abre con la motivación principal (que Fernando aprenda a tocar el piano) y cierra con los enlaces de las fuentes citadas; índice con las páginas que calculó Word. Falta en las Referencias: Bardin, que se cita en el apartado 8.5, y las dos patentes del apartado 13.
- [x] Tercera actualización de `Proyecto_final_Data.docx` (2026-11-04): avance al 4 de noviembre, app publicada, repositorio en GitHub, respaldo con Docker probado, vista cascada, 304 pruebas unitarias, 7 del servidor y 60 de interfaz, nuevo apartado 14.4 (lectura de PDF y pruebas automáticas), objetivos y conclusiones; índice con las páginas que calculó Word. Revisado en PDF. Siguen pendientes los datos que pone Fer: nombre del alumno, equipo y logotipos, y la fecha de la portada, que sigue en 31 de octubre.
- [x] Actualizar `Proyecto_final_Data.docx` con el avance real (2026-10-31): avance al 31 de octubre, resultados, conclusiones, estado de los objetivos, bibliotecas, metodología y canciones del Anexo A. Segunda actualización (2026-11-01): avance al 1 de noviembre (semanas 7 y 8), 277 pruebas, 45 lecciones, 72 partituras, 11 cápsulas, 69 imágenes, bibliotecas, riesgos, resultados y conclusiones; deja claro que con el teclado solo se probaron las semanas 1 a 6. Faltan los datos del equipo, los logotipos y actualizar la tabla de contenido al abrirlo en Word (clic derecho → Actualizar campos).

## Semana 1
- [x] Como alumno, conecto mi teclado y la app lo reconoce → indicador verde en < 2 s. *Probado con el PSR-E383 el 2026-10-31: lo reconoce. Falta medir el tiempo exacto.*
- [x] Como alumno, toco una tecla y se ilumina en el teclado virtual con su nombre → < 50 ms. *Probado con el PSR-E383 el 2026-10-31. Con ratón y teclado de PC el retraso de entrega es < 1 ms; falta medirlo con el teclado real.*
- [x] Como alumno sin teclado, toco con ratón o teclado de PC. Probado en el navegador el 2026-10-29.
- [x] Proyecto base: Vite, TS, Tailwind con tokens de diseño, rutas, despliegue en Vercel. *Repositorio privado en GitHub y app publicada en <https://data-app-mocha.vercel.app> el 2026-11-02.*
- [x] Contenido: borrador Unidades 1–2 (`public/contenido/`, guion en `revision/guion-lecciones.md`). Falta la prueba de Fer en el teclado.

## Semana 2
- [x] Lo que toco aparece en el pentagrama (modo libre). Pestaña "Tocar libre" (`/libre`), gran pentagrama con VexFlow; probado con ratón y teclado de PC el 2026-10-29.
- [x] Cargar un MusicXML y verlo con cursor. Pestaña "Partituras" (`/partituras`) con las 9 partituras de la Unidad 2; el cursor marca en el teclado la tecla siguiente y puede "avanzar al tocar".
- [x] Sonido por el teclado (salida MIDI) y por la laptop. Salida elegible en Ajustes (Teclado, Laptop o Ambos) y piano Salamander en la laptop. Salida MIDI probada con el PSR-E383 el 2026-10-31.
- [x] Pestañas: una por sección de la app (Inicio, Mi teclado, Tocar libre, Partituras, Ajustes) y pestañas internas en "Mi teclado" (pedido de Fer).
- [x] Contenido: borrador de la Unidad 3 (2026-10-29). Falta que Fer pruebe las Unidades 2 y 3.

## Semana 3
- [x] Motor de calificación con pruebas unitarias (`src/practice/grader.ts`, 14 pruebas). Se conecta a la pantalla en la semana 4, con el modo tiempo y el metrónomo.
- [x] Lectura de MusicXML a la línea de tiempo de notas esperadas (`src/score/timeline.ts`, 6 pruebas).
- [x] Modo espera en Partituras: tecla roja si te equivocas, aciertos, errores, tiempo y resultado con estrellas. Probado con la Oda a la alegría el 2026-10-29.
- [x] Contenido: borrador de las Unidades 4 y 5 (2026-10-29). Falta la prueba de Fer.
- [x] La partitura abierta se ve completa sin bajar: partitura, controles y teclado en una sola pantalla (pedido de Fer, 2026-10-29). Probado en Chrome con el PSR-E383 el 2026-10-31.

## Semana 4
- [x] Metrónomo suelto con `Tone.Transport`: tempo, tap tempo, compases, subdivisión, acento, volumen (pestaña Herramientas, 2026-10-29). El clic suena por el teclado (canal 10) desde el 2026-10-29. Probado en el PSR-E383 el 2026-10-31; falta medir el desfase de 5 minutos.
- [x] Modo tiempo con metrónomo y conteo previo (2026-10-29). Probado con el PSR-E383 el 2026-10-31.
- [x] Loop A–B, velocidad, manos separadas, repetir y subida automática (2026-10-29).
- [x] Resultados con mapa de compases, sugerencia del tramo más débil y mejor intento (2026-10-29). Aparecen encima de la partitura; la pantalla aparte llega con el motor de lecciones.
- [x] Calibración de latencia en Mi teclado → Latencia (2026-10-29). Probada con toques simulados (60 ms tarde → 52 ms ±2); calibrada con el PSR-E383 el 2026-10-31.
- [x] Contenido: borrador de la Unidad 6, con 4 lecciones, 9 partituras y la cápsula "Un minueto con el autor equivocado" (2026-10-29). Falta la prueba de Fer.
- [x] **Demo interna:** tocar y calificar una canción con el PSR-E383 en modo tiempo. Hecha el 2026-10-31: todo funciona.

## Semana 5
- [x] Motor de lecciones con todos los tipos de paso menos `oido` (2026-10-29). Lección 1.1 completada de principio a fin en el navegador y paso de ritmo de la 2.3 aprobado en modo tiempo.
- [x] Ruta de unidades con candados y estrellas (2026-10-29).
- [x] Progreso en IndexedDB: lecciones, intentos, minutos por día, respaldo JSON (2026-10-29).
- [x] Perfiles locales con selector al abrir (2026-10-29).
- [ ] Cuentas con Supabase y sincronización. *Falta que Fer cree el proyecto y pase las llaves a `.env.local`.*
- [x] Logros, racha y evolución de Bit en 2D (2026-10-29).
- [x] Narración con `speechSynthesis` (2026-10-29). Los audios de Piper quedan pendientes.
- [x] Contenido: borrador de las Unidades 7–8, con 8 lecciones, 9 partituras y 2 cápsulas (2026-10-29). Las canciones son propias hasta verificar las del temario.
- [x] Paso de oído (intervalos) y notas dobles en el generador de partituras (2026-10-29).

## Semana 6
- [x] Importar MusicXML, .mxl y MIDI a la biblioteca del perfil (2026-10-29).
- [x] Revisión y editor de corrección (2026-10-29). La revisión junto al PDF espera al servidor.
- [x] Servidor OMR: código en `servidor/` con FastAPI, Audiveris, Dockerfile, docker-compose y motor de prueba; 6 pruebas (2026-10-29).
- [ ] Construir la imagen con Audiveris, medir con PDFs reales (≥ 95 % en un PDF de MuseScore) y subirlo a un Hugging Face Space. *Imagen construida y lectura medida con 4 PDFs de LilyPond el 2026-11-02: 100 % en alturas y 92.9 % en altura y figura, por el dedo 3 leído como tresillo (`10-pruebas.md`). Se corrigió que ningún PDF se podía leer porque `-sheets` tomaba la ruta del PDF como página. Faltan PDFs de MuseScore y escaneados, y subirlo: necesita la cuenta de Fer en Hugging Face.*
- [x] Explicación automática de partituras (2026-10-29).
- [x] Contenido: borrador de las Unidades 9–10, con 8 lecciones, 11 partituras y 2 cápsulas (2026-10-29). Las 10 unidades ya tienen borrador.
- [x] Contenido: unidad extra de acordes (A.1–A.5), hecha en la semana 7 (2026-10-31).
- [x] Staccato, matices y barras de repetición en el generador; repeticiones desenrolladas al calificar (2026-10-29).

## Semana 7
- [x] MP3 a piano en el navegador con Basic Pitch, en tres niveles (2026-10-31). Probado con un audio generado: tempo, tonalidad y acordes exactos. Falta probarlo con canciones reales, la separación de voz con Demucs en el servidor y probarlo con el PSR-E383.
- [x] Detector de acordes con diccionario, oído (intervalos, acordes y melodías, con el logro Oído fino) y lectura a primera vista contrarreloj (2026-10-31). Falta probarlos con el PSR-E383.
- [x] Metrónomo en su propia pestaña con 8 sonidos, acentos por pulso, 5/4 y 12/8, semicorcheas, subida automática, compases mudos y temporizador (pedido de Fer, 2026-10-31). Falta oír los sonidos por el PSR-E383.
- [x] Tu pulso en el metrónomo: cada nota tocada se califica como a tiempo, adelantada o atrasada, con resumen (pedido de Fer, 2026-10-31). Probado con el teclado de la computadora; falta con el PSR-E383.
- [x] Composición y exportar (2026-10-31): pestaña Componer en Herramientas (grabar con metrónomo, escuchar, guardar en Mis composiciones y corregir en el editor) y exportar a MusicXML, MIDI y PDF desde Componer y desde Tus partituras; logro Compositor. Probado en el navegador con el teclado de la computadora; falta probarlo con el PSR-E383.
- [x] Contenido: unidad extra de acordes con su canción (Canta con Bit) y su cápsula (2026-10-31).
- [ ] Contenido: canciones del temario por verificar y revisión del maestro.

## Semana 8
- [x] PWA offline (2026-10-31): service worker con vite-plugin-pwa, toda la app y el contenido guardados, muestras del piano en caché, aviso de versión nueva, tarjeta Ajustes → Sin internet e íconos nuevos con el logotipo actual. Probado con `pnpm preview` y el servidor apagado.
- [x] Respaldo Docker local (2026-10-31): `Dockerfile` de la app con nginx y `docker-compose.yml` en la raíz con la app y el servidor. *Construido y probado el 2026-11-02 con Audiveris 5.11.0 (`10-pruebas.md`). Docker Desktop se abre con `docker/abrir-docker.ps1` (`17-entorno-de-desarrollo.md`). Falta probar la laptop completa con el wifi apagado.*
- [x] Bit 3D (2026-10-31): hecho con three.js en el código, con las 10 mejoras, animaciones y respaldo 2D.
- [x] Bit en toda la app (2026-10-31): explica junto al texto con la voz, celebra o da ánimo en los resultados, estrena la mejora al completar una unidad, mini Bit que reacciona mientras tocas (lecciones y partituras) y baila en Tocar libre; interruptor en Ajustes → Bit. *Falta probarlo con el PSR-E383.*
- [x] Vista cascada para cualquier partitura, en espera y en tiempo (pedido de Fer, 2026-11-02). *Probada con las 72 partituras y en casos difíciles (`10-pruebas.md`). Falta probarla con el PSR-E383.*
- [x] Pruebas de interfaz con Playwright y teclado MIDI simulado (2026-11-02). *Encontraron y se corrigieron 6 errores, 3 de ellos anteriores a la cascada (`10-pruebas.md`).*
- [x] Lección automática para cualquier partitura: por tramos, cada mano, lento y luego a tiempo (idea de Fer, 2026-11-02). *Hecha el 2026-11-05 (`modulos/03-practica.md`): botón 🎓 Lección automática en cada partitura, también en las importadas. Probada con pruebas unitarias en las 72 partituras y de interfaz con el teclado simulado. Falta probarla con el PSR-E383.*
- [x] Modo espera con tramo y mano (2026-11-05): Manos, Desde y Hasta también en espera, y pasos nota por nota en la lección automática. *De paso se corrigió que en las partituras de una sola mano los pasos "izq" en modo tiempo se aprobaban sin tocar nada (lecciones 3.2, 8.3, A.1, A.2 y A.3).*
- [x] Tocar libre con ritmo (2026-11-05): con el metrónomo encendido, cada nota se escribe con su figura, redondeada a corcheas.
- [x] Detector de acordes con 55 casos de prueba (2026-11-05; la meta era 50).
- [x] Pruebas de interfaz de Herramientas, MP3 a piano y Componer (2026-11-05, `e2e/tools.spec.ts`).
- [x] Servidor: corregir el dedo 3 leído como tresillo (2026-11-05, `servidor/app/tuplets.py`). *Falta volver a medir los 4 PDFs con Audiveris real.*
- [x] Video a partitura, experimental (2026-11-05, `modulos/13-video-a-partitura.md`): Herramientas → Video a partitura lee un video tipo Synthesia en el navegador y lo guarda como partitura. Junta dos pistas: la tecla que se enciende y el bloque que pasa justo encima del teclado, así que un bloque blanco ya no marca la negra de al lado. *Probado con el video de Fer y con videos dibujados. Falta probar con más videos de otros canales.*
- [x] Video a partitura con destellos (2026-11-07): en un video de TikTok de Fer salían notas de las teclas vecinas por el destello blanco sobre cada tecla. Ahora los bloques se leen arriba del destello y las notas repetidas con la tecla encendida se separan; de 1164 notas se pasó a 239. *Falta probarlo con más canales.*
- [x] Nombre de la pieza al guardar en Video a partitura y MP3 a piano (2026-11-07).
- [x] Video a partitura por la zona de caída (2026-11-07): cada bloque completo en cada cuadro, separado por los huecos oscuros (la letra no lo corta), con su velocidad, el instante real de cada cuadro y las manos por color; el arreglo exacto con tempo con decimales, compás, tresillos y bemoles. En el video de TikTok de Fer: 290 notas, 132 BPM, 52 compases, sin notas falsas ni partidas. *Falta probarlo con videos de otros canales y con el PSR-E383.*
- [x] Video a partitura con grabaciones que se congelan y luego saltan (2026-11-07): el lector reconoce el salto y no pierde la primera nota. *Las 30 pruebas de video pasan solas.*
- [x] Volver a correr con el último cambio las pruebas unitarias, `e2e/video.spec.ts` y el video de TikTok de Fer (2026-11-07). *El video había pasado a 293 notas y 57 compases: el logo de la intro y la animación del final volvían a contar como notas. Corregido en lo que cuenta como caer (`modulos/13-video-a-partitura.md`), con 2 pruebas nuevas; otra vez 290 notas, 132 BPM y 52 compases. Pasan las 427 unitarias, las 72 partituras con la cascada y 70 de 71 de interfaz (las dos de la cascada que fallaban por la carga, también).*
- [ ] Que `e2e/video.spec.ts` no falle con la computadora ocupada: la grabación que hace la prueba sale trabada (2 a 5 cuadros por segundo); guardar una grabación limpia como archivo de la prueba (`modulos/13-video-a-partitura.md`, Pendiente).
- [ ] Videos de manos.
- [ ] Pulido visual sci-fi. *Primera pasada hecha (2026-11-01): tarjeta Ajustes → Pantalla con tamaño de texto (100–150 %), partitura en papel y movimiento tranquilo; números de compás solo al inicio de cada renglón (se encimaban con la digitación); el cursor de la partitura ya no mueve la página; foco en cian; pestañas de arriba que se desvanecen en la orilla cuando no caben; tarjetas de lecciones y partituras del mismo alto; avisos de "no encontramos" y candado en tarjeta; versión única (v0.8, de `package.json`). Segunda pasada (2026-11-01): sonidos de interfaz (clic suave en botones, pestañas y enlaces, y uno de confirmar en el botón principal; callados en los botones que tocan música; Ajustes → Sonido) y todo el texto en `rem`, así que también las pestañas crecen con el tamaño de texto. Revisadas por dentro una lección, los resultados y las cinco herramientas, sin nada roto. Tercera pasada (2026-11-02): letra mínima de 14 px y `--omitida` más claro, para cumplir lo que pide `15-diseno-visual.md`. Falta: revisarlo con el PSR-E383 y en la laptop de la demo.*
- [ ] Pruebas con 3–5 principiantes; corregir.
- [ ] Video, póster y guion de demo. *Guion de la demo (con lista de preparación y planes B) y contenido del póster escritos en `11-concurso.md` (2026-11-01). Faltan el video, el diseño del póster y ensayar.*
