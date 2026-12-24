# Data Piano — Documentación del proyecto

> Versión 1.21 · 23 de diciembre de 2026 · Autor: Fer
> **Regla:** cada vez que se trabaja en el proyecto se actualizan la documentación, la bitácora, los manuales y el informe (`17-entorno-de-desarrollo.md`, "Al volver a trabajar en el proyecto").
> **Nombre:** la app se llama **Data Piano** desde el 2026-11-14; en esta documentación, "Data" y "Data Piano" son el mismo proyecto.
> **Concurso:** XXIX CNPyPE 2027, prototipo didáctico. Registrado en el SIGPE con el número **27-AD1596**; fase local **hecha el 14 de diciembre de 2026**, con unas 80 personas (falta el resultado); las pruebas con principiantes y la revisión del maestro, planeadas para el mismo día, no tienen resultados registrados y quedan por reprogramar. Informe, manuales, cartel, exposición para el salón (`../exposicion/`) y guiones de la bitácora (el largo y el de unas 40 hojas) listos; falta pasar la bitácora a mano (`11-concurso.md`). El 7 de diciembre se probó con el PSR-E383 lo agregado después del 29 de octubre, y el 8 de diciembre, en la exposición del salón, cinco compañeros usaron la app y aprobaron lecciones de la Unidad 1 (prueba informal, 2026-12-12). En todos lados se dice **costo bajo o mínimo** y el nombre es **Data Piano** (2026-12-05).
> **Código:** semanas 1 a 7 del plan programadas y la semana 8 empezada (PWA sin internet, respaldo con Docker, Bit 3D y pulido visual con Ajustes → Pantalla y sonidos de interfaz, y las 69 imágenes de las lecciones), menos Supabase (semana 5) y subir el servidor a Hugging Face (semana 6): conexión MIDI, teclado virtual, pentagrama en vivo, partituras con cursor, sonido, motor de calificación, modo espera, metrónomo, modo tiempo con loop, velocidad y manos, resultados por compás, calibración de latencia, motor de lecciones, ruta, progreso en IndexedDB, logros, Bit 3D (con respaldo 2D), perfiles locales, importar MusicXML y MIDI, explicación automática, editor de corrección, servidor de partituras sin desplegar, detector de acordes, entrenamiento de oído, lectura a primera vista, MP3 a piano, video a partitura (videos tipo Synthesia, experimental) y composición con exportar a MusicXML, MIDI y PDF (avance por semana en `08-plan-de-trabajo.md`). 644 pruebas unitarias, 15 del servidor y 123 de interfaz con Playwright, más un recorrido de las 72 partituras y una medición del lector de video con 86 videos de notas conocidas y 17 reales (`pnpm video:medir`). Desde el 2026-11-13, `pnpm verificar` corre de una vez el lint (oxlint), los tipos, las pruebas unitarias y la revisión de esta documentación contra el código (`pnpm docs:revisar`); GitHub Actions lo repite en cada push (`10-pruebas.md`). Vista cascada (notas que caen sobre el teclado) y lección automática (por tramos, cada mano, nota por nota, lento y luego a tiempo) para cualquier partitura; el modo espera también practica un tramo o una mano, y Tocar libre escribe con ritmo si enciendes el metrónomo. El metrónomo tiene su propia pestaña con 8 sonidos, acentos, subida automática, compases mudos, temporizador y revisión del pulso al tocar. Lo de las semanas 1 a 6 se probó con el PSR-E383 el 2026-10-31 y todo funciona; lo de las semanas 7 y 8, la cascada y la lección automática, el 2026-12-07. Falta probar con el teclado lo del 12 al 14 de diciembre (modo exposición, niveles, memoria y compás de entrada).
> **Interfaz (2026-11-21):** seis pestañas (Inicio, Lecciones, Canciones, Ejercicios, Metrónomo y Progreso; Ajustes en un engrane y Mi teclado en el indicador de conexión), apartado Mis canciones, práctica con panel lateral y notas que caen más grandes, y ninguna pantalla con scroll de página (`07-pantallas.md`). Rama `feat/flujo-de-usuario` en GitHub: rehecha en una laptop nueva porque la anterior se descompuso con ese trabajo sin subir.
> **Para la fase local (2026-12-12):** voz de Bit sin internet, modo exposición con minilecciones, piezas conocidas que Bit acompaña y tres niveles, lecciones que avanzan solas y se manejan desde el piano, y en Aprender paso a paso, escalera de velocidades, niveles con mapa, cambios de posición, tocar de memoria y BPM a elección. Falta ensayarlo con el PSR-E383 y el wifi apagado.
> **Rendimiento y celular (2026-12-23):** efectos que bajan solos si el equipo va lento, secciones abajo y teclado por tramos en celular, lecciones que abren sin congelarse y MP3 a piano que se guarda hasta usarlo. Medido en un celular simulado; falta probarlo en celulares reales y en la laptop con poca batería (`18-backlog.md`).
> **Contenido:** borrador de las 10 unidades y de la unidad extra de acordes (45 lecciones, 72 partituras y 11 cápsulas) en `../public/contenido/`, con 69 imágenes dibujadas en `../src/lessons/images/`; guion para probarlas en `../revision/guion-lecciones.md`.
> **Pendiente:** todo lo que falta, por fechas, está en `18-backlog.md` ("Lo que falta, por fechas"), y lo que falta decidir en `12-preguntas-abiertas.md`: datos del concurso, licencia, revisión del maestro, costo para el usuario y prueba con ACMP encendido. También falta medir con el teclado las metas en números (detección < 2 s, latencia < 50 ms, desfase del metrónomo).
> **Documento final:** `../Proyecto_final_Data.docx` está en el formato del XXIX CNPyPE 2027 como prototipo didáctico (27 páginas, el máximo); encabezado con el registro 27-AD1596 y el nombre Data Piano, solo Fernando como autor, cronograma (Tabla 1) y cifras al 5 de diciembre (2026-12-05); el 2026-12-12 se agregaron la prueba con el teclado del 7 de diciembre y el uso en el salón del 8, y sigue en 27 páginas; el 2026-12-23 se corrigieron los desfases con el código y el cronograma (27 páginas). Los datos del concurso y los entregables que faltan (bitácora, manuales, cartel y formatos) están en `11-concurso.md`. La copia con los comentarios de la revisión 1 del asesor está en `../revision/Proyecto_final_Data_revision_profesor_v1.docx`.
> **Publicada:** <https://data-app-mocha.vercel.app> desde el 2026-11-02, sin leer PDF hasta desplegar el servidor.

