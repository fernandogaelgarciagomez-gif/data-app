# 9. Riesgos

| Riesgo | Probabilidad | Impacto | Plan B |
|---|---|---|---|
| Probar y revisar las 45 lecciones toma más de lo previsto | Media | Alto | El borrador de todas ya existe (2026-10-31); Fer las prueba con el guion y el maestro revisa por unidad; si no da tiempo, presentar 8 unidades |
| PDFs escaneados se leen mal | Alta | Medio | Editor de corrección; el servidor corrige el dedo 3 leído como tresillo y marca el compás (2026-11-05, falta medirlo con Audiveris real); demo con PDF limpio |
| MP3 a piano da resultados pobres | Alta | Medio | Demucs; presentarlo como experimental; canción preparada para la demo |
| Latencia teclado–sonido | Media | Alto | Timestamps MIDI, reloj de Tone.js, calibración |
| Sin internet en el concurso | Media | Alto | PWA (hecha: abrir la app con internet antes y revisar Ajustes → Sin internet) + `docker compose up` con la app y el servidor (construido y probado el 2026-11-02 en la laptop anterior; en la actual falta instalar Docker y construir las imágenes) |
| Laptop sin recursos para Audiveris/Demucs | Media | Medio | Procesar antes y llevar resultados; servidor en la nube como respaldo |
| Fer es principiante: errores pedagógicos | Media | Medio | Revisión de un maestro de música |
| Problemas de derechos de autor | Baja | Alto | Solo dominio público y material propio |
| Fallo del teclado o cable el día de la demo | Baja | Alto | Cable OTG/USB de repuesto; modo con teclado de PC; video de respaldo |
| Tiempo compartido con escuela, trabajo y otros proyectos | Alta | Alto | Recortes predefinidos en el plan |
