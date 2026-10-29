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

## Criterios de aceptación
- [ ] Una pieza de 32 compases renderiza en menos de 1 s.
- [ ] La nota tocada aparece en el pentagrama en vivo en menos de 50 ms.
- [ ] El cursor nunca se sale de la vista durante la práctica.
