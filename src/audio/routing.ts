import type { NoteSource } from '../midi/types';

export type SoundOutput = 'keyboard' | 'laptop' | 'both';

/**
 * Decide por dónde suena una nota.
 * - Lo que tocas en el teclado MIDI ya suena en el teclado; solo se agrega la laptop si la pediste.
 * - Lo que tocas con ratón o teclado de PC suena por la salida elegida. Si elegiste el teclado
 *   pero no está conectado, suena por la laptop para que siempre escuches algo.
 */
export function soundTargets(
  source: NoteSource,
  output: SoundOutput,
  midiOutAvailable: boolean,
): { keyboard: boolean; laptop: boolean } {
  const wantsLaptop = output === 'laptop' || output === 'both';
  if (source === 'midi') return { keyboard: false, laptop: wantsLaptop };

  const keyboard = output !== 'laptop' && midiOutAvailable;
  return { keyboard, laptop: wantsLaptop || !keyboard };
}
