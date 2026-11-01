import * as Tone from 'tone';
import { useSettingsStore } from '../state/settingsStore';

// Sonidos de la interfaz (docs/15-diseno-visual.md): clics cortos y sintéticos, muy bajos, solo por la laptop
// (pasan por el volumen de la laptop). Se apagan en Ajustes → Sonido.
export type UiSound = 'tick' | 'confirm';

const SOUNDS: Record<UiSound, { freqs: number[]; gap: number; level: number }> = {
  tick: { freqs: [1760], gap: 0, level: 0.035 },
  confirm: { freqs: [1320, 1980], gap: 0.06, level: 0.045 },
};

const LENGTH = 0.07;

export function playUiSound(kind: UiSound): void {
  if (!useSettingsStore.getState().uiSounds) return;
  const context = Tone.getContext();
  // Antes del primer gesto el navegador no deja sonar nada: ese primer clic queda callado
  if (context.state !== 'running') return;
  const raw = context.rawContext as unknown as AudioContext;
  const { freqs, gap, level } = SOUNDS[kind];
  freqs.forEach((freq, i) => {
    const start = raw.currentTime + 0.005 + i * gap;
    const oscillator = raw.createOscillator();
    const gain = raw.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + LENGTH);
    oscillator.connect(gain);
    Tone.connect(gain, Tone.getDestination());
    oscillator.start(start);
    oscillator.stop(start + LENGTH + 0.01);
    oscillator.onended = () => gain.disconnect();
  });
}

/** Qué sonido toca un clic en `target`, o null si no fue en un botón o enlace, o si está callado o deshabilitado. */
export function uiSoundFor(target: EventTarget | null): UiSound | null {
  const control = target instanceof Element ? target.closest('button, a[href]') : null;
  if (!control || control.closest('[data-sonido="no"]') || (control instanceof HTMLButtonElement && control.disabled)) return null;
  return control.closest('[data-sonido="confirmar"]') ? 'confirm' : 'tick';
}

/**
 * Un solo escucha para toda la app: botones, enlaces y pestañas suenan al darles clic.
 * `data-sonido="confirmar"` (botón principal) usa el sonido de confirmar; `data-sonido="no"` lo calla.
 */
export function startUiSounds(): () => void {
  const onClick = (event: MouseEvent) => {
    const kind = uiSoundFor(event.target);
    if (kind) playUiSound(kind);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
