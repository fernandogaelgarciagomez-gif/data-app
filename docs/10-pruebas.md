# 10. Pruebas

## Unitarias (Vitest)
- Conversión MusicXML → notas esperadas (tiempos, manos, acordes).
- Motor de calificación con secuencias MIDI sintéticas: perfecta, desplazada ±50/150/300 ms, notas extra, omitidas, acordes dispersos.
- Filtro de canal: con el ritmo del acompañamiento mezclado (canales 9 y 10), la calificación no cambia.
- Notas apagadas que llegan como `0x90` con velocidad 0 (así lo hace el PSR-E383).
- Detector de acordes con 50 casos (mayores, menores, inversiones, séptimas).
- Cuantización del modo libre.

## Integración
- Grabaciones MIDI reales de Fer tocando cada ejercicio (bien y con errores) → resultados esperados.
- OMR: 10 PDFs de prueba (5 digitales, 5 escaneados) con su MusicXML correcto; medir % de notas correctas.
- MP3: 5 canciones de prueba de dominio público o propias.

## Interfaz (Playwright)
- Flujo completo: bienvenida → conexión (MIDI simulado) → lección 1.1 → resultados.
- Importar MusicXML y practicar.

## Pruebas con personas
- 3–5 principiantes (amigos, familia, compañeros) hacen la Unidad 1–2 sin ayuda.
- Se mide: tiempo, dónde se atoran, qué no entienden.
- Probadores: compañeros de la universidad, amigos y familia de Fer; alumnos del maestro de música.

## Equipos de prueba
- Yamaha PSR-E383 (principal). Primera prueba de conexión hecha el 2026-10-28 con una página sencilla que muestra cada evento y un resumen por canal; resultados en `modulos/01-midi.md`.
- Si se consigue otro teclado MIDI prestado, probar compatibilidad; si no, usar un teclado MIDI virtual en la PC (por ejemplo VMPK + loopMIDI).
