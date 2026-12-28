# 18. Backlog

Formato: historia de usuario → criterio de "hecho". Las tareas se llevan en este archivo; no se usan los Issues de GitHub.

## Pendientes

### Herramientas (en este orden)
- [x] **Descargar e instalar Python 3.11.** Descargado el 2026-10-28 desde python.org, con firma y SHA256 verificados. Fer lo instaló con doble clic el 2026-10-29. La instalación silenciosa que lanzó Claude había fallado con el error 0x80070003.
- [x] Instalar pnpm: 12.16.1, el 2026-10-29.

### Contenido de las Unidades 1–10
- [ ] Fer prueba las 45 lecciones en el teclado con `revision/guion-lecciones.md` y anota dudas.
- [ ] Abrir las 72 partituras de `public/contenido/partituras/` en MuseScore 4 y revisar que se vean bien.
- [ ] Ajustar los límites de fuerza (suave ≤ 55, fuerte ≥ 85) con el PSR-E383.
- [ ] Verificar la melodía de "Los pollitos dicen" y si cabe en Do–Sol; si sí, agregarla a la Unidad 2.
- [ ] Revisar las decisiones nuevas: canción y cápsula solo al final de cada unidad, y los campos nuevos de lección (`06-modelo-de-datos.md`).
- [ ] Decidir con el maestro dónde va la Canción de cuna de Brahms (no cabe en la posición de Do).
- [ ] Transcribir un ejercicio de Beyer Op. 101 desde una edición de dominio público (IMSLP) para la lección 4.4.
- [ ] Revisar con el maestro la versión simplificada del Minueto en Sol y su digitación (Unidad 6).
- [ ] Verificar las melodías de La cucaracha, Can-can y Aura Lee con el maestro y escribirlas (Unidades 7 y 8).
- [ ] Verificar La bamba, la Barcarola de Offenbach, Sobre las olas y el Minueto K. 2 (Unidades 9 y 10).
- [x] Hacer las 69 imágenes (2026-11-01): dibujadas en `src/lessons/images/`, se revisan juntas en `/imagenes`. Falta que el maestro las revise junto con las unidades.
- [ ] Hacer los 4 videos de manos: postura, mano curva, posición de Do y legato.
- [ ] Revisión del maestro de música.

### Mejorar las lecciones
Idea de Fer del 2026-12-23: hay piezas de las lecciones que se le complican, y Aprender paso a paso se hizo después de las unidades. El porqué de cada punto está en `modulos/05-lecciones.md`. En este orden:
- [x] **Aprender paso a paso dentro de la lección** (2026-12-23): botón en las 10 canciones y en los ejercicios de 8 compases o más; al salir se regresa al mismo paso, y el paso se sigue aprobando tocando la pieza.
- [x] **Ayuda cuando se atora** (2026-12-23): tras dos intentos sin llegar al mínimo ofrece ir más despacio, repetir solo los compases que fallaron o aprenderla paso a paso. No cuenta para el paso y se puede ignorar.
- [ ] Que Fer pruebe la ayuda con el PSR-E383 en las piezas que se le complican: si dos intentos y el 70 % son buenos valores.
- [x] **Cada mano antes de juntarlas** (2026-12-23) en las 6 canciones a dos manos: Vals de Bit, Martinillo, El son de Bit, Tres acordes, La despedida de Bit y Canta con Bit. Se puede saltar.
- [x] **Una velocidad intermedia** (2026-12-23) entre A mi ritmo y Con el pulso en las 10 canciones, a unos tres cuartos de la final. Se puede saltar y no cuenta para las estrellas.
- [ ] **Enseñar las herramientas nuevas** donde sirven: Notas que caen, De memoria y Mi pasada no aparecen en las lecciones. Revisar primero cuáles textos cambiarían.
- [ ] Que el maestro de música revise el orden de los pasos y las velocidades intermedias (55, 60 y 50).

### Rendimiento, celular y calidad de vida
Plan del 2026-12-23. Fer reportó que la laptop se traba con menos de 20 % de batería, y sus amigos, que en celular (Chrome y Brave) va mal.
- [x] Etapa 1 (2026-12-23): bordes de las tarjetas quietos, Ajustes → Pantalla → Efectos con modo automático, secciones abajo en celular, panel de práctica plegado y teclado por tramos. En un celular simulado, Canciones pasó de 20 a 60 cuadros por segundo.
- [ ] Probar las etapas 1 y 2 en celulares reales (Chrome y Brave) y en la laptop con menos de 20 % de batería, desconectada.
- [x] Etapa 2, carga (2026-12-23): en un celular simulado, el congelón más largo al abrir una lección bajó de unos 0.9 a 0.27 segundos, y el de Inicio de 0.4 a 0.35 (el trabajo total, de 1.3 a 0.8). Bit se arma al llegar a él, con una pausa de unos 0.4 segundos.
- [x] Etapa 2, descarga (2026-12-23): MP3 a piano se guarda al usarlo o desde Ajustes → Sin internet. La primera visita guarda 4.8 MB en lugar de 6.7.
- [x] Etapa 2, al tocar (2026-12-23): solo se redibujan las teclas que cambian y el fondo se queda quieto mientras se toca.
- [x] Tocar libre en celular (2026-12-23): el pentagrama se encoge y se ve completo, también acostado y en pantallas chicas.
- [ ] Abrir una partitura en celular todavía congela la pantalla unos 0.8 segundos: es lo que tarda OpenSheetMusicDisplay en dibujarla. Ver si se puede dibujar por partes.
- [x] La primera nota se perdía a veces en **A mi ritmo** (2026-12-23). Era un error de la app, no de la prueba, y podía pasar en cualquier pieza, también en las lecciones: si la partitura terminaba de dibujarse en el momento justo, la práctica avanzaba una posición antes de saber qué nota tocaba. Arreglado en `ScorePractice.tsx`. Era una de tres causas de que fallara la prueba del modo exposición; las otras dos eran de la prueba: tocaba antes de que la partitura volviera a cargar, y con el Bit 3D el navegador de pruebas dejaba atoradas algunas descargas. Con todo corregido pasó 40 de 40; con la prueba corregida y sin el arreglo de la app fallaba 2 de 10.
- [ ] Averiguar por qué el navegador de las pruebas a veces se queda parado de 10 a 70 segundos al abrir la primera pantalla (también en `main`; `10-pruebas.md`).
- [x] Etapa 3, continuar (2026-12-23): una lección a medias se abre en el primer paso sin hacer, y Inicio y Lecciones dicen en cuál vas (`modulos/05-lecciones.md`).
- [x] Etapa 3, Canciones (2026-12-23): buscador en la Biblioteca, favoritas con ☆ en las incluidas y en las propias, y las últimas 4 abiertas en Recientes (`07-pantallas.md`).
- [x] Etapa 3, al practicar (2026-12-23): botón de pantalla completa en lecciones, canciones y Tocar libre, y la pantalla no se apaga mientras se toca.
- [ ] Probar la etapa 3 en celulares reales: que la pantalla de verdad no se apague y que pantalla completa se vea bien. *En iPhone no hay botón de pantalla completa: Safari no la ofrece para páginas.*
- [x] Etapa 3, respaldo (2026-12-23): ya existía en Progreso → Respaldo, pero al restaurarlo los resultados y el avance de Mis canciones se quedaban con el número viejo de cada canción. Ahora siguen a su canción, y el archivo también lleva el avance de Aprender paso a paso (`modulos/09-progreso.md`).
- [x] Manual de usuario (2026-12-23): Efectos, uso en celular y guardar MP3 a piano, con capturas nuevas.

