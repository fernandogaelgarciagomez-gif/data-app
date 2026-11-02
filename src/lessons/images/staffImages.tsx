import type { StaveNote } from 'vexflow/bravura';
import { StaffDiagram, type Painter } from './StaffDiagram';
import type { Tone } from './tones';
import type { LessonImageEntry } from './types';

// Imágenes de pentagrama de las lecciones. Con y = 0, las líneas del pentagrama quedan entre 40 (la quinta, arriba)
// y 80 (la primera, abajo); debajo, a 112, van los nombres y los conteos.
const W = 460;
const UNDER = 112;

function under(p: Painter, notes: StaveNote[], labels: (string | null)[], { y = UNDER, tone }: { y?: number; tone?: Tone } = {}) {
  notes.forEach((note, i) => labels[i] && p.label(labels[i]!, p.x(note), y, { tone, size: 13 }));
}

const staff = (draw: (p: Painter) => void, height = 130, width = W) => () => <StaffDiagram width={width} height={height} draw={draw} />;

// u02-l01 · El pentagrama
const pentagrama = (p: Painter) => {
  p.row({ width: W - 12, clef: null, measures: [['E4/w', 'G4/w', 'B4/w', 'D5/w', 'F5/w']] });
  p.label('5 líneas · 4 espacios', W / 2, UNDER, { tone: 'muted' });
};

// El número debajo de cada nota es su línea o su espacio, contados de abajo hacia arriba
const pentagramaLineas = (p: Painter) => {
  const row = p.row({ y: 4, width: W - 12, clef: null, measures: [['E4/w:acento', 'G4/w:acento', 'B4/w:acento', 'D5/w:acento', 'F5/w:acento']] });
  under(p, row.all, ['1.ª', '2.ª', '3.ª', '4.ª', '5.ª'], { tone: 'acento' });
  p.label('notas en línea: la línea las cruza por en medio', W / 2, 22, { tone: 'muted' });
};

const pentagramaEspacios = (p: Painter) => {
  const row = p.row({ y: 4, width: W - 12, clef: null, measures: [['F4/w:secundario', 'A4/w:secundario', 'C5/w:secundario', 'E5/w:secundario']] });
  under(p, row.all, ['1.º', '2.º', '3.º', '4.º'], { tone: 'secundario' });
  p.label('notas en espacio: entre dos líneas', W / 2, 22, { tone: 'muted' });
};

const pentagramaAltura = (p: Painter) => {
  p.row({ width: W - 12, clef: null, measures: [['E4/q', 'F4/q', 'G4/q', 'A4/q', 'B4/q', 'C5/q', 'D5/q', 'E5/q', 'F5/q']] });
  p.arrow(60, 100, W - 60, 22);
  p.label('más grave', 60, UNDER + 8, { tone: 'primario', align: 'left' });
  p.label('más agudo', W - 60, 16, { tone: 'acento', align: 'right' });
};

const lineaAdicional = (p: Painter) => {
  const row = p.row({ width: W - 12, clef: null, measures: [['C4/w:acento', 'E4/w', 'G4/w', 'B4/w', 'D5/w', 'A5/w:acento']] });
  const [low, , , , , high] = row.all;
  p.label('línea adicional', p.x(low), UNDER + 6, { tone: 'acento' });
  p.label('línea adicional', p.x(high), 14, { tone: 'acento' });
};

// u02-l02 · Clave de Sol
const claveSol = (p: Painter) => {
  const row = p.row({ x: 120, width: 220, measures: [[]] });
  const x = row.staves[0].getX() + 22;
  p.arrow(90, 104, x - 8, 78);
  p.label('clave de Sol', 90, UNDER + 4, { tone: 'acento', align: 'right' });
};

const claveSolSegunda = (p: Painter) => {
  const row = p.row({ x: 60, width: 250, measures: [['G4/w:acento']] });
  const y = p.lineY(row.staves[0], 3);
  p.line(row.staves[0].getX(), y, row.staves[0].getX() + row.staves[0].getWidth(), y, { tone: 'acento', width: 2.5 });
  p.label('2.ª línea = Sol', row.staves[0].getX() + row.staves[0].getWidth() + 10, y + 4, { tone: 'acento', align: 'left' });
};

