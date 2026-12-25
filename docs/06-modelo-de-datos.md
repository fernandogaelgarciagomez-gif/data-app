# 6. Modelo de datos

Lecciones = archivos del proyecto (JSON + MusicXML + Markdown). Datos del usuario = IndexedDB, por perfil. La copia en línea con Supabase está planeada pero todavía no existe (`modulos/12-cuentas.md`).

## Contenido
```
/public/contenido
  unidades.json
  /lecciones/u02-l01.json
  /partituras/u02-ej1.musicxml
  /partituras/oda-alegria-facil.musicxml
  /capsulas/guido-de-arezzo.md
```
Las imágenes no son archivos: el campo `imagen` de un paso (`"octava.svg"`) es el nombre de una imagen dibujada en `src/lessons/images/` (decisión del 2026-11-01).

### unidades.json
```json
[
  { "id": 2, "titulo": "Pentagrama y clave de Sol", "lecciones": ["u02-l01","u02-l02","u02-l03","u02-l04"], "icono": "pentagrama" },
  { "id": 11, "titulo": "Acordes para acompañar canciones", "lecciones": ["ua-l01","…","ua-l05"], "icono": "acorde", "extra": true, "despuesDe": 9 }
]
```
Una unidad con `"extra": true` es opcional: no bloquea la ruta principal, se abre al completar la unidad `despuesDe` y no cuenta para las mejoras de Bit ni para "Continuar". Sus lecciones llevan el prefijo `ua-` y se muestran como A.1, A.2…

### Lección
```json
{
  "id": "u02-l01",
  "unidad": 2,
  "titulo": "El pentagrama y la clave de Sol",
  "duracionMin": 12,
  "objetivos": ["Leer Do a Sol en clave de Sol"],
  "pasos": [
    { "tipo": "explicacion", "texto": "La música se escribe en el **pentagrama**…", "imagen": "pentagrama.svg" },
    { "tipo": "pruebalo", "instruccion": "Toca el Do central", "esperado": ["C4"] },
    { "tipo": "quiz", "pregunta": "¿Esta nota está en línea o espacio?", "opciones": ["Línea","Espacio"], "correcta": 0, "pentagrama": { "clave": "sol", "notas": ["E4/w"] } },
    { "tipo": "ejercicio", "partitura": "u02-ej1.musicxml", "tempo": 60, "modo": "espera", "manos": "der", "minimo": 80 },
    { "tipo": "ejercicio", "partitura": "u02-ej2.musicxml", "tempo": 70, "modo": "tiempo", "minimo": 80 },
    { "tipo": "cancion", "partitura": "oda-alegria-facil.musicxml", "tempo": 80, "modo": "tiempo" },
    { "tipo": "capsula", "markdown": "capsulas/guido-de-arezzo.md" }
  ],
  "ayudas": { "nombresNotas": true, "colores": true, "dedos": true },
  "desbloquea": "u02-l02"
}
```

Tipos adicionales: `oido` (`{ "modo": "intervalo", "opciones": ["2M","3M","5J","8J"], "rondas": 10, "aciertos": 8, "titulo": "…" }`; `aciertos` es opcional y vale el 80 % de las rondas; códigos `2m 2M 3m 3M 4J 5J 6M 8J`; la app toca el intervalo hacia arriba desde una nota de Do4 a Sol4), `lectura` (`{ "rango": ["C4","G4"], "clave": "sol", "aciertos": 10 }`), `ritmo` (`{ "partitura": "...", "tecla": "C4", "tempo": 60 }`).

