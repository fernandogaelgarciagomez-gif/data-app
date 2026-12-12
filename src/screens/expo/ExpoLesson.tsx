import { useEffect, useState } from 'react';
import type { ExpoLesson as ExpoLessonType } from '../../expo/lessons';
import { useSettingsStore } from '../../state/settingsStore';
import { narrate, stopNarration } from '../../audio/narration';
import { AdvanceNotice, useAutoAdvance } from '../../ui/AutoAdvance';
import { Button } from '../../ui/Button';
import { FitBox } from '../../ui/FitBox';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { MiniBit } from '../../ui/MiniBit';
import { usePianoControl } from '../../ui/usePianoControl';
import { ExplanationStep, PruebaloStep, ReadingStep } from '../lesson/Steps';

const ADVANCE_S = 2;

/** Una minilección: los pasos de las lecciones, uno tras otro. Aquí siempre avanza sola, sin importar Ajustes ni con qué se toque. */
export function ExpoLesson({ lesson, onFinish }: { lesson: ExpoLessonType; onFinish: () => void }) {
  const [index, setIndex] = useState(0);
  const [visit, setVisit] = useState(0);
  const [done, setDone] = useState(false);
  const [solved, setSolved] = useState(0);
  const narration = useSettingsStore((state) => state.narration);
  const step = lesson.steps[index];

  const goTo = (next: number) => {
    setIndex(next);
    setVisit((count) => count + 1);
    setDone(false);
    setSolved(0);
  };
  const advance = () => {
    if (!done) return;
    if (index === lesson.steps.length - 1) onFinish();
    else goTo(index + 1);
  };
  // Resolverlo otra vez no vuelve a empezar la cuenta
  const solve = () => {
    setDone(true);
    setSolved(1);
  };
  const countdown = useAutoAdvance(solved, ADVANCE_S, advance, true);
  usePianoControl(done, { onHighest: advance, onLowest: () => step.tipo === 'explicacion' && goTo(index) });

  // En la ruta las instrucciones se leen; aquí Bit también las dice, porque la visita no conoce la pantalla
  const spoken = step.tipo === 'pruebalo' ? step.instruccion : null;
  useEffect(() => {
    if (!narration || spoken === null) return;
    narrate(spoken);
    return stopNarration;
  }, [narration, spoken]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 gap-1" role="img" aria-label={`Paso ${index + 1} de ${lesson.steps.length}`}>
        {lesson.steps.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i === index ? 'bg-acento shadow-[0_0_8px_var(--color-acento)]' : i < index ? 'bg-primario' : 'bg-linea'}`} />
        ))}
      </div>
      <section className="tarjeta min-h-0 flex-1">
        <div className="tarjeta-cuerpo flex h-full flex-col">
          {step.tipo !== 'explicacion' && <MiniBit size="size-20" className="absolute right-6 top-3 z-10" />}
          <FitBox>
            <div key={visit} className={`mx-auto animate-entrar px-6 py-5 ${step.tipo === 'explicacion' ? 'max-w-5xl' : 'max-w-3xl'}`}>
              {step.tipo === 'explicacion' && <ExplanationStep step={step} done={done} onComplete={() => setDone(true)} onReady={solve} />}
              {step.tipo === 'pruebalo' && <PruebaloStep step={step} done={done} onComplete={solve} />}
              {step.tipo === 'lectura' && <ReadingStep step={step} done={done} onComplete={solve} />}
            </div>
          </FitBox>
        </div>
      </section>
      <LiveKeyboard compact />
      <div className="flex shrink-0 items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => goTo(index - 1)} disabled={index === 0}>
          ◀ Anterior
        </Button>
        <AdvanceNotice always countdown={countdown} help={done ? 'En el piano: la tecla más aguda avanza.' : ''} />
        <Button onClick={advance} disabled={!done}>
          Siguiente ▶
        </Button>
      </div>
    </div>
  );
}