const doCentralSol = (p: Painter) => {
  const row = p.row({ x: 110, width: 240, measures: [['C4/w:acento']] });
  p.label('Do central', p.x(row.all[0]), UNDER + 6, { tone: 'acento' });
};

const doASolSol = (p: Painter) => {
  const row = p.row({ width: W - 12, measures: [['C4/q:acento', 'D4/q', 'E4/q', 'F4/q', 'G4/q']] });
  under(p, row.all, ['Do', 'Re', 'Mi', 'Fa', 'Sol'], { y: UNDER + 6 });
};

// u02-l03 · Figuras
const negra = (p: Painter) => {
  const row = p.row({ width: W - 12, clef: null, measures: [['B4/q:acento', 'B4/q', 'B4/q', 'B4/q']] });
  under(p, row.all, ['1', '2', '3', '4'], { tone: 'acento' });
};

const blanca = (p: Painter) => {
  const row = p.row({ width: W - 12, clef: null, measures: [['B4/h:acento', 'B4/h']] });
  under(p, row.all, ['1 · 2', '3 · 4'], { tone: 'acento' });
};

const redonda = (p: Painter) => {
  const row = p.row({ width: W - 12, clef: null, measures: [['B4/w:acento']] });
  under(p, row.all, ['1 · 2 · 3 · 4'], { tone: 'acento' });
};

const equivalencias = (p: Painter) => {
  const rows: [string[], string][] = [
    [['B4/w:acento'], '1 redonda'],
    [['B4/h:secundario', 'B4/h:secundario'], '= 2 blancas'],
    [['B4/q', 'B4/q', 'B4/q', 'B4/q'], '= 4 negras'],
  ];
  rows.forEach(([measure, text], i) => {
    const y = -30 + i * 62;
    p.row({ y, width: 320, clef: null, measures: [measure] });
    p.label(text, 340, y + 64, { tone: i === 0 ? 'acento' : i === 1 ? 'secundario' : 'ink', align: 'left' });
  });
};

// u02-l04 · Compás de 4/4
const compas = (p: Painter) => {
  const row = p.row({ y: 10, width: W - 12, time: '4/4', measures: [['C4/q', 'D4/q', 'E4/q', 'F4/q'], ['G4/q', 'F4/q', 'E4/q', 'D4/q']] });
  const [first, second] = row.staves;
  p.bracket(first.getNoteStartX(), first.getX() + first.getWidth() - 6, 26, 'un compás');
  const bar = second.getX();
  p.arrow(bar + 40, UNDER + 10, bar + 2, 88, 'secundario');
  p.label('línea divisoria', bar + 44, UNDER + 14, { tone: 'secundario', align: 'left' });
};

const indicacion = (p: Painter) => {
  p.row({ x: 10, width: 190, time: '4/4', measures: [['C4/q', 'E4/q', 'G4/q', 'E4/q']] });
  p.label('arriba: 4 tiempos por compás', 214, 52, { tone: 'acento', align: 'left' });
  p.label('abajo: el tiempo es la negra', 214, 76, { tone: 'secundario', align: 'left' });
};

const dobleBarra = (p: Painter) => {
  const row = p.row({ width: W - 12, time: '4/4', end: 'end', measures: [['E4/q', 'E4/q', 'F4/q', 'G4/q'], ['G4/q', 'F4/q', 'E4/q', 'D4/q']] });
  under(p, row.all, ['1', '2', '3', '4', '1', '2', '3', '4'], { tone: 'acento' });
  const end = row.staves[1].getX() + row.staves[1].getWidth();
  p.label('doble barra', end - 4, 30, { tone: 'secundario', align: 'right' });
};

// u03-l01 · Clave de Fa
const claveFa = (p: Painter) => {
  const row = p.row({ x: 120, width: 220, clef: 'bass', measures: [[]] });
  const x = row.staves[0].getX() + 22;
  p.arrow(90, 104, x - 6, 66);
  p.label('clave de Fa', 90, UNDER + 4, { tone: 'acento', align: 'right' });
};

