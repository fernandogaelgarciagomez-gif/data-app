import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SoundOutput } from '../audio/routing';
import type { KeyboardSize, Naming } from '../music/notes';
import type { Level } from '../practice/grader';
import type { BeatState, Meter, MetronomeSound, SilentBars, Subdivision, Trainer } from '../practice/metronome';
import { safeStorage } from './storage';

type SettingsState = {
  naming: Naming;
  keyboardSize: KeyboardSize;
  showKeyLabels: boolean;
  /** Por dónde suena lo que la app toca: el teclado es lo predeterminado (docs/02-alcance.md). */
  soundOutput: SoundOutput;
  /** Volumen de la laptop, 0–100. */
  laptopVolume: number;
  /**
   * Pestaña Metrónomo. El volumen, la salida y el sonido también se usan en la práctica y la calibración;
   * el patrón de acentos, la subida automática, los compases mudos y el temporizador solo en la pestaña.
   */
  metronome: {
    bpm: number;
    meter: Meter;
    subdivision: Subdivision;
    volume: number;
    output: SoundOutput;
    sound: MetronomeSound;
    /** Acento, normal o silencio por pulso; null = acento en el 1. */
    pattern: BeatState[] | null;
    trainer: Trainer;
    silent: SilentBars;
    /** Minutos del temporizador; 0 = sin temporizador. */
    timerMin: number;
    /** Revisar si cada nota tocada cae a tiempo con el pulso. */
    pulseCheck: boolean;
    /** Contra qué se compara: el pulso o la subdivisión elegida. */
    pulseGrid: 'beat' | 'sub';
  };
  /** Exigencia del modo tiempo: ventanas de docs/modulos/03-practica.md. */
  level: Level;
  /** Compases de conteo antes de empezar, 0–2. */
  countInBars: number;
  /** Latencia calibrada en ms: se resta a cada nota tocada al calificar. */
  latencyMs: number;
  /** Bit lee en voz alta las explicaciones de las lecciones. */
  narration: boolean;
  /** Las lecciones avanzan solas y se manejan con las teclas de los extremos del piano, sin soltar el teclado. */
  autoAdvance: boolean;
  /** Mini Bit en la esquina mientras tocas (lecciones, partituras y tocar libre). */
  miniBit: boolean;
  /** Tamaño del texto de toda la app, en % (docs/15-diseno-visual.md: 100–150). */
  textScale: TextScale;
  /** Partitura con fondo claro, para quien lea mejor así. */
  paperScore: boolean;
  /** Cómo se ve lo que se practica: la partitura o las notas cayendo. */
  practiceView: PracticeView;
  /** Tamaño de lo que se practica (Tamaño − / + del panel): agranda las notas que caen o el dibujo de la partitura. */
  practiceZoom: number;
  /** El panel lateral de la práctica abierto o plegado a una tira. */
  practicePanel: boolean;
  /** Clics cortos al usar botones, pestañas y enlaces (src/audio/ui.ts). */
  uiSounds: boolean;
  /** 'calm' deja quieto el fondo, sin barridos ni bordes que giran, aunque el sistema no pida reducir movimiento. */
  motion: Motion;
  /** Cuánto adorno se dibuja: 'auto' lo baja solo si el equipo va lento (src/ui/effects.ts). */
  effects: Effects;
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
  setAutoAdvance: (on: boolean) => void;
  setMiniBit: (on: boolean) => void;
  setTextScale: (scale: TextScale) => void;
  setPaperScore: (on: boolean) => void;
  setPracticeView: (view: PracticeView) => void;
  setPracticeZoom: (zoom: number) => void;
  setPracticePanel: (open: boolean) => void;
  setMotion: (motion: Motion) => void;
  setEffects: (effects: Effects) => void;
  setUiSounds: (on: boolean) => void;
};

export type TextScale = 100 | 115 | 130 | 150;
export type Motion = 'full' | 'calm';
export type Effects = 'auto' | 'full' | 'light';
export type PracticeView = 'score' | 'cascade';

export const PRACTICE_ZOOM = { min: 0.7, max: 1.6, step: 0.15 } as const;

/** Tamaño de práctica dentro de sus límites, redondeado para que los pasos no acumulen decimales. */
export function clampPracticeZoom(zoom: number): number {
  return Math.round(Math.min(PRACTICE_ZOOM.max, Math.max(PRACTICE_ZOOM.min, zoom)) * 100) / 100;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      naming: 'do-re-mi',
      keyboardSize: 61,
      showKeyLabels: true,
      soundOutput: 'keyboard',
      laptopVolume: 80,
      metronome: {
        bpm: 80,
        meter: '4/4',
        subdivision: 1,
        volume: 70,
        output: 'keyboard',
        sound: 'electronico',
        pattern: null,
        trainer: { on: false, every: 4, step: 5, target: 120 },
        silent: { on: false, play: 2, mute: 2 },
        timerMin: 0,
        pulseCheck: true,
        pulseGrid: 'beat',
      },
      level: 'beginner',
      countInBars: 1,
      latencyMs: 0,
      narration: true,
      autoAdvance: true,
      miniBit: true,
      textScale: 100,
      paperScore: false,
      practiceView: 'score',
      practiceZoom: 1,
      practicePanel: true,
      motion: 'full',
      effects: 'auto',
      uiSounds: true,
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
      setAutoAdvance: (autoAdvance) => set({ autoAdvance }),
      setMiniBit: (miniBit) => set({ miniBit }),
      setTextScale: (textScale) => set({ textScale }),
      setPaperScore: (paperScore) => set({ paperScore }),
      setPracticeView: (practiceView) => set({ practiceView }),
      setPracticeZoom: (zoom) => set({ practiceZoom: clampPracticeZoom(zoom) }),
      setPracticePanel: (practicePanel) => set({ practicePanel }),
      setMotion: (motion) => set({ motion }),
      setEffects: (effects) => set({ effects }),
      setUiSounds: (uiSounds) => set({ uiSounds }),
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

/** Movimiento reducido: lo pide el sistema o se eligió "Tranquilo" en Ajustes → Pantalla. */
export function prefersReducedMotion(): boolean {
  const system = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return system || useSettingsStore.getState().motion === 'calm';
}
