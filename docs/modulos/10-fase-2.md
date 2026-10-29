# Módulo 10 · Fase 2 (después del concurso)

## Modo maestro
- Cuentas (Supabase: autenticación + Postgres).
- El maestro crea grupos, asigna lecciones o partituras con fecha.
- Ve el avance de cada alumno: precisión, tiempo, intentos.
- Alumnos se unen con un código de grupo.

## Guitarra
- Micrófono con Web Audio; detección de tono con YIN/McLeod (librería `pitchy`).
- Afinador integrado.
- Notas sueltas: calificación igual que el piano (ventanas más amplias).
- Acordes: cromagrama → acorde más probable; solo "correcto/incorrecto", no nota por nota.
- Tablaturas y diagramas de acordes.

## Improvisación
- Pista de fondo generada con Tone.js sobre una progresión (I–V–vi–IV, blues de 12 compases).
- Se iluminan las notas de la escala que suenan bien.
- Sin calificación; solo grabar y escuchar.

## Otros
- App móvil (tablet en el atril) con Flutter.
- Más instrumentos MIDI (batería electrónica, controladores).
- Versión en náhuatl u otras lenguas.
