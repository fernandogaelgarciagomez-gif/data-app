import { describe, expect, it } from 'vitest';
import { finalTitle, MAX_TITLE, suggestedTitle } from './title';

describe('nombre de la pieza', () => {
  it('usa el nombre del archivo sin extensión ni guiones', () => {
    expect(suggestedTitle('Para_Elisa-piano.mp4', 'Mi video')).toBe('Para Elisa piano');
    expect(suggestedTitle('la cucaracha.mp3', 'Mi canción')).toBe('la cucaracha');
  });

  it('los nombres de descarga, cámara o WhatsApp no dicen qué pieza es: usa el de respaldo', () => {
    expect(suggestedTitle('1a9dcf79f25a26578b8d87ea92194139.mp4', 'Mi video')).toBe('Mi video');
    expect(suggestedTitle('VID_20261104_182755701 (1).mp4', 'Mi video')).toBe('Mi video');
    expect(suggestedTitle('WhatsApp Video 2026-11-03 at 10.23.03 PM.mp4', 'Mi video')).toBe('Mi video');
    expect(suggestedTitle('.mp4', 'Mi video')).toBe('Mi video');
  });

  it('un nombre muy largo se recorta', () => {
    const long = `${'canción '.repeat(20)}.mp3`;
    expect(suggestedTitle(long, 'Mi canción').length).toBeLessThanOrEqual(MAX_TITLE);
  });

  it('guarda lo que escribió el alumno; si lo dejó vacío, el sugerido', () => {
    expect(finalTitle('  Lovely   (mi versión) ', 'Mi video')).toBe('Lovely (mi versión)');
    expect(finalTitle('   ', 'Mi video')).toBe('Mi video');
  });
});
