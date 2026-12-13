// El mapa de una canción en Aprender paso a paso: una pestaña por nivel, con sus partes y los pasos de cada una. Nada está
// bloqueado: se entra directo a donde uno quiera.
import { useState } from 'react';
import { locateStep, type AutoBlock, type AutoLesson } from '../../practice/autoLesson';
import { Tabs } from '../../ui/Tabs';

type LevelMapProps = {
  lesson: AutoLesson;
  /** El paso en que va. */
  index: number;
  isDone: (step: number) => boolean;
  onPick: (step: number) => void;
};

const spanText = ({ from, to }: { from: number; to: number }) => (from === to ? `compás ${from}` : `compases ${from}–${to}`);

export function LevelMap({ lesson, index, isDone, onPick }: LevelMapProps) {
  const [selected, setSelected] = useState(() => String(locateStep(lesson, index).level));
  const level = lesson.levels[Number(selected)];

  const card = (block: AutoBlock) => {
    const done = block.steps.filter(isDone).length;
    const complete = done === block.steps.length;
    const here = block.steps.includes(index);
    return (
      <section
        key={block.title}
        aria-label={block.title}
        className={`flex flex-col rounded-lg border p-4 ${here ? 'border-acento bg-acento/5' : complete ? 'border-ok/50' : 'border-linea'}`}
      >
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-titulo text-lg font-bold">{block.title}</h2>
          <span className={`whitespace-nowrap font-datos text-sm ${complete ? 'text-ok' : 'text-texto-2'}`}>{complete ? '✓ Completa' : `${done} de ${block.steps.length}`}</span>
        </div>
        <p className="font-datos text-sm text-texto-2">{spanText(block)}</p>
        <ol className="mt-3 space-y-1">
          {block.steps.map((step, i) => (
            <li key={step}>
              <button
                type="button"
                onClick={() => onPick(step)}
                aria-current={step === index ? 'step' : undefined}
                className={`flex w-full items-baseline gap-2 rounded-md px-2 py-1 text-left text-sm transition hover:bg-primario/15 ${step === index ? 'text-acento' : isDone(step) ? 'text-texto' : 'text-texto-2'}`}
              >
                <span className={`w-5 shrink-0 text-center font-datos ${isDone(step) ? 'text-ok' : ''}`}>{isDone(step) ? '✓' : i + 1}</span>
                {lesson.steps[step].title}
              </button>
            </li>
          ))}
        </ol>
      </section>
    );
  };

  return (
    <Tabs
      fill
      label="Niveles de la canción"
      selected={selected}
      onSelect={setSelected}
      tabs={lesson.levels.map(({ title, blocks }, i) => ({
        id: String(i),
        label: title,
        badge: blocks.every((block) => block.steps.every(isDone)) ? <span className="text-ok">✓</span> : undefined,
      }))}
    >
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        <p className="mb-3 font-datos text-sm text-texto-2">
          {level.title} · {spanText(level)}
        </p>
        <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">{level.blocks.map(card)}</div>
      </div>
    </Tabs>
  );
}
