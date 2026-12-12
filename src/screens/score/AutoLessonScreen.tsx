// Lección automática de cualquier partitura (docs/modulos/03-practica.md, "Lección automática"):
// los pasos los arma src/practice/autoLesson.ts y cada uno se toca con ScorePractice en modo tiempo.
import { useEffect, useState } from 'react';
import { fetchContent } from '../../fetchContent';
import { Link, useParams } from 'react-router';
import { buildAutoLesson, lessonSignature, type AutoLesson } from '../../practice/autoLesson';
import { useProgressStore } from '../../progress/progress';
import { lessonStars } from '../../progress/rules';
import { scoreUrl } from '../../score/library';
import { parseScore } from '../../score/timeline';
import { readStored, writeStored } from '../../state/storage';
import { Bit3D } from '../../ui/Bit3D';
import { Button, ButtonLink } from '../../ui/Button';
import { Notice } from '../../ui/Notice';
import { useBitLevel } from '../../ui/useBitLevel';
import { resultIntro, Stars } from './ResultsPanel';
import { ScorePractice } from './ScorePractice';
import { useScoreEntry } from './useScoreEntry';

type StepResult = { stars: number; precision: number };

/** Avance guardado en este navegador, por perfil y partitura. */
type Saved = { signature: string; index: number; results: Record<number, StepResult> };

const storageKey = (profileId: number | null, scoreId: string) => `data:leccion-auto:${profileId ?? 'sin-perfil'}:${scoreId}`;

function loadSaved(key: string, signature: string, total: number): Saved {
  const empty: Saved = { signature, index: 0, results: {} };
  try {
    const saved = JSON.parse(readStored(key) ?? 'null') as Saved | null;
    if (!saved || saved.signature !== signature) return empty;
    return { signature, index: Math.min(Math.max(0, saved.index), total - 1), results: saved.results ?? {} };
  } catch {
    return empty;
  }
}

