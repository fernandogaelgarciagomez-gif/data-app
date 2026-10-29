// Cuando la app manda una nota al teclado, algunos teclados la regresan por USB.
// Ese "eco" no debe contarse como una nota tocada por el alumno.

export const ECHO_WINDOW_MS = 40;

export function createEchoFilter(windowMs = ECHO_WINDOW_MS) {
  const sent = new Map<string, number>();
  const key = (midi: number, on: boolean) => `${on ? 'on' : 'off'}:${midi}`;

  return {
    /** Registra una nota que la app acaba de mandar al teclado. */
    remember(midi: number, on: boolean, t: number): void {
      sent.set(key(midi, on), t);
    },
    /** true si el mensaje que llegó es el eco de algo que mandamos hace menos de `windowMs`. */
    isEcho(midi: number, on: boolean, t: number): boolean {
      const k = key(midi, on);
      const at = sent.get(k);
      if (at === undefined || t - at > windowMs || t < at) return false;
      sent.delete(k);
      return true;
    },
  };
}
