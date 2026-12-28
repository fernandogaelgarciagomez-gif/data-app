# 7. Pantallas

La pantalla de práctica es el centro y se reutiliza para lecciones, canciones e importaciones.

**En un celular (2026-12-23):** hasta 767 px de ancho o 500 px de alto. Parado, las secciones van en una barra abajo (Inicio, Lecciones, Canciones, Ejercicios y Más); dentro de una lección o una canción la barra se quita. Acostado, siguen arriba y dentro de una lección o canción también se quitan. El panel de la práctica empieza plegado y se abre encima (☰). El teclado muestra solo un tramo con teclas anchas (`src/ui/keyboardRange.ts`): en la práctica, todas las notas de la canción; en lo demás se recorre con Graves y Agudas, y sigue a lo que hay que tocar o a la mano en el piano conectado. En **Tocar libre**, el pentagrama se encoge para caber completo arriba del teclado; acostado, los botones van a su lado y la barra de arriba se quita (se sale con las pestañas de Ejercicios).

## Mapa de navegación
```
Bienvenida ─► Cuenta ─► Elegir perfil ─► Conexión ─► Inicio
                            ├─ Ruta de lecciones ─► Lección ─► Práctica ─► Resultados
                            ├─ Canciones (Biblioteca, Mis canciones, Grabar, MP3, Video) ─► Práctica
                            │      └─ Importar ─► Revisión/Corrección ─► Biblioteca
                            ├─ Metrónomo
                            ├─ Ejercicios (leer notas, leer ritmo, oído, escalas, acordes, tocar libre)
                            ├─ Progreso
                            └─ ⚙ Ajustes / Acerca de · indicador ─► Mi teclado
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
| Biblioteca | Pestañas: Biblioteca (incluidas) y Mis canciones (importadas y grabadas); búsqueda; botón + Agregar canción |
| Importar | Arrastrar archivo, elegir páginas, progreso |
| Revisión | PDF vs. resultado; editor en partitura o en notas que caen |
| Herramientas | Tarjetas por herramienta |
| Progreso | Gráficas, logros |
| Ajustes | Teclado, sonido, latencia, nomenclatura, tema, ayudas, exportar progreso |
| Acerca de | Créditos, licencias, libros guía |

## Lo que ya existe en el prototipo (21 de noviembre de 2026)
Navegación por **pestañas** (pedido de Fer). Desde el 2026-11-21 son **6 pestañas**: Inicio, Lecciones, Canciones, Ejercicios, Metrónomo y Progreso. A la derecha de la barra van el avatar del perfil activo, el indicador de conexión del teclado (lleva a Mi teclado) y un engrane ⚙ que lleva a Ajustes. Antes eran 9 pestañas (Partituras, Tocar libre, Herramientas, Mi teclado y Ajustes tenían la suya); se juntaron para que la barra se entienda de un vistazo y quepa sin desvanecerse a 1366 px. Si no caben (ventana angosta o texto grande), se desvanecen en la orilla donde hay más y la pestaña activa se desplaza a la vista. Las direcciones viejas siguen sirviendo: `/herramientas?vista=…` lleva a Ejercicios o a Canciones según la herramienta, y `/libre` a Ejercicios → Tocar libre. La versión de la app (v0.8) se ve en Inicio y en Ajustes → Sin internet → Acerca de.

**Sin scroll de página** (2026-11-21, pedido de Fer): toda pantalla ocupa justo la ventana. El título va en una franja delgada (`src/ui/Screen.tsx`) y el contenido usa lo que sobra. Si no cabe, primero se achica un poco, hasta 85 % (`src/ui/FitBox.tsx`); si ni así cabe, se desplaza **dentro de su panel**, nunca la página. Las secciones largas se partieron en pestañas o en una lista con su detalle (Lecciones, Progreso, Ajustes, Metrónomo), y desapareció el pie de página. Medido a 1366×768 en todas las pantallas y en el primer paso de las 45 lecciones.

| Pestaña | Ruta | Contenido |
|---|---|---|
| Inicio | `/` | En dos columnas: a la izquierda la bienvenida, el botón para continuar la lección que sigue, Probar mi teclado, Modo exposición y tres tarjetas (lección que sigue, racha con recordatorio, minutos de hoy); a la derecha Bit con sus mejoras (dormido si llevas 3 días sin practicar) y **Práctica de hoy** (hasta tres repasos cortos hechos con el progreso del alumno) |
| Lecciones | `/lecciones` y `/lecciones/:id` | A la izquierda la lista de unidades con su avance (3/4, ✓ o 🔒); a la derecha las lecciones de la unidad elegida, con candados, estrellas y "SIGUE". Al entrar se abre la unidad de la lección que sigue, y arriba está el botón "Continuar". La lección: barra de pasos, el paso en el centro (se achica para caber), teclado abajo y Anterior / Siguiente. Los pasos que se tocan con partitura usan la pantalla de práctica (abajo). Al terminar, estrellas y mejora de Bit si completaste la unidad |
| Canciones | `/partituras` (`?vista=mias`, `grabar`, `mp3`, `video`), `/partituras/:id`, `/partituras/:id/leccion`, `/partituras/:id/dificiles`, `/partituras/:id/repaso`, `/partituras/mias/:id`, `/partituras/mias/:id/leccion`, `/partituras/mias/:id/dificiles`, `/partituras/mias/:id/repaso`, `/partituras/mias/:id/editar` y `/partituras/importar-pdf` | Pestañas internas: **Biblioteca** (las canciones incluidas, por unidad, con buscador, favoritas y recientes), **Mis canciones** (abajo), **Grabar** (antes Componer: grabar con metrónomo, escuchar, guardar y exportar), **MP3 a piano** y **Video a partitura** (`modulos/13-video-a-partitura.md`). Cada canción abierta usa la pantalla de práctica, con los botones 🎓 Aprender paso a paso (antes Lección automática, `modulos/03-practica.md`) y ℹ Explicación, y en las tuyas ✎ Corregir y ⇩ Exportar (MusicXML, MIDI y PDF). Leer un PDF: páginas, progreso y revisión junto al PDF |
| Ejercicios | `/ejercicios` (`?vista=ritmo`, `oido`, `escalas`, `acordes`, `libre`) | Pestañas internas: **Leer notas** (Encuentra la nota en 60 s, con las notas que más costaron), **Leer ritmo** (lee dos compases y tócalos con el metrónomo), **Entrenar oído** (intervalos, acordes y melodías para repetir), **Escalas** (escalas y arpegios con el dedo de cada nota), **Acordes** (detector y diccionario con las teclas iluminadas) y **Tocar libre** (pentagrama en vivo con lo que tocas; Bit baila). Cada ejercicio cabe con su teclado en la ventana |
| Metrónomo | `/metronomo` | Pestaña propia (pedido de Fer). A la izquierda: tempo con barra y botones, palabra italiana del tempo, tap, pulsos grandes que se tocan para cambiar entre acento, normal y silencio, compás, tiempo y tiempo transcurrido, y **Tu pulso**, que dice si cada nota tocada cayó a tiempo. A la derecha, en pestañas: Sonido (8 sonidos con vista previa, volumen y salida), Ritmo (2/4, 3/4, 4/4, 5/4, 6/8 y 12/8, con subdivisión), Subida (tempo que sube solo) y Mudos y tiempo (compases mudos y temporizador). Atajos: Espacio, ↑ y ↓ |
| Progreso | `/progreso` | Arriba, racha, minutos de la semana, lecciones y estrellas. Pestañas: **Tu semana** (minutos por día y Bit con sus mejoras), **Logros** y **Respaldo** (exportar e importar) |

Fuera de las pestañas:

| Pantalla | Ruta | Contenido |
|---|---|---|
| Mi teclado | `/conexion` | Se abre con el indicador de conexión de la barra. Pestañas internas: Estado, Última nota, Canales, Historial, Latencia (`?vista=nota`, `?vista=latencia`, etc.). Debajo, siempre visibles, los haces de luz y el teclado virtual |
| Ajustes | `/ajustes` | Se abre con el engrane. Pestañas internas (`?vista=`): **Teclado y sonido** (nombres de notas, 61 u 88 teclas, etiquetas, salida de sonido, volumen, clic del metrónomo, sonidos de interfaz y tocar sin teclado), **Práctica y Bit** (exigencia y conteo previo de la práctica con el pulso, latencia con enlace a calibrar, voz de Bit con su prueba, avance automático y Bit mientras tocas), **Pantalla** (tamaño de texto, partitura en papel, movimiento y efectos), **Perfiles** (también con `/ajustes#perfiles`, desde el avatar) y **Sin internet** (estado de la app y del piano guardados, y Acerca de con la versión y los créditos) |
| Modo exposición | `/exposicion` | Sin la barra de pestañas. Minilecciones, piezas conocidas que Bit acompaña y tres niveles con tres actividades, para las visitas del puesto; vuelve solo al menú y no toca el progreso (`modulos/14-modo-exposicion.md`) |
| Imágenes | `/imagenes` | La galería de las 69 imágenes de las lecciones para revisarlas; la lista se desplaza dentro de la pantalla |

