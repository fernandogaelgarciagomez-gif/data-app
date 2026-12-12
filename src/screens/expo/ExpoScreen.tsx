// Modo exposición (docs/modulos/14-modo-exposicion.md): para quien pasa por el puesto y nunca ha visto la app. Elige una de nueve
// actividades, toca, ve su resultado y la pantalla queda lista para la siguiente persona. No guarda nada en el perfil.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { narrate, stopNarration } from '../../audio/narration';
import { unlockAudio } from '../../audio/piano';
import { download } from '../../compose/export';
import { EXPO_ACTIVITIES, EXPO_LEVELS, expoInstructions, type ExpoActivity } from '../../expo/activities';
import { addExpoEntry, clearExpoLog, expoCsv, nextVisitor, readExpoLog, summarizeExpo } from '../../expo/log';
import { midiBus } from '../../midi/bus';
import { localDay } from '../../progress/rules';
import { setGuestMode } from '../../progress/progress';
import { loadLibrary, type ScoreEntry } from '../../score/library';
import { useMidiStore } from '../../state/midiStore';
import { useSettingsStore } from '../../state/settingsStore';
import { Bit3D } from '../../ui/Bit3D';
import { Button } from '../../ui/Button';
import { StatusDot } from '../../ui/ConnectionBadge';
import { FitBox } from '../../ui/FitBox';
import { useIdle } from '../../ui/useIdle';
import { usePianoControl } from '../../ui/usePianoControl';
import { resultIntro, Stars } from '../score/ResultsPanel';
import { ScorePractice } from '../score/ScorePractice';
import type { PracticeOutcome } from '../score/useTimedPractice';

/** Sin que nadie toque por este tiempo, vuelve al inicio para la siguiente persona. */
const IDLE_S = 45;
/** Al abrir una actividad se ignoran las teclas un momento: pueden ser de quien se quedó jugando. */
const READY_MS = 700;

type Phase = 'menu' | 'intro' | 'play';

const LEVEL_COLOR = { principiante: 'text-ok', intermedio: 'text-acento', dificil: 'text-secundario' } as const;

