# Medir el lector de Video a partitura

Herramientas para saber qué tan bien lee `src/video/` un video de notas que caen. La explicación del lector y los resultados están en `docs/modulos/13-video-a-partitura.md`.

## Uso rápido

```bash
pnpm video:medir                  # todo: videos con notas conocidas y videos reales
pnpm video:medir clasico halo     # solo los videos cuyo nombre contiene esas palabras
```

Necesita Microsoft Edge instalado (lee MP4 con H.264; el Chromium de Playwright no). Otro navegador: `NAVEGADOR=chrome`.

## Carpeta de trabajo

`referencias/video/medicion/` (no se sube al repositorio; otra carpeta con la variable `TRABAJO`):

| Carpeta o archivo | Qué es |
|---|---|
| `videos/<id>.webm`, `manifiesto*.json` | Videos dibujados a partir de notas conocidas y sus notas exactas. Los crea `generar.cjs` |
| `reales/` | Videos de verdad (MP4 o WebM), sin notas de referencia. Se copian aquí a mano |
| `cuadros/<id>/` | Los cuadros de cada video como PNG. Se guardan una vez; pesan varios GB y se pueden borrar |
| `lecturas/<id>.json`, `.txt` | Las notas que leyó el lector y su resumen |

## Archivos

| Archivo | Para qué |
|---|---|
| `medir.mjs` | Hace todo: guarda cuadros, lee, califica e imprime las tablas |
| `generar.cjs`, `verdad.cjs` | Dibuja los videos de prueba (VP8) desde las partituras del proyecto y desde piezas densas con semilla. `node scripts/video/generar.cjs` crea el primer conjunto; `SET=2` a `SET=7`, los demás |
| `volcar.cjs` | Saca los cuadros de un video igual que la app (480 px de ancho, 41 de muestra y 20 por segundo) |
| `leer.mts` | Corre `readFrames` (el mismo código de la app) sobre los cuadros guardados. Con `--capturas 300,700` guarda cuadros con lo leído dibujado encima |
| `calificar.mts` | Compara nota por nota contra las notas exactas: precisión, recuperación, F1, duración, mano, tempo y compás |
| `png.mts`, `ts-hooks.mjs`, `tonejs-midi-shim.mjs` | Apoyo: leer PNG sin dependencias e importar los `.ts` del proyecto desde Node |

## Qué significa cada medida

- **Con notas conocidas.** Nota correcta: misma tecla e inicio a ±50 ms, una a una, permitiendo corregir la octava de todo el video. F1 combina las notas que sobran y las que faltan.
- **Videos reales.** No hay partitura de referencia. *Cobertura*: de los bloques que se ven caer, qué parte explica alguna nota (baja = faltan notas, o hay humo y partículas que no son notas). *Precisión*: de lo que predicen las notas, qué parte se ve (baja = sobran notas). Compara contra los bloques que encontró el mismo lector, así que es un techo: hay que revisar además las capturas.

## Revisar un video a ojo

```bash
node scripts/video/volcar.cjs mi-video.mp4 referencias/video/medicion/cuadros/mi-video
node --import ./scripts/video/ts-hooks.mjs scripts/video/leer.mts referencias/video/medicion/cuadros/mi-video --capturas 300,700,1100
```

En las capturas (`cap-00300.png`…): el recuadro blanco es la zona de caída, el magenta el teclado, las rayas cian los bloques que vio el lector en ese cuadro, y los recuadros amarillos (mano derecha) y rojos (izquierda) son donde deberían verse los bloques según las notas leídas. Si los recuadros caen sobre los bloques del video, la lectura es buena.

## Antes de cambiar el lector

Corre `pnpm video:medir` antes y después, y compara. Un cambio que arregla un video real puede romper otro estilo: en noviembre de 2026, aceptar colores apagados en todos los videos hizo que las chispas pasaran por notas, y solo se vio en los conjuntos con partículas.
