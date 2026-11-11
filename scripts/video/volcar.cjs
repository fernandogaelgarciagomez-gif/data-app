// Saca los cuadros de un video igual que read.ts (480 px de ancho, 41 de muestra y 20 por segundo) y los guarda como PNG,
// para correr el lector en Node sin navegador (leer.mts).   uso: node scripts/video/volcar.cjs <video> <carpeta> [segundos máx]
// Usa Edge (lee MP4 con H.264; el Chromium de Playwright no). Otro navegador: NAVEGADOR=chrome
const { chromium } = require('@playwright/test');
const fs = require('fs');
(async () => {
  const [file, out, max] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: process.env.NAVEGADOR ?? 'msedge', headless: true });
  const page = await browser.newPage();
  await page.route('https://data.test/**', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><input type=file id=f>' }));
  await page.goto('https://data.test/');
  await page.exposeFunction('guardar', (name, b64) => fs.writeFileSync(`${out}/${name}`, Buffer.from(b64, 'base64')));
  await page.locator('#f').setInputFiles(file);
  const info = await page.evaluate(async (max) => {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    const wait = (e) => new Promise((ok, no) => { video.addEventListener(e, ok, { once: true }); video.addEventListener('error', () => no(new Error('no abre')), { once: true }); });
    const loaded = wait('loadeddata');
    video.src = URL.createObjectURL(document.getElementById('f').files[0]);
    await loaded;
    const seek = async (s) => { if (Math.abs(video.currentTime - s) < 1e-4) return; const p = wait('seeked'); video.currentTime = s; await p; };
    if (!Number.isFinite(video.duration)) { await seek(1e7); await seek(0); }
    const seconds = video.duration;
    const scale = Math.min(1, 480 / video.videoWidth);
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    const save = async (name) => {
      g.drawImage(video, 0, 0, width, height);
      const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      await window.guardar(name, btoa(s));
    };
    for (let i = 0; i < 41; i++) { await seek(((i + 0.5) / 41) * seconds); await save(`m${String(i).padStart(2, '0')}.png`); }
    const total = Math.floor(Math.min(seconds, max || 1e9) * 20);
    for (let f = 0; f < total; f++) { await seek(f / 20); await save(`c${String(f).padStart(5, '0')}.png`); }
    return { seconds, width, height, total, videoWidth: video.videoWidth, videoHeight: video.videoHeight };
  }, Number(max) || 0).catch((e) => ({ error: e.message }));
  await browser.close();
  fs.writeFileSync(`${out}/info.json`, JSON.stringify(info));
  console.log(out, JSON.stringify(info));
})().catch((e) => { console.error(e); process.exit(1); });
