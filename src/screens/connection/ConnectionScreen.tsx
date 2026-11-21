import { useEffect } from 'react';
import { FitBox } from '../../ui/FitBox';
import { Screen } from '../../ui/Screen';
import { useSearchParams } from 'react-router';
import { selectInput, startMidi } from '../../midi/connection';
import { STUDENT_CHANNEL } from '../../midi/messages';
import type { NoteSource } from '../../midi/types';
import { noteName } from '../../music/notes';
import { useKeysStore } from '../../state/keysStore';
import { resetChannelCounts, useMidiStore, type MidiStatus } from '../../state/midiStore';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { StatusDot } from '../../ui/ConnectionBadge';
import { LiveKeyboard } from '../../ui/LiveKeyboard';
import { Tabs } from '../../ui/Tabs';
import { VelocityMeter } from '../../ui/VelocityMeter';
import { LatencyPanel } from './LatencyPanel';

// Mensajes de docs/modulos/01-midi.md
const STATUS_TEXT: Record<MidiStatus, { title: string; detail: string }> = {
  idle: { title: 'Preparando la conexión', detail: '' },
  requesting: { title: 'Buscando tu teclado…', detail: 'Si el navegador te pide permiso para usar dispositivos MIDI, acéptalo.' },
  unsupported: {
    title: 'Tu navegador no puede leer teclados',
    detail: 'Usa Chrome, Edge o Brave en una computadora. Mientras tanto, puedes tocar con el ratón o con el teclado de tu computadora.',
  },
  denied: {
    title: 'Necesitamos permiso para leer tu teclado',
    detail: 'Da clic en el candado junto a la dirección de la página, permite los dispositivos MIDI y vuelve a intentar.',
  },
  error: { title: 'No pudimos abrir la conexión MIDI', detail: 'Desconecta el cable, vuelve a conectarlo e intenta de nuevo.' },
  'no-device': {
    title: 'Conecta tu teclado por USB y enciéndelo',
    detail: 'Usa el puerto USB TO HOST de la parte de atrás del teclado. Lo vamos a detectar en cuanto llegue.',
  },
  connected: { title: 'Teclado conectado', detail: 'Toca cualquier tecla.' },
};

const SOURCE_TEXT: Record<NoteSource, string> = {
  midi: 'Teclado MIDI',
  mouse: 'Ratón',
  'pc-keyboard': 'Teclado de la computadora',
};

function channelLabel(channel: number): string {
  if (channel === STUDENT_CHANNEL) return 'Tus teclas';
  if (channel === 9 || channel === 10) return 'Ritmo del acompañamiento';
  return 'Otro (posible acompañamiento)';
}

