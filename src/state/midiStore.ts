import { create } from 'zustand';

export type MidiStatus =
  | 'idle' // todavía no se pide acceso
  | 'unsupported' // el navegador no tiene Web MIDI
  | 'requesting'
  | 'denied'
  | 'error'
  | 'no-device'
  | 'connected';

export type MidiPort = { id: string; name: string };

type MidiState = {
  status: MidiStatus;
  inputs: MidiPort[];
  inputId: string | null;
  outputId: string | null;
  /** Mensajes recibidos por canal 1–16. Sirve para ver por dónde llega el acompañamiento. */
  channelCounts: Record<number, number>;
};

export const useMidiStore = create<MidiState>(() => ({
  status: 'idle',
  inputs: [],
  inputId: null,
  outputId: null,
  channelCounts: {},
}));

export function resetChannelCounts(): void {
  useMidiStore.setState({ channelCounts: {} });
}
