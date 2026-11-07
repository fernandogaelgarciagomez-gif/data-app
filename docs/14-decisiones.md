# 14. Registro de decisiones

| Fecha | Decisión | Motivo |
|---|---|---|
| 2026-10-28 | Cambiar la idea del concurso: de app de mecánica de motos a app para aprender piano | Interés personal de Fer y su teclado PSR-E383 |
| 2026-10-28 | App web en laptop (no Android) | Web MIDI nativo en Chrome, desarrollo más rápido |
| 2026-10-28 | Sin fines de lucro | Enfoque de impacto social |
| 2026-10-28 | Libros guía: Aaron Libro 1, Cordantonopulos, Beyer Op. 101 | Complementan práctica, teoría y repertorio |
| 2026-10-28 | Lecciones escritas con palabras propias; no copiar ejercicios de los libros | Derechos de autor |
| 2026-10-28 | Incluir importar PDF, MP3 a piano y todas las ideas extra | Pedido de Fer |
| 2026-10-28 | Guitarra en fase 2 | No manda MIDI; requiere detección por audio |
| 2026-10-28 | MusicXML como formato interno único | Todo funciona igual sin importar el origen |
| 2026-10-28 | Documentar todo antes de programar | Pedido de Fer |
| 2026-10-28 | Público: principiantes en general, sin edad mínima; lecciones desde cero absoluto | Respuesta de Fer |
| 2026-10-28 | Tono amigable; oso mascota original como guía | Respuesta de Fer |
| 2026-10-28 | Do-Re-Mi por defecto, A-B-C opcional; teclado de 61 teclas, 88 opcional | Respuesta de Fer |
| 2026-10-28 | Se puede usar sin teclado físico | Respuesta de Fer |
| 2026-10-28 | Cuentas de usuario con varios perfiles (Supabase) | Respuesta de Fer |
| 2026-10-28 | Narración sintética masculina; videos 3D de manos | Respuesta de Fer |
| 2026-10-28 | Canciones mexicanas tradicionales; lecciones de acordes; cápsulas conectadas con la cuenta de historia de la música | Respuesta de Fer |
| 2026-10-28 | React + TypeScript; Vercel; repositorio privado | Respuesta de Fer |
| 2026-10-28 | Servidor pesado en Hugging Face Spaces, respaldo local en Docker | Laptop de 8 GB se queda corta para Demucs |
| 2026-10-28 | Sonido principalmente por el teclado | Respuesta de Fer |
| 2026-10-28 | Nombre: **Data** | Respuesta de Fer |
| 2026-10-28 | Guía: **Bit**, oso androide original (no basado en el oso de *Graduation*, que es un personaje protegido) | Derechos de autor |
| 2026-10-28 | Gamificación discreta: estrellas, racha, logros, evolución de Bit | Respuesta de Fer |
| 2026-10-28 | Piezas elegidas por Claude, todas de dominio público | Respuesta de Fer |
| 2026-10-28 | Estilo visual sci-fi oscuro, inspirado en la estética del álbum *DATA* de Tainy, sin copiar su arte | Respuesta de Fer |
| 2026-10-28 | Dedicación de 3–4 h diarias | Respuesta de Fer |
| 2026-10-28 | Código en inglés, textos de la app en español | Convención habitual |
| 2026-10-28 | Calificar solo las notas del canal MIDI 1; ignorar los demás canales | El PSR-E383 manda el ritmo del acompañamiento por los canales 9 y 10 (prueba real) |
| 2026-10-28 | Identificar el teclado por el nombre del puerto ("Digital Keyboard"), no por el fabricante | En Windows 11 el fabricante aparece como "Microsoft Corporation" |
| 2026-10-28 | Node 24 LTS en lugar de Node 20 | Es la versión instalada en la laptop y también es LTS |
| 2026-10-28 | El texto de cada explicación va dentro del JSON de la lección (campo `texto`), no en un archivo aparte | Son textos de 60 palabras o menos; una sola fuente para la pantalla y la narración |
| 2026-10-28 | Canción y cápsula solo en la última lección de cada unidad | El temario tiene una canción y una cápsula por unidad |
| 2026-10-28 | El contenido vive en `contenido/` (después pasa a `public/contenido` de `data-app`); el guion legible para probar y revisar está en `revision/` | Fer y el maestro pueden revisar sin que exista la app |
| 2026-10-28 | "Los pollitos dicen" queda fuera de la Unidad 2 por ahora | Falta verificar la melodía y si cabe en Do–Sol |
| 2026-10-29 | La carpeta `Data` es el repositorio `data-app`: app en la raíz, contenido en `public/contenido`, documentación en `docs/` | Un solo lugar para código, contenido y documentación |
| 2026-10-29 | Versiones actuales: React 19, Vite 8, React Router 8, Tailwind 4, TypeScript 7, Vitest 5 | Son las que instaló pnpm al crear el proyecto; el plan decía React 18 |
| 2026-10-29 | Fuentes tipográficas instaladas como paquetes (`@fontsource`), no desde Google Fonts | La app debe funcionar sin internet |
| 2026-10-29 | El acceso MIDI se pide en la pantalla "Mi teclado"; al abrir la app solo se conecta si ya había permiso | No mostrar el aviso de permisos del navegador sin explicar para qué es |
| 2026-10-29 | Los PDF de `referencias/` no se suben al repositorio | Son libros con derechos de autor, solo para uso personal |
| 2026-10-29 | Diseño visual versión 2: morado neón en lugar de cian, con fondo animado, haces de luz al tocar y mucho más movimiento | Pedido de Fer: la primera versión no le gustó |
| 2026-10-29 | Navegación por pestañas: una por sección (Inicio, Mi teclado, Tocar libre, Partituras, Ajustes) y pestañas internas en Mi teclado | Pedido de Fer |
| 2026-10-29 | Las muestras del piano Salamander se cargan desde el sitio de Tone.js; si no hay internet suena un sintetizador. Se copian dentro de la app en la semana 8 (PWA) | Avanzar sin descargar archivos de audio al repositorio todavía |
| 2026-10-29 | Lo que tocas en el teclado MIDI no se repite en sus bocinas; solo suena en la laptop si eliges "Laptop" o "Ambos" | El teclado ya suena solo; repetir la nota la duplicaría |
| 2026-10-29 | Las pantallas con VexFlow y OSMD se cargan aparte (carga diferida) | Bajan el archivo principal de 2.6 MB a 0.5 MB |
| 2026-10-29 | El índice de partituras (`indice.json`) lo genera `pnpm contenido:partituras` | La biblioteca nunca se desincroniza de los archivos |
| 2026-10-29 | Unidad 3: la canción es "El vals de Bit" (propia); la Canción de cuna de Brahms queda pendiente | Su melodía no cabe en la posición de Do que se enseña en esa unidad |
| 2026-10-29 | Martinillo con "Sol La Sol Fa" en negras | La corchea llega en la Unidad 7 |
| 2026-10-29 | Escalas mayores de la Unidad 5 a dos manos (tetracordios: izquierda Do–Fa, derecha Sol–Do) | El paso del pulgar llega en la Unidad 6 |
| 2026-10-29 | La partitura abierta cabe en la pantalla sin scroll; la partitura se desplaza por dentro y el cursor la arrastra | Pedido de Fer: había que bajar para ver el teclado |
| 2026-10-29 | Nueva pestaña **Herramientas** con el metrónomo suelto; las demás herramientas se agregan ahí en la semana 7 | El mapa de navegación ya tenía Herramientas y el metrónomo es útil desde ahora |
| 2026-10-29 | Un solo reloj (`src/audio/clock.ts`) para el metrónomo, la práctica en modo tiempo y la calibración | Todo lo que se califica debe medir el tiempo con el mismo reloj |
| 2026-10-29 | El clic del metrónomo suena por ahora solo en la laptop | La nota percusiva por MIDI necesita probarse con el PSR-E383 |
| 2026-10-29 | Los resultados del modo tiempo aparecen encima de la partitura, no en una pantalla aparte | La pantalla aparte llega con el motor de lecciones (semana 5); así el alumno puede repetir al momento |
| 2026-10-29 | Loop, velocidad y manos solo en modo tiempo (reemplazada el 2026-11-05: manos y tramo también en espera, ver abajo) | En modo espera no hay tempo que ajustar |
| 2026-10-29 | "Repetir" vuelve a hacer el conteo previo en cada pasada | Da un respiro y vuelve a marcar el tempo, sobre todo si sube la velocidad |
| 2026-10-29 | "Subir sola" no pasa del 100 % del tempo original | El 105–120 % es para quien lo elige a propósito |
| 2026-10-29 | El cursor del modo tiempo llega a cada nota 0.25 tiempos antes | Si llega justo a tiempo, el alumno ve la nota cuando ya debía tocarla |
| 2026-10-29 | El mejor intento solo cuenta la partitura completa con ambas manos, a cualquier velocidad, y se guarda en `localStorage` | Comparar tramos o una mano no dice si mejoraste la pieza; pasa a IndexedDB en la semana 5 |
| 2026-10-29 | Calibración con 12 clics (4 para escuchar, 8 para tocar) y la mediana de las diferencias, no el promedio | Un toque distraído no debe mover el resultado |
| 2026-10-29 | La calibración vive en Mi teclado → Latencia, con enlace desde Ajustes | Es parte de preparar el teclado, como la pantalla de Conexión de `07-pantallas.md` |
| 2026-10-29 | Posición de Sol: derecha Sol4–Re5, izquierda Sol2–Re3 | Es la posición de Sol habitual de los métodos; la izquierda practica la parte baja de la clave de Fa |
| 2026-10-29 | El generador de partituras acepta `armadura` y `posicion: 'sol'`; las notas se escriben siempre con su altura real | La armadura solo cambia qué alteraciones se dibujan; así no hay notas ambiguas |
| 2026-10-29 | Minueto en Sol solo para la mano derecha y sin corcheas: de cada par queda la primera como negra | La corchea llega en la Unidad 7; la versión completa puede volver ahí |
| 2026-10-29 | La escala de Sol mayor de 6.2 es el primer ejercicio en modo tiempo de una lección | El modo tiempo ya existe y la escala es un buen primer reto de pulso |
| 2026-10-29 | El clic del metrónomo suena por el teclado por defecto (canal 10, notas 34 y 33 del mapa XG/GM2), con opción de laptop o ambos; reemplaza la decisión de "solo laptop" | Pedido de Fer; el sonido va principalmente por el teclado |
| 2026-10-29 | El clic por MIDI se agenda con la marca de tiempo de Web MIDI, en el mismo momento en que se oiría en la laptop | Suena a tiempo aunque la página esté ocupada y no cambia el reloj con que se califica |
| 2026-10-29 | Perfiles locales en IndexedDB antes que Supabase; la sincronización llega cuando exista el proyecto | Supabase necesita la cuenta de Fer; así el progreso funciona desde ya y sin internet |
| 2026-10-29 | Los ajustes siguen en `localStorage` y son de la computadora, no del perfil | El teclado, el sonido y la latencia dependen del equipo, no del alumno |
| 2026-10-29 | El mejor intento solo cuenta la pieza completa con ambas manos **al 100 % del tempo**; reemplaza "a cualquier velocidad" | Al 70 % la pieza es otra; comparar intentos a distinta velocidad confunde |
| 2026-10-29 | Las estrellas de una lección son las del paso calificado más bajo | Las tres estrellas deben significar que todo salió bien |
| 2026-10-29 | En los pasos con partitura de una lección no hay velocidad, manos ni tramo: se aprueba al tempo, con la mano y el mínimo del paso | El paso define qué se califica; las herramientas siguen en Partituras |
| 2026-10-29 | Narración con `speechSynthesis` mientras no haya audios de Piper; encendida por defecto | Ya se oye la voz de Bit sin descargar programas ni voces |
| 2026-10-29 | Pestañas Lecciones y Progreso; las 8 pestañas se compactan y el perfil se muestra solo con su avatar | Que todo quepa en una laptop de 1366 px |
| 2026-10-29 | El paso `oido` se programó en la semana 5 y no en la 7 | La lección 8.4 lo necesita para ser jugable |
| 2026-10-29 | La cucaracha, Can-can y Aura Lee se reemplazan por El son de Bit y el Vals de las terceras, propias, hasta verificar sus melodías | No se encontró una fuente confiable nota por nota; misma regla que con Los pollitos dicen |
| 2026-10-29 | Notas dobles en el generador con `+` (`C4+E4/h`) y barras automáticas de corcheas en el visor (`autoBeam`) | Las Unidades 7 y 8 necesitan corcheas legibles y notas dobles |
| 2026-10-29 | La partitura importada se guarda como MusicXML original hasta que se corrige; el editor la reescribe con un modelo propio de notas y ritmos | Editar MusicXML arbitrario es muy complejo; así lo importado conserva todo hasta que el alumno decide corregirlo |
| 2026-10-29 | MIDI: semicorcheas como rejilla y manos separadas en el Do central | Es lo que mejor funciona para piezas de principiante; el editor arregla el resto |
| 2026-10-29 | `.mxl` se descomprime con `DecompressionStream`, sin agregar una librería ZIP | Un .mxl solo necesita leer uno o dos archivos |
| 2026-10-29 | Detector de acordes propio en lugar de tonal.js | Solo se necesitan tríadas y séptimas, y así no se agrega otra dependencia |
| 2026-10-29 | La opción de PDF solo aparece si `VITE_SERVIDOR_URL` está configurada | Sin servidor no hay OMR; mejor no ofrecer algo que va a fallar |
| 2026-10-29 | `GET /resultado` del OMR devuelve JSON con el MusicXML y la confianza por compás | La revisión necesita las dos cosas juntas |
| 2026-10-29 | El servidor de partituras vive en la carpeta `servidor/` de este repositorio, no en `data-servidor`; reemplaza la decisión del 2026-10-28 | Un solo lugar para código, contenido y documentación, como la app |
| 2026-10-29 | La confianza por compás del OMR se estima con la duración de cada compás | Audiveris no la reporta; un compás que no cuadra casi siempre tiene notas mal leídas |
| 2026-10-29 | El Dockerfile recibe la URL del .deb de Audiveris como argumento | La URL cambia con cada versión y no se pudo verificar sin descargarla |
| 2026-10-29 | Barcarola, Sobre las olas, Minueto K. 2 y la melodía de La bamba se reemplazan por piezas propias hasta verificarlas; la progresión del Canon sí va | Misma regla que en las Unidades 7 y 8; la progresión es solo armonía y de dominio público |
| 2026-10-29 | Generador: `{p}` `{f}`… para matices, `!` para staccato y `repetir: [desde, hasta]` para barras de repetición | La Unidad 10 enseña expresión y repeticiones |
| 2026-10-29 | Las repeticiones se desenrollan al calificar; las casillas y el D.C. todavía no | Las barras simples cubren la Unidad 10; lo demás llega con piezas que lo necesiten |
| 2026-10-29 | La fuerza se califica con pasos Pruébalo, no dentro de una partitura | La calificación de dinámica en partituras es opcional en el módulo de práctica |
| 2026-10-29 | El guion de revisión se llama `revision/guion-lecciones.md` y cubre todas las unidades | Ya no son solo las Unidades 1 y 2 |
| 2026-10-31 | La Barcarola de Bit es un `ejercicio` de la lección 10.1; la canción de la Unidad 10 es La despedida de Bit | Mantener la regla de una canción por unidad, en la última lección |
| 2026-10-31 | Repaso: al menos un paso con `repaso: true` en cada unidad, en lugar de "cada 3 lecciones" | Es lo que ya hacían las lecciones; se agregaron los que faltaban en las Unidades 8 y 9 |
| 2026-10-31 | Markdown de lecciones y cápsulas con un componente propio (`src/ui/Markdown.tsx`), no react-markdown | Solo se usan títulos, párrafos, negritas y cursivas |
| 2026-10-31 | `VITE_SERVIDOR_URL` va vacía en `.env.example` | Copiarlo tal cual no debe ofrecer leer PDF sin servidor |
| 2026-10-31 | MP3 a piano corre en el navegador con `@spotify/basic-pitch`; el modelo se copia a `public/modelos/` y TensorFlow.js se descarga solo al convertir | Funciona sin servidor y sin subir el audio; la app principal no crece |
| 2026-10-31 | Sin Demucs, la melodía es la nota más aguda de cada momento de la mezcla, con un aviso al alumno | La separación necesita el servidor, que todavía no está desplegado |
| 2026-10-31 | Acordes del arreglo: uno de la tonalidad por compás (dos en el nivel completo), elegido por las notas que suenan y el bajo | Son acordes que un principiante puede tocar; uno fuera de la tonalidad casi siempre es un error de escucha |
| 2026-10-31 | El nivel más bajo de MP3 a piano se llama "Básico", no "Fácil" | La guía de redacción evita decir que algo es fácil |
| 2026-10-31 | La unidad de acordes es la unidad 11 con `extra: true` y `despuesDe: 9`; sus lecciones son `ua-l01` a `ua-l05` y se muestran como A.1–A.5 | Va después de la Unidad 9 como pide el temario sin bloquear la 10; no cuenta para las mejoras de Bit, que son diez |
| 2026-10-31 | La tabla de acordes vive en `src/music/chords.ts` y la usan el detector y la explicación automática | Un solo detector para toda la app |
| 2026-10-31 | El metrónomo tiene su propia pestaña (`/metronomo`) y sale de Herramientas; la barra pasa a 9 pestañas con menos relleno | Pedido de Fer; es la herramienta que más se usa al practicar |
| 2026-10-31 | 8 sonidos de metrónomo: sintetizados con Tone.js en la laptop y como notas de batería del canal 10 por el teclado; el sonido elegido vale también en la práctica y la calibración | Sin archivos de audio nuevos; un solo ajuste para todo lo que marca el pulso |
| 2026-10-31 | Acentos por pulso, subida automática, compases mudos y temporizador solo en la pestaña Metrónomo, no en la práctica calificada | En la práctica el pulso debe ser parejo para que la calificación sea justa |
| 2026-10-31 | Se suman 5/4 y 12/8 a los compases; 12/8 marca cuatro negras con puntillo y la práctica lo trata como compuesto | Aparecen en piezas reales y el lector de MusicXML ya los reconoce |
| 2026-10-31 | Tu pulso compara cada nota con el punto más cercano de la rejilla (pulso o subdivisión), con las ventanas de la exigencia y la latencia calibrada; no hay partitura | Es práctica libre de pulso: lo que importa es cuándo tocas, no qué nota |
| 2026-10-31 | La pantalla recibe cada pulso cuando el clic sale por las bocinas (con la latencia de salida), no cuando el audio lo agenda | Si no, las luces se adelantan al sonido y tocar con la luz se califica como atrasado |
| 2026-10-31 | Componer es una pestaña de Herramientas que graba con metrónomo y escribe la partitura al detener; para arreglar notas sueltas se usa el editor de corrección | Reutiliza el modelo editable, el generador de MusicXML y el editor que ya existían |
| 2026-10-31 | Las composiciones se guardan en la misma tabla `biblioteca` con origen `composicion` y se muestran aparte como "Mis composiciones" | No hace falta otra versión de la base de datos y se practican y exportan igual que lo importado |
| 2026-10-31 | Al componer, una nota soltada antes de la siguiente se alarga si el hueco es menor que el 40 % del espacio entre ataques | Al tocar legato casi siempre se suelta la tecla un poco antes; sin esto la partitura se llena de silencios cortos |
| 2026-10-31 | PDF con el diálogo de impresión del navegador ("Guardar como PDF"), con la partitura dibujada por OSMD en tinta negra | No agrega otra biblioteca y el resultado es vectorial |
| 2026-10-31 | La armadura del MIDI exportado se escribe a mano | @tonejs/midi 2.0.28 la codifica mal (suma 7 en lugar de restarlo) |
| 2026-10-31 | PWA con vite-plugin-pwa y `registerType: 'prompt'`: la versión nueva se aplica cuando el alumno pulsa Actualizar | Recargar sola podría cortar una lección o una grabación |
| 2026-10-31 | Las muestras del piano no se copian al repositorio: el service worker las guarda al sonar y Ajustes → Sin internet las descarga todas; reemplaza la decisión del 2026-10-29 | Evita subir 30 archivos de audio y funciona igual sin internet después de abrir la app una vez con conexión |
| 2026-10-31 | Se guardan para sin internet también las lecciones, las partituras, las cápsulas y el modelo de MP3 a piano (5.9 MB en total el 2026-10-31; 6.5 MB el 2026-11-02, ver `03-arquitectura.md`) | Todo lo que la app ofrece debe abrir sin red; es poco para una laptop |
| 2026-10-31 | Ícono nuevo con el rombo y el punto del logotipo de la barra, en morado y rosa | El de 3 teclas cian era de la versión 1 del diseño |
| 2026-10-31 | Respaldo local con un `docker-compose.yml` en la raíz que levanta la app (nginx, puerto 8080) y el servidor (8000); el de `servidor/` sigue para el servidor solo | Un solo comando el día de la demo |
| 2026-10-31 | Bit 3D armado con figuras de three.js en el código, sin Blender ni React Three Fiber; el 2D queda de respaldo | Se puede programar y ajustar sin un modelo hecho a mano, pesa menos y no depende de que la librería de React soporte React 19 |
| 2026-10-31 | Bit grande antes y después de tocar (explicaciones, resultados, fin de lección) y mini Bit en una orilla mientras tocas, que se esconde con un clic o en Ajustes; no aparece en el Metrónomo | La atención al tocar va en la partitura y las teclas; Bit acompaña sin tapar nada y el alumno decide si lo quiere ver |
| 2026-11-01 | La versión de la app sale de `package.json` (0.8.0 en la semana 8) y se muestra en Inicio y en el pie | Había tres versiones distintas escritas a mano (0.1, 0.2 y 0.3) |
| 2026-11-01 | Ajustes → Pantalla con tamaño de texto, partitura en papel y movimiento tranquilo | Estaban en el diseño (`15-diseno-visual.md`) y no se habían hecho; el movimiento tranquilo sirve también en laptops lentas |
| 2026-11-01 | Las imágenes de las lecciones se dibujan en el código (`src/lessons/images/`) y no como archivos `.svg` en `public/contenido/imagenes/`; las lecciones las siguen pidiendo por nombre | Los pentagramas usan VexFlow con su fuente de música, que un `.svg` suelto no puede cargar; así siguen los colores de la app y los nombres de notas de Ajustes, y una prueba revisa que no falte ninguna |
| 2026-11-01 | Sonidos de interfaz encendidos de inicio, muy bajos y solo por la laptop; callados en los botones que tocan música | Lo pide el diseño; por el teclado se confundirían con notas y, junto a la música, estorbarían |
| 2026-11-02 | Letra mínima de 14 px en toda la interfaz y `--omitida` de #5E5675 a #8579A3; la barra de arriba pasa a 84rem de ancho, con menos espaciado de letras | El diseño pedía 14 px y contraste de 4.5:1, y no se cumplían (había letras de 9 a 12 px y `--omitida` daba 2.8:1); a 14 px, las 9 pestañas ya no cabían en el ancho de la página |
| 2026-11-02 | En Vercel se publica solo la app, no el proyecto de varios servicios que propone al detectar `servidor/`; el servidor sigue con destino a Hugging Face | El servidor necesita Docker y Audiveris, que no caben en las funciones de Vercel; `vercel.json` queda igual |
| 2026-11-02 | Docker Desktop se abre con `docker/abrir-docker.ps1`, que aparta sus sockets viejos sin borrarlos, y nunca con "Reset to factory defaults" | Se cierra en cada reinicio porque no puede borrarlos, y el reset borraría también las imágenes de otros proyectos |
| 2026-11-02 | La imagen del servidor instala Audiveris 5.11.0 sin paquetes recomendados, con `libgtk-3-0` y sin Java aparte | El .deb trae su propio Java y pide GTK aunque corra sin ventana; los recomendados metían programas de escritorio. Imagen de 774 MB |
| 2026-11-02 | Las pruebas de interfaz corren contra la versión de producción, compilada aparte en `.playwright/`, con Web MIDI y el servidor de partituras simulados | Así prueban el service worker y lo que de verdad se publica, sin tocar `dist/` ni depender de un teclado o de Audiveris |
| 2026-11-02 | La cascada es una vista de la práctica, no un modo aparte: usa el cursor y la calificación de la partitura, que sigue montada y oculta, y se dibuja con elementos de la página movidos por una sola capa | Así funciona en espera, en tiempo y en las lecciones sin duplicar lógica, cada nota se puede alinear y probar contra su tecla, y no redibuja cada nota |
| 2026-11-03 | En modo espera no se pide tocar una nota que sigue por una ligadura de valor; la posición se salta sola, como un silencio | Lo dice la lección 4.2 ("Tocas la nota una sola vez") y así ya calificaba el modo tiempo |
| 2026-11-03 | Lo que necesita el perfil al abrir (importar, partituras propias, respaldo) espera a que cargue, con un límite de 15 s y un mensaje claro | Fallaba con "No hay un perfil activo" si llegaba antes que la base de datos, lo que en una laptop lenta puede pasarle a cualquiera |
| 2026-11-03 | Si el nombre de una nota no cabe en su bloque se achica hasta 7 px y, si ni así, no se muestra | Pasa en las teclas negras con 88 teclas y en notas muy cortas; la columna sigue indicando qué tecla es, igual que las teclas negras sin nombre del teclado virtual |
| 2026-11-03 | `pnpm e2e:contenido` (las 72 partituras completas) va aparte de `pnpm e2e` | Tarda unos 8 minutos; se corre al cambiar el cursor, el contenido o la cascada |
| 2026-11-05 | La lección automática usa solo el modo tiempo (reemplazada el mismo día: se agregaron pasos nota por nota en espera, ver abajo), con tramos de 2 a 4 compases: cada mano al 60 %, juntas al 70 %, unir de dos en dos al 80 % y toda la pieza al 80 % y al 100 % | Reusa el tramo, las manos y la velocidad que ya calificaba el modo tiempo; el modo espera todavía no sabe practicar solo un tramo ni una mano |
| 2026-11-05 | Un tramo con repeticiones (Desde/Hasta) toma la vez en que suena seguido, sin pasar por compases de fuera | Antes iba de la primera vez del compás inicial a la última del final, y en una pieza con repetición de 1–8 el tramo 1–4 se volvía 1–8 y otra vez 1–4 |
| 2026-11-05 | El avance de la lección automática se guarda en el navegador (por perfil y partitura) y no en IndexedDB ni en el progreso de la ruta | No es parte de la ruta de lecciones ni da logros; si la partitura cambia, el avance se descarta solo |
| 2026-11-05 | En una partitura de una sola mano, la mano elegida (tiempo o espera) no aplica | Un pentagrama solo se lee como mano derecha aunque esté en clave de Fa; pedir la izquierda dejaba la pasada sin notas, la app tocaba todo y el paso se aprobaba sin tocar |
| 2026-11-05 | El modo espera con una mano pide solo las notas de esa mano, salta las posiciones de la otra y no la hace sonar | Hacerla sonar al saltar sus posiciones las tocaría de golpe, sin ritmo; para oírla junto a tu mano está el modo tiempo |
| 2026-11-05 | Manos, Desde y Hasta también en modo espera; la velocidad sigue solo en modo tiempo. Reemplaza "Loop, velocidad y manos solo en modo tiempo" del 2026-10-29 | La lección automática necesita practicar en espera un tramo y una mano; en espera sigue sin haber tempo que ajustar |
| 2026-11-05 | La lección automática agrega un paso nota por nota (modo espera) antes del paso al 60 % de cada mano; reemplaza "usa solo el modo tiempo" | El modo espera ya practica un tramo y una mano, y aprender las notas sin prisa antes del metrónomo es el método de siempre |
| 2026-11-05 | El servidor corrige un tresillo solo si su voz se queda corta y quitarlo la deja exacta, y marca el compás con confianza 0.6 | Un tresillo de verdad deja la voz completa, así que no se toca; marcarlo deja que el alumno confirme el cambio en el editor |
| 2026-11-05 | Tocar libre con ritmo redondea a corcheas y mide cada nota hasta la siguiente; no usa cuándo sueltas la tecla | Es lo que pedía `modulos/02-partitura.md`; sin silencios, la partitura sale legible aunque sueltes antes o después |
| 2026-11-05 | Video a partitura lee la tecla encendida y el bloque que cae, y junta las dos | En el video de Fer algunas notas no encienden su tecla; el bloque no falla pero llega antes, así que se corre lo que suelen adelantarse |
| 2026-11-05 | La nota sale del lugar de la tecla (grupos de 2 y 3 negras), no de los letreros del video | Da igual Do-Re-Mi o C-D-E y no hace falta leer texto; la octava la confirma el alumno porque el video no la dice |
| 2026-11-05 | Video a partitura solo acepta archivos, no enlaces | Descargar de YouTube o TikTok va contra sus reglas y el navegador lo bloquea; el video se lee en la computadora y no se sube |
| 2026-11-07 | Video a partitura elige a qué altura leer los bloques: la franja más cercana al teclado donde lo que cambia es sobre todo color, y entonces lo blanco o gris no cuenta | Muchos videos dibujan un destello blanco más ancho que la tecla justo encima de ella; leído ahí, marcaba a las vecinas (en un video de TikTok salían 1164 notas en vez de unas 240) |
| 2026-11-07 | Si la tecla sigue encendida y llega otro bloque de la misma tecla, es otra nota | Hay videos que no apagan la tecla entre dos notas iguales; los bloques sí vienen separados |
| 2026-11-07 | Al guardar desde Video a partitura o MP3 a piano se escribe el nombre de la pieza; se sugiere el del archivo, salvo nombres de cámara, WhatsApp o descarga | Los archivos bajados suelen llamarse con un código (`1a9dcf79…`) que no dice qué pieza es |
| 2026-11-07 | Video a partitura lee primero la zona de caída completa: en cada cuadro, cada bloque con su largo; el inicio y el fin salen de juntar las estimaciones de muchos cuadros. La lectura por las teclas queda de respaldo | En el video de TikTok, leer una fila encima del teclado juntaba dos notas iguales pegadas y perdía unas 60 notas; el bloque completo trae el largo y el hueco que separa una nota de la siguiente |
| 2026-11-07 | Los bloques se cortan donde baja la luz (menos del 60 % de lo más claro arriba y abajo), mirando todo el ancho del bloque, y lo gris dentro de un tramo de color se cruza | Las corcheas pegadas solo las separa un borde oscuro de 2 píxeles; la letra del bloque (clara, en cajita gris o con borde oscuro) no debe cortarlo |
| 2026-11-07 | Un grupo de estimaciones vale por cuántas caen a ±0.03 s de un mismo punto (al menos el 40 % de las posibles), y solo de bloques que se ven caer | El logo quieto de TikTok, de dos partes, dejaba estimaciones intercaladas que encadenadas parecían notas |
| 2026-11-07 | El instante de cada cuadro se corrige con lo que bajaron los bloques, solo respecto a sus vecinos (±10 cuadros) | El navegador repite o se salta cuadros en videos desparejos; sumar el reloj completo acumulaba el redondeo y descuadraba el pulso |
| 2026-11-07 | Con dos colores de bloque bien distintos, la mano izquierda es la del color con las notas más graves | Muchos videos pintan cada mano de un color; por altura, el bajo que sube del Do central caía en la derecha |
| 2026-11-07 | Arreglo exacto para Video a partitura: el tempo que escribe como corchea la nota corta típica, afinado con decimales; el compás donde caen las notas largas del bajo; tresillos tiempo por tiempo solo si la rejilla normal claramente no encaja; notas repetidas que no se unen | Con 133 BPM en lugar de 132 la rejilla se corría medio tiempo en 100 s; a 66 todo salía en semicorcheas; la pieza tiene tresillos de negra |
| 2026-11-07 | Piano solo (también en MP3 a piano) alarga una nota hasta la siguiente de su mano si el hueco es menor que la rejilla o que la décima parte de la nota | Los videos y los audios sueltan la tecla un poco antes: una redonda salía de 3¾ tiempos |
| 2026-11-07 | El MusicXML que escribe la app usa 12 divisiones por negra y escribe tresillos; sin armadura, nombra con bemoles los pasajes de Si♭, Mi♭ y La♭ | Con 4 divisiones no caben los tresillos; el video escribe La♭ y Si♭, no Sol♯ y La♯ |
| 2026-11-07 | Si después de cuadros iguales todos los bloques bajan juntos mucho más de lo normal (y lo confirman más bloques que un paso normal), la grabación estaba congelada: esos cuadros vuelven al instante en que se congeló y el salto se suma completo. La deriva del reloj se quita con la mediana de ±40 cuadros, no con el promedio de ±10 | En la prueba de interfaz, con la computadora ocupada, la grabación empezaba congelada y se perdía la primera nota; el promedio deformaba el salto |
| 2026-11-07 | Un bloque cae si en un cuadro cercano está donde debía y movido entero (las dos orillas bajan lo mismo, ±2 px), y no aparece idéntico en tantos cuadros cercanos como en los que cae | En el video de TikTok, el logo de dos partes parecía caer (la parte de arriba queda, unos cuadros después, donde estaba la de abajo) y un bloque del final que crece hacia abajo también: 293 notas y 57 compases en vez de 290 y 52 |
