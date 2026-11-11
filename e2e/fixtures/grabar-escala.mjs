// Graba e2e/fixtures/escala-cascada.webm, el video que lee e2e/video.spec.ts: un teclado dibujado (Do3 a Mi5) con la
// escala de Do en negras a 120 BPM. Cada bloque baja hasta el teclado y la tecla se enciende mientras suena.
//
// La prueba ya no graba el video cada vez: con la computadora ocupada la grabación salía trabada y se leían notas de
// más (docs/modulos/13-video-a-partitura.md). Este script solo se corre si hay que cambiar el video, con la
// computadora desocupada:   node e2e/fixtures/grabar-escala.mjs
// Repite la grabación hasta que sale fluida (ningún cuadro tarda más de 50 ms).
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const OUTPUT = new URL('./escala-cascada.webm', import.meta.url);
const MAX_GAP_MS = 50;
const ATTEMPTS = 5;

async function record() {
  const WIDTH = 480;
  const HEIGHT = 320;
  const WHITE = 24;
  const TOP = 200;
  const SPEED = 160; // píxeles por segundo
  const BEAT = 0.5;
  const MELODY = [60, 62, 64, 65, 67, 69, 71, 72];
  const FIRST = 1; // segundo de la primera nota
  const WHITE_OF = [0, 2, 4, 5, 7, 9, 11];
  const BLACK_AT = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 };

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d');
  const whiteX = (midi) => (WHITE_OF.indexOf(midi % 12) + 7 * (Math.floor(midi / 12) - 4)) * WHITE;

  const paint = (seconds) => {
    context.fillStyle = '#1e1e24';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    const sounding = MELODY.filter((_, i) => seconds >= FIRST + i * BEAT && seconds < FIRST + i * BEAT + BEAT * 0.8);
    // Bloques: el de abajo toca el teclado cuando la nota empieza
    context.fillStyle = '#78dc28';
    MELODY.forEach((midi, i) => {
      const start = FIRST + i * BEAT;
      const bottom = TOP - 2 - (start - seconds) * SPEED;
      const length = BEAT * 0.8 * SPEED;
      context.fillRect(whiteX(midi) + 2, bottom - length, WHITE - 4, Math.min(length, TOP - 2 - (bottom - length)));
    });
    context.fillStyle = '#1e1e24';
    context.fillRect(0, TOP - 2, WIDTH, 2);
    // Teclado: blancas de Do3 en adelante, encendidas en verde
    for (let i = 0; i * WHITE < WIDTH; i++) {
      const midi = 48 + 12 * Math.floor(i / 7) + WHITE_OF[i % 7];
      context.fillStyle = sounding.includes(midi) ? '#78dc28' : '#f0f0f0';
      context.fillRect(i * WHITE, TOP, WHITE, 100);
      context.fillStyle = '#3c3c3c';
      context.fillRect(i * WHITE, TOP, 1, 100);
    }
    context.fillStyle = '#141414';
    for (let octave = 0; octave < 3; octave++) {
      for (const at of Object.values(BLACK_AT)) context.fillRect((octave * 7 + at) * WHITE - 7, TOP, 14, 62);
    }
  };

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 4_000_000 });
  const chunks = [];
  recorder.ondataavailable = (event) => chunks.push(event.data);
  const stopped = new Promise((resolve) => (recorder.onstop = resolve));
  const total = FIRST + MELODY.length * BEAT + 1;
  paint(0);
  recorder.start();
  const begin = performance.now();
  let last = begin;
  let maxGapMs = 0;
  await new Promise((resolve) => {
    const tick = () => {
      const now = performance.now();
      maxGapMs = Math.max(maxGapMs, now - last);
      last = now;
      const seconds = (now - begin) / 1000;
      paint(seconds);
      if (seconds < total) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
  recorder.stop();
  await stopped;
  const buffer = await new Blob(chunks, { type: 'video/webm' }).arrayBuffer();
  let binary = '';
  new Uint8Array(buffer).forEach((byte) => (binary += String.fromCharCode(byte)));
  return { base64: btoa(binary), maxGapMs };
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const { base64, maxGapMs } = await page.evaluate(record);
    console.log(`Intento ${attempt}: el cuadro más lento tardó ${Math.round(maxGapMs)} ms`);
    if (maxGapMs <= MAX_GAP_MS) {
      const video = Buffer.from(base64, 'base64');
      writeFileSync(OUTPUT, video);
      console.log(`Guardado ${OUTPUT.pathname.split('/').pop()} (${Math.round(video.length / 1024)} kB)`);
      process.exit(0);
    }
  }
  console.error(`No salió una grabación fluida en ${ATTEMPTS} intentos. Cierra otros programas y vuelve a intentarlo.`);
  process.exitCode = 1;
} finally {
  await browser.close();
}
