# Documentos del concurso

Programas para volver a generar los manuales y el guion de la bitácora. Necesitan Python 3.11, matplotlib para las gráficas de la bitácora (`pip install matplotlib`) y, para el índice, Word.

Regla del proyecto: cada vez que se trabaja en él se actualizan la documentación, la bitácora, los manuales y el informe (`docs/17-entorno-de-desarrollo.md`, "Al volver a trabajar en el proyecto").

| Archivo | Qué hace |
|---|---|
| `manual_gen.py` | Arma un .docx a partir de una lista de bloques (títulos, párrafos, pasos, tablas, imágenes), con los estilos del informe |
| `manuales.py` | El texto de los dos manuales. Genera `manuales/Manual_de_usuario_Data.docx` y `manuales/Manual_de_instalacion_Data.docx` |
| `bitacora.py` | El guion de la bitácora: las entradas por fecha van escritas aquí; los anexos (lecciones, partituras, cambios de Git, tareas, decisiones, pruebas y pendientes) se leen del proyecto. Genera `bitacora/Guion_bitacora_Data.docx`. Las entradas van en primera persona y cada sesión lleva una sola hora fija (la del cambio en Git, o la hora en que empezó si no dejó cambio) |
| `bitacora_40.py` | Guion de unas 40 hojas a mano (unas 4,000 palabras): casi todo el guion largo sin repeticiones, un día por página, con gráficas y anexos para pegar (números, 45 lecciones, 72 partituras, pruebas). Genera `bitacora/Guion_bitacora_40hojas_Data.docx` |
| `evidencias.py` y `evidencias_pdf.mjs` | Hojas de evidencias para recortar y pegar en la bitácora (libro florete, forma francesa): capturas de la app de la versión de cada día (reconstruida con Git), gráficas, tablas y textos, en el orden del guion. Generan `bitacora/evidencias/evidencias.html` y `bitacora/Evidencias_para_pegar_Data_Piano.pdf` |
| `graficas_bitacora.py` | Dibuja las gráficas y los diagramas de la bitácora en `bitacora/graficas/` (línea de tiempo, arquitectura, pruebas, cambios por día, etc.). Lo llama `bitacora.py` |
| `indice.ps1` | Abre un .docx en Word, actualiza el índice, dice cuántas páginas tiene y lo guarda |
| `capturas.spec.ts.txt` | Prueba temporal de Playwright que toma las capturas de `manuales/capturas/` |
| `capturas_celular.mjs` | Toma las capturas 20 (Efectos) y 21 (en un celular) del manual de usuario, con la app ya compilada |

## Manuales

Desde la raíz del proyecto, con Word cerrado:

```bash
python -X utf8 scripts/concurso/manuales.py scripts/concurso Proyecto_final_Data.docx manuales manuales/capturas
```

```bash
powershell -ExecutionPolicy Bypass -File scripts/concurso/indice.ps1 -doc "$PWD/manuales/Manual_de_usuario_Data.docx"
```

```bash
powershell -ExecutionPolicy Bypass -File scripts/concurso/indice.ps1 -doc "$PWD/manuales/Manual_de_instalacion_Data.docx"
```

Si cambió una pantalla, primero se vuelven a tomar las capturas: copia `capturas.spec.ts.txt` como `e2e/_capturas.spec.ts`, corre `pnpm exec playwright test e2e/_capturas.spec.ts --project=app` y borra la copia para que no cuente como prueba de interfaz.

Si cambió lo que hace la app (una pestaña, un botón, un mensaje), se corrige el texto en `manuales.py`. Los mensajes que van entre comillas deben ser los mismos que muestra la app.

## Guion de la bitácora

1. Agrega al final de las entradas de `bitacora.py` un `relato(titulo, hora, párrafos, evidencia)` por cada sesión de trabajo nueva, contada como diario en primera persona, con una sola hora fija (nunca un intervalo), lo que se hizo, las decisiones, los problemas y la evidencia. Solo lo que conste en Git, en `docs/14-decisiones.md` o en la documentación.
2. Genera el documento:

```bash
python -X utf8 scripts/concurso/bitacora.py scripts/concurso Proyecto_final_Data.docx bitacora/Guion_bitacora_Data.docx .
```

```bash
powershell -ExecutionPolicy Bypass -File scripts/concurso/indice.ps1 -doc "$PWD/bitacora/Guion_bitacora_Data.docx"
```

Versión de unas 40 hojas, la que se pasa al libro:

```bash
python -X utf8 scripts/concurso/bitacora_40.py scripts/concurso Proyecto_final_Data.docx bitacora/Guion_bitacora_40hojas_Data.docx bitacora/graficas
```

El guion no es la bitácora: la bitácora del concurso se escribe a mano en el libro de actas, el mismo día de cada actividad, y la firma el asesor.

## Evidencias para pegar

```bash
python -X utf8 scripts/concurso/evidencias.py
```

```bash
node scripts/concurso/evidencias_pdf.mjs
```

Las capturas de `bitacora/evidencias/` se tomaron el 2026-12-05 de la versión de cada día (un worktree de Git en el commit de cada entrada, con Playwright a 1366 × 768). Las fotos reales (teclado, prueba, boceto de Bit, FOREG, stand) no se generan: van en la última hoja como lista.

## Cartel

Está aparte, en `cartel/`: se edita `cartel/cartel.html` y se genera con `node cartel/generar.mjs`.

## Informe

`Proyecto_final_Data.docx` se edita directamente. Debe quedar entre 16 y 27 cuartillas; `indice.ps1` dice cuántas páginas tiene.
