# Data

App web gratuita y en español para aprender piano desde cero con un teclado real conectado por USB: escucha lo que tocas, lo escribe en la partitura y te dice si fue la nota correcta y a tiempo. La guía es **Bit**, un oso androide original.

## Cómo correrla

Necesitas Node 24 y pnpm.

```bash
pnpm install
pnpm dev
```

Abre <http://localhost:5173> en **Chrome, Edge o Brave** (Web MIDI no existe en Safari ni en Firefox) y conecta el teclado por USB. Sin teclado puedes tocar con el ratón o con las teclas `A S D F G H J K` (negras en `W E T Y U`, octava con `Z` / `X`).

```bash
pnpm test    # pruebas unitarias
pnpm build   # revisión de tipos y versión de producción
```

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/` | Código de la app (React + TypeScript) |
| `public/contenido/` | Lecciones en JSON, partituras MusicXML y cápsulas de cultura |
| `scripts/contenido/` | Herramientas para generar partituras y revisar las lecciones |
| `revision/` | Guion legible de las lecciones, para probarlas y para el maestro |
| `docs/` | Documentación completa del proyecto (empieza por `docs/README.md`) |
| `servidor/` | Servidor de partituras (PDF → MusicXML) con FastAPI y Audiveris; ver `servidor/README.md` |

## Estado

Semanas 1 a 4 del plan de 8 semanas (`docs/08-plan-de-trabajo.md`): conexión del teclado, teclado virtual, pentagrama en vivo, partituras con cursor, sonido, motor de calificación, modo espera, metrónomo (pestaña Herramientas), modo tiempo con loop, velocidad y manos, resultados por compás y calibración de latencia (Mi teclado → Latencia). Semana 5: lecciones jugables con su ruta, progreso guardado en el navegador (IndexedDB), racha, logros, Bit que evoluciona y perfiles locales (falta Supabase). Semana 6: importar MusicXML y MIDI, explicación automática de cualquier partitura, editor de corrección y servidor de partituras para PDF (sin desplegar). Semana 7: detector de acordes, entrenamiento de oído, lectura a primera vista, MP3 a piano y composición (grabar, escuchar, editar y exportar a MusicXML, MIDI y PDF) en la pestaña Herramientas. Contenido: borrador de las 10 unidades y de la unidad extra de acordes. Todo lo programado se probó con el Yamaha PSR-E383 el 31 de octubre de 2026 y funciona.
