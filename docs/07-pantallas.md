# 7. Pantallas

La pantalla de práctica es el centro y se reutiliza para lecciones, canciones e importaciones.

## Mapa de navegación
```
Bienvenida ─► Cuenta ─► Elegir perfil ─► Conexión ─► Inicio
                            ├─ Ruta de lecciones ─► Lección ─► Práctica ─► Resultados
                            ├─ Biblioteca ─► Práctica
                            │      └─ Importar ─► Revisión/Corrección ─► Biblioteca
                            ├─ Herramientas (metrónomo, acordes, oído, lectura, libre/composición)
                            ├─ Progreso
                            └─ Configuración / Acerca de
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
| Configuración | Teclado, sonido, latencia, nomenclatura, tema, ayudas, exportar progreso |
| Acerca de | Créditos, licencias, libros guía |

## Lo que ya existe en el prototipo (29 de octubre de 2026)
Navegación por **pestañas** (pedido de Fer): una barra arriba con una pestaña por sección, más el indicador de conexión del teclado.

| Pestaña | Ruta | Contenido |
|---|---|---|
| Inicio | `/` | Portada con Bit animado, cifras del prototipo y lo que viene |
| Mi teclado | `/conexion` | Pestañas internas: Estado, Última nota, Canales, Historial, Latencia (`?vista=nota`, `?vista=latencia`, etc.). Debajo, siempre visibles, los haces de luz y el teclado virtual |
| Tocar libre | `/libre` | Pentagrama en vivo con lo que tocas (modo libre) |
| Partituras | `/partituras` y `/partituras/:id` | Biblioteca por unidad y visor con cursor. Modos espera, tiempo y "solo ver". En modo tiempo, segunda fila de herramientas: velocidad, manos, desde/hasta, repetir, subir sola, metrónomo. Resultados con estrellas y, en modo tiempo, mapa de compases y sugerencia. La partitura abierta cabe completa en la pantalla, sin scroll de página (ver abajo) |
| Herramientas | `/herramientas` | Metrónomo suelto (semana 4), con el sonido del clic por el teclado, la laptop o ambos. Las demás herramientas llegan en la semana 7 |
| Ajustes | `/ajustes` | Nombres de notas, 61 u 88 teclas, etiquetas, salida de sonido, volumen, sonido del clic del metrónomo, exigencia y conteo previo del modo tiempo, latencia guardada con enlace a calibrar, tocar sin teclado |

Todavía no existen: Bienvenida, Cuenta, Perfiles, Ruta de lecciones, Lección, Resultados como pantalla aparte (por ahora aparecen encima de la partitura), Importar y Progreso. Herramientas existe solo con el metrónomo. La calibración de latencia está en Mi teclado → Latencia.

## Pantalla de práctica (de arriba abajo)
1. Barra: ← volver, título, BPM, modo, ▶/⏸, reiniciar.
2. Partitura con cursor.
3. Teclado virtual de 61 teclas.
4. Herramientas: metrónomo, loop A–B, velocidad, manos, ayudas, volumen.

**En el prototipo** (desde el 29 de octubre de 2026, pedido de Fer) la pantalla de una partitura abierta ocupa justo el alto de la ventana, sin pie de página: título en una línea, barra de controles delgada, la partitura toma el espacio libre y se desplaza por dentro siguiendo al cursor, y el teclado virtual se ajusta al alto de la pantalla (`LiveKeyboard compact`). El resultado aparece encima de la partitura. Probado a 1366×768, 1280×600, 900×640 y 1920×1080.

Atajos: Espacio = reproducir/pausar, R = reiniciar, ←/→ = compás anterior/siguiente, L = loop, M = metrónomo.

## Estilo visual
Sci-fi oscuro. Detalle completo en `15-diseno-visual.md`.
