# 17. Entorno de desarrollo

## Equipo
HP 15, AMD Ryzen, 8 GB RAM, Windows 11. Chrome y Brave actualizados. Yamaha PSR-E383 por cable USB A-B (conexión probada el 2026-10-28 y lo de las semanas 1 a 6 el 2026-10-31; ver `modulos/01-midi.md`).

En Windows 11 el teclado usa el driver MIDI de Microsoft (Windows MIDI Services) y no necesita nada más. La parte de **audio USB** del teclado marca error (código 10) sin el driver de Yamaha ("Yamaha Steinberg USB Driver"); Data no la usa. Solo haría falta para grabar el sonido del teclado en la laptop.

## Repositorios (GitHub, privado)
Creado el 2026-11-02: <https://github.com/fernandogaelgarciagomez-gif/data-app>.

| Repo | Contenido |
|---|---|
| `data-app` | Frontend (React + Vite + TS), `/docs` y `/servidor` (FastAPI + Audiveris, Docker). El servidor iba a ser el repositorio `data-servidor`; quedó como carpeta del mismo repositorio |
| `data-contenido` | Descartado: el contenido vive en `public/contenido/` de `data-app` (decisión del 2026-10-29) |

## Herramientas
Node 24 LTS, pnpm, Git, Docker Desktop, VS Code (ESLint, Prettier, Tailwind IntelliSense), MuseScore 4 (para escribir y revisar MusicXML), Blender 4, Python 3.11, Piper TTS.

Estado en la laptop (revisado el 2026-10-28 y el 2026-10-29):

| Herramienta | Estado |
|---|---|
| Node | ✅ 24.15 instalado |
| Git | ✅ 2.54 instalado |
| Docker | ✅ 29.6 instalado (Docker Desktop 4.80.0). Se cierra al abrir con "El sistema no tiene acceso al archivo", porque no puede borrar los sockets que dejó la vez anterior (`Docker\run\dockerInference` y `docker-secrets-engine\engine.sock`, en `AppData\Local`). Pasa en cada reinicio. Hay que abrirlo con `docker/abrir-docker.ps1`, que aparta esos sockets en `Docker\sockets-viejos` sin borrarlos. Nunca elegir "Reset to factory defaults": borra las imágenes y los datos, también los de otros proyectos. Hay una actualización descargada, sin instalar ni probar si lo corrige |
| Python 3.11 | ✅ 3.11.9 instalado el 2026-10-29, solo para el usuario, con pip 24.0. Está en el PATH antes que el alias de la Microsoft Store, así que `python` abre el Python real |
| pnpm | ✅ 12.16.1 instalado el 2026-10-29. En Windows hay que usar `npm install -g --allow-scripts=pnpm pnpm`: sin su script de instalación, el comando `pnpm.cmd` no funciona |

## Comandos
```
pnpm install
pnpm dev                   # app en localhost:5173
pnpm test                  # Vitest
pnpm build                 # revisa tipos y genera dist/ (con el service worker de la PWA)
pnpm preview               # sirve dist/ en localhost:4173: así se prueba la app sin internet
pnpm contenido:revisar     # revisa las lecciones y regenera revision/guion-lecciones.md
pnpm contenido:partituras  # regenera las partituras MusicXML de los ejercicios
pnpm e2e                   # Playwright; la primera vez: pnpm exec playwright install chromium
pnpm e2e:contenido         # toca las 72 partituras completas con la cascada (unos 8 minutos)
pnpm video:medir           # mide el lector de Video a partitura con los videos de referencias/video/medicion (necesita Edge; scripts/video/README.md)
docker compose up          # respaldo local: app en localhost:8080 y servidor en localhost:8000 (desde la raíz)
.venv\Scripts\python -m pytest -q   # pruebas del servidor (desde servidor/)
```
Web MIDI no funciona en el navegador integrado de la app de Claude: para probar con el teclado, abre `localhost:5173` en Chrome o Brave.

## Variables de entorno
| Variable | Uso |
|---|---|
| `VITE_SUPABASE_URL` | Proyecto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Llave pública de Supabase |
| `VITE_SERVIDOR_URL` | URL del servidor OMR/Demucs. Va en `.env.local`; si está vacía, la app no ofrece leer PDF. En `.env.example` va vacía; con el servidor local es `http://localhost:8000` |

## Despliegue
- Frontend: Vercel conectado a `data-app` (rama `main` = producción, ramas = previews). Publicada desde el 2026-11-02 en <https://data-app-mocha.vercel.app>: cada `git push` a `main` la actualiza. La app es pública aunque el repositorio sea privado. Se importó solo la app, sin `VITE_SERVIDOR_URL`, así que ahí no se lee PDF hasta desplegar el servidor.
- Servidor: Hugging Face Space (Docker) con la carpeta `servidor/`. Los pasos están en `servidor/README.md`.
- Respaldo local para el día sin internet: `docker compose up` en la raíz construye la app (`Dockerfile`, nginx con `docker/nginx.conf`) apuntada al servidor local y el servidor de partituras. La primera vez necesita internet para descargar y construir las imágenes: hay que hacerlo antes de la demo. La versión de Audiveris (5.11.0) ya viene indicada en `docker-compose.yml`; para probar sin Audiveris, usa `$env:OMR_ENGINE="fake"; docker compose up` en PowerShell (`OMR_ENGINE=fake docker compose up` en Git Bash). Los contenedores tienen `restart: unless-stopped`: se levantan solos al abrir Docker hasta que se paren con `docker compose stop`. Ojo: la app en `localhost:8080` es otro sitio para el navegador que `localhost:5173` o Vercel, así que tiene su propio progreso; pásalo con Progreso → Respaldo (exportar e importar).
- Base de datos: Supabase, cuando exista el proyecto (migraciones SQL en una carpeta `supabase/` que todavía no existe).

## Convenciones
- Ramas: `feat/…`, `fix/…`, `contenido/…`.
- Commits en español, en presente: "agrega metrónomo".
- Código en inglés; textos de la app en español.
- Pull request a `main` aunque trabajes solo (sirve de bitácora).
- Tareas en GitHub Issues + Projects con las columnas: Pendiente, En curso, Probar en teclado, Hecho.
