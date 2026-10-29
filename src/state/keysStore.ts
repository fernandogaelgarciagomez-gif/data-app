import { create } from 'zustand';
import { midiBus } from '../midi/bus';
import type { NoteEvent, NoteSource } from '../midi/types';
import { useMidiStore } from './midiStore';

export type ActiveNote = { velocity: number; source: NoteSource; t: number };

const HISTORY_SIZE = 12;

type KeysState = {
  active: Record<number, ActiveNote>;
  last: NoteEvent | null;
  history: NoteEvent[];
  /** Tiempo entre el evento de entrada y el momento en que la app lo procesó, en ms. */
  deliveryMs: number | null;
  pedal: boolean;
  pcOctave: number;
};

export const useKeysStore = create<KeysState>(() => ({
  active: {},
  last: null,
  history: [],
  deliveryMs: null,
  pedal: false,
  pcOctave: 4,
}));

let connected = false;

/** Conecta el estado de las teclas al bus. Se llama una vez al iniciar la app. */
export function connectKeysToBus(): void {
  if (connected) return;
  connected = true;

  midiBus.on('noteOn', (event) => {
    const deliveryMs = performance.now() - event.t;
    useKeysStore.setState((state) => ({
      active: { ...state.active, [event.midi]: { velocity: event.velocity, source: event.source, t: event.t } },
      last: event,
      history: [event, ...state.history].slice(0, HISTORY_SIZE),
      deliveryMs,
    }));
  });

  midiBus.on('noteOff', (event) => {
    useKeysStore.setState((state) => {
      if (!(event.midi in state.active)) return state;
      const active = { ...state.active };
      delete active[event.midi];
      return { active };
    });
  });

  midiBus.on('pedal', (event) => useKeysStore.setState({ pedal: event.down }));

  // Si el teclado se desconecta con teclas presionadas, se sueltan para que no queden "pegadas".
  useMidiStore.subscribe((state, previous) => {
    if (previous.status === 'connected' && state.status !== 'connected') releaseSource('midi');
  });
}

export function releaseSource(source: NoteSource): void {
  useKeysStore.setState((state) => ({
    active: Object.fromEntries(Object.entries(state.active).filter(([, note]) => note.source !== source)),
    pedal: source === 'midi' ? false : state.pedal,
  }));
}
