import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ACCEPTED, deleteImported, importFile, listImported, MAX_FILE_MB } from '../../import/library';
import { omrAvailable } from '../../import/omr';
import type { ImportedScore } from '../../progress/db';
import { useProgressStore } from '../../progress/progress';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';

const ORIGIN = { musicxml: 'MusicXML', midi: 'MIDI', pdf: 'PDF', mp3: 'MP3 a piano' } as const;

/** "Tus partituras": importar MusicXML, MIDI o PDF y la lista de lo importado. */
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
      setMessage(error instanceof Error ? error.message : 'No se pudo importar el archivo.');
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
      <p className="mt-2 text-xs text-texto-2">Las partituras que importas se guardan solo en tu computadora. Úsalas para tu práctica personal.</p>

      {scores.length > 0 && (
        <ul className="mt-4 divide-y divide-linea/60">
          {scores.map((score) => (
            <li key={score.id} className="flex flex-wrap items-center gap-3 py-2">
              <Link to={`/partituras/mias/${score.id}`} className="font-titulo hover:text-primario">
                {score.titulo}
              </Link>
              <span className="font-datos text-xs text-texto-2">
                {ORIGIN[score.origen]} · {new Date(score.fecha).toLocaleDateString('es-MX')}
                {score.editada ? ' · corregida' : ''}
              </span>
              <div className="ml-auto flex gap-2">
                <Link to={`/partituras/mias/${score.id}/editar`} className="text-sm text-texto-2 hover:text-primario">
                  Corregir
                </Link>
                {confirmDelete === score.id ? (
                  <button
                    type="button"
                    className="text-sm text-error hover:underline"
                    onClick={() =>
                      void deleteImported(score.id!).then(() => {
                        setConfirmDelete(null);
                        refresh();
                      })
                    }
                  >
                    ¿Borrar? Sí
                  </button>
                ) : (
                  <button type="button" className="text-sm text-texto-2 hover:text-error" onClick={() => setConfirmDelete(score.id!)}>
                    Borrar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
