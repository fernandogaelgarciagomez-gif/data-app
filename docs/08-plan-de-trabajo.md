# 8. Plan de trabajo (8 semanas)

Semanas contadas desde el inicio. El concurso es el XXIX CNPyPE 2027: registrado en el SIGPE con el número 27-AD1596 y fase local el 14 de diciembre de 2026 (`11-concurso.md`).

| Semana | Código | Contenido | Entregable |
|---|---|---|---|
| 1 | Proyecto Vite+React+TS, Web MIDI, teclado virtual, pantalla de prueba | Unidades 1–2 (borrador) | Tocas y se ilumina la tecla |
| 2 | OSMD + VexFlow, modo libre, sonido Tone.js | Unidades 2–3 | Lo que tocas aparece en el pentagrama |
| 3 | Motor de calificación, modo espera | Unidades 4–5 | Practicar un ejercicio en modo espera |
| 4 | Modo tiempo, metrónomo, loop, velocidad, resultados, calibración | Unidad 6 | **Demo interna:** tocar y calificar una canción |
| 5 | Motor de lecciones, ruta, progreso, IndexedDB | Unidades 7–8 | Unidades 1–6 jugables completas |
| 6 | Importar MusicXML/MIDI, servidor OMR, revisión y corrección | Unidades 9–10 | Importar un PDF y practicarlo |
| 7 | MP3 a piano, herramientas (acordes, oído, lectura), composición | Canciones finales, cápsulas | Las 10 unidades completas |
| 8 | PWA offline, Docker, pulido visual, Bit 3D, pruebas con usuarios, bugs | Presentación, video, póster, videos de manos | **Prototipo completo** |

Cuentas y perfiles entraban en la semana 5. Se hicieron los perfiles locales; Supabase queda pendiente hasta que exista el proyecto (decisión del 2026-10-29).

## Avance (al 23 de diciembre de 2026)
La tabla cuenta las 8 semanas como se programaron. Lo que siguió (interfaz de seis pestañas, modo exposición, niveles y memoria, celular y rendimiento) está por fecha en `18-backlog.md`.

| Semana | Código | Contenido |
|---|---|---|
| 1 | ✅ Proyecto base, Web MIDI, teclado virtual, ratón y teclado de PC, pantalla "Mi teclado". Probado con el PSR-E383 el 2026-10-31. Publicada en Vercel el 2026-11-02 | ✅ Borrador Unidades 1–2 |
| 2 | ✅ Pentagrama en vivo (VexFlow), partituras con cursor (OSMD), sonido de piano y salida MIDI. Extra: rediseño morado y navegación por pestañas. Salida MIDI probada con el teclado el 2026-10-31 | ✅ Borrador Unidad 3 |
| 3 | ✅ Lectura de MusicXML, motor de calificación con pruebas, modo espera en Partituras | ✅ Borrador Unidades 4–5 |
| 4 | ✅ Metrónomo (pestaña Herramientas), modo tiempo con conteo previo, loop A–B, velocidad, manos, resultados con mapa de compases y calibración de latencia. Extra: la partitura abierta cabe en la pantalla. **Demo interna** con el PSR-E383 el 2026-10-31: todo funciona | ✅ Borrador Unidad 6 |
| 5 | ✅ Motor de lecciones con todos los pasos (menos oído), ruta con candados y estrellas, progreso en IndexedDB, racha, minutos, logros, Bit 2D que evoluciona, perfiles locales y narración con la voz del navegador. Extra: paso de oído y notas dobles en las partituras. Falta: Supabase (necesita el proyecto de Fer) y audios de Piper | ✅ Borrador Unidades 7–8 (canciones propias hasta verificar las del temario) |
| 6 | ✅ Importar MusicXML, .mxl y MIDI; explicación automática; editor de corrección; cliente del OMR para PDF; servidor OMR (código y pruebas, sin desplegar). Extra: staccato, matices y repeticiones en el generador y en la calificación. Imagen de Docker con Audiveris y lectura de PDFs medida el 2026-11-02. Falta: PDFs de MuseScore y escaneados, y subirlo a Hugging Face | ✅ Borrador Unidades 9–10 (canciones propias hasta verificar). La unidad extra de acordes se hizo en la semana 7 |
| 7 | ✅ Pestaña Herramientas con pestañas internas: detector de acordes con diccionario, entrenamiento de oído (intervalos, acordes y melodías, con el logro Oído fino), lectura a primera vista contrarreloj, MP3 a piano en el navegador con Basic Pitch (tres niveles, tempo, tonalidad y acordes) y composición con exportar a MusicXML, MIDI y PDF. Extra: el metrónomo pasó a su propia pestaña con 8 sonidos, acentos por pulso, 5/4 y 12/8, subida automática, compases mudos y temporizador. Las herramientas se probaron con el PSR-E383 el 2026-12-07. Falta: separación de voz con Demucs | ✅ Borrador de la unidad extra de acordes (A.1–A.5, 10 partituras y 1 cápsula). Siguen pendientes las canciones del temario por verificar |
| 8 | 🔄 PWA offline (service worker, contenido y piano guardados, aviso de versión nueva, Ajustes → Sin internet, íconos nuevos) y respaldo Docker local (app con nginx + servidor en un solo `docker compose up`, construido y probado el 2026-11-02) y Bit 3D con las 10 mejoras, presente en lecciones, resultados, partituras y Tocar libre. Pulido visual (2026-11-01, dos pasadas): Ajustes → Pantalla (tamaño de texto, partitura en papel, movimiento tranquilo), sonidos de interfaz, partitura más limpia y detalles de la barra y las tarjetas. Las 69 imágenes de las lecciones (2026-11-01). Vista cascada para cualquier partitura (2026-11-02, pedido de Fer). Pruebas de interfaz con Playwright (2026-11-02). Lección automática para cualquier partitura, modo espera con tramo y mano, Tocar libre con ritmo, corrección del tresillo falso en el servidor y video a partitura, experimental (2026-11-05). Video a partitura pulido con videos reales y medido con `pnpm video:medir`, nombre de la pieza al guardar y aviso si el teclado se desconecta (2026-11-07 al 11). Calidad del código: lint, `pnpm verificar`, revisión automática de la documentación, integración continua y aviso si una pantalla falla (2026-11-13). El pulido, la cascada y la lección automática se probaron con el PSR-E383 el 2026-12-07. Falta: pruebas con principiantes | Guion de la demo y contenido del póster escritos (2026-11-01). El cartel se diseñó el 2026-11-14. Pendiente: video y videos de manos |

