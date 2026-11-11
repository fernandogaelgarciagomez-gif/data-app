// Corre el lector (readFrames de src/video/read.ts, el mismo de la app) sobre los cuadros guardados por volcar.cjs.
// Guarda las notas en <sal>/notas.json; con --capturas, cuadros con lo leído dibujado encima (teclado, zona, bloques
// vistos y dónde deberían verse los bloques según las notas), para revisar a ojo un video sin partitura de referencia.
// uso: node --import ./scripts/video/ts-hooks.mjs scripts/video/leer.mts <carpeta de cuadros> [--capturas 100,200] [--sal carpeta]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { readPng, type Frame } from './png.mts';
const FPS = 20;
const dir = process.argv[2];
const arg = (name: string) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : undefined; };
const info = JSON.parse(readFileSync(`${dir}/info.json`, 'utf8'));
const frameAt = (f: number) => readPng(`${dir}/c${String(Math.max(0, Math.min(info.total - 1, f))).padStart(5, '0')}.png`);
// Solo se guardaron los primeros `total` cuadros: el video, para el lector, dura eso
const seconds = info.total / FPS;
const whole = Math.abs(info.total - Math.floor(info.seconds * FPS)) <= 1;

let out: any[]; let background: Frame; let changing = false; const rawBlocks: any[][] = [];
const C = await import(new URL('../../src/video/cascade.ts', import.meta.url).href);
const R = await import(new URL('../../src/video/read.ts', import.meta.url).href);
// Los 41 cuadros de muestra se guardaron con la duración real; si el volcado está completo se usan esos mismos
const source = {
  seconds: whole ? info.seconds : seconds,
  frame: async (t: number) => {
    if (whole) { const i = (t / info.seconds) * 41 - 0.5; if (Math.abs(i - Math.round(i)) < 1e-6 && Math.round(i) >= 0 && Math.round(i) < 41) return readPng(`${dir}/m${String(Math.round(i)).padStart(2, '0')}.png`); }
    return frameAt(Math.round(t * FPS));
  },
};
try {
  const reading = await R.readFrames(source, () => {});
  out = reading.keyboards.slice(0, 1); background = reading.background; changing = reading.changingBackground;
} catch (e: any) { console.log(dir, 'ERROR', e.message); process.exit(0); }
const k = out![0];
if (!k) { console.log(dir, 'SIN TECLADO'); process.exit(0); }
const kb = k.keyboard;
console.log(`${dir}: ${info.width}x${info.height} ${info.total} cuadros; ${k.notes.length} notas, ${k.byBlocks ? 'bloques' : 'teclas'}${k.handsByColor ? ', manos por color' : ''}${changing ? ', FONDO CAMBIA' : ''}, teclas ${kb.keys[0].midi}-${kb.keys.at(-1).midi} (${kb.keys.length}), blanca ${kb.whiteWidth.toFixed(1)}, teclado y=${kb.top}-${kb.blackBottom}, fallGap ${kb.fallGap}, zona ${k.zone ? k.zone.top + '-' + k.zone.bottom : 'no'}, vel ${k.speed?.toFixed(2) ?? '-'}, ${kb.dullBlocks ? 'color apagado' : kb.colorBlocks ? 'color' : kb.plainBlocks ? 'sin color' : '?'}`);
const sal = arg('sal') ?? dir;
mkdirSync(sal, { recursive: true });
writeFileSync(`${sal}/notas.json`, JSON.stringify({ seconds: info.seconds, keyboards: out!.map((x: any) => ({ notes: x.notes, byBlocks: x.byBlocks, handsByColor: x.handsByColor, zone: x.zone, speed: x.speed })) }));

// ---- Los bloques de cada cuadro, para las capturas y la medida (con el fondo principal; no vale con fondo que cambia)
const wantShots = (arg('capturas') ?? '').split(',').filter(Boolean).map(Number).filter((f) => f < info.total);
const wantMetric = !process.env.SIN_MEDIDA && k.zone && k.speed && !changing;
if ((wantShots.length || wantMetric) && k.zone) {
  for (let f = 0; f < info.total; f++) { const frame = frameAt(f); rawBlocks.push(C.keyboardVisible(frame, background!, kb) ? C.zoneBlocks(frame, background!, kb, k.zone) : []); }
}

