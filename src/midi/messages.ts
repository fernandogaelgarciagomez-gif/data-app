import type { InputEvent } from './types';

// En el PSR-E383 las teclas salen por el canal 1; el acompañamiento automático
// sale por otros canales (9 y 10 confirmados) y no debe calificarse.
export const STUDENT_CHANNEL = 1;
/** Canal de batería (GM/XG): por ahí la app manda el clic del metrónomo al teclado. */
export const DRUM_CHANNEL = 10;

/** Canal 1–16 de un mensaje de canal, o null si es un mensaje de sistema (0xF0–0xFF). */
export function channelOf(data: ArrayLike<number>): number | null {
  const status = data[0];
  if (status === undefined || status < 0x80 || status >= 0xf0) return null;
  return (status & 0x0f) + 1;
}

/**
 * Traduce un mensaje MIDI crudo a un evento interno.
 * Devuelve null para todo lo que no sea del alumno: otros canales, active sensing (0xFE),
 * controladores distintos del pedal, etc.
 */
export function parseMidiMessage(
  data: ArrayLike<number>,
  t: number,
  studentChannel = STUDENT_CHANNEL,
): InputEvent | null {
  const channel = channelOf(data);
  if (channel === null || channel !== studentChannel) return null;

  const kind = data[0] & 0xf0;
  const note = data[1] ?? 0;
  const value = data[2] ?? 0;

  switch (kind) {
    case 0x90:
      // El PSR-E383 manda "nota apagada" como 0x90 con velocidad 0.
      return value > 0
        ? { type: 'on', midi: note, velocity: value, t, source: 'midi' }
        : { type: 'off', midi: note, velocity: 0, t, source: 'midi' };
    case 0x80:
      return { type: 'off', midi: note, velocity: value, t, source: 'midi' };
    case 0xb0:
      return note === 64 ? { type: 'pedal', down: value >= 64, t } : null;
    default:
      return null;
  }
}
