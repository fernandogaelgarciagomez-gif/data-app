# 11. Concurso

**[PENDIENTE]** Casi todo: nombre del concurso, sede, fecha, categoría, requisitos, criterios de evaluación, formato de entrega.

## Materiales probables
- Demo en vivo (unos 6 min, guion abajo): conectar teclado → lección → tocar y calificar → importar → MP3 a piano.
- Video de respaldo (2–3 min).
- Póster o presentación.
- Documento técnico (esta documentación resumida).
- Repositorio de código.

## Guion de demo (versión 2, 2026-11-01)
Unos 6 minutos, pensado para el prototipo como está hoy. Se ajusta cuando se sepa cuánto tiempo da el concurso: si hay menos, se quitan los pasos 6 y 7; si hay más, se agrega el entrenamiento de oído.

| # | Tiempo | Qué se dice | Qué se hace en la pantalla |
|---|---|---|---|
| 1 | 0:30 | "Aprender piano solo es difícil: un libro no te dice si tocaste bien, y las clases cuestan." | Inicio, con Bit saludando |
| 2 | 0:20 | "Conecto mi teclado por USB, sin instalar nada." | Mi teclado: el indicador pasa a verde; tocar unas teclas y se encienden en el teclado de la pantalla |
| 3 | 1:00 | "Las lecciones empiezan desde cero: ni siquiera hay que saber dónde está el Do." | Lección 1.1: explicación con Bit y su voz, la imagen del teclado, y el Pruébalo "toca todos los grupos de dos negras" |
| 4 | 1:30 | "Ahora toco una canción. Data me escucha y califica cada nota: a tiempo, tarde o equivocada." | Partituras → Oda a la alegría → modo Tiempo, con conteo y metrónomo. Al final, resultados con estrellas, mapa de compases y Bit celebrando. Equivocarse a propósito en una nota para que se vea el rojo |
| 5 | 0:30 | "Yo empecé desde cero con esta app." | Progreso: racha, minutos, logros y las mejoras de Bit |
| 6 | 1:00 | "También acepta tus propias partituras y canciones." | Partituras → importar un MusicXML preparado y abrir ℹ Explicación. Si el servidor de PDF está desplegado, importar un PDF; si no, decirlo y seguir |
| 7 | 1:00 | "Y si tienes una canción en MP3, te propone un arreglo para piano." | Herramientas → MP3 a piano con un audio preparado (propio o de dominio público); abrir el arreglo como partitura |
| 8 | 0:30 | "Es gratis, en español, funciona sin internet y será de código abierto." | Ajustes → Sin internet en verde |

### Antes de la demo
- [ ] Abrir la app con internet al menos una vez y revisar **Ajustes → Sin internet**: la app y el sonido de piano guardados.
- [ ] Si se va a usar el respaldo: abrir Docker con `docker/abrir-docker.ps1`, correr `docker compose up -d` y probar con el wifi apagado. Las imágenes ya están construidas en esta laptop (2026-11-02); en otra computadora hay que construirlas antes, con internet. Sin esto, el plan B de "No hay internet" no sirve para leer PDF.
- [ ] Para la demo de PDF, llevar uno limpio y, mientras no se vuelva a medir la corrección del tresillo con Audiveris real, sin digitación: Audiveris toma el dedo 3 como tresillo (`10-pruebas.md`).
- [ ] Si para el día de la demo ya hay licencia y el repositorio es público (`12-preguntas-abiertas.md`), cambiar "será de código abierto" por "es código abierto" en el paso 8 y en el póster.
- [ ] Perfil de demo con las Unidades 1 y 2 completas (crearlo antes y guardarlo con Progreso → Respaldo), para que la ruta muestre estrellas y Bit tenga sus mejoras.
- [ ] Calibrar la latencia en Mi teclado → Latencia con el teclado y la laptop del día.
- [ ] Teclado sin transposición, volumen medio, ACMP apagado y sonido por el teclado (Ajustes → Sonido).
- [ ] Brave o Chrome en pantalla completa, a 100 % de zoom; probar el proyector a 1366×768.
- [ ] Archivos preparados en el escritorio: el MusicXML para importar y el audio para MP3 a piano.
- [ ] Ensayar el guion completo tres veces con el cronómetro.

### Si algo falla
| Falla | Plan B |
|---|---|
| El teclado no conecta | Seguir con el teclado de la computadora (A S D F G H J K) y decirlo; el video de respaldo muestra el teclado real |
| No hay internet | La app ya está guardada (PWA); si hace falta el servidor de PDF, `docker compose up` en la laptop |
| La laptop va lenta | Ajustes → Pantalla → Movimiento → Tranquilo, y apagar a Bit mientras tocas |
| MP3 a piano tarda | Tener el arreglo ya guardado en Tus partituras y abrirlo directo |

## Póster (borrador, 2026-11-01)
Contenido para un póster vertical de 60 × 90 cm con el estilo de la app (fondo oscuro, morado y magenta, ver `15-diseno-visual.md`). Faltan el formato oficial, el logotipo final y los datos del equipo.

1. **Encabezado:** "DATA" con el logotipo y la frase "Un maestro de piano gratuito que escucha lo que tocas". Escuela, equipo y asesor.
2. **El problema** (3 líneas): aprender solo no te corrige; las clases cuestan; las apps conocidas son de pago y en inglés.
3. **La solución:** captura de una partitura en modo tiempo con notas calificadas y el teclado encendido. Tres íconos: conecta tu teclado por USB, toca, Data te dice si fue la nota correcta y a tiempo.
4. **Cómo funciona:** el diagrama de arquitectura de `03-arquitectura.md` simplificado: teclado → Web MIDI → motor de calificación → partitura y resultados.
5. **Lo que ya hace:** 45 lecciones desde cero con Bit, 72 partituras, metrónomo, herramientas (acordes, oído, lectura, componer), importar MusicXML y MIDI, MP3 a piano, uso sin internet.
6. **Resultados:** la tabla de la prueba de conexión (Tabla 7 del proyecto final) y, cuando existan, las de las pruebas con principiantes: tiempo para terminar la Unidad 1 y precisión.
7. **Bit:** imagen grande de Bit 3D con sus mejoras por unidad.
8. **Impacto:** gratis, en español, sin internet y será de código abierto; con un teclado y una computadora basta.
9. **Pie:** código QR a la app publicada (<https://data-app-mocha.vercel.app>, o el dominio final si se elige otro) y créditos (Salamander Grand Piano, OSMD, VexFlow, Tone.js).

Las capturas se toman de la app con el perfil de demo, a 1920×1080.

## Evidencias a recolectar durante el desarrollo
- Progreso de Fer como alumno (precisión por semana).
- Resultados de pruebas con principiantes.
- Capturas y videos de cada etapa.
