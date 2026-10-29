# Módulo 4 · Metrónomo y reloj

- 40–200 BPM; controles: −/+ 1, −/+ 5, tap tempo (tocar 4 veces).
- Compases: 2/4, 3/4, 4/4, 6/8 (en 6/8 marca 2 tiempos con subdivisión opcional).
- Acento en el tiempo 1 (sonido distinto o más fuerte).
- Subdivisión opcional: corcheas, tresillos.
- Sonido: clic de madera (laptop) o nota percusiva por salida MIDI al teclado.
- Indicador visual: círculo que parpadea; número del tiempo actual.
- Volumen independiente del de la música.
- Programado con `Tone.Transport` (no con `setInterval`) para que no se desfase.
- Herramienta suelta en "Herramientas" y también incrustado en la pantalla de práctica.

## Criterio de aceptación
- [ ] Desfase menor a 2 ms después de 5 minutos a 120 BPM.
