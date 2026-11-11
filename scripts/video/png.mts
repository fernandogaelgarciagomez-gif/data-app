// Lee un PNG de 8 bits (RGB o RGBA, sin entrelazar) a un cuadro RGBA.
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
export type Frame = { width: number; height: number; data: Uint8ClampedArray };
export function readPng(file: string): Frame {
  const b = readFileSync(file);
  let p = 8; let width = 0; let height = 0; let type = 6; const idat: Buffer[] = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p); const name = b.toString('latin1', p + 4, p + 8); const body = b.subarray(p + 8, p + 8 + len);
    if (name === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); type = body[9]; if (body[8] !== 8 || body[12] !== 0 || (type !== 6 && type !== 2)) throw new Error('PNG no soportado ' + file); }
    else if (name === 'IDAT') idat.push(body);
    p += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3; const raw = inflateSync(Buffer.concat(idat)); const stride = width * bpp;
  const out = new Uint8ClampedArray(width * height * 4); const prev = new Uint8Array(stride); const cur = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)]; const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? cur[x - bpp] : 0; const up = prev[x]; const c = x >= bpp ? prev[x - bpp] : 0; let v = line[x];
      if (f === 1) v += a; else if (f === 2) v += up; else if (f === 3) v += (a + up) >> 1;
      else if (f === 4) { const pa = Math.abs(up - c); const pb = Math.abs(a - c); const pc = Math.abs(a + up - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[x] = v & 255;
    }
    for (let x = 0; x < width; x++) { const o = (y * width + x) * 4; out[o] = cur[x * bpp]; out[o + 1] = cur[x * bpp + 1]; out[o + 2] = cur[x * bpp + 2]; out[o + 3] = 255; }
    prev.set(cur);
  }
  return { width, height, data: out };
}
