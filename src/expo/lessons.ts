// Minilecciones del modo exposición (docs/modulos/14-modo-exposicion.md): una idea, se toca y la app responde, con los mismos
// pasos que las lecciones de la ruta (docs/modulos/05-lecciones.md).
import type { Step } from '../lessons/content';

export type ExpoLessonStep = Extract<Step, { tipo: 'explicacion' | 'pruebalo' | 'lectura' }>;

export type ExpoLesson = { id: string; number: number; title: string; detail: string; learned: string; steps: ExpoLessonStep[] };

export const EXPO_LESSONS: ExpoLesson[] = [
  {
    id: 'l1',
    number: 1,
    title: 'Encuentra el Do',
    detail: 'El truco para no perderte en el teclado.',
    learned: 'Aprendiste a encontrar Do en todo el teclado.',
    steps: [
      { tipo: 'explicacion', texto: 'Mira las teclas negras. Van en grupos de dos y de tres. Busca un grupo de dos: la tecla blanca a su izquierda es **Do**.', imagen: 'do-grupo-dos.svg' },
      { tipo: 'pruebalo', instruccion: 'Toca un Do, el que quieras.', algunaDe: ['C'], pista: 'Es la blanca pegada a la izquierda de un grupo de dos negras.' },
      { tipo: 'pruebalo', instruccion: '¡Ese es! Ahora encuentra todos los Do del teclado.', todas: ['C'], pista: 'Busca cada grupo de dos negras. El Do está a su izquierda.' },
    ],
  },
  {
    id: 'l2',
    number: 2,
    title: 'Lee tus primeras notas',
    detail: 'Do, Re y Mi en el pentagrama.',
    learned: 'Aprendiste a leer Do, Re y Mi en el pentagrama.',
    steps: [
      { tipo: 'explicacion', texto: 'La música se escribe en cinco líneas: el **pentagrama**. Mientras más arriba está la nota, más a la derecha queda en el teclado.', imagen: 'pentagrama-altura.svg' },
      { tipo: 'pruebalo', instruccion: 'Esta nota cruzada por una rayita es Do central. Tócala.', esperado: ['C4'], pentagrama: { clave: 'sol', notas: ['C4/w'] }, pista: 'Cuenta los Do desde la izquierda. En este teclado es el tercero.' },
      { tipo: 'pruebalo', instruccion: 'La nota sube un escalón y tú avanzas una tecla blanca. Toca Do, Re y Mi.', esperado: ['C4', 'D4', 'E4'], pentagrama: { clave: 'sol', notas: ['C4/w', 'D4/w', 'E4/w'] }, pista: 'Son tres teclas blancas seguidas. Empieza en el Do central.' },
      { tipo: 'lectura', titulo: 'Ahora tú solo', rango: ['C4', 'E4'], clave: 'sol', aciertos: 3 },
    ],
  },
  {
    id: 'l3',
    number: 3,
    title: 'Toca tu primer acorde',
    detail: 'Tres teclas juntas que ya suenan a canción.',
    learned: 'Aprendiste a tocar los acordes de Do y de Sol.',
    steps: [
      { tipo: 'explicacion', texto: 'Un **acorde** son varias notas que suenan juntas. El de Do lleva Do, Mi y Sol. Entre una y otra te saltas una tecla blanca.', imagen: 'triada-do.svg' },
      { tipo: 'pruebalo', instruccion: 'Primero una por una: Do, Mi y Sol.', esperado: ['C4', 'E4', 'G4'], pista: 'Empieza en el Do central y salta una tecla blanca cada vez.' },
      { tipo: 'pruebalo', instruccion: 'Ahora las tres juntas.', acorde: ['C4', 'E4', 'G4'], pista: 'Déjalas presionadas hasta que suenen las tres.' },
      { tipo: 'pruebalo', instruccion: 'Recorre la mano hasta Sol: toca juntas Sol, Si y Re.', acorde: ['G4', 'B4', 'D5'], pista: 'Es la misma forma de la mano, cuatro teclas blancas a la derecha.' },
    ],
  },
];
