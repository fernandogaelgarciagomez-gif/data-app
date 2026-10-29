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
   - Fácil: melodía (mano derecha) + nota fundamental del acorde en blancas (izquierda). Transpuesta a Do/Sol/Fa si la original es difícil.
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