### Buscar, favoritas y recientes
Desde el 2026-12-23, en Canciones:
- **Buscador en la Biblioteca** por título, compositor, tipo o unidad, sin importar acentos.
- **Favoritas:** la estrella ☆ está en cada tarjeta (incluidas y propias) y en la canción abierta. El filtro **★ Favoritas** está en la Biblioteca y en Mis canciones, y cada uno muestra las suyas.
- **Recientes:** arriba de la Biblioteca, las últimas 4 canciones que se abrieron, incluidas o propias. Una canción borrada ya no sale.
- Son de cada perfil. Las favoritas van en el respaldo; las recientes no.

### Ayuda con la pieza de una lección
Desde el 2026-12-23, los pasos con una canción (o un ejercicio de 8 compases o más) tienen el botón 🎓 Aprender paso a paso, que al salir regresa al mismo paso. Tras dos intentos sin llegar al mínimo, el resultado empieza con un recuadro de ayuda: Más despacio, Solo los compases que fallaron y Aprender paso a paso (`modulos/05-lecciones.md`).

### Pantalla completa y pantalla encendida
Desde el 2026-12-23:
- Botón de **pantalla completa** en lecciones, canciones, Aprender paso a paso y Tocar libre. Se mantiene al pasar de una a otra y se quita sola al salir a otra sección. En iPhone no aparece, porque Safari no la ofrece para páginas.
- **La pantalla no se apaga** en lecciones, canciones, Ejercicios, Metrónomo y modo exposición (`src/ui/keepAwake.ts`). Tras 10 minutos sin tocar una nota, la pantalla ni una tecla, se deja apagar para no gastar batería, y vuelve con la siguiente nota si la pantalla sigue encendida. Si el navegador o el ahorro de batería no lo permiten, no pasa nada.

