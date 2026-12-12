import { MAX_OWN_SONGS, defaultSpan, spanInfo, type LoadedOwnSong, type OwnSong } from '../../expo/ownSongs';

/** Para quien expone: cuáles de Mis canciones salen en el puesto y qué compases. Se guarda solo en esta computadora. */
export function OwnSongsPicker({ songs, chosen, onChange }: { songs: LoadedOwnSong[]; chosen: OwnSong[]; onChange: (next: OwnSong[]) => void }) {
  if (songs.length === 0) return <p>No tienes canciones en Mis canciones. Agrégalas en Canciones → Mis canciones y aquí eliges cuáles salen.</p>;
  return (
    <div className="space-y-2">
      <p>Elige hasta {MAX_OWN_SONGS}. La visita toca solo la melodía de esos compases. No salen de esta computadora.</p>
      <ul className="max-h-44 space-y-1.5 overflow-y-auto">
        {songs.map((song) => {
          const pick = chosen.find((item) => item.id === song.id);
          const info = pick && spanInfo(song.score, pick, song.entry.tempo);
          const measures = [...new Set(song.score.measures.map((measure) => measure.number))];
          const change = (part: Partial<OwnSong>) => {
            if (!pick) return;
            const next = { ...pick, ...part };
            // «Hasta» nunca queda antes de «Desde»
            if (next.to < next.from) next.to = next.from;
            onChange(chosen.map((item) => (item === pick ? next : item)));
          };
          return (
            <li key={song.id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <label className="flex items-center gap-2 text-texto">
                <input
                  type="checkbox"
                  className="accent-primario"
                  checked={pick !== undefined}
                  disabled={!pick && chosen.length >= MAX_OWN_SONGS}
                  onChange={(event) => onChange(event.target.checked ? [...chosen, { id: song.id, ...defaultSpan(song.score) }] : chosen.filter((item) => item !== pick))}
                />
                {song.entry.titulo}
              </label>
              {pick && info && (
                <>
                  {(['from', 'to'] as const).map((side) => (
                    <label key={side} className="flex items-center gap-1.5">
                      {side === 'from' ? 'Desde el compás' : 'hasta el'}
                      <select className="rounded-md border border-linea bg-superficie-2 px-2 py-1 text-texto" value={pick[side]} onChange={(event) => change({ [side]: Number(event.target.value) })}>
                        {measures.map((number) => (
                          <option key={number} value={number}>
                            {number}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <span className={info.notes === 0 ? 'text-tarde' : ''}>
                    {info.notes === 0 ? 'Ahí no hay melodía que tocar: elige otros compases.' : `${info.notes} notas · unos ${info.seconds} s`}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
