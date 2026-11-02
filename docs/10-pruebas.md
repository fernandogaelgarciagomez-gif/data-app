# 10. Pruebas

## Estado (1 de noviembre de 2026)
`pnpm test` corre **277 pruebas unitarias** en 29 archivos y todas pasan:

| Archivo | Qué prueba |
|---|---|
| `src/midi/messages.test.ts` | Mensajes MIDI: nota encendida y apagada (también 0x90 con velocidad 0), filtro de canal 1, ritmo en canales 9 y 10, pedal, active sensing |
| `src/midi/echo.test.ts` | Filtro de eco de la salida MIDI |
| `src/midi/pcKeyboard.test.ts` | Teclado de la computadora: notas, teclas negras, octavas, repetición automática |
| `src/music/notes.test.ts` | Nombres de notas, teclas negras, lectura de "C4" / "F#4" / "Bb3" |
| `src/audio/routing.test.ts` | Por dónde suena cada nota (teclado, laptop o ambos) |
| `src/audio/ui.test.ts` | Sonidos de interfaz: qué clic toca cada botón o enlace, el de confirmar del botón principal y los que se callan |
| `src/score/liveNotes.test.ts` | Pentagrama en vivo: acordes, claves, formato de VexFlow, octavas de OSMD |
| `src/score/timeline.test.ts` | MusicXML a notas esperadas, incluidas **las 72 partituras del contenido**, y repeticiones desenrolladas |
| `src/practice/grader.test.ts` | Motor de calificación: perfecta, ±50/150/300 ms, extras, omitidas, equivocadas, acordes, latencia, otros tempos |
| `src/practice/latency.test.ts` | Calibración de latencia: emparejar toques con clics, mediana, toques sueltos, rechazos (pocos, dispersos, fuera de rango) |
| `src/practice/metronome.test.ts` | Metrónomo: límites de tempo, pulsos por compás (también 5/4 y 12/8), compás del MusicXML, tap tempo, nota y fuerza del clic por MIDI para cada sonido, patrón de acentos, subida automática, compases mudos y nombre del tempo |
| `src/practice/session.test.ts` | Sesión del modo tiempo: tramo de compases, una mano (la otra la toca la app), mapa de compases, tramo más débil, subida automática, compases y fracción de compás del MusicXML |
| `src/practice/pulse.test.ts` | Tu pulso: diferencia con el pulso o la subdivisión más cercana, a tiempo, adelantada, atrasada o fuera, ventanas a tempo rápido y resumen de la tendencia |
| `src/practice/waitMode.test.ts` | Modo espera: aciertos, errores, acordes, resultado |
| `src/lessons/images/images.test.tsx` | Imágenes de las lecciones: existen las 69 que piden las lecciones y no sobra ninguna, cada una con su descripción, las de teclado y las demás se dibujan como SVG, y un nombre que no existe no dibuja nada |
| `src/lessons/notes.test.ts` | Pasos Pruébalo (en orden, alguna, todas en 61 teclas, rango, acorde, fuerza, octava equivocada), juego de lectura, rondas de oído y que todas las notas de las 45 lecciones se puedan leer |
| `src/progress/rules.test.ts` | Racha (días seguidos, riesgo, cambio de mes), últimos 7 días, tiempo de práctica, candados, estrellas de la lección, unidades completas, logros |
| `src/progress/progress.test.ts` | IndexedDB con `fake-indexeddb`: primer perfil (sin duplicados al abrir dos veces), intentos y mejor intento, lecciones, logros con aviso, minutos, perfiles separados y borrado, exportar e importar |
| `src/import/import.test.ts` | Figuras, nombres con sostenidos o bemoles, MusicXML que la app vuelve a leer igual (silencios y ligaduras al cruzar la barra), clave de Fa para una sola mano grave, ida y vuelta de una partitura del contenido, MIDI (cuantizar, manos, acordes, sin batería) y .mxl |
| `src/import/explain.test.ts` | Título, tempo y armadura; tonalidad, compás y tempo en palabras; acordes en cifrado; posición de la mano; símbolos; dificultad |
| `src/import/edit.test.ts` | Editor: notas por compás, transponer, alargar y recorrer, reemplazar, borrar, agregar, cambiar de mano; páginas del PDF |
| `src/music/chords.test.ts` | Detector de acordes: tríadas, séptimas, nombre en español, inversiones, teclas de un acorde, nombres de intervalos |
| `src/tools/tools.test.ts` | Oído (intervalos, acordes, melodías y su largo) y lectura (teclas blancas del rango, estadísticas por nota) |
| `src/compose/compose.test.ts` | Componer: de milisegundos a negras con conteo y latencia, legato por mano, cuantizar a la figura más corta, acordes, compases vacíos del principio, armadura; exportar a MIDI y volverlo a leer igual, del MusicXML al modelo y nombres de archivo válidos |
| `src/ui/bit3d/parts.test.ts` | Bit: qué mejora se ve con cada unidad completada y qué tecla del teclado flotante se ilumina con cada nota |
| `src/ui/bit3d/reactions.test.ts` | Reacciones de Bit: avisos a los Bit en pantalla y estado de la voz para un Bit que aparece mientras habla |
| `src/mp3/arrange.test.ts` | MP3 a piano con una canción inventada: limpieza, tempo, tonalidad, simplificar, melodía, los tres niveles y piano solo |
| `src/ui/VirtualKeyboard.test.tsx`, `src/ui/Tabs.test.tsx` | Teclado virtual (61 y 88 teclas, ratón) y pestañas (flechas) |

