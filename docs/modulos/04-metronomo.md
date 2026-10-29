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

## Estado (29 de octubre de 2026)
- **Hecho:** metrónomo suelto en la pestaña **Herramientas** (`/herramientas`): 40–200 BPM, −/+ 1, −/+ 5, tap tempo, compases 2/4, 3/4, 4/4 y 6/8 (en 6/8 marca 2 tiempos y la subdivisión son 3 corcheas), subdivisión en corcheas o tresillos, acento agudo en el tiempo 1, luces del pulso y número del tiempo, volumen propio. Los ajustes se guardan en el navegador.
- **Código:** reglas en `src/practice/metronome.ts` (5 pruebas); reloj y clic en `src/audio/clock.ts`, programado con `Tone.Transport.scheduleRepeat`. El mismo reloj da el tiempo al modo tiempo de la práctica y convierte el reloj de audio al de `performance.now()` (el de las notas tocadas) con `getOutputTimestamp()`.
- **Pendiente:** el clic como nota percusiva por la salida MIDI del teclado (por ahora solo suena en la laptop) y medir el desfase de 5 minutos.

## Criterio de aceptación
- [ ] Desfase menor a 2 ms después de 5 minutos a 120 BPM. *Por diseño no se desfasa (agenda en el reloj de audio); falta medirlo.*
