# Módulo 1 · Conexión del teclado (MIDI)

## Objetivo
Recibir cada tecla del PSR-E383 (o cualquier teclado USB-MIDI) con precisión de milisegundos, y poder mandarle notas e instrucciones.

## Datos del PSR-E383 relevantes
- 61 teclas sensibles a la fuerza (Do2–Do7, MIDI 36–96 sin transposición).
- Puerto USB TO HOST, clase USB-MIDI estándar (sin drivers).
- Botones de transposición y octava: cambian las notas que manda. **La app debe detectar si el teclado está transpuesto** (prueba: "toca el Do central" y comparar).
- Recibe Program Change para cambiar de instrumento (lista XGlite/GM).
- Canal MIDI: **1** para lo que se toca en las teclas (confirmado, ver "Prueba de conexión").
- Sin transposición, el Do central llega como **60** (Do4) (confirmado).
- **Sí manda el acompañamiento automático por USB**, en otros canales (9 y 10 confirmados para el ritmo). La app debe filtrar por canal para no calificarlo como notas del alumno.
- Con el acompañamiento encendido, las teclas de la zona de acordes (mano izquierda) **también salen por el canal 1**, así que la mano izquierda se puede calificar igual.
- **[PENDIENTE]** Confirmar en qué canales llegan el bajo y los acordes que genera el acompañamiento.

## Prueba de conexión (2026-10-28)
Laptop de Fer con Windows 11, Chrome, cable USB A-B. Página de prueba con Web MIDI.

| Qué | Resultado |
|---|---|
| Windows | Lo detecta como "Digital Keyboard" (USB VID 0499 = Yamaha). La parte MIDI usa el driver de Microsoft (`USBMidi2`, Windows MIDI Services) y funciona. La parte de audio USB marca error (código 10) sin el driver de Yamaha; Data Piano no la necesita |
| Puertos en Chrome | Una entrada y una salida, las dos llamadas **"Digital Keyboard"**, estado `connected` |
| Fabricante reportado | **"Microsoft Corporation"**, no "Yamaha" (lo pone el driver de Windows). No usar `manufacturer` para identificar el teclado |
| Canal | 1 en todas las notas |
| Soltar una tecla | Llega como `0x90` con velocidad 0; nunca se vio `0x80` |
| Fuerza | Varía entre 30 y 124 según qué tan fuerte se toca |
| Notas casi simultáneas | Llegaron todas, con 1–5 ms de separación |
| Rango observado | MIDI 36–93 (Do2 a La6), dentro de 36–96 |
| Do central | Llega como 60 (Do4): el teclado no estaba transpuesto |
| Mano izquierda con acompañamiento | Los acordes tocados (Do2–Sol♯3) llegan por el canal 1, igual que la mano derecha |
| Pedal (CC64) | No se vio ningún mensaje; Fer no tiene pedal |
| Otros mensajes | Active sensing (`0xFE`): se filtra |
| Acompañamiento automático | **Sí sale por USB.** Con un ritmo encendido llegaron notas por el **canal 10** (batería: 31, 33, 42) y el **canal 9** (percusión: 54), cada ~254 ms, con su nota apagada en el mismo milisegundo. En una segunda prueba solo aparecieron los canales 1, 9 y 10, pero solo sonaba la batería: el ACMP (bajo y acordes automáticos) estaba apagado. Falta probar con ACMP encendido |
| Navegadores | Funciona en Chrome y en **Brave** (los dos usan Chromium) |

## Flujo
1. `navigator.requestMIDIAccess({ sysex: false })`.
2. Listar entradas; elegir automáticamente la que contenga "Yamaha" o "Digital Keyboard" en el **nombre**, o la última usada. En Windows 11 el nombre es solo "Digital Keyboard".
3. Escuchar `statechange` para conexión/desconexión en caliente.
4. Filtrar por canal: solo el **canal 1** cuenta como notas del alumno. Los demás (acompañamiento automático, como el 9 y el 10) se ignoran en la calificación.
5. Traducir mensajes a eventos internos:
   - `0x90` con velocidad > 0 → `notaOn`
   - `0x80` o `0x90` con velocidad 0 → `notaOff`
   - `0xB0` controlador 64 → `pedal`