function StatusPanel() {
  const { status, inputs, inputId } = useMidiStore();
  const text = STATUS_TEXT[status];
  const inputName = inputs.find((input) => input.id === inputId)?.name;

  return (
    <Card title="Estado del teclado">
      <div className="flex items-start gap-3">
        <StatusDot status={status} className="mt-2 size-3!" />
        <div className="space-y-1" role="status">
          <p className="font-titulo text-lg font-semibold">
            {text.title}
            {status === 'connected' && inputName ? `: ${inputName}` : ''}
          </p>
          {text.detail && <p className="text-sm text-texto-2">{text.detail}</p>}
        </div>
      </div>

      {(status === 'denied' || status === 'error') && (
        <Button className="mt-4" onClick={() => void startMidi()}>
          Intentar de nuevo
        </Button>
      )}

      {inputs.length > 1 && (
        <label className="mt-4 flex flex-col gap-1 text-sm">
          <span className="etiqueta">Dispositivo</span>
          <select
            className="rounded-md border border-linea bg-superficie-2 px-3 py-2 text-texto"
            value={inputId ?? ''}
            onChange={(event) => selectInput(event.target.value)}
          >
            {inputs.map((input) => (
              <option key={input.id} value={input.id}>
                {input.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </Card>
  );
}

function LastNotePanel() {
  const last = useKeysStore((state) => state.last);
  const deliveryMs = useKeysStore((state) => state.deliveryMs);
  const naming = useSettingsStore((state) => state.naming);

  return (
    <Card title="Última nota">
      <div aria-live="polite" className="sr-only">
        {last ? `Última nota: ${noteName(last.midi, naming)}` : ''}
      </div>
      <div className="relative flex h-28 items-center" aria-hidden="true">
        {last && (
          <>
            {/* Anillos de onda en cada nota nueva */}
            <span
              key={`onda1-${last.t}`}
              className="absolute left-16 top-1/2 size-24 rounded-full border-2 border-primario"
              style={{ animation: 'onda 0.9s ease-out forwards' }}
            />
            <span
              key={`onda2-${last.t}`}
              className="absolute left-16 top-1/2 size-24 rounded-full border border-secundario"
              style={{ animation: 'onda 1.2s 0.12s ease-out both' }}
            />
          </>
        )}
        <div className={last ? 'resplandor relative' : 'relative'}>
          <p
            key={last ? `nota-${last.t}` : 'vacia'}
            className={`font-datos text-7xl font-medium ${last ? 'texto-neon' : 'text-texto-2/40'}`}
            style={last ? { animation: 'estallido 0.45s ease-out both, brillo-texto 6s linear infinite' } : undefined}
          >
            {last ? noteName(last.midi, naming) : '— —'}
          </p>
        </div>
      </div>
      <dl className="mt-6 space-y-4">
        <div>
          <dt className="etiqueta mb-1.5 flex justify-between">
            <span>Fuerza</span>
            <span className="text-texto">{last ? `${last.velocity} / 127` : '—'}</span>
          </dt>
          <dd>
            <VelocityMeter velocity={last?.velocity ?? 0} />
          </dd>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <dt className="etiqueta">Nota MIDI</dt>
            <dd className="font-datos text-xl">{last ? last.midi : '—'}</dd>
          </div>
          <div>
            <dt className="etiqueta">Retraso de entrega</dt>
            <dd className="font-datos text-xl">{deliveryMs === null ? '—' : `${deliveryMs.toFixed(1)} ms`}</dd>
          </div>
          <div className="col-span-2">
            <dt className="etiqueta">Fuente</dt>
            <dd>{last ? SOURCE_TEXT[last.source] : '—'}</dd>
          </div>
        </div>
      </dl>
    </Card>
  );
}

function ChannelPanel() {
  const counts = useMidiStore((state) => state.channelCounts);
  const channels = Object.keys(counts)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <Card title="Canales MIDI">
      {channels.length === 0 ? (
        <p className="text-sm text-texto-2">
          Aquí verás por qué canal llega cada mensaje. Solo el canal {STUDENT_CHANNEL} cuenta como tus notas.
        </p>
      ) : (
        <table className="w-full text-sm">
          <thead className="sr-only">
            <tr>
              <th>Canal</th>
              <th>Uso</th>
              <th>Mensajes</th>
            </tr>
          </thead>
          <tbody>
            {channels.map((channel) => (
              <tr key={channel} className="border-b border-linea/60 last:border-0">
                <td className="py-1.5 font-datos">{channel}</td>
                <td className="py-1.5 text-texto-2">{channelLabel(channel)}</td>
                <td className="py-1.5 text-right font-datos">{counts[channel]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-3 text-sm text-texto-2">
        Prueba pendiente: enciende el acompañamiento (ACMP) del teclado y anota qué canales aparecen.
      </p>
      {channels.length > 0 && (
        <Button variant="secondary" className="mt-3" onClick={resetChannelCounts}>
          Reiniciar conteo
        </Button>
      )}
    </Card>
  );
}

function HistoryPanel() {
  const history = useKeysStore((state) => state.history);
  const naming = useSettingsStore((state) => state.naming);

  return (
    <Card title="Historial">
      {history.length === 0 ? (
        <p className="text-sm text-texto-2">Todavía no tocas ninguna nota.</p>
      ) : (
        <ol className="flex flex-wrap gap-2">
          {history.map((event, index) => (
            <li
              key={`${event.t}-${event.midi}`}
              className={`rounded border px-2 py-1 font-datos text-sm transition-colors ${
                index === 0
                  ? 'animate-entrar border-primario bg-primario/15 text-texto shadow-[0_0_12px_rgb(180_108_255/0.4)]'
                  : 'border-linea text-texto-2'
              }`}
              title={`${SOURCE_TEXT[event.source]}, fuerza ${event.velocity}`}
            >
              {noteName(event.midi, naming)}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

type View = 'estado' | 'nota' | 'canales' | 'historial' | 'latencia';

const VIEWS: View[] = ['estado', 'nota', 'canales', 'historial', 'latencia'];

export function ConnectionScreen() {
  const [params, setParams] = useSearchParams();
  const status = useMidiStore((state) => state.status);
  const view: View = VIEWS.includes(params.get('vista') as View) ? (params.get('vista') as View) : 'estado';

  useEffect(() => {
    void startMidi();
  }, []);

  return (
    <Screen
      label="Sistema de entrada · Web MIDI"
      title="Mi teclado"
      description="Conecta tu teclado y toca cualquier tecla para probar que todo funciona."
      layout="fill"
    >
      <Tabs
        label="Apartados de Mi teclado"
        fill
        selected={view}
        onSelect={(next) => setParams(next === 'estado' ? {} : { vista: next }, { replace: true })}
        tabs={[
          { id: 'estado', label: 'Estado', badge: <StatusDot status={status} /> },
          { id: 'nota', label: 'Última nota' },
          { id: 'canales', label: 'Canales' },
          { id: 'historial', label: 'Historial' },
          { id: 'latencia', label: 'Latencia' },
        ]}
      >
        <FitBox>
          <div className="max-w-2xl">
          {view === 'estado' && <StatusPanel />}
          {view === 'nota' && <LastNotePanel />}
          {view === 'canales' && <ChannelPanel />}
          {view === 'historial' && <HistoryPanel />}
          {view === 'latencia' && <LatencyPanel />}
          </div>
        </FitBox>
      </Tabs>

      <div className="shrink-0 pt-3">
        <LiveKeyboard compact />
      </div>
    </Screen>
  );
}