export function ExpoScreen() {
  const [entries, setEntries] = useState<ScoreEntry[] | null | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>('menu');
  const [activity, setActivity] = useState<ExpoActivity>(EXPO_ACTIVITIES[0]);
  const [run, setRun] = useState(0);
  const [outcome, setOutcome] = useState<PracticeOutcome | null>(null);
  const [log, setLog] = useState(readExpoLog);
  const [showLog, setShowLog] = useState(false);
  const visitor = useRef(nextVisitor(log));
  const narration = useSettingsStore((state) => state.narration);
  const midi = useMidiStore((state) => state.status);
  const entry = entries?.find((item) => item.id === activity.scoreId);

  useEffect(() => {
    loadLibrary().then(setEntries, () => setEntries(null));
    setGuestMode(true);
    return () => {
      setGuestMode(false);
      stopNarration();
    };
  }, []);

  const say = (text: string) => {
    if (narration) narrate(text);
  };

  const open = (next: ExpoActivity) => {
    void unlockAudio();
    const score = entries?.find((item) => item.id === next.scoreId);
    if (!score) return;
    setActivity(next);
    setOutcome(null);
    setPhase('intro');
    say(`${next.title}. ${expoInstructions(next, score)}`);
  };

  const play = useCallback(() => {
    stopNarration();
    setOutcome(null);
    setRun((count) => count + 1);
    setPhase('play');
  }, []);

  const toMenu = () => {
    stopNarration();
    setOutcome(null);
    setPhase('menu');
  };
  const nextPerson = () => {
    toMenu();
    // Solo avanza si esta persona terminó algo: así el conteo no infla a quien solo miró
    visitor.current = nextVisitor(readExpoLog());
  };

  const finish = (result: PracticeOutcome) => {
    setOutcome(result);
    setLog(addExpoEntry({ fecha: Date.now(), visitante: visitor.current, actividad: activity.id, precision: result.precision }));
    say(result.passed ? '¡Lo lograste!' : '¡Buen intento! ¿Otra vez?');
  };

  // Antes de empezar, cualquier tecla del piano arranca la actividad
  useEffect(() => {
    if (phase !== 'intro') return;
    const opened = performance.now();
    return midiBus.on('noteOn', () => {
      if (performance.now() - opened > READY_MS) play();
    });
  }, [phase, play]);

  usePianoControl(outcome !== null, { onHighest: nextPerson, onLowest: play });
  const idleLeft = useIdle(phase === 'menu' ? null : outcome ? 'result' : phase, IDLE_S, nextPerson);

  const level = EXPO_LEVELS.find((item) => item.id === activity.level)!;
  const name = `${level.title} ${activity.number}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2">
        <p className="texto-neon font-titulo text-2xl font-bold tracking-[0.2em]">DATA PIANO</p>
        <p className="min-w-0 flex-1 font-datos text-sm text-texto-2" aria-live="polite">
          {idleLeft !== null ? `¿Sigues ahí? Vuelvo al inicio en ${idleLeft} s.` : phase === 'menu' ? '' : `${name} · ${activity.title}`}
        </p>
        <span className="flex items-center gap-2 font-datos text-sm text-texto-2">
          <StatusDot status={midi} />
          {midi === 'connected' ? 'Piano conectado' : 'Piano sin conectar'}
        </span>
        {phase === 'menu' ? (
          <>
            {document.fullscreenEnabled && (
              <Button variant="secondary" className="px-3! py-1.5!" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>
                Pantalla completa
              </Button>
            )}
            <Link to="/" className="text-sm text-texto-2 hover:text-texto">
              Salir
            </Link>
          </>
        ) : (
          <Button variant="secondary" className="px-3! py-1.5!" onClick={nextPerson}>
            ⌂ Inicio
          </Button>
        )}
      </header>

      {phase === 'menu' && (
        <FitBox>
          <div className="mb-4 flex items-center gap-5">
            <Bit3D className="size-32 shrink-0" />
            <div>
              <h1 className="font-titulo text-4xl font-bold">¡Hola! Soy Bit. ¿Tocamos?</h1>
              <p className="mt-1 text-lg text-texto-2">Elige un nivel y una actividad. Duran uno o dos minutos y no necesitas saber piano.</p>
            </div>
          </div>
          {entries === null && (
            <p className="mb-4 text-error" role="alert">
              No se pudieron cargar las partituras. Recarga la página.
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-3">
            {EXPO_LEVELS.map((item) => (
              <section key={item.id} className="tarjeta" aria-labelledby={`nivel-${item.id}`}>
                <div className="tarjeta-cuerpo space-y-3 p-5">
                  <h2 id={`nivel-${item.id}`} className={`font-titulo text-3xl font-bold ${LEVEL_COLOR[item.id]}`}>
                    {item.title}
                  </h2>
                  <p className="text-texto-2">{item.detail}</p>
                  {EXPO_ACTIVITIES.filter((option) => option.level === item.id).map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      disabled={!entries}
                      onClick={() => open(option)}
                      className="flex min-h-18 w-full items-center gap-4 rounded-md border border-linea bg-superficie/60 px-4 py-3 text-left text-lg transition hover:border-primario hover:shadow-[0_0_14px_rgb(180_108_255/0.3)] disabled:opacity-50"
                    >
                      <span className={`font-datos text-4xl font-bold ${LEVEL_COLOR[item.id]}`}>{option.number}</span>
                      <span>{option.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <ExpoLog log={log} open={showLog} onToggle={() => setShowLog(!showLog)} onClear={() => {
            clearExpoLog();
            setLog([]);
            visitor.current = 1;
          }} />
        </FitBox>
      )}

      {phase === 'intro' && entry && (
        <FitBox>
          <section className="tarjeta mx-auto max-w-4xl" aria-labelledby="actividad">
            <div className="tarjeta-cuerpo flex items-center gap-8 p-8 max-md:flex-col">
              <Bit3D intro="none" className="size-60 shrink-0" />
              <div className="space-y-5">
                <p className={`font-datos text-lg ${LEVEL_COLOR[activity.level]}`}>{name}</p>
                <h1 id="actividad" className="font-titulo text-4xl font-bold">
                  {activity.title}
                </h1>
                <p className="text-xl leading-relaxed">{expoInstructions(activity, entry)}</p>
                <div className="flex flex-wrap items-center gap-4">
                  <Button onClick={play} className="text-lg!">
                    Empezar ▶
                  </Button>
                  <span className="text-texto-2">o toca cualquier tecla del piano</span>
                </div>
              </div>
            </div>
          </section>
        </FitBox>
      )}

      {phase === 'play' && entry && (
        <ScorePractice
          key={`${activity.id}-${run}`}
          entry={entry}
          lockedMode={activity.mode}
          hands="both"
          span={activity.span}
          speed={activity.speed}
          expo
          autoStart
          onResult={finish}
          overlay={outcome && <ExpoResult outcome={outcome} onRetry={play} onOther={toMenu} onNext={nextPerson} />}
        />
      )}
    </div>
  );
}

function ExpoResult({ outcome, onRetry, onOther, onNext }: { outcome: PracticeOutcome; onRetry: () => void; onOther: () => void; onNext: () => void }) {
  return (
    <section className="tarjeta w-full max-w-3xl" aria-labelledby="resultado">
      <div className="tarjeta-cuerpo space-y-5 p-6">
        <div className="flex flex-wrap items-center gap-8">
          <Bit3D intro={resultIntro(outcome.stars, outcome.precision)} className="size-36 shrink-0" />
          <div>
            <h2 id="resultado" className="font-titulo text-4xl font-bold">
              {outcome.passed ? '¡Lo lograste!' : '¡Buen intento!'}
            </h2>
            <Stars count={outcome.stars} />
          </div>
          <p className="texto-neon font-datos text-6xl">{Math.round(outcome.precision * 100)}%</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={onRetry}>Otra vez</Button>
          <Button variant="secondary" onClick={onOther}>
            Probar otra
          </Button>
          <Button variant="secondary" onClick={onNext}>
            Siguiente persona
          </Button>
        </div>
        <p className="text-sm text-texto-2">Desde el piano: la tecla más grave repite y la más aguda pasa a la siguiente persona.</p>
      </div>
    </section>
  );
}

/** El registro del puesto, plegado al pie: es para quien expone, no para la visita. */
function ExpoLog({ log, open, onToggle, onClear }: { log: ReturnType<typeof readExpoLog>; open: boolean; onToggle: () => void; onClear: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const summary = summarizeExpo(log);
  return (
    <div className="mt-4 text-sm text-texto-2">
      <button type="button" onClick={onToggle} aria-expanded={open} className="hover:text-texto">
        {open ? '▾' : '▸'} Registro del puesto: {summary.visitors} {summary.visitors === 1 ? 'persona' : 'personas'}, {summary.plays} {summary.plays === 1 ? 'actividad terminada' : 'actividades terminadas'}
      </button>
      {open && (
        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2">
          {summary.levels.map((level) => (
            <span key={level.id}>
              {level.title}: {level.plays}
              {level.precision !== null && ` · ${Math.round(level.precision * 100)} % de precisión promedio`}
            </span>
          ))}
          <Button variant="secondary" className="px-3! py-1.5!" disabled={log.length === 0} onClick={() => download(`data-exposicion-${localDay(Date.now())}.csv`, `﻿${expoCsv(log)}`, 'text/csv')}>
            Descargar (Excel)
          </Button>
          {confirming ? (
            <>
              <span>¿Borrar el registro del puesto?</span>
              <Button
                variant="secondary"
                className="px-3! py-1.5!"
                onClick={() => {
                  onClear();
                  setConfirming(false);
                }}
              >
                Sí, borrar
              </Button>
              <Button variant="secondary" className="px-3! py-1.5!" onClick={() => setConfirming(false)}>
                No
              </Button>
            </>
          ) : (
            <Button variant="secondary" className="px-3! py-1.5!" disabled={log.length === 0} onClick={() => setConfirming(true)}>
              Borrar registro
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