### Documento del proyecto final
- [ ] Confirmar los $4,351 de "Otros gastos e imprevistos" (Tabla 6). Fer dio la laptop ($10,000), el cable ($300) y el total ($20,000); con el teclado ($5,349) faltaban $4,351, y esa fila los completa.
- [x] Desfases corregidos (2026-12-23) en el informe, el cartel, los manuales, la exposición y `docs/`: cifras al 14 de diciembre, 607 minutos de lecciones (629 desde el 2026-12-23), 66 términos, laptop actual, Docker sin instalar y cronograma. *Faltan los datos de Fer: mediciones, correo de contacto, resultado de la fase local, fecha de las pruebas y costo de la laptop en la Tabla 6.*
- [x] Fechas de la Tabla 1 confirmadas por Fer (2026-12-05): lo del 14 de noviembre al 3 de diciembre queda hecho, y las pruebas con principiantes, el maestro y la fase local son el 14 de diciembre.
- [x] Registro en el SIGPE: **27-AD1596**. Puesto en el encabezado del informe, los manuales, el cartel y la bitácora (2026-12-05).
- [ ] Bitácora del concurso: libro de actas foliado, a mano, con firma y comentarios del asesor. El guion por fechas y por sesión de trabajo está en `bitacora/Guion_bitacora_Data.docx` (2026-11-15, 89 páginas). Falta comprar el libro, pasarlo a mano, pegar las evidencias, las firmas, y seguir escribiendo el mismo día de cada actividad. Requisitos en `11-concurso.md`.
- [x] Manual de usuario y manual de instalación (2026-11-14), en `manuales/`, con las 11 secciones que pide la guía y capturas reales de la app en `manuales/capturas/` (tomadas con Playwright y el teclado simulado, a 1366 × 768). Todo sale de la documentación y del código.
- [ ] Manuales: poner el correo de contacto (el número de registro ya está, 2026-12-05), que Fer los revise con la app abierta, e imprimirlos engargolados con cubiertas transparentes. Si cambia una pantalla, volver a tomar su captura.
- [x] Cartel científico (2026-11-14): `cartel/Cartel_Data_Piano.pdf`, 120 × 90 cm en tres paneles (30, 60 y 30 cm), con los 11 elementos de la guía y texto tomado del informe.
- [ ] Cartel (el número de registro ya está, 2026-12-05): revisarlo, actualizar Resultados, Análisis y Conclusiones cuando haya pruebas con principiantes y con el maestro, decidir tríptico o lona e imprimirlo.
- [ ] Formatos FOAPA, FOCOMO y FOAS, y FOHE por las pruebas con principiantes.
- [ ] Definir con el asesor la línea de investigación para el FOREG. El informe no la menciona.
- [ ] Coevaluación: la rúbrica de prototipo didáctico la pide y Data Piano no la tiene. Decidir si se agrega o cómo se explica.
- [ ] Factibilidad financiera: comparar el costo con el beneficio o precio potencial, como pide la guía.
- [ ] Imprimir el informe engargolado, con portada transparente y contraportada amarilla.
- [x] Referencias de 2023 en adelante, como pidió el asesor (2026-11-28): Bardin ya no se cita; el análisis de contenido se apoya en Hernández-Sampieri y Mendoza Torres (2023).
- [ ] Llevarle al asesor la versión corregida y guardar sus comentarios como `revision/Proyecto_final_Data_revision_profesor_v2.docx`.
- [x] ~~Decidir la fecha de la portada.~~ El formato del concurso no lleva portada (2026-11-14).
- [ ] Completar la búsqueda formal de anterioridades y describir lo encontrado en el apartado 13. La guía pide cuatro portales: <https://eservicios.impi.gob.mx/seimpi/>, <https://siga.impi.gob.mx/>, <https://marcia.impi.gob.mx/marcas/search/quick> y <https://patents.google.com/>. Incluye la búsqueda fonética de "Data Piano".
- [ ] Hacer los registros de la estrategia del apartado 13: INDAUTOR (programa, lecciones, guiones e imágenes) y marca (Data Piano, Bit y el nombre del método).
- [x] "Costo bajo o mínimo" en todos lados: app, README, documentación, manuales, cartel y exposición (2026-12-05).
- [ ] Actualizar los apartados 14 y 15 cuando haya resultados: mediciones con el teclado, pruebas con principiantes y revisión del maestro. El documento está en 27 páginas, el máximo: lo que se agregue hay que compensarlo.
- [x] Séptima actualización de `Proyecto_final_Data.docx` (2026-11-14): formato del XXIX CNPyPE 2027 como prototipo didáctico. Sin portada ni índice; encabezado con `[N.º DE REGISTRO]` y el nombre del proyecto; títulos en Arial 11 a la izquierda; tablas a 11 puntos; citas APA sin números volados y referencias sin numerar, con sangría francesa (18, sin el manual de APA, que ya no se cita); hipótesis y objetivos en la misma hoja; títulos de los apartados como en la guía; 26 páginas medidas con Word. Contenido nuevo: modalidad didáctica en la Introducción, con la estructura del informe; necesidad educativa en la Justificación; «Data Piano» como nombre para la protección, acordado con el asesor (apartado 13); apartado 8.6 "Instrumentos de evaluación" en lugar del avance al 10 de noviembre; Tabla 1 con el registro en el SIGPE y la fase local. Recortes para caber: lo terminado de la Tabla 1 se juntó por fecha, el cable se sumó al teclado en la Tabla 6 ($5,649) y se acortaron los apartados 8, 11 y 14. Sin anexos, por indicación del asesor.
- [x] Sexta actualización de `Proyecto_final_Data.docx` (2026-11-10): aplica los 21 comentarios de la revisión 1 del asesor, guardada con sus comentarios en `revision/Proyecto_final_Data_revision_profesor_v1.docx`. "Gratuita" pasa a "costo bajo o mínimo" en todo el documento; costos con total de $20,000 (laptop $10,000, cable $300, teclado $5,349 y otros gastos $4,351); cronograma por fechas (Tabla 1); las fuentes pasan a Referencias, numeradas del 1 al 19, con números volados enlazados; sin anexos; salto de página por título; Marco teórico en 3 hojas y Planeación en 4. Nueva cita: Ley Federal de Protección a la Propiedad Industrial, art. 47. Sin etiquetas en negritas al inicio de los párrafos (se conservan H1 y H2) y con el nombre de Fernando Gael García Gómez en la Tabla 2.
- [x] Quinta actualización de `Proyecto_final_Data.docx` (2026-11-10): avance al 10 de noviembre (lección automática, modo espera con tramo y mano, Tocar libre con ritmo, tresillo falso en el servidor y video a partitura), 448 pruebas unitarias, 15 del servidor y 71 de interfaz, nuevo apartado 14.5 (video a partitura, con la Tabla 10 del acierto medido; el temario pasa a ser la Tabla 11), la fuerza solo en los pasos Pruébalo, "cuando se publique el código, de código abierto", y en las Referencias Bardin (1991, ficha de Akal: *Análisis de contenido*) y las dos patentes (Salter, 2007 y 2010). Word pide actualizar los campos al abrirlo para recalcular el índice. La lista de Fuentes de la Introducción va numerada del 1 al 18 (incluye los tres libros sin enlace) y cada cita del texto lleva su número volado, enlazado a su fuente (Ctrl + clic en Word, clic en el PDF). *Falta: confirmar con el libro en mano el año y la edición de Bardin, y revisarlo en PDF.*
- [x] Cuarta actualización de `Proyecto_final_Data.docx` (2026-11-05): la Introducción abre con la motivación principal (que Fernando aprenda a tocar el piano) y cierra con los enlaces de las fuentes citadas; índice con las páginas que calculó Word. Falta en las Referencias: Bardin, que se cita en el apartado 8.5, y las dos patentes del apartado 13.
- [x] Tercera actualización de `Proyecto_final_Data.docx` (2026-11-04): avance al 4 de noviembre, app publicada, repositorio en GitHub, respaldo con Docker probado, vista cascada, 304 pruebas unitarias, 7 del servidor y 60 de interfaz, nuevo apartado 14.4 (lectura de PDF y pruebas automáticas), objetivos y conclusiones; índice con las páginas que calculó Word. Revisado en PDF. Siguen pendientes los datos que pone Fer: nombre del alumno, equipo y logotipos, y la fecha de la portada, que sigue en 31 de octubre.
- [x] Actualizar `Proyecto_final_Data.docx` con el avance real (2026-10-31): avance al 31 de octubre, resultados, conclusiones, estado de los objetivos, bibliotecas, metodología y canciones del Anexo A. Segunda actualización (2026-11-01): avance al 1 de noviembre (semanas 7 y 8), 277 pruebas, 45 lecciones, 72 partituras, 11 cápsulas, 69 imágenes, bibliotecas, riesgos, resultados y conclusiones; deja claro que con el teclado solo se probaron las semanas 1 a 6. Faltan los datos del equipo, los logotipos y actualizar la tabla de contenido al abrirlo en Word (clic derecho → Actualizar campos).

