import { useEffect, useMemo, useRef, useState } from 'react';
import { FitBox } from '../../ui/FitBox';
import { Link, useLocation, useNavigate } from 'react-router';
import { saveImported } from '../../import/library';
import { MAX_PAGES, omrAvailable, omrHealth, omrResult, omrStatus, parsePages, submitPdf } from '../../import/omr';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import type { ReviewState } from './EditorScreen';
import { UserError, userMessage } from '../../errors';

const POLL_MS = 2000;

/** Importar un PDF (docs/modulos/06-importar.md, "Flujo de PDF"): páginas, envío al servidor, progreso y revisión. */
export function PdfImportScreen() {
  const navigate = useNavigate();
  const file = (useLocation().state as { file?: File } | null)?.file;
  const pdfUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const [pages, setPages] = useState('');
  const [server, setServer] = useState<'revisando' | 'listo' | 'apagado'>('revisando');
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const cancelled = useRef(false);

  useEffect(() => {
    // En desarrollo React monta dos veces: el indicador se vuelve a apagar en cada montaje
    cancelled.current = false;
    if (!omrAvailable()) return setServer('apagado');
    omrHealth().then(
      (health) => setServer(health.ok ? 'listo' : 'apagado'),
      () => setServer('apagado'),
    );
    return () => {
      cancelled.current = true;
    };
  }, []);

  if (!file || !pdfUrl) {
    return (
      <div className="space-y-4">
        <p>Elige un PDF desde Canciones → Mis canciones.</p>
        <Link to="/partituras?vista=mias" className="text-primario hover:underline">
          ← Volver a Canciones
        </Link>
      </div>
    );
  }

  const start = async () => {
    setError(null);
    let list: number[];
    try {
      list = parsePages(pages);
    } catch (problem) {
      setError(userMessage(problem, 'Revisa las páginas.'));
      return;
    }
    try {
      setProgress(0);
      const taskId = await submitPdf(file, list);
      while (!cancelled.current) {
        const status = await omrStatus(taskId);
        setProgress(status.progreso);
        if (status.estado === 'error') throw new UserError(status.mensaje ?? 'El servidor no pudo leer la partitura.');
        if (status.estado === 'listo') break;
        await new Promise((resolve) => window.setTimeout(resolve, POLL_MS));
      }
      if (cancelled.current) return;
      const result = await omrResult(taskId);
      const id = await saveImported(result.musicxml, 'pdf', file.name.replace(/\.pdf$/i, ''));
      const state: ReviewState = { pdfUrl, confianza: result.confianza };
      navigate(`/partituras/mias/${id}/editar`, { state });
    } catch (problem) {
      setProgress(null);
      setError(userMessage(problem, 'No se pudo leer la partitura.'));
    }
  };

  return (
    <FitBox>
    <div className="space-y-6">
      <header>
        <Link to="/partituras?vista=mias" className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
          ← Canciones
        </Link>
        <h1 className="texto-neon mt-2 font-titulo text-4xl font-bold">Leer un PDF</h1>
        <p className="mt-1 text-texto-2">{file.name}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card title="Páginas">
          {server === 'apagado' && (
            <p className="mb-3 text-sm text-tarde">
              El servidor de partituras no está disponible. Enciéndelo (carpeta servidor del proyecto) y configura VITE_SERVIDOR_URL.
            </p>
          )}
          <label className="flex flex-col gap-1 text-sm">
            <span className="etiqueta">Qué páginas leer (vacío = todas, máximo {MAX_PAGES})</span>
            <input
              value={pages}
              onChange={(event) => setPages(event.target.value)}
              placeholder="1-3, 5"
              className="rounded-md border border-linea bg-superficie-2 px-3 py-2"
              disabled={progress !== null}
            />
          </label>
          <Button className="mt-4" onClick={() => void start()} disabled={server !== 'listo' || progress !== null}>
            {progress === null ? 'Leer partitura' : `Leyendo… ${progress} %`}
          </Button>
          {progress !== null && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-linea">
              <div className="h-full bg-gradient-to-r from-primario to-secundario transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
          <p className="mt-3 text-sm text-texto-2">Cada página tarda entre 30 segundos y 3 minutos. Después vas a revisar el resultado junto al PDF.</p>
          {error && <p className="mt-3 text-sm text-error">{error}</p>}
        </Card>
        <section className="tarjeta h-[60vh]">
          <div className="tarjeta-cuerpo">
            <iframe src={pdfUrl} title="PDF" className="absolute inset-0 size-full rounded" />
          </div>
        </section>
      </div>
    </div>
    </FitBox>
  );
}
