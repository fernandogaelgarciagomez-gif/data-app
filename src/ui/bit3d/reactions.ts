// Reacciones de Bit (docs/modulos/11-mascota-y-narracion.md): las pantallas avisan aquí lo que pasó
// y cada Bit que esté en pantalla reacciona. Sin three.js, para no cargarlo desde las pantallas.

/**
 * good: acertaste una nota o una respuesta · miss: fallaste (nunca regaña: solo antena ámbar y cabeza de lado) ·
 * celebrate: 3 estrellas · cheer: ánimo con el pulgar arriba · upgrade: estrena la mejora de una unidad.
 */
export type BitReaction = 'good' | 'miss' | 'celebrate' | 'cheer' | 'upgrade';

const reactionListeners = new Set<(reaction: BitReaction) => void>();
const talkListeners = new Set<(talking: boolean) => void>();
let talking = false;

export function bitReact(reaction: BitReaction): void {
  for (const listener of reactionListeners) listener(reaction);
}

export function onBitReaction(listener: (reaction: BitReaction) => void): () => void {
  reactionListeners.add(listener);
  return () => void reactionListeners.delete(listener);
}

/** La voz de Bit empezó o terminó de hablar (src/audio/narration.ts). */
export function setBitTalking(on: boolean): void {
  if (on === talking) return;
  talking = on;
  for (const listener of talkListeners) listener(on);
}

/** Avisa enseguida si ya estaba hablando y después cada cambio. */
export function onBitTalking(listener: (talking: boolean) => void): () => void {
  talkListeners.add(listener);
  listener(talking);
  return () => void talkListeners.delete(listener);
}
