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
- Acordes por compás (detector propio sobre las notas de cada compás; ver "Estado").
- Símbolos encontrados con explicación al hacer clic (ligadura, staccato, matices, repeticiones).
- Digitación sugerida si no trae: algoritmo simple por posición de 5 dedos; cambio de posición cuando el salto excede la mano.
- Nivel de dificultad estimado (por rango, velocidad, acordes, alteraciones).

## Exportar
MusicXML, MIDI y PDF (impresión del render de OSMD).

## Avisos
"Las partituras que importas se guardan solo en tu computadora. Úsalas para tu práctica personal."

## Estado (5 de noviembre de 2026)
- **Importar (hecho):** desde el 2026-11-21, apartado **Mis canciones** (Canciones → Mis canciones, antes la tarjeta "Tus partituras" al principio de Partituras): botón + Agregar canción o soltar el archivo en cualquier parte del apartado; tarjetas por canción con origen, fecha, tempo y mejor resultado, buscador y filtros por origen (`../07-pantallas.md`, "Mis canciones"). MusicXML (.musicxml, .xml) se guarda tal cual; .mxl se descomprime en el navegador sin librerías (`DecompressionStream`); MIDI se lee con `@tonejs/midi`, se ignora la batería, se cuantiza a semicorcheas, se separa en manos por el Do central (de Do4 hacia arriba, derecha) y se escribe como MusicXML. Se guarda en IndexedDB (tabla `biblioteca`, por perfil) y se abre en `/partituras/mias/:id` con la misma práctica que las incluidas. Probado en el navegador con un MIDI hecho a mano y con un MusicXML del contenido.
- **Explicación automática (hecha):** botón **ℹ Explicación** en cualquier partitura, incluida o importada: tonalidad y notas alteradas, compás y cómo se cuenta, tempo con su palabra italiana, rango de cada mano y si cabe en cinco dedos, acorde probable por compás en cifrado americano, símbolos que aparecen (ligaduras, staccato, acentos, calderón, matices, repeticiones, digitación) y dificultad de 1 a 5. El detector de acordes es propio (mayor, menor, disminuido, aumentado y séptimas), no tonal.js.
- **Editor de corrección (hecho):** `/partituras/mias/:id/editar`, desde "✎ Corregir". En la vista **Partitura** se elige el compás y la nota (por mano) y se cambia: ↑ ↓ un semitono (Mayús = octava), duración (teclas 1–5), "Tocar para reemplazar" (la nota o el acorde que toques en el teclado), agregar después, agregar en un compás vacío, pasar a la otra mano y borrar (Supr). Alargar una nota llega hasta la que sigue (ver "Corregir en notas que caen"). También se cambian el título y el tempo. Al guardar, la partitura se reescribe solo con notas y ritmos.
- **Corregir en notas que caen (2026-12-27, pedido de Fer):** la vista **Notas que caen** del editor, para cualquier canción propia; Video a partitura tiene además el botón **Guardar y corregir en notas que caen**. Arrastrar una nota a los lados la cambia, y arriba o abajo la mueve en el tiempo (un arrastre hace una sola de las dos cosas); su orilla de arriba la alarga; tocar un hueco agrega una nota, en la mano que ande más cerca. En un acorde se corrige una sola nota. Con el teclado de la computadora: ← → la nota, ↑ ↓ el tiempo. Una nota fuera del teclado del alumno se muestra en uno de 88 teclas.
- **En las dos vistas (2026-12-27):** **Escuchar** desde donde se está viendo, **Deshacer** y **Rehacer** (Ctrl + Z, Ctrl + Y).
- **Las manos ya no se desfasan (2026-12-27):** alargar o agregar una nota recorría todas las siguientes de esa mano, pero no las de la otra. Ahora una nota se alarga hasta la que sigue, y agregar sin hueco parte la nota en dos. Los encimados se recortan y los huecos se escriben como silencios.
- **Ayudas al corregir (2026-12-27):** reglas en `assist.ts`, sin internet. Ninguna cambia nada sin que el alumno lo acepte.
  - **Pasajes iguales:** al corregir un compás de una mano que salía igual en otros (mismas notas en los mismos tiempos, tres o más), ofrece el mismo cambio en todos. Un pasaje transportado no cuenta como igual.
  - **Notas dudosas**, marcadas en ámbar: la que hace distinto un compás que se repite (una nota cambiada, movida, de más o de menos), una alteración fuera de la tonalidad que sale una sola vez y no es paso cromático, y una nota de semicorchea suelta cuando casi no hay. Cada una trae su arreglo, si se sabe cuál es, y **Así está bien** la quita de la lista mientras el editor siga abierto.
  - En las 72 partituras del contenido, que están bien escritas, marca 5 o menos en total (lo revisa una prueba). **Falta medir cuántos errores de verdad encuentra en videos reales.**
