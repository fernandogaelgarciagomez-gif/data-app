# Data Piano

Data Piano (antes Data) es una app web de costo bajo o mínimo y en español para aprender piano desde cero con un teclado real conectado por USB: escucha lo que tocas, lo escribe en la partitura y te dice si fue la nota correcta y a tiempo. La guía es **Bit**, un oso androide original.

Publicada en <https://data-app-mocha.vercel.app>.

## Cómo correrla

Necesitas Node 24 y pnpm.

```bash
pnpm install
pnpm dev
```

Abre <http://localhost:5173> en **Chrome, Edge o Brave** (Safari no tiene Web MIDI y Firefox lo pide con un complemento, así que ahí no se garantiza) y conecta el teclado por USB. Sin teclado puedes tocar con el ratón o con las teclas `A S D F G H J K` (negras en `W E T Y U`, octava con `Z` / `X`).

```bash
pnpm verificar  # antes de subir cambios: lint, tipos, pruebas unitarias y documentación al día
pnpm test     # pruebas unitarias
pnpm lint     # revisa el código con oxlint
pnpm e2e      # pruebas de interfaz con Playwright (la primera vez: pnpm exec playwright install chromium)
pnpm e2e:contenido  # toca las 72 partituras completas con la cascada (unos 8 minutos)
pnpm video:medir    # mide el lector de Video a partitura (scripts/video/README.md)
pnpm docs:revisar   # revisa que la documentación siga al código (rutas, comandos y cifras)
pnpm build    # revisión de tipos y versión de producción (con el service worker)
pnpm preview  # sirve la versión de producción en localhost:4173 para probarla sin internet
```

Respaldo para el día sin internet, con la app y el servidor de partituras (necesita Docker Desktop). La primera vez descarga y construye las imágenes, así que hay que correrlo antes, con internet:

```bash
docker compose up
```

La app queda en <http://localhost:8080>, y la versión de Audiveris ya viene indicada en `docker-compose.yml`. Si Docker Desktop se cierra con "El sistema no tiene acceso al archivo", elige Quit y ábrelo con el script `docker/abrir-docker.ps1` (detalle en `docs/17-entorno-de-desarrollo.md`):

```bash
powershell -ExecutionPolicy Bypass -File docker/abrir-docker.ps1
```

Cada vez que se trabaja en el proyecto se actualizan la documentación, la bitácora, los manuales y el informe: la regla y los pasos están en `docs/17-entorno-de-desarrollo.md`.

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/` | Código de la app (React + TypeScript) |
| `public/contenido/` | Lecciones en JSON, partituras MusicXML y cápsulas de cultura |
| `e2e/` | Pruebas de interfaz con Playwright |
| `scripts/contenido/` | Herramientas para generar partituras y revisar las lecciones |
| `scripts/video/` | Medición del lector de Video a partitura |
| `scripts/docs/` | Revisión de la documentación contra el código |
| `.github/workflows/` | Integración continua: corre `pnpm verificar` y las pruebas del servidor en cada push |
| `revision/` | Guion legible de las lecciones, para probarlas y para el maestro |
| `docs/` | Documentación completa del proyecto (empieza por `docs/README.md`) |
| `manuales/` | Manual de usuario y manual de instalación para el concurso, con sus capturas |
| `cartel/` | Cartel científico del concurso: `cartel.html`, sus imágenes y el PDF de impresión |
| `bitacora/` | Guiones para escribir a mano la bitácora del concurso: el largo, por fechas, y el de unas 40 hojas, más el PDF de evidencias para recortar y pegar |
| `exposicion/` | Exposición para el salón (materia de Desarrollo web): `exposicion.html`, su PDF y su PowerPoint; en `demo/`, cómo preparar la demo en vivo |
| `scripts/concurso/` | Programas para volver a generar los manuales y el guion de la bitácora |
| `servidor/` | Servidor de partituras (PDF → MusicXML) con FastAPI y Audiveris; ver `servidor/README.md` |

## Estado

Semanas 1 a 4 del plan de 8 semanas (`docs/08-plan-de-trabajo.md`): conexión del teclado, teclado virtual, pentagrama en vivo, partituras con cursor, sonido, motor de calificación, modo espera, metrónomo (hoy con su propia pestaña), modo tiempo con loop, velocidad y manos, resultados por compás y calibración de latencia (Mi teclado → Latencia). Semana 5: lecciones jugables con su ruta, progreso guardado en el navegador (IndexedDB), racha, logros, Bit que evoluciona y perfiles locales (falta Supabase). Semana 6: importar MusicXML y MIDI, explicación automática de cualquier partitura, editor de corrección y servidor de partituras para PDF (sin desplegar). Semana 7: detector de acordes, entrenamiento de oído, lectura a primera vista, MP3 a piano y composición (grabar, escuchar, editar y exportar a MusicXML, MIDI y PDF) (entonces en la pestaña Herramientas; hoy en Ejercicios y Canciones). Semana 8: funciona sin internet como app instalable (PWA), hay respaldo local con Docker (construido y probado el 2 de noviembre de 2026, también leyendo PDF con Audiveris) y Bit es 3D: explica las lecciones con su voz, reacciona mientras tocas, celebra tus resultados y estrena una mejora por unidad. Pulido visual: Ajustes → Pantalla con tamaño de texto, partitura en papel y movimiento tranquilo, y sonidos de interfaz que se apagan en Ajustes → Sonido. Las 69 imágenes de las lecciones están dibujadas y se revisan juntas en `/imagenes`. Vista cascada: en cualquier partitura, las notas pueden caer sobre el teclado, en modo espera y en modo tiempo (2 de noviembre de 2026). Lección automática para cualquier partitura (por tramos, cada mano, lento y luego a tiempo) y Video a partitura, experimental, para videos de notas que caen (5 al 11 de noviembre). La app avisa si el teclado se desconecta a media sesión, y si una pantalla falla muestra un aviso en lugar de quedarse en blanco. Contenido: borrador de las 10 unidades y de la unidad extra de acordes. Lo de las semanas 1 a 6 se probó con el Yamaha PSR-E383 el 31 de octubre de 2026 y funciona; lo agregado después (semanas 7 y 8, cascada, lección automática, Mis canciones y pestañas nuevas) se probó con el mismo teclado el 7 de diciembre. El 8 de diciembre, en la exposición del salón, cinco compañeros usaron la app y aprobaron lecciones de la Unidad 1 (prueba informal). El detalle, con fechas, está en `docs/README.md`. Concurso: registro SIGPE 27-AD1596 y fase local el 14 de diciembre de 2026. Desde el 14 de noviembre: escalas y arpegios con digitación y lectura de ritmo en Herramientas, escuchar tu pasada junto a la partitura en el resultado del modo tiempo, y calentamientos de lectura y de oído en 18 lecciones. Desde el 21 de noviembre: seis pestañas (Inicio, Lecciones, Canciones, Ejercicios, Metrónomo y Progreso, con Ajustes en un engrane y Mi teclado en el indicador de conexión), el apartado Mis canciones con tarjetas, buscador y filtros, la práctica con un panel lateral y las notas que caen más grandes y siempre con su nombre, y ninguna pantalla con scroll de página.
