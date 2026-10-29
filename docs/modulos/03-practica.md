# Módulo 3 · Modo práctica

## Modos
| Modo | Avance | Califica tiempo | Para qué |
|---|---|---|---|
| Espera | Solo al tocar la nota correcta | No | Aprender las notas |
| Tiempo | Con el metrónomo | Sí | Tocar como en una presentación |
| Escuchar | La app toca sola | No | Oír cómo debe sonar |
| Una mano | Con el metrónomo; la app toca la otra mano | Sí, solo tu mano | Preparar cada mano |

## Algoritmo de calificación (modo Tiempo)
1. Convertir la partitura en notas esperadas con tiempo absoluto: `tEsperado = inicio + inicioBeats × (60000 / BPM)`.
2. Al llegar un `notaOn`, buscar la nota esperada **no calificada** con el mismo `midi` cuyo `tEsperado` esté más cerca y dentro de la ventana máxima (±250 ms en principiante).
3. Diferencia `d = tReal − tEsperado` (ya corregida por la latencia calibrada).
4. Clasificar:

| Resultado | Principiante | Intermedio | Avanzado | Color + forma |
|---|---|---|---|---|
| A tiempo | \|d\| ≤ 100 ms | ≤ 70 ms | ≤ 40 ms | Verde ✓ |
| Fuera de tiempo | ≤ 250 ms | ≤ 150 ms | ≤ 100 ms | Amarillo ◷ |
| Nota equivocada | otra nota en la ventana | | | Rojo ✗ |
| Omitida | pasó la ventana sin tocarla | | | Gris ○ |
| Extra | nota sin pareja | | | Marca roja pequeña |

5. Las ventanas se escalan con el tempo: a menos de 60 BPM se multiplican por `60 / BPM` (máx. ×1.5).
6. **Duración (opcional):** al llegar `notaOff`, comparar la duración real con la esperada; menos del 50 % = "soltaste antes".
7. **Acordes:** las notas con el mismo `acordeId` son correctas si todas llegan dentro de la ventana; la dispersión entre ellas se tolera hasta 80 ms.
8. **Dinámica (opcional):** mapa de velocidad: pp < 30, p 30–50, mp 50–65, mf 65–85, f 85–105, ff > 105. Se califica aparte, sin afectar las estrellas.

## Puntuación
- Precisión = (a tiempo × 1 + fuera de tiempo × 0.5) / notas esperadas.
- Las notas extra restan 0.25 cada una (mínimo 0): precisión = (a tiempo + 0.5 × fuera de tiempo − 0.25 × extras) / notas esperadas.
- Si tocas una nota equivocada y la corriges dentro de la ventana, la nota cuenta como correcta y la equivocada como extra.
- Estrellas: 1 ★ ≥ 60 %, 2 ★ ≥ 80 %, 3 ★ ≥ 95 %.
- Una lección se desbloquea con ≥ 80 %.

## Pantalla de resultados
- Precisión, estrellas, notas a tiempo / tarde / equivocadas / omitidas.
- Mapa de compases coloreado por errores; clic en un compás → practicar ese compás en loop.
- Comparación con el mejor intento.
- Sugerencia automática: "Fallaste más en los compases 5–6. ¿Practicamos solo esos al 70 %?"

## Herramientas
- **Loop A–B:** elegir compás de inicio y fin; repetir N veces o infinito.
- **Velocidad:** 50–120 % del tempo original, en pasos de 5 %.
- **Subida automática:** si logras ≥ 90 % en el loop, sube 5 % sola.
- **Conteo previo:** 1 compás (configurable 0–2).
- **Manos:** ambas, derecha, izquierda; la mano no elegida la toca la app (o se silencia).

## Modo espera
- La nota esperada se ilumina en el teclado y en la partitura.
- Si tocas otra nota: la tecla parpadea en rojo, no avanza, sin penalización de tiempo.
- Acordes: espera a que estén presionadas todas las notas al mismo tiempo.
- Al final: número de errores y tiempo total.
- Precisión en modo espera = posiciones correctas / (correctas + errores); usa las mismas estrellas (60 / 80 / 95 %) y el mismo mínimo de 80 % que el modo tiempo. Un acorde cuenta como una posición.
- Pista amable al equivocarse: "Esa fue Re4. Busca Mi4."

## Estado (29 de octubre de 2026)
- **Motor de calificación:** hecho y probado en `src/practice/grader.ts` (14 pruebas). Todavía no está conectado a una pantalla: se usa en la semana 4 con el modo tiempo.
- **Modo espera:** hecho en la pantalla de Partituras (`src/practice/waitMode.ts`, 6 pruebas).
- **Modo tiempo, escuchar, una mano, loop, velocidad, conteo previo y pantalla de resultados completa:** semana 4.

## Criterios de aceptación
- [ ] Tocando con un MIDI grabado perfecto, la precisión es 100 %.
- [ ] Desplazando todo 150 ms, todas las notas salen amarillas en principiante.
- [ ] Un acorde de 3 notas tocado con 60 ms de dispersión cuenta como correcto.