- **Límite:** cada mano lleva una sola voz, así que dos notas encimadas de la misma mano no pueden durar distinto.
- **PDF (cliente hecho, servidor aparte):** si `VITE_SERVIDOR_URL` está configurada, la tarjeta acepta PDF y abre `/partituras/importar-pdf`: elegir páginas (máximo 10), enviar al servidor, ver el progreso y pasar a la **revisión**, que es el mismo editor con el PDF a la izquierda y los compases de baja confianza (menos de 0.7) marcados en ámbar.
- **Servidor (código hecho, sin desplegar):** carpeta `servidor/` con FastAPI: `/salud`, `/omr`, `/estado`, `/resultado`, cola de un trabajo a la vez, límite de 20 MB y 10 páginas, borrado a la hora. Llama a Audiveris en modo batch y saca el MusicXML del .mxl. La confianza por compás se estima: un compás cuya duración no cuadra vale 0.4. Tiene un motor de prueba (`OMR_ENGINE=fake`) y 8 pruebas con pytest. El flujo completo (PDF → servidor de prueba → revisión con el compás dudoso en ámbar) se probó en el navegador, y el 2026-11-02 con Audiveris real en Docker: 100 % en alturas y 92.9 % en altura y figura con 4 PDFs de LilyPond (`10-pruebas.md`). El dedo 3 de la digitación se lee como tresillo, y la confianza por compás no siempre lo marca. No lee texto (título, tempo, letra), porque Audiveris no encuentra idiomas de OCR. Falta subirlo a Hugging Face.
- **Tresillos falsos (2026-11-05):** Audiveris lee a veces el dedo 3 de la digitación como tresillo, y la voz se queda corta. El servidor revisa cada voz de cada compás: si se queda corta y quitar uno o varios de sus tresillos la deja exacta, los quita y baja la confianza del compás a 0.6, para que el editor lo marque. Un tresillo de verdad deja la voz completa y no se toca. Código: `servidor/app/tuplets.py` (7 pruebas). Falta volver a medir con Audiveris real.
- **Perfil al abrir (corregido el 2026-11-03):** importar, listar y abrir una partitura propia, y el respaldo de progreso, esperan a que cargue el perfil activo (`activeProfile`). Antes fallaban si llegaban primero.
- **Código:** `src/import/` (`model.ts` modelo editable y escritor de MusicXML, `midi.ts`, `mxl.ts`, `explain.ts`, `edit.ts`, `assist.ts`, `library.ts`, `omr.ts`), `src/screens/editor/` y `src/screens/library/MySongs.tsx`. Pruebas: `src/import/*.test.ts` y `e2e/editor.spec.ts`.
- **Exportar (hecho, 2026-10-31):** botón ⇩ Exportar en las canciones de Mis canciones: MusicXML, MIDI y PDF (detalle en `08-herramientas.md`).
- **MusicXML que escribe la app (2026-11-07):** 12 divisiones por negra (antes 4), así caben los tresillos: se escriben con `time-modification` 3:2 y su corchete, cada tresillo dentro de su tiempo. Sin armadura, un pasaje con Si♭, Mi♭ y La♭ (y sin Fa♯) se nombra con bemoles; un Sol♯ suelto sigue con sostenido. El redondeo de lo importado conserva los tresillos (va al cuarto o al tercio de tiempo más cercano).
- **Pendiente:** fotos (recorte y enderezado), digitación sugerida y probar el OMR con PDFs de MuseScore y escaneados.

## Criterios de aceptación
- [ ] Un PDF exportado de MuseScore de 1 página: ≥ 95 % de notas correctas.
- [ ] Un escaneo limpio: ≥ 80 % y corregible en < 5 min.
