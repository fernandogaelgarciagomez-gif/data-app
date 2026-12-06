# 1. Visión

## Resumen
Una app web de costo bajo o mínimo, en español, que enseña piano desde cero usando un teclado real conectado por USB. Detecta cada tecla, la dibuja en la partitura y califica si fue la nota correcta y a tiempo. La fuerza se califica en los pasos Pruébalo de las lecciones (todavía no dentro de una partitura).

## Problema
- Aprender piano solo es difícil: un libro no te dice si tocaste bien.
- Las clases particulares cuestan y no hay maestros en todas las comunidades.
- Las apps conocidas (Simply Piano, Flowkey, Synthesia, Skoove) son de pago, mayormente en inglés y se enfocan en canciones, no en teoría.
- Mucha gente tiene un teclado en casa (como el Yamaha PSR-E383) y no lo aprovecha.

## Usuarios
| Usuario | Necesidad | Cómo lo atiende la app |
|---|---|---|
| Principiante absoluto con teclado | Aprender desde cero sin maestro | Ruta de lecciones guiada y corrección en vivo |
| Estudiante que ya toma clases | Practicar en casa con retroalimentación | Modo práctica, loop, velocidad, manos separadas |
| Músico con sus propias partituras | Practicar piezas que no vienen en la app | Importar PDF, MusicXML y MIDI |
| Persona que quiere tocar "su" canción | Versión piano de una canción | MP3 a piano |
| Escuela o casa de cultura | Enseñar sin presupuesto | Costo bajo o mínimo, offline, en español; modo maestro (fase 2) |

**Público:** principiantes en general, sin edad mínima. Las lecciones asumen que el alumno **no sabe ni dónde está el Do central** y no lee pentagrama.

**Usuario cero:** Fer, principiante (ubica el Do central, no lee pentagrama), con Yamaha PSR-E383, practica 30–60 min al día. Cada lección se prueba primero con él.

**Tono:** amigable, de "tú". Guía: Bit, oso androide original (ver `modulos/11-mascota-y-narracion.md`).

## Diferenciadores
1. Corrección en tiempo real con el teclado (nota y tiempo; la fuerza, en los pasos Pruébalo).
2. Teoría y práctica unidas: cada concepto se toca en el momento.
3. Acepta material propio: PDF, MusicXML, MIDI, MP3.
4. Costo bajo o mínimo, sin anuncios, en español, funciona sin internet.
5. Código abierto, cuando se elija la licencia y se publique el repositorio (hoy es privado; ver `12-preguntas-abiertas.md`).

## Frase para el concurso
"Data Piano: un maestro de piano de costo bajo o mínimo que escucha lo que tocas."

## Objetivos medibles del prototipo
- [ ] Un principiante completa la Unidad 1 sin ayuda externa en menos de 30 minutos.
- [ ] La calificación coincide con la de un maestro en al menos 9 de 10 intentos de prueba.
- [ ] Latencia percibida teclado → pantalla menor a 50 ms.
- [ ] Un PDF digital limpio de 1 página se importa y queda practicable en menos de 2 minutos.

## Nombre
**Data Piano** desde el 2026-11-14 (antes, Data). En el logotipo se escribe **DATA PIANO**; en Inicio, DATA en grande y PIANO debajo. Idea: la app convierte lo que tocas en datos (notas, tiempos, fuerza) y los vuelve música y aprendizaje.
Nota: "Data" sola es una palabra muy común; por eso el nombre del proyecto, acordado con el asesor, es Data Piano (`14-decisiones.md`), también en el título del informe: "Data Piano: aplicación web para aprender piano desde cero con un teclado MIDI". **[PENDIENTE: dominio]**.

## Guía
**Bit**, oso androide original (ver `modulos/11-mascota-y-narracion.md`).

## Estilo
Sci-fi oscuro, inspirado en la estética de ciencia ficción (ver `15-diseno-visual.md`).