### Lo que falta, por fechas
Fechas reacomodadas el 2026-11-14 con las del concurso y el 2026-12-05 con la fecha de la fase local y el 2026-12-12 con lo hecho el 7 y el 8 de diciembre, las mismas de la Tabla 1 del documento. Las 8 semanas van del 29 de octubre al 23 de diciembre. Cada tarea tiene su detalle en este backlog o en el archivo que se indica.

| Fechas (2026) | Qué falta |
|---|---|
| 10–14 de noviembre | Cerrar las correcciones de la revisión 1 y adaptar el informe al formato del concurso (hecho el 2026-11-14); llevarle al asesor la versión corregida |
| 7 de diciembre | ✅ Hecho: Fer probó con el PSR-E383 lo agregado después del 29 de octubre (herramientas, Componer, Bit 3D, cascada, lección automática, Mis canciones, pestañas nuevas y aviso de desconexión) |
| 8 de diciembre | ✅ Hecho: exposición en el salón (5D, hora y media); cinco compañeros usaron la app y aprobaron lecciones de la Unidad 1. Prueba informal: sin cronometrar ni guía de observación |
| Por reprogramar (eran del 15 al 18 de diciembre) | Medir la detección (< 2 s), la latencia (< 50 ms) y el desfase del metrónomo. Prueba con ACMP encendido (`12-preguntas-abiertas.md`). Ajustar los límites de fuerza. Probar el respaldo con el wifi apagado y el sonido de piano sin internet (`10-pruebas.md`) |
| Por reprogramar (eran del 15 al 18 de diciembre) | Cuentas con Supabase (necesita el proyecto y las llaves de Fer). Subir el servidor de PDF a Hugging Face (necesita la cuenta de Fer). Volver a medir los 4 PDF con Audiveris real, con la corrección del tresillo, y probar PDF de MuseScore y escaneados |
| Por reprogramar (eran el 14 de diciembre) | Pruebas con 3 a 5 principiantes (H1), con FOHE, y revisión del maestro de música, canciones por verificar y comparar la calificación automática con la suya (H2) |
| 14 de diciembre | ✅ Hecho: fase local del concurso; Fer expuso a unas 80 personas. Falta anotar el resultado y los comentarios del jurado |
| Por reprogramar (eran del 15 al 18 de diciembre) | Separación de voz con Demucs. Los 4 videos de manos. Fer prueba las 45 lecciones y revisa las 72 partituras. Pendientes de video a partitura: fondo de video en movimiento, notas repetidas en videos de solo teclas, 6/8 y una medición a ciegas (`modulos/13-video-a-partitura.md`) |
| 21–23 de diciembre | Correcciones posteriores a la fase local y versión para la fase estatal; elegir la licencia y publicar el repositorio |
| Sin fecha | Dominio, logotipo de Data Piano y hoja de personaje de Bit (`12-preguntas-abiertas.md`) |

