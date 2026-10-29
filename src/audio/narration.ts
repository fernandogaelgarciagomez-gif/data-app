// Voz de Bit (docs/modulos/11-mascota-y-narracion.md). Por ahora con speechSynthesis del navegador;
// los audios pregenerados con Piper TTS reemplazan esto cuando existan.

const PREFERRED_LANGS = ['es-MX', 'es-US', 'es-419', 'es'];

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
  window.speechSynthesis.speak(utterance);
}

export function stopNarration(): void {
  if (canNarrate()) window.speechSynthesis.cancel();
}