function writePng(file: string, width: number, height: number, rgba: Uint8Array) {
  const crcTable = new Uint32Array(256).map((_, n) => { let c = n; for (let i = 0; i < 8; i++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (name: string, body: Buffer) => { const head = Buffer.alloc(4); head.writeUInt32BE(body.length); const nb = Buffer.concat([Buffer.from(name, 'latin1'), body]); const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(nb)); return Buffer.concat([head, nb, tail]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * width * 4, width * 4).copy(raw, y * (width * 4 + 1) + 1);
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
const S = 2;
function shot(f: number) {
  const frame = frameAt(f);
  const W = frame.width * S; const H = frame.height * S;
  const img = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = ((y >> 1) * frame.width + (x >> 1)) * 4; const d = (y * W + x) * 4; img[d] = frame.data[s]; img[d + 1] = frame.data[s + 1]; img[d + 2] = frame.data[s + 2]; img[d + 3] = 255; }
  const px = (x: number, y: number, c: number[]) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const d = (y * W + x) * 4; img[d] = c[0]; img[d + 1] = c[1]; img[d + 2] = c[2]; };
  const rect = (x0: number, y0: number, x1: number, y1: number, c: number[]) => { for (let x = x0; x <= x1; x++) { px(x, y0, c); px(x, y1, c); } for (let y = y0; y <= y1; y++) { px(x0, y, c); px(x1, y, c); } };
  if (k.zone) rect(0, k.zone.top * S, W - 1, k.zone.bottom * S + 1, [255, 255, 255]);
  rect(0, kb.top * S, W - 1, kb.blackBottom * S, [255, 0, 255]);
  for (const key of kb.keys) { const c = key.midi === 60 ? [255, 0, 255] : key.pitchClass === 0 ? [0, 255, 255] : key.black ? [255, 160, 0] : [0, 160, 0]; rect(key.x * S - 1, key.y * S - 1, key.x * S + 1, key.y * S + 1, c); }
  // Bloques que vio zoneBlocks en este cuadro: una raya cian a la izquierda de cada uno
  if (k.zone && rawBlocks[f]) for (const b of rawBlocks[f]) { const key = kb.keys[b.key]; const x = (key.x - kb.whiteWidth * 0.5) * S; for (let y = (k.zone.top + b.top) * S; y <= (k.zone.top + b.bottom) * S + 1; y++) { px(x, y, [0, 255, 255]); px(x + 1, y, [0, 255, 255]); } }
  if (k.speed) {
    const t = f / FPS; const byMidi = new Map(kb.keys.map((key: any) => [key.midi, key]));
    for (const n of k.notes) {
      const key: any = byMidi.get(n.midi);
      const bottom = kb.top - 1 - (n.start - t) * FPS * k.speed; const top = kb.top - (n.start + n.duration - t) * FPS * k.speed;
      if (bottom < 0 || top > kb.top) continue;
      const half = (key.black ? kb.whiteWidth * 0.3 : kb.whiteWidth * 0.45) * S;
      rect(Math.round(key.x * S - half), Math.round(Math.max(top, 0) * S), Math.round(key.x * S + half), Math.round(Math.min(bottom, kb.top) * S), n.hand === 'left' ? [255, 0, 0] : [255, 255, 0]);
    }
  }
  writePng(`${sal}/cap-${String(f).padStart(5, '0')}.png`, W, H, img);
}
for (const f of wantShots) shot(f);

// ---- Cobertura y precisión contra los bloques vistos (sin partitura de referencia)
// Cobertura: de las filas de bloque vistas que caen (sin lo quieto), cuántas explica alguna nota. Precisión: de las filas
// que predicen las notas dentro de la zona, cuántas se ven. Lo que queda sin explicar se lista por tecla y segundo.
if (wantMetric) {
  const rows = k.zone.bottom - k.zone.top + 1;
  const byMidi = new Map<number, number>(kb.keys.map((key: any, i: number) => [key.midi, i]));
  let seen = 0, explained = 0, predicted = 0, confirmed = 0;
  const lost = new Map<string, number>(); const extra = new Map<string, number>();
  const clean = C.dropStatic(C.cutAtCeiling(rawBlocks, rows));
  for (let f = 0; f < info.total; f++) {
    const t = f / FPS;
    const see = new Map<number, Uint8Array>(); const pre = new Map<number, Uint8Array>(); const raw = new Map<number, Uint8Array>();
    for (const b of clean[f]) { const a = see.get(b.key) ?? see.set(b.key, new Uint8Array(rows)).get(b.key)!; for (let r = b.top; r <= b.bottom; r++) a[r] = 1; }
    for (const b of rawBlocks[f]) { const a = raw.get(b.key) ?? raw.set(b.key, new Uint8Array(rows)).get(b.key)!; for (let r = b.top; r <= b.bottom; r++) a[r] = 1; }
    for (const n of k.notes) {
      const bottom = Math.round(kb.top - 1 - (n.start - t) * FPS * k.speed) - k.zone.top; const top = Math.round(kb.top - (n.start + n.duration - t) * FPS * k.speed) - k.zone.top;
      if (bottom < 0 || top >= rows) continue;
      const key = byMidi.get(n.midi)!; const a = pre.get(key) ?? pre.set(key, new Uint8Array(rows)).get(key)!;
      for (let r = Math.max(0, top); r <= Math.min(rows - 1, bottom); r++) a[r] = 1;
    }
    for (const [key, a] of see) { const p = pre.get(key); let miss = 0; for (let r = 0; r < rows; r++) if (a[r]) { seen++; if (p?.[r]) explained++; else miss++; } if (miss > 3) { const id = `${kb.keys[key].midi}@${Math.floor(t)}`; lost.set(id, (lost.get(id) ?? 0) + miss); } }
    for (const [key, p] of pre) { const a = raw.get(key); let miss = 0; for (let r = 0; r < rows; r++) if (p[r]) { predicted++; if (a?.[r]) confirmed++; else miss++; } if (miss > 3) { const id = `${kb.keys[key].midi}@${Math.floor(t)}`; extra.set(id, (extra.get(id) ?? 0) + miss); } }
  }
  const top = (m: Map<string, number>) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([key, n]) => `${key}(${n})`).join(' ');
  console.log(`   cobertura ${(100 * explained / Math.max(1, seen)).toFixed(1)} %  precisión ${(100 * confirmed / Math.max(1, predicted)).toFixed(1)} %`);
  console.log('   vistos sin nota (midi@seg):', top(lost));
  console.log('   notas sin bloque:', top(extra));
}
