import { midiBus } from '../midi/bus';
import { hasMidiOutput, sendNoteToKeyboard } from '../midi/connection';
import type { NoteEvent } from '../midi/types';
import { useSettingsStore } from '../state/settingsStore';
import { pianoNoteOff, pianoNoteOn, setLaptopVolume, unlockAudio } from './piano';
import { soundTargets } from './routing';

/** Toca una nota por la salida elegida, sin pasar por el bus (para ejemplos y "Probar sonido"). */
export function playNote(midi: number, velocity: number, on: boolean, source: NoteEvent['source'] = 'mouse'): void {
  const targets = soundTargets(source, useSettingsStore.getState().soundOutput, hasMidiOutput());
  if (targets.keyboard) sendNoteToKeyboard(midi, velocity, on);
  if (targets.laptop) {
    if (on) pianoNoteOn(midi, velocity);
    else pianoNoteOff(midi);
  }
}

/** Conecta el bus de notas con el sonido. Devuelve la función para desconectarlo. */
export function startSoundRouting(): () => void {
  const offOn = midiBus.on('noteOn', (event) => playNote(event.midi, event.velocity, true, event.source));
  const offOff = midiBus.on('noteOff', (event) => playNote(event.midi, 0, false, event.source));

  setLaptopVolume(useSettingsStore.getState().laptopVolume);
  const offVolume = useSettingsStore.subscribe((state, previous) => {
    if (state.laptopVolume !== previous.laptopVolume) setLaptopVolume(state.laptopVolume);
  });

  // El audio del navegador se desbloquea con un clic o una tecla; si se vuelve a pausar, el siguiente lo recupera
  const unlock = () => void unlockAudio();
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  return () => {
    offOn();
    offOff();
    offVolume();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
}
