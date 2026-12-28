import type { ReactNode } from 'react';
import type { Doubt } from '../../import/assist';
import { noteName, type Naming } from '../../music/notes';
import { Button } from '../../ui/Button';

export function doubtText(doubt: Doubt, naming: Naming): { text: string; action: string | null } {
  const at = `Compás ${doubt.measure}: `;
  const note = doubt.note ? noteName(doubt.note.midi, naming) : '';
  const better = doubt.suggested !== null ? noteName(doubt.suggested, naming) : '';
  if (doubt.kind === 'tonalidad') return { text: `${at}${note} no es de la tonalidad y solo sale una vez.`, action: better ? `Cambiar a ${better}` : null };
  if (doubt.kind === 'corta') return { text: `${at}${note} dura muy poco.`, action: doubt.fix?.action === 'alargar' ? 'Alargar' : 'Borrar' };
  switch (doubt.fix?.action) {
    case 'agregar':
      return { text: `${at}falta ${better}, que sí está en los pasajes iguales.`, action: `Agregar ${better}` };
    case 'borrar':
      return { text: `${at}${note} no está en los pasajes iguales.`, action: 'Borrar' };
    case 'mover':
      return { text: `${at}en los pasajes iguales ${note} va en otro momento.`, action: 'Mover' };
    default:
      return { text: `${at}en los pasajes iguales va ${better}, no ${note}.`, action: `Cambiar a ${better}` };
  }
}

const small = 'px-3! py-1!';

type HelpStripProps = {
  /** Otros compases que eran iguales al que se acaba de corregir. */
  places: number[];
  onCopy: () => void;
  onSkipCopy: () => void;
  notice: string | null;
  doubts: Doubt[];
  position: number;
  naming: Naming;
  onShow: (position: number) => void;
  onFix: (doubt: Doubt) => void;
  onKeep: (doubt: Doubt) => void;
};

/** Un renglón de ayuda: primero lo que acaba de pasar y, si no, la nota dudosa que sigue. */
export function HelpStrip({ places, onCopy, onSkipCopy, notice, doubts, position, naming, onShow, onFix, onKeep }: HelpStripProps) {
  let content: ReactNode;
  if (places.length > 0) {
    content = (
      <>
        <p>
          {places.length === 1 ? `El compás ${places[0]} era igual a este.` : `Este pasaje sale igual en otros ${places.length} compases (${places.slice(0, 6).join(', ')}${places.length > 6 ? '…' : ''}).`}
        </p>
        <Button className={small} onClick={onCopy}>
          {places.length === 1 ? 'Cambiarlo también' : `Cambiar también los otros ${places.length}`}
        </Button>
        <Button variant="secondary" className={small} onClick={onSkipCopy}>
          Solo este
        </Button>
      </>
    );
  } else if (notice) content = <p className="text-tarde">{notice}</p>;
  else if (doubts.length > 0) {
    const doubt = doubts[position % doubts.length];
    const { text, action } = doubtText(doubt, naming);
    content = (
      <>
        <button type="button" className="text-left hover:text-primario" onClick={() => onShow(position % doubts.length)} title="Ver en la canción">
          <span className="mr-2 font-datos text-tarde">
            Por revisar {(position % doubts.length) + 1}/{doubts.length}
          </span>
          {text}
        </button>
        {action && (
          <Button className={small} onClick={() => onFix(doubt)}>
            {action}
          </Button>
        )}
        <Button variant="secondary" className={small} onClick={() => onKeep(doubt)}>
          Así está bien
        </Button>
        {doubts.length > 1 && (
          <Button variant="secondary" className={small} onClick={() => onShow((position + 1) % doubts.length)}>
            Siguiente
          </Button>
        )}
      </>
    );
  } else content = <p className="text-texto-2">No hay notas dudosas. Escúchala para confirmar.</p>;
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-x-3 gap-y-1 text-sm" role="status">
      {content}
    </div>
  );
}
