# 3. Arquitectura y stack

Casi todo corre en el navegador. Solo leer PDFs (OMR) y separar la voz de un MP3 van a un servidor Python, que puede correr en la misma laptop con Docker.

## Diagrama general
```
 Teclado PSR-E383 ──USB──► Navegador (Chrome/Edge/Brave)
                              │
     ┌────────────────────────┼─────────────────────────┐
     │  Web MIDI  ─► Bus de eventos de notas            │
     │                 │                                │
     │   Motor de práctica ◄── Partitura (MusicXML) ◄── Biblioteca / Lecciones
     │        │                     │                   │
     │   Resultados          OSMD / VexFlow (dibujo)    │
     │        │                                          │
     │   IndexedDB (progreso, biblioteca)                │
     │   Tone.js (sonido, metrónomo, reloj)              │
     │   Basic Pitch (MP3 → notas)                       │
     └──────────────┬───────────────────────────────────┘
                    │ HTTP (solo PDF y MP3)
            Servidor FastAPI (Docker)
              ├─ Audiveris (oemer planeado)  (PDF → MusicXML)
              └─ Demucs             (MP3 → pistas)
```

## Stack
Las filas con *(planeado)* todavía no están instaladas en el proyecto (ver `package.json`).

| Capa | Herramienta | Uso | Licencia |
|---|---|---|---|
| Lenguaje | TypeScript | Todo el frontend | — |
| Framework | React 19 + Vite 8 | Estructura y build | MIT |
| Estado | Zustand | Estado global simple (MIDI, ajustes, sesión) | MIT |
| Rutas | React Router | Navegación entre pantallas | MIT |
| Estilos | Tailwind CSS | Diseño | MIT |
| MIDI | Web MIDI API | Entrada y salida con el teclado | Estándar |
| Partitura completa | OpenSheetMusicDisplay (OSMD) | Render de MusicXML + cursor | BSD-3 |
| Partitura en vivo | VexFlow | Notas sueltas al tocar | MIT |
| Audio | Tone.js | Reloj, metrónomo, reproducción | MIT |
| Muestras | Salamander Grand Piano | Sonido de piano | CC-BY 3.0 |
| Teoría | Código propio (`src/music/`, `src/import/explain.ts`) | Nombres de notas, intervalos, detector de acordes (se descartó tonal.js, ver `14-decisiones.md`) | — |
| MIDI archivos | @tonejs/midi | Leer/escribir .mid | MIT |
| Audio → notas | @spotify/basic-pitch, con TensorFlow.js; el modelo va en `public/modelos/basic-pitch/` | Transcripción en navegador | Apache-2.0 |
| Base local | Dexie (IndexedDB) | Progreso, biblioteca | Apache-2.0 |
| Offline | vite-plugin-pwa 2.0 (Workbox) | Instalable y sin internet | MIT |
| Markdown | Código propio (`src/ui/Markdown.tsx`) | Títulos, párrafos, negritas y cursivas de lecciones y cápsulas | — |
| Pruebas | Vitest y Playwright | Unitarias y de interfaz (`10-pruebas.md`) | MIT / Apache-2.0 |
| Lint | oxlint | Errores comunes de TypeScript y React, y dependencias de los efectos (`17-entorno-de-desarrollo.md`) | MIT |
| Integración continua | GitHub Actions (`.github/workflows/ci.yml`) | `pnpm verificar` y las pruebas del servidor en cada push | Servicio, plan gratuito |
| Servidor | Python 3.11 en desarrollo (3.10 en la imagen de Docker, con Ubuntu 22.04) + FastAPI | API de OMR y separación | MIT |
| OMR | Audiveris (Java) | PDF → MusicXML | AGPL-3.0 |
| OMR respaldo | oemer *(planeado)* | Fotos/escaneos | MIT |
| Separación | Demucs *(planeado; no entró en la semana 7)* | Voz, bajo, batería, resto | MIT |
| Contenedores | Docker Compose | Levantar el servidor con un comando | Apache-2.0 |
| Cuentas y datos en línea | Supabase (Auth + Postgres) *(planeado)* | Cuentas, perfiles, progreso sincronizado | Apache-2.0 (servicio con plan gratuito) |
| Hosting frontend | Vercel | Publicar la app | Servicio, plan gratuito |
| Hosting servidor pesado | Hugging Face Spaces (Docker, CPU gratuita) | OMR y Demucs | Servicio, plan gratuito |
| Voz | Piper TTS (pre-generado) *(planeado; mientras tanto `speechSynthesis`)* | Narración masculina en español | MIT |
| 3D en la app | three.js 0.187 (sin React Three Fiber) | Bit 3D; después, teclado 3D | MIT |
| 3D videos | Blender *(planeado)* | Animaciones de manos renderizadas | GPL (herramienta) |