## Semana 1
- [x] Como alumno, conecto mi teclado y la app lo reconoce → indicador verde en < 2 s. *Probado con el PSR-E383 el 2026-10-31: lo reconoce. Falta medir el tiempo exacto.*
- [x] Como alumno, toco una tecla y se ilumina en el teclado virtual con su nombre → < 50 ms. *Probado con el PSR-E383 el 2026-10-31. Con ratón y teclado de PC el retraso de entrega es < 1 ms; falta medirlo con el teclado real.*
- [x] Como alumno sin teclado, toco con ratón o teclado de PC. Probado en el navegador el 2026-10-29.
- [x] Proyecto base: Vite, TS, Tailwind con tokens de diseño, rutas, despliegue en Vercel. *Repositorio privado en GitHub y app publicada en <https://data-app-mocha.vercel.app> el 2026-11-02.*
- [x] Contenido: borrador Unidades 1–2 (`public/contenido/`, guion en `revision/guion-lecciones.md`). Falta la prueba de Fer en el teclado.

## Semana 2
- [x] Lo que toco aparece en el pentagrama (modo libre). Pestaña "Tocar libre" (`/libre`), gran pentagrama con VexFlow; probado con ratón y teclado de PC el 2026-10-29.
- [x] Cargar un MusicXML y verlo con cursor. Pestaña "Partituras" (`/partituras`) con las 9 partituras de la Unidad 2; el cursor marca en el teclado la tecla siguiente y puede "avanzar al tocar".
- [x] Sonido por el teclado (salida MIDI) y por la laptop. Salida elegible en Ajustes (Teclado, Laptop o Ambos) y piano Salamander en la laptop. Salida MIDI probada con el PSR-E383 el 2026-10-31.
- [x] Pestañas: una por sección de la app (Inicio, Mi teclado, Tocar libre, Partituras, Ajustes) y pestañas internas en "Mi teclado" (pedido de Fer).
- [x] Contenido: borrador de la Unidad 3 (2026-10-29). Falta que Fer pruebe las Unidades 2 y 3.

## Semana 3
- [x] Motor de calificación con pruebas unitarias (`src/practice/grader.ts`, 14 pruebas). Se conecta a la pantalla en la semana 4, con el modo tiempo y el metrónomo.
- [x] Lectura de MusicXML a la línea de tiempo de notas esperadas (`src/score/timeline.ts`, 6 pruebas).
- [x] Modo espera en Partituras: tecla roja si te equivocas, aciertos, errores, tiempo y resultado con estrellas. Probado con la Oda a la alegría el 2026-10-29.
- [x] Contenido: borrador de las Unidades 4 y 5 (2026-10-29). Falta la prueba de Fer.
- [x] La partitura abierta se ve completa sin bajar: partitura, controles y teclado en una sola pantalla (pedido de Fer, 2026-10-29). Probado en Chrome con el PSR-E383 el 2026-10-31.

## Semana 4
- [x] Metrónomo suelto con `Tone.Transport`: tempo, tap tempo, compases, subdivisión, acento, volumen (pestaña Herramientas, 2026-10-29). El clic suena por el teclado (canal 10) desde el 2026-10-29. Probado en el PSR-E383 el 2026-10-31; falta medir el desfase de 5 minutos.
- [x] Modo tiempo con metrónomo y conteo previo (2026-10-29). Probado con el PSR-E383 el 2026-10-31.
- [x] Loop A–B, velocidad, manos separadas, repetir y subida automática (2026-10-29).
- [x] Resultados con mapa de compases, sugerencia del tramo más débil y mejor intento (2026-10-29). Aparecen encima de la partitura; la pantalla aparte llega con el motor de lecciones.
- [x] Calibración de latencia en Mi teclado → Latencia (2026-10-29). Probada con toques simulados (60 ms tarde → 52 ms ±2); calibrada con el PSR-E383 el 2026-10-31.
- [x] Contenido: borrador de la Unidad 6, con 4 lecciones, 9 partituras y la cápsula "Un minueto con el autor equivocado" (2026-10-29). Falta la prueba de Fer.
- [x] **Demo interna:** tocar y calificar una canción con el PSR-E383 en modo tiempo. Hecha el 2026-10-31: todo funciona.

## Semana 5
- [x] Motor de lecciones con todos los tipos de paso menos `oido` (2026-10-29). Lección 1.1 completada de principio a fin en el navegador y paso de ritmo de la 2.3 aprobado en modo tiempo.
- [x] Ruta de unidades con candados y estrellas (2026-10-29).
- [x] Progreso en IndexedDB: lecciones, intentos, minutos por día, respaldo JSON (2026-10-29).
- [x] Perfiles locales con selector al abrir (2026-10-29).
- [ ] Cuentas con Supabase y sincronización. *Falta que Fer cree el proyecto y pase las llaves a `.env.local`.*
- [x] Logros, racha y evolución de Bit en 2D (2026-10-29).
- [x] Narración con `speechSynthesis` (2026-10-29). Los audios de Piper quedan pendientes.
- [x] Contenido: borrador de las Unidades 7–8, con 8 lecciones, 9 partituras y 2 cápsulas (2026-10-29). Las canciones son propias hasta verificar las del temario.
- [x] Paso de oído (intervalos) y notas dobles en el generador de partituras (2026-10-29).