### Campos de cada paso
| Tipo | Campos (`?` = opcional) |
|---|---|
| `explicacion` | `texto` (markdown, máx. 60 palabras; es también lo que se narra), `imagen?`, `video?` (la pantalla todavía no lo muestra), `metronomo?` (BPM: suena el clic mientras se muestra) |
| `pruebalo` | `instruccion` y **uno** de: `esperado` (notas en orden), `algunaDe` (basta tocar una), `todas` (todas las teclas con esos nombres, en cualquier orden), `acorde` (todas presionadas a la vez). Además: `rango?`, `fuerza?`, `pentagrama?`, `pista?` |
| `quiz` | `pregunta`, `opciones`, `correcta` (índice desde 0), `pentagrama?`. `imagen?` está en el formato, pero la pantalla todavía no la dibuja y ninguna lección la usa |
| `ejercicio`, `cancion` | `partitura`, `tempo`, `modo` (`espera` o `tiempo`), `manos?` (`der`, `izq`, `ambas`), `minimo?` (80 por defecto), `opcional?` (sale el botón Saltar paso y no cuenta para las estrellas de la lección) |
| `lectura` | `rango`, `clave` (`sol`, `fa` o `ninguna`), `aciertos`, `titulo?` |
| `ritmo` | `partitura`, `tecla`, `tempo`, `minimo?` |
| `capsula` | `markdown` |

Cualquier paso acepta `"repaso": true` para marcar que repasa lecciones anteriores.

### Cómo se escriben las notas
- Nombre en inglés con número de octava: `C4` = Do central = MIDI 60. Sostenido con `#`: `F#4`.
- Sin octava (`"C"`), vale cualquier octava. `"*"` = cualquier tecla.
- Bemol con `b` (`"Bb4"`). Los nombres se comparan por sonido: `"Bb"` y `"A#"` son la misma tecla (enarmonía).
- `pruebalo` con `acorde: ["C3", "C4"]`: hay que tener presionadas todas esas teclas al mismo tiempo (manos juntas, acordes).
- `todas` cubre el rango del teclado del perfil (61 u 88 teclas).
- `rango: ["A0","B2"]` limita qué teclas cuentan; sirve para "toca una tecla grave" en teclados de 61 y de 88.
- `fuerza`: `suave` = velocidad MIDI ≤ 55; `fuerte` = ≥ 85. Son valores iniciales: ajustarlos al probar (el PSR-E383 dio entre 30 y 124).
- `pentagrama`: `{ "clave": "sol" | "fa" | "ninguna", "notas": ["E4/w", "D5/w"] }`. La app lo dibuja con VexFlow. Después de la barra va la figura: `w` redonda, `h` blanca, `q` negra (por defecto), `8` corchea. `ninguna` dibuja el pentagrama sin clave, con las posiciones de la clave de Sol. Silencios con `r` (`"r/h"`). Las alteraciones se dibujan solo si están escritas: `F#4` sostenido, `Bb4` bemol, `Fn4` becuadro; un `F4` después de un `F#4` en el mismo compás se dibuja sin signo, como en una partitura real.
- `lectura` con `clave: "ninguna"`: muestra el nombre de la nota ("Re") en vez del pentagrama y acepta cualquier octava. Es el juego "encuentra la nota".
- En un `pruebalo` que espera `C4`, si el alumno toca otro Do, la app sospecha transposición del teclado (ver `modulos/01-midi.md`).

## IndexedDB (Dexie)
Base `data` (`src/progress/db.ts`), versión 2: la versión 1 creó las primeras cinco tablas y la 2 agregó `biblioteca`. Todas las tablas van por perfil.

| Tabla | Clave | Campos |
|---|---|---|
| perfiles | ++id | nombre, avatar, creado |
| progreso | [perfilId+leccionId] | completada, mejorPrecision, estrellas, intentos, fechaPrimera, fechaUltima |
| intentos | ++id (índices perfilId, [perfilId+partituraId]) | partituraId, leccionId?, fecha, bpm, modo, manos, completa, cancion, precision, estrellas, conteos{ok,tarde,error,omitida,extra}?, compases[]? (0–1 por compás), numeros[]? (el número de cada uno) y blancos[]? (dónde se quedó en blanco de memoria); los dos últimos y `compases` en modo espera, desde el 2026-12-24 |
| logros | [perfilId+logroId] | fecha |
| sesiones | [perfilId+fecha] | minutos (fecha local AAAA-MM-DD) |
| biblioteca (versión 2) | ++id (índice perfilId) | titulo, autor, origen (musicxml, midi, pdf, mp3, video, composicion), musicxml, tempo, fecha, editada? |

