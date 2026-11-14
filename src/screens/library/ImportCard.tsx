import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ACCEPTED, deleteImported, importFile, listImported, MAX_FILE_MB } from '../../import/library';
import { omrAvailable } from '../../import/omr';
import type { ImportedScore } from '../../progress/db';
import { toastError, useProgressStore } from '../../progress/progress';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { userMessage } from '../../errors';

const ORIGIN = { musicxml: 'MusicXML', midi: 'MIDI', pdf: 'PDF', mp3: 'MP3 a piano', video: 'Video', composicion: 'Composición' } as const;

/** "Tus partituras": importar MusicXML, MIDI o PDF, la lista de lo importado y "Mis composiciones". */
export function ImportCard() {
  const profileId = useProgressStore((state) => state.profileId);
  const navigate = useNavigate();
  const [scores, setScores] = useState<ImportedScore[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    if (profileId !== null) listImported().then(setScores, () => setScores([]));
  }, [profileId]);
  useEffect(refresh, [refresh]);

  const imported = scores.filter((score) => score.origen !== 'composicion');
  const compositions = scores.filter((score) => score.origen === 'composicion');
  const remove = (id: number) =>
    void deleteImported(id).then(() => {
      setConfirmDelete(null);
      refresh();
    }, toastError('No se pudo borrar la partitura.'));

  const handle = async (file: File) => {
    setMessage(null);
    if (/\.pdf$/i.test(file.name)) {
      navigate('/partituras/importar-pdf', { state: { file } });
      return;
    }
    setBusy(true);
    try {
      const id = await importFile(file);
      navigate(`/partituras/mias/${id}`);
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo importar el archivo.'));
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void handle(file);
  };

  return (
    <Card title="Tus partituras">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`flex flex-col items-center gap-3 rounded-md border-2 border-dashed p-6 text-center transition ${
          dragging ? 'border-acento bg-acento/10' : 'border-linea'
        }`}
      >
        <p className="font-titulo text-lg">Arrastra aquí una partitura</p>
        <p className="text-sm text-texto-2">
          MusicXML (.musicxml, .xml, .mxl) o MIDI (.mid){omrAvailable() ? ', o un PDF' : ''}. Máximo {MAX_FILE_MB} MB.
        </p>
        <Button variant="secondary" onClick={() => input.current?.click()} disabled={busy}>
          {busy ? 'Importando…' : 'Elegir archivo'}
        </Button>
        <input
          ref={input}
          type="file"
          accept={omrAvailable() ? `${ACCEPTED},.pdf` : ACCEPTED}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handle(file);
            event.target.value = '';
          }}
        />
        {message && <p className="text-sm text-tarde">{message}</p>}
      </div>
      <p className="mt-2 text-sm text-texto-2">Las partituras que importas se guardan solo en tu computadora. Úsalas para tu práctica personal.</p>

      {imported.length > 0 && (
        <ScoreList scores={imported} confirmDelete={confirmDelete} onAskDelete={setConfirmDelete} onDelete={remove} />
      )}

      <div className="mt-6 border-t border-linea/60 pt-4">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="etiqueta">Mis composiciones</h3>
          <Link to="/herramientas?vista=componer" className="ml-auto text-sm text-primario hover:underline">
            ● Componer algo nuevo
          </Link>
        </div>
        {compositions.length > 0 ? (
          <ScoreList scores={compositions} confirmDelete={confirmDelete} onAskDelete={setConfirmDelete} onDelete={remove} />
        ) : (
          <p className="mt-2 text-sm text-texto-2">Lo que grabes en Herramientas → Componer aparece aquí.</p>
        )}
      </div>
    </Card>
  );
}

type ScoreListProps = {
  scores: ImportedScore[];
  confirmDelete: number | null;
  onAskDelete: (id: number) => void;
  onDelete: (id: number) => void;
};

function ScoreList({ scores, confirmDelete, onAskDelete, onDelete }: ScoreListProps) {
  return (
    <ul className="mt-4 divide-y divide-linea/60">
      {scores.map((score) => (
        <li key={score.id} className="flex flex-wrap items-center gap-3 py-2">
          <Link to={`/partituras/mias/${score.id}`} className="font-titulo hover:text-primario">
            {score.titulo}
          </Link>
          <span className="font-datos text-sm text-texto-2">
            {ORIGIN[score.origen]} · {new Date(score.fecha).toLocaleDateString('es-MX')}
            {score.editada ? ' · corregida' : ''}
          </span>
          <div className="ml-auto flex gap-2">
            <Link to={`/partituras/mias/${score.id}/editar`} className="text-sm text-texto-2 hover:text-primario">
              {score.origen === 'composicion' ? 'Editar' : 'Corregir'}
            </Link>
            {confirmDelete === score.id ? (
              <button type="button" className="text-sm text-error hover:underline" onClick={() => onDelete(score.id!)}>
                ¿Borrar? Sí
              </button>
            ) : (
              <button type="button" className="text-sm text-texto-2 hover:text-error" onClick={() => onAskDelete(score.id!)}>
                Borrar
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
