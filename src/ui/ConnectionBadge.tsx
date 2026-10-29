import { Link } from 'react-router';
import { useMidiStore, type MidiStatus } from '../state/midiStore';

const LABELS: Record<MidiStatus, string> = {
  idle: 'Sin conectar',
  unsupported: 'Sin Web MIDI',
  requesting: 'Buscando…',
  denied: 'Sin permiso',
  error: 'Error',
  'no-device': 'Sin teclado',
  connected: 'Conectado',
};

/** Punto de color + texto: verde conectado, ámbar buscando, rojo con problema, gris sin empezar. */
export function statusColor(status: MidiStatus): string {
  if (status === 'connected') return 'bg-ok shadow-[0_0_8px_var(--color-ok)]';
  if (status === 'requesting') return 'bg-tarde';
  if (status === 'idle') return 'bg-omitida';
  return 'bg-error';
}

export function ConnectionBadge() {
  const status = useMidiStore((state) => state.status);
  return (
    <Link
      to="/conexion"
      className="flex items-center gap-2 rounded-md border border-linea px-3 py-1.5 text-sm text-texto-2 hover:border-primario hover:text-texto"
      aria-label={`Teclado: ${LABELS[status]}. Ir a la pantalla de conexión`}
    >
      <span className={`size-2.5 rounded-full ${statusColor(status)}`} aria-hidden="true" />
      {LABELS[status]}
    </Link>
  );
}