### Mis canciones
Apartado propio desde el 2026-11-21 (Canciones → Mis canciones, `src/screens/library/MySongs.tsx`). Antes era una lista de renglones dentro de la tarjeta "Tus partituras", debajo del recuadro de arrastrar. Ahora:
- Una franja arriba con **+ Agregar canción**; también se puede soltar el archivo en cualquier parte del apartado.
- Buscador por nombre (sin importar acentos) y filtros por origen, que solo muestran los orígenes que tienes.
- Una **tarjeta por canción**: etiqueta de origen con su color (Video, MP3 a piano, PDF, MIDI, MusicXML o Grabación), si está corregida, fecha, tempo y tu mejor resultado con el pulso. Botones ▶ Tocar, Paso a paso, Corregir (Editar en las grabaciones) y Borrar, que pide confirmar.
- Sin canciones, muestra los cuatro caminos para tener una: importar un archivo, Grabar, MP3 a piano y Video a partitura.
- "Tus partituras" y "Mis composiciones" ahora se llaman **Mis canciones** en toda la app, también en los botones de guardar de MP3 a piano y Video a partitura.

Todavía no existen: Bienvenida, Cuenta, Perfil inicial (prueba de nivel) y Resultados como pantalla aparte (por ahora aparecen encima de la partitura; al terminar una lección hay una pantalla de fin con Bit). Si una lección o partitura no existe, o si la lección tiene candado, sale un aviso en tarjeta con un botón para volver. Si una pantalla falla al dibujarse, sale en su lugar la tarjeta "Esta pantalla tuvo un problema", con Intentar otra vez y Recargar la página; la barra de pestañas sigue funcionando (2026-11-13). Si el teclado se desconecta a media sesión, un aviso lo dice hasta que vuelve (2026-11-10). El selector de perfil sale al abrir la app si hay más de un perfil. La calibración de latencia está en Mi teclado → Latencia.

