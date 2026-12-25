import { useEffect, useState } from 'react';
import { hardMeasures, type HardMeasure } from '../practice/hardSpots';
import { songAttempts, useProgressStore } from './progress';

/** Los compases difíciles de una canción; se vuelven a buscar al guardar un intento. null mientras se leen. */
export function useHardMeasures(scoreId: string | undefined, numbers: number[] | null): HardMeasure[] | null {
  const profileId = useProgressStore((state) => state.profileId);
  const saved = useProgressStore((state) => state.attemptsSaved);
  const [hard, setHard] = useState<HardMeasure[] | null>(null);
  useEffect(() => {
    if (!scoreId || !numbers || profileId === null) return setHard(null);
    let cancelled = false;
    songAttempts(scoreId).then(
      (attempts) => !cancelled && setHard(hardMeasures(attempts, numbers, Date.now())),
      () => !cancelled && setHard([]),
    );
    return () => {
      cancelled = true;
    };
  }, [scoreId, numbers, profileId, saved]);
  return hard;
}
