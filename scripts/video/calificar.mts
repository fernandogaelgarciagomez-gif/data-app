// Califica nota por nota lo leído (lecturas/<id>.json) contra las notas exactas de cada video del manifiesto.
// uso: MANIFIESTO=manifiesto2.json node --import ./scripts/video/ts-hooks.mjs scripts/video/calificar.mts
// Correcta = misma altura e inicio a ±50 ms, una a una. Con «octava libre» se permite un corrimiento de octavas para todo el video
// (el alumno lo corrige con un botón). También: duración (error ≤ 20 % o ≤ 50 ms), mano, tempo y compases de la partitura final.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const { arrange } = await import(new URL('../../src/mp3/arrange.ts', import.meta.url).href);
const TRABAJO = pathToFileURL((process.env.TRABAJO ?? fileURLToPath(new URL('../../referencias/video/medicion', import.meta.url))) + '/');

type Note = { midi: number; start: number; duration: number; hand?: string };
const manifest = JSON.parse(readFileSync(new URL('./' + (process.env.MANIFIESTO ?? 'manifiesto.json'), TRABAJO), 'utf8'));

/** Empareja una a una por misma altura y cercanía de inicio (primero los pares más cercanos). */
function match(truth: Note[], read: Note[], shift: number, tolerance: number) {
  const pairs: { t: number; r: number; d: number }[] = [];
  truth.forEach((a, t) => read.forEach((b, r) => {
    const d = Math.abs(a.start - b.start);
    if (a.midi === b.midi + shift && d <= tolerance) pairs.push({ t, r, d });
  }));
  pairs.sort((x, y) => x.d - y.d);
  const usedT = new Set<number>();
  const usedR = new Set<number>();
  const out: { t: number; r: number }[] = [];
  for (const p of pairs) {
    if (usedT.has(p.t) || usedR.has(p.r)) continue;
    usedT.add(p.t);
    usedR.add(p.r);
    out.push(p);
  }
  return out;
}

const rows: any[] = [];
for (const item of manifest) {
  if (!existsSync(new URL(`./${process.env.SALIDA ?? 'lecturas'}/${item.id}.json`, TRABAJO))) continue;
  const reading = JSON.parse(readFileSync(new URL(`./${process.env.SALIDA ?? 'lecturas'}/${item.id}.json`, TRABAJO), 'utf8'));
  const truth: Note[] = item.notes;
  const row: any = { id: item.id, style: item.styleId, kind: item.kind, truth: truth.length };
  if (reading.error || !reading.keyboards?.[0]) {
    Object.assign(row, { error: reading.error ?? 'sin teclado', read: 0, tp: 0, tpExact: 0, precision: 0, recall: 0, f1: 0, exactF1: 0 });
    rows.push(row);
    continue;
  }
  const k = reading.keyboards[0];
  const read: Note[] = k.notes;
  // Octava libre: el corrimiento con más aciertos
  let best = 0;
  let bestCount = -1;
  for (const shift of [-24, -12, 0, 12, 24]) {
    const n = match(truth, read, shift, 0.05).length;
    if (n > bestCount || (n === bestCount && shift === 0)) {
      best = shift;
      bestCount = n;
    }
  }
  const m = match(truth, read, best, 0.05);
  const exact = match(truth, read, 0, 0.05);
  const loose = match(truth, read, best, 0.1);
  const pr = (tp: number) => {
    const precision = read.length ? tp / read.length : 0;
    const recall = tp / truth.length;
    return { precision, recall, f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0 };
  };
  const main = pr(m.length);
  const durOk = m.filter(({ t, r }) => Math.abs(truth[t].duration - read[r].duration) <= Math.max(0.05, 0.2 * truth[t].duration)).length;
  const withHand = m.filter(({ r }) => read[r].hand);
  const handOk = withHand.filter(({ t, r }) => read[r].hand === truth[t].hand).length;
  let score: any = null;
  try {
    score = arrange(read.map((n) => ({ ...n, amplitude: 1 })), { title: 'x', kind: 'piano', level: 'completo', simplify: false, exact: k.byBlocks, fromVideo: true });
  } catch {}
  const ratio = score ? score.bpm / item.tempo : 0;
  const tempo = !score ? 'sin partitura' : Math.abs(ratio - 1) <= 0.03 ? 'bien' : Math.abs(ratio - 2) <= 0.06 ? 'doble' : Math.abs(ratio - 0.5) <= 0.015 ? 'mitad' : 'mal';
  Object.assign(row, {
    read: read.length, byBlocks: k.byBlocks, shift: best, tp: m.length, tpExact: exact.length, tpLoose: loose.length,
    precision: main.precision, recall: main.recall, f1: main.f1,
    exactF1: pr(exact.length).f1, looseF1: pr(loose.length).f1,
    duration: m.length ? durOk / m.length : 0, hand: withHand.length ? handOk / withHand.length : null,
    bpm: score?.bpm, trueBpm: item.tempo, tempo, beats: score?.beats, trueBeats: item.beats, wrongMeter: score ? score.beats !== item.beats : null,
  });
  rows.push(row);
}
writeFileSync(new URL('./resultados-' + (process.env.MANIFIESTO ?? 'manifiesto.json'), TRABAJO), JSON.stringify(rows, null, 1));

const pct = (x: number | null | undefined) => (x == null ? '  —  ' : (100 * x).toFixed(1).padStart(5));
console.log('video'.padEnd(24), 'modo    verd leídas | prec  recup   F1  | exacta dur.  mano | octava tempo (leído/real) compás');
for (const r of rows) {
  if (r.error) { console.log(r.id.padEnd(24), 'ERROR', r.error); continue; }
  console.log(r.id.padEnd(24), (r.byBlocks ? 'bloques' : 'teclas ').padEnd(7), String(r.truth).padStart(4), String(r.read).padStart(5), '|', pct(r.precision), pct(r.recall), pct(r.f1), '|', pct(r.exactF1), pct(r.duration), pct(r.hand), '|', String(r.shift).padStart(4), `  ${r.tempo} (${r.bpm}/${Math.round(r.trueBpm)})`, r.wrongMeter ? `mal ${r.beats}/4` : 'bien');
}
const sum = (list: any[]) => {
  const truth = list.reduce((a, r) => a + r.truth, 0);
  const read = list.reduce((a, r) => a + r.read, 0);
  const tp = list.reduce((a, r) => a + r.tp, 0);
  const p = read ? tp / read : 0;
  const q = tp / truth;
  return { p, q, f: p + q ? (2 * p * q) / (p + q) : 0 };
};
const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const report = (name: string, list: any[]) => {
  const s = sum(list);
  console.log(`${name.padEnd(36)} videos ${String(list.length).padStart(2)} | precisión ${pct(s.p)} recuperación ${pct(s.q)} F1 ${pct(s.f)} | F1 mediano ${pct(median(list.map((r) => r.f1)))} | F1≥90: ${list.filter((r) => r.f1 >= 0.9).length}/${list.length}`);
};
console.log('');
report('todos', rows);
report('piezas fáciles', rows.filter((r) => r.kind === 'facil'));
report('piezas densas', rows.filter((r) => r.kind === 'densa'));
report('con bloques de color (sin blancos ni solo teclas)', rows.filter((r) => !['blancos', 'solo-teclas'].includes(r.style)));
const styles = [...new Set(rows.map((r) => r.style))];
for (const s of styles) report('  ' + s, rows.filter((r) => r.style === s));