const claveFaCuarta = (p: Painter) => {
  const row = p.row({ x: 60, width: 250, clef: 'bass', measures: [['F3/w:acento']] });
  const y = p.lineY(row.staves[0], 1);
  p.line(row.staves[0].getX(), y, row.staves[0].getX() + row.staves[0].getWidth(), y, { tone: 'acento', width: 2.5 });
  p.label('4.ª línea = Fa', row.staves[0].getX() + row.staves[0].getWidth() + 10, y + 4, { tone: 'acento', align: 'left' });
};

const doCentralFa = (p: Painter) => {
  const row = p.row({ x: 110, y: 14, width: 240, clef: 'bass', measures: [['C4/w:acento']] });
  p.label('Do central', p.x(row.all[0]) + 40, 34, { tone: 'acento', align: 'left' });
};

const doASolFa = (p: Painter) => {
  const row = p.row({ width: W - 12, clef: 'bass', measures: [['C3/q:acento', 'D3/q', 'E3/q', 'F3/q', 'G3/q']] });
  under(p, row.all, ['Do', 'Re', 'Mi', 'Fa', 'Sol']);
};

// u03-l03 · Silencios
const silencio = (measure: string[], counts: string[], text: string) => (p: Painter) => {
  const row = p.row({ y: 4, width: W - 12, clef: null, measures: [measure] });
  under(p, row.all, counts, { tone: 'acento' });
  p.label(text, W / 2, 22, { tone: 'secundario' });
};

// u03-l04 · Tres cuartos y puntillo
const tresCuartos = (p: Painter) => {
  const row = p.row({ width: W - 12, time: '3/4', measures: [['C4/q', 'E4/q', 'G4/q'], ['E4/q', 'D4/q', 'C4/q']] });
  under(p, row.all, ['1', '2', '3', '1', '2', '3'], { tone: 'acento' });
};

const blancaPuntillo = (p: Painter) => {
  const row = p.row({ width: W - 12, time: '3/4', measures: [['E4/h.:acento'], ['E4/q', 'F4/q', 'G4/q']] });
  under(p, row.all, ['1 · 2 · 3', '1', '2', '3'], { tone: 'acento' });
  p.label('blanca con puntillo: 2 + 1 = 3 tiempos', W / 2, 24, { tone: 'secundario' });
};

// u04 · Legato, ligadura, acento
const legato = (p: Painter) => {
  const row = p.row({ y: 10, width: W - 12, measures: [['C4/q', 'D4/q', 'E4/q', 'F4/q'], ['G4/w']] });
  p.slur(row.all[0], row.all[4]);
  p.label('ligadura de expresión: sin huecos entre notas', W / 2, 24, { tone: 'acento' });
};

const ligaduraValor = (p: Painter) => {
  const row = p.row({ y: 10, width: W - 12, measures: [['C4/q', 'E4/q', 'G4/h'], ['G4/h', 'E4/h']] });
  p.tie(row.all[2], row.all[3]);
  p.label('se toca una vez y se sostiene: 2 + 2 = 4 tiempos', W / 2, 24, { tone: 'acento' });
};

const acento = (p: Painter) => {
  const row = p.row({ y: 12, width: W - 12, time: '4/4', measures: [['C4/q:acc', 'C4/q', 'C4/q', 'C4/q'], ['E4/q:acc', 'E4/q', 'E4/q', 'E4/q']] });
  under(p, row.all, ['fuerte', null, null, null, 'fuerte'], { tone: 'acento', y: UNDER + 8 });
};

// u05 · Alteraciones
const becuadro = (p: Painter) => {
  const row = p.row({ width: W - 12, time: '4/4', measures: [['F#4/q:secundario', 'G4/q', 'Fn4/q:acento', 'E4/q']] });
  under(p, row.all, ['Fa♯', null, 'Fa (becuadro)', null], { y: UNDER + 4 });
};

// u06 · Sol mayor y transporte
const solARe = (p: Painter) => {
  const row = p.row({ width: W - 12, measures: [['G4/q:acento', 'A4/q', 'B4/q', 'C5/q', 'D5/q']] });
  under(p, row.all, ['Sol', 'La', 'Si', 'Do', 'Re']);
};