6. Publicar en un bus de eventos (`midiBus.emit('noteOn', {...})`). Código en `src/midi/`: `messages.ts` (traducción de mensajes, con pruebas), `connection.ts` (acceso y conexión en caliente), `bus.ts`, `pcKeyboard.ts`.

```ts
// src/midi/types.ts
type NoteEvent = {
  type: 'on' | 'off';
  midi: number;     // 0–127
  velocity: number; // 0–127
  t: number;        // performance.now() en ms (del timeStamp del evento)
  source: 'midi' | 'mouse' | 'pc-keyboard';
};
```

## Salida MIDI
- Tocar notas por las bocinas del teclado (metrónomo, mano que acompaña, ejemplos).
- Program Change al iniciar una lección (piano acústico = programa 0).
- Opción: "Sonido por el teclado" (**por defecto**) / "Por la laptop" / "Ambos".
- Cable: USB A-B (Fer ya lo tiene; primera prueba de conexión hecha el 2026-10-28).
- Pedal de sustain: Fer no tiene; la app no lo requiere. Si se conecta uno, se respeta CC64.
- Al tocar notas por salida MIDI, **la app debe ignorar el eco** si el teclado las regresa (filtro por tiempo y nota).
- **Hecho (semana 2):** `src/audio/output.ts` y `src/audio/routing.ts`. Lo que tocas en el teclado no se repite en sus bocinas (ya suena solo); lo del ratón y el teclado de PC suena por la salida elegida, y si eligiste el teclado pero no está conectado, por la laptop. Filtro de eco de 40 ms en `src/midi/echo.ts`. Program Change todavía no se manda. **Probado con el PSR-E383 el 2026-10-31.**
- **Hecho (semana 4):** el clic del metrónomo sale por el **canal 10** (batería) con las notas 34 y 33 (desde el 2026-10-31, cada sonido del metrónomo usa sus propias notas de batería), agendado con la marca de tiempo de `MIDIOutput.send(data, timestamp)` (`sendDrumToKeyboard` en `src/midi/connection.ts`). La entrada solo califica el canal 1, así que si el teclado regresa esas notas no se confunden con las del alumno.

## Sin teclado físico
- Ratón: clic en el teclado virtual.
- Teclado de computadora: fila A S D F G H J K = Do a Do; W E T Y U = teclas negras; Z/X = bajar/subir octava.
- Se marca la fuente para no mezclar estadísticas.

## Pantalla de prueba
Tocas cualquier tecla: se ilumina en el teclado virtual con su nombre en español (Do4, Fa♯3), la fuerza en una barra y un indicador "conectado".

**Hecho (semana 1):** pestaña "Mi teclado" con pestañas internas: Estado (mensajes de la tabla de abajo), Última nota (nombre, fuerza, nota MIDI, retraso de entrega y fuente), Canales (conteo de mensajes por canal, útil para la prueba con ACMP), Historial y Latencia (calibración, desde la semana 4). El acceso MIDI se pide en esta pantalla; al abrir la app solo se conecta si ya había permiso.

## Errores y mensajes
| Situación | Mensaje |
|---|---|
| Navegador sin Web MIDI | "Tu navegador no puede leer teclados. Usa Chrome o Edge." |
| Permiso denegado | "Necesitamos permiso para leer tu teclado." + botón reintentar |
| Ningún dispositivo | "Conecta tu teclado por USB y enciéndelo." + ilustración del puerto |
| Desconexión durante práctica | "Se desconectó tu teclado. Revisa el cable USB y que esté encendido." El aviso se quita solo cuando el teclado vuelve. En modo tiempo la pasada se detiene sin calificarse; en modo espera la partitura se queda donde iba (2026-11-10, `src/ui/KeyboardLostBanner.tsx`). *Probado con el teclado simulado y, el 2026-12-07, con el PSR-E383.* |

## Criterios de aceptación
Con el PSR-E383 todo funciona (prueba del 2026-10-31); faltan las mediciones en números.
- [ ] Detecta el PSR-E383 en menos de 2 s tras conectarlo.
- [ ] 100 notas rápidas seguidas sin perder eventos.
- [ ] Desconectar y reconectar sin recargar la página.