## Semana 6
- [x] Importar MusicXML, .mxl y MIDI a la biblioteca del perfil (2026-10-29).
- [x] Revisión y editor de corrección (2026-10-29). La revisión junto al PDF espera al servidor.
- [x] Servidor OMR: código en `servidor/` con FastAPI, Audiveris, Dockerfile, docker-compose y motor de prueba; 6 pruebas (2026-10-29).
- [ ] Construir la imagen con Audiveris, medir con PDFs reales (≥ 95 % en un PDF de MuseScore) y subirlo a un Hugging Face Space. *Imagen construida y lectura medida con 4 PDFs de LilyPond el 2026-11-02: 100 % en alturas y 92.9 % en altura y figura, por el dedo 3 leído como tresillo (`10-pruebas.md`). Se corrigió que ningún PDF se podía leer porque `-sheets` tomaba la ruta del PDF como página. Faltan PDFs de MuseScore y escaneados, y subirlo: necesita la cuenta de Fer en Hugging Face.*
- [x] Explicación automática de partituras (2026-10-29).
- [x] Contenido: borrador de las Unidades 9–10, con 8 lecciones, 11 partituras y 2 cápsulas (2026-10-29). Las 10 unidades ya tienen borrador.
- [x] Contenido: unidad extra de acordes (A.1–A.5), hecha en la semana 7 (2026-10-31).
- [x] Staccato, matices y barras de repetición en el generador; repeticiones desenrolladas al calificar (2026-10-29).

## Semana 7
- [x] MP3 a piano en el navegador con Basic Pitch, en tres niveles (2026-10-31). Probado con un audio generado: tempo, tonalidad y acordes exactos. Falta probarlo con canciones reales, la separación de voz con Demucs en el servidor y probarlo con el PSR-E383.
- [x] Detector de acordes con diccionario, oído (intervalos, acordes y melodías, con el logro Oído fino) y lectura a primera vista contrarreloj (2026-10-31). Probados con el PSR-E383 el 2026-12-07.
- [x] Metrónomo en su propia pestaña con 8 sonidos, acentos por pulso, 5/4 y 12/8, semicorcheas, subida automática, compases mudos y temporizador (pedido de Fer, 2026-10-31). Falta oír los sonidos por el PSR-E383.
- [x] Tu pulso en el metrónomo: cada nota tocada se califica como a tiempo, adelantada o atrasada, con resumen (pedido de Fer, 2026-10-31). Probado con el teclado de la computadora; falta con el PSR-E383.
- [x] Composición y exportar (2026-10-31): pestaña Componer en Herramientas (grabar con metrónomo, escuchar, guardar en Mis composiciones y corregir en el editor) y exportar a MusicXML, MIDI y PDF desde Componer y desde Tus partituras; logro Compositor. Probado en el navegador con el teclado de la computadora y, el 2026-12-07, con el PSR-E383.
- [x] Contenido: unidad extra de acordes con su canción (Canta con Bit) y su cápsula (2026-10-31).
- [ ] Contenido: canciones del temario por verificar y revisión del maestro.

