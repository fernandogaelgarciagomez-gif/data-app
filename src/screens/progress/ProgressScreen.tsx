import { useEffect, useMemo, useRef, useState } from 'react';
import { loadUnits, type Unit } from '../../lessons/content';
import { exportProgress, importProgress, toastError, useProgressStore } from '../../progress/progress';
import { ACHIEVEMENTS, BIT_UPGRADES, completedUnits, lastDays, localDay, streakDays } from '../../progress/rules';
import { Bit3D } from '../../ui/Bit3D';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { userMessage } from '../../errors';
import { FitBox } from '../../ui/FitBox';
import { Screen } from '../../ui/Screen';
import { Tabs } from '../../ui/Tabs';

type ProgressView = 'semana' | 'logros' | 'respaldo';

const WEEKDAYS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

function weekday(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return WEEKDAYS[new Date(year, month - 1, date).getDay()];
}

/** Progreso (docs/modulos/09-progreso.md): racha, minutos de la semana, lecciones, logros, Bit y respaldo. */
export function ProgressScreen() {
  const progress = useProgressStore();
  const [units, setUnits] = useState<Unit[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [view, setView] = useState<ProgressView>('semana');
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadUnits().then(setUnits, () => setUnits([]));
  }, []);

  const today = localDay(Date.now());
  const week = lastDays(progress.days, today);
  const maxMinutes = Math.max(15, ...week.map((day) => day.minutos));
  const completed = useMemo(
    () => new Set(Object.values(progress.lessons).filter((item) => item.completada).map((item) => item.leccionId)),
    [progress.lessons],
  );
  const unitsDone = completedUnits(units, completed);
  const totalLessons = units.reduce((sum, unit) => sum + unit.lecciones.length, 0);
  const stars = Object.values(progress.lessons).reduce((sum, item) => sum + item.estrellas, 0);
  const weekMinutes = Math.round(week.reduce((sum, day) => sum + day.minutos, 0));

  const download = async () => {
    const json = await exportProgress();
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `data-progreso-${today}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const upload = async (file: File) => {
    try {
      await importProgress(await file.text());
      setMessage('Progreso importado.');
    } catch (error) {
      setMessage(userMessage(error, 'No se pudo importar el archivo.'));
    }
  };

  const summary = [
    { value: streakDays(progress.days, today), label: 'días de racha' },
    { value: weekMinutes, label: 'minutos esta semana' },
    { value: `${completed.size}/${totalLessons || '…'}`, label: 'lecciones' },
    { value: stars, label: 'estrellas' },
  ];
  const earned = ACHIEVEMENTS.filter((achievement) => progress.achievements[achievement.id]).length;

  return (
    <Screen
      label="Tu avance"
      title="Progreso"
      layout="fill"
      actions={
        <dl className="flex gap-6" aria-label="Resumen">
          {summary.map((stat) => (
            <div key={stat.label} className="border-l-2 border-primario/60 pl-3">
              <dd className="font-datos text-2xl text-texto">{stat.value}</dd>
              <dt className="etiqueta">{stat.label}</dt>
            </div>
          ))}
        </dl>
      }
    >
      {/* Tres pestañas en lugar de una página larga: cada una cabe en la ventana */}
      <Tabs
        label="Progreso"
        fill
        selected={view}
        onSelect={setView}
        tabs={[
          { id: 'semana', label: 'Tu semana' },
          { id: 'logros', label: `Logros ${earned}/${ACHIEVEMENTS.length}` },
          { id: 'respaldo', label: 'Respaldo' },
        ]}
      >
        <FitBox>
          {view === 'semana' && (
            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
              <Card title="Minutos por día">
                <div className="flex h-44 items-end gap-3">
                  {week.map((day) => (
                    <div key={day.fecha} className="flex flex-1 flex-col items-center gap-1">
                      <span className="font-datos text-sm text-texto-2">{Math.round(day.minutos)}</span>
                      <div
                        className={`w-full rounded-t ${day.minutos >= 5 ? 'bg-gradient-to-t from-primario to-secundario' : 'bg-linea'}`}
                        style={{ height: `${Math.max(3, (day.minutos / maxMinutes) * 120)}px` }}
                        title={`${day.fecha}: ${Math.round(day.minutos)} min`}
                      />
                      <span className={`font-datos text-sm ${day.fecha === today ? 'text-acento' : 'text-texto-2'}`}>{weekday(day.fecha)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-sm text-texto-2">Un día cuenta para la racha con 5 minutos tocando.</p>
              </Card>

              <Card title="Bit" delay={80}>
                <Bit3D level={unitsDone.length} className="mx-auto size-56" />
                <p className="mt-2 text-center text-sm text-texto-2">
                  {unitsDone.length === 0
                    ? 'Completa la Unidad 1 para darle a Bit su primera mejora: antena con luz.'
                    : `Mejoras: ${BIT_UPGRADES.slice(0, unitsDone.length).join(', ')}.`}
                </p>
              </Card>
            </div>
          )}

          {view === 'logros' && (
            <div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ACHIEVEMENTS.map((achievement) => {
                  const date = progress.achievements[achievement.id];
                  return (
                    <div key={achievement.id} className={`flex items-start gap-3 rounded-md border p-3 ${date ? 'border-tarde/60 bg-tarde/10' : 'border-linea opacity-60'}`}>
                      <span className={`text-2xl ${date ? 'text-tarde drop-shadow-[0_0_8px_var(--color-tarde)]' : 'text-linea'}`}>★</span>
                      <div>
                        <p className="font-titulo font-semibold">{achievement.titulo}</p>
                        <p className="text-sm text-texto-2">{date ? `Desde el ${new Date(date).toLocaleDateString('es-MX')}` : achievement.condicion}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-texto-2">Investigador llega con la lectura de PDF.</p>
            </div>
          )}

          {view === 'respaldo' && (
            <Card title="Respaldo">
              <p className="text-sm text-texto-2">Tu progreso vive en este navegador. Guarda un respaldo para llevarlo a otra computadora.</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <Button variant="secondary" onClick={() => void download().catch(toastError('No se pudo exportar tu progreso.'))}>
                  Exportar mi progreso
                </Button>
                <Button variant="secondary" onClick={() => fileInput.current?.click()}>
                  Importar progreso
                </Button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void upload(file);
                    event.target.value = '';
                  }}
                />
                {message && <p className="text-sm text-acento">{message}</p>}
              </div>
              <p className="mt-2 text-sm text-texto-2">Importar reemplaza el progreso del perfil activo.</p>
            </Card>
          )}
        </FitBox>
      </Tabs>
    </Screen>
  );
}
