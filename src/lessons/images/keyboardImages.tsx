import { KeyboardDiagram, type KeyMark, type KeySpan } from './KeyboardDiagram';
import type { LessonImageEntry } from './types';

// Imágenes de teclado de las lecciones. Do central = 60 (Do4).
const C3 = 48;
const C4 = 60;
const C5 = 72;

const BLACKS_2 = [49, 51, 61, 63, 73, 75];
const BLACKS_3 = [54, 56, 58, 66, 68, 70, 78, 80, 82];
const dimmed = (midis: number[], tone: KeyMark['tone'] = 'primario'): KeyMark[] => midis.map((midi) => ({ midi, tone, dim: true }));

/** Tonos y semitonos entre teclas seguidas de una escala, abajo del teclado. */
function scaleSpans(notes: number[]): KeySpan[] {
  return notes.slice(1).map((midi, i) => {
    const step = midi - notes[i];
    return { from: notes[i], to: midi, label: step === 1 ? 'S' : 'T', tone: step === 1 ? 'secundario' : 'acento', below: true };
  });
}

const scale = (notes: number[], sharpTone: (midi: number) => boolean = () => false): KeyMark[] =>
  notes.map((midi) => ({ midi, tone: sharpTone(midi) ? 'secundario' : 'acento' }));

const C_MAJOR = [60, 62, 64, 65, 67, 69, 71, 72];
const D_MAJOR = [62, 64, 66, 67, 69, 71, 73, 74];
const G_MAJOR = [67, 69, 71, 72, 74, 76, 78, 79];

