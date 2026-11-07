// MP3 a piano (docs/modulos/07-mp3-a-piano.md): subir un audio, escucharlo con Basic Pitch y arreglarlo en tres niveles.
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { toMusicXml } from '../../import/model';
import { saveImported } from '../../import/library';
import { finalTitle, suggestedTitle } from '../../import/title';
import { arrange, type ArrangeLevel, type HeardNote, type SongKind } from '../../mp3/arrange';
import { AUDIO_ACCEPT, MAX_AUDIO_MB, MAX_AUDIO_MINUTES, transcribe, type TranscribeStage } from '../../mp3/transcribe';
import { rootName } from '../../music/chords';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { TitleField } from '../../ui/TitleField';
import { Toggle } from '../../ui/Toggle';

const STAGE_TEXT: Record<TranscribeStage, string> = {
  leyendo: 'Leyendo el audio…',
  'cargando-modelo': 'Preparando el oído de Bit (la primera vez descarga unos MB)…',
  escuchando: 'Bit está escuchando la canción…',
  listo: 'Listo',
};

const LEVEL_TEXT: Record<ArrangeLevel, string> = {
  facil: 'Melodía con la derecha y una nota grave por compás con la izquierda.',
  medio: 'Melodía con la derecha y acordes en bloque con la izquierda.',
  completo: 'Melodía con la derecha y bajo Alberti (acorde en corcheas) con la izquierda.',
};