const armaduraSol = (p: Painter) => {
  const row = p.row({ width: W - 12, key: 'G', time: '4/4', measures: [['G4/q', 'A4/q', 'B4/q', 'C5/q'], ['D5/q', 'E5/q', 'F5/q:secundario', 'G5/q']] });
  under(p, row.all, [null, null, null, null, null, null, 'Fa♯', null], { tone: 'secundario', y: UNDER - 4 });
  p.label('armadura: todos los Fa son Fa♯', 20, 22, { tone: 'acento', align: 'left' });
};

const transportar = (p: Painter) => {
  const row = p.row({ y: 10, width: W - 12, measures: [['C4/q', 'D4/q', 'E4/q', 'F4/q', 'G4/q'], ['G4/q:acento', 'A4/q:acento', 'B4/q:acento', 'C5/q:acento', 'D5/q:acento']] });
  under(p, row.all, ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'Sol', 'La', 'Si', 'Do', 'Re'], { y: UNDER + 8 });
  const [a, b] = row.staves;
  p.label('en Do', (a.getNoteStartX() + a.getX() + a.getWidth()) / 2, 24, { tone: 'muted' });
  p.label('la misma melodía en Sol', (b.getX() + b.getX() + b.getWidth()) / 2, 24, { tone: 'acento' });
};

// u07 · Corcheas, puntillo, síncopa
const corchea = (p: Painter) => {
  const row = p.row({ width: W - 12, clef: null, measures: [['B4/q', 'B4/8:acento', 'r/8', 'B4/h']] });
  under(p, row.all, ['negra: 1', 'corchea: ½', null, null], { y: UNDER });
};

const corcheasBarra = (p: Painter) => {
  const row = p.row({ width: W - 12, time: '4/4', measures: [['C4/8', 'D4/8', 'E4/8', 'F4/8', 'G4/8', 'F4/8', 'E4/8', 'D4/8']] });
  under(p, row.all, ['1', 'y', '2', 'y', '3', 'y', '4', 'y'], { tone: 'acento' });
};

const negraPuntillo = (p: Painter) => {
  const row = p.row({ width: W - 12, time: '4/4', measures: [['C4/q.:acento', 'D4/8:secundario', 'E4/h']] });
  under(p, row.all, ['1 · 2', 'y', '3 · 4']);
  p.label('negra con puntillo + corchea = 2 tiempos', W / 2, 24, { tone: 'acento' });
};

const sincopa = (p: Painter) => {
  const row = p.row({ width: W - 12, time: '4/4', measures: [['C4/8', 'C4/q:acento', 'C4/8', 'C4/h']] });
  under(p, row.all, ['1', 'y', 'y', '3 · 4']);
  p.label('en el 2 no se toca: la negra sigue sonando', W / 2, 24, { tone: 'acento' });
};

// u08 · Intervalos
const intervalosPentagrama = (p: Painter) => {
  const row = p.row({ width: W - 12, measures: [['E4/h:acento', 'F4/h:acento'], ['E4/h:secundario', 'G4/h:secundario']] });
  const [a, b] = row.staves;
  p.label('2.ª: de línea a espacio', (a.getNoteStartX() + a.getX() + a.getWidth()) / 2, UNDER, { tone: 'acento' });
  p.label('3.ª: de línea a línea', b.getX() + b.getWidth() / 2, UNDER, { tone: 'secundario' });
};

const melodicoArmonico = (p: Painter) => {
  const row = p.row({ width: W - 12, measures: [['C4/h:acento', 'E4/h:acento'], ['C4+E4/w:secundario']] });
  const [a, b] = row.staves;
  p.label('melódico: una y después otra', (a.getNoteStartX() + a.getX() + a.getWidth()) / 2, UNDER + 6, { tone: 'acento' });
  p.label('armónico: juntas', b.getX() + b.getWidth() / 2, UNDER + 6, { tone: 'secundario' });
};

// u10 · Expresión
const staccato = (p: Painter) => {
  const row = p.row({ y: 12, width: W - 12, measures: [['C4/q:stacc', 'D4/q:stacc', 'E4/q:stacc', 'F4/q:stacc'], ['G4/w']] });
  // Arriba: abajo están los puntos del staccato
  under(p, row.all, ['corta', 'corta', 'corta', 'corta', 'larga'], { tone: 'acento', y: 28 });
};

