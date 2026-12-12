import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { ExpectedNote, ParsedScore } from '../score/timeline';
import { accompanimentAt, createAccompanist, melodyOnly } from './accompanist';
import { planRun } from './session';

const note = (midi: number, startBeats: number, hand: 'right' | 'left'): ExpectedNote => ({ id: `${midi}-${startBeats}`, midi, startBeats, durationBeats: 1, hand, measure: 1 });
const score: ParsedScore = {
  notes: [note(64, 0, 'right'), note(60, 0, 'right'), note(48, 0, 'left'), note(52, 1, 'left'), note(67, 2, 'right'), note(43, 2, 'left')],
  measures: [{ number: 1, startBeats: 0, beats: 4 }],
  timeSignature: { beats: 4, beatType: 4 },
};
const plan = planRun(melodyOnly(score).notes, score.measures, { from: 1, to: 1, hands: 'right' });

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it('a quien toca solo se le pide la nota más aguda; lo demás lo toca Bit', () => {
  expect(plan.expected.map((item) => item.midi)).toEqual([64, 67]);
  expect(accompanimentAt(plan, 0).map((item) => item.midi)).toEqual([60, 48, 52]);
  expect(accompanimentAt(plan, 2).map((item) => item.midi)).toEqual([43]);
});

it('cada golpe suena en su tiempo y calla al anterior; si nadie sigue, se apaga', () => {
  const log: string[] = [];
  const bit = createAccompanist((midi, _, on) => log.push(`${on ? '+' : '-'}${midi}`));
  bit.follow(plan, 0, 60);
  expect(log).toEqual(['+60', '+48']);
  vi.advanceTimersByTime(1000);
  expect(log.slice(2)).toEqual(['-60', '-48', '+52']);
  vi.advanceTimersByTime(6000);
  expect(log.at(-1)).toBe('-52');
});

it('si la siguiente nota llega antes, el golpe pendiente ya no suena', () => {
  const on: number[] = [];
  const bit = createAccompanist((midi, _, pressed) => pressed && on.push(midi));
  bit.follow(plan, 0, 60);
  bit.follow(plan, 2, 60);
  vi.advanceTimersByTime(10000);
  expect(on).toEqual([60, 48, 43]);
  bit.stop();
});
