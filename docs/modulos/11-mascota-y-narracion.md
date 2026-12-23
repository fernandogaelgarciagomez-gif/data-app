# Módulo 11 · Bit, narración y 3D

## Bit, el oso guía
- **Personaje original** de Data. No se basa en ningún oso existente (el Dropout Bear de Kanye West es un personaje protegido).
- **Concepto:** oso androide aprendiz; aprende música contigo y "se actualiza" cuando subes de nivel.
- **Diseño base:**
  - Cuerpo redondeado de placas gris grafito con uniones visibles.
  - Visor horizontal en lugar de ojos, que muestra expresiones con líneas de luz cian.
  - Una antena corta con una luz que cambia de color según el estado (cian normal, verde éxito, ámbar ánimo).
  - Insignia en el pecho con el símbolo ♯.
  - Audífonos integrados a los costados de la cabeza.
- **Evolución (gamificación):** cada unidad completada desbloquea una mejora visual de Bit: nuevas luces, placas de color, chaqueta, estela holográfica. La "versión 10" de Bit aparece al terminar la ruta.
- **Personalidad:** curioso, paciente, con humor ligero; nunca regaña. Frases cortas.
- **Estados y animaciones:**
| Estado | Cuándo | Animación |
|---|---|---|
| Saludo | Abrir la app | Levanta la mano, visor sonríe |
| Explica | Paso de explicación | Señala la pantalla, antena parpadea |
| Escucha | Mientras tocas | Mueve la cabeza al pulso |
| Celebra | 3 estrellas o logro | Salto, visor con estrellas |
| Ánimo | Menos de 60 % | Pulgar arriba, "otra vez, despacio" |
| Duerme | 3+ días sin practicar | Visor apagado, "zzz" |
- **Producción:** el plan era un modelo en Blender → glTF. Se hizo con figuras de three.js en el código (decisión del 2026-10-31, ver abajo); la versión 2D queda de respaldo ligero.
- **Pendiente de diseño:** hoja de personaje con vistas frente, perfil y 3/4; paleta según `15-diseno-visual.md`.

## Narración
- Voz sintética masculina en español latinoamericano.
- Pre-generada con Piper TTS (open source, offline) y guardada como audio por paso; respaldo: `speechSynthesis` del navegador.
- Es la "voz de Bit". Subtítulos siempre visibles; botón para silenciar o repetir.
- El texto narrado es el mismo de la explicación (una sola fuente).
- **Estado (2026-10-29):** las lecciones ya narran con `speechSynthesis` (`src/audio/narration.ts`): voz en español de México, Estados Unidos o latinoamericano si el sistema la tiene, a 0.95 de velocidad, sin leer los asteriscos del formato. Botón "🔊 Escuchar" en cada explicación y "🔊 Voz de Bit" para apagarla (se guarda en los ajustes). Los audios de Piper siguen pendientes; no se descargó el programa ni las voces.
- **Voz sin internet (2026-12-12):** en la exposición Bit se quedó callado sin conexión. El fallo no se pudo repetir después, pero el código tenía dos huecos que lo explican: tomaba la primera voz en español de la lista, sin fijarse si vivía en internet, y no esperaba a que el navegador terminara de cargar las voces. Ahora `rankVoices` pone primero las instaladas en la computadora (Raúl y Sabina, de México, en Windows), solo usa las de internet si hay conexión y no queda otra, y prueba hasta tres si una no arranca en 2.5 s. Si ninguna habla, Ajustes lo dice en lugar de quedarse en silencio. En **Ajustes → Práctica y Bit → Probar la voz** se oye y dice cuál es y si funciona sin internet. *En la laptop de Fer, Brave, Chrome y Edge tienen las cinco voces de Windows en español, instaladas; Raúl suena en los tres. Falta oírla con el wifi apagado en el ensayo.*
- **Bit 2D (2026-10-29):** `src/ui/Bit.tsx` dibuja el boceto con las mejoras por unidad y el estado "duerme" (visor apagado y zzz). Ahora es el respaldo del 3D.
- **Bit 3D (2026-10-31):** `src/ui/Bit3D.tsx` lo muestra en Inicio y Progreso. Está armado con figuras de three.js en el código (`src/ui/bit3d/scene.ts`), sin modelo de Blender: cuerpo de placas, orejas de oso, hocico, visor curvo con ojos de luz cian, audífonos, antena e insignia ♯.
- **Cuándo se arma (2026-12-23):** después del contenido y solo si está a la vista; mientras tanto se ve el Bit plano. Los materiales se preparan aparte (`compileAsync`) para no congelar la página.
  - Tiene las 10 mejoras (`src/ui/bit3d/parts.ts`), también la 9 (teclado flotante de una octava que se ilumina con lo que tocas) y la 10 (aro de luz rosa y placas con borde rosa).
  - Animaciones: flota y respira, mira hacia el puntero, parpadea, saluda al abrir la pantalla y al hacerle clic, asiente con cada nota que tocas (y laten sus luces), y celebra con dos saltos, los brazos arriba, ojos felices (desde la Unidad 2) y la antena verde.
  - Dormido: cabeza abajo, visor apagado y zzz; una nota lo despierta y celebra.
  - three.js se descarga aparte (141 KB comprimido) y solo se dibuja cuando Bit se ve en pantalla. Mientras carga, o si el navegador no tiene WebGL, se ve el Bit 2D. Con "reducir movimiento" en el sistema, o con Ajustes → Pantalla → Movimiento → Tranquilo, no flota ni se balancea.
  - Pendiente: hoja de personaje y modelo final en Blender si se quiere más detalle.