/** `/partituras/:id/leccion` o `/partituras/mias/:id/leccion`. */
export function AutoLessonScreen({ imported = false }: { imported?: boolean }) {
  const { id = '' } = useParams();
  const { entry } = useScoreEntry(id, imported);
  const profileId = useProgressStore((state) => state.profileId);
  const level = useBitLevel();
  const back = imported ? `/partituras/mias/${id}` : `/partituras/${id}`;
  const [lesson, setLesson] = useState<AutoLesson | null | undefined>(undefined);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [playing, setPlaying] = useState(false);
  const [finished, setFinished] = useState<StepResult | null>(null);
  const key = entry ? storageKey(profileId, entry.id) : null;

  useEffect(() => {
    setLesson(entry === null ? null : undefined);
    setSaved(null);
    setPlaying(false);
    setFinished(null);
    if (!entry || key === null) return;
    let cancelled = false;
    const xml =
      entry.xml !== undefined
        ? Promise.resolve(entry.xml)
        : fetchContent(scoreUrl(entry)).then((response) => {
            if (!response.ok) throw new Error(`No se pudo leer la partitura (${response.status})`);
            return response.text();
          });
    xml
      .then((text) => {
        if (cancelled) return;
        const built = buildAutoLesson(parseScore(text));
        if (built.steps.length === 0) return setLesson(null);
        setLesson(built);
        setSaved(loadSaved(key, lessonSignature(built), built.steps.length));
      })
      .catch(() => !cancelled && setLesson(null));
    return () => {
      cancelled = true;
    };
  }, [entry, key]);

  useEffect(() => {
    if (saved && key !== null) writeStored(key, JSON.stringify(saved));
  }, [saved, key]);

  if (entry === null) return <Notice title="No encontramos esa partitura." back={{ to: '/partituras', label: 'Volver a Canciones' }} />;
  if (entry === undefined || lesson === undefined || (lesson && !saved)) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  if (lesson === null || !saved) {
    return <Notice title="Esta partitura no tiene notas que practicar." back={{ to: back, label: 'Volver a la partitura' }} />;
  }

  const { steps, sections } = lesson;
  const index = saved.index;
  const step = steps[index];
  const done = index in saved.results;
  const last = index === steps.length - 1;
  const doneCount = Object.keys(saved.results).length;
  const goTo = (next: number) => setSaved({ ...saved, index: next });

  const finish = () => {
    const results = Object.values(saved.results);
    setFinished({
      stars: lessonStars(results.map((result) => result.stars)),
      precision: results.length ? results.reduce((sum, result) => sum + result.precision, 0) / results.length : 0,
    });
  };

  const restart = () => {
    setSaved({ ...saved, index: 0, results: {} });
    setFinished(null);
    setPlaying(true);
  };

  const backLink = (
    <Link to={back} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
      ← {entry.titulo}
    </Link>
  );

  if (finished) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <section className="tarjeta w-full max-w-xl text-center">
          <div className="tarjeta-cuerpo space-y-5 p-8">
            <Bit3D level={level} intro={resultIntro(finished.stars, finished.precision)} className="mx-auto -my-4 size-56" />
            <p className="etiqueta">Aprender paso a paso: completado</p>
            <h1 className="texto-neon font-titulo text-3xl font-bold">¡Ya tocas {entry.titulo}!</h1>
            <Stars count={finished.stars} />
            <p className="text-texto-2">
              Superaste {doneCount} de {steps.length} pasos. Sigue practicándola a tiempo para que te salga cada vez mejor.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <ButtonLink to={back}>Volver a la partitura</ButtonLink>
              <Button variant="secondary" onClick={restart}>
                Repetir la lección
              </Button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (!playing) {
    const twoHands = steps.some((item) => item.kind === 'mano');
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {backLink}
          <h1 className="font-titulo text-2xl font-bold">
            <span className="texto-neon">Aprender paso a paso</span> · {entry.titulo}
          </h1>
        </header>
        <section className="tarjeta min-h-0 flex-1">
          <div className="tarjeta-cuerpo overflow-y-auto">
            <div className="mx-auto max-w-2xl animate-entrar space-y-5 px-6 py-8">
              <p className="text-lg">
                Vamos a aprender esta pieza por partes. La dividí en <strong>{sections.length === 1 ? 'un tramo' : `${sections.length} tramos`}</strong>.
              </p>
              <ol className="space-y-2 text-texto-2">
                <li>
                  1. {twoHands
                    ? 'Cada tramo lo tocas con una mano y luego con la otra: primero nota por nota y después despacio con el metrónomo, mientras la app toca la otra mano.'
                    : 'Cada tramo lo tocas primero nota por nota, sin prisa, y después con el metrónomo, cada vez más rápido.'}
                </li>
                <li>2. {twoHands ? 'Después juntas las dos manos.' : 'Después unes los tramos.'}</li>
                <li>3. Al final tocas toda la pieza, primero sin prisa y luego a tiempo.</li>
              </ol>
              <p className="text-texto-2">Cada paso te dice qué precisión necesitas para seguir. Si un paso ya te sale, puedes saltarlo.</p>
              <ul className="flex flex-wrap gap-2 font-datos text-sm">
                {sections.map((section, i) => (
                  <li key={section.from} className="rounded-md border border-linea px-2 py-1">
                    Tramo {i + 1}: {section.from === section.to ? `compás ${section.from}` : `compases ${section.from}–${section.to}`}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setPlaying(true)}>{doneCount > 0 ? `Continuar en el paso ${index + 1} ▶` : 'Empezar ▶'}</Button>
                {doneCount > 0 && (
                  <Button variant="secondary" onClick={restart}>
                    Empezar de nuevo
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {backLink}
          <h1 className="font-titulo text-2xl font-bold">
            <span className="texto-neon">Aprender paso a paso</span> · {entry.titulo}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-1.5 flex-1 gap-1">
            {steps.map((item, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Paso ${i + 1}: ${item.title}`}
                title={`${item.label} · ${item.title}`}
                onClick={() => goTo(i)}
                className={`flex-1 rounded-full transition ${i === index ? 'bg-acento shadow-[0_0_8px_var(--color-acento)]' : i in saved.results ? 'bg-primario' : 'bg-linea'}`}
              />
            ))}
          </div>
          <span className="font-datos text-sm text-texto-2">
            Paso {index + 1} de {steps.length}
          </span>
        </div>
      </header>

      <ScorePractice
        key={`auto-${index}`}
        entry={entry}
        lockedMode={step.mode}
        hands={step.hands}
        span={{ from: step.from, to: step.to }}
        speed={step.speed}
        minimo={step.minimo}
        cancion={false}
        onResult={(outcome) => {
          if (!outcome.passed) return;
          setSaved((current) => {
            if (!current) return current;
            const before = current.results[index];
            // Se guarda el mejor intento del paso
            if (before && before.precision >= outcome.precision) return current;
            return { ...current, results: { ...current.results, [index]: { stars: outcome.stars, precision: outcome.precision } } };
          });
        }}
        header={
          <div className="text-sm">
            <p>
              <span className="etiqueta mr-2">{step.label}</span>
              <strong>{step.title}</strong>
              {done && <span className="ml-2 text-ok">✓ Superado</span>}
            </p>
            <p className="text-texto-2">
              {step.detail} Necesitas {step.minimo} %.
            </p>
          </div>
        }
      />

      <div className="flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
          ◀ Anterior
        </Button>
        <div className="flex gap-3">
          {!done && !last && (
            <Button variant="secondary" onClick={() => goTo(index + 1)}>
              Saltar paso
            </Button>
          )}
          {last ? (
            <Button onClick={finish} disabled={!done}>
              Terminar lección ✓
            </Button>
          ) : (
            <Button onClick={() => goTo(index + 1)} disabled={!done}>
              Siguiente ▶
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
