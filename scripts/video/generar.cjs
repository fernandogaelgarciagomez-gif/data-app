// Genera videos WebM (VP8) de notas que caen, con notas conocidas, en varios estilos. Guarda videos/<id>.webm,
// muestras/<id>.jpg y manifiesto<SET>.json en la carpeta de trabajo (docs/modulos/13-video-a-partitura.md, «Cómo medir»).
// uso: node scripts/video/generar.cjs            (el primer conjunto)      SET=2 … SET=7 para los demás
const { chromium } = require('@playwright/test');
const fs = require('fs');
const TRABAJO = process.env.TRABAJO ?? require('path').join(__dirname, '../../referencias/video/medicion');
const { parse } = require('./verdad.cjs');

const LEAD = 2.5; // segundos antes de la primera nota
const TAIL = 1.5;
const MAX_SECONDS = 30;

// Pieza densa con semilla: derecha en corcheas y semicorcheas con notas repetidas y alteraciones; izquierda en arpegios, acordes y bajos largos
function dense(seed, tempo, barBeats = 4) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const scale = [0, 2, 3, 5, 7, 8, 11]; // menor armónica: da teclas negras
  const root = 57 + Math.floor(rnd() * 6);
  const degree = (d) => root + 12 * Math.floor(d / 7) + scale[((d % 7) + 7) % 7];
  const notes = [];
  const bars = Math.ceil((MAX_SECONDS * tempo) / 60 / barBeats);
  let d = 7;
  for (let bar = 0; bar < bars; bar++) {
    const chord = [0, 3, 4, 5][Math.floor(rnd() * 4)];
    const t = bar * barBeats;
    // Izquierda
    const mode = Math.floor(rnd() * 3);
    if (barBeats === 3) {
      notes.push({ midi: degree(chord - 14), startBeats: t, beats: mode === 2 ? 3 : 1, hand: 'left' });
      for (let i = 1; i < 3; i++) for (const o of [2, 4]) notes.push({ midi: degree(chord - 7 + o), startBeats: t + i, beats: 0.75, hand: 'left' });
    } else if (mode === 0) {
      for (let i = 0; i < 8; i++) notes.push({ midi: degree(chord - 7 + [0, 2, 4, 7, 4, 2, 0, 2][i]), startBeats: t + i / 2, beats: 0.5, hand: 'left' });
    } else if (mode === 1) {
      for (let i = 0; i < 4; i++) for (const o of [0, 2, 4]) notes.push({ midi: degree(chord - 7 + o), startBeats: t + i, beats: 0.75, hand: 'left' });
    } else {
      notes.push({ midi: degree(chord - 14), startBeats: t, beats: 4, hand: 'left' });
      for (let i = 1; i < 4; i++) notes.push({ midi: degree(chord - 7 + 2 * (i % 3)), startBeats: t + i, beats: 1, hand: 'left' });
    }
    // Derecha
    let b = 0;
    while (b < barBeats) {
      const r = rnd();
      const len = r < 0.35 ? 0.25 : r < 0.75 ? 0.5 : r < 0.92 ? 1 : 1.5;
      const step = Math.floor(rnd() * 5) - 2;
      if (rnd() > 0.25) d += step; // a veces repite la misma nota
      d = Math.max(4, Math.min(16, d));
      const l = Math.min(len, barBeats - b);
      notes.push({ midi: degree(d), startBeats: t + b, beats: l, hand: 'right' });
      if (rnd() < 0.2) notes.push({ midi: degree(d + 2), startBeats: t + b, beats: l, hand: 'right' });
      b += l;
    }
  }
  notes.sort((a, b2) => a.startBeats - b2.startBeats || a.midi - b2.midi);
  return { file: 'densa-' + seed, tempo, beats: barBeats, beatType: 4, notes };
}

