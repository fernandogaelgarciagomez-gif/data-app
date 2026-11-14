// Botones para exportar una partitura a MusicXML, MIDI o PDF (docs/modulos/08-herramientas.md).
import { useState } from 'react';
import { download, fileName, MIDI_TYPE, modelFromXml, modelToMidi, MUSICXML_TYPE } from '../../compose/export';
import { Button } from '../../ui/Button';
import { userMessage } from '../../errors';

type ExportButtonsProps = {
  xml: string;
  title: string;
  composer?: string;
  className?: string;
  /** Se llama después de cada exportación que sí salió (para el logro Compositor). */
  onExport?: () => void;
};

export function ExportButtons({ xml, title, composer = '', className = '', onExport }: ExportButtonsProps) {
  const [printing, setPrinting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = (action: () => void) => {
    setMessage(null);
    try {
      action();
      onExport?.();
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo exportar la partitura.'));
    }
  };

  const pdf = async () => {
    setMessage(null);
    setPrinting(true);
    try {
      const { printScore } = await import('../../compose/print');
      await printScore(xml, title);
      onExport?.();
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo preparar el PDF.'));
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" className="px-3! py-1.5!" onClick={() => run(() => download(fileName(title, 'musicxml'), xml, MUSICXML_TYPE))}>
          ⇩ MusicXML
        </Button>
        <Button
          variant="secondary"
          className="px-3! py-1.5!"
          onClick={() => run(() => download(fileName(title, 'mid'), modelToMidi(modelFromXml(xml, title, composer)), MIDI_TYPE))}
        >
          ⇩ MIDI
        </Button>
        <Button variant="secondary" className="px-3! py-1.5!" onClick={() => void pdf()} disabled={printing}>
          {printing ? 'Preparando…' : '⇩ PDF'}
        </Button>
      </div>
      <p className="mt-1.5 text-sm text-texto-2">MusicXML se abre en MuseScore; MIDI, en casi cualquier programa de música. Para el PDF elige "Guardar como PDF" al imprimir.</p>
      {message && <p className="mt-1 text-sm text-error">{message}</p>}
    </div>
  );
}
