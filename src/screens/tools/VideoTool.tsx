// Video a partitura (docs/modulos/13-video-a-partitura.md): subir un video de notas que caen y convertirlo en partitura.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { saveImported } from '../../import/library';
import { toMusicXml } from '../../import/model';
import { finalTitle, suggestedTitle } from '../../import/title';
import { arrange } from '../../mp3/arrange';
import { rootName } from '../../music/chords';
import { noteName, type Naming } from '../../music/notes';
import { useSettingsStore } from '../../state/settingsStore';
import type { ReviewState } from '../editor/EditorScreen';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { TitleField } from '../../ui/TitleField';
import { Toggle } from '../../ui/Toggle';
import { shiftOctave, type Frame, type Keyboard } from '../../video/cascade';
import { MAX_VIDEO_MB, MAX_VIDEO_MINUTES, VIDEO_ACCEPT, readCascadeVideo, type VideoReading, type VideoStage } from '../../video/read';
import { userMessage } from '../../errors';

const STAGE_TEXT: Record<VideoStage, string> = {
  abriendo: 'Abriendo el video…',
  'buscando-teclado': 'Buscando el teclado…',
  leyendo: 'Leyendo las notas…',
  listo: 'Listo',
};


/** El teclado encontrado, dibujado sobre un cuadro del video, con los Do marcados. */
function KeyboardPreview({ background, keyboard, naming }: { background: Frame; keyboard: Keyboard; naming: Naming }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const height = keyboard.blackBottom - keyboard.top;
  const from = Math.max(0, Math.round(keyboard.top - height * 1.2));
  const to = Math.min(background.height, Math.round(keyboard.blackBottom + height * 0.9));

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const image = new ImageData(new Uint8ClampedArray(background.data), background.width, background.height);
    context.putImageData(image, 0, -from);
    context.font = `bold ${Math.max(10, Math.round(keyboard.whiteWidth * 0.45))}px sans-serif`;
    context.textAlign = 'center';
    for (const key of keyboard.keys) {
      const isC = key.midi % 12 === 0;
      context.fillStyle = key.midi === 60 ? '#ff4fd8' : isC ? '#3fe0ff' : 'rgba(180, 108, 255, 0.8)';
      context.beginPath();
      context.arc(key.x, key.y - from, isC ? 4 : 2.5, 0, Math.PI * 2);
      context.fill();
      if (isC) {
        const label = noteName(key.midi, naming);
        const y = keyboard.top - from - 6;
        context.lineWidth = 3;
        context.strokeStyle = '#120a20';
        context.strokeText(label, key.x, y);
        context.fillText(label, key.x, y);
      }
    }
  }, [background, keyboard, naming, from]);

  return (
    <canvas
      ref={canvas}
      width={background.width}
      height={to - from}
      className="w-full max-w-xl rounded border border-linea"
      role="img"
      aria-label={`Teclado encontrado en el video, de ${noteName(keyboard.keys[0].midi, naming)} a ${noteName(keyboard.keys[keyboard.keys.length - 1].midi, naming)}`}
    />
  );
}

