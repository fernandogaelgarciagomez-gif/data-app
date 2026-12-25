# Módulo 7 · MP3 a versión piano

Función experimental: genera un arreglo aproximado para práctica personal.

## Pasos
1. Subir MP3/WAV/M4A (máx. 6 min, 20 MB).
2. Elegir: "La canción tiene voz" / "Es instrumental" / "Es piano solo".
3. **Separación (opcional, servidor):** Demucs `htdemucs` → voz, bajo, batería, otros.
4. **Transcripción (navegador):** Basic Pitch sobre la pista de voz (melodía) y sobre "otros" (armonía).
5. **Limpieza:**
   - Detectar tempo y compás (análisis de pulsos sobre la batería o la mezcla).
   - Cuantizar a corcheas (o semicorcheas en nivel completo).
   - Quitar notas < 80 ms y notas de baja confianza.
   - Melodía monofónica: en cada momento, quedarse con la nota más aguda de la voz.
   - Unir repeticiones de la misma nota separadas por < 30 ms.
6. **Tonalidad:** algoritmo de perfiles (Krumhansl) sobre todas las notas.
7. **Acordes:** por tiempo o compás, cromagrama de "otros" + bajo → acorde más probable dentro de la tonalidad.
8. **Arreglo en tres niveles:**
   - Básico: melodía (mano derecha) + nota fundamental del acorde en blancas (izquierda). Transpuesta a Do/Sol/Fa si la original es difícil.
   - Medio: melodía + acordes en bloque en la izquierda.
   - Completo: melodía + acompañamiento en arpegio o bajo Alberti.
9. Rango: mano derecha Do4–Sol5, izquierda Do3–Si3 (ajusta por octavas).
10. Abrir como partitura editable y practicable.

## Límites a comunicar
- Funciona mejor con canciones de voz clara y pocos instrumentos.
- No es una partitura oficial; puede tener errores.
- Uso personal; no se comparten los arreglos.

## Sin servidor
Si el servidor no está disponible: se transcribe la mezcla completa directamente (peor calidad) y se avisa.

## Estado (31 de octubre de 2026)
- **Hecho, en el navegador:** Canciones → MP3 a piano (`/partituras?vista=mp3`; antes Herramientas). Se sube un MP3, WAV, M4A u OGG (máx. 20 MB y 6 min), se pasa a mono a 22 050 Hz y Basic Pitch lo escucha con TensorFlow.js, que se descarga solo al convertir. El modelo va copiado en `public/modelos/basic-pitch/`. Desde el 2026-12-23 la primera conversión necesita internet; después los dos quedan guardados, y también se pueden guardar antes con **Ajustes → Sin internet → Guardar MP3 a piano** (`src/mp3/basicPitch.ts`, `prepareMp3` en `src/pwa/offline.ts`).
- **Arreglo** (`src/mp3/arrange.ts`, 17 pruebas con las del modo exacto): limpia notas de menos de 80 ms o débiles y une repeticiones; tempo por autocorrelación de los ataques (60–180 BPM) y compás de 3/4 o 4/4; tonalidad con perfiles de Krumhansl y opción de llevarla a Do, Sol o Fa (o La, Mi o Re menor); melodía con la nota más aguda de cada momento, sin encimarse y con los huecos cortos llenados; un acorde de la tonalidad por compás (dos en el nivel completo). Niveles: básico (fundamental en la izquierda), medio (acordes en bloque) y completo (bajo Alberti). Piano solo conserva todas las notas en dos manos; desde el 2026-11-07, una nota que termina un poco antes que la siguiente de su mano se alarga hasta ella (si el hueco es menor que la rejilla o que la décima parte de la nota), y el final de cada nota se redondea aparte para que caiga en la rejilla. Video a partitura usa este mismo arreglo en modo exacto: tempo con decimales, compás, tresillos y manos por color (`13-video-a-partitura.md`). El tempo se puede corregir a mano y el arreglo cambia sin volver a escuchar el audio.
- Se guarda en Mis canciones (origen `mp3`) con el **nombre de la pieza** que escribe el alumno (desde el 2026-11-07; se sugiere el del archivo, salvo los nombres de cámara, WhatsApp o descarga, y si se deja vacío queda "Mi canción") y se practica y corrige como cualquier importada.
- **Probado** con un audio generado en el navegador (Do, Sol, La menor y Fa a 100 BPM): salieron 100 BPM, 4/4, Do mayor y los acordes exactos.
- **Pendiente:** separación de voz con Demucs (necesita el servidor desplegado; mientras tanto se avisa que se escucha la mezcla completa), probar con canciones reales y con el PSR-E383.