export function Mp3Tool() {
  const navigate = useNavigate();
  const naming = useSettingsStore((state) => state.naming);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<SongKind>('voz');
  const [level, setLevel] = useState<ArrangeLevel>('facil');
  const [simplify, setSimplify] = useState(true);
  const [bpm, setBpm] = useState<number | null>(null);
  const [heard, setHeard] = useState<{ notes: HeardNote[]; seconds: number; name: string } | null>(null);
  const [progress, setProgress] = useState<{ stage: TranscribeStage; fraction: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');

  const busy = progress !== null && progress.stage !== 'listo';

  // El arreglo se recalcula al cambiar las opciones, sin volver a escuchar el audio
  const result = useMemo(() => {
    if (!heard) return null;
    try {
      return { value: arrange(heard.notes, { title: heard.name, kind, level, simplify, bpm: bpm ?? undefined }), error: null };
    } catch (error) {
      return { value: null, error: error instanceof Error ? error.message : 'No se pudo arreglar la canción.' };
    }
  }, [heard, kind, level, simplify, bpm]);

  const listen = async () => {
    if (!file) return;
    setMessage(null);
    setHeard(null);
    setBpm(null);
    try {
      const output = await transcribe(file, (stage, fraction) => setProgress({ stage, fraction }));
      const name = suggestedTitle(file.name, 'Mi canción');
      setHeard({ ...output, name });
      setTitle(name === 'Mi canción' ? '' : name);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo escuchar el audio.');
      setProgress(null);
    }
  };

  const save = async () => {
    if (!result?.value || !heard) return;
    setSaving(true);
    try {
      const name = finalTitle(title, heard.name);
      const id = await saveImported(toMusicXml({ ...result.value.model, title: name }), 'mp3', name);
      navigate(`/partituras/mias/${id}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se pudo guardar la partitura.');
      setSaving(false);
    }
  };

  const arrangement = result?.value;

  return (
    <div className="space-y-4">
      <Card title="MP3 a piano · experimental">
        <p className="text-texto-2">
          Sube una canción y Bit la convierte en una partitura para piano que puedes practicar. Funciona mejor con canciones de voz clara y pocos
          instrumentos. No es una partitura oficial: puede tener errores, y la puedes corregir en el editor.
        </p>
        <p className="mt-2 text-sm text-texto-2">
          Úsalo solo para tu práctica personal. El audio se procesa en tu computadora y no se sube a internet; los arreglos de canciones con derechos
          no se comparten.
        </p>

        <div className="mt-5 flex flex-wrap items-end gap-4">
          <div>
            <p className="etiqueta mb-1.5">Audio (máx. {MAX_AUDIO_MB} MB, {MAX_AUDIO_MINUTES} min)</p>
            <input
              ref={input}
              type="file"
              accept={AUDIO_ACCEPT}
              className="hidden"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setHeard(null);
                setProgress(null);
                setMessage(null);
              }}
            />
            <Button variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
              {file ? `🎵 ${file.name}` : 'Elegir audio'}
            </Button>
          </div>
          <Toggle
            label="La canción"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'voz', text: 'Tiene voz' },
              { value: 'instrumental', text: 'Instrumental' },
              { value: 'piano', text: 'Piano solo' },
            ]}
          />
          <Button onClick={listen} disabled={!file || busy}>
            {busy ? 'Escuchando…' : heard ? 'Escuchar otra vez' : 'Convertir'}
          </Button>
        </div>

        {kind === 'voz' && (
          <p className="mt-3 text-sm text-tarde">
            Sin el servidor de separación, Bit escucha la mezcla completa: la melodía sale de las notas más agudas y puede confundirse con otros
            instrumentos.
          </p>
        )}

        <div className="mt-4 min-h-8" aria-live="polite">
          {busy && progress && (
            <div className="space-y-2">
              <p className="text-sm">{STAGE_TEXT[progress.stage]}</p>
              {progress.stage === 'escuchando' && (
                <div className="h-2 overflow-hidden rounded-full bg-linea">
                  <div className="h-full bg-gradient-to-r from-primario to-ok transition-all" style={{ width: `${Math.round(progress.fraction * 100)}%` }} />
                </div>
              )}
            </div>
          )}
          {message && <p className="text-error">{message}</p>}
          {result?.error && <p className="text-error">{result.error}</p>}
        </div>
      </Card>

      {heard && arrangement && (
        <Card title="Tu arreglo">
          <div className="flex flex-wrap items-end gap-4">
            {kind !== 'piano' && (
              <Toggle
                label="Nivel"
                value={level}
                onChange={setLevel}
                options={[
                  { value: 'facil', text: 'Básico' },
                  { value: 'medio', text: 'Medio' },
                  { value: 'completo', text: 'Completo' },
                ]}
              />
            )}
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={simplify} onChange={(event) => setSimplify(event.target.checked)} className="accent-primario" />
              Llevar a una tonalidad sencilla
            </label>
            <label className="flex items-center gap-2 text-sm">
              Tempo
              <input
                type="number"
                min={40}
                max={200}
                value={bpm ?? arrangement.bpm}
                onChange={(event) => setBpm(Math.max(40, Math.min(200, Number(event.target.value) || arrangement.bpm)))}
                className="w-20 rounded border border-linea bg-fondo/60 px-2 py-1 font-datos"
              />
              BPM
            </label>
          </div>
          {kind !== 'piano' && <p className="mt-3 text-sm text-texto-2">{LEVEL_TEXT[level]}</p>}
          <dl className="mt-4 grid gap-3 font-datos text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="etiqueta">Duración</dt>
              <dd>
                {Math.floor(heard.seconds / 60)}:{String(Math.round(heard.seconds % 60)).padStart(2, '0')} · {arrangement.bars} compases de {arrangement.beats}/4
              </dd>
            </div>
            <div>
              <dt className="etiqueta">Tempo</dt>
              <dd>{arrangement.bpm} BPM</dd>
            </div>
            <div>
              <dt className="etiqueta">Tonalidad</dt>
              <dd>
                {rootName(arrangement.key.tonic, naming)} {arrangement.key.mode === 'major' ? 'mayor' : 'menor'}
                {arrangement.shift !== 0 ? ` (transportada ${arrangement.shift > 0 ? '+' : ''}${arrangement.shift} semitonos)` : ''}
              </dd>
            </div>
            <div>
              <dt className="etiqueta">{kind === 'piano' ? 'Notas' : 'Notas de la melodía'}</dt>
              <dd>{arrangement.notes}</dd>
            </div>
          </dl>
          {arrangement.chords.length > 0 && (
            <p className="mt-3 break-words font-datos text-sm text-acento">Acordes: {arrangement.chords.slice(0, 24).join(' · ')}{arrangement.chords.length > 24 ? ' …' : ''}</p>
          )}
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <TitleField value={title} placeholder={heard.name} onChange={setTitle} />
            <Button onClick={save} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar en Tus partituras y practicar →'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
