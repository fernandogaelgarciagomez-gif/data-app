// Nivel de Bit = unidades completadas del perfil activo (docs/modulos/09-progreso.md, "Evolución de Bit").
import { useEffect, useMemo, useState } from 'react';
import { loadUnits, type Unit } from '../lessons/content';
import { useProgressStore } from '../progress/progress';
import { completedUnits } from '../progress/rules';

export function useBitLevel(): number {
  const [units, setUnits] = useState<Unit[]>([]);
  const lessons = useProgressStore((state) => state.lessons);

  useEffect(() => {
    loadUnits().then(setUnits, () => setUnits([]));
  }, []);

  return useMemo(() => {
    const completed = new Set(Object.values(lessons).filter((item) => item.completada).map((item) => item.leccionId));
    return completedUnits(units, completed).length;
  }, [units, lessons]);
}