## Pantalla de práctica (de arriba abajo)
1. Barra: ← volver, título, BPM, modo, ▶/⏸, reiniciar.
2. Partitura con cursor.
3. Teclado virtual de 61 teclas.
4. Herramientas: metrónomo, loop A–B, velocidad, manos, ayudas, volumen.

**En el prototipo** (desde el 29 de octubre de 2026, pedido de Fer) la pantalla de una partitura abierta ocupa justo el alto de la ventana, sin pie de página: título en una línea, barra de controles delgada, la partitura toma el espacio libre y se desplaza por dentro siguiendo al cursor, y el teclado virtual se ajusta al alto de la pantalla (`LiveKeyboard compact`). El resultado aparece encima de la partitura. Probado a 1366×768, 1280×600, 900×640 y 1920×1080.

**Panel lateral** (2026-11-21, pedido de Fer): en pantallas de 1024 px o más, todo lo de la barra de controles pasó a un **panel a la izquierda** de unos 256 px: Bit con "Toca: …" en grande, el modo (**A mi ritmo**, **Con el pulso** o **Solo ver**, antes Espera, Tiempo y Solo ver) con una línea que dice qué hace, los botones (⏮ ◀ ▶, o ▶ Empezar con las luces del pulso), el marcador, **Tamaño − / +**, la **Vista** (Partitura o **Notas que caen**, antes Cascada) y **Opciones** plegadas (manos, desde, hasta, repetir, subir sola y metrónomo). Desde el 2026-12-12 los **BPM** están a la vista en Con el pulso, y la casilla **De memoria (sin ver)** tapa la partitura y las teclas. El panel se pliega con « a una tira delgada con lo indispensable, y se recuerda. La partitura o las notas que caen ocupan todo el alto con el teclado pegado abajo: a 1366×768 la cascada pasó de unos 200 px a 480 px de alto. La partitura se dibuja a 1.2 veces el tamaño de OSMD, y Tamaño la agranda o la achica (70 % a 160 %) sin volver a cargarla. Con el panel abierto las teclas son un poco más angostas; plegado, el teclado recupera el ancho. En ventanas de menos de 1024 px el panel queda arriba, con su propio scroll. Las lecciones y Aprender paso a paso usan la misma pantalla; a Aprender paso a paso se entra por el mapa de niveles, con una pestaña por nivel y una tarjeta por parte, y sus cambios de posición tienen su propia pantalla (2026-12-12). La vista Cascada (2026-11-02, `modulos/03-practica.md`) ocupa el mismo lugar que la partitura y quita los haces de luz, para que las notas lleguen directo a las teclas; se comprobó a 1280×600, 900×640, 1366×768 y 1920×1080.

Atajos planeados: Espacio = reproducir/pausar, R = reiniciar, ←/→ = compás anterior/siguiente, L = loop, M = metrónomo. **En el prototipo:** en Con el pulso (modo tiempo), Espacio empieza o detiene y R vuelve a empezar; en A mi ritmo (modo espera) y Solo ver, ← y → mueven el cursor. L y M todavía no existen. En la pestaña Metrónomo: Espacio, ↑ y ↓.

## Estilo visual
Sci-fi oscuro. Detalle completo en `15-diseno-visual.md`.