## Semana 8
- [x] PWA offline (2026-10-31): service worker con vite-plugin-pwa, toda la app y el contenido guardados, muestras del piano en caché, aviso de versión nueva, tarjeta Ajustes → Sin internet e íconos nuevos con el logotipo actual. Probado con `pnpm preview` y el servidor apagado.
- [x] Respaldo Docker local (2026-10-31): `Dockerfile` de la app con nginx y `docker-compose.yml` en la raíz con la app y el servidor. *Construido y probado el 2026-11-02 con Audiveris 5.11.0 (`10-pruebas.md`). Docker Desktop se abre con `docker/abrir-docker.ps1` (`17-entorno-de-desarrollo.md`). Falta probar la laptop completa con el wifi apagado.*
- [x] Bit 3D (2026-10-31): hecho con three.js en el código, con las 10 mejoras, animaciones y respaldo 2D.
- [x] Bit en toda la app (2026-10-31): explica junto al texto con la voz, celebra o da ánimo en los resultados, estrena la mejora al completar una unidad, mini Bit que reacciona mientras tocas (lecciones y partituras) y baila en Tocar libre; interruptor en Ajustes → Práctica y Bit. *Probado con el PSR-E383 el 2026-12-07.*
- [x] Vista cascada para cualquier partitura, en espera y en tiempo (pedido de Fer, 2026-11-02). *Probada con las 72 partituras y en casos difíciles (`10-pruebas.md`). Probada con el PSR-E383 el 2026-12-07.*
- [x] Pruebas de interfaz con Playwright y teclado MIDI simulado (2026-11-02). *Encontraron y se corrigieron 6 errores, 3 de ellos anteriores a la cascada (`10-pruebas.md`).*
- [x] Lección automática para cualquier partitura: por tramos, cada mano, lento y luego a tiempo (idea de Fer, 2026-11-02). *Hecha el 2026-11-05 (`modulos/03-practica.md`): botón 🎓 Lección automática en cada partitura, también en las importadas. Probada con pruebas unitarias en las 72 partituras y de interfaz con el teclado simulado, y con el PSR-E383 el 2026-12-07.*
- [x] Modo espera con tramo y mano (2026-11-05): Manos, Desde y Hasta también en espera, y pasos nota por nota en la lección automática. *De paso se corrigió que en las partituras de una sola mano los pasos "izq" en modo tiempo se aprobaban sin tocar nada (lecciones 3.2, 8.3, A.1, A.2 y A.3).*
- [x] Tocar libre con ritmo (2026-11-05): con el metrónomo encendido, cada nota se escribe con su figura, redondeada a corcheas.
- [x] Detector de acordes con 55 casos de prueba (2026-11-05; la meta era 50).
- [x] Pruebas de interfaz de Herramientas, MP3 a piano y Componer (2026-11-05, `e2e/tools.spec.ts`).
- [x] Servidor: corregir el dedo 3 leído como tresillo (2026-11-05, `servidor/app/tuplets.py`). *Falta volver a medir los 4 PDFs con Audiveris real.*
- [x] Video a partitura, experimental (2026-11-05, `modulos/13-video-a-partitura.md`): Herramientas → Video a partitura lee un video tipo Synthesia en el navegador y lo guarda como partitura. Junta dos pistas: la tecla que se enciende y el bloque que pasa justo encima del teclado, así que un bloque blanco ya no marca la negra de al lado. *Probado con el video de Fer y con videos dibujados. Falta probar con más videos de otros canales.*
- [x] Video a partitura con destellos (2026-11-07): en un video de TikTok de Fer salían notas de las teclas vecinas por el destello blanco sobre cada tecla. Ahora los bloques se leen arriba del destello y las notas repetidas con la tecla encendida se separan; de 1164 notas se pasó a 239. *Falta probarlo con más canales.*
- [x] Nombre de la pieza al guardar en Video a partitura y MP3 a piano (2026-11-07).
- [x] Video a partitura por la zona de caída (2026-11-07): cada bloque completo en cada cuadro, separado por los huecos oscuros (la letra no lo corta), con su velocidad, el instante real de cada cuadro y las manos por color; el arreglo exacto con tempo con decimales, compás, tresillos y bemoles. En el video de TikTok de Fer: 290 notas, 132 BPM, 52 compases, sin notas falsas ni partidas. *Falta probarlo con videos de otros canales y con el PSR-E383.*
- [x] Video a partitura con grabaciones que se congelan y luego saltan (2026-11-07): el lector reconoce el salto y no pierde la primera nota. *Las 30 pruebas de video pasan solas.*
- [x] Volver a correr con el último cambio las pruebas unitarias, `e2e/video.spec.ts` y el video de TikTok de Fer (2026-11-07). *El video había pasado a 293 notas y 57 compases: el logo de la intro y la animación del final volvían a contar como notas. Corregido en lo que cuenta como caer (`modulos/13-video-a-partitura.md`), con 2 pruebas nuevas; otra vez 290 notas, 132 BPM y 52 compases. Pasan las 427 unitarias, las 72 partituras con la cascada y 70 de 71 de interfaz (las dos de la cascada que fallaban por la carga, también).*
- [x] Video a partitura con videos de otros canales (2026-11-07, pedido de Fer: "quiero para todos los posibles"). *Probado con 3 videos más de estilos distintos (fondo gris con teclado ampliado, partitura que corre arriba, Spider-Man con raya encima del teclado). Se corrigieron de forma general el fondo con notas largas, la zona que se metía en la franja de la partitura, las letras con contorno y las cajitas altas, y las orillas que se atoran en el destello; 6 pruebas nuevas. Cobertura y precisión: 94/100, 96/99, 91/100 y 100/99 %. Faltan videos que solo encienden las teclas y probarlo con el PSR-E383 (`modulos/13-video-a-partitura.md`).*
- [x] Medir el acierto real de Video a partitura nota por nota (2026-11-08). *18 videos con notas conocidas en 9 estilos: F1 de 98.1 % con bloques de color (11 de 14 videos arriba de 90 %) y 91.7 % en total (13 de 18). Tempo correcto en 9 de 18 (`modulos/13-video-a-partitura.md`).*
- [x] Video a partitura: una tecla que suena casi todo el video ya no desaparece (2026-11-08). *Con 18 videos nuevos: F1 de 99.8 % con bloques de color (14 de 14 arriba de 90 %) y 94.4 % en total (14 de 18).*
- [x] Video a partitura: mejor tempo y compás, con botones ½ y ×2 y selector de compás (2026-11-08). *En 18 videos nuevos: tempo correcto 11 (antes 10), equivocado 1 (antes 3), compás 16 (antes 15). De 12 con tempo entre 74 y 148 BPM, acertó 11; fuera de ese rango sale al doble o a la mitad.*
- [x] Video a partitura: los bloques blancos y grises se leen como bloques (2026-11-08). *En 4 estilos nuevos sin efectos, F1 de 99.8 a 100 % (antes 44 a 79 %). Con halo o destellos, F1 de 90.3 % en 6 videos nuevos: teclas bien, inicios unos 80 ms antes.*
- [x] Video a partitura: validar la corrección del halo con la salvedad de la orilla cortada (2026-11-11). *Medición completa: los 5 estilos con halo, destello o chispas quedan entre 96.1 y 99.0 % de F1, todos los videos arriba de 90 %, y los 4 videos reales no pierden notas. El tempo 3:2 en piezas fáciles también se corrigió (la rejilla ya no se parte en tercios).*
- [x] Video a partitura con videos de internet (2026-11-11, pedido de Fer: «que quede perfecto con cualquier variación de video»). *13 videos nuevos de Wikimedia Commons e Internet Archive, de programas y canales distintos; 6 fallaban en la primera lectura. Corregido de forma general: cuadros sin teclado (intro y final), teclados con sombra o en 3D, lo quieto (marcas de agua, barra de avance), la barra del programa encima de la zona, el nombre de la nota debajo de los bloques de teclas negras, colores apagados, bloques oscuros parecidos al fondo y fondo que cambia de imagen (se lee por tramos y avisa). De 17 videos reales, 14 se leen bien por los bloques, 1 por tramos, 1 solo por teclas y 1 no (fondo de película). 9 pruebas nuevas (`modulos/13-video-a-partitura.md`).*
- [x] Video a partitura: la lectura de respaldo (solo teclas) ya no da notas de más y pone los inicios medio cuadro antes (2026-11-11). *F1 de 71.6 a 91.0 % en 6 videos; lo que falta son notas repetidas pegadas, que el video no separa.*
- [x] Video a partitura: tempo correcto en 78 de 86 videos (antes 73) y equivocado en 1 (antes 5) (2026-11-11). *La rejilla solo se parte en mitades y pierde puntos el tempo en que casi todas las notas durarían dos tiempos o más. Ajustado mirando esos mismos videos.*
- [x] Herramientas de medición del lector en el repositorio (2026-11-11): `pnpm video:medir`, `scripts/video/` con su README; videos y cuadros en `referencias/video/medicion/` (fuera del repositorio). *Las de antes vivían en una carpeta temporal.*
- [x] La lectura del video es `readFrames`, el mismo código para la app, las pruebas y las mediciones (2026-11-11).
- [ ] Video a partitura: fondo de video en movimiento (encontrar los bloques por cómo se mueven); notas repetidas pegadas en videos que solo encienden teclas; que la zona empiece debajo de la barra del programa; una medición a ciegas con estilos nuevos (`modulos/13-video-a-partitura.md`, Pendiente).
- [ ] Video a partitura: 6/8 (hoy sale como 3/4); tresillos de semicorcheas; cada mano con más de una voz (`modulos/13-video-a-partitura.md`, Pendiente).
- [x] Que `e2e/video.spec.ts` no falle con la computadora ocupada (2026-11-10): la prueba sube una grabación fija (`e2e/fixtures/escala-cascada.webm`, hecha con `e2e/fixtures/grabar-escala.mjs`). *Pasó sola 3 de 3 y en la corrida completa: 73 de 73.*
- [x] Aviso cuando el teclado se desconecta a media sesión, y el modo tiempo se detiene sin calificar (2026-11-10, `modulos/01-midi.md`). *Probado con el teclado simulado y, el 2026-12-07, con el PSR-E383.*
- [x] Pruebas unitarias sin navegador simulado donde no hace falta (2026-11-10, `10-pruebas.md`).
- [x] Calidad del código (2026-11-13, `17-entorno-de-desarrollo.md`): lint con oxlint, `pnpm verificar`, revisión automática de la documentación (`pnpm docs:revisar`), integración continua en GitHub Actions, TypeScript más estricto y `useEffectEvent` en los pasos de las lecciones. *Corre en GitHub en cada push y pull request, en verde (revisado el 2026-12-23).*
- [x] Aviso cuando una pantalla falla al dibujarse, en lugar de la página en blanco (2026-11-13, `src/ui/ErrorBoundary.tsx`, 9 pruebas y `e2e/errors.spec.ts`). Si lo que falló fue descargar el archivo de la pantalla, solo ofrece recargar.
- [x] Progreso más protegido (2026-11-13): el respaldo se revisa antes de importarlo, con mensajes claros, y la app pide al navegador que no borre lo guardado; Ajustes → Sin internet dice si ya está protegido. *Falta ver en Chrome con la app instalada que diga "protegido".*
- [x] Escalas y arpegios con digitación (2026-11-14, `modulos/08-herramientas.md`): 12 mayores, 7 menores y 9 arpegios, cada mano, nota por nota. *Falta que el maestro revise la digitación y probarlo con el PSR-E383.*
- [x] Lectura de ritmo, el "Lee el compás" pendiente (2026-11-14, `modulos/08-herramientas.md`): dos compases en tres niveles, con conteo y cada golpe calificado. *Probado con el PSR-E383 el 2026-12-07.*
- [x] Escuchar tu pasada en el resultado del modo tiempo, junto a cómo va la partitura (2026-11-14, `modulos/03-practica.md`). *Probado con el PSR-E383 el 2026-12-07.*
- [x] Calentamientos de lectura y de oído en 18 lecciones (2026-11-14, `modulos/05-lecciones.md`): de 6 pasos de lectura y 2 de oído a 18 y 9. *Borrador: falta la revisión del maestro y que Fer los pruebe.*
- [x] Práctica de hoy en Inicio (2026-11-14, `modulos/09-progreso.md`): hasta tres repasos cortos hechos con el progreso del alumno. *Falta verla con alumnos y con el PSR-E383.*
- [x] Escalas: 7 menores armónicas y práctica con metrónomo; Ritmo: corcheas con barra (2026-11-14, `modulos/08-herramientas.md`).
- [x] Saltar al contenido con el teclado de la computadora y revisión de accesibilidad de 20 pantallas, sin controles sin nombre (2026-11-14).
- [x] Revisar `noUncheckedIndexedAccess` (2026-11-14): de 198 avisos fuera de los módulos numéricos y las pruebas, 119 revisados uno por uno y ninguno un error; se queda apagado (`14-decisiones.md`).
- [x] Mensajes de error siempre en español (2026-11-13, `src/errors.ts`): los 13 lugares que mostraban el mensaje de cualquier error ahora solo muestran los escritos para el alumno; hay un mensaje propio cuando el navegador se queda sin espacio.
- [x] Guardar o borrar ya no falla en silencio (2026-11-13): aviso si no se puede guardar la corrección de una partitura, el avance de una lección, un intento o un perfil, borrar una partitura o un perfil, o exportar el progreso. *Los avisos no se probaron provocando el fallo de IndexedDB en el navegador, solo `toastError` con pruebas unitarias.*
- [x] Título de la pestaña del navegador por sección, aviso si el navegador no tiene JavaScript y cabeceras en `vercel.json` (2026-11-13). *Las cabeceras ya salen en la página publicada (revisado el 2026-12-23).*
- [ ] Videos de manos.
- [ ] Pulido visual sci-fi. *Primera pasada hecha (2026-11-01): tarjeta Ajustes → Pantalla con tamaño de texto (100–150 %), partitura en papel y movimiento tranquilo; números de compás solo al inicio de cada renglón (se encimaban con la digitación); el cursor de la partitura ya no mueve la página; foco en cian; pestañas de arriba que se desvanecen en la orilla cuando no caben; tarjetas de lecciones y partituras del mismo alto; avisos de "no encontramos" y candado en tarjeta; versión única (v0.8, de `package.json`). Segunda pasada (2026-11-01): sonidos de interfaz (clic suave en botones, pestañas y enlaces, y uno de confirmar en el botón principal; callados en los botones que tocan música; Ajustes → Sonido) y todo el texto en `rem`, así que también las pestañas crecen con el tamaño de texto. Revisadas por dentro una lección, los resultados y las cinco herramientas, sin nada roto. Tercera pasada (2026-11-02): letra mínima de 14 px y `--omitida` más claro, para cumplir lo que pide `15-diseno-visual.md`. Revisado con el PSR-E383 el 2026-12-07.*
- [ ] Pruebas con 3–5 principiantes; corregir.
- [ ] Video, cartel y guion de demo. *Guion de la demo (con lista de preparación y planes B) escrito en `11-concurso.md` (2026-11-01). El cartel está hecho (`cartel/Cartel_Data_Piano.pdf`, 2026-11-14). Faltan el video, imprimir el cartel y ensayar.*

