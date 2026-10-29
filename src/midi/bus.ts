import type { NoteEvent, PedalEvent } from './types';

// Bus de eventos de notas: un solo lugar por donde pasan las notas de todas las fuentes.

type BusEvents = {
  noteOn: NoteEvent;
  noteOff: NoteEvent;
  pedal: PedalEvent;
};

type Listener<T> = (event: T) => void;

export function createBus() {
  const listeners: { [K in keyof BusEvents]: Set<Listener<BusEvents[K]>> } = {
    noteOn: new Set(),
    noteOff: new Set(),
    pedal: new Set(),
  };

  return {
    on<K extends keyof BusEvents>(name: K, listener: Listener<BusEvents[K]>): () => void {
      listeners[name].add(listener);
      return () => listeners[name].delete(listener);
    },
    emit<K extends keyof BusEvents>(name: K, event: BusEvents[K]): void {
      for (const listener of listeners[name]) listener(event);
    },
  };
}

export const midiBus = createBus();

export function emitNote(event: NoteEvent): void {
  midiBus.emit(event.type === 'on' ? 'noteOn' : 'noteOff', event);
}
