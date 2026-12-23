# Módulo 8 · Ejercicios y herramientas

> **Dónde están (2026-11-21):** la pestaña Herramientas ya no existe. Leer notas, Leer ritmo, Entrenar oído, Escalas, Acordes y Tocar libre están en **Ejercicios** (`/ejercicios`); Grabar (antes Componer), MP3 a piano y Video a partitura están en **Canciones** (`/partituras?vista=grabar`, `mp3`, `video`). Las direcciones viejas `/herramientas?vista=…` llevan al nuevo lugar. Lo grabado se guarda en **Mis canciones** (antes "Mis composiciones").

## Entrenamiento auditivo
- **Intervalos:** la app toca 2 notas (melódicas o simultáneas); respondes con botones o tocándolas.
- **Melodías:** 3–8 notas; las repites en el teclado. Dificultad por rango y saltos.
- **Acordes:** mayor/menor primero; luego aumentado/disminuido/séptimas.
- Referencias con canciones conocidas para cada intervalo (sin reproducir audio con derechos; solo mencionarlas).

## Lectura a primera vista
- Genera compases aleatorios con las notas y ritmos de las lecciones ya completadas.
- Modos: "Encuentra la nota" (una nota, contrarreloj) y "Lee el compás" (con metrónomo).
- Estadísticas por nota: cuáles tardas más en leer.

## Detector de acordes
- Presionas varias teclas: muestra nombre (Do mayor, La menor 7), inversión, cifrado (C, Am7) y notas en el pentagrama.
- Diccionario inverso: eliges un acorde y se iluminan sus teclas.

## Modo libre y composición
- Tocar libremente con metrónomo; se escribe en partitura.
- Grabar, reproducir, editar notas, cambiar tempo.
- Exportar MusicXML, MIDI, PDF.
- Guardado en Mis canciones con la etiqueta Grabación (antes "Mis composiciones").

## Escalas y acordes de referencia
Tabla interactiva de todas las escalas mayores y menores con digitación, para practicar con calificación.

## Estado (5 de noviembre de 2026)
Hasta el 2026-11-20, pestaña **Herramientas** con pestañas internas (`/herramientas?vista=acordes`, `oido`, `lectura`, `escalas`, `ritmo`, `componer`, `mp3`, `video`); desde el 2026-11-21 están en Ejercicios y en Canciones (arriba). Cada herramienta se descarga al abrir su pestaña.
- **Detector de acordes (hecho):** con las teclas presionadas dice el acorde (tríadas y séptimas) en español y en cifrado, la inversión, y lo dibuja en el pentagrama; con dos notas nombra el intervalo. **Diccionario inverso:** eliges fundamental y tipo, se iluminan sus teclas y se puede escuchar. Código: `src/music/chords.ts` (55 pruebas), compartido con la explicación automática.
- **Entrenamiento auditivo (hecho):** intervalos (4 o los 8 del paso de oído, una tras otra o juntas), acordes (mayor y menor, o con disminuido y aumentado) y melodías de 3 a 8 notas en la posición de Do que se repiten en el teclado; la melodía crece al acertar. 20 intervalos seguidos dan el logro **Oído fino**. Las referencias con canciones conocidas quedan pendientes.
- **Lectura a primera vista (hecha):** "Encuentra la nota" en 60 segundos, en clave de Sol o de Fa, con la posición de Do o casi todo el pentagrama; al final, las notas con más errores o más lentas, y el récord en la computadora. "Lee el compás" con metrónomo se hizo el 2026-11-14 (Lectura de ritmo, abajo).
- **Componer (hecho, 2026-10-31):** eliges tempo, compás (2/4, 3/4 o 4/4), la figura más corta que se escribe (negra, corchea o semicorchea) y si el metrónomo suena o solo cuenta. Con **Grabar** suena un compás de conteo y lo que tocas aparece en el pentagrama en vivo; al detener, se escribe en la partitura: se resta la latencia calibrada, las notas que se adelantan un poco al primer tiempo cuentan en el 1, las notas casi juntas son un acorde, el Do central separa las manos, los compases vacíos del principio no se escriben, la armadura sale de la tonalidad que tocaste y una nota soltada justo antes de la siguiente se alarga (legato) para no llenar la partitura de silencios. Cambiar el compás, la figura o el tempo rehace la partitura sin volver a grabar. **Escuchar** la toca con el cursor siguiendo las notas. Se guarda en **Mis canciones** (Canciones → Mis canciones, con la etiqueta Grabación; origen `composicion`) para practicarla o corregirla nota por nota en el editor de corrección. Código: `src/compose/compose.ts` y `src/screens/tools/ComposeTool.tsx`.
- **Exportar (hecho, 2026-10-31):** en Componer y con el botón **⇩ Exportar** de cualquier canción de Mis canciones. **MusicXML** descarga el archivo guardado tal cual (con matices si los tiene); **MIDI** escribe una pista por mano en el canal 1, con tempo, compás y armadura; **PDF** dibuja la partitura en tinta negra y abre el diálogo de impresión del navegador, donde se elige "Guardar como PDF". Exportar una composición propia da el logro **Compositor**. Código: `src/compose/export.ts` y `src/compose/print.ts` (13 pruebas en `src/compose/compose.test.ts`).
- **Video a partitura (experimental, 2026-11-05):** lee en el navegador un video de notas que caen (tipo Synthesia) y lo guarda como partitura. Detalle en `13-video-a-partitura.md`.
- **Escalas y arpegios (hecho, 2026-11-14):** pestaña **Escalas** (`?vista=escalas`). Las 12 escalas mayores, 7 menores naturales y sus 7 armónicas (las que empiezan en tecla blanca) y 9 arpegios, con la mano derecha o la izquierda. Cada nota se ve con su dedo; la que sigue se ilumina en el teclado. Se practica nota por nota, de subida y de bajada: una tecla equivocada cuenta un error y no avanza. Al terminar dice la precisión, el tiempo y si salió limpia; el mejor tiempo limpio se guarda en la computadora. **▶ Escuchar** la toca completa. Con **Metrónomo** (60, 80 o 100) se toca una nota por pulso y al final dice cuántas cayeron con el pulso. Código: `src/tools/scales.ts` (16 pruebas) y `src/screens/tools/ScalesTool.tsx`. *La digitación es la de los métodos de siempre; falta que el maestro la revise. Faltan las menores que empiezan en tecla negra (su digitación cambia según el método y no la escribí sin el maestro), la menor melódica y dos octavas.*
- **Lectura de ritmo (hecha, 2026-11-14):** pestaña **Ritmo** (`?vista=ritmo`), el "Lee el compás" de arriba. La app escribe dos compases de 4/4 en tres niveles (negras, blancas y redondas; con corcheas y blanca con puntillo; con silencios de negra), a 60, 72, 84 o 96 BPM. El metrónomo cuenta un compás y el alumno toca el ritmo en cualquier tecla. Cada golpe sale a tiempo, adelantado, atrasado o sin tocar, con las mismas ventanas del modo tiempo y la latencia calibrada; los golpes de más bajan la precisión. Código: `src/tools/rhythm.ts` (12 pruebas) y `src/screens/tools/RhythmTool.tsx`. *Las corcheas van unidas con barra por tiempo desde el 2026-11-14. Faltan otros compases y que use solo los ritmos de las lecciones ya completadas.*
- **Pendiente:** las referencias con canciones. Lo de esta página se probó con el PSR-E383 el 2026-12-07.
