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

/** Color del indicador: verde conectado, ámbar buscando, rojo con problema, gris sin empezar. */
export function statusColor(status: MidiStatus): string {
  if (status === 'connected') return 'bg-ok shadow-[0_0_10px_var(--color-ok)]';
  if (status === 'requesting') return 'bg-tarde shadow-[0_0_10px_var(--color-tarde)]';
  if (status === 'idle') return 'bg-omitida';
  return 'bg-error shadow-[0_0_10px_var(--color-error)]';
}

/** Punto de estado con un anillo que late cuando hay algo que ver. */
export function StatusDot({ status, className = '' }: { status: MidiStatus; className?: string }) {
  const ring = status === 'connected' ? 'bg-ok' : status === 'requesting' ? 'bg-tarde' : status === 'idle' ? '' : 'bg-error';
  return (
    <span className={`relative inline-flex size-2.5 shrink-0 ${className}`} aria-hidden="true">
      {ring && (
        <span
          className={`absolute inset-0 rounded-full ${ring}`}
          style={{ animation: `pulso-anillo ${status === 'connected' ? '2s' : '1.2s'} ease-out infinite` }}
        />
      )}
      <span className={`relative size-full rounded-full ${statusColor(status)}`} />
    </span>
  );
}

export function ConnectionBadge() {
  const status = useMidiStore((state) => state.status);
  return (
    <Link
      to="/conexion"
      className="flex items-center min-h-9 gap-2.5 rounded-md border border-linea bg-superficie/60 px-3 py-1.5 font-datos text-sm uppercase tracking-[0.04em] text-texto-2 transition hover:border-primario hover:text-texto hover:shadow-[0_0_14px_rgb(180_108_255/0.3)]"
      aria-label={`Teclado: ${LABELS[status]}. Ir a la pantalla de conexión`}
    >
      <StatusDot status={status} />
      <span className="parado:hidden">{LABELS[status]}</span>
    </Link>
  );
}
