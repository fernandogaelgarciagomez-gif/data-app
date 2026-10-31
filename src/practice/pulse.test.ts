import { describe, expect, it } from 'vitest';
import { gridOffset, judgePulse, pulseSummary } from './pulse';

const BEGINNER = { onTime: 100, late: 250 };

describe('revisar el pulso', () => {
  it('compara la nota con el pulso más cercano, antes o después', () => {
    // Pulsos cada 1000 ms; el último sonó en 5000
    expect(gridOffset(5040, 5000, 1000)).toBe(40);
    expect(gridOffset(5930, 5000, 1000)).toBe(-70);
    expect(gridOffset(6020, 5000, 1000)).toBe(20);
  });

  it('con subdivisión compara con la corchea más cercana', () => {
    expect(gridOffset(5480, 5000, 1000, 2)).toBe(-20);
    expect(gridOffset(5480, 5000, 1000, 1)).toBe(480);
  });

  it('clasifica a tiempo, adelantada, atrasada y fuera de tiempo', () => {
    expect(judgePulse(60, BEGINNER, 1000)).toBe('on-time');
    expect(judgePulse(-150, BEGINNER, 1000)).toBe('early');
    expect(judgePulse(180, BEGINNER, 1000)).toBe('late');
    expect(judgePulse(300, BEGINNER, 1000)).toBe('off');
  });

  it('a tempo rápido las ventanas se achican para no encimarse', () => {
    // Semicorcheas a 120 BPM: 125 ms entre golpes → a tiempo hasta ~42 ms
    expect(judgePulse(60, BEGINNER, 125)).toBe('late');
    expect(judgePulse(30, BEGINNER, 125)).toBe('on-time');
  });

  it('resume si te adelantas, te atrasas o vas parejo', () => {
    const early = pulseSummary([
      { offset: -40, verdict: 'on-time' },
      { offset: -30, verdict: 'on-time' },
      { offset: -150, verdict: 'early' },
      { offset: 400, verdict: 'off' },
    ]);
    expect(early.count).toBe(4);
    expect(early.onTime).toBe(0.5);
    expect(early.mean).toBeCloseTo(-73.3, 0);
    expect(early.tendency).toBe('adelantas');
    expect(pulseSummary([{ offset: 5, verdict: 'on-time' }, { offset: -5, verdict: 'on-time' }])).toMatchObject({ tendency: 'parejo', spread: 5 });
    expect(pulseSummary([]).count).toBe(0);
  });
});
