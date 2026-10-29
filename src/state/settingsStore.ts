import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SoundOutput } from '../audio/routing';
import type { KeyboardSize, Naming } from '../music/notes';
import { safeStorage } from './storage';

type SettingsState = {
  naming: Naming;
  keyboardSize: KeyboardSize;
  showKeyLabels: boolean;
  /** Por dónde suena lo que la app toca: el teclado es lo predeterminado (docs/02-alcance.md). */
  soundOutput: SoundOutput;
  /** Volumen de la laptop, 0–100. */
  laptopVolume: number;
  setNaming: (naming: Naming) => void;
  setKeyboardSize: (size: KeyboardSize) => void;
  setShowKeyLabels: (show: boolean) => void;
  setSoundOutput: (output: SoundOutput) => void;
  setLaptopVolume: (volume: number) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      naming: 'do-re-mi',
      keyboardSize: 61,
      showKeyLabels: true,
      soundOutput: 'keyboard',
      laptopVolume: 80,
      setNaming: (naming) => set({ naming }),
      setKeyboardSize: (keyboardSize) => set({ keyboardSize }),
      setShowKeyLabels: (showKeyLabels) => set({ showKeyLabels }),
      setSoundOutput: (soundOutput) => set({ soundOutput }),
      setLaptopVolume: (laptopVolume) => set({ laptopVolume }),
    }),
    { name: 'data.ajustes', storage: createJSONStorage(() => safeStorage) },
  ),
);