## Después de la semana 8: flujo de usuario (2026-11-21)
Rama `feat/flujo-de-usuario`. Se hizo primero el 2026-11-16 en la laptop anterior, que se descompuso antes de subirlo; se rehízo el 2026-11-21 con lo que Fer recordaba y sus capturas.
- [x] Seis pestañas: Inicio, Lecciones, Canciones, Ejercicios, Metrónomo y Progreso; Ajustes en un engrane y Mi teclado en el indicador de conexión. Las direcciones viejas llevan a su nuevo lugar (`07-pantallas.md`).
- [x] Mis canciones como apartado propio: tarjetas con origen en color, fecha, tempo y mejor resultado; Tocar, Paso a paso, Corregir y Borrar; buscador, filtros y soltar el archivo en cualquier parte.
- [x] Práctica con panel lateral plegable, modos A mi ritmo, Con el pulso y Solo ver, vista Notas que caen a todo el alto, notas de al menos 18 px con su nombre de hasta 14 px y Tamaño − / +.
- [x] Ninguna pantalla con scroll de página (`Screen`, `FitBox` y pestañas): medido a 1366×768 en todas las pantallas y en el primer paso de las 45 lecciones.
- [x] Probar con el PSR-E383 el panel lateral, las notas que caen más grandes y Mis canciones (2026-12-07).
- [ ] Revisar a 1280×600 y con el texto al 130 % y al 150 % que nada importante quede desplazado dentro de su panel.

