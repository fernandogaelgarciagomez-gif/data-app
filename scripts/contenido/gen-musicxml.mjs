// Genera las partituras MusicXML de las Unidades 1-2.
// Uso: node gen-musicxml.mjs <carpeta-salida>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const out = process.argv[2];
mkdirSync(out, { recursive: true });

const DUR = { w: [4, 'whole'], h: [2, 'half'], q: [1, 'quarter'] };
const POSICION_DO = { C4: 1, D4: 2, E4: 3, F4: 4, G4: 5 };

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function score({ titulo, compositor, arreglo, derechos, tempo, notas, dedos }) {
  const tokens = notas.trim().split(/\s+/).map((t) => {
    const [nota, d = 'q'] = t.split('/');
    const m = /^([A-G])(\d)$/.exec(nota);
    if (!m || !DUR[d]) throw new Error(`Nota inválida: ${t}`);
    return { nota, step: m[1], octave: m[2], dur: DUR[d][0], type: DUR[d][1] };
  });

  const compases = [];
  let actual = [], suma = 0;
  for (const n of tokens) {
    actual.push(n); suma += n.dur;
    if (suma > 4) throw new Error(`${titulo}: compás ${compases.length + 1} pasa de 4 tiempos`);
    if (suma === 4) { compases.push(actual); actual = []; suma = 0; }
  }
  if (actual.length) throw new Error(`${titulo}: el último compás está incompleto`);

  const xmlCompases = compases.map((notasCompas, i) => {
    const partes = [`    <measure number="${i + 1}">`];
    if (i === 0) {
      partes.push(
        '      <attributes>',
        '        <divisions>1</divisions>',
        '        <key><fifths>0</fifths></key>',
        '        <time><beats>4</beats><beat-type>4</beat-type></time>',
        '        <clef><sign>G</sign><line>2</line></clef>',
        '      </attributes>',
        '      <direction placement="above">',
        `        <direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>${tempo}</per-minute></metronome></direction-type>`,
        `        <sound tempo="${tempo}"/>`,
        '      </direction>',
      );
    }
    for (const n of notasCompas) {
      const dedo = dedos ? POSICION_DO[n.nota] : undefined;
      partes.push(
        '      <note>',
        `        <pitch><step>${n.step}</step><octave>${n.octave}</octave></pitch>`,
        `        <duration>${n.dur}</duration>`,
        '        <voice>1</voice>',
        `        <type>${n.type}</type>`,
        ...(dedo ? [`        <notations><technical><fingering>${dedo}</fingering></technical></notations>`] : []),
        '      </note>',
      );
    }
    if (i === compases.length - 1) {
      partes.push('      <barline location="right"><bar-style>light-heavy</bar-style></barline>');
    }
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
const partituras = {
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
    derechos: 'Obra de dominio público. Arreglo simplificado original de Data.', tempo: 72, dedos: true,
    notas: 'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4 D4 D4/h | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4 C4 C4/h' },
};

// Unidad de las canciones que no llevan el prefijo uNN en el nombre del archivo
const UNIDAD_CANCION = { 'oda-alegria-facil': 2 };

const indice = [];
for (const [nombre, def] of Object.entries(partituras)) {
  def.notas = def.notas.replace(/\|/g, ' ');
  writeFileSync(join(out, `${nombre}.musicxml`), score(def), 'utf8');
  console.log(`ok ${nombre}.musicxml`);
  const unidad = Number(/^u(\d\d)/.exec(nombre)?.[1] ?? UNIDAD_CANCION[nombre]);
  const tipo = def.arreglo ? 'cancion' : /ritmo|negras|blancas|redondas/.test(nombre) ? 'ritmo' : 'ejercicio';
  indice.push({ id: nombre, archivo: `${nombre}.musicxml`, titulo: def.titulo, compositor: def.compositor, unidad, tipo, tempo: def.tempo });
}
// La biblioteca de la app lee este índice
writeFileSync(join(out, 'indice.json'), `${JSON.stringify(indice, null, 2)}\n`, 'utf8');
console.log(`ok indice.json (${indice.length} partituras)`);
