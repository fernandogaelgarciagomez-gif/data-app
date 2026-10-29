// Eventos internos de la app. Toda entrada (teclado MIDI, ratón, teclado de PC)
// se traduce a estos eventos antes de llegar a la partitura o al motor de práctica.

export type NoteSource = 'midi' | 'mouse' | 'pc-keyboard';

export type NoteEvent = {
  type: 'on' | 'off';
  midi: number; // 0–127
  velocity: number; // 0–127
  t: number; // ms en el reloj de performance.now() (tomado del timeStamp del mensaje MIDI)
  source: NoteSource;
};

export type PedalEvent = {
  type: 'pedal';
  down: boolean;
  t: number;
};

export type InputEvent = NoteEvent | PedalEvent;
