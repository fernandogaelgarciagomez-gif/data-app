# 2. Alcance

El prototipo cubre todo lo que se hace con el teclado. Guitarra, modo maestro completo e improvisación son fase 2.

## Funciones y prioridad
Prioridades: **P0** imprescindible para la demo · **P1** muy deseable · **P2** si da tiempo · **F2** fase 2.

| # | Función | Prioridad | Dificultad | Detalle en |
|---|---|---|---|---|
| 1 | Detección del teclado (Web MIDI) | P0 | Baja | modulos/01-midi.md |
| 2 | Partitura en vivo | P0 | Media | modulos/02-partitura.md |
| 3 | Teclado virtual con tecla y dedo | P0 | Baja | modulos/02-partitura.md |
| 4 | Modo práctica calificado | P0 | Media | modulos/03-practica.md |
| 5 | Modo espera | P0 | Baja | modulos/03-practica.md |
| 6 | Metrónomo | P0 | Baja | modulos/04-metronomo.md |
| 7 | Ruta de 10 unidades | P0 | Alta (contenido) | modulos/05-lecciones.md, 04-contenidos.md |
| 8 | Biblioteca de canciones de dominio público | P0 | Media | 04-contenidos.md |
| 9 | Loop A–B, velocidad, manos separadas | P1 | Baja | modulos/03-practica.md |
| 10 | Importar MusicXML y MIDI | P1 | Baja | modulos/06-importar.md |
| 11 | Importar PDF o foto (OMR) | P1 | Alta | modulos/06-importar.md |
| 12 | MP3 a piano | P1 | Alta | modulos/07-mp3-a-piano.md |
| 13 | Explicación automática de una partitura | P1 | Media | modulos/06-importar.md |
| 14 | Detector de acordes | P2 | Baja | modulos/08-herramientas.md |
| 15 | Entrenamiento auditivo | P2 | Baja | modulos/08-herramientas.md |
| 16 | Lectura a primera vista | P2 | Media | modulos/08-herramientas.md |
| 17 | Composición y exportar | P2 | Media | modulos/08-herramientas.md |
| 18 | Progreso, rachas, logros | P1 | Baja | modulos/09-progreso.md |
| 19 | Control del teclado por MIDI (instrumento, acompañamiento) | P2 | Baja | modulos/01-midi.md |
| 20 | App offline instalable (PWA) | P1 | Baja | 03-arquitectura.md |
| 24 | Cuentas de usuario y varios perfiles por cuenta | P1 | Media | modulos/12-cuentas.md |
| 25 | Oso mascota guía | P1 | Media | modulos/11-mascota-y-narracion.md |
| 26 | Narración con voz sintética masculina | P1 | Baja | modulos/11-mascota-y-narracion.md |
| 27 | Animaciones 3D (manos y teclado) | P2 | Alta | modulos/11-mascota-y-narracion.md |
| 28 | Lecciones de acordes para acompañar canciones | P1 | Media (contenido) | 04-contenidos.md |
| 29 | Video a partitura (videos de notas que caen, experimental) | P2 | Alta | modulos/13-video-a-partitura.md |
| 21 | Modo maestro | F2 | Alta | modulos/10-fase-2.md |
| 22 | Guitarra por micrófono | F2 | Alta | modulos/10-fase-2.md |
| 23 | Improvisación sobre pista | F2 | Media | modulos/10-fase-2.md |

## Fuera de alcance
- Cobrar, vender cursos o mostrar publicidad.
- Compartir arreglos de canciones con derechos.
- Apps móviles nativas (Android/iOS).
- Safari y Firefox (no tienen Web MIDI completo o lo piden con permisos especiales).

## Requisitos no funcionales
| Requisito | Meta |
|---|---|
| Latencia teclado → pantalla | < 50 ms |
| Arranque de la app (ya instalada) | < 3 s |
| Funcionamiento sin internet | Todo excepto OMR y separación de voz si el servidor no corre local |
| Resolución mínima | 1366×768 |
| Idioma | Español (México) |
| Accesibilidad | Colores de calificación con forma además de color; letra mínima 14 px (con las excepciones de `15-diseno-visual.md`) y tamaño de texto de 100 a 150 % (Ajustes → Pantalla); movimiento tranquilo; navegable con teclado de computadora |
| Privacidad | Progreso y perfiles en el navegador (IndexedDB); con cuenta, se sincronizan con Supabase (pendiente, `modulos/12-cuentas.md`). PDFs y MP3 solo se procesan, no se guardan en el servidor |
| Sonido | Sale principalmente por las bocinas del teclado (salida MIDI); laptop como opción |
| Nomenclatura | Do-Re-Mi por defecto; A-B-C-D (cifrado americano) como opción |
| Teclado virtual | 61 teclas por defecto; 88 como opción |