export function VideoTool() {
  const navigate = useNavigate();
  const naming = useSettingsStore((state) => state.naming);
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [reading, setReading] = useState<(VideoReading & { name: string }) | null>(null);
  const [choice, setChoice] = useState(0);
  const [octave, setOctave] = useState(0);
  const [bpm, setBpm] = useState<number | null>(null);
  const [beats, setBeats] = useState<3 | 4 | null>(null);
  const [simplify, setSimplify] = useState(false);
  const [title, setTitle] = useState('');
  const [progress, setProgress] = useState<{ stage: VideoStage; fraction: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const busy = progress !== null && progress.stage !== 'listo';
  const chosen = reading?.keyboards[choice];
  const keyboard = useMemo(() => (chosen ? shiftOctave(chosen.keyboard, octave) : null), [chosen, octave]);

  // La partitura se recalcula al cambiar las opciones, sin volver a leer el video
  const result = useMemo(() => {
    if (!reading || !chosen) return null;
    const notes = chosen.notes.map((note) => ({ ...note, midi: note.midi + 12 * octave }));
    try {
      const value = arrange(notes, { title: reading.name, kind: 'piano', level: 'completo', simplify, bpm: bpm ?? undefined, beats: beats ?? undefined, exact: chosen.byBlocks, fromVideo: true });
      return { value: { ...value, model: { ...value.model, composer: '' } }, error: null };
    } catch {
      return { value: null, error: 'No se vieron notas en ese teclado. Si hay otro teclado, prueba con él.' };
    }
  }, [reading, chosen, octave, simplify, bpm, beats]);

  const read = async () => {
    if (!file) return;
    setMessage(null);
    setReading(null);
    setChoice(0);
    setOctave(0);
    setBpm(null);
    setBeats(null);
    try {
      const output = await readCascadeVideo(file, (stage, fraction) => setProgress({ stage, fraction }));
      const name = suggestedTitle(file.name, 'Mi video');
      setReading({ ...output, name });
      setTitle(name === 'Mi video' ? '' : name);
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo leer el video.'));
      setProgress(null);
    }
  };

  const save = async (then: 'practicar' | 'corregir') => {
    if (!result?.value || !reading) return;
    setSaving(true);
    try {
      const name = finalTitle(title, reading.name);
      const id = await saveImported(toMusicXml({ ...result.value.model, title: name }), 'video', name);
      if (then === 'corregir') {
        const state: ReviewState = { vista: 'cascade' };
        navigate(`/partituras/mias/${id}/editar`, { state });
      } else navigate(`/partituras/mias/${id}`);
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo guardar la partitura.'));
      setSaving(false);
    }
  };

  const score = result?.value;
  const middleC = keyboard?.keys.find((key) => key.midi === 60);

  return (
    <div className="space-y-4">
      <Card title="Video a partitura · experimental">
        <p className="text-texto-2">
          Sube un video de notas que caen sobre un teclado (tipo Synthesia) y Bit lo convierte en una partitura que puedes practicar. La nota sale de la
          tecla donde cae cada bloque, así que da igual si el video dice Do-Re-Mi o C-D-E. Puede tener errores: la puedes corregir ahí mismo, sobre las notas que caen.
        </p>
        <p className="mt-2 text-sm text-texto-2">
          Úsalo solo para tu práctica personal. El video se lee en tu computadora y no se sube a internet. Sube el archivo: los enlaces de YouTube o
          TikTok no funcionan.
        </p>

        <div className="mt-5 flex flex-wrap items-end gap-4">
          <div>
            <p className="etiqueta mb-1.5">
              Video (máx. {MAX_VIDEO_MB} MB, {MAX_VIDEO_MINUTES} min)
            </p>
            <input
              ref={input}
              type="file"
              accept={VIDEO_ACCEPT}
              className="hidden"
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setReading(null);
                setProgress(null);
                setMessage(null);
              }}
            />
            <Button variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
              {file ? `🎬 ${file.name}` : 'Elegir video'}
            </Button>
          </div>
          <Button onClick={read} disabled={!file || busy}>
            {busy ? 'Leyendo…' : reading ? 'Leer otra vez' : 'Leer el video'}
          </Button>
        </div>

        <div className="mt-4 min-h-8" aria-live="polite">
          {busy && progress && (
            <div className="space-y-2">
              <p className="text-sm">{STAGE_TEXT[progress.stage]}</p>
              <div className="h-2 overflow-hidden rounded-full bg-linea">
                <div className="h-full bg-gradient-to-r from-primario to-ok transition-all" style={{ width: `${Math.round(progress.fraction * 100)}%` }} />
              </div>
            </div>
          )}
          {message && <p className="text-error">{message}</p>}
        </div>
      </Card>

      {reading && keyboard && (
        <Card title="Lo que se leyó">
          <KeyboardPreview background={reading.background} keyboard={keyboard} naming={naming} />
          <p className="mt-2 text-sm text-texto-2">
            Revisa que los puntos caigan sobre las teclas del video.{' '}
            {middleC ? (
              <>
                El punto <span className="text-[#ff4fd8]">rosa</span> es el Do central ({noteName(60, naming)}).
              </>
            ) : (
              <>El Do central no se ve en el video.</>
            )}{' '}
            El video no dice en qué octava está: si la melodía te queda muy aguda o muy grave, cámbiala.
          </p>
          <p className="mt-2 text-sm text-texto-2">
            {chosen?.byBlocks
              ? 'Las notas salen de los bloques que caen: cuándo llega cada uno al teclado y cuánto mide.'
              : 'Las notas salen de las teclas que se encienden (no se vieron bloques de color cayendo).'}{' '}
            {chosen?.handsByColor ? 'Las manos salen del color de los bloques.' : 'Las manos se reparten por altura: del Do central hacia arriba, la derecha.'}
          </p>
          {reading.changingBackground && (
            <p className="mt-2 text-sm text-tarde">
              El fondo de este video cambia. Se leyó por partes y puede tener más errores: revisa la partitura antes de practicarla.
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-end gap-4">
            {reading.keyboards.length > 1 && (
              <Toggle
                label="Teclado"
                value={choice}
                onChange={setChoice}
                options={reading.keyboards.map((_, index) => ({ value: index, text: index === 0 ? 'El más probable' : `Otro (${index + 1})` }))}
              />
            )}
            <fieldset className="flex flex-col gap-1.5">
              <legend className="etiqueta mb-1.5">Octava</legend>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => setOctave((value) => value - 1)} disabled={octave <= -3} aria-label="Bajar una octava">
                  −
                </Button>
                <span className="w-24 text-center font-datos text-sm">{octave === 0 ? 'Como se ve' : `${octave > 0 ? '+' : ''}${octave}`}</span>
                <Button variant="secondary" onClick={() => setOctave((value) => value + 1)} disabled={octave >= 3} aria-label="Subir una octava">
                  +
                </Button>
              </div>
            </fieldset>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={simplify} onChange={(event) => setSimplify(event.target.checked)} className="accent-primario" />
              Llevar a una tonalidad sencilla
            </label>
            {score && (
              <label className="flex items-center gap-2 text-sm">
                Tempo
                <input
                  type="number"
                  min={40}
                  max={200}
                  value={bpm ?? score.bpm}
                  onChange={(event) => setBpm(Math.max(40, Math.min(200, Number(event.target.value) || score.bpm)))}
                  className="w-20 rounded border border-linea bg-fondo/60 px-2 py-1 font-datos"
                />
                BPM
              </label>
            )}
            {score && (
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => setBpm(Math.round(score.bpm / 2))} disabled={score.bpm < 80} aria-label="Tempo a la mitad">
                  ½
                </Button>
                <Button variant="secondary" onClick={() => setBpm(Math.round(score.bpm * 2))} disabled={score.bpm > 100} aria-label="Tempo al doble">
                  ×2
                </Button>
              </div>
            )}
            {score && (
              <Toggle
                label="Compás"
                value={beats ?? score.beats}
                onChange={(value) => setBeats(value === 3 ? 3 : 4)}
                options={[
                  { value: 3, text: '3/4' },
                  { value: 4, text: '4/4' },
                ]}
              />
            )}
          </div>

          {result?.error && <p className="mt-4 text-error">{result.error}</p>}
          {score && (
            <>
              <dl className="mt-4 grid gap-3 font-datos text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="etiqueta">Duración</dt>
                  <dd>
                    {Math.floor(reading.seconds / 60)}:{String(Math.round(reading.seconds % 60)).padStart(2, '0')} · {score.bars} compases de {score.beats}/4
                  </dd>
                </div>
                <div>
                  <dt className="etiqueta">Tempo</dt>
                  <dd>{score.bpm} BPM</dd>
                </div>
                <div>
                  <dt className="etiqueta">Tonalidad</dt>
                  <dd>
                    {rootName(score.key.tonic, naming)} {score.key.mode === 'major' ? 'mayor' : 'menor'}
                    {score.shift !== 0 ? ` (transportada ${score.shift > 0 ? '+' : ''}${score.shift} semitonos)` : ''}
                  </dd>
                </div>
                <div>
                  <dt className="etiqueta">Notas</dt>
                  <dd>{score.notes}</dd>
                </div>
              </dl>
              <div className="mt-5 flex flex-wrap items-end gap-3">
                <TitleField value={title} placeholder={reading.name} onChange={setTitle} />
                <Button onClick={() => void save('practicar')} disabled={saving}>
                  {saving ? 'Guardando…' : 'Guardar en Mis canciones y practicar →'}
                </Button>
                <Button variant="secondary" onClick={() => void save('corregir')} disabled={saving}>
                  Guardar y corregir en notas que caen
                </Button>
              </div>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
