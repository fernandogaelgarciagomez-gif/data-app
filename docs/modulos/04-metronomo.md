# Módulo 4 · Metrónomo y reloj

- 40–200 BPM; controles: −/+ 1, −/+ 5, tap tempo (tocar 4 veces).
- Compases: 2/4, 3/4, 4/4, 6/8 (en 6/8 marca 2 tiempos con subdivisión opcional).
- Acento en el tiempo 1 (sonido distinto o más fuerte).
- Subdivisión opcional: corcheas, tresillos.
- Sonido: clic de madera (laptop) o nota percusiva por salida MIDI al teclado.
- Indicador visual: círculo que parpadea; número del tiempo actual.
- Volumen independiente del de la música.
- Programado con `Tone.Transport` (no con `setInterval`) para que no se desfase.
- Pestaña propia (**Metrónomo**, antes estaba en Herramientas) y también incrustado en la práctica en modo tiempo.

## Estado (31 de octubre de 2026)
- **Pestaña propia (2026-10-31, pedido de Fer):** el metrónomo salió de Herramientas a su pestaña **Metrónomo** (`/metronomo`), con más opciones:
  - **8 sonidos** con vista previa al elegirlos: electrónico, bloque de madera, claves, cencerro, baquetas, bombo y aro, hi-hat y campana. En la laptop se sintetizan con Tone.js; por el teclado cada uno es una nota de batería del canal 10 (`METRONOME_SOUNDS` en `src/practice/metronome.ts`). El sonido elegido se usa también en la práctica en modo tiempo y en la calibración. También se elige en Ajustes → Sonido.
  - **Acentos por pulso:** cada pulso grande se toca para cambiarlo entre acento, normal y silencio; el cambio se oye al momento. El patrón vuelve al de por defecto al cambiar de compás.
  - **Compases** 2/4, 3/4, 4/4, 5/4, 6/8 y 12/8 (los compuestos marcan negras con puntillo) y **subdivisión** en corcheas, tresillos o semicorcheas.
  - **Subida automática:** sube +1, +2 o +5 BPM cada 2, 4 u 8 compases hasta un tempo meta.
  - **Compases mudos:** suenan 1, 2 o 4 compases y callan 1, 2 o 4, en ciclo, para practicar el pulso interno.
  - **Temporizador** de 5 a 30 minutos que detiene el metrónomo y avisa; contador de compás, tiempo y minutos.
  - Barra de tempo, palabra italiana del tempo (Largo a Presto) y atajos: Espacio inicia o detiene, ↑ y ↓ cambian 1 BPM (con Mayús, 5).
  - **Tu pulso:** mientras suena, cada nota que tocas se compara con el pulso más cercano, o con la subdivisión si así se elige, y se dice si fue a tiempo, adelantada, atrasada o fuera de tiempo, con los milisegundos. Usa las ventanas de la exigencia de Ajustes (sin pasar de un tercio del paso a tempos rápidos) y resta la latencia calibrada. Un acorde cuenta como un solo golpe. Muestra una regla de antes y después con los últimos 12 golpes, el porcentaje a tiempo, el desvío promedio, la regularidad y si tiendes a adelantarte o atrasarte. Funciona también en los pulsos y compases en silencio. Código: `src/practice/pulse.ts` (5 pruebas).
  - Las luces del pulso se encienden cuando el clic sale por las bocinas, ya con la latencia de salida; antes se adelantaban a ella. Vale también para la práctica en modo tiempo.
  - Si se detiene mientras el reloj todavía arranca, el arranque se cancela (`cancelled` en `startClock`); antes podía quedar sonando.
- **Hecho antes (semana 4):** metrónomo suelto, entonces en la pestaña **Herramientas**: 40–200 BPM, −/+ 1, −/+ 5, tap tempo, compases 2/4, 3/4, 4/4 y 6/8 (en 6/8 marca 2 tiempos y la subdivisión son 3 corcheas), subdivisión en corcheas o tresillos, acento agudo en el tiempo 1, luces del pulso y número del tiempo, volumen propio. Los ajustes se guardan en el navegador.
- **Código:** reglas en `src/practice/metronome.ts` (12 pruebas: compases, sonidos por MIDI, patrón de acentos, subida automática, compases mudos, nombre del tempo); pantalla en `src/ui/Metronome.tsx` y `src/screens/metronome/`; reloj y clic en `src/audio/clock.ts`, programado con `Tone.Transport.scheduleRepeat`. El mismo reloj da el tiempo al modo tiempo de la práctica y convierte el reloj de audio al de `performance.now()` (el de las notas tocadas) con `getOutputTimestamp()`.
- **Sonido bloqueado por el navegador (2026-12-12):** Chrome y Brave no dejan sonar nada hasta que hay un clic o una tecla de la computadora, y las teclas del piano no cuentan. Si la app pedía el sonido antes (por ejemplo, al recargar una lección que abre con metrónomo), ese primer intento se quedaba esperando y la app lo reutilizaba: el metrónomo ya no arrancaba ni con **Iniciar** hasta recargar. Ahora cada clic lo vuelve a pedir (`unlockAudio` en `src/audio/piano.ts`), y mientras falta sale el aviso **Haz clic para activar el sonido y el metrónomo** (`src/ui/SoundBlockedBanner.tsx`). Prueba: `src/audio/piano.test.ts`.
- **Clic por el teclado (hecho):** opción **Sonido del clic** (Teclado, Laptop o Ambos) en Metrónomo y en Ajustes → Sonido; por defecto, Teclado. Por el teclado es una nota de batería en el **canal 10**; con el sonido electrónico, 34 (campana del metrónomo) en el tiempo 1 y 33 (clic del metrónomo) en los demás, del mapa XG/GM2, con la fuerza según el volumen del metrónomo (120 y 100 al 100 %). Se manda con la marca de tiempo de Web MIDI unos 75 ms antes, así suena justo a tiempo y no depende de los temporizadores de la página. Si el teclado no está conectado, suena en la laptop. Vale también para la práctica en modo tiempo y para la calibración. Probado con un teclado MIDI simulado: mensajes `0x99 34`/`0x99 33` y 750 ms exactos entre clics a 80 BPM.
- **Ancla del reloj:** la conversión del reloj de audio a `performance.now()` se mide una vez al arrancar y de ahí se cuenta. Medirla en cada clic metía ±6 ms de variación.
- **Probado con el PSR-E383 (2026-10-31):** el clic por el canal 10 suena en el teclado.
- **Pendiente:** medir el desfase de 5 minutos.

## Criterio de aceptación
- [ ] Desfase menor a 2 ms después de 5 minutos a 120 BPM. *Por diseño no se desfasa (agenda en el reloj de audio); falta medirlo.*
