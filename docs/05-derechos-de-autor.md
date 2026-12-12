# 5. Fuentes y derechos de autor

> Orientación general, no asesoría legal.

Regla: la teoría y la música antigua son libres; los textos, ejercicios y ediciones modernas no, aunque el proyecto sea de costo bajo o mínimo. En México la protección dura la vida del autor + 100 años (Ley Federal del Derecho de Autor).

| Material | ¿Uso tal cual? | Cómo lo usamos |
|---|---|---|
| Conceptos de teoría | Sí | Palabras propias |
| Curso de Teoría, V. Cordantonopulos | No | Guía de orden; texto y ejemplos propios; pedir permiso y dar crédito |
| Curso para Piano, M. Aaron | No | Guía de orden y posiciones; no copiar piezas originales ni ilustraciones |
| Canciones populares dentro de Aaron (Martinillo, etc.) | Sí | Transcripción y arreglo propios |
| Música de Beyer Op. 101 | Sí (Beyer † 1863) | Transcribir desde edición antigua de dominio público (IMSLP) |
| Revisión Pozzoli / Ricordi (el PDF que tenemos) | No | No escanear ni copiar digitaciones, notas o textos |
| Bach, Mozart, Beethoven, Petzold… | Sí | Transcripciones propias o de IMSLP con licencia libre |
| Canciones comerciales modernas | No | Solo vía MP3 → piano o video a partitura, uso personal, nunca incluidas |
| Fragmentos del modo exposición (Beethoven, Pierpont † 1893, Grieg † 1907) | Sí | Arreglo propio; una canción moderna solo sale ahí si el usuario la tiene en Mis canciones, en su computadora |
| PDFs del usuario | Uso personal | Solo en su laptop |
| Muestras Salamander | Sí, con atribución | En el pie de página (no sale en una lección ni en una partitura abierta, que ocupan toda la ventana); también irá en la pantalla "Acerca de" cuando exista |
| Modelo de Basic Pitch (Spotify) | Sí, Apache-2.0 | Copia en `public/modelos/basic-pitch/` con su nota de origen |
| Librerías (OSMD, Tone.js, etc.) | Sí, según licencia | Archivo de licencias de terceros |

## Acciones
- [ ] Escribir a lapalanca.com pidiendo permiso y ofreciendo crédito.
- [ ] (Opcional) Escribir a la editorial de Michael Aaron.
- [ ] Descargar edición antigua de Beyer Op. 101 de IMSLP y verificar licencia.
- [ ] Pantalla de créditos y archivo `TERCEROS.md`.
- [x] Videos para probar el lector de Video a partitura (2026-11-11): 13 archivos con descarga directa, 1 de Wikimedia Commons (CC BY 3.0) y 12 de Internet Archive, más los 4 que bajó Fer. Se usan solo para medir en la computadora de desarrollo, están en `referencias/video/` (fuera del repositorio) y no se incluyen en la app ni se publican. La lista está en `modulos/13-video-a-partitura.md`.
- [x] Aviso de uso personal en Importar (tarjeta Tus partituras; desde el 2026-11-21, franja de Mis canciones) y en MP3 a piano (2026-10-31), y en Video a partitura (2026-11-05). El video se lee en la computadora del alumno y no se sube a ningún lado.

## Nota sobre AGPL
Audiveris es AGPL-3.0. El servidor lo usa sin modificarlo, como un programa aparte que se llama por línea de comandos, así que basta con indicar qué versión se usa y dónde está su código (el repositorio de Audiveris); el código de Data Piano no tiene que abrirse por eso. Si algún día se modifica Audiveris y se ofrece por internet, hay que publicar esas modificaciones. La licencia de Data Piano sigue pendiente (`12-preguntas-abiertas.md`).