**Licencia del proyecto:** repositorio privado por ahora (sin licencia = todos los derechos reservados). Se elige licencia antes de publicarlo. **[PENDIENTE]**

## Dónde corre cada parte
| Parte | Dónde | Por qué |
|---|---|---|
| App (frontend) | Vercel | Gratis, despliegue automático desde GitHub privado |
| Cuentas, perfiles, progreso | Supabase | Auth + base de datos gratis; funciona con Vercel |
| OMR (Audiveris) y Demucs | Hugging Face Spaces con Docker | CPU gratis con bastante RAM; la primera laptop (Ryzen, 8 GB) se quedaba corta para Demucs |
| Respaldo para la demo | Docker en la laptop de Fer: `docker compose up` en la raíz levanta la app (localhost:8080) y el servidor de partituras (localhost:8000) | Si no hay internet en la sede |

El progreso se guarda en IndexedDB, así que funciona sin internet. La sincronización con Supabase llega cuando exista el proyecto (`modulos/12-cuentas.md`).

## Sin internet (PWA, 2026-10-31)
- `vite-plugin-pwa` genera el service worker al compilar (`pnpm build`); en `pnpm dev` no hay service worker. Configuración en `vite.config.ts`, registro en `src/pwa/register.ts`.
- Al abrir la app con internet se guarda casi todo: el código, las fuentes, las 45 lecciones, las 72 partituras y las cápsulas (216 archivos, unos 4.8 MB al 2026-12-23; antes 6.7 MB).
- **MP3 a piano se guarda aparte (2026-12-23):** su motor (TensorFlow.js) y su modelo pesan 2 MB. Se guardan en el caché `mp3-a-piano` la primera vez que se convierte un audio, o con **Ajustes → Sin internet → Guardar MP3 a piano**. Al compilar, `vite.config.ts` escribe `mp3-a-piano.json` con los archivos de esa versión, y `prepareMp3` (`src/pwa/offline.ts`) los guarda y borra los de versiones anteriores. Quien ya tenía la app guardada antes de este cambio tiene que guardarlo otra vez.
- Tampoco se guardan las letras cirílicas, griegas y vietnamitas de las fuentes, que la app en español no usa.
- **Qué se descarga al abrir (2026-12-23):** Inicio trae solo lo suyo; las demás secciones se descargan una por una después de 3 segundos, cuando el navegador se desocupa (`src/App.tsx`, `src/ui/whenIdle.ts`). En una lección, VexFlow (`src/score/LazyStaff.tsx`) y el visor de partituras (1.4 MB) se descargan mientras el alumno lee los primeros pasos. Bit en 3D se arma después del contenido y solo si está a la vista. El audio del navegador se crea con el primer clic, no al abrir.
- Las 30 muestras del piano Salamander vienen del sitio de Tone.js: se guardan en el caché `piano-salamander` la primera vez que suenan, o todas de una vez con **Ajustes → Sin internet → Guardar el sonido de piano**. Esa tarjeta dice si la app y el piano ya están listos (`src/pwa/offline.ts`).
- Una versión nueva se descarga sola, pero se aplica hasta que el alumno pulsa **Actualizar** en el aviso de abajo a la izquierda, para no recargar la página a media lección.
- Si una pantalla falla al dibujarse (por ejemplo, porque su archivo es de una versión que ya no está en el servidor), `src/ui/ErrorBoundary.tsx` muestra un aviso con **Intentar otra vez** y **Recargar la página** en lugar de dejar la app en blanco (2026-11-13). Cuando lo que falló fue descargar el archivo de la pantalla, solo ofrece **Recargar la página**: React guarda ese fallo y volver a dibujar no lo arregla.
- El título de la pestaña del navegador dice la sección («Canciones · Data Piano»): sale de `src/ui/sections.ts`, la misma lista de las pestañas de arriba (2026-11-13).
- En Vercel, `vercel.json` marca los archivos de `/assets/` como permanentes (llevan huella en el nombre), igual que `docker/nginx.conf`, y manda `X-Content-Type-Options` y `Referrer-Policy` en todo (2026-11-13).
- Al abrir, la app le pide al navegador que no borre lo guardado cuando al disco le falte espacio (`keepProgress` en `src/pwa/offline.ts`). Chrome lo concede sin preguntar a los sitios instalados o muy usados; **Ajustes → Sin internet** dice si el progreso ya está protegido (2026-11-13).
- Es instalable como programa (manifiesto con nombre, colores e íconos en `public/iconos/`).
- Sin internet solo falta leer PDF (y la separación de voz cuando exista), a menos que el servidor corra en la misma computadora con Docker.
- Probado el 2026-10-31 con `pnpm preview`: con el servidor apagado, la lección 1.1 y una partitura abren desde el caché.

