# 17. Entorno de desarrollo

## Equipo
Surface Pro 8 (Intel Core i7-1185G7, 16 GB RAM, Windows 11) desde el 2026-11-21; antes, HP 15 (AMD Ryzen, 8 GB RAM). Chrome y Brave actualizados. Yamaha PSR-E383 por cable USB A-B (conexión probada el 2026-10-28 y lo de las semanas 1 a 6 el 2026-10-31; ver `modulos/01-midi.md`).

En Windows 11 el teclado usa el driver MIDI de Microsoft (Windows MIDI Services) y no necesita nada más. La parte de **audio USB** del teclado marca error (código 10) sin el driver de Yamaha ("Yamaha Steinberg USB Driver"); Data Piano no la usa. Solo haría falta para grabar el sonido del teclado en la laptop.

## Repositorios (GitHub, privado)
Creado el 2026-11-02: <https://github.com/fernandogaelgarciagomez-gif/data-app>.

| Repo | Contenido |
|---|---|
| `data-app` | Frontend (React + Vite + TS), `/docs` y `/servidor` (FastAPI + Audiveris, Docker). El servidor iba a ser el repositorio `data-servidor`; quedó como carpeta del mismo repositorio |
| `data-contenido` | Descartado: el contenido vive en `public/contenido/` de `data-app` (decisión del 2026-10-29) |

## Herramientas
Node 24 LTS, pnpm, Git, Docker Desktop, VS Code (extensiones Oxc, EditorConfig y Tailwind IntelliSense), MuseScore 4 (para escribir y revisar MusicXML), Blender 4, Python 3.11, Piper TTS.

Estado en la laptop anterior, la HP 15 (revisado el 2026-10-28 y el 2026-10-29):

| Herramienta | Estado |
|---|---|
| Node | ✅ 24.15 instalado |
| Git | ✅ 2.54 instalado |
| Docker | ✅ 29.6 instalado (Docker Desktop 4.80.0). Se cierra al abrir con "El sistema no tiene acceso al archivo", porque no puede borrar los sockets que dejó la vez anterior (`Docker\run\dockerInference` y `docker-secrets-engine\engine.sock`, en `AppData\Local`). Pasa en cada reinicio. Hay que abrirlo con `docker/abrir-docker.ps1`, que aparta esos sockets en `Docker\sockets-viejos` sin borrarlos. Nunca elegir "Reset to factory defaults": borra las imágenes y los datos, también los de otros proyectos. Hay una actualización descargada, sin instalar ni probar si lo corrige |
| Python 3.11 | ✅ 3.11.9 instalado el 2026-10-29, solo para el usuario, con pip 24.0. Está en el PATH antes que el alias de la Microsoft Store, así que `python` abre el Python real |
| pnpm | ✅ 12.16.1 instalado el 2026-10-29. En Windows hay que usar `npm install -g --allow-scripts=pnpm pnpm`: sin su script de instalación, el comando `pnpm.cmd` no funciona |

**Laptop nueva (2026-11-21).** La laptop anterior se descompuso y el trabajo del 16 de noviembre, que no se había subido, se perdió. En la nueva se instaló con `winget` (siempre con `--source winget`: el origen `msstore` da error de certificado): Node 24.22 (`OpenJS.NodeJS.24`) y Python 3.12 solo para el usuario (`Python.Python.3.12 --scope user`). pnpm 10 se instaló con `npm install -g pnpm@10`, porque `corepack enable` pide permisos de administrador para escribir en `Program Files`; sigue en la 10 (10.34.9 el 2026-12-23), mientras GitHub Actions y el `Dockerfile` usan la 12. Las dos leen el mismo `pnpm-lock.yaml`. Git se configuró solo para este repositorio con el mismo nombre y correo de los commits anteriores. Docker, Blender y Piper todavía no están instalados en esta laptop (Docker, revisado otra vez el 2026-12-23). Desde ese día, cada parte que funciona se sube a GitHub en una rama (`14-decisiones.md`).

