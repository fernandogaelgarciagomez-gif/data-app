// Modo exposición (docs/modulos/14-modo-exposicion.md): para quien pasa por el puesto y nunca ha visto la app. Aprende algo
// en un minuto, toca una pieza conocida o elige su nivel; ve su resultado y la pantalla queda lista para la siguiente persona. No guarda nada en el perfil.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { narrate, stopNarration } from '../../audio/narration';
import { unlockAudio } from '../../audio/piano';
import { download } from '../../compose/export';
import { EXPO_ACTIVITIES, EXPO_LEVELS, EXPO_SONGS, expoInstructions, songActivity, type ExpoActivity } from '../../expo/activities';
import { EXPO_LESSONS, type ExpoLesson as ExpoLessonType } from '../../expo/lessons';
import { addExpoEntry, clearExpoLog, expoCsv, nextVisitor, readExpoLog, summarizeExpo } from '../../expo/log';
import { loadOwnSongs, readOwnSongs, spanInfo, writeOwnSongs, type LoadedOwnSong } from '../../expo/ownSongs';
import { midiBus } from '../../midi/bus';
import { localDay } from '../../progress/rules';
import { setGuestMode, toastError, useProgressStore } from '../../progress/progress';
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
import { ExpoLesson } from './ExpoLesson';
import { OwnSongsPicker } from './OwnSongsPicker';

/** Sin que nadie toque por este tiempo, vuelve al inicio para la siguiente persona. */
const IDLE_S = 45;
const CARD = 'flex min-h-18 w-full items-center gap-4 rounded-md border border-linea bg-superficie/60 px-4 py-3 text-left text-lg transition hover:border-primario hover:shadow-[0_0_14px_rgb(180_108_255/0.3)] disabled:opacity-50';
/** Al abrir una actividad se ignoran las teclas un momento: pueden ser de quien se quedó jugando. */
const READY_MS = 700;

type Phase = 'menu' | 'intro' | 'play' | 'lesson' | 'learned';

type Tab = 'aprende' | 'canciones' | 'niveles';
const TABS: { id: Tab; title: string; detail: string }[] = [
  { id: 'aprende', title: 'Aprende algo', detail: 'Una idea en un minuto' },
  { id: 'canciones', title: 'Toca algo que conoces', detail: 'Tú la melodía, Bit lo demás' },
  { id: 'niveles', title: 'Elige tu nivel', detail: 'Principiante, intermedio o difícil' },
];

const LEVEL_COLOR = { canciones: 'text-acento', principiante: 'text-ok', intermedio: 'text-acento', dificil: 'text-secundario' } as const;