const STYLES4 = [
  { id: 'blanco-letras', w: 720, h: 1280, range: [36, 96], bg: '#000000', rh: '#f5f5f5', lh: '#f5f5f5', speed: 280, fps: 30, bitrate: 3e6, tempoF: 1.2, kbTop: 0.74, radius: 4, letters: true, letterFill: '#111111', letterStroke: '#f5f5f5', tempo: 110 },
  { id: 'gris-lineas', w: 576, h: 1024, range: [36, 96], bg: '#3a3a3a', rh: '#f0f0f0', lh: '#c8c8c8', speed: 260, fps: 30, bitrate: 2e6, tempoF: 1.3, kbTop: 0.8, radius: 3, gridlines: true, tempo: 120 },
  { id: 'gris-medio', w: 1280, h: 720, range: [21, 108], bg: '#000000', rh: '#8c8c8c', lh: '#8c8c8c', speed: 210, fps: 30, bitrate: 5e6, tempoF: 1.1, kbTop: 0.78, radius: 5, tempo: 95 },
  { id: 'crema', w: 720, h: 1280, range: [36, 96], bg: '#10152a', rh: '#efe6cf', lh: '#d9cfb8', speed: 300, fps: 24, bitrate: 1e6, tempoF: 1.4, kbTop: 0.72, radius: 6, tempo: 125 },
  { id: 'blanco-destello', w: 720, h: 1280, range: [36, 96], bg: '#05060d', rh: '#ffffff', lh: '#e6e6e6', speed: 320, fps: 30, bitrate: 3e6, tempoF: 1.2, kbTop: 0.75, radius: 8, glow: true, particles: true, tempo: 105 },
];
const STYLES5 = [
  { id: 'destello2', w: 720, h: 1280, range: [36, 96], bg: '#05060d', rh: '#ffffff', lh: '#e6e6e6', speed: 300, fps: 30, bitrate: 3e6, tempoF: 1.2, kbTop: 0.75, radius: 8, glow: true, particles: true, tempo: 115 },
  { id: 'halo-gris', w: 576, h: 1024, range: [36, 96], bg: '#101010', rh: '#d8d8d8', lh: '#d8d8d8', speed: 260, fps: 30, bitrate: 2e6, tempoF: 1.3, kbTop: 0.78, radius: 6, glow: true, tempo: 100 },
  { id: 'halo-letras', w: 720, h: 1280, range: [36, 96], bg: '#000000', rh: '#fafafa', lh: '#fafafa', speed: 340, fps: 24, bitrate: 1e6, tempoF: 1.1, kbTop: 0.72, radius: 5, glow: true, letters: true, letterFill: '#111111', letterStroke: '#fafafa', tempo: 90 },
];
const STYLES = [
  { id: 'clasico', w: 1280, h: 720, range: [21, 108], bg: '#20222a', rh: '#6ad13c', lh: '#3f8fe0', speed: 220, fps: 30, bitrate: 6e6, tempoF: 1.2, kbTop: 0.78, radius: 5, piece: 'canta-con-bit', tempo: 120 },
  { id: 'letras', w: 576, h: 1024, range: [36, 96], bg: '#000000', rh: '#ff8a1f', lh: '#8a5cff', speed: 260, fps: 30, bitrate: 3e6, tempoF: 1.3, kbTop: 0.7, radius: 3, letters: true, piece: 'tres-acordes', tempo: 110 },
  { id: 'compresion', w: 576, h: 1024, range: [28, 103], bg: '#101018', rh: '#27d7e8', lh: '#ff5fa2', speed: 300, fps: 24, bitrate: 4e5, tempoF: 1.4, kbTop: 0.74, radius: 4, piece: 'martinillo', tempo: 125 },
  { id: 'fondo-claro', w: 720, h: 1280, range: [36, 96], bg: '#e9e6df', rh: '#c0392b', lh: '#1f618d', speed: 300, fps: 30, bitrate: 3e6, tempoF: 1.2, kbTop: 0.76, radius: 6, piece: 'son-de-bit', tempo: 100 },
  { id: 'degradado', w: 1280, h: 720, range: [21, 108], gradient: ['#4a1a8c', '#0d1b4d'], rh: '#ffd23f', lh: '#ffd23f', speed: 200, fps: 60, bitrate: 6e6, tempoF: 1.3, kbTop: 0.8, radius: 4, piece: 'ua-l04-balada', tempo: 115 },
  { id: 'particulas', w: 720, h: 1280, range: [36, 96], bg: '#05060d', rh: '#39e6c0', lh: '#ff4fa3', speed: 320, fps: 30, bitrate: 3e6, tempoF: 1.3, kbTop: 0.75, radius: 8, glow: true, particles: true, piece: 'u06-l04-repaso', tempo: 120 },
  { id: 'blancos', w: 720, h: 1280, range: [36, 96], bg: '#000000', rh: '#f2f2f2', lh: '#b8b8b8', speed: 280, fps: 30, bitrate: 3e6, tempoF: 1.2, kbTop: 0.72, radius: 4, piece: 'vals-de-las-terceras', tempo: 105 },
  { id: 'solo-teclas', w: 1280, h: 720, range: [21, 108], bg: '#14141c', rh: '#ff6a3d', lh: '#4dc3ff', speed: 0, fps: 30, bitrate: 4e6, tempoF: 1.2, kbTop: 0.7, noBlocks: true, piece: 'barcarola-de-bit', tempo: 110 },
  { id: 'ampliado', w: 576, h: 1024, range: 'auto', bg: '#3a3a3a', rh: '#93c95a', lh: '#8fb7dd', speed: 230, fps: 30, bitrate: 3e6, tempoF: 1.2, kbTop: 0.84, radius: 4, letters: true, gridlines: true, piece: 'ua-l04-dembow', tempo: 130 },
];

