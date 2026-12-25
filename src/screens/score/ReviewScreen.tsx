// Repaso del día (docs/modulos/03-practica.md): toca de memoria las partes que ya se superaron en Aprender paso a paso.
// Cuáles tocan y cuándo vuelven lo decide src/practice/review.ts; cada parte se toca con ScorePractice, a mi ritmo.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { fetchContent } from '../../fetchContent';
import { daysBetween, partKey, sessionParts, whenText, type DuePart, type ReviewState } from '../../practice/review';
import { describeSpan } from '../../practice/session';
import { useRememberSong } from '../../progress/activeSongLists';
import { useProgressStore } from '../../progress/progress';
import { dueIn, learnedIn, readReview, recordReview } from '../../progress/reviewStore';
import { localDay } from '../../progress/rules';
import { scoreUrl } from '../../score/library';
import { parseScore } from '../../score/timeline';
import { useSettingsStore } from '../../state/settingsStore';
import { AdvanceNotice, useAutoAdvance } from '../../ui/AutoAdvance';
import { Bit3D } from '../../ui/Bit3D';
import { Button, ButtonLink } from '../../ui/Button';
import { FullscreenButton } from '../../ui/FullscreenButton';
import { Notice } from '../../ui/Notice';
import { useBitLevel } from '../../ui/useBitLevel';
import { usePianoControl } from '../../ui/usePianoControl';
import { ScorePractice } from './ScorePractice';
import type { PracticeOutcome } from './useTimedPractice';
import { useScoreEntry } from './useScoreEntry';

const MINIMO = 80;
/** Segundos para ver el resultado antes de seguir. */
const ADVANCE_S = 6;

type Plan = {
  parts: DuePart[];
  /** Las que también tocan hoy y no caben en esta sesión. */
  more: number;
  /** Sin nada para hoy: qué día toca la siguiente, si hay partes superadas. */
  nextDay: string | null;
};
type Result = { passed: boolean; next: ReviewState };

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

function dueText(part: DuePart, today: string): string {
  const late = daysBetween(part.toca, today);
  return late === 0 ? 'Te toca hoy.' : `Te tocaba ${late === 1 ? 'ayer' : `hace ${late} días`}.`;
}

