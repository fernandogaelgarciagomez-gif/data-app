# Módulo 6 · Importar partituras propias

Cualquier partitura importada se practica igual que una lección: cursor, calificación, modo espera, loop, teclado iluminado.

## Formatos
| Formato | Proceso | Dónde corre | Precisión |
|---|---|---|---|
| MusicXML (.musicxml, .xml, .mxl) | Directo | Navegador | Exacta |
| MIDI (.mid) | @tonejs/midi → cuantizar → MusicXML | Navegador | Buena; ritmos a veces raros |
| PDF digital | Audiveris → MusicXML | Servidor | Alta |
| PDF escaneado | Audiveris (oemer de respaldo) | Servidor | Media |
| Foto (JPG/PNG) | Recorte + enderezado → oemer/Audiveris | Servidor | Media-baja |

## Flujo de PDF / foto
1. Subir archivo (máx. 20 MB, máx. 10 páginas en el prototipo).
2. Elegir páginas.
3. Preprocesar: escala de grises, 300 dpi, enderezar, recortar márgenes.
4. Enviar a `POST /omr`; mostrar progreso (puede tardar 30 s – 3 min por página).
5. Recibir MusicXML + confianza por compás.
6. **Pantalla de revisión:** PDF original a la izquierda, resultado a la derecha; compases con baja confianza resaltados.
7. **Editor de corrección:** clic en una nota → cambiar altura (↑↓), duración (1–6), borrar, agregar; o tocarla en el teclado para reemplazarla.
8. Guardar en la biblioteca con título, autor y nivel.

## Explicación automática
Para cualquier partitura cargada:
- Tonalidad: "Está en Sol mayor: todos los Fa se tocan Fa♯."
- Compás y tempo: "3/4 — se cuenta 1 2 3, como un vals."
- Rango de notas y posición de mano sugerida.
- Acordes por compás (tonal.js `Chord.detect` sobre las notas de cada compás/tiempo).
- Símbolos encontrados con explicación al hacer clic (ligadura, staccato, matices, repeticiones).
- Digitación sugerida si no trae: algoritmo simple por posición de 5 dedos; cambio de posición cuando el salto excede la mano.
- Nivel de dificultad estimado (por rango, velocidad, acordes, alteraciones).

## Exportar
MusicXML, MIDI y PDF (impresión del render de OSMD).

## Avisos
"Las partituras que importas se guardan solo en tu computadora. Úsalas para tu práctica personal."

## Criterios de aceptación
- [ ] Un PDF exportado de MuseScore de 1 página: ≥ 95 % de notas correctas.
- [ ] Un escaneo limpio: ≥ 80 % y corregible en < 5 min.