const matices = (p: Painter) => {
  const row = p.row({ width: W - 12, measures: [['C4/q', 'D4/q', 'E4/q', 'F4/q'], ['G4/q', 'F4/q', 'E4/q', 'D4/q'], ['C4/w']] });
  const [a, b, c] = row.notes;
  p.label('p', p.x(a[0]), UNDER + 6, { tone: 'primario', size: 20, dynamic: true });
  p.label('mf', p.x(b[0]), UNDER + 6, { tone: 'secundario', size: 20, dynamic: true });
  p.label('f', p.x(c[0]), UNDER + 6, { tone: 'acento', size: 20, dynamic: true });
  p.label('suave → medio fuerte → fuerte', W / 2, 24, { tone: 'muted' });
};

const repeticion = (p: Painter) => {
  const row = p.row({ y: 6, width: W - 12, repeatStart: true, end: 'repeat', measures: [['C4/q', 'E4/q', 'G4/q', 'E4/q'], ['F4/q', 'D4/q', 'C4/h']] });
  const start = row.staves[0].getNoteStartX() - 6;
  const end = row.staves[1].getX() + row.staves[1].getWidth() - 8;
  p.line(end, UNDER - 4, start, UNDER - 4, { tone: 'acento', dash: [4, 4] });
  p.arrow(start + 20, UNDER - 4, start, UNDER - 4);
  p.label('al llegar a los puntos, regresa y toca otra vez', W / 2, UNDER + 14, { tone: 'acento' });
};

