import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SoundOutput } from '../audio/routing';
import type { KeyboardSize, Naming } from '../music/notes';
import type { Level } from '../practice/grader';
import type { Meter, Subdivision } from '../practice/metronome';
import { safeStorage } from './storage';

type SettingsState = {
  naming: Naming;
  keyboardSize: KeyboardSize;
  showKeyLabels: boolean;
  /** Por dónde suena lo que la app toca: el teclado es lo predeterminado (docs/02-alcance.md). */
  soundOutput: SoundOutput;
  /** Volumen de la laptop, 0–100. */
  laptopVolume: number;
  /** Metrónomo suelto de Herramientas; el volumen y la salida también se usan en la práctica y la calibración. */
  metronome: { bpm: number; meter: Meter; subdivision: Subdivision; volume: number; output: SoundOutput };
  /** Exigencia del modo tiempo: ventanas de docs/modulos/03-practica.md. */
  level: Level;
  /** Compases de conteo antes de empezar, 0–2. */
  countInBars: number;
  /** Latencia calibrada en ms: se resta a cada nota tocada al calificar. */
  latencyMs: number;
  /** Bit lee en voz alta las explicaciones de las lecciones. */
  narration: boolean;
  setNaming: (naming: Naming) => void;
  setKeyboardSize: (size: KeyboardSize) => void;
  setShowKeyLabels: (show: boolean) => void;
  setSoundOutput: (output: SoundOutput) => void;
  setLaptopVolume: (volume: number) => void;
  setMetronome: (changes: Partial<SettingsState['metronome']>) => void;
  setLevel: (level: Level) => void;
  setCountInBars: (bars: number) => void;
  setLatencyMs: (ms: number) => void;
  setNarration: (on: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      naming: 'do-re-mi',
      keyboardSize: 61,
      showKeyLabels: true,
      soundOutput: 'keyboard',
      laptopVolume: 80,
      metronome: { bpm: 80, meter: '4/4', subdivision: 1, volume: 70, output: 'keyboard' },
      level: 'beginner',
      countInBars: 1,
      latencyMs: 0,
      narration: true,
      setNaming: (naming) => set({ naming }),
      setKeyboardSize: (keyboardSize) => set({ keyboardSize }),
      setShowKeyLabels: (showKeyLabels) => set({ showKeyLabels }),
      setSoundOutput: (soundOutput) => set({ soundOutput }),
      setLaptopVolume: (laptopVolume) => set({ laptopVolume }),
      setMetronome: (changes) => set((state) => ({ metronome: { ...state.metronome, ...changes } })),
      setLevel: (level) => set({ level }),
      setCountInBars: (countInBars) => set({ countInBars }),
      setLatencyMs: (latencyMs) => set({ latencyMs }),
      setNarration: (narration) => set({ narration }),
    }),
    {
      name: 'data.ajustes',
      storage: createJSONStorage(() => safeStorage),
      // Los ajustes guardados antes de que existiera un campo del metrónomo toman el valor por defecto.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<SettingsState>;
        return { ...current, ...saved, metronome: { ...current.metronome, ...saved.metronome } };
      },
    },
  ),
);
