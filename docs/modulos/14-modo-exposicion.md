# Módulo 14 · Modo exposición

Para quien pasa por el puesto y nunca ha visto la app (idea de Fer, 2026-12-12, para la fase local del 14 de diciembre). Se abre con **Modo exposición** en Inicio o en `/exposicion`. No es parte de la ruta de lecciones.

## Cómo funciona
1. **Menú:** tres apartados, **Aprende algo**, **Toca algo que conoces** y **Elige tu nivel**. Sin pestañas arriba, para que una visita no se salga a otra pantalla, y con botón de pantalla completa.
2. **Antes de tocar:** Bit dice qué hacer. Se empieza con **Empezar** o tocando cualquier tecla del piano. Las minilecciones empiezan directo.
3. **Tocar:** siempre con las notas que caen. Con metrónomo, el conteo empieza solo.
4. **Resultado:** precisión y estrellas, o lo que se aprendió en una minilección, con **Otra vez**, **Probar otra** y **Siguiente persona**. Desde el piano: la tecla más grave repite y la más aguda pasa a la siguiente persona.
5. **Si nadie toca durante 45 segundos**, vuelve solo al menú; los últimos 10 lo avisa. La cuenta empieza de cero al salir el resultado, para que dé tiempo de verlo.

### Aprende algo
Es lo que muestra que el prototipo es didáctico: una idea, se toca y la app responde. Usa los mismos pasos que las lecciones (`05-lecciones.md`), siempre con avance automático, y al final dice qué se aprendió en lugar de dar estrellas. Dos segundos después de resolver un paso sigue el otro, sin importar si se tocó con el piano, la pantalla o el teclado de la computadora; a diferencia de las lecciones, aquí nada detiene ni reinicia la cuenta.

| Minilección | Qué se aprende | Cómo termina |
|---|---|---|
| 1. Encuentra el Do | Ubicar Do con los grupos de dos teclas negras | Toca todos los Do del teclado |
| 2. Lee tus primeras notas | Do, Re y Mi en el pentagrama | Lee tres notas seguidas sin ayuda |
| 3. Toca tu primer acorde | Los acordes de Do y de Sol | Toca los dos completos |
| 4. Toca de memoria | El inicio de Martinillo (Do, Re, Mi, Do) sin ver las notas | Lo toca dos veces seguidas de memoria |

En la cuarta, las notas se ven una vez en el pentagrama y después se esconden. Tras dos errores sale una pista con los nombres. Es la versión de un minuto de lo que hace **De memoria** en Aprender paso a paso (`03-practica.md`).

### Toca algo que conoces
Se toca solo la melodía, una nota a la vez y sin prisa, y **Bit agrega los bajos y los acordes** con cada nota correcta (`src/practice/accompanist.ts`). Así suena a pieza completa aunque sea la primera vez.

- **Incluidas:** Quinta Sinfonía, Para Elisa e Himno a la alegría (Beethoven), Jingle Bells (Pierpont) y En la gruta del rey de la montaña (Grieg). Son de dominio público, con arreglo propio. Los genera `pnpm contenido:partituras` en `src/expo/songs/` y no cuentan entre las 72 partituras de la Biblioteca.
- **De Mis canciones:** al pie, **Elegir de Mis canciones** deja marcar hasta cuatro y escoger los compases. Si la mano derecha trae acordes, la visita toca la nota más aguda y Bit las demás. Se guarda solo qué canción y qué compases, en esa computadora (`data.exposicion.canciones`).
- **Canciones modernas:** no se incluyen en la app ni en el repositorio, ni siquiera un fragmento (`../05-derechos-de-autor.md`).

### Elige tu nivel
| Nivel | 1 | 2 | 3 | Cómo se toca |
|---|---|---|---|---|
| Principiante | Cinco notas, de Do a Sol | Oda a la alegría: primera mitad | Oda a la alegría completa | Una mano, a su ritmo |
| Intermedio | Para Elisa: el inicio | Minueto en Sol | Martinillo a dos manos | A su ritmo |
| Difícil | El son de Bit (70 %, 56 BPM) | La despedida de Bit (85 %, 68 BPM) | Canta con Bit (100 %, 72 BPM) | Dos manos y metrónomo |

## Qué guarda y qué no
- **No toca el progreso del alumno:** mientras está abierto no se guardan intentos, minutos ni logros (`setGuestMode` en `src/progress/progress.ts`). Tampoco cambia los ajustes.
- **Registro del puesto** (plegado al pie del menú): cuántas personas terminaron algo, cuántas actividades y la precisión promedio por grupo. Las minilecciones se cuentan sin calificación. Sin nombres, y una canción propia sale como "Canción propia". Se descarga para Excel (CSV) y se puede borrar, por ejemplo después de ensayar. Vive en `localStorage` (`data.exposicion`).
- Una persona nueva se cuenta con **Siguiente persona**, **Inicio** o cuando la pantalla regresa sola. **Probar otra** es la misma persona.
- **No es una prueba con principiantes:** cuenta cuánta gente tocó y con qué precisión, no cuánto aprendió. No sirve para comprobar H1 (`../10-pruebas.md`).

## Código
`src/expo/` (`activities.ts`, `lessons.ts`, `ownSongs.ts`, `log.ts` y los fragmentos en `songs/`), `src/screens/expo/` (`ExpoScreen.tsx`, `ExpoLesson.tsx` y `OwnSongsPicker.tsx`), `src/practice/accompanist.ts`, `src/ui/useIdle.ts` y `src/ui/usePianoControl.ts`. La práctica es la misma de siempre (`ScorePractice` con `expo` y `accompany`). Pruebas: `src/expo/expo.test.ts`, `src/practice/accompanist.test.ts` y `e2e/expo.spec.ts`.

**Pendiente:** que Fer oiga los cinco arreglos, y ensayarlo, también la minilección 4, con el PSR-E383 y con el wifi apagado.
