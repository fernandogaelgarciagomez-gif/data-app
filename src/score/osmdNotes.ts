// OpenSheetMusicDisplay guarda la octava con un desfase: octava MusicXML = octava OSMD + 3.
export const OSMD_OCTAVE_OFFSET = 3;

/** Número MIDI de una nota de OSMD a partir de su octava, nota fundamental (Do = 0 … Si = 11) y alteración. */
export function osmdPitchToMidi(osmdOctave: number, fundamental: number, accidentalHalfTones: number): number {
  return (osmdOctave + OSMD_OCTAVE_OFFSET + 1) * 12 + fundamental + accidentalHalfTones;
}