## Equipo de desarrollo
Hasta noviembre de 2026, HP 15 (AMD Ryzen, 8 GB RAM); desde el 2026-11-21, Surface Pro 8 (Intel Core i7-1185G7, 16 GB RAM). La HP 15 era suficiente para el frontend y Audiveris; Demucs local es lento (varios minutos por canción) y justo de memoria. En la Surface no se ha probado ninguno de los dos: no tiene Docker.

## Formato interno: MusicXML
Todo lo que entra (lecciones, PDF, MIDI, MP3) se convierte a MusicXML. Así la partitura, la práctica y la calificación funcionan igual sin importar el origen.

Internamente, al cargar una partitura se genera una **línea de tiempo de notas esperadas** (en el código: `ExpectedNote` en `src/score/timeline.ts`, con los mismos campos en inglés):
```ts
type NotaEsperada = {
  id: string;
  midi: number;        // 60 = Do central (C4; el manual de Yamaha lo llama C3)
  inicioBeats: number; // posición en tiempos desde el inicio
  duracionBeats: number;
  mano: 'der' | 'izq';
  dedo?: 1|2|3|4|5;
  compas: number;
  dinamica?: 'pp'|'p'|'mp'|'mf'|'f'|'ff';
  acordeId?: string;   // notas que suenan juntas comparten acordeId
};
```

