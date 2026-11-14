# 7. Pantallas

La pantalla de práctica es el centro y se reutiliza para lecciones, canciones e importaciones.

## Mapa de navegación
```
Bienvenida ─► Cuenta ─► Elegir perfil ─► Conexión ─► Inicio
                            ├─ Ruta de lecciones ─► Lección ─► Práctica ─► Resultados
                            ├─ Biblioteca ─► Práctica
                            │      └─ Importar ─► Revisión/Corrección ─► Biblioteca
                            ├─ Tocar libre
                            ├─ Metrónomo
                            ├─ Herramientas (acordes, oído, lectura, escalas, ritmo, composición, MP3 a piano, video a partitura)
                            ├─ Progreso
                            └─ Ajustes / Acerca de
```

## Pantallas
| Pantalla | Contenido |
|---|---|
| Bienvenida | Qué es la app, botón "Empezar" |
| Conexión | Elegir teclado, prueba de teclas, calibración de latencia, "seguir sin teclado" |
| Cuenta | Registro / inicio de sesión (correo o Google) |
| Elegir perfil | Perfiles de la cuenta (tipo Netflix), agregar perfil |
| Perfil inicial | Nombre, avatar, "¿has tocado antes?" (prueba de nivel opcional) |
| Inicio | Continuar lección, racha, minutos de hoy, canción del día, accesos |
| Ruta | Mapa de 10 unidades, candados, estrellas |
| Lección | Paso a paso con barra de progreso |
| Práctica | Partitura (≈60 % alto), teclado virtual, barra de herramientas |
| Resultados | Precisión, estrellas, mapa de compases, sugerencia |
| Biblioteca | Pestañas: Incluidas, Importadas, Mis composiciones; búsqueda; botón Importar |
| Importar | Arrastrar archivo, elegir páginas, progreso |
| Revisión | PDF vs. resultado, editor |
| Herramientas | Tarjetas por herramienta |
| Progreso | Gráficas, logros |
| Ajustes | Teclado, sonido, latencia, nomenclatura, tema, ayudas, exportar progreso |
| Acerca de | Créditos, licencias, libros guía |

## Lo que ya existe en el prototipo (13 de noviembre de 2026)
Navegación por **pestañas** (pedido de Fer): una barra arriba con una pestaña por sección, más el avatar del perfil activo y el indicador de conexión del teclado. Desde el 2026-10-31 son 9 pestañas (se sumó Metrónomo), con menos relleno y espaciado de letras para que quepan a 1366 px. Si no caben (ventana angosta o texto grande), se desvanecen en la orilla donde hay más y la pestaña activa se desplaza a la vista. La versión de la app (v0.8) se ve en Inicio y en el pie.