function toJob(style, piece, tempo, label) {
  const secondsPerBeat = 60 / tempo;
  let notes = piece.notes.map((n) => ({ midi: n.midi, start: LEAD + n.startBeats * secondsPerBeat, duration: n.beats * secondsPerBeat, hand: n.hand }));
  notes = notes.filter((n) => n.start < LEAD + MAX_SECONDS - 1);
  const seconds = Math.ceil(Math.max(...notes.map((n) => n.start + n.duration)) + TAIL);
  let range = style.range;
  if (range === 'auto') {
    const low = Math.min(...notes.map((n) => n.midi));
    const high = Math.max(...notes.map((n) => n.midi));
    const first = low - (low % 12) - 12 * (low % 12 < 2 ? 1 : 0);
    range = [first, Math.max(first + 36, high - (high % 12) + 12)];
  }
  if (notes.some((n) => n.midi < range[0] || n.midi > range[1])) throw new Error('nota fuera del teclado: ' + style.id + ' ' + label);
  return { id: `${process.env.SET ? 'n' + process.env.SET + '-' : ''}${style.id}--${label}`, style: { ...style, range }, notes, seconds, tempo, beats: piece.beats, piece: piece.file, kind: label };
}

const SET2 = process.env.SET === '2';
const SET3 = process.env.SET === '3';
const USED = new Set(['canta-con-bit', 'tres-acordes', 'martinillo', 'son-de-bit', 'ua-l04-balada', 'u06-l04-repaso', 'vals-de-las-terceras', 'barcarola-de-bit', 'ua-l04-dembow', 'minueto-en-sol', 'progresion-canon', 'vals-de-bit', 'ua-l04-ranchera', 'oda-alegria-facil', 'ua-l03-arpegio', 'para-elisa-inicio', 'u06-l03-oda-en-sol', 'ua-l01-cuatro-acordes']);
const DIR3 = require('path').join(__dirname, '../../public/contenido/partituras/');
const allFree = () => fs.readdirSync(DIR3).filter((f) => f.endsWith('.musicxml')).map((f) => f.replace('.musicxml', '')).filter((f) => !USED.has(f) && !fs.readFileSync(DIR3 + f + '.musicxml', 'utf8').includes('<repeat')).sort((a, b) => fs.statSync(DIR3 + b + '.musicxml').size - fs.statSync(DIR3 + a + '.musicxml').size);
const PIECES3 = allFree().slice(0, 9);
const PIECES4 = allFree().slice(9, 14);
const PIECES5 = process.env.SET === '7' ? allFree().slice(20, 25) : process.env.SET === '6' ? allFree().slice(17, 20) : allFree().slice(14, 17);
const EASY_FACTOR3 = [0.8, 1.0, 1.5, 1.9, 1.1, 0.9, 1.4, 1.7, 1.3];
const DENSE_TEMPO3 = [70, 85, 95, 140, 150, 165, 75, 128, 112];
const PIECES2 = ['minueto-en-sol', 'progresion-canon', 'vals-de-bit', 'ua-l04-ranchera', 'oda-alegria-facil', 'ua-l03-arpegio', 'para-elisa-inicio', 'u06-l03-oda-en-sol', 'ua-l01-cuatro-acordes'];
const jobs = [];
const SET4 = process.env.SET === '4';
const SET5 = process.env.SET === '5' || process.env.SET === '6' || process.env.SET === '7';
const STYLES7 = [
  ...STYLES5,
  { id: 'color-halo', w: 720, h: 1280, range: [36, 96], bg: '#05060d', rh: '#39e6c0', lh: '#ff4fa3', speed: 300, fps: 30, bitrate: 3e6, tempoF: 1.2, kbTop: 0.75, radius: 8, glow: true, tempo: 108 },
  { id: 'color-chispas', w: 576, h: 1024, range: [36, 96], bg: '#0a0a12', rh: '#ffb020', lh: '#5a8cff', speed: 260, fps: 30, bitrate: 2e6, tempoF: 1.3, kbTop: 0.78, radius: 6, glow: true, particles: true, tempo: 118 },
];
(process.env.SET === '7' ? STYLES7 : SET5 ? STYLES5 : SET4 ? STYLES4 : STYLES).forEach((style, i) => {
  const piece = parse(SET5 ? PIECES5[i] : SET4 ? PIECES4[i] : SET3 ? PIECES3[i] : SET2 ? PIECES2[i] : style.piece);
  jobs.push(toJob(style, piece, piece.tempo * (SET3 ? EASY_FACTOR3[i] : style.tempoF), 'facil'));
  for (let seed = (process.env.SET === '7' ? 25000 : process.env.SET === '6' ? 21000 : process.env.SET === '5' ? 17000 : SET4 ? 13000 : SET3 ? 9000 : SET2 ? 5000 : 1000) + i * 7; ; seed += 100) {
    try {
      jobs.push(SET4 || SET5 ? toJob(style, dense(seed, style.tempo, i % 2 ? 3 : 4), style.tempo, 'densa') : SET3 ? toJob(style, dense(seed, DENSE_TEMPO3[i], i % 2 ? 3 : 4), DENSE_TEMPO3[i], 'densa') : toJob(style, dense(seed, style.tempo), style.tempo, 'densa'));
      break;
    } catch (e) {
      if (!String(e.message).includes('fuera del teclado')) throw e;
    }
  }
});