## Estructura de carpetas del código
El repositorio `data-app` tiene la app en la raíz. Los nombres de carpetas y archivos de código van en inglés (decisión del 2026-10-28); los textos de la app y el formato de las lecciones, en español.
```
/src
  /midi          conexión Web MIDI, mensajes, bus de eventos, teclado de PC   ← semana 1
  /music         nombres de notas, rangos de teclado                          ← semana 1
  /state         estado global con Zustand (MIDI, teclas, ajustes)            ← semana 1
  /ui            componentes comunes, teclado virtual, haces, pestañas, Bit 2D y
                 3D (bit3d/), avisos y la barrera de errores (ErrorBoundary)  ← semanas 1–2 y 8
  /screens       una carpeta por pantalla (home, connection, free-play,
                 library, score, editor, lesson, lessons, progress, tools,
                 metronome, settings, not-found, images)                      ← semanas 1–8
  /audio         Tone.js: piano Salamander, salida de sonido (teclado/laptop),
                 reloj y clic del metrónomo (clock.ts), voz de Bit
                 (narration.ts) y sonidos de interfaz (ui.ts)                 ← semanas 2, 4, 5 y 8
  /score         VexFlow (pentagrama en vivo), OSMD (partitura con cursor),
                 biblioteca                                                   ← semana 2
  /practice      motor de calificación, modo espera, reglas del metrónomo,
                 sesión del modo tiempo (tramo, manos, mapa de compases)      ← semanas 3–4
  /lessons       formato y carga del contenido, comparar notas de los pasos;
                 images/: las 69 imágenes de las lecciones                    ← semanas 5 y 8
  /import        MusicXML, .mxl, MIDI, modelo editable, explicación automática,
                 editor, cliente del servidor OMR                              ← semana 6
  /mp3           Basic Pitch (transcribe.ts) y arreglista: tempo, tonalidad,
                 melodía, acordes y tres niveles (arrange.ts)                 ← semana 7
  /tools         reglas del oído y de la lectura (las pantallas van en
                 screens/tools); los acordes viven en music/chords.ts         ← semana 7
  /compose       componer: de lo grabado a partitura; exportar a MIDI y PDF    ← semana 7
  /video         video a partitura: cuadros del video, teclado y notas que caen ← semana 8
  /pwa           registro del service worker y estado sin internet            ← semana 8
  /progress      IndexedDB (Dexie), perfiles, intentos, logros, racha, minutos ← semana 5
  version.ts     versión de la app, sale de package.json                      ← semana 8
  errors.ts      UserError y userMessage: los mensajes de error que ve el alumno
/public/contenido   lecciones JSON, MusicXML y cápsulas .md (las imágenes se dibujan en src/lessons/images/)
/e2e                pruebas de interfaz con Playwright (pnpm e2e)
/scripts/contenido  generar partituras y revisar lecciones (pnpm contenido:*)
/scripts/video      medir el lector de Video a partitura (pnpm video:medir)
/scripts/docs       revisar esta documentación contra el código (pnpm docs:revisar)
/.github/workflows  integración continua (pnpm verificar en cada push)
/revision           guion legible de las lecciones para probarlas y para el maestro
/docs               esta documentación
/servidor           servidor de partituras: FastAPI + Audiveris (Python, Docker)   ← semana 6
```
El servidor (FastAPI y Audiveris; Demucs sigue planeado, no entró en la semana 7) vive en la carpeta `servidor/` de este mismo repositorio, con su Dockerfile y sus pruebas (`servidor/README.md`). El plan original lo ponía en otro repositorio, `data-servidor`.

## Navegadores
| Navegador | Soporte |
|---|---|
| Chrome / Edge escritorio | Completo (objetivo). Chrome probado con el PSR-E383 el 2026-10-28 (conexión) y el 2026-10-31 (lo de las semanas 1 a 6) |
| Brave escritorio | Completo (usa Chromium). Probado con el PSR-E383 el 2026-10-28 |
| Navegador integrado de apps (por ejemplo, el panel de Claude) | Puede bloquear el permiso de Web MIDI; no sirve para probar |
| Firefox | Web MIDI con permiso de complemento; no se garantiza |
| Safari | Sin Web MIDI; solo modo con ratón/teclado de PC |

## Latencia
- Web MIDI entrega `event.timeStamp` en alta resolución: se usa ese tiempo, no el momento en que React procesa el evento.
- Tone.js corre su reloj con `Tone.now()`; `src/audio/clock.ts` convierte el reloj de audio a `performance.now()` con `AudioContext.getOutputTimestamp()`, que ya cuenta la latencia de salida.
- Calibración (hecha el 2026-10-29) en **Mi teclado → Latencia** (`/conexion?vista=latencia`), con acceso desde Ajustes: 12 clics a 90 BPM; los primeros 4 son para agarrar el ritmo y en los otros 8 el usuario toca una tecla. Cada toque se empareja con el clic más cercano (a menos de medio pulso) y la latencia es la **mediana** de las diferencias. Se rechaza con menos de 5 toques, con dispersión mayor a ±40 ms (desviación mediana absoluta) o fuera de −80…300 ms. Se guarda en `latencyMs` y el motor la resta a cada nota (`src/practice/latency.ts`).
