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
- **Clic por el teclado (hecho):** opción **Sonido del clic** (Teclado, Laptop o Ambos) en Herramientas y en Ajustes → Sonido; por defecto, Teclado. Por el teclado es una nota de batería en el **canal 10**: 34 (campana del metrónomo) en el tiempo 1 y 33 (clic del metrónomo) en los demás, del mapa XG/GM2, con la fuerza según el volumen del metrónomo (120 y 100 al 100 %). Se manda con la marca de tiempo de Web MIDI unos 75 ms antes, así suena justo a tiempo y no depende de los temporizadores de la página. Si el teclado no está conectado, suena en la laptop. Vale también para la práctica en modo tiempo y para la calibración. Probado con un teclado MIDI simulado: mensajes `0x99 34`/`0x99 33` y 750 ms exactos entre clics a 80 BPM.
- **Ancla del reloj:** la conversión del reloj de audio a `performance.now()` se mide una vez al arrancar y de ahí se cuenta. Medirla en cada clic metía ±6 ms de variación.
- **Pendiente:** confirmar con el PSR-E383 que el canal 10 suena con esas notas (en la prueba del 2026-10-28 el teclado mandó la nota 33 por el canal 10 con su propio ritmo, así que debería) y medir el desfase de 5 minutos.

## Criterio de aceptación
- [ ] Desfase menor a 2 ms después de 5 minutos a 120 BPM. *Por diseño no se desfasa (agenda en el reloj de audio); falta medirlo.*