## Comandos
```
pnpm install
pnpm dev                   # app en localhost:5173
pnpm verificar             # antes de subir cambios: lint, tipos, pruebas unitarias y documentación (unos 2 minutos)
pnpm test                  # Vitest
pnpm lint                  # oxlint (.oxlintrc.json)
pnpm tipos                 # revisa los tipos con TypeScript, sin compilar
pnpm docs:revisar          # revisa la documentación contra el código: rutas, comandos y cifras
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

## Calidad del código (2026-11-13)
- **Un solo comando:** `pnpm verificar` corre, en orden, `pnpm lint`, `pnpm tipos`, las pruebas unitarias y `pnpm docs:revisar`. Se detiene en lo primero que falle. GitHub Actions (`.github/workflows/ci.yml`) corre lo mismo en cada push y pull request, junto con las pruebas del servidor.
- **Lint:** oxlint con las reglas de errores y de código sospechoso, más las de hooks de React, `===`, sin `any` y sin `console.log` en la app (`.oxlintrc.json`). Un efecto declara todo lo que usa; una omisión a propósito lleva `// oxlint-disable-next-line react-hooks/exhaustive-deps -- razón`. Para leer un valor del momento sin volver a correr el efecto se usa `useEffectEvent` (ejemplos en `src/screens/lesson/Steps.tsx`).
- **Tipos:** `strict` y, además, `noImplicitReturns`, `noImplicitOverride` y `verbatimModuleSyntax` (un tipo se importa con `import type` o con `type` dentro de las llaves).
- **Documentación:** `scripts/docs/revisar.mjs` falla si un documento nombra un archivo o un comando de pnpm que no existe, o si una cifra (lecciones, partituras, cápsulas, imágenes, pruebas, versión) ya no coincide. Para que revise una frase nueva con cifra, se agrega a la lista `CLAIMS` del programa.
- **Formato:** `.editorconfig` (UTF-8, fin de línea LF, 2 espacios; 4 en Python). Node 24 (`engines` en `package.json`).

## Al volver a trabajar en el proyecto (regla, 2026-11-15)
Pedido de Fer: **cada vez que se trabaja en el proyecto se actualizan, en la misma sesión, la documentación, la bitácora, los manuales y el informe.** Vale para Fer y para cualquier asistente que trabaje en el repositorio. Un cambio no está terminado hasta que estas cuatro cosas dicen lo mismo que el código.

| Qué | Cuándo | Cómo |
|---|---|---|
| Documentación (`docs/`) | Siempre | El documento del módulo que cambió, `14-decisiones.md` con cada decisión y su motivo, `18-backlog.md` con lo hecho y lo que falta, y `README.md` si cambia el estado. `pnpm docs:revisar` debe pasar |
| Bitácora | Siempre que haya una sesión de trabajo | Una entrada nueva en `scripts/concurso/bitacora.py` con la fecha real, y volver a generar `bitacora/Guion_bitacora_Data.docx`. Fer la pasa a mano al libro de actas ese mismo día y el asesor la firma |
| Manuales (`manuales/`) | Si cambió algo que el alumno ve o cómo se instala | Corregir el texto en `scripts/concurso/manuales.py`, volver a tomar las capturas de las pantallas que cambiaron y generar los dos manuales |
| Informe (`Proyecto_final_Data.docx`) | Si cambian los resultados, las cifras, el cronograma o lo que hace el prototipo | Editarlo sin pasar de 27 cuartillas y sin escribir nada que no esté confirmado. El cartel (`cartel/cartel.html`) debe decir lo mismo que el informe |

Los comandos están en `scripts/concurso/README.md`. Antes de subir: `pnpm verificar`, y `pnpm e2e` si cambió algo que se ve en pantalla.

## Convenciones
- Ramas: `feat/…`, `fix/…`, `contenido/…`.
- Commits en español, en presente: "agrega metrónomo".
- Código en inglés; textos de la app en español.
- Mensajes de error (`src/errors.ts`): lo que la app rechaza a propósito se lanza con `UserError`, en español y diciendo qué hacer. Una pantalla muestra un error con `userMessage(error, 'No se pudo…')`, nunca con `error.message`: así un error del navegador o de una biblioteca, que viene en inglés, no llega al alumno. Un clic que guarda o borra sin que nadie espere la promesa termina en `.catch(toastError('No se pudo…'))` (`src/progress/progress.ts`): si falla, sale un aviso en vez de que no pase nada.
- Pull request a `main` aunque trabajes solo (sirve de bitácora).
- Antes de cada `git push`: `pnpm verificar`. Si cambió algo que se ve en pantalla, también `pnpm e2e`.
- Las tareas se llevan en `18-backlog.md`. El plan era usar GitHub Issues y Projects, pero no se usan.