export const staffImages: Record<string, LessonImageEntry> = {
  'pentagrama.svg': { alt: 'Un pentagrama: cinco líneas con notas en las líneas y en los espacios.', render: staff(pentagrama) },
  'pentagrama-lineas.svg': { alt: 'Las líneas del pentagrama se cuentan de abajo hacia arriba, de la 1 a la 5, con una nota en cada una.', render: staff(pentagramaLineas) },
  'pentagrama-espacios.svg': { alt: 'Los cuatro espacios del pentagrama, contados de abajo hacia arriba, con una nota en cada uno.', render: staff(pentagramaEspacios) },
  'pentagrama-altura.svg': { alt: 'Notas que suben en el pentagrama: más arriba, más agudo; más abajo, más grave.', render: staff(pentagramaAltura) },
  'linea-adicional.svg': { alt: 'Una nota debajo y otra encima del pentagrama, cada una con su línea adicional.', render: staff(lineaAdicional) },
  'clave-sol.svg': { alt: 'Pentagrama con la clave de Sol al inicio.', render: staff(claveSol) },
  'clave-sol-segunda-linea.svg': { alt: 'La clave de Sol se enrolla en la segunda línea: esa línea es Sol.', render: staff(claveSolSegunda) },
  'do-central-pentagrama.svg': { alt: 'El Do central en clave de Sol, abajo del pentagrama, en su línea adicional.', render: staff(doCentralSol) },
  'do-a-sol-pentagrama.svg': { alt: 'Do, Re, Mi, Fa y Sol en clave de Sol, subiendo desde el Do central.', render: staff(doASolSol) },
  'figura-negra.svg': { alt: 'Cuatro negras, una por tiempo: 1, 2, 3, 4.', render: staff(negra) },
  'figura-blanca.svg': { alt: 'Dos blancas: cada una dura dos tiempos.', render: staff(blanca) },
  'figura-redonda.svg': { alt: 'Una redonda: dura cuatro tiempos.', render: staff(redonda) },
  'figuras-equivalencias.svg': { alt: 'Una redonda dura lo mismo que dos blancas y que cuatro negras.', render: staff(equivalencias, 190) },
  'compas.svg': { alt: 'Dos compases de cuatro tiempos separados por una línea divisoria.', render: staff(compas, 140) },
  'indicacion-compas.svg': { alt: 'Indicación de compás de cuatro cuartos: cuatro tiempos por compás y cada tiempo es una negra.', render: staff(indicacion) },
  'doble-barra.svg': { alt: 'Dos compases contados del 1 al 4 y la doble barra que marca el final.', render: staff(dobleBarra) },
  'clave-fa.svg': { alt: 'Pentagrama con la clave de Fa al inicio.', render: staff(claveFa) },
  'clave-fa-cuarta-linea.svg': { alt: 'Los dos puntos de la clave de Fa abrazan la cuarta línea: esa línea es Fa.', render: staff(claveFaCuarta) },
  'do-central-clave-fa.svg': { alt: 'El Do central en clave de Fa, arriba del pentagrama, en una línea adicional.', render: staff(doCentralFa) },
  'do-a-sol-clave-fa.svg': { alt: 'Do, Re, Mi, Fa y Sol en clave de Fa, desde el Do una octava abajo del Do central.', render: staff(doASolFa) },
  'silencio-negra.svg': { alt: 'Silencio de negra entre negras: dura un tiempo.', render: staff(silencio(['B4/q', 'r/q:acento', 'B4/q', 'r/q:acento'], ['1', '(2)', '3', '(4)'], 'silencio de negra: 1 tiempo sin tocar')) },
  'silencio-blanca.svg': { alt: 'Silencio de blanca, sentado sobre la tercera línea: dura dos tiempos.', render: staff(silencio(['B4/h', 'r/h:acento'], ['1 · 2', '(3 · 4)'], 'silencio de blanca: 2 tiempos sin tocar')) },
  'silencio-redonda.svg': { alt: 'Silencio de redonda, colgado de la cuarta línea: dura un compás completo.', render: staff(silencio(['r/w:acento'], ['(1 · 2 · 3 · 4)'], 'silencio de redonda: un compás sin tocar')) },
  'tres-cuartos.svg': { alt: 'Compás de tres cuartos: tres tiempos por compás, como un vals.', render: staff(tresCuartos) },
  'blanca-puntillo.svg': { alt: 'La blanca con puntillo dura tres tiempos y llena un compás de tres cuartos.', render: staff(blancaPuntillo) },
  'legato.svg': { alt: 'Una curva sobre varias notas distintas: se tocan ligadas, sin huecos.', render: staff(legato, 140) },
  'ligadura-valor.svg': { alt: 'Dos notas iguales unidas por una curva: se toca una vez y se suman sus duraciones.', render: staff(ligaduraValor, 140) },
  'acento.svg': { alt: 'Notas con acento en el primer tiempo: esas van más fuertes.', render: staff(acento, 140) },
  'becuadro.svg': { alt: 'Un Fa sostenido y después un Fa con becuadro, que vuelve a la tecla blanca.', render: staff(becuadro) },
  'sol-a-re-clave-sol.svg': { alt: 'Sol, La, Si, Do y Re en clave de Sol, desde la segunda línea.', render: staff(solARe) },
  'armadura-sol.svg': { alt: 'Armadura de Sol mayor: un sostenido en la línea de Fa, así que todos los Fa son Fa sostenido.', render: staff(armaduraSol) },
  'transportar.svg': { alt: 'La misma melodía en Do y después en Sol: cada nota sube lo mismo.', render: staff(transportar, 140) },
  'corchea.svg': { alt: 'Una negra y una corchea: la corchea es una negra con banderita y dura medio tiempo.', render: staff(corchea) },
  'corcheas-barra.svg': { alt: 'Ocho corcheas unidas por barras de dos en dos, contadas 1 y 2 y 3 y 4 y.', render: staff(corcheasBarra) },
  'negra-puntillo.svg': { alt: 'Negra con puntillo y corchea: juntas llenan dos tiempos, contados uno, dos y.', render: staff(negraPuntillo) },
  'sincopa.svg': { alt: 'Síncopa: corchea, negra, corchea; en el dos no se toca.', render: staff(sincopa) },
  'intervalos-pentagrama.svg': { alt: 'De una línea al espacio de arriba hay una segunda; de una línea a la siguiente, una tercera.', render: staff(intervalosPentagrama) },
  'melodico-armonico.svg': { alt: 'Intervalo melódico, una nota después de otra, y armónico, las dos juntas una encima de otra.', render: staff(melodicoArmonico, 140) },
  'staccato.svg': { alt: 'Notas con un punto encima o debajo: staccato, se tocan cortas.', render: staff(staccato, 140) },
  'matices.svg': { alt: 'Matices debajo del pentagrama: p suave, mf medio fuerte y f fuerte.', render: staff(matices, 140) },
  'repeticion.svg': { alt: 'Barras de repetición: al llegar a los puntos, se regresa a la otra barra y se toca otra vez.', render: staff(repeticion, 140) },
};
