# Módulo 14 · Modo exposición

Para quien pasa por el puesto y nunca ha visto la app (idea de Fer, 2026-12-12, para la fase local del 14 de diciembre). Se abre con **Modo exposición** en Inicio o en `/exposicion`.

## Cómo funciona
1. **Menú:** tres niveles con tres actividades cada uno. Sin pestañas arriba, para que una visita no se salga a otra pantalla, y con botón de pantalla completa.
2. **Antes de tocar:** Bit dice qué hacer. Se empieza con **Empezar** o tocando cualquier tecla del piano.
3. **Tocar:** siempre con las notas que caen. Con metrónomo, el conteo empieza solo.
4. **Resultado:** precisión y estrellas, con **Otra vez**, **Probar otra** y **Siguiente persona**. Desde el piano: la tecla más grave repite y la más aguda pasa a la siguiente persona.
5. **Si nadie toca durante 45 segundos**, vuelve solo al menú; los últimos 10 lo avisa. La cuenta empieza de cero al salir el resultado, para que dé tiempo de verlo.

| Nivel | 1 | 2 | 3 | Cómo se toca |
|---|---|---|---|---|
| Principiante | Cinco notas, de Do a Sol | Oda a la alegría: primera mitad | Oda a la alegría completa | Una mano, a su ritmo |
| Intermedio | Para Elisa: el inicio | Minueto en Sol | Martinillo a dos manos | A su ritmo |
| Difícil | El son de Bit (70 %, 56 BPM) | La despedida de Bit (85 %, 68 BPM) | Canta con Bit (100 %, 72 BPM) | Dos manos y metrónomo |

## Qué guarda y qué no
- **No toca el progreso del alumno:** mientras está abierto no se guardan intentos, minutos ni logros (`setGuestMode` en `src/progress/progress.ts`). Tampoco cambia los ajustes.
- **Registro del puesto** (plegado al pie del menú): cuántas personas terminaron algo, cuántas actividades y la precisión promedio por nivel. Sin nombres. Se descarga para Excel (CSV) y se puede borrar, por ejemplo después de ensayar. Vive en `localStorage` (`data.exposicion`).
- Una persona nueva se cuenta con **Siguiente persona**, **Inicio** o cuando la pantalla regresa sola. **Probar otra** es la misma persona.
- **No es una prueba con principiantes:** cuenta cuánta gente tocó y con qué precisión, no cuánto aprendió. No sirve para comprobar H1 (`../10-pruebas.md`).

## Código
`src/expo/activities.ts` (las nueve actividades y sus instrucciones), `src/expo/log.ts` (el registro), `src/screens/expo/ExpoScreen.tsx`, `src/ui/useIdle.ts` y `src/ui/usePianoControl.ts`. La práctica es la misma de siempre (`ScorePractice` con `expo`). Pruebas: `src/expo/expo.test.ts` y `e2e/expo.spec.ts`.

**Pendiente:** ensayarlo con el PSR-E383 y con el wifi apagado.