async function render(page, job) {
  return page.evaluate(async (job) => {
    const { style, notes, seconds } = job;
    const W = style.w;
    const H = style.h;
    const canvas = new OffscreenCanvas(W, H);
    const g = canvas.getContext('2d');
    const kbTop = Math.round(H * style.kbTop);
    const isBlack = (m) => [1, 3, 6, 8, 10].includes(m % 12);
    const [lo, hi] = style.range;
    const whites = [];
    for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
    const ww = W / whites.length;
    const kbHeight = Math.min(ww * 6.2, H * 0.2);
    const AT = { 1: 0.95, 3: 2.1, 6: 3.9, 8: 5.05, 10: 6.2 };
    const WHITE_OF = [0, 2, 4, 5, 7, 9, 11];
    const geo = new Map();
    whites.forEach((m, i) => geo.set(m, { x: i * ww, w: ww, cx: (i + 0.5) * ww }));
    for (let m = lo; m <= hi; m++) {
      if (!isBlack(m)) continue;
      const c = m - (m % 12);
      // Orilla izquierda del Do de esa octava, medida desde una blanca visible de la misma octava o la anterior
      let cIndex = whites.indexOf(c);
      if (cIndex < 0) {
        const nextWhite = whites.find((w) => w > m);
        cIndex = whites.indexOf(nextWhite) - WHITE_OF.indexOf(nextWhite % 12);
      }
      const cx = (cIndex + AT[m % 12]) * ww;
      geo.set(m, { x: cx - ww * 0.3, w: ww * 0.6, cx });
    }
    const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
    let seed = 12345;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    let particles = [];

    function draw(t) {
      if (style.gradient) {
        const gr = g.createLinearGradient(0, 0, 0, kbTop);
        gr.addColorStop(0, style.gradient[0]);
        gr.addColorStop(1, style.gradient[1]);
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
      } else {
        g.fillStyle = style.bg;
        g.fillRect(0, 0, W, H);
      }
      if (style.gridlines) {
        g.fillStyle = '#585858';
        whites.forEach((m, i) => {
          if (m % 12 === 0 || m % 12 === 5) g.fillRect(i * ww, 0, 1, kbTop);
        });
      }
      if (!style.noBlocks) {
        g.save();
        g.beginPath();
        g.rect(0, 0, W, kbTop);
        g.clip();
        for (const n of notes) {
          const bottom = kbTop - (n.start - t) * style.speed;
          const top = kbTop - (n.start + n.duration - t) * style.speed + 2;
          if (bottom < 0 || top > kbTop) continue;
          const k = geo.get(n.midi);
          const margin = isBlack(n.midi) ? 0 : ww * 0.09;
          const color = n.hand === 'left' ? style.lh : style.rh;
          if (style.glow) {
            g.shadowColor = color;
            g.shadowBlur = 14;
          }
          g.fillStyle = color;
          g.beginPath();
          g.roundRect(k.x + margin, top, k.w - 2 * margin, bottom - top, style.radius);
          g.fill();
          g.shadowBlur = 0;
          if (style.letters && k.w > 10) {
            g.fillStyle = style.letterFill ?? '#ffffff';
            g.strokeStyle = style.letterStroke ?? '#222222';
            g.lineWidth = 2;
            g.font = `bold ${Math.round(k.w * 0.7)}px sans-serif`;
            g.textAlign = 'center';
            g.strokeText(NAMES[n.midi % 12], k.cx, bottom - 6);
            g.fillText(NAMES[n.midi % 12], k.cx, bottom - 6);
          }
        }
        g.restore();
      }
      // Teclado
      const sounding = new Map();
      for (const n of notes) if (t >= n.start && t < n.start + n.duration - 0.02) sounding.set(n.midi, n.hand);
      whites.forEach((m) => {
        const k = geo.get(m);
        g.fillStyle = sounding.has(m) ? (sounding.get(m) === 'left' ? style.lh : style.rh) : '#f4f1ea';
        g.fillRect(k.x, kbTop, k.w, kbHeight);
        g.fillStyle = '#555555';
        g.fillRect(k.x, kbTop, 1, kbHeight);
      });
      for (let m = lo; m <= hi; m++) {
        if (!isBlack(m)) continue;
        const k = geo.get(m);
        g.fillStyle = sounding.has(m) ? (sounding.get(m) === 'left' ? style.lh : style.rh) : '#141414';
        g.fillRect(k.x, kbTop, k.w, kbHeight * 0.62);
      }
      if (style.particles) {
        for (const [m, hand] of sounding) {
          const k = geo.get(m);
          for (let i = 0; i < 3; i++) particles.push({ x: k.cx + (rnd() - 0.5) * k.w, y: kbTop - 2, vx: (rnd() - 0.5) * 3, vy: -2 - rnd() * 6, life: 20 + rnd() * 25, c: rnd() < 0.5 ? '#ffffff' : hand === 'left' ? style.lh : style.rh, s: 1 + rnd() * 3 });
          g.fillStyle = 'rgba(255,255,255,0.75)';
          g.fillRect(k.cx - ww, kbTop - 10, 2 * ww, 10);
        }
        particles = particles.filter((p) => p.life > 0);
        for (const p of particles) {
          g.fillStyle = p.c;
          g.fillRect(p.x, p.y, p.s, p.s);
          p.x += p.vx;
          p.y += p.vy;
          p.life--;
        }
      }
    }

    const chunks = [];
    let failure = null;
    const encoder = new VideoEncoder({
      output: (chunk) => {
        const data = new Uint8Array(chunk.byteLength);
        chunk.copyTo(data);
        chunks.push({ time: Math.round(chunk.timestamp / 1000), key: chunk.type === 'key', data });
      },
      error: (e) => (failure = String(e)),
    });
    encoder.configure({ codec: 'vp8', width: W, height: H, bitrate: style.bitrate, framerate: style.fps });
    const total = Math.round(seconds * style.fps);
    for (let f = 0; f < total; f++) {
      draw(f / style.fps);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((f * 1e6) / style.fps), duration: Math.round(1e6 / style.fps) });
      encoder.encode(frame, { keyFrame: f % style.fps === 0 });
      frame.close();
      while (encoder.encodeQueueSize > 4) await new Promise((r) => setTimeout(r, 1));
    }
    await encoder.flush();
    encoder.close();
    if (failure) throw new Error(failure);

    // WebM mínimo
    const hex = (s) => Uint8Array.from(s.match(/../g).map((b) => parseInt(b, 16)));
    const cat = (parts) => {
      const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
      let o = 0;
      for (const p of parts) {
        out.set(p, o);
        o += p.length;
      }
      return out;
    };
    const size = (n) => {
      const b = new Uint8Array(8);
      b[0] = 1;
      new DataView(b.buffer).setUint32(4, n);
      return b;
    };
    const el = (id, ...parts) => {
      const body = cat(parts);
      return cat([hex(id), size(body.length), body]);
    };
    const uint = (n, bytes = 4) => {
      const b = new Uint8Array(bytes);
      for (let i = bytes - 1; i >= 0; i--) {
        b[i] = n & 255;
        n = Math.floor(n / 256);
      }
      return b;
    };
    const text = (s) => new TextEncoder().encode(s);
    const float = (x) => {
      const b = new Uint8Array(8);
      new DataView(b.buffer).setFloat64(0, x);
      return b;
    };
    const header = el('1A45DFA3', el('4286', uint(1, 1)), el('42F7', uint(1, 1)), el('42F2', uint(4, 1)), el('42F3', uint(8, 1)), el('4282', text('webm')), el('4287', uint(2, 1)), el('4285', uint(2, 1)));
    const info = el('1549A966', el('2AD7B1', uint(1000000)), el('4D80', text('data')), el('5741', text('data')), el('4489', float(seconds * 1000)));
    const tracks = el('1654AE6B', el('AE', el('D7', uint(1, 1)), el('73C5', uint(1, 1)), el('83', uint(1, 1)), el('86', text('V_VP8')), el('E0', el('B0', uint(W, 2)), el('BA', uint(H, 2)))));
    const clusters = [];
    let current = null;
    const flush = () => current && clusters.push(el('1F43B675', el('E7', uint(current.time)), ...current.blocks));
    for (const c of chunks) {
      if (c.key || !current) {
        flush();
        current = { time: c.time, blocks: [] };
      }
      const rel = c.time - current.time;
      current.blocks.push(el('A3', Uint8Array.of(0x81, (rel >> 8) & 255, rel & 255, c.key ? 0x80 : 0), c.data));
    }
    flush();
    const bytes = cat([header, el('18538067', info, tracks, ...clusters)]);
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    // Un cuadro de muestra, para revisar el estilo a ojo
    draw(Math.min(seconds - 2, 12));
    const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 });
    const sample = new Uint8Array(await blob.arrayBuffer());
    let sampleText = '';
    for (let i = 0; i < sample.length; i += 0x8000) sampleText += String.fromCharCode.apply(null, sample.subarray(i, i + 0x8000));
    return { video: btoa(s), sample: btoa(sampleText), frames: total, chunks: chunks.length };
  }, job);
}

