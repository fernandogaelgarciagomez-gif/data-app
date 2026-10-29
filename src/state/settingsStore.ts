import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { KeyboardSize, Naming } from '../music/notes';
import { safeStorage } from './storage';

type SettingsState = {
  naming: Naming;
  keyboardSize: KeyboardSize;
  showKeyLabels: boolean;
  setNaming: (naming: Naming) => void;
  setKeyboardSize: (size: KeyboardSize) => void;
  setShowKeyLabels: (show: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      naming: 'do-re-mi',
      keyboardSize: 61,
      showKeyLabels: true,
      setNaming: (naming) => set({ naming }),
      setKeyboardSize: (keyboardSize) => set({ keyboardSize }),
      setShowKeyLabels: (showKeyLabels) => set({ showKeyLabels }),
    }),
    { name: 'data.ajustes', storage: createJSONStorage(() => safeStorage) },
  ),
);
