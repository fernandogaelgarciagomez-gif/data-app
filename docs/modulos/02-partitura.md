# Módulo 2 · Partitura y teclado virtual

## Partitura completa (OSMD)
- Renderiza MusicXML en gran pentagrama (clave de Sol arriba, Fa abajo).
- Cursor que avanza nota por nota o con el tiempo.
- Colorea cada nota según la calificación (verde, amarillo, rojo, gris).
- Zoom 75–200 %. Desplazamiento automático: mantiene el compás actual en el tercio superior.
- Modo "una línea" (desplazamiento horizontal) y modo "página".

## Ayudas visuales (cada una se activa/desactiva)
| Ayuda | Por defecto en Unidad 1–3 | Por defecto después |
|---|---|---|
| Nombre de la nota sobre la figura (Do, Re, Mi) | Sí | No |
| Colores por nota (cada nota un color fijo) | Sí | No |
| Número de dedo | Sí | Sí |
| Tecla siguiente iluminada | Sí | Sí |
| Conteo de tiempos bajo el compás (1 2 3 4) | Sí | No |

Nomenclatura: Do Re Mi Fa Sol La Si por defecto; opción para cifrado americano (C D E F G A B). Octava con número científico (Do4 = Do central).

## Partitura en vivo (VexFlow)
- Modo libre: lo que tocas se escribe en un pentagrama.
- Cada nota se coloca en la clave según su altura (≥ Do4 en Sol, < Do4 en Fa; ajustable).
- La duración se redondea al metrónomo (cuantización a corcheas por defecto).
- Alteraciones: se escriben con ♯ por defecto; si hay tonalidad elegida, se usan las de la tonalidad.
- Sin metrónomo, se muestran solo cabezas de nota (sin ritmo).

## Teclado virtual
- 61 teclas (Do2–Do7) por defecto, igual que el PSR-E383; 88 opcional.
- Estados de cada tecla: normal, siguiente (azul + número de dedo), presionada (gris), correcta (verde), error (rojo).
- Etiquetas de nota opcionales en cada tecla.
- Se adapta al ancho de la pantalla; centra la zona que usa la canción.

## Estado (23 de diciembre de 2026)
- **Partitura en vivo:** hecha en `src/score/LiveStaff.tsx` (Ejercicios → Tocar libre). Gran pentagrama, últimas 16 posiciones, acordes si las notas llegan con menos de 50 ms de diferencia, sostenidos y la última nota en magenta. Sin metrónomo, solo cabezas de nota. **Con ritmo (2026-11-05):** el botón ♩ Escribir con ritmo enciende el metrónomo (50 a 120 BPM) y cada nota se escribe con su figura: cuánto pasó hasta la nota siguiente, redondeado a corcheas, de corchea a redonda, con puntillo cuando toca (2.5 tiempos se escriben como blanca). La última nota se ve como negra hasta que tocas otra. Código: `rhythmFor` y `figureFor` en `src/score/liveNotes.ts` (6 pruebas).
- **Partitura completa:** hecha en `src/score/ScoreViewer.tsx` con OSMD: cursor que sigue la partitura, digitación, notas en color claro sobre fondo oscuro. Desde el 2026-11-01: número de compás solo al inicio de cada renglón (en cada compás se encimaba con la digitación), opción **Papel** (fondo claro y tinta oscura, en Ajustes → Pantalla) y el cursor se mantiene a la vista desplazando solo el cuadro de la partitura, no la página. **Zoom:** desde el 2026-11-21, **Tamaño − / +** en el panel de la práctica, de 70 a 160 %. Falta: colorear cada nota según la calificación y el modo "una línea".
- **Teclado virtual:** hecho. Estados actuales: presionada (degradado morado), siguiente (contorno cian) y error (rojo). Falta: correcta (verde) y número de dedo en la tecla.
- **Ayudas visuales** (nombre sobre la nota, colores por nota, conteo): pendientes.

## Criterios de aceptación
- [ ] Una pieza de 32 compases renderiza en menos de 1 s.
- [ ] La nota tocada aparece en el pentagrama en vivo en menos de 50 ms.
- [ ] El cursor nunca se sale de la vista durante la práctica.