export const keyboardImages: Record<string, LessonImageEntry> = {
  'teclado-blancas-negras.svg': {
    alt: 'Dos octavas del teclado con las teclas negras resaltadas: son más cortas y están más arriba que las blancas.',
    render: () => (
      <KeyboardDiagram
        low={C3}
        high={71}
        marks={[...BLACKS_2, ...BLACKS_3].filter((midi) => midi < C5).map((midi) => ({ midi, tone: 'secundario' as const }))}
        spans={[
          { from: 49, to: 70, label: 'teclas negras', tone: 'secundario' },
          { from: C3, to: 71, label: 'teclas blancas', tone: 'primario', below: true },
        ]}
      />
    ),
  },
  'teclado-grupos.svg': {
    alt: 'Las teclas negras forman grupos de dos y de tres que se repiten en todo el teclado.',
    render: () => (
      <KeyboardDiagram
        low={C3}
        high={71}
        marks={[...[49, 51, 61, 63].map((midi) => ({ midi, tone: 'acento' as const })), ...[54, 56, 58, 66, 68, 70].map((midi) => ({ midi, tone: 'secundario' as const }))]}
        spans={[
          { from: 49, to: 51, label: 'grupo de 2' },
          { from: 54, to: 58, label: 'grupo de 3', tone: 'secundario' },
          { from: 61, to: 63, label: '2' },
          { from: 66, to: 70, label: '3', tone: 'secundario' },
        ]}
      />
    ),
  },
  'do-grupo-dos.svg': {
    alt: 'Cada Do está a la izquierda de un grupo de dos teclas negras.',
    render: () => <KeyboardDiagram low={C3} high={83} marks={[...[C3, C4, C5].map((midi) => ({ midi, tone: 'acento' as const, label: 'Do' })), ...dimmed(BLACKS_2)]} />,
  },
  'do-central.svg': {
    alt: 'Teclado de 61 teclas con todos los Do marcados; el tercero desde la izquierda es el Do central.',
    render: () => (
      <KeyboardDiagram
        low={36}
        high={96}
        marks={[...[36, 48, 72, 84, 96].map((midi) => ({ midi, tone: 'acento' as const, dim: true, label: 'Do' })), { midi: C4, tone: 'secundario', label: 'Do' }]}
        spans={[{ from: C4, to: C4, label: 'Do central', tone: 'secundario', below: true }]}
        maxWidth={640}
      />
    ),
  },
  'do-re-mi.svg': {
    alt: 'Do, Re y Mi rodean al grupo de dos teclas negras.',
    render: () => (
      <KeyboardDiagram low={57} high={71} marks={[...[60, 62, 64].map((midi) => ({ midi, tone: 'acento' as const })), ...dimmed([61, 63])]} spans={[{ from: 60, to: 64, label: 'Do · Re · Mi' }]} />
    ),
  },
  'fa-sol-la-si.svg': {
    alt: 'Fa, Sol, La y Si rodean al grupo de tres teclas negras; después de Si viene otra vez Do.',
    render: () => (
      <KeyboardDiagram
        low={60}
        high={74}
        marks={[...[65, 67, 69, 71].map((midi) => ({ midi, tone: 'secundario' as const })), ...dimmed([66, 68, 70]), { midi: C5, tone: 'acento', dim: true }]}
        spans={[{ from: 65, to: 71, label: 'Fa · Sol · La · Si', tone: 'secundario' }]}
      />
    ),
  },
  'grave-agudo.svg': {
    alt: 'A la izquierda del teclado el sonido es grave; a la derecha, agudo.',
    render: () => <KeyboardDiagram low={36} high={96} ends={['Grave', 'Agudo']} names="c" maxWidth={640} />,
  },
  'octava.svg': {
    alt: 'De un Do al siguiente Do hay una octava.',
    render: () => <KeyboardDiagram low={55} high={79} marks={[{ midi: C4, tone: 'acento' }, { midi: C5, tone: 'acento' }]} spans={[{ from: C4, to: C5, label: 'una octava' }]} />,
  },
  'semitono.svg': {
    alt: 'Un semitono es la distancia entre dos teclas pegadas: Mi y Fa, Si y Do, o una blanca y su negra vecina.',
    render: () => (
      <KeyboardDiagram
        low={60}
        high={72}
        names="all"
        marks={[{ midi: 64, tone: 'acento' }, { midi: 65, tone: 'acento' }, { midi: 71, tone: 'acento' }, { midi: 72, tone: 'acento' }, { midi: 67, tone: 'secundario' }, { midi: 68, tone: 'secundario', label: 'Sol♯' }]}
        spans={[
          { from: 64, to: 65, label: 'semitono' },
          { from: 67, to: 68, label: 'semitono', tone: 'secundario', below: true },
          { from: 71, to: 72, label: 'semitono' },
        ]}
      />
    ),
  },
  'tono.svg': {
    alt: 'De Do a Re hay un tono: dos semitonos, con una tecla negra en medio.',
    render: () => (
      <KeyboardDiagram
        low={57}
        high={67}
        names="all"
        marks={[{ midi: 60, tone: 'acento' }, { midi: 61, tone: 'secundario', dim: true }, { midi: 62, tone: 'acento' }]}
        spans={[
          { from: 60, to: 62, label: 'un tono' },
          { from: 60, to: 61, label: '½', tone: 'secundario', below: true },
          { from: 61, to: 62, label: '½', tone: 'secundario', below: true, level: 1 },
        ]}
      />
    ),
  },
  'sostenido.svg': {
    alt: 'El sostenido sube una nota un semitono: Fa sostenido es la negra a la derecha de Fa.',
    render: () => (
      <KeyboardDiagram low={60} high={72} marks={[{ midi: 65, tone: 'acento', dim: true, label: 'Fa' }, { midi: 66, tone: 'acento', label: 'Fa♯' }]} spans={[{ from: 65, to: 66, label: 'sube ½', arrow: true, below: true }]} />
    ),
  },
  'bemol.svg': {
    alt: 'El bemol baja una nota un semitono: Si bemol es la negra a la izquierda de Si.',
    render: () => (
      <KeyboardDiagram low={64} high={76} marks={[{ midi: 71, tone: 'secundario', dim: true, label: 'Si' }, { midi: 70, tone: 'secundario', label: 'Si♭' }]} spans={[{ from: 71, to: 70, label: 'baja ½', arrow: true, tone: 'secundario', below: true }]} />
    ),
  },
  'enarmonia.svg': {
    alt: 'La negra entre Fa y Sol tiene dos nombres: Fa sostenido y Sol bemol.',
    render: () => (
      <KeyboardDiagram
        low={60}
        high={72}
        marks={[{ midi: 65, tone: 'acento', dim: true, label: 'Fa' }, { midi: 66, tone: 'tarde', label: 'Fa♯ = Sol♭' }, { midi: 67, tone: 'secundario', dim: true, label: 'Sol' }]}
        spans={[{ from: 65, to: 67, label: 'una tecla, dos nombres', tone: 'tarde', below: true }]}
      />
    ),
  },
  'escala-do.svg': {
    alt: 'Escala de Do mayor en el teclado: casi todo son tonos, y de Mi a Fa y de Si a Do hay semitonos.',
    render: () => <KeyboardDiagram low={60} high={72} names="all" marks={scale(C_MAJOR)} spans={scaleSpans(C_MAJOR)} />,
  },
  'escala-re.svg': {
    alt: 'Escala de Re mayor: necesita Fa sostenido y Do sostenido para seguir el patrón.',
    render: () => (
      <KeyboardDiagram
        low={62}
        high={74}
        names="all"
        marks={scale(D_MAJOR, (midi) => midi === 66 || midi === 73).map((mark) => (mark.midi === 66 ? { ...mark, label: 'Fa♯' } : mark.midi === 73 ? { ...mark, label: 'Do♯' } : mark))}
        spans={scaleSpans(D_MAJOR)}
      />
    ),
  },
  'posicion-sol-derecha.svg': {
    alt: 'Posición de Sol con la mano derecha: el pulgar en el Sol arriba del Do central y un dedo por tecla hasta Re.',
    render: () => (
      <KeyboardDiagram
        low={C4}
        high={76}
        names="c"
        marks={[{ midi: C4, tone: 'secundario', dim: true }, ...[67, 69, 71, 72, 74].map((midi, i) => ({ midi, tone: 'acento' as const, finger: i + 1 }))]}
        spans={[{ from: 67, to: 74, label: 'mano derecha: Sol a Re' }]}
      />
    ),
  },
  'posicion-sol-izquierda.svg': {
    alt: 'Posición de Sol con la mano izquierda: el meñique en el segundo Sol abajo del Do central.',
    render: () => (
      <KeyboardDiagram
        low={41}
        high={C4}
        names="c"
        marks={[...[43, 45, 47, 48, 50].map((midi, i) => ({ midi, tone: 'primario' as const, finger: 5 - i })), { midi: C4, tone: 'secundario', dim: true }]}
        spans={[{ from: 43, to: 50, label: 'mano izquierda: Sol a Re', tone: 'primario' }]}
      />
    ),
  },
  'escala-sol.svg': {
    alt: 'Escala de Sol mayor: para cumplir el patrón, el Fa se vuelve Fa sostenido.',
    render: () => (
      <KeyboardDiagram low={67} high={79} names="all" marks={scale(G_MAJOR, (midi) => midi === 78).map((mark) => (mark.midi === 78 ? { ...mark, label: 'Fa♯' } : mark))} spans={scaleSpans(G_MAJOR)} />
    ),
  },
  'paso-pulgar.svg': {
    alt: 'Digitación de la escala de Sol: 1 2 3, el pulgar pasa por debajo hasta Do, y sigue 1 2 3 4 5.',
    render: () => (
      <KeyboardDiagram
        low={67}
        high={79}
        marks={G_MAJOR.map((midi, i) => ({ midi, tone: i === 3 ? ('secundario' as const) : ('acento' as const), finger: [1, 2, 3, 1, 2, 3, 4, 5][i], label: midi === 78 ? 'Fa♯' : undefined }))}
        spans={[{ from: 71, to: 72, label: 'pasa el pulgar', tone: 'secundario', arrow: true, below: true }]}
      />
    ),
  },
  'intervalos-do.svg': {
    alt: 'Intervalos desde Do: se cuentan las notas incluyendo la primera y la última. De Do a Mi hay una tercera; de Do a Sol, una quinta.',
    render: () => (
      <KeyboardDiagram
        low={60}
        high={72}
        marks={C_MAJOR.map((midi, i) => ({ midi, tone: midi === 60 ? ('secundario' as const) : ('acento' as const), dim: ![60, 64, 67].includes(midi), label: String(i + 1) }))}
        spans={[
          { from: 60, to: 64, label: 'tercera' },
          { from: 60, to: 67, label: 'quinta', tone: 'secundario', level: 1 },
        ]}
      />
    ),
  },
  'triada-do.svg': {
    alt: 'Tríada de Do: Do, Mi y Sol, con los dedos 1, 3 y 5; de una nota a la siguiente hay una tercera.',
    render: () => (
      <KeyboardDiagram
        low={60}
        high={72}
        names="all"
        marks={[{ midi: 60, tone: 'secundario', finger: 1 }, { midi: 64, tone: 'acento', finger: 3 }, { midi: 67, tone: 'acento', finger: 5 }]}
        spans={[
          { from: 60, to: 64, label: '3.ª', below: true },
          { from: 64, to: 67, label: '3.ª', below: true, level: 1 },
          { from: 60, to: 67, label: 'Do mayor (C)', tone: 'secundario' },
        ]}
      />
    ),
  },
  'movimiento-paralelo.svg': {
    alt: 'Movimiento paralelo: las dos manos suben juntas.',
    render: () => (
      <KeyboardDiagram
        low={C3}
        high={69}
        marks={[{ midi: C3, tone: 'primario', finger: 5 }, { midi: 55, tone: 'primario', dim: true }, { midi: C4, tone: 'acento', finger: 1 }, { midi: 67, tone: 'acento', dim: true }]}
        spans={[
          { from: C3, to: 55, label: 'izquierda sube', tone: 'primario', arrow: true },
          { from: C4, to: 67, label: 'derecha sube', arrow: true },
        ]}
      />
    ),
  },
  'movimiento-contrario.svg': {
    alt: 'Movimiento contrario: la mano izquierda baja mientras la derecha sube, como un espejo, con los mismos números de dedo.',
    render: () => (
      <KeyboardDiagram
        low={C3}
        high={69}
        marks={[{ midi: 55, tone: 'primario', finger: 1 }, { midi: C3, tone: 'primario', dim: true }, { midi: C4, tone: 'acento', finger: 1 }, { midi: 67, tone: 'acento', dim: true }]}
        spans={[
          { from: 55, to: C3, label: 'izquierda baja', tone: 'primario', arrow: true },
          { from: C4, to: 67, label: 'derecha sube', arrow: true },
        ]}
      />
    ),
  },
  'acordes-izquierda.svg': {
    alt: 'Acordes de Do, Fa y Sol con la mano izquierda, sin saltos: Do-Mi-Sol, Do-Fa-La y Si-Re-Sol.',
    render: () => (
      <div className="grid grid-cols-3 gap-3">
        {[
          { name: 'C · Do', keys: [48, 52, 55] },
          { name: 'F · Fa', keys: [48, 53, 57] },
          { name: 'G · Sol', keys: [47, 50, 55] },
        ].map((chord) => (
          <figure key={chord.name} className="space-y-1">
            <KeyboardDiagram low={47} high={57} names="all" marks={chord.keys.map((midi) => ({ midi, tone: 'acento' as const }))} />
            <figcaption className="text-center font-datos text-sm text-acento">{chord.name}</figcaption>
          </figure>
        ))}
      </div>
    ),
  },
};
