# Módulo 9 · Progreso y gamificación

**Gamificación discreta** (decidido): estrellas, racha, logros y Bit que reacciona y evoluciona. Sin puntos, rankings ni tienda en el prototipo.

- **Racha:** días seguidos practicando al menos 5 minutos.
- **Tiempo:** minutos por día y por semana (gráfica).
- **Lecciones:** completadas, estrellas por lección.
- **Precisión:** promedio semanal.
- **Compases difíciles:** donde más fallas en cada canción, con una práctica corta (hecho el 2026-12-24, `03-practica.md`). Falta por nota.

## Logros (ejemplos)
| Logro | Condición |
|---|---|
| Primera nota | Conectar el teclado y tocar |
| Primera canción | Completar una canción con ≥ 80 % |
| Manos juntas | Completar la Unidad 4 |
| Semana musical | Racha de 7 días |
| Perfecto | 100 % en cualquier pieza |
| Oído fino | 20 intervalos seguidos correctos |
| Compositor | Exportar una composición propia |
| Investigador | Importar una partitura en PDF |

## Datos y respaldo
Todo en IndexedDB. Botón "Exportar mi progreso" (archivo JSON) e "Importar progreso", para cambiar de computadora.

- **Qué lleva el archivo:** lecciones, intentos, logros, minutos, Mis canciones y, desde el 2026-12-23, el avance de Aprender paso a paso, las lecciones a medias y las canciones favoritas. Los ajustes no: son de la computadora (`12-cuentas.md`). Tampoco las canciones recientes, los récords de Leer notas y Escalas, ni lo del modo exposición.
- **Canciones propias (corregido el 2026-12-23):** cada canción tiene un número y sus resultados la nombran con él (`mia-3`). Al restaurar, las canciones recibían números nuevos y sus resultados se quedaban con el viejo: se perdían o podían salir en otra canción. Ahora el archivo guarda el número anterior (`idAnterior`) y al importar se cambia en los resultados en el avance y en las favoritas. Si la canción ya estaba en esa computadora, conserva su número.
- **Respaldos hechos antes del 2026-12-23:** se siguen pudiendo importar, pero no traen el número. Los resultados de una canción propia solo se recuperan si esa canción sigue en la misma computadora; los demás se descartan para no ponerlos en otra. Conviene exportar uno nuevo.
- Los resultados de canciones que ya se habían borrado no se restauran.
- Código: `src/progress/progress.ts`, `autoLessonStore.ts`, `lessonDraft.ts` y `songLists.ts`, en la misma carpeta.

## Estado (31 de octubre de 2026)
- **Hecho:** pestaña **Progreso** (`/progreso`) con racha, minutos de la semana (gráfica de 7 días), lecciones, estrellas, Bit con sus mejoras, logros y respaldo (exportar e importar JSON del perfil activo). Inicio muestra la lección que sigue, la racha, los minutos de hoy y el recordatorio si la racha está por romperse; Bit se duerme con 3 días o más sin practicar.
- **Tiempo de práctica:** cada nota suma la pausa desde la nota anterior si fue de un minuto o menos; se guarda cada 15 s y al ocultar la página.
- **Logros activos:** Primera nota, Primera canción (un paso `cancion` o una partitura de tipo canción con ≥ 80 %), Manos juntas, Semana musical, Perfecto (100 % en modo tiempo), Oído fino (20 intervalos seguidos en Ejercicios → Entrenar oído) y Compositor (exportar una composición propia, desde Grabar o desde Mis canciones). Investigador llega cuando se pueda leer un PDF con el servidor desplegado (la pestaña Progreso ya lo avisa). Al ganar uno sale un aviso abajo a la derecha.
- **Código:** `src/progress/rules.ts` (racha, candados, estrellas, logros; 13 pruebas), `src/progress/progress.ts` y `src/progress/db.ts` (IndexedDB con Dexie; 8 pruebas con `fake-indexeddb`).
- **Práctica de hoy (2026-11-14):** tarjeta en Inicio con hasta tres repasos cortos, en este orden: el **ejercicio del día** (Lectura, Ritmo, Escalas u Oído; cada herramienta se ofrece cuando el alumno terminó la lección que enseña lo que necesita —2.2, 2.3, 5.4 y 8.4— y las desbloqueadas se turnan, una por día), una **lección por repasar** (la que quedó con menos estrellas; si todas tienen 3, la que lleva más de una semana sin tocarse; nunca una de hoy) y una **partitura** (aquella cuya última pasada completa en modo tiempo, de los últimos 30 días, quedó más abajo de 90 %). Desde el 2026-12-24, si hay partes de memoria que repasar (`03-practica.md`, "Repaso del día"), van en lugar de esa partitura. Un alumno nuevo ve un aviso de que aparecerá después. La tarea que se abre queda marcada con ✓ ese día (se guarda en el navegador, por perfil); una partitura que el alumno ya borró no se propone. Código: `src/progress/daily.ts` (13 pruebas) y `src/screens/home/DailyPractice.tsx`. *Marca lo que se abrió, no lo que se terminó. Las reglas son un primer intento: falta verlas con alumnos de verdad.*
- **Pendiente:** precisión promedio semanal y "notas difíciles".

## Evolución de Bit
| Unidad completada | Mejora de Bit |
|---|---|
| 1 | Antena con luz |
| 2 | Visor con expresiones nuevas |
| 3 | Placas de color en los brazos |
| 4 | Audífonos con luz |
| 5 | Insignia ♯ brillante |
| 6 | Chaqueta |
| 7 | Botas con luces al ritmo |
| 8 | Estela holográfica al caminar |
| 9 | Teclado flotante propio |
| 10 | "Bit v10": versión completa |

Las 10 mejoras se ven en Bit 3D (`src/ui/Bit3D.tsx`, 2026-10-31). Al completar una unidad, la pantalla de fin de lección muestra a Bit estrenando la mejora. El boceto 2D (`src/ui/Bit.tsx`), que queda de respaldo sin WebGL, solo tiene las de las Unidades 1–8.

## Notificaciones
Solo dentro de la app (sin correos ni push en el prototipo): recordatorio suave en Inicio si la racha está por romperse.
