// Voz de Bit (docs/modulos/11-mascota-y-narracion.md). Por ahora con speechSynthesis del navegador;
// los audios pregenerados con Piper TTS reemplazan esto cuando existan.
import { setBitTalking } from '../ui/bit3d/reactions';

const PREFERRED_LANGS = ['es-MX', 'es-US', 'es-419', 'es'];
let current: SpeechSynthesisUtterance | null = null;

function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  for (const lang of PREFERRED_LANGS) {
    const voice = voices.find((item) => item.lang.replace('_', '-').startsWith(lang));
    if (voice) return voice;
  }
  return null;
}

export function canNarrate(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** Quita el formato markdown para que la voz no lea asteriscos. */
export function plainText(markdown: string): string {
  return markdown.replace(/\*\*|__|[*_`#]/g, '').replace(/\s+/g, ' ').trim();
}

export function narrate(markdown: string): void {
  if (!canNarrate()) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(plainText(markdown));
  const voice = pickVoice();
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? 'es-MX';
  utterance.rate = 0.95;
  // Bit mueve la boca mientras habla; el fin de una frase cancelada no apaga la nueva
  current = utterance;
  utterance.onstart = () => current === utterance && setBitTalking(true);
  utterance.onend = utterance.onerror = () => current === utterance && setBitTalking(false);
  window.speechSynthesis.speak(utterance);
}

export function stopNarration(): void {
  current = null;
  if (canNarrate()) window.speechSynthesis.cancel();
  setBitTalking(false);
}