**Data Piano** es una app web para aprender piano desde cero. Su guía es **Bit**, un oso androide original.

Una app web de costo bajo o mínimo y en español que enseña piano desde cero con un teclado real conectado por USB: escucha lo que tocas, lo escribe en la partitura y te dice si fue la nota correcta y a tiempo.

## Índice

| Archivo | Contenido |
|---|---|
| `01-vision.md` | Qué es, para quién, problema, diferenciadores, pitch del concurso |
| `02-alcance.md` | Funciones, prioridades, qué entra al prototipo y qué no |
| `03-arquitectura.md` | Stack, componentes, flujo de datos, estructura de carpetas del código |
| `modulos/01-midi.md` | Conexión del teclado (entrada y salida MIDI) |
| `modulos/02-partitura.md` | Partitura, teclado virtual, modo libre |
| `modulos/03-practica.md` | Modo práctica calificado, modo espera, loop, velocidad, manos |
| `modulos/04-metronomo.md` | Metrónomo y reloj de la app |
| `modulos/05-lecciones.md` | Motor de lecciones y tipos de paso |
| `modulos/06-importar.md` | Importar MusicXML, MIDI, PDF y fotos (OMR) |
| `modulos/07-mp3-a-piano.md` | Convertir un MP3 en arreglo para piano |
| `modulos/08-herramientas.md` | Ejercicios (oído, lectura, acordes, escalas, ritmo, tocar libre) y composición |
| `modulos/09-progreso.md` | Progreso, rachas y logros |
| `modulos/10-fase-2.md` | Modo maestro, guitarra, improvisación |
| `04-contenidos.md` | Temario: 10 unidades con 40 lecciones y la unidad extra de acordes (45 en total) |
| `05-derechos-de-autor.md` | Qué material se puede usar y cómo |
| `06-modelo-de-datos.md` | Formato de lecciones, IndexedDB, API del servidor |
| `07-pantallas.md` | Pantallas, navegación y diseño |
| `08-plan-de-trabajo.md` | Plan de 8 semanas con entregables |
| `09-riesgos.md` | Riesgos y planes B |
| `10-pruebas.md` | Cómo se prueba cada parte |
| `11-concurso.md` | Presentación, demo y materiales del concurso |
| `12-preguntas-abiertas.md` | Todo lo que falta decidir |
| `13-glosario.md` | Términos musicales y técnicos |
| `14-decisiones.md` | Registro de decisiones tomadas |
| `15-diseno-visual.md` | Estilo sci-fi: colores, tipografía, componentes, pantallas |
| `16-guia-de-redaccion.md` | Cómo se escriben las lecciones y los textos |
| `17-entorno-de-desarrollo.md` | Repositorio, herramientas, variables, despliegue |
| `18-backlog.md` | Historias de usuario y tareas por semana |
| `modulos/11-mascota-y-narracion.md` | Bit, narración y 3D |
| `modulos/12-cuentas.md` | Cuentas y perfiles |
| `modulos/13-video-a-partitura.md` | Video de notas que caen → partitura (experimental) |
| `modulos/14-modo-exposicion.md` | Modo exposición: actividades para las visitas del puesto |