(async () => {
  const only = process.argv.slice(2);
  fs.mkdirSync(TRABAJO + '/videos', { recursive: true });
  fs.mkdirSync(TRABAJO + '/muestras', { recursive: true });
  const browser = await chromium.launch({ channel: process.env.NAVEGADOR ?? 'msedge', headless: true });
  const page = await browser.newPage();
  await page.route('https://data.test/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>generar</title>' }));
  await page.goto('https://data.test/');
  const manifest = [];
  for (const job of jobs) {
    if (only.length && !only.some((o) => job.id.includes(o))) continue;
    const t0 = Date.now();
    const out = await render(page, job);
    const buffer = Buffer.from(out.video, 'base64');
    fs.writeFileSync(`${TRABAJO}/videos/${job.id}.webm`, buffer);
    fs.writeFileSync(`${TRABAJO}/muestras/${job.id}.jpg`, Buffer.from(out.sample, 'base64'));
    manifest.push({ id: job.id, styleId: job.style.id, kind: job.kind, piece: job.piece, seconds: job.seconds, tempo: job.tempo, beats: job.beats, range: job.style.range, notes: job.notes });
    console.log(`${job.id}: ${job.notes.length} notas, ${job.seconds} s, ${out.frames} cuadros, ${(buffer.length / 1e6).toFixed(1)} MB, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  if (!only.length) fs.writeFileSync(TRABAJO + (process.env.SET ? '/manifiesto' + process.env.SET + '.json' : '/manifiesto.json'), JSON.stringify(manifest));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