## Antes de la fase local (2026-12-12)
Rama `feat/modo-exposicion`.
- [x] Voz de Bit sin internet y botón para probarla (`modulos/11-mascota-y-narracion.md`).
- [x] Modo exposición: tres niveles con tres actividades (`modulos/14-modo-exposicion.md`).
- [x] Avance automático de las lecciones y control desde el piano (`modulos/05-lecciones.md`).
- [x] Escalera de velocidades en Aprender paso a paso (`modulos/03-practica.md`).
- [x] El script de la demo vuelve a compilar si cambió el código, para no mostrar una versión vieja.
- [x] Minilecciones, piezas conocidas con acompañamiento y canciones propias en el modo exposición (rama `feat/exposicion-wow`).
- [x] Minilección 4, Toca de memoria, en el modo exposición (rama `feat/expo-memoria`).
- [ ] Que Fer oiga los cinco arreglos del modo exposición.
- [ ] Ensayar todo con el PSR-E383 y el wifi apagado, y borrar el registro del puesto al terminar el ensayo.

## Aprender una canción larga (2026-12-12)
Rama `feat/niveles-memoria`. Pedido de Fer después de aprender con la app una canción propia de unos 55 compases (`modulos/03-practica.md`, "Lección automática").
- [x] Niveles con partes y mapa con una pestaña por nivel, para entrar directo a cualquier paso.
- [x] BPM a elección en Con el pulso (30 a 240).
- [x] Tocar de memoria: en cada parte, al cerrar el nivel, en toda la canción y en cualquier canción suelta.
- [x] Cambios de posición de la mano con pausas cada vez más cortas.
- [x] Conectar cada parte con lo anterior del nivel, y la canción desde el principio al cerrar cada nivel.
- [x] Compás de entrada (2026-12-14, rama `feat/compas-de-entrada`): cada parte nueva empieza en el último compás ya aprendido, sin calificarlo. *Falta probarlo con el PSR-E383.*
- [ ] Que Fer lo pruebe con el PSR-E383 y su canción: si los cambios que elige la app son los que de verdad cuestan, si 2 segundos de pausa alcanzan y si 10 segundos antes de dar la nota es poco o mucho.

### Para aprender mejor una canción (ideas pendientes)
Propuestas del 2026-12-12 a partir de situaciones parecidas. Fer pidió dejarlas pendientes y el 2026-12-24 eligió Mis compases difíciles y después el Repaso del día; están en el orden sugerido.

Primero:
- [x] **Repaso del día** (2026-12-24, `modulos/03-practica.md`): botón 🧠 en la canción y tarea en Inicio con las partes que ya se superaron de memoria. Al día siguiente, a los 3 días y cada 7; si no sale, al día siguiente.
- [ ] Que Fer use el Repaso del día varios días seguidos con el PSR-E383: si 1, 3 y 7 días son buenos plazos y si cinco partes es una sesión corta.
- [x] **Mis compases difíciles** (2026-12-24, `modulos/03-practica.md`): botón 🎯 en la canción con los compases donde más fallas y una práctica corta con el anterior y el siguiente. Un compás sale de la lista cuando sale bien dos veces seguidas.
- [ ] Que Fer pruebe Mis compases difíciles con el PSR-E383: si 80 % y dos veces seguidas son buenos valores, y si tres compases es una práctica corta.
- [x] Reiniciar la práctica o marcar "De memoria" antes de que cargara la partitura daba un error (2026-12-24). Podía pasar con internet o equipo lento; ya no.
- [x] Sin 3D, el Bit de repuesto salía enorme en la práctica y tapaba la nota que toca (2026-12-24). Ahora se ajusta al espacio.
- [x] **Memoria con niebla** (2026-12-27, `modulos/03-practica.md`): primero se ve la parte y dónde empieza, y al tocar se nubla.
- [x] **Corregir en notas que caen** (2026-12-27, `modulos/06-importar.md`), con escuchar, deshacer, pasajes iguales y notas dudosas.
- [x] **Notas perdidas al practicar una sola mano** (2026-12-27): en A mi ritmo, la app salta las posiciones donde solo toca la otra mano; si una nota llegaba durante ese salto, no la contaba. Lo destapó una prueba que fallaba 1 de cada 16 veces. Ahora la guarda hasta que el cursor llega.
- [x] **La primera nota en una parte que no empieza la canción** (2026-12-27): si la partitura se dibujaba antes de que la app leyera sus notas, se iluminaba la tecla del compás 1; tocarla ahí contaba en otro lugar y la práctica se atoraba. Ahora no pide nada hasta saber qué parte toca, y lo que se toque mientras tanto espera.
- [ ] Que Fer corrija con el editor nuevo una canción sacada de un video: si las notas dudosas son errores de verdad y cuántos se le escapan. Y que pruebe la niebla con el PSR-E383.
- [ ] Recordar entre visitas las notas dudosas que ya se dieron por buenas: hoy vuelven a salir al abrir otra vez el editor.
- [ ] **Empezar desde cualquier lado** ("si me equivoco, tengo que empezar desde el principio"): de memoria, arrancar en un compás al azar de los que ya se saben, para poder retomar al perderse.
- [ ] **Escuchar la parte antes de tocarla** ("no sé cómo debe sonar"), con cada mano o las dos. Es el modo escuchar pendiente de `modulos/03-practica.md`; `src/practice/playback.ts` ya reproduce una partitura a un tempo.

Después:
- [ ] **Memoria gradual** ("pasé de ver todo a no ver nada"): primero se ve solo la primera nota de cada compás y luego nada.
- [ ] **Unir las manos** ("cada mano me sale, pero juntas no"): marcar qué notas caen al mismo tiempo y cuáles van solas.
- [ ] **Dedos para los cambios de posición** ("no sé qué dedo usar"): es la más delicada, porque una mala sugerencia enseña un mal hábito. Que la revise un maestro antes de mostrarla.
- [ ] **Sesión corta** ("solo tengo 10 minutos"): un repaso, un compás difícil y un paso nuevo.
- [ ] **Partes repetidas** ("esa parte es igual al coro que ya me sé"): detectarlas para no aprender lo mismo dos veces.
