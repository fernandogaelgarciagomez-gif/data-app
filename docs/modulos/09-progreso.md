# Módulo 9 · Progreso y gamificación

**Gamificación discreta** (decidido): estrellas, racha, logros y Bit que reacciona y evoluciona. Sin puntos, rankings ni tienda en el prototipo.

- **Racha:** días seguidos practicando al menos 5 minutos.
- **Tiempo:** minutos por día y por semana (gráfica).
- **Lecciones:** completadas, estrellas por lección.
- **Precisión:** promedio semanal.
- **Notas difíciles:** notas o compases donde más fallas.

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

## Estado (29 de octubre de 2026)
- **Hecho:** pestaña **Progreso** (`/progreso`) con racha, minutos de la semana (gráfica de 7 días), lecciones, estrellas, Bit con sus mejoras, logros y respaldo (exportar e importar JSON del perfil activo). Inicio muestra la lección que sigue, la racha, los minutos de hoy y el recordatorio si la racha está por romperse; Bit se duerme con 3 días o más sin practicar.
- **Tiempo de práctica:** cada nota suma la pausa desde la nota anterior si fue de un minuto o menos; se guarda cada 15 s y al ocultar la página.
- **Logros activos:** Primera nota, Primera canción (un paso `cancion` o una partitura de tipo canción con ≥ 80 %), Manos juntas, Semana musical Perfecto (100 % en modo tiempo) Oído fino (20 intervalos seguidos en Herramientas → Oído) y Compositor (exportar una composición propia, desde Componer o desde Tus partituras). Investigador llega con el OMR desplegado. Al ganar uno sale un aviso abajo a la derecha.
- **Código:** `src/progress/rules.ts` (racha, candados, estrellas, logros; 12 pruebas), `src/progress/progress.ts` y `src/progress/db.ts` (IndexedDB con Dexie; 8 pruebas con `fake-indexeddb`).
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

En el prototipo, las mejoras de las Unidades 1–8 ya se ven en el boceto 2D de Bit (`src/ui/Bit.tsx`); las de 9 y 10 esperan el diseño final.

## Notificaciones
Solo dentro de la app (sin correos ni push en el prototipo): recordatorio suave en Inicio si la racha está por romperse.