/** `/partituras/:id/repaso` o `/partituras/mias/:id/repaso`. */
export function ReviewScreen({ imported = false }: { imported?: boolean }) {
  const { id = '' } = useParams();
  const { entry } = useScoreEntry(id, imported);
  const profileId = useProgressStore((state) => state.profileId);
  const bitLevel = useBitLevel();
  const autoAdvance = useSettingsStore((state) => state.autoAdvance);
  const back = imported ? `/partituras/mias/${id}` : `/partituras/${id}`;
  // La lista se fija al abrir: no cambia mientras se repasa
  const [plan, setPlan] = useState<Plan | null | undefined>(undefined);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<'list' | 'play' | 'end'>('list');
  const [index, setIndex] = useState(0);
  /** El primer resultado de cada parte, que es el que cuenta. */
  const [results, setResults] = useState<Record<string, Result>>({});
  /** Sube con cada parte que sale, para seguir solo. */
  const [solved, setSolved] = useState(0);
  useRememberSong(entry?.id);

  useEffect(() => {
    setPlan(undefined);
    setPhase('list');
    setIndex(0);
    setResults({});
    setSolved(0);
    if (!entry || profileId === null) return;
    let cancelled = false;
    const load = async (): Promise<Plan> => {
      const today = localDay(Date.now());
      const xml = entry.xml ?? (await (await fetchContent(scoreUrl(entry))).text());
      // Si la canción se corrigió, una parte puede tener compases que ya no existen
      const numbers = new Set(parseScore(xml).measures.map((measure) => measure.number));
      const exists = ({ from, to }: { from: number; to: number }) => numbers.has(from) && numbers.has(to);
      const due = dueIn(profileId, entry.id, today).filter(exists);
      const book = readReview(profileId, entry.id);
      const days = learnedIn(profileId, entry.id)
        .filter(exists)
        .map((part) => book[partKey(part)]?.toca ?? today)
        .sort();
      const parts = sessionParts(due);
      return { parts, more: due.length - parts.length, nextDay: days[0] ?? null };
    };
    load().then(
      (next) => !cancelled && setPlan(next),
      () => !cancelled && setPlan(null),
    );
    return () => {
      cancelled = true;
    };
  }, [entry, profileId, round]);

  const parts = plan?.parts ?? [];
  const last = index === parts.length - 1;
  const goTo = (next: number) => {
    setSolved(0);
    setIndex(next);
  };
  const advance = () => {
    if (!last) return goTo(index + 1);
    setSolved(0);
    setPhase('end');
  };
  const countdown = useAutoAdvance(autoAdvance && phase === 'play' ? solved : 0, ADVANCE_S, advance);
  // Solo mientras se ve el resultado: antes, la tecla más aguda puede ser una nota de la pieza
  usePianoControl(countdown.left !== null, { onHighest: advance });

  if (entry === null) return <Notice title="No encontramos esa partitura." back={{ to: '/partituras', label: 'Volver a Canciones' }} />;
  if (entry === undefined || plan === undefined) return <p className="font-datos text-sm text-texto-2">Cargando…</p>;
  const backToSong = { to: back, label: 'Volver a la canción' };
  if (plan === null) return <Notice title="No se pudo leer tu repaso." back={backToSong} />;
  const today = localDay(Date.now());
  if (parts.length === 0) {
    return (
      <Notice
        title={plan.nextDay ? `Hoy no te toca repasar esta canción. Te toca ${whenText(plan.nextDay, today)}.` : 'Todavía no hay nada que repasar. Primero supera una parte de memoria en Aprender paso a paso.'}
        back={backToSong}
      />
    );
  }

  const title = (
    <>
      <Link to={back} className="font-datos text-sm uppercase tracking-[0.16em] text-texto-2 hover:text-primario">
        ← {entry.titulo}
      </Link>
      <h1 className="font-titulo text-2xl font-bold celular:text-lg">
        <span className="texto-neon">Repaso del día</span>
      </h1>
    </>
  );

  if (phase !== 'play') {
    const ended = phase === 'end';
    const forgotten = parts.some((part) => results[partKey(part)]?.passed === false);
    const skipped = parts.filter((part) => !(partKey(part) in results)).length;
    const left = skipped + plan.more;
    const heading = forgotten ? 'Lo que no salió te lo vuelvo a pedir mañana.' : skipped > 0 ? 'Lo que saltaste sigue pendiente.' : '¡Todavía te la sabes!';
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {title}
          <div className="ml-auto flex flex-wrap gap-3">
            {ended && left > 0 && (
              <Button variant="secondary" onClick={() => setRound((count) => count + 1)}>
                Repasar lo que falta ({left})
              </Button>
            )}
            {ended ? <ButtonLink to={back}>Tocar la canción</ButtonLink> : <Button onClick={() => setPhase('play')}>Empezar ▶</Button>}
          </div>
        </header>
        <section className="tarjeta min-h-0 flex-1">
          <div className="tarjeta-cuerpo h-full overflow-y-auto p-5">
            <div className="mx-auto max-w-3xl space-y-4">
              {ended ? (
                <div className="flex items-center gap-4">
                  <Bit3D level={bitLevel} intro={forgotten || skipped > 0 ? 'cheer' : 'celebrate'} className="hidden size-32 shrink-0 sm:block" />
                  <h2 className="font-titulo text-2xl font-bold">{heading}</h2>
                </div>
              ) : (
                <p>
                  Ya te sabías estas partes. Tócalas de memoria, a tu ritmo, para que no se te olviden. La que te salga te la vuelvo a pedir en unos días; la que no, mañana.
                </p>
              )}
              <ol className="space-y-2">
                {parts.map((part, i) => {
                  const result = ended ? results[partKey(part)] : undefined;
                  const style = result?.passed ? 'border-ok/50 bg-ok/5' : result ? 'border-tarde/50 bg-tarde/5' : 'border-linea bg-fondo/40';
                  return (
                    <li key={partKey(part)} className={`flex items-center gap-3 rounded-md border p-3 ${style}`}>
                      <span className={`font-datos text-xl ${result?.passed ? 'text-ok' : result ? 'text-tarde' : 'text-acento'}`} aria-hidden="true">
                        {result?.passed ? '✓' : result ? '↻' : i + 1}
                      </span>
                      <span>
                        <strong className="block">{capital(describeSpan(part))}</strong>
                        <span className="text-sm text-texto-2">
                          {result ? `${result.passed ? 'Te salió.' : 'No salió.'} Te toca otra vez ${whenText(result.next.toca, today)}.` : ended ? 'No la tocaste: sigue pendiente.' : dueText(part, today)}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
              {!ended && plan.more > 0 && <p className="text-sm text-texto-2">{plan.more === 1 ? 'Hay otra parte pendiente' : `Hay otras ${plan.more} partes pendientes`}. Para que sea corto, van después.</p>}
              {ended && forgotten && (
                <p className="text-sm text-texto-2">
                  Si quieres verla otra vez con calma, ábrela en{' '}
                  <Link to={`${back}/leccion`} className="text-primario hover:underline">
                    Aprender paso a paso
                  </Link>
                  .
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    );
  }

  const part = parts[index];
  const result = results[partKey(part)];
  const onResult = (outcome: PracticeOutcome) => {
    if (outcome.passed) setSolved((count) => count + 1);
    if (result || profileId === null) return;
    const next = recordReview(profileId, entry.id, [part], outcome.passed, localDay(Date.now()))[partKey(part)];
    setResults((current) => ({ ...current, [partKey(part)]: { passed: outcome.passed, next } }));
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 celular:gap-2">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {title}
          <span className="ml-auto">
            <FullscreenButton />
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex h-1.5 flex-1 gap-1">
            {parts.map((item, i) => (
              <button
                key={partKey(item)}
                type="button"
                aria-label={`Parte ${i + 1}`}
                onClick={() => goTo(i)}
                className={`flex-1 rounded-full transition ${i === index ? 'bg-acento shadow-[0_0_8px_var(--color-acento)]' : partKey(item) in results ? 'bg-primario' : 'bg-linea'}`}
              />
            ))}
          </div>
          <span className="font-datos text-sm text-texto-2">
            Parte {index + 1} de {parts.length}
          </span>
        </div>
      </header>

      <ScorePractice
        key={index}
        entry={entry}
        lockedMode="espera"
        memory
        hands="both"
        span={{ from: part.from, to: part.to }}
        speed={100}
        minimo={MINIMO}
        cancion={false}
        onResult={onResult}
        header={
          <p className="text-sm">
            <strong>{capital(describeSpan(part))}, de memoria</strong>
            <span className="text-texto-2"> · necesitas {MINIMO} %</span>
            {result && <span className={`ml-2 ${result.passed ? 'text-ok' : 'text-tarde'}`}>Te toca otra vez {whenText(result.next.toca, today)}</span>}
          </p>
        }
      />

      <div className="flex items-center justify-between gap-3 celular:gap-2">
        <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
          ◀ Anterior
        </Button>
        {autoAdvance && <AdvanceNotice countdown={countdown} action="Sigue" help="En el piano: la tecla más grave empieza o repite; al ver tu resultado, la más aguda avanza." />}
        <div className="flex gap-3 celular:gap-2">
          {!result && (
            <Button variant="secondary" onClick={advance}>
              Saltar parte
            </Button>
          )}
          <Button onClick={advance} disabled={!result}>
            {last ? 'Terminar ✓' : 'Siguiente ▶'}
          </Button>
        </div>
      </div>
    </div>
  );
}
