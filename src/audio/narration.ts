// Voz de Bit (docs/modulos/11-mascota-y-narracion.md), con speechSynthesis del navegador.
// Primero las voces instaladas en la computadora, que suenan sin internet; las que viven en la red solo si no hay otra.
import { create } from 'zustand';
import { setBitTalking } from '../ui/bit3d/reactions';

const PREFERRED_LANGS = ['es-MX', 'es-US', 'es-419', 'es'];
/** Al abrir la app, el navegador todavía no tiene la lista de voces: se espera este tiempo a que la cargue. */
const VOICES_WAIT_MS = 2000;
/** Si una voz no arranca en este tiempo (por ejemplo, una de internet sin conexión), se prueba la siguiente. */
const START_WAIT_MS = 2500;
const MAX_TRIES = 3;
const RATE = 0.95;

type VoiceInfo = Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService'>;

/** Las voces en español, de la mejor a la peor: instaladas antes que de internet, México primero y Raúl (la voz de Bit) al frente. */
export function rankVoices<T extends VoiceInfo>(voices: T[], online = true): T[] {
  const langRank = (voice: T) => PREFERRED_LANGS.findIndex((lang) => voice.lang.replace('_', '-').toLowerCase().startsWith(lang.toLowerCase()));
  const score = (voice: T) => (voice.localService ? 0 : 100) + langRank(voice) * 10 + (/ra[uú]l/i.test(voice.name) ? 0 : /microsoft|google|apple/i.test(voice.name) ? 1 : 2);
  return voices
    .filter((voice) => langRank(voice) >= 0 && (voice.localService || online))
    .sort((a, b) => score(a) - score(b));
}

type NarrationState = {
  /** 'failed': ninguna voz pudo hablar; la pantalla lo dice en vez de quedarse callada. */
  status: 'idle' | 'speaking' | 'failed';
  /** La voz que habló la última vez. */
  voice: { name: string; local: boolean } | null;
};

export const useNarrationStore = create<NarrationState>(() => ({ status: 'idle', voice: null }));

/** Cada narración tiene su número: lo que llegue tarde de una anterior se ignora. */
let turn = 0;
let timer = 0;
// Chrome puede descartar una frase sin referencias antes de avisar que terminó
let current: SpeechSynthesisUtterance | null = null;

export function canNarrate(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** Quita el formato markdown para que la voz no lea asteriscos. */
export function plainText(markdown: string): string {
  return markdown.replace(/\*\*|__|[*_`#]/g, '').replace(/\s+/g, ' ').trim();
}

/** Cuánto tarda un alumno en leer el texto en pantalla, sin prisa: para avanzar solo cuando Bit no lo lee. */
export function readingMs(markdown: string): number {
  return Math.max(5000, 2000 + plainText(markdown).length * 70);
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const ready = synth.getVoices();
  if (ready.length > 0) return Promise.resolve(ready);
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(wait);
      synth.removeEventListener('voiceschanged', finish);
      resolve(synth.getVoices());
    };
    const wait = window.setTimeout(finish, VOICES_WAIT_MS);
    synth.addEventListener('voiceschanged', finish);
  });
}

/** Tiempo de sobra para decir el texto: si la voz nunca avisa que terminó, no se queda esperando. */
function longestMs(text: string): number {
  return 5000 + text.length * 130;
}

/**
 * Bit lee el texto en voz alta. `onDone` avisa una vez al terminar: `true` si se oyó completo, `false` si no hubo voz.
 * Si se detiene o empieza otra narración, no avisa.
 */
export function narrate(markdown: string, onDone?: (spoken: boolean) => void): void {
  const mine = ++turn;
  window.clearTimeout(timer);
  setBitTalking(false);
  const finish = (spoken: boolean) => {
    if (mine !== turn) return;
    turn++;
    window.clearTimeout(timer);
    current = null;
    setBitTalking(false);
    useNarrationStore.setState({ status: spoken ? 'idle' : 'failed' });
    onDone?.(spoken);
  };
  if (!canNarrate()) return finish(false);
  const synth = window.speechSynthesis;
  const text = plainText(markdown);
  synth.cancel();
  useNarrationStore.setState({ status: 'speaking' });

  void loadVoices().then((voices) => {
    if (mine !== turn) return;
    const ranked = rankVoices(voices, navigator.onLine).slice(0, MAX_TRIES);

    const attempt = (index: number) => {
      const voice = ranked[index];
      if (mine !== turn) return;
      if (!voice) return finish(false);
      const utterance = new SpeechSynthesisUtterance(text);
      let settled = false;
      const tryNext = () => {
        if (settled || mine !== turn) return;
        settled = true;
        window.clearTimeout(timer);
        synth.cancel();
        setBitTalking(false);
        attempt(index + 1);
      };
      utterance.voice = voice;
      utterance.lang = voice.lang;
      utterance.rate = RATE;
      // Bit mueve la boca mientras habla
      utterance.onstart = () => {
        if (settled || mine !== turn) return;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => finish(true), longestMs(text));
        useNarrationStore.setState({ voice: { name: voice.name, local: voice.localService } });
        setBitTalking(true);
      };
      utterance.onend = () => {
        if (settled) return;
        settled = true;
        finish(true);
      };
      utterance.onerror = tryNext;
      current = utterance;
      timer = window.setTimeout(tryNext, START_WAIT_MS);
      synth.speak(utterance);
    };
    attempt(0);
  });
}

export function stopNarration(): void {
  turn++;
  window.clearTimeout(timer);
  if (current && canNarrate()) window.speechSynthesis.cancel();
  current = null;
  setBitTalking(false);
  useNarrationStore.setState({ status: 'idle' });
}
