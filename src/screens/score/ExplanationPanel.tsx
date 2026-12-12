import { useEffect, useState } from 'react';
import { fetchContent } from '../../fetchContent';
import { explainScore, type Explanation } from '../../import/explain';
import { scoreUrl, type ScoreEntry } from '../../score/library';
import { parseScore } from '../../score/timeline';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';

const LEVELS = ['', 'Principiante', 'Principiante con algo de práctica', 'Intermedio', 'Intermedio alto', 'Avanzado'];

/** Explicación automática de la partitura (docs/modulos/06-importar.md). */
export function ExplanationPanel({ entry, onClose }: { entry: ScoreEntry; onClose: () => void }) {
  const naming = useSettingsStore((state) => state.naming);
  const [explanation, setExplanation] = useState<Explanation | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    (entry.xml !== undefined ? Promise.resolve(entry.xml) : fetchContent(scoreUrl(entry)).then((response) => response.text()))
      .then((xml) => setExplanation(explainScore(xml, parseScore(xml), naming, entry.tempo)))
      .catch(() => setError(true));
  }, [entry, naming]);

  const chords = explanation?.chords.filter((item) => item.chord) ?? [];

  return (
    <section className="tarjeta w-full max-w-3xl" aria-labelledby="explicacion">
      <div className="tarjeta-cuerpo space-y-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="etiqueta">Explicación automática</p>
            <h2 id="explicacion" className="font-titulo text-2xl font-bold">
              {entry.titulo}
            </h2>
          </div>
          <Button variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
        {error && <p className="text-error">No se pudo leer la partitura.</p>}
        {!explanation && !error && <p className="font-datos text-sm text-texto-2">Leyendo…</p>}
        {explanation && (
          <dl className="grid gap-3 text-sm">
            <div>
              <dt className="etiqueta">Tonalidad</dt>
              <dd>{explanation.key}</dd>
            </div>
            <div>
              <dt className="etiqueta">Compás y tempo</dt>
              <dd>
                {explanation.meter} {explanation.tempo}
              </dd>
            </div>
            <div>
              <dt className="etiqueta">Manos</dt>
              {explanation.hands.map((line) => (
                <dd key={line}>{line}</dd>
              ))}
            </div>
            <div>
              <dt className="etiqueta">Acordes probables</dt>
              <dd>
                {chords.length === 0 ? (
                  'No hay suficientes notas juntas para reconocer acordes.'
                ) : (
                  <span className="flex flex-wrap gap-1.5 font-datos">
                    {chords.map((item) => (
                      <span key={item.measure} className="rounded border border-linea px-1.5 py-0.5" title={`Compás ${item.measure}`}>
                        <span className="text-texto-2">{item.measure}:</span> <span className="text-acento">{item.chord}</span>
                      </span>
                    ))}
                  </span>
                )}
              </dd>
            </div>
            {explanation.symbols.length > 0 && (
              <div>
                <dt className="etiqueta">Símbolos</dt>
                {explanation.symbols.map((symbol) => (
                  <dd key={symbol.name}>
                    <strong className="text-acento">{symbol.name}:</strong> {symbol.meaning}
                  </dd>
                ))}
              </div>
            )}
            <div>
              <dt className="etiqueta">Dificultad estimada</dt>
              <dd>
                <span className="font-datos text-tarde">{'★'.repeat(explanation.level)}</span>
                <span className="font-datos text-linea">{'★'.repeat(5 - explanation.level)}</span> {LEVELS[explanation.level]}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </section>
  );
}
