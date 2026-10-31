# Módulo 8 · Herramientas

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
- Guardado en la biblioteca como "Mis composiciones".

## Escalas y acordes de referencia
Tabla interactiva de todas las escalas mayores y menores con digitación, para practicar con calificación.

## Estado (31 de octubre de 2026)
Pestaña **Herramientas** con pestañas internas (`/herramientas?vista=acordes`, `oido`, `lectura`, `mp3`). Cada herramienta se descarga al abrir su pestaña.
- **Detector de acordes (hecho):** con las teclas presionadas dice el acorde (tríadas y séptimas) en español y en cifrado, la inversión, y lo dibuja en el pentagrama; con dos notas nombra el intervalo. **Diccionario inverso:** eliges fundamental y tipo, se iluminan sus teclas y se puede escuchar. Código: `src/music/chords.ts` (7 pruebas), compartido con la explicación automática.
- **Entrenamiento auditivo (hecho):** intervalos (4 o los 8 del paso de oído, una tras otra o juntas), acordes (mayor y menor, o con disminuido y aumentado) y melodías de 3 a 8 notas en la posición de Do que se repiten en el teclado; la melodía crece al acertar. 20 intervalos seguidos dan el logro **Oído fino**. Las referencias con canciones conocidas quedan pendientes.
- **Lectura a primera vista (hecha):** "Encuentra la nota" en 60 segundos, en clave de Sol o de Fa, con la posición de Do o casi todo el pentagrama; al final, las notas con más errores o más lentas, y el récord en la computadora. "Lee el compás" con metrónomo queda pendiente.
- **Pendiente:** composición y exportar (grabar, editar, exportar MusicXML, MIDI y PDF) y la tabla de escalas.