En todas las unidades falta la prueba de Fer en el teclado y la revisión del maestro (`18-backlog.md`).

## Cronograma con fechas (2026-11-10)
El asesor pidió el cronograma por fechas. Las 8 semanas van del 29 de octubre al 23 de diciembre de 2026. Lo hecho va del 28 de octubre al 3 de diciembre, según el historial de Git. Lo planeado está en `18-backlog.md`, sección "Lo que falta, por fechas", y en la Tabla 1 de `Proyecto_final_Data.docx`. El 2026-11-14 las fechas planeadas se reacomodaron con las del concurso: lo que pide la fase local (pruebas con principiantes, bitácora, manuales y cartel) queda antes del 30 de noviembre.
El 2026-12-05 la Tabla 1 se puso al día: registro, manuales, cartel, bitácora, interfaz nueva, referencias y exposición quedan como hechos (14 de noviembre al 3 de diciembre), y las pruebas con principiantes, la revisión del maestro y la fase local pasan al 14 de diciembre.
El 2026-12-12 se agregó la fila del 7 y 8 de diciembre (prueba con el PSR-E383 de lo agregado después del 29 de octubre, exposición en el salón y primer uso con cinco compañeros, hecho), y medir la detección y la latencia, las cuentas y el servidor de PDF publicado pasaron al 15–18 de diciembre.
El 2026-12-23 la fase local quedó como hecha, y las pruebas con principiantes, la revisión del maestro, las mediciones, las cuentas y el servidor de PDF quedaron «Por reprogramar» en la Tabla 1.

## Ritmo de trabajo
Fer dedica 3–4 h diarias (≈ 21–28 h/semana). El plan necesita ~20 h/semana, así que queda margen; la semana 8 sirve de colchón y pruebas con personas.

Rutina diaria sugerida: 2.5–3 h de código + 30–60 min como alumno (probar las lecciones nuevas en el teclado).

## Recortes si no da el tiempo (en orden)
1. ~~Composición y exportar.~~ Hecha el 2026-10-31.
2. ~~Lectura a primera vista.~~ Hecha el 2026-10-31.
3. ~~MP3 a piano → solo "piano solo" o instrumentales.~~ Hecho completo el 2026-10-31, salvo la separación de voz con Demucs.
4. OMR de fotos (dejar solo PDF digital).
5. Unidades 9–10 (presentar 8).