El servidor tiene sus propias pruebas con pytest (`servidor/tests/test_api.py`, 7 pruebas sin Audiveris real): salud, flujo completo hasta el resultado, rechazo de archivos que no son PDF y de más de 10 páginas, tareas que no existen, páginas, confianza por compás y cómo se le pasan a Audiveris las páginas y el PDF.

**Lectura de PDF medida (2026-11-02):** Audiveris 5.11.0 en la imagen de Docker, con 4 partituras del contenido grabadas a PDF digital con LilyPond y comparadas contra su MusicXML (169 notas, una página cada una, 15–18 s por página). Alturas: 100 %. Altura y figura: 92.9 % (85–100 % por partitura), por debajo de la meta de 95 %, porque toma el dedo 3 de la digitación como tresillo; las dos partituras afectadas, sin digitación, dan 100 %. La confianza por compás no siempre lo marca: en Martinillo no marcó ningún compás. Faltan PDFs de MuseScore y escaneados.

**Respaldo con Docker probado (2026-11-02):** con el contenedor de la app apagado, Brave abre las lecciones y dibuja la partitura desde el service worker; de un PDF elegido en la app llega al editor con las notas correctas (en el navegador integrado de Claude, donde el service worker no se registra); y Audiveris lee un PDF en un contenedor sin red. No se probó la laptop completa sin wifi ni el sonido de piano sin internet.

Además, `pnpm contenido:revisar` revisa las lecciones contra la guía de redacción. `pnpm e2e` corre 17 pruebas de interfaz con Playwright (abajo). Pendientes: cuantización del modo libre, integración con grabaciones reales y pruebas con personas.

## Unitarias (Vitest)
- Conversión MusicXML → notas esperadas (tiempos, manos, acordes).
- Motor de calificación con secuencias MIDI sintéticas: perfecta, desplazada ±50/150/300 ms, notas extra, omitidas, acordes dispersos.
- Filtro de canal: con el ritmo del acompañamiento mezclado (canales 9 y 10), la calificación no cambia.
- Notas apagadas que llegan como `0x90` con velocidad 0 (así lo hace el PSR-E383).
- Detector de acordes con 50 casos (mayores, menores, inversiones, séptimas). Es la meta; hoy son 7 pruebas.
- Cuantización del modo libre.

## Integración
- Grabaciones MIDI reales de Fer tocando cada ejercicio (bien y con errores) → resultados esperados.
- OMR: 10 PDFs de prueba (5 digitales, 5 escaneados) con su MusicXML correcto; medir % de notas correctas.
- MP3: 5 canciones de prueba de dominio público o propias.

## Interfaz (Playwright)
`pnpm e2e` (2026-11-02, unos 4 minutos) compila la versión de producción aparte, en `.playwright/`, y la prueba en Chromium a 1366×768. La primera vez hay que instalar el navegador con `pnpm exec playwright install chromium`. El teclado es un Web MIDI simulado con el nombre del PSR-E383, que apaga las notas con 0x90 y velocidad 0 (`e2e/support.ts`); las pruebas fallan si la página tiene un error no atrapado. El servidor de partituras también se simula.

| Archivo | Qué prueba |
|---|---|
| `e2e/keyboard.spec.ts` | Reconocer el teclado y escribir la nota; solo cuenta el canal 1; detectarlo al conectarlo después; sin Web MIDI, avisar y tocar con el teclado de la computadora |
| `e2e/lesson.spec.ts` | De Inicio a terminar la lección 1.1, con el avance guardado al recargar y los candados; una nota del acompañamiento no aprueba un paso; el respaldo lleva el progreso a otro navegador |
| `e2e/import.spec.ts` | Importar un MusicXML y practicarlo en modo espera hasta el resultado; rechazar un archivo que no es partitura; leer un PDF (páginas, progreso, revisión, error de lectura y servidor apagado) |
| `e2e/timed.spec.ts` | Modo tiempo con la Oda a la alegría: conteo, metrónomo por el canal 10 y resultado con una nota tarde, una equivocada, una omitida y una extra (conteos, precisión, estrellas y mapa de compases); una pasada sin tocar que no aprueba y se compara con el intento guardado; descontar la latencia calibrada; detenerse en el conteo. Las notas llevan su hora exacta, como en Web MIDI, así que el resultado no depende de lo lenta que vaya la pantalla |
| `e2e/offline.spec.ts` | Abrir lecciones y dibujar una partitura sin internet, desde el service worker |

Se comprobó que detectan errores: al quitar a propósito el filtro de canal, la importación del respaldo, el descuento de latencia o al ensanchar la ventana de "a tiempo", sus pruebas fallan.

Sin cubrir: herramientas, MP3 a piano y Componer. Tampoco sustituyen la prueba con el PSR-E383, porque el teclado es simulado.

## Pruebas con personas
- 3–5 principiantes (amigos, familia, compañeros) hacen la Unidad 1–2 sin ayuda.
- Se mide: tiempo, dónde se atoran, qué no entienden.
- Probadores: compañeros de la universidad, amigos y familia de Fer; alumnos del maestro de música.

## Equipos de prueba
- Yamaha PSR-E383 (principal). Primera prueba de conexión hecha el 2026-10-28 con una página sencilla que muestra cada evento y un resumen por canal; resultados en `modulos/01-midi.md`. El 2026-10-31 Fer probó con el PSR-E383 lo de las semanas 1 a 6 y funciona; falta probar con el teclado lo de las semanas 7 y 8 (herramientas, Componer, Bit 3D y el pulido visual), y todavía no se midieron las metas en números (detección < 2 s, latencia < 50 ms, desfase del metrónomo).
- Si se consigue otro teclado MIDI prestado, probar compatibilidad; si no, usar un teclado MIDI virtual en la PC (por ejemplo VMPK + loopMIDI).
