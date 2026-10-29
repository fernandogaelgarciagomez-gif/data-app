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
- **Producción:** modelo en Blender → glTF para la app (Three.js) y renders en PNG/WebM para estados simples. Versión 2D (SVG) como respaldo ligero.
- **Pendiente de diseño:** hoja de personaje con vistas frente, perfil y 3/4; paleta según `15-diseno-visual.md`.

## Narración
- Voz sintética masculina en español latinoamericano.
- Pre-generada con Piper TTS (open source, offline) y guardada como audio por paso; respaldo: `speechSynthesis` del navegador.
- Es la "voz de Bit". Subtítulos siempre visibles; botón para silenciar o repetir.
- El texto narrado es el mismo de la explicación (una sola fuente).
- **Estado (2026-10-29):** las lecciones ya narran con `speechSynthesis` (`src/audio/narration.ts`): voz en español de México, Estados Unidos o latinoamericano si el sistema la tiene, a 0.95 de velocidad, sin leer los asteriscos del formato. Botón "🔊 Escuchar" en cada explicación y "🔊 Voz de Bit" para apagarla (se guarda en los ajustes). Los audios de Piper siguen pendientes; no se descargó el programa ni las voces.
- **Bit 2D (2026-10-29):** `src/ui/Bit.tsx` dibuja el boceto con las mejoras por unidad y el estado "duerme" (visor apagado y zzz). Lo usan Inicio y Progreso.

## 3D
| Pieza | Herramienta | Prioridad |
|---|---|---|
| Videos cortos de manos (postura, posiciones, paso del pulgar, acordes) | Blender, render WebM de 5–15 s | P1 |
| Bit en 3D | Blender → glTF → React Three Fiber | P1 |
| Teclado 3D (vista alternativa) | React Three Fiber | P2 |
| Notas cayendo en 3D estilo cascada | React Three Fiber | P2 |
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
