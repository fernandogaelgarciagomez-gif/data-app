import { emitNote, midiBus } from './bus';
import { createEchoFilter } from './echo';
import { DRUM_CHANNEL, STUDENT_CHANNEL, channelOf, parseMidiMessage } from './messages';
import { useMidiStore } from '../state/midiStore';
import { readStored, writeStored } from '../state/storage';

// En Windows 11 el PSR-E383 aparece como "Digital Keyboard" y el fabricante como
// "Microsoft Corporation", así que se reconoce por el nombre del puerto.
const PREFERRED_NAME = /digital keyboard|yamaha/i;
const SAVED_INPUT_KEY = 'data.midi.entrada';

let access: MIDIAccess | null = null;
let pending: Promise<void> | null = null;
let currentInput: MIDIInput | null = null;
let currentOutput: MIDIOutput | null = null;
const echo = createEchoFilter();

const setState = useMidiStore.setState;

export function hasMidiOutput(): boolean {
  return currentOutput !== null && currentOutput.state === 'connected';
}

/** Manda una nota a las bocinas del teclado por el canal del alumno. */
export function sendNoteToKeyboard(midi: number, velocity: number, on: boolean): void {
  if (!hasMidiOutput()) return;
  const status = (on ? 0x90 : 0x80) | (STUDENT_CHANNEL - 1);
  currentOutput!.send([status, midi, on ? velocity : 0]);
  echo.remember(midi, on, performance.now());
}

/**
 * Manda un golpe de batería al teclado por el canal 10 (para el metrónomo).
 * `at` está en el reloj de performance.now(): Web MIDI lo agenda y suena justo a tiempo; si ya pasó, suena enseguida.
 */
export function sendDrumToKeyboard(note: number, velocity: number, at = performance.now()): void {
  if (!hasMidiOutput()) return;
  const channel = DRUM_CHANNEL - 1;
  currentOutput!.send([0x90 | channel, note, velocity], at);
  currentOutput!.send([0x80 | channel, note, 0], at + 60);
}

export function isMidiSupported(): boolean {
  return typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator;
}

/** Pide acceso a Web MIDI y se conecta al teclado. Se puede llamar varias veces sin problema. */
export function startMidi(): Promise<void> {
  if (!isMidiSupported()) {
    setState({ status: 'unsupported' });
    return Promise.resolve();
  }
  if (access) return Promise.resolve();
  if (pending) return pending;

  setState({ status: 'requesting' });
  pending = navigator
    .requestMIDIAccess({ sysex: false })
    .then((midiAccess) => {
      access = midiAccess;
      midiAccess.onstatechange = refreshPorts;
      refreshPorts();
    })
    .catch((error: unknown) => {
      const name = error instanceof DOMException ? error.name : '';
      setState({ status: name === 'SecurityError' || name === 'NotAllowedError' ? 'denied' : 'error' });
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** Arranca solo si el usuario ya dio permiso antes, para no mostrar el aviso del navegador al abrir la app. */
export async function startMidiIfAllowed(): Promise<void> {
  if (!isMidiSupported()) return;
  try {
    const permission = await navigator.permissions.query({ name: 'midi' as PermissionName });
    if (permission.state === 'granted') await startMidi();
  } catch {
    // El navegador no deja consultar el permiso: se pedirá en la pantalla de conexión.
  }
}

export function selectInput(id: string): void {
  const input = access?.inputs.get(id);
  if (!input) return;
  writeStored(SAVED_INPUT_KEY, id);
  attach(input);
}

function connectedInputs(): MIDIInput[] {
  return access ? [...access.inputs.values()].filter((input) => input.state === 'connected') : [];
}

function refreshPorts(): void {
  const inputs = connectedInputs();
  setState({ inputs: inputs.map((input) => ({ id: input.id, name: input.name ?? 'Teclado MIDI' })) });

  if (currentInput && inputs.includes(currentInput)) return;

  const saved = readStored(SAVED_INPUT_KEY);
  const chosen =
    inputs.find((input) => input.id === saved) ??
    inputs.find((input) => PREFERRED_NAME.test(input.name ?? '')) ??
    inputs[0];

  if (chosen) attach(chosen);
  else {
    detach();
    setState({ status: 'no-device', inputId: null, outputId: null });
  }
}

function attach(input: MIDIInput): void {
  detach();
  currentInput = input;
  input.onmidimessage = handleMessage;
  // La salida del mismo teclado (para mandarle sonido) tiene el mismo nombre que la entrada.
  const output = access
    ? [...access.outputs.values()].find((port) => port.name === input.name && port.state === 'connected')
    : undefined;
  currentOutput = output ?? null;
  setState({ status: 'connected', inputId: input.id, outputId: output?.id ?? null });
}

function detach(): void {
  if (currentInput) currentInput.onmidimessage = null;
  currentInput = null;
  currentOutput = null;
}

function handleMessage(event: MIDIMessageEvent): void {
  const data = event.data;
  if (!data) return;

  const channel = channelOf(data);
  if (channel !== null) {
    const counts = useMidiStore.getState().channelCounts;
    setState({ channelCounts: { ...counts, [channel]: (counts[channel] ?? 0) + 1 } });
  }

  const parsed = parseMidiMessage(data, event.timeStamp);
  if (!parsed) return;
  if (parsed.type === 'pedal') midiBus.emit('pedal', parsed);
  else if (!echo.isEcho(parsed.midi, parsed.type === 'on', event.timeStamp)) emitNote(parsed);
}
