// Genera las partituras MusicXML de las lecciones y su índice.
// Uso: node gen-musicxml.mjs <carpeta-salida>
// Los fragmentos del modo exposición van aparte, en src/expo/songs: no son parte de las lecciones ni de la Biblioteca.
//
// Formato de cada nota (separadas por espacios, "|" separa compases y solo sirve para leer):
//   [{MATIZ}][(]NOTA[/FIGURA][@DEDO][~][>][!][)]
//   NOTA    C4, F#4, Bb3, Fn4 (becuadro) o r (silencio); notas dobles con "+": C4+E4/h
//   FIGURA  w redonda, h blanca, q negra (por defecto), 8 corchea; con "." lleva puntillo (h.)
//   @DEDO   digitación explícita (si no, se usa la posición de Do de cada mano)
//   ~       ligadura de valor con la nota siguiente
//   >       acento
//   !       staccato (nota corta)
//   {MATIZ} matiz antes de la nota: {pp} {p} {mp} {mf} {f} {ff}, o {cresc} y {dim} (texto)
//   ( )     inicio y fin de ligadura de expresión
//
// Opciones de cada partitura: compas [4, 4], clave 'fa', dedos (digitación de la posición), posicion 'sol'
// (si no, la de Do), armadura (número de sostenidos; negativo = bemoles) y repetir [desde, hasta] (barras de repetición).
// Las notas se escriben siempre
// con su altura real (F#4 en Sol mayor); la armadura solo decide qué alteraciones se dibujan.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
mkdirSync(out, { recursive: true });

const FIGURAS = { w: [4, 'whole'], h: [2, 'half'], q: [1, 'quarter'], 8: [0.5, 'eighth'] };
// Posición de Do: mano derecha Do4–Sol4 con los dedos 1–5; mano izquierda Do3–Sol3 con los dedos 5–1.
const DEDOS_DERECHA = { C4: 1, D4: 2, E4: 3, F4: 4, 'F#4': 4, G4: 5 };
const DEDOS_IZQUIERDA = { C3: 5, D3: 4, E3: 3, F3: 2, G3: 1 };
// Posición de Sol: mano derecha Sol4–Re5; mano izquierda Sol2–Re3.
const DEDOS_DERECHA_SOL = { G4: 1, A4: 2, B4: 3, C5: 4, D5: 5 };
const DEDOS_IZQUIERDA_SOL = { G2: 5, A2: 4, B2: 3, C3: 2, D3: 1 };
// Orden en que aparecen los sostenidos y los bemoles en la armadura
const ORDEN_SOSTENIDOS = 'FCGDAEB';
const ORDEN_BEMOLES = 'BEADGCF';
const alteracionDeArmadura = (step, armadura) =>
  armadura > 0 && ORDEN_SOSTENIDOS.indexOf(step) < armadura ? 1 : armadura < 0 && ORDEN_BEMOLES.indexOf(step) < -armadura ? -1 : 0;
