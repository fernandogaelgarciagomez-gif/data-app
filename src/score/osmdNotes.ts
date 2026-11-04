// OpenSheetMusicDisplay guarda la octava con un desfase: octava MusicXML = octava OSMD + 3.
export const OSMD_OCTAVE_OFFSET = 3;

type TiedNote = { NoteTie?: { StartNote: unknown } };

/** La nota sigue sonando por una ligadura de valor: no se vuelve a tocar, solo cuenta la primera de la ligadura. */
export function continuesTie(note: TiedNote): boolean {
  return note.NoteTie !== undefined && note.NoteTie.StartNote !== note;
}

/** Número MIDI de una nota de OSMD a partir de su octava, nota fundamental (Do = 0 … Si = 11) y alteración. */
export function osmdPitchToMidi(osmdOctave: number, fundamental: number, accidentalHalfTones: number): number {
  return (osmdOctave + OSMD_OCTAVE_OFFSET + 1) * 12 + fundamental + accidentalHalfTones;
}