No se guarda el archivo original (PDF, MIDI o MP3): solo el MusicXML. La tabla `grabaciones` que se había planeado no hizo falta: lo que se graba en Componer se guarda en `biblioteca` con origen `composicion` (2026-10-31). El respaldo JSON del perfil incluye la biblioteca, con el número anterior de cada canción (`idAnterior`), el avance de Aprender paso a paso (`pasoAPaso`) con las fechas del Repaso del día (`repasos`, desde el 2026-12-24), las lecciones a medias (`lecciones`) y las favoritas (`favoritas`) desde el 2026-12-23 (`modulos/09-progreso.md`).

### localStorage
Los ajustes siguen en `localStorage` (si el navegador lo bloquea, duran solo la sesión) y son de la computadora, no del perfil. Las claves con `{perfil}` sí son de cada perfil y se borran con él:

| Clave | Contenido |
|---|---|
| `data.ajustes` | nomenclatura, teclas (61/88), etiquetas, salida de sonido, volumen, metrónomo `{bpm, meter, subdivision, volume, output, sound, pattern, trainer, silent, timerMin, pulseCheck, pulseGrid}`, exigencia (`level`), compases de conteo (`countInBars`), latencia calibrada (`latencyMs`), narración (`narration`), avance automático (`autoAdvance`), mini Bit (`miniBit`), tamaño de texto (`textScale`: 100, 115, 130 o 150), partitura en papel (`paperScore`), vista de la práctica (`practiceView`: `score` o `cascade`), movimiento (`motion`: `full` o `calm`), efectos (`effects`: `auto`, `full` o `light`) y sonidos de interfaz (`uiSounds`). Un campo que falta en lo guardado toma su valor por defecto |
| `data.perfil` | id del perfil activo |
| `data.midi.entrada` | último teclado MIDI elegido |
| `data.lectura.mejor.{clave}.{nivel}` | récord de Encuentra la nota en Ejercicios → Leer notas |
| `data:leccion-auto:{perfil}:{partitura}` | avance de la lección automática: paso actual, velocidad de la escalera y resultados; si los pasos cambian, se conservan los que siguen siendo iguales y se retoma en los mismos compases |
| `data:repaso:{perfil}:{partitura}` | Repaso del día: por parte (`1-4`), en qué plazo va (`paso`: 0, 1 o 2, para 1, 3 y 7 días) y desde qué día toca (`toca`, AAAA-MM-DD). Qué partes están superadas se lee de `data:leccion-auto` |
| `data:leccion:{perfil}:{lección}` | lección a medias: resultado de cada paso hecho y una firma de sus pasos; si el contenido cambia, no se usa. Se borra al terminarla |
| `data:favoritas:{perfil}` y `data:recientes:{perfil}` | ids de las canciones favoritas y de las últimas 4 abiertas (`mia-{número}` si es propia) |
| `data.exposicion` | registro anónimo del modo exposición: fecha, número de visitante, actividad y precisión |
| `data.exposicion.canciones` | qué canciones de Mis canciones salen en el modo exposición y qué compases |

`data.practica` (el mejor intento antes de IndexedDB) ya no se usa.

## API del servidor
| Método y ruta | Entrada | Salida |
|---|---|---|
| POST /omr | multipart: archivo, paginas | `{ tareaId }` |
| POST /separar *(planeado, con Demucs)* | multipart: audio | `{ tareaId }` |
| GET /estado/{tareaId} | — | `{ estado: "en_cola"|"procesando"|"listo"|"error", progreso: 0-100, mensaje? }` |
| GET /resultado/{tareaId} | — | OMR: JSON `{ musicxml, confianza: number[] }` (confianza por compás, 0–1). Separar: ZIP con WAVs |
| GET /salud | — | `{ ok, audiveris: "x.y", motor: "audiveris" \| "fake" }`; con Demucs se agrega su versión |

Límites: 20 MB y 10 páginas por archivo, 1 tarea pesada a la vez, borrar archivos tras 1 hora. Hoy existen `/salud`, `/omr`, `/estado` y `/resultado` (`servidor/README.md`).