| Pestaña | Ruta | Contenido |
|---|---|---|
| Inicio | `/` | Bit con sus mejoras (dormido si llevas 3 días sin practicar), botón para continuar la lección que sigue, **Práctica de hoy** (hasta tres repasos cortos hechos con el progreso del alumno), racha con recordatorio, minutos de hoy, lecciones y logros |
| Lecciones | `/lecciones` y `/lecciones/:id` | Ruta por unidad con candados, estrellas y "Continuar". La lección: barra de pasos, el paso en el centro, teclado abajo y Anterior / Siguiente; cabe en la pantalla. Al terminar, estrellas y mejora de Bit si completaste la unidad |
| Mi teclado | `/conexion` | Pestañas internas: Estado, Última nota, Canales, Historial, Latencia (`?vista=nota`, `?vista=latencia`, etc.). Debajo, siempre visibles, los haces de luz y el teclado virtual |
| Tocar libre | `/libre` | Pentagrama en vivo con lo que tocas (modo libre). Bit chico junto al título baila con lo que tocas |
| Partituras | `/partituras`, `/partituras/:id`, `/partituras/:id/leccion`, `/partituras/mias/:id`, `/partituras/mias/:id/leccion`, `/partituras/mias/:id/editar` y `/partituras/importar-pdf` | Tarjeta "Tus partituras" para importar (arrastrar o elegir) con la lista de lo importado; biblioteca por unidad y visor con cursor. Botones 🎓 Lección automática (pasos por tramo, mano y velocidad, ver `modulos/03-practica.md`) y ℹ Explicación en cada partitura, y ✎ Corregir y ⇩ Exportar (MusicXML, MIDI y PDF) en las importadas (editor con la lista de notas por compás y mano). En Tus partituras también aparecen Mis composiciones. Leer un PDF: páginas, progreso y revisión junto al PDF. Modos espera, tiempo y "solo ver". En modo tiempo, segunda fila de herramientas: velocidad, manos, desde/hasta, repetir, subir sola, metrónomo. Resultados con estrellas y, en modo tiempo, mapa de compases y sugerencia. La partitura abierta cabe completa en la pantalla, sin scroll de página (ver abajo). Mini Bit al final de la barra de controles y Bit junto al resultado |
| Progreso | `/progreso` | Racha, minutos por día de la semana, lecciones, estrellas, Bit, logros y respaldo (exportar e importar) |
| Metrónomo | `/metronomo` | Pestaña propia (pedido de Fer): tempo con barra y botones, palabra italiana del tempo, tap, pulsos grandes que se tocan para cambiar entre acento, normal y silencio, compás, tiempo y tiempo transcurrido; 8 sonidos con vista previa, volumen y salida (teclado, laptop o ambos); compases 2/4, 3/4, 4/4, 5/4, 6/8 y 12/8 con subdivisión en corcheas, tresillos o semicorcheas; subida automática del tempo, compases mudos y temporizador; **Tu pulso** dice si cada nota tocada cayó a tiempo, con una regla de antes y después y un resumen. Atajos: Espacio, ↑ y ↓ |
| Herramientas | `/herramientas` | Pestañas internas (`?vista=`): Acordes (detector y diccionario con las teclas iluminadas), Oído (intervalos, acordes y melodías para repetir), Lectura (Encuentra la nota en 60 s, con las notas que más costaron), Escalas (escalas y arpegios con el dedo de cada nota, nota por nota), Ritmo (lee dos compases y tócalos con el metrónomo), Componer (grabar con metrónomo, escuchar, guardar y exportar), MP3 a piano y Video a partitura (`modulos/13-video-a-partitura.md`) |
| Ajustes | `/ajustes` | Nombres de notas, 61 u 88 teclas, etiquetas, salida de sonido, volumen, sonido del clic del metrónomo, exigencia y conteo previo del modo tiempo, latencia guardada con enlace a calibrar, sonidos de interfaz, Bit (voz de Bit y Bit mientras tocas), Pantalla (tamaño de texto, partitura en papel, movimiento), perfiles (crear, editar, usar, borrar), tocar sin teclado y Sin internet (estado de la app y del piano guardados) |

Fuera de las pestañas está `/imagenes`, la galería de las 69 imágenes de las lecciones para revisarlas.

Todavía no existen: Bienvenida, Cuenta, Perfil inicial (prueba de nivel), Acerca de, y Resultados como pantalla aparte (por ahora aparecen encima de la partitura; al terminar una lección hay una pantalla de fin con Bit). Si una lección o partitura no existe, o si la lección tiene candado, sale un aviso en tarjeta con un botón para volver. Si una pantalla falla al dibujarse, sale en su lugar la tarjeta "Esta pantalla tuvo un problema", con Intentar otra vez y Recargar la página; la barra de pestañas sigue funcionando (2026-11-13). Si el teclado se desconecta a media sesión, un aviso lo dice hasta que vuelve (2026-11-10). El selector de perfil sale al abrir la app si hay más de un perfil. La calibración de latencia está en Mi teclado → Latencia.

## Pantalla de práctica (de arriba abajo)
1. Barra: ← volver, título, BPM, modo, ▶/⏸, reiniciar.
2. Partitura con cursor.
3. Teclado virtual de 61 teclas.
4. Herramientas: metrónomo, loop A–B, velocidad, manos, ayudas, volumen.

**En el prototipo** (desde el 29 de octubre de 2026, pedido de Fer) la pantalla de una partitura abierta ocupa justo el alto de la ventana, sin pie de página: título en una línea, barra de controles delgada, la partitura toma el espacio libre y se desplaza por dentro siguiendo al cursor, y el teclado virtual se ajusta al alto de la pantalla (`LiveKeyboard compact`). El resultado aparece encima de la partitura. Probado a 1366×768, 1280×600, 900×640 y 1920×1080. La vista Cascada (2026-11-02, `modulos/03-practica.md`) ocupa el mismo lugar que la partitura y quita los haces de luz, para que las notas lleguen directo a las teclas; se comprobó a 1280×600, 900×640, 1366×768 y 1920×1080.

Atajos planeados: Espacio = reproducir/pausar, R = reiniciar, ←/→ = compás anterior/siguiente, L = loop, M = metrónomo. **En el prototipo:** en modo tiempo, Espacio empieza o detiene y R vuelve a empezar; en espera y solo ver, ← y → mueven el cursor. L y M todavía no existen. En la pestaña Metrónomo: Espacio, ↑ y ↓.

## Estilo visual
Sci-fi oscuro. Detalle completo en `15-diseno-visual.md`.