- **Bit en toda la app (2026-10-31).** Regla: grande antes y después de tocar; chico mientras tocas, para no tapar la partitura ni el teclado.
  | Dónde | Cómo aparece | Qué hace |
  |---|---|---|
  | Explicaciones de las lecciones | Grande, a la izquierda del texto | **Explica:** mientras habla su voz, mueve la boca, parpadea la antena y señala el texto |
  | Resultados de partituras y pasos con partitura | Junto al resultado | **Celebra** con 3 estrellas, **Ánimo** (brazo arriba, cabeza de lado, antena ámbar) con menos de 60 %, saluda en los demás casos |
  | Fin de lección | Grande, arriba | Lo mismo; si completaste una unidad, **estrena la mejora**: da una vuelta, a media vuelta aparece la mejora, un anillo de luz se expande y celebra |
  | Pruébalo, preguntas, lectura y oído | Mini Bit (cabeza y hombros) en la esquina de la tarjeta | **Escucha:** antena y ojos verdes al acertar, ámbar al fallar (ladea la cabeza; nunca regaña) |
  | Partituras (espera y tiempo) | Mini Bit al final de la barra de controles | Igual: asiente con cada nota y reacciona a cada acierto o error |
  | Tocar libre | Bit completo y chico junto al título | Baila: un saltito por nota y un brazo arriba, alternando |
  | Metrónomo | No aparece | Esa pestaña ya tiene luces de pulso |
  - Las pantallas avisan con `bitReact()` (`src/ui/bit3d/reactions.ts`) y cada Bit en pantalla reacciona; la voz avisa cuándo habla (`src/audio/narration.ts`).
  - Aunque Bit todavía no tenga la antena con luz (Unidad 1), la antena y los ojos se prenden un momento para avisar si acertaste.
  - Mini Bit (`src/ui/MiniBit.tsx`): 64–80 px, dibujado a 30 cuadros por segundo como todo Bit (15 con Efectos → Ligeros). En pantallas de menos de 640 px no se carga: antes solo se ocultaba y three.js se descargaba y dibujaba igual. Un clic lo esconde y deja la luz de su antena para volver a mostrarlo; también en **Ajustes → Bit**, junto con la voz de Bit.
  - La calificación usa la hora de cada mensaje MIDI, así que dibujar a Bit no cambia los resultados.

## 3D
| Pieza | Herramienta | Prioridad |
|---|---|---|
| Videos cortos de manos (postura, posiciones, paso del pulgar, acordes) | Blender, render WebM de 5–15 s | P1 |
| Bit en 3D | three.js en el código, sin React Three Fiber (**hecho**, 2026-10-31) | P1 |
| Teclado 3D (vista alternativa) | three.js | P2 |
| Notas cayendo en 3D estilo cascada | Hecha en 2D (2026-11-02, `03-practica.md`); en 3D sigue pendiente, con three.js | P2 |
Los videos se renderizan una vez y se sirven como archivos.

### Lista de videos de manos
1. Postura al sentarse y altura de la banca.
2. Mano curva y números de dedos.
3. Posición de Do (derecha e izquierda).
4. Legato vs. staccato.
5. Posición de Sol.
6. Paso del pulgar en la escala.
7. Notas dobles.
8. Tríadas de Do, Fa y Sol.
9. Patrones de acompañamiento (bajo, octavas, arpegio).