export function ExpoScreen() {
  const [entries, setEntries] = useState<ScoreEntry[] | null | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>('menu');
  const [activity, setActivity] = useState<ExpoActivity>(EXPO_ACTIVITIES[0]);
  const [run, setRun] = useState(0);
  const [outcome, setOutcome] = useState<PracticeOutcome | null>(null);
  const [log, setLog] = useState(readExpoLog);
  const [showLog, setShowLog] = useState(false);
  const [tab, setTab] = useState<Tab>('aprende');
  const [lesson, setLesson] = useState<ExpoLessonType>(EXPO_LESSONS[0]);
  const [own, setOwn] = useState<LoadedOwnSong[]>([]);
  const [chosen, setChosen] = useState(readOwnSongs);
  const profileId = useProgressStore((state) => state.profileId);
  const visitor = useRef(nextVisitor(log));
  const narration = useSettingsStore((state) => state.narration);
  const midi = useMidiStore((state) => state.status);
  // Las canciones propias que ya se borraron, o un tramo sin melodía, no salen
  const ownChosen = chosen.flatMap((pick) => {
    const song = own.find((item) => item.id === pick.id);
    return song && spanInfo(song.score, pick, song.entry.tempo).notes > 0 ? [{ song, span: { from: pick.from, to: pick.to } }] : [];
  });
  const songs = [...EXPO_SONGS.map((item) => ({ entry: item, span: undefined })), ...ownChosen.map(({ song, span }) => ({ entry: song.entry, span }))];
  const findEntry = (id: string) => songs.find((item) => item.entry.id === id)?.entry ?? entries?.find((item) => item.id === id);
  const entry = findEntry(activity.scoreId);

  useEffect(() => {
    loadLibrary().then(setEntries, () => setEntries(null));
    setGuestMode(true);
    return () => {
      setGuestMode(false);
      stopNarration();
    };
  }, []);

  useEffect(() => {
    if (profileId === null) return;
    loadOwnSongs().then(setOwn, toastError('No se pudieron leer tus canciones.'));
  }, [profileId]);

  const say = (text: string) => {
    if (narration) narrate(text);
  };

  const open = (next: ExpoActivity) => {
    void unlockAudio();
    const score = findEntry(next.scoreId);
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

  const openLesson = (next: ExpoLessonType) => {
    void unlockAudio();
    setLesson(next);
    setRun((count) => count + 1);
    setPhase('lesson');
  };
  const finishLesson = () => {
    setPhase('learned');
    setLog(addExpoEntry({ fecha: Date.now(), visitante: visitor.current, actividad: lesson.id, precision: null }));
  };

  const toMenu = () => {
    stopNarration();
    setOutcome(null);
    setPhase('menu');
  };
  const nextPerson = () => {
    toMenu();
    setTab('aprende');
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

  const learned = phase === 'learned';
  // Se dice cuando la minilección ya salió de la pantalla: al irse calla a Bit, y antes también callaba esta frase
  useEffect(() => {
    if (learned && narration) narrate(`¡Bien hecho! ${lesson.learned}`);
  }, [learned, narration, lesson]);
  usePianoControl(outcome !== null || learned, { onHighest: nextPerson, onLowest: learned ? () => openLesson(lesson) : play });
  const idleLeft = useIdle(phase === 'menu' ? null : outcome ? 'result' : phase, IDLE_S, nextPerson);

  const inLesson = phase === 'lesson' || learned;
  const group = EXPO_LEVELS.find((item) => item.id === activity.level);
  const name = inLesson ? `Minilección ${lesson.number}` : group ? `${group.title} ${activity.number}` : 'Toca algo que conoces';
  const title = inLesson ? lesson.title : activity.title;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <header className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2">
        <p className="texto-neon font-titulo text-2xl font-bold tracking-[0.2em]">DATA PIANO</p>
        <p className="min-w-0 flex-1 font-datos text-sm text-texto-2" aria-live="polite">
          {idleLeft !== null ? `¿Sigues ahí? Vuelvo al inicio en ${idleLeft} s.` : phase === 'menu' ? '' : `${name} · ${title}`}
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
          <div className="mb-3 flex items-center gap-5">
            <Bit3D className="size-28 shrink-0" />
            <div>
              <h1 className="font-titulo text-4xl font-bold">¡Hola! Soy Bit. ¿Tocamos?</h1>
              <p className="mt-1 text-lg text-texto-2">Elige lo que quieras probar. Dura uno o dos minutos y no necesitas saber piano.</p>
            </div>
          </div>
          {entries === null && (
            <p className="mb-4 text-error" role="alert">
              No se pudieron cargar las partituras. Recarga la página.
            </p>
          )}
          <div className="mb-4 grid gap-3 md:grid-cols-3">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-md border px-5 py-3 text-left transition ${tab === item.id ? 'border-acento bg-acento/10 shadow-[0_0_16px_rgb(62_231_255/0.25)]' : 'border-linea bg-superficie/60 hover:border-primario'}`}
              >
                <span className="block font-titulo text-2xl font-bold">{item.title}</span>
                <span className="text-texto-2">{item.detail}</span>
              </button>
            ))}
          </div>
          {tab === 'aprende' && (
            <div className="grid gap-4 md:grid-cols-4">
              {EXPO_LESSONS.map((item) => (
                <button key={item.id} type="button" onClick={() => openLesson(item)} className={`${CARD} min-h-56! flex-col items-start! justify-start p-6!`}>
                  <span className="font-datos text-5xl font-bold text-ok">{item.number}</span>
                  <span className="font-titulo text-2xl font-bold">{item.title}</span>
                  <span className="text-texto-2">{item.detail}</span>
                </button>
              ))}
            </div>
          )}
          {tab === 'canciones' && (
            <div className="grid gap-3 md:grid-cols-3">
              {songs.map((item, index) => (
                <button key={item.entry.id} type="button" onClick={() => open(songActivity(item.entry, index, item.span))} className={`${CARD} min-h-24!`}>
                  <span className="text-4xl text-acento" aria-hidden="true">♪</span>
                  <span>
                    <span className="block font-titulo text-xl font-bold">{item.entry.titulo}</span>
                    <span className="text-base text-texto-2">{item.entry.compositor}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          {tab === 'niveles' && <div className="grid gap-4 md:grid-cols-3">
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
                      className={CARD}
                    >
                      <span className={`font-datos text-4xl font-bold ${LEVEL_COLOR[item.id]}`}>{option.number}</span>
                      <span>{option.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>}
          <ExpoLog log={log} open={showLog} onToggle={() => setShowLog(!showLog)} onClear={() => {
            clearExpoLog();
            setLog([]);
            visitor.current = 1;
          }}>
            <OwnSongsPicker
              songs={own}
              chosen={chosen}
              onChange={(next) => {
                setChosen(next);
                writeOwnSongs(next);
              }}
            />
          </ExpoLog>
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
          hands={activity.accompany ? 'right' : 'both'}
          accompany={activity.accompany}
          span={activity.span}
          speed={activity.speed}
          expo
          autoStart
          onResult={finish}
          overlay={outcome && <ExpoResult outcome={outcome} onRetry={play} onOther={toMenu} onNext={nextPerson} />}
        />
      )}

      {phase === 'lesson' && <ExpoLesson key={run} lesson={lesson} onFinish={finishLesson} />}
      {learned && (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ExpoResult learned={lesson.learned} onRetry={() => openLesson(lesson)} onOther={toMenu} onNext={nextPerson} />
        </div>
      )}
    </div>
  );
}

/** El final: las estrellas de lo que se tocó o, en una minilección, lo que se aprendió. */
function ExpoResult({ outcome, learned, onRetry, onOther, onNext }: { outcome?: PracticeOutcome; learned?: string; onRetry: () => void; onOther: () => void; onNext: () => void }) {
  return (
    <section className="tarjeta w-full max-w-3xl" aria-labelledby="resultado">
      <div className="tarjeta-cuerpo space-y-5 p-6">
        <div className="flex flex-wrap items-center gap-8">
          <Bit3D intro={outcome ? resultIntro(outcome.stars, outcome.precision) : resultIntro(3, 1)} className="size-36 shrink-0" />
          <div>
            <h2 id="resultado" className="font-titulo text-4xl font-bold">
              {!outcome ? '¡Bien hecho!' : outcome.passed ? '¡Lo lograste!' : '¡Buen intento!'}
            </h2>
            {outcome ? <Stars count={outcome.stars} /> : <p className="mt-2 max-w-md text-2xl">{learned}</p>}
          </div>
          {outcome && <p className="texto-neon font-datos text-6xl">{Math.round(outcome.precision * 100)}%</p>}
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
function ExpoLog({ log, open, onToggle, onClear, children }: { log: ReturnType<typeof readExpoLog>; open: boolean; onToggle: () => void; onClear: () => void; children: ReactNode }) {
  const [confirming, setConfirming] = useState(false);
  const [picking, setPicking] = useState(false);
  const summary = summarizeExpo(log);
  return (
    <div className="mt-4 text-sm text-texto-2">
      <button type="button" onClick={onToggle} aria-expanded={open} className="hover:text-texto">
        {open ? '▾' : '▸'} Registro del puesto: {summary.visitors} {summary.visitors === 1 ? 'persona' : 'personas'}, {summary.plays} {summary.plays === 1 ? 'actividad terminada' : 'actividades terminadas'}
      </button>
      <button type="button" onClick={() => setPicking(!picking)} aria-expanded={picking} className="ml-8 hover:text-texto">
        {picking ? '▾' : '▸'} Elegir de Mis canciones
      </button>
      {picking && <div className="mt-2">{children}</div>}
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
