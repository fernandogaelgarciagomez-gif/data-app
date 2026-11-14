import { useEffect, useState } from 'react';
import { getImported } from '../../import/library';
import { unitLabel } from '../../lessons/content';
import { useProgressStore } from '../../progress/progress';
import { loadLibrary, type ScoreEntry } from '../../score/library';

const ORIGIN_TEXT = { musicxml: 'MusicXML', midi: 'MIDI', pdf: 'PDF', mp3: 'MP3 a piano', video: 'un video', composicion: '' } as const;

export type LoadedScore = {
  /** undefined mientras carga; null si no existe. */
  entry: ScoreEntry | null | undefined;
  subtitle: string;
  /** La partitura es una composición del alumno (para el logro Compositor al exportar). */
  composition: boolean;
};

/** Partitura incluida (por su id) o importada por el alumno (por el número de su biblioteca). */
export function useScoreEntry(id: string, imported: boolean): LoadedScore {
  const profileId = useProgressStore((state) => state.profileId);
  const [loaded, setLoaded] = useState<LoadedScore>({ entry: undefined, subtitle: '', composition: false });

  useEffect(() => {
    setLoaded({ entry: undefined, subtitle: '', composition: false });
    const missing = () => setLoaded({ entry: null, subtitle: '', composition: false });
    if (imported) {
      if (profileId === null) return;
      getImported(Number(id)).then((score) => {
        if (!score) return missing();
        const composition = score.origen === 'composicion';
        const origin = composition ? 'Tu composición' : `Importada de ${ORIGIN_TEXT[score.origen]}`;
        setLoaded({
          entry: { id: `mia-${score.id}`, archivo: '', titulo: score.titulo, compositor: score.autor, unidad: 0, tipo: 'ejercicio', tempo: score.tempo, xml: score.musicxml },
          subtitle: `${origin}${score.autor ? ` · ${score.autor}` : ''}${score.editada ? ' · corregida' : ''} · ${score.tempo} BPM`,
          composition,
        });
      }, missing);
      return;
    }
    loadLibrary().then((entries) => {
      const found = entries.find((item) => item.id === id);
      if (!found) return missing();
      setLoaded({
        entry: found,
        subtitle: `${found.compositor === 'Data' ? 'Ejercicio original de Data Piano' : found.compositor} · ${unitLabel(found.unidad)} · ${found.tempo} BPM`,
        composition: false,
      });
    }, missing);
  }, [id, imported, profileId]);

  return loaded;
}