const ALTERACION = { '#': [1, 'sharp'], b: [-1, 'flat'], n: [0, 'natural'] };

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function leerNotas(texto, titulo) {
  return texto.replace(/\|/g, ' ').trim().split(/\s+/).map((token) => {
    const m = /^(?:\{(pp|p|mp|mf|f|ff|cresc|dim)\})?(\()?(r|[A-G][#bn]?\d(?:\+[A-G][#bn]?\d)*)(?:\/(w|h|q|8)(\.)?)?(?:@(\d))?(~)?(>)?(!)?(\))?$/.exec(token);
    if (!m) throw new Error(`${titulo}: nota inválida "${token}"`);
    const [, matiz, abre, notas, fig = 'q', punto, dedo, liga, acento, staccato, cierra] = m;
    const [base, tipo] = FIGURAS[fig];
    const altura = (texto) => {
      const partes = /^([A-G])([#bn]?)(\d)$/.exec(texto);
      return { nota: `${partes[1]}${partes[2] === 'n' ? '' : partes[2]}${partes[3]}`, step: partes[1], alter: partes[2] || '', octave: partes[3] };
    };
    const [nota, ...juntas] = notas.split('+');
    const nombre = nota === 'r' ? null : altura(nota);
    return {
      nota: nombre?.nota ?? null,
      step: nombre?.step, alter: nombre?.alter ?? '', octave: nombre?.octave,
      // Las demás notas de una nota doble suenan al mismo tiempo (<chord/> en MusicXML)
      acorde: juntas.map(altura),
      dur: punto ? base * 1.5 : base, tipo, punto: Boolean(punto),
      dedo: dedo ? Number(dedo) : undefined, liga: Boolean(liga), acento: Boolean(acento), staccato: Boolean(staccato), matiz,
      abreLigadura: Boolean(abre), cierraLigadura: Boolean(cierra),
    };
  });
}

function enCompases(notas, tiemposPorCompas, titulo) {
  const compases = [];
  let actual = [], suma = 0;
  for (const n of notas) {
    actual.push(n); suma += n.dur;
    if (suma > tiemposPorCompas + 1e-9) throw new Error(`${titulo}: el compás ${compases.length + 1} se pasa de ${tiemposPorCompas} tiempos`);
    if (Math.abs(suma - tiemposPorCompas) < 1e-9) { compases.push(actual); actual = []; suma = 0; }
  }
  if (actual.length) throw new Error(`${titulo}: el último compás está incompleto`);
  return compases;
}

function notaXml(n, { divisiones, voz, pentagrama, mapaDedos, ligadoAntes, mostrarAlteracion }) {
  const duracion = n.dur * divisiones;
  const dedo = n.nota ? (n.dedo ?? mapaDedos?.[n.nota]) : undefined;
  const lineas = [];
  // El matiz va antes de la nota, como indicación debajo del pentagrama
  if (n.matiz && !n.esAcorde) {
    const tipoMatiz = n.matiz === 'cresc' || n.matiz === 'dim' ? `<words>${n.matiz}.</words>` : `<dynamics><${n.matiz}/></dynamics>`;
    lineas.push(`      <direction placement="below"><direction-type>${tipoMatiz}</direction-type>${pentagrama ? `<staff>${pentagrama}</staff>` : ''}</direction>`);
  }
  lineas.push('      <note>');
  if (n.esAcorde) lineas.push('        <chord/>');
  if (n.nota) {
    const alter = n.alter && n.alter !== 'n' ? `<alter>${ALTERACION[n.alter][0]}</alter>` : '';
    lineas.push(`        <pitch><step>${n.step}</step>${alter}<octave>${n.octave}</octave></pitch>`);
  } else {
    lineas.push('        <rest/>');
  }
  lineas.push(`        <duration>${duracion}</duration>`);
  if (ligadoAntes) lineas.push('        <tie type="stop"/>');
  if (n.liga) lineas.push('        <tie type="start"/>');
  lineas.push(`        <voice>${voz}</voice>`, `        <type>${n.tipo}</type>`);
  if (n.punto) lineas.push('        <dot/>');
  if (mostrarAlteracion) lineas.push(`        <accidental>${mostrarAlteracion}</accidental>`);
  if (pentagrama) lineas.push(`        <staff>${pentagrama}</staff>`);

  const notaciones = [];
  if (ligadoAntes) notaciones.push('<tied type="stop"/>');
  if (n.liga) notaciones.push('<tied type="start"/>');
  if (n.abreLigadura) notaciones.push('<slur type="start" number="1"/>');
  if (n.cierraLigadura) notaciones.push('<slur type="stop" number="1"/>');
  if (n.acento || n.staccato) notaciones.push(`<articulations>${n.acento ? '<accent/>' : ''}${n.staccato ? '<staccato/>' : ''}</articulations>`);
  if (dedo) notaciones.push(`<technical><fingering>${dedo}</fingering></technical>`);
  if (notaciones.length) lineas.push(`        <notations>${notaciones.join('')}</notations>`);
  lineas.push('      </note>');
  return lineas.join('\n');
}

function score(def) {
  const { titulo, compositor, arreglo, derechos, tempo, dedos, compas = [4, 4], posicion = 'do', armadura = 0, repetir } = def;
  const [beats, beatType] = compas;
  const tiemposPorCompas = beats * (4 / beatType);

  // Un pentagrama (clave de Sol o de Fa) o gran pentagrama con las dos manos.
  const manos = def.notas
    ? [{ notas: def.notas, clave: def.clave === 'fa' ? 'fa' : 'sol', voz: 1, pentagrama: null }]
    : [
        { notas: def.derecha, clave: 'sol', voz: 1, pentagrama: 1 },
        { notas: def.izquierda, clave: 'fa', voz: 5, pentagrama: 2 },
      ];
  for (const mano of manos) {
    mano.compases = enCompases(leerNotas(mano.notas, titulo), tiemposPorCompas, titulo);
    const [izquierda, derecha] = posicion === 'sol' ? [DEDOS_IZQUIERDA_SOL, DEDOS_DERECHA_SOL] : [DEDOS_IZQUIERDA, DEDOS_DERECHA];
    mano.mapaDedos = dedos ? (mano.clave === 'fa' ? izquierda : derecha) : null;
  }
  const totalCompases = manos[0].compases.length;
  if (manos.some((mano) => mano.compases.length !== totalCompases)) throw new Error(`${titulo}: las dos manos no tienen los mismos compases`);

  const todas = manos.flatMap((mano) => mano.compases.flat());
  const divisiones = todas.some((n) => !Number.isInteger(n.dur)) ? 2 : 1;
  const dosManos = manos.length === 2;
  const clefXml = (clave, numero) =>
    `        <clef${numero ? ` number="${numero}"` : ''}><sign>${clave === 'fa' ? 'F' : 'G'}</sign><line>${clave === 'fa' ? 4 : 2}</line></clef>`;

  const ligadas = new Map(); // mano → la nota anterior tenía ligadura de valor
  const xmlCompases = Array.from({ length: totalCompases }, (_, i) => {
    const partes = [`    <measure number="${i + 1}">`];
    if (i === 0) {
      partes.push(
        '      <attributes>',
        `        <divisions>${divisiones}</divisions>`,
        `        <key><fifths>${armadura}</fifths></key>`,
        `        <time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time>`,
        ...(dosManos ? ['        <staves>2</staves>', clefXml('sol', 1), clefXml('fa', 2)] : [clefXml(manos[0].clave)]),
        '      </attributes>',
        '      <direction placement="above">',
        `        <direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${tempo}</per-minute></metronome></direction-type>`,
        `        <sound tempo="${tempo}"/>`,
        '      </direction>',
      );
    }
    if (repetir && i + 1 === repetir[0]) partes.push('      <barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward"/></barline>');
    manos.forEach((mano, m) => {
      if (m > 0) partes.push(`      <backup><duration>${tiemposPorCompas * divisiones}</duration></backup>`);
      // Una alteración dura hasta la línea divisoria: solo se escribe cuando cambia dentro del compás.
      const vigentes = new Map();
      const conAcordes = mano.compases[i].flatMap((n) => [
        n,
        ...(n.acorde ?? []).map((altura) => ({ ...n, ...altura, esAcorde: true, dedo: undefined, liga: false, acento: false, staccato: false, abreLigadura: false, cierraLigadura: false })),
      ]);
      for (const n of conAcordes) {
        let mostrarAlteracion = null;
        if (n.nota) {
          const clave = `${n.step}${n.octave}`;
          const valor = n.alter && n.alter !== 'n' ? ALTERACION[n.alter][0] : 0;
          if (n.alter === 'n' || valor !== (vigentes.get(clave) ?? alteracionDeArmadura(n.step, armadura))) {
            mostrarAlteracion = valor === 1 ? 'sharp' : valor === -1 ? 'flat' : 'natural';
          }
          vigentes.set(clave, valor);
        }
        partes.push(notaXml(n, { divisiones, voz: mano.voz, pentagrama: mano.pentagrama, mapaDedos: mano.mapaDedos, ligadoAntes: !n.esAcorde && ligadas.get(m), mostrarAlteracion }));
        if (!n.esAcorde) ligadas.set(m, n.liga);
      }
    });
    if (repetir && i + 1 === repetir[1]) partes.push('      <barline location="right"><bar-style>light-heavy</bar-style><repeat direction="backward"/></barline>');
    else if (i === totalCompases - 1) partes.push('      <barline location="right"><bar-style>light-heavy</bar-style></barline>');
    partes.push('    </measure>');
    return partes.join('\n');
  });

  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>${esc(titulo)}</work-title></work>
  <identification>
    <creator type="composer">${esc(compositor)}</creator>
${arreglo ? `    <creator type="arranger">${esc(arreglo)}</creator>\n` : ''}    <rights>${esc(derechos)}</rights>
    <encoding><software>Data</software><encoding-date>2026-10-28</encoding-date></encoding>
  </identification>
  <part-list>
    <score-part id="P1"><part-name>Piano</part-name></score-part>
  </part-list>
  <part id="P1">
${xmlCompases.join('\n')}
  </part>
</score-partwise>
`;
}

const PROPIA = 'Ejercicio original de Data.';
const DOMINIO_PUBLICO = 'Obra de dominio público. Arreglo simplificado original de Data.';
const TRADICIONAL = 'Melodía tradicional de dominio público. Arreglo original de Data.';

const partituras = {
  // ---------- Unidad 2 ----------
  'u02-l02-escalera': { titulo: 'Escalera de Do a Sol', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    notas: 'C4/w D4/w E4/w F4/w G4/w F4/w E4/w D4/w C4/w' },
  'u02-l03-negras': { titulo: 'Negras', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4 C4 C4 C4 C4 C4 C4 C4' },
  'u02-l03-blancas': { titulo: 'Blancas', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4/h C4/h C4/h C4/h' },
  'u02-l03-redondas': { titulo: 'Redondas', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4/w C4/w' },
  'u02-l03-ritmo-1': { titulo: 'Ritmo 1', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4/w | C4/h C4/h | C4/h C4/h | C4/w' },
  'u02-l03-ritmo-2': { titulo: 'Ritmo 2', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4 C4 C4/h | C4/h C4 C4 | C4 C4 C4 C4 | C4/w' },
  'u02-l04-melodia-1': { titulo: 'Subir y bajar', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    notas: 'C4 D4 E4 F4 | G4/h E4/h | F4 E4 D4 E4 | C4/w' },
  'u02-l04-melodia-2': { titulo: 'Paseo', compositor: 'Data', derechos: PROPIA, tempo: 66, dedos: true,
    notas: 'E4 E4 D4 C4 | D4/h G4/h | E4 F4 G4 E4 | D4/h C4/h | E4 D4 C4 D4 | E4/h G4/h | F4 E4 D4 E4 | C4/w' },
  'oda-alegria-facil': { titulo: 'Oda a la alegría (fragmento)', compositor: 'Ludwig van Beethoven', arreglo: 'Data',
    derechos: DOMINIO_PUBLICO, tempo: 72, dedos: true,
    notas: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4 D4 D4/h | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4 C4 C4/h' },

  // ---------- Unidad 3 ----------
  'u03-l01-escalera-fa': { titulo: 'Escalera en clave de Fa', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, clave: 'fa',
    notas: 'C3/w D3/w E3/w F3/w G3/w F3/w E3/w D3/w C3/w' },
  'u03-l02-izquierda-1': { titulo: 'Subir y bajar con la izquierda', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, clave: 'fa',
    notas: 'C3 D3 E3 F3 | G3/h E3/h | F3 E3 D3 E3 | C3/w' },
  'u03-l02-izquierda-2': { titulo: 'Paseo grave', compositor: 'Data', derechos: PROPIA, tempo: 66, dedos: true, clave: 'fa',
    notas: 'G3 F3 E3 D3 | C3/h E3/h | D3 E3 F3 D3 | E3/h G3/h | G3 F3 E3 F3 | D3/h E3/h | D3 E3 D3 E3 | C3/w' },
  'u03-l03-silencios-1': { titulo: 'Silencios 1', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4 r C4 r | C4/h r/h | C4 C4 C4 r | C4/w' },
  'u03-l03-silencios-2': { titulo: 'Silencios 2', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'r C4 r C4 | r/h C4/h | C4 r C4 C4 | C4/h r/h' },
  'u03-l03-pregunta-respuesta': { titulo: 'Pregunta y respuesta', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    notas: 'C4 D4 E4 r | E4 D4 C4 r | E4 F4 G4/h | G4 F4 E4 r | D4 E4 C4/h' },
  'u03-l04-ritmo-tres': { titulo: 'Ritmo en tres', compositor: 'Data', derechos: PROPIA, tempo: 60, compas: [3, 4],
    notas: 'C4 C4 C4 | C4/h C4 | C4/h. | C4 C4 C4 | C4 C4/h | C4/h.' },
  'u03-l04-mi-primer-vals': { titulo: 'Mi primer vals', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, compas: [3, 4],
    notas: 'C4 D4 E4 | F4/h. | E4 D4 C4 | D4/h. | E4 F4 G4 | E4/h. | D4 E4 D4 | C4/h.' },
  'vals-de-bit': { titulo: 'El vals de Bit', compositor: 'Data', derechos: PROPIA, tempo: 72, dedos: true, compas: [3, 4],
    derecha: 'E4 F4 G4 | E4/h. | r/h. | r/h. | G4 F4 E4 | D4/h. | r/h. | C4/h.',
    izquierda: 'r/h. | r/h. | C3 D3 E3 | G3/h. | r/h. | r/h. | G3 F3 E3 | C3/h.' },

  // ---------- Unidad 4 ----------
  'u04-l01-legato': { titulo: 'Escalera ligada', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    notas: '(C4 D4 E4 F4 | G4/w) | (G4 F4 E4 D4 | C4/w)' },
  'u04-l01-legato-izq': { titulo: 'Escalera ligada con la izquierda', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, clave: 'fa',
    notas: '(C3 D3 E3 F3 | G3/w) | (G3 F3 E3 D3 | C3/w)' },
  'u04-l02-ligaduras': { titulo: 'Ritmo con ligaduras', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4/h C4/h~ | C4/h C4 C4 | C4/w~ | C4/w' },
  'u04-l02-melodia-ligada': { titulo: 'Notas largas', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    notas: 'C4 D4 E4/h~ | E4 D4 C4/h | E4 F4 G4/h~ | G4/w' },
  'u04-l03-acentos': { titulo: 'Acentos en cuatro', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4> C4 C4 C4 | C4> C4 C4 C4 | C4/h> C4/h | C4/w>' },
  'u04-l03-acentos-tres': { titulo: 'Acentos en tres', compositor: 'Data', derechos: PROPIA, tempo: 60, compas: [3, 4],
    notas: 'C4> C4 C4 | C4> C4 C4 | C4/h> C4 | C4/h.>' },
  'u04-l04-paralelo': { titulo: 'Movimiento paralelo', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    derecha: 'C4 D4 E4 F4 | G4/w | G4 F4 E4 D4 | C4/w',
    izquierda: 'C3 D3 E3 F3 | G3/w | G3 F3 E3 D3 | C3/w' },
  'u04-l04-contrario': { titulo: 'Movimiento contrario', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    derecha: 'C4 D4 E4 F4 | G4/w | G4 F4 E4 D4 | C4/w',
    izquierda: 'G3 F3 E3 D3 | C3/w | C3 D3 E3 F3 | G3/w' },
  'u04-l04-dos-manos': { titulo: 'Dos manos, una canción', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    derecha: 'E4 F4 G4 E4 | D4/h C4/h | E4 F4 G4 E4 | D4 E4 C4/h',
    izquierda: 'C3/w | G3/w | C3/w | G3/h C3/h' },
  martinillo: { titulo: 'Martinillo', compositor: 'Tradicional', arreglo: 'Data', derechos: TRADICIONAL, tempo: 80, dedos: true,
    derecha: 'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4/h | E4 F4 G4/h | G4@4 A4@5 G4@4 F4@3 | E4/h@2 C4/h@1 | G4@4 A4@5 G4@4 F4@3 | E4/h@2 C4/h@1 | r/w | r/w',
    izquierda: 'C3/w | C3/w | C3/w | C3/w | C3/w | C3/w | C3/w | C3/w | C3 G2 C3/h | C3 G2 C3/h' },

  // ---------- Unidad 5 ----------
  'u05-tres-teclas-negras': { titulo: 'Tres teclas negras', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'F#4@2 G#4@3 A#4/h@4 | A#4@4 G#4@3 F#4/h@2 | F#4 A#4 G#4 F#4 | G#4/w | F#4 G#4 A#4/h | A#4/h G#4/h | A#4 G#4 G#4 F#4 | F#4/w' },
  'u05-l03-alteraciones': { titulo: 'Sostenido y becuadro', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    notas: 'C4 D4 E4 F#4 | G4/w | G4 F#4 Fn4 E4 | D4/h C4/h' },
  'u05-l04-do-mayor': { titulo: 'Escala de Do mayor a dos manos', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4@5 D4@4 E4@3 F4@2 | G4@1 A4@2 B4@3 C5@4 | C5@4 B4@3 A4@2 G4@1 | F4@2 E4@3 D4@4 C4@5' },
  'u05-l04-re-mayor': { titulo: 'Escala de Re mayor a dos manos', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'D4@5 E4@4 F#4@3 G4@2 | A4@1 B4@2 C#5@3 D5@4 | D5@4 C#5@3 B4@2 A4@1 | G4@2 F#4@3 E4@4 D4@5' },
  'para-elisa-inicio': { titulo: 'Para Elisa (inicio)', compositor: 'Ludwig van Beethoven', arreglo: 'Data', derechos: DOMINIO_PUBLICO, tempo: 66,
    notas: 'E4@5 D#4@4 E4@5 D#4@4 | E4@5 B3@2 D4@4 C4@3 | A3/w@1 | E4@5 D#4@4 E4@5 D#4@4 | E4@5 B3@2 D4@4 C4@3 | A3/w@1' },

  // ---------- Unidad 6 ----------
  'u06-l01-escalera-sol': { titulo: 'Escalera en la posición de Sol', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, posicion: 'sol',
    notas: 'G4/w A4/w B4/w C5/w D5/w C5/w B4/w A4/w G4/w' },
  'u06-l01-escalera-sol-izq': { titulo: 'Escalera de Sol con la izquierda', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, posicion: 'sol', clave: 'fa',
    notas: 'G2/w A2/w B2/w C3/w D3/w C3/w B2/w A2/w G2/w' },
  'u06-l01-melodia-sol': { titulo: 'Paseo en Sol', compositor: 'Data', derechos: PROPIA, tempo: 66, dedos: true, posicion: 'sol',
    notas: 'G4 B4 A4 C5 | B4/h D5/h | C5 A4 B4 G4 | A4/h G4/h' },
  'u06-l02-paso-pulgar': { titulo: 'El paso del pulgar', compositor: 'Data', derechos: PROPIA, tempo: 60, armadura: 1,
    notas: 'G4@1 A4@2 B4@3 C5@1 | D5/w@2 | D5@2 C5@1 B4@3 A4@2 | G4/w@1' },
  'u06-l02-escala-sol': { titulo: 'Escala de Sol mayor', compositor: 'Data', derechos: PROPIA, tempo: 60, armadura: 1,
    notas: 'G4@1 A4@2 B4@3 C5@1 | D5@2 E5@3 F#5@4 G5@5 | G5@5 F#5@4 E5@3 D5@2 | C5@1 B4@3 A4@2 G4@1' },
  'u06-l03-subir-y-bajar-sol': { titulo: 'Subir y bajar, en Sol', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, posicion: 'sol', armadura: 1,
    notas: 'G4 A4 B4 C5 | D5/h B4/h | C5 B4 A4 B4 | G4/w' },
  'u06-l03-oda-en-sol': { titulo: 'Oda a la alegría en Sol', compositor: 'Ludwig van Beethoven', arreglo: 'Data', derechos: DOMINIO_PUBLICO, tempo: 72, dedos: true, posicion: 'sol', armadura: 1,
    notas: 'B4 B4 C5 D5 | D5 C5 B4 A4 | G4 G4 A4 B4 | B4 A4 A4/h | B4 B4 C5 D5 | D5 C5 B4 A4 | G4 G4 A4 B4 | A4 G4 G4/h' },
  'u06-l04-repaso': { titulo: 'Repaso a dos manos', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true, posicion: 'sol', armadura: 1,
    derecha: '(G4 A4 B4 C5 | D5/h B4/h) | (C5 B4 A4 B4 | G4/w) | D5> C5 B4 A4 | B4/h A4/h~ | A4/h (B4 A4 | G4/w)',
    izquierda: 'G2/w | G2/h D3/h | C3/h D3/h | G2/w | B2/w | C3/h D3/h | C3/h D3/h | G2/w' },
  'minueto-en-sol': { titulo: 'Minueto en Sol', compositor: 'Christian Petzold', arreglo: 'Data', derechos: DOMINIO_PUBLICO, tempo: 72, compas: [3, 4], dedos: true, posicion: 'sol', armadura: 1,
    notas: 'D5 G4 B4 | D5 G4 G4 | E5@3 C5@1 E5@3 | G5@5 G4@1 G4 | C5 D5 B4 | B4 C5 A4 | F#4@1 G4@2 B4@4 | A4/h.@3 | D5 G4 B4 | D5 G4 G4 | E5@3 C5@1 E5@3 | G5@5 G4@1 G4 | C5 D5 B4 | B4 C5 A4 | A4 B4 G4 | G4/h.' },
};

// ---------- Unidad 7 ----------
Object.assign(partituras, {
  'u07-l01-corcheas': { titulo: 'Corcheas', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4 C4 C4/8 C4/8 C4 | C4/8 C4/8 C4/8 C4/8 C4/h | C4/8 C4/8 C4 C4/8 C4/8 C4 | C4/8 C4/8 C4/8 C4/8 C4/8 C4/8 C4' },
  'u07-l01-melodia-corcheas': { titulo: 'Escalera rápida', compositor: 'Data', derechos: PROPIA, tempo: 66, dedos: true,
    notas: 'C4/8 D4/8 E4/8 F4/8 G4/h | G4/8 F4/8 E4/8 D4/8 C4/h | E4 E4/8 F4/8 G4 E4 | D4/8 E4/8 D4/8 C4/8 C4/h' },
  'u07-l02-puntillo': { titulo: 'Negra con puntillo', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4/q. C4/8 C4/h | C4/q. C4/8 C4 C4 | C4 C4/q. C4/8 C4 | C4/w' },
  'u07-l02-melodia-puntillo': { titulo: 'Paso con puntillo', compositor: 'Data', derechos: PROPIA, tempo: 66, dedos: true,
    notas: 'C4/q. D4/8 E4 C4 | E4/q. F4/8 G4/h | G4/q. F4/8 E4 D4 | C4/w' },
  'u07-l04-sincopa': { titulo: 'Síncopa', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4/8 C4 C4/8 C4/h | C4/8 C4 C4/8 C4 C4 | C4/8 C4 C4/8 C4/8 C4 C4/8 | C4/w' },
  'son-de-bit': { titulo: 'El son de Bit', compositor: 'Data', derechos: PROPIA, tempo: 80, dedos: true,
    derecha: 'C4/8 E4 G4/8 G4/h | G4/8 F4 E4/8 D4/h | E4/8 F4 G4/8 E4 C4 | D4/8 D4 E4/8 D4/h | C4/8 E4 G4/8 G4/h | G4/8 F4 E4/8 D4/h | F4/8 E4 D4/8 E4 D4 | C4/w',
    izquierda: 'C3/w | G3/w | C3/w | G3/w | C3/w | G3/w | F3/h G3/h | C3/w' },

  // ---------- Unidad 8 ----------
  'u08-l02-notas-dobles': { titulo: 'Notas dobles con la derecha', compositor: 'Data', derechos: PROPIA, tempo: 60, dedos: true,
    notas: 'C4+E4/h D4+F4/h | E4+G4/h C4+E4/h | C4+D4 C4+E4 C4+F4 C4+G4 | C4+G4/w' },
  'u08-l03-notas-dobles-izq': { titulo: 'Notas dobles con la izquierda', compositor: 'Data', derechos: PROPIA, tempo: 60, clave: 'fa',
    notas: 'C3+E3/h@5 D3+F3/h@4 | E3+G3/h@3 C3+G3/h@5 | C3+A3/h@5 C3+B3/h@5 | C2+C3/w@5' },
  'vals-de-las-terceras': { titulo: 'Vals de las terceras', compositor: 'Data', derechos: PROPIA, tempo: 72, dedos: true, compas: [3, 4],
    notas: 'C4+E4 D4+F4 E4+G4 | E4+G4/h D4+F4 | C4+E4 D4+F4 E4+G4 | D4+F4/h. | E4+G4 D4+F4 C4+E4 | D4+F4/h E4+G4 | D4+F4 C4+G4 D4+F4 | C4+E4/h.' },
});

// ---------- Unidades 9 y 10 ----------
Object.assign(partituras, {
  'u09-l01-triadas': { titulo: 'Tres tríadas', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4+E4+G4/w | F4+A4+C5/w | G4+B4+D5/w | C4+E4+G4/w' },
  'u09-l02-mayor-menor': { titulo: 'Mayor y menor', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4+E4+G4/h C4+Eb4+G4/h | F4+A4+C5/h F4+Ab4+C5/h | G4+B4+D5/h G4+Bb4+D5/h | C4+E4+G4/w' },
  'u09-l03-cifrado': { titulo: 'C, Am, F, G', compositor: 'Data', derechos: PROPIA, tempo: 60,
    notas: 'C4+E4+G4/w | A3+C4+E4/w | F3+A3+C4/w | G3+B3+D4/w | C4+E4+G4/w' },
  'tres-acordes': { titulo: 'Tres acordes', compositor: 'Data', derechos: PROPIA, tempo: 72, dedos: true,
    derecha: 'E4 G4 E4 C4 | D4 E4 C4/h | F4 A4@5 G4 F4 | D4/h G4/h | E4 G4 E4 G4 | A4@5 G4 F4 A4@5 | G4 F4 D4 B3@1 | C4/w',
    izquierda: 'C3+E3+G3/w | C3+E3+G3/w | C3+F3+A3/w | B2+D3+G3/w | C3+E3+G3/w | C3+F3+A3/w | B2+D3+G3/w | C3+E3+G3/w' },
  'progresion-canon': { titulo: 'Progresión del Canon en Re', compositor: 'Johann Pachelbel', arreglo: 'Data', derechos: DOMINIO_PUBLICO, tempo: 60,
    derecha: 'C4+E4+G4/w | B3+D4+G4/w | C4+E4+A4/w | B3+E4+G4/w | C4+F4+A4/w | C4+E4+G4/w | C4+F4+A4/w | B3+D4+G4/w',
    izquierda: 'C3/w | G2/w | A2/w | E2/w | F2/w | C3/w | F2/w | G2/w' },

  'u10-l01-seis-octavos': { titulo: 'Seis octavos', compositor: 'Data', derechos: PROPIA, tempo: 90, compas: [6, 8],
    notas: 'C4/8 C4/8 C4/8 C4/8 C4/8 C4/8 | C4/q. C4/q. | C4 C4/8 C4 C4/8 | C4/h.' },
  'barcarola-de-bit': { titulo: 'Barcarola de Bit', compositor: 'Data', derechos: PROPIA, tempo: 90, compas: [6, 8], dedos: true,
    derecha: 'E4 F4/8 G4 E4/8 | D4/q. C4/q. | E4 F4/8 G4 A4/8@5 | G4/h. | G4 F4/8 E4 D4/8 | E4/q. C4/q. | D4 E4/8 D4 B3/8@1 | C4/h.',
    izquierda: 'C3/h. | G3/h. | C3/h. | E3/h. | G3/h. | C3/h. | G3/h. | C3/h.' },
  'u10-l02-staccato': { titulo: 'Corto y ligado', compositor: 'Data', derechos: PROPIA, tempo: 72, dedos: true,
    notas: 'C4! D4! E4! F4! | G4/h G4/h | (G4 F4 E4 D4) | C4/w' },
  'u10-l03-dinamica': { titulo: 'Suave y fuerte', compositor: 'Data', derechos: PROPIA, tempo: 72, dedos: true,
    notas: '{p}C4 E4 G4 E4 | C4/w | {f}C4 E4 G4 E4 | C4/w | {cresc}C4 D4 E4 F4 | {f}G4/w | {dim}G4 F4 E4 D4 | {p}C4/w' },
  'u10-l04-repeticion': { titulo: 'Otra vez', compositor: 'Data', derechos: PROPIA, tempo: 72, dedos: true, repetir: [1, 4],
    notas: 'C4 D4 E4 F4 | G4/h E4/h | F4 E4 D4 E4 | C4/w | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 D4 E4 D4 | C4/w' },
  'despedida-de-bit': { titulo: 'La despedida de Bit', compositor: 'Data', derechos: PROPIA, tempo: 80, dedos: true, repetir: [1, 4],
    derecha: '{mf}E4 G4! G4! E4 | F4 A4@5! A4@5! F4 | E4 D4 C4 D4 | E4/h D4/h | {f}G4 F4 E4 G4 | {dim}F4 E4 D4 F4 | {p}E4 D4 G4 B3@1 | C4/w',
    izquierda: 'C3/w | F3/w | C3/w | G3/w | C3/w | F3/w | G3/w | C3/w' },

  // Unidad extra · Acordes para acompañar canciones (prefijo ua-). Las progresiones no tienen dueño; todo es original.
  'ua-l01-cuatro-acordes': { titulo: 'Los cuatro acordes del pop', compositor: 'Data', derechos: PROPIA, tempo: 60, clave: 'fa',
    notas: 'C3+E3+G3/w | B2+D3+G3/w | C3+E3+A3/w | C3+F3+A3/w | C3+E3+G3/w | B2+D3+G3/w | C3+E3+A3/w | C3+F3+A3/w' },
  'ua-l02-progresion-menor': { titulo: 'Progresión menor', compositor: 'Data', derechos: PROPIA, tempo: 66, clave: 'fa',
    notas: 'A2+C3+E3/w | A2+C3+F3/w | G2+C3+E3/w | G2+B2+D3/w | A2+C3+E3/w | A2+C3+F3/w | G2+C3+E3/w | G2+B2+D3/w' },
  'ua-l03-bajo-fundamental': { titulo: 'Bajo en blancas', compositor: 'Data', derechos: PROPIA, tempo: 60, clave: 'fa',
    notas: 'C3/h C3/h | G2/h G2/h | A2/h A2/h | F2/h F2/h | C3/h C3/h | G2/h G2/h | A2/h A2/h | F2/h F2/h' },
  'ua-l03-octavas': { titulo: 'Bajo en octavas', compositor: 'Data', derechos: PROPIA, tempo: 60, clave: 'fa',
    notas: 'C2+C3/h C2+C3/h | G2+G3/h G2+G3/h | A2+A3/h A2+A3/h | F2+F3/h F2+F3/h' },
  'ua-l03-arpegio': { titulo: 'Arpegio de balada', compositor: 'Data', derechos: PROPIA, tempo: 60, clave: 'fa',
    notas: 'C3/8 G3/8 C4/8 G3/8 C3/8 G3/8 C4/8 G3/8 | G2/8 D3/8 G3/8 D3/8 G2/8 D3/8 G3/8 D3/8 | A2/8 E3/8 A3/8 E3/8 A2/8 E3/8 A3/8 E3/8 | F2/8 C3/8 F3/8 C3/8 F2/8 C3/8 F3/8 C3/8' },
  'ua-l04-balada': { titulo: 'Ritmo de balada', compositor: 'Data', derechos: PROPIA, tempo: 60,
    derecha: 'C4+E4+G4 C4+E4+G4 C4+E4+G4 C4+E4+G4 | B3+D4+G4 B3+D4+G4 B3+D4+G4 B3+D4+G4 | C4+E4+A4 C4+E4+A4 C4+E4+A4 C4+E4+A4 | C4+F4+A4 C4+F4+A4 C4+F4+A4 C4+F4+A4',
    izquierda: 'C3/w | G2/w | A2/w | F2/w' },
  'ua-l04-tres-tres-dos': { titulo: 'Tres, tres, dos', compositor: 'Data', derechos: PROPIA, tempo: 80,
    notas: 'C4/q. C4/q. C4 | C4/q. C4/q. C4 | C4/q. C4/q. C4 | C4/w' },
  'ua-l04-dembow': { titulo: 'Ritmo 3-3-2', compositor: 'Data', derechos: PROPIA, tempo: 72,
    derecha: 'A3+C4+E4/q. A3+C4+E4/q. A3+C4+E4 | A3+C4+F4/q. A3+C4+F4/q. A3+C4+F4 | G3+C4+E4/q. G3+C4+E4/q. G3+C4+E4 | G3+B3+D4/q. G3+B3+D4/q. G3+B3+D4',
    izquierda: 'A2/w | F2/w | C3/w | G2/w' },
  'ua-l04-ranchera': { titulo: 'Bajo y acorde', compositor: 'Data', derechos: PROPIA, tempo: 90, compas: [3, 4],
    derecha: 'r C4+E4+G4 C4+E4+G4 | r B3+D4+G4 B3+D4+G4 | r B3+D4+G4 B3+D4+G4 | r C4+E4+G4 C4+E4+G4',
    izquierda: 'C3 r/h | G2 r/h | G2 r/h | C3 r/h' },
  'canta-con-bit': { titulo: 'Canta con Bit', compositor: 'Data', derechos: PROPIA, tempo: 72, dedos: true,
    derecha: 'E4 D4 E4 G4 | G4 F4 D4/h | E4 C4 E4/h | F4 E4 F4/h | E4 D4 E4 G4 | G4 F4 D4/h | C4 E4 G4 E4 | F4 E4 D4/h | C4/w',
    izquierda: 'C3+E3+G3/w | B2+D3+G3/w | C3+E3+A3/w | C3+F3+A3/w | C3+E3+G3/w | B2+D3+G3/w | C3+E3+A3/w | C3+F3+A3/w | C3+E3+G3/w' },
});

// Unidad de las canciones que no llevan el prefijo uNN en el nombre del archivo
const UNIDAD_CANCION = { 'oda-alegria-facil': 2, 'vals-de-bit': 3, martinillo: 4, 'para-elisa-inicio': 5, 'minueto-en-sol': 6, 'son-de-bit': 7, 'vals-de-las-terceras': 8, 'tres-acordes': 9, 'progresion-canon': 9, 'barcarola-de-bit': 10, 'despedida-de-bit': 10, 'canta-con-bit': 11 };

const indice = [];
for (const [nombre, def] of Object.entries(partituras)) {
  writeFileSync(join(out, `${nombre}.musicxml`), score(def), 'utf8');
  console.log(`ok ${nombre}.musicxml`);
  // ua- es la unidad extra de acordes, que va como unidad 11
  const unidad = /^ua-/.test(nombre) ? 11 : Number(/^u(\d\d)/.exec(nombre)?.[1] ?? UNIDAD_CANCION[nombre]);
  const tipo = def.arreglo || UNIDAD_CANCION[nombre] ? 'cancion' : /ritmo|negras|blancas|redondas|silencios|ligaduras|acentos|^u07-l\d\d-(corcheas|puntillo|sincopa)$|seis-octavos|tres-tres-dos/.test(nombre) ? 'ritmo' : 'ejercicio';
  indice.push({ id: nombre, archivo: `${nombre}.musicxml`, titulo: def.titulo, compositor: def.compositor, unidad, tipo, tempo: def.tempo });
}
// La biblioteca de la app lee este índice
writeFileSync(join(out, 'indice.json'), `${JSON.stringify(indice, null, 2)}\n`, 'utf8');
console.log(`ok indice.json (${indice.length} partituras)`);

// ---------- Fragmentos del modo exposición (docs/modulos/14-modo-exposicion.md) ----------
// La visita toca la derecha, de una nota a la vez, y Bit agrega la izquierda. Todo es de dominio público.
const fragmentos = {
  'quinta-sinfonia': { titulo: 'Quinta Sinfonía', compositor: 'Ludwig van Beethoven', tempo: 100, compas: [2, 4], armadura: -3,
    derecha: 'r/8 G4/8 G4/8 G4/8 | Eb4/h | r/8 F4/8 F4/8 F4/8 | D4/h | r/8 G4/8 G4/8 G4/8 | Eb4/8 Ab4/8 Ab4/8 Ab4/8 | G4/8 Eb5/8 Eb5/8 Eb5/8 | C5/h | r/8 G4/8 G4/8 G4/8 | D4/8 Ab4/8 Ab4/8 Ab4/8 | G4/8 F5/8 F5/8 F5/8 | D5/h | r/8 G5/8 G5/8 F5/8 | Eb5/h',
    izquierda: 'r/8 G2+G3/8 G2+G3/8 G2+G3/8 | Eb2+Eb3/h | r/8 F2+F3/8 F2+F3/8 F2+F3/8 | D2+D3/h | r/h | C2+C3/h | r/h | C2+G2+C3+Eb3/h | r/h | G2+B2/h | r/h | G2+D3+G3+B3/h | r/h | C2+C3+Eb3+G3/h' },
  'jingle-bells': { titulo: 'Jingle Bells', compositor: 'James Lord Pierpont', tempo: 112,
    derecha: 'E4 E4 E4/h | E4 E4 E4/h | E4 G4 C4/q. D4/8 | E4/w | F4 F4 F4/q. F4/8 | F4 E4 E4/q. E4/8 | G4 G4 F4 D4 | C4/w',
    izquierda: 'C2+C3 E3+G3 G2 E3+G3 | C2+C3 E3+G3 G2 E3+G3 | C2+C3 E3+G3 G2 E3+G3 | C2+C3 E3+G3 Bb2 E3+G3 | F2 C3+A3 C3 F3+A3 | C2+C3 E3+G3 G2 E3+G3 | G2 F3+B3 D3 F3+G3 | C2+C3 G2+E3 C2+C3+E3+G3/h' },
  'para-elisa': { titulo: 'Para Elisa', compositor: 'Ludwig van Beethoven', tempo: 96, compas: [3, 4],
    derecha: 'r/h E5/8 D#5/8 | E5/8 D#5/8 E5/8 B4/8 D5/8 C5/8 | A4 r/8 C4/8 E4/8 A4/8 | B4 r/8 E4/8 G#4/8 B4/8 | C5 r/8 E4/8 E5/8 D#5/8 | E5/8 D#5/8 E5/8 B4/8 D5/8 C5/8 | A4 r/8 C4/8 E4/8 A4/8 | B4 r/8 E4/8 C5/8 B4/8 | A4/h.',
    izquierda: 'r/h. | r/h. | A2/8 E3/8 A3/8 r/8 r | E2/8 E3/8 G#3/8 r/8 r | A2/8 E3/8 A3/8 r/8 r | r/h. | A2/8 E3/8 A3/8 r/8 r | E2/8 E3/8 G#3/8 r/8 r | A2/8 E3/8 A3/h' },
  'rey-de-la-montana': { titulo: 'En la gruta del rey de la montaña', compositor: 'Edvard Grieg', tempo: 112,
    derecha: 'A3/8 B3/8 C4/8 D4/8 E4/8 C4/8 E4 | D#4/8 B3/8 D#4 D4/8 Bb3/8 D4 | A3/8 B3/8 C4/8 D4/8 E4/8 C4/8 E4/8 A4/8 | G4/8 E4/8 C4/8 E4/8 G4/h | A4/8 B4/8 C5/8 D5/8 E5/8 C5/8 E5 | D#5/8 B4/8 D#5 D5/8 Bb4/8 D5 | A4/8 B4/8 C5/8 D5/8 E5/8 C5/8 E5/8 A5/8 | G5/8 E5/8 C5/8 E5/8 G5/h',
    izquierda: 'A2 E2 A2 E2 | B2 F#2 Bb2 F2 | A2 E2 A2 E2 | C3 G2 C3 G2 | A2+A3 E3+C4 A2+A3 E3+C4 | B2+B3 F#3+D#4 Bb2+Bb3 F3+D4 | A2+A3 E3+C4 A2+A3 E3+C4 | C3+G3 E3+C4 C2+C3+G3+E4/h' },
  'himno-a-la-alegria': { titulo: 'Himno a la alegría', compositor: 'Ludwig van Beethoven', tempo: 108,
    derecha: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4/q. D4/8 D4/h | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4/q. C4/8 C4/h',
    izquierda: 'C2+C3 E3+G3 G2 E3+G3 | G2 D3+G3+B3 D3 G3+B3 | A2 C3+E3+A3 G2 C3+E3+G3 | G2+D3+G3/h G2+B2+F3/h | C2+C3 E3+G3 G2 E3+G3 | G2 D3+G3+B3 D3 G3+B3 | A2 C3+E3+A3 F2 C3+F3+A3 | G2+F3+B3/q. r/8 C2+C3+E3+G3/h' },
};
mkdirSync('src/expo/songs', { recursive: true });
for (const [nombre, def] of Object.entries(fragmentos)) {
  writeFileSync(join('src/expo/songs', `${nombre}.musicxml`), score({ ...def, arreglo: 'Data', derechos: DOMINIO_PUBLICO }), 'utf8');
}
console.log(`ok ${Object.keys(fragmentos).length} fragmentos del modo exposición`);
