// Ajustes → Sin internet (docs/03-arquitectura.md): qué tan lista está la app para el día sin red y un botón para terminar de prepararla.
import { useCallback, useEffect, useState } from 'react';
import { offlineStatus, prepareMp3, preparePiano, type OfflineStatus } from '../../pwa/offline';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';

function Row({ ok, label, detail }: { ok: boolean; label: string; detail: string }) {
  return (
    <li className="flex items-start gap-3">
      {/* Forma además de color, como en la calificación */}
      <span className={`font-datos ${ok ? 'text-ok' : 'text-tarde'}`} aria-hidden="true">
        {ok ? '✓' : '○'}
      </span>
      <span>
        <span className="font-titulo">{label}</span> <span className="text-sm text-texto-2">· {detail}</span>
      </span>
    </li>
  );
}

export function OfflineCard({ delay = 0 }: { delay?: number }) {
  const [status, setStatus] = useState<OfflineStatus | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [savingMp3, setSavingMp3] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(() => {
    offlineStatus().then(setStatus, () => setStatus(null));
  }, []);
  useEffect(refresh, [refresh]);

  const prepare = async () => {
    setMessage(null);
    setProgress({ done: 0, total: status?.pianoTotal ?? 0 });
    const failed = await preparePiano((done, total) => setProgress({ done, total }));
    setProgress(null);
    if (failed > 0) setMessage(`No se pudieron descargar ${failed} sonidos. Revisa tu conexión e inténtalo otra vez.`);
    refresh();
  };

  const saveMp3 = async () => {
    setMessage(null);
    setSavingMp3(true);
    await prepareMp3().catch(() => setMessage('No se pudo descargar MP3 a piano. Revisa tu conexión e inténtalo otra vez.'));
    setSavingMp3(false);
    refresh();
  };

  const pianoReady = status !== null && status.piano === status.pianoTotal;

  return (
    <Card title="Sin internet" delay={delay} className="lg:col-span-2">
      <p className="text-sm text-texto-2">
        Data Piano funciona sin internet una vez que la abriste con conexión. Lo único que necesita internet es leer partituras en PDF, a menos que el servidor de
        partituras corra en esta computadora.
      </p>
      {!status ? (
        <p className="mt-3 font-datos text-sm text-texto-2">Revisando…</p>
      ) : !status.supported ? (
        <p className="mt-3 text-sm text-tarde">Este navegador no deja guardar la app (¿ventana privada?). Ábrela en una ventana normal de Chrome, Edge o Brave.</p>
      ) : (
        <>
          <ul className="mt-4 space-y-2">
            <Row
              ok={status.app}
              label="La app"
              detail={status.app ? 'guardada: lecciones, partituras y herramientas' : import.meta.env.DEV ? 'solo en la versión compilada (pnpm build y pnpm preview)' : 'se está guardando; recarga la página en un momento'}
            />
            <Row
              ok={pianoReady}
              label="El sonido de piano"
              detail={pianoReady ? `${status.piano} de ${status.pianoTotal} sonidos guardados` : `${status.piano} de ${status.pianoTotal} sonidos guardados; sin ellos suena un sintetizador`}
            />
            <Row
              ok={status.mp3}
              label="MP3 a piano"
              detail={status.mp3 ? 'guardado: convierte audios sin internet' : 'se guarda la primera vez que conviertes un audio, o con el botón (2 MB)'}
            />
            <Row
              ok={status.kept}
              label="Tu progreso"
              detail={status.kept ? 'protegido: el navegador no lo borra para liberar espacio' : 'guardado en este navegador, que podría borrarlo si al disco le falta espacio: instala Data Piano o exporta un respaldo en Progreso'}
            />
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {!pianoReady && (
              <Button variant="secondary" onClick={() => void prepare()} disabled={progress !== null}>
                {progress ? `Descargando ${progress.done} de ${progress.total}…` : 'Guardar el sonido de piano'}
              </Button>
            )}
            {!status.mp3 && !import.meta.env.DEV && (
              <Button variant="secondary" onClick={() => void saveMp3()} disabled={savingMp3}>
                {savingMp3 ? 'Descargando…' : 'Guardar MP3 a piano'}
              </Button>
            )}
            {message && <p className="text-sm text-tarde">{message}</p>}
          </div>
          <p className="mt-3 text-sm text-texto-2">
            Para instalarla como programa, usa el botón de instalar en la barra de direcciones del navegador. El sonido por el teclado no necesita nada de esto.
          </p>
        </>
      )}
    </Card>
  );
}
