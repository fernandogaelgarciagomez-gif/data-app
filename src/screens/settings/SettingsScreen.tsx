import { Link } from 'react-router';
import { playNote } from '../../audio/output';
import { unlockAudio } from '../../audio/piano';
import { noteName } from '../../music/notes';
import { WINDOWS } from '../../practice/grader';
import { useAudioStore, type PianoStatus } from '../../state/audioStore';
import { useKeysStore } from '../../state/keysStore';
import { useMidiStore } from '../../state/midiStore';
import { useSettingsStore } from '../../state/settingsStore';
import { Button } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { ClickOutputToggle, ClickSoundPicker } from '../../ui/Metronome';
import { OfflineCard } from './OfflineCard';
import { ProfilesCard } from './ProfilesCard';
import { Toggle } from '../../ui/Toggle';

const PIANO_TEXT: Record<PianoStatus, string> = {
  locked: 'Da clic o toca una tecla para activar el sonido.',
  loading: 'Cargando el sonido de piano… mientras tanto suena un sintetizador.',
  ready: 'Piano listo.',
  synth: 'No se pudo cargar el piano (¿sin internet?). Se usa un sintetizador.',
};

const ARPEGGIO = [60, 64, 67, 72];

function testSound() {
  void unlockAudio().then(() => {
    ARPEGGIO.forEach((midi, i) => {
      setTimeout(() => playNote(midi, 90, true), i * 220);
      setTimeout(() => playNote(midi, 0, false), i * 220 + 600);
    });
  });
}

export function SettingsScreen() {
  const settings = useSettingsStore();
  const piano = useAudioStore((state) => state.piano);
  const hasOutput = useMidiStore((state) => state.outputId !== null);
  const pcOctave = useKeysStore((state) => state.pcOctave);

  return (
    <div className="space-y-6">
      <header>
        <p className="etiqueta mb-2">Configuración del sistema</p>
        <h1 className="texto-neon font-titulo text-4xl font-bold">Ajustes</h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Teclado y notas">
          <div className="grid gap-4 sm:grid-cols-3">
            <Toggle
              label="Nombres"
              value={settings.naming}
              options={[
                { value: 'do-re-mi', text: 'Do Re Mi' },
                { value: 'abc', text: 'C D E' },
              ]}
              onChange={settings.setNaming}
            />
            <Toggle
              label="Teclas"
              value={settings.keyboardSize}
              options={[
                { value: 61, text: '61' },
                { value: 88, text: '88' },
              ]}
              onChange={settings.setKeyboardSize}
            />
            <Toggle
              label="Etiquetas"
              value={settings.showKeyLabels ? 'si' : 'no'}
              options={[
                { value: 'si', text: 'Todas' },
                { value: 'no', text: 'Solo Do' },
              ]}
              onChange={(value) => settings.setShowKeyLabels(value === 'si')}
            />
          </div>
        </Card>

        <Card title="Sonido" delay={80}>
          <Toggle
            label="Salida de sonido"
            value={settings.soundOutput}
            options={[
              { value: 'keyboard', text: 'Teclado' },
              { value: 'laptop', text: 'Laptop' },
              { value: 'both', text: 'Ambos' },
            ]}
            onChange={settings.setSoundOutput}
          />
          {settings.soundOutput !== 'laptop' && !hasOutput && (
            <p className="mt-2 text-xs text-tarde">
              El teclado no está conectado: mientras tanto, el sonido sale por la laptop.
            </p>
          )}
          <label className="mt-4 flex flex-col gap-2">
            <span className="etiqueta flex justify-between">
              <span>Volumen de la laptop</span>
              <span className="text-texto">{settings.laptopVolume}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={settings.laptopVolume}
              onChange={(event) => settings.setLaptopVolume(Number(event.target.value))}
              className="accent-primario"
            />
          </label>
          <div className="mt-4 space-y-4">
            <ClickOutputToggle />
            <ClickSoundPicker />
            <p className="text-xs text-texto-2">
              Acentos, compases, subida automática y más en la pestaña{' '}
              <Link to="/metronomo" className="text-primario hover:underline">
                Metrónomo
              </Link>
              .
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={testSound}>
              ▶ Probar sonido
            </Button>
            <p className="text-xs text-texto-2">{PIANO_TEXT[piano]}</p>
          </div>
        </Card>

        <Card title="Práctica en modo tiempo" delay={120}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle
              label="Exigencia"
              value={settings.level}
              options={[
                { value: 'beginner', text: 'Principiante' },
                { value: 'intermediate', text: 'Intermedio' },
                { value: 'advanced', text: 'Avanzado' },
              ]}
              onChange={settings.setLevel}
            />
            <Toggle
              label="Conteo previo"
              value={settings.countInBars}
              options={[
                { value: 0, text: 'No' },
                { value: 1, text: '1 compás' },
                { value: 2, text: '2' },
              ]}
              onChange={settings.setCountInBars}
            />
          </div>
          <p className="mt-3 text-xs text-texto-2">
            A tiempo: ±{WINDOWS[settings.level].onTime} ms. Fuera de tiempo: hasta ±{WINDOWS[settings.level].late} ms; más allá, la nota no cuenta.
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <span>
              <span className="etiqueta">Latencia</span> <span className="font-datos">{settings.latencyMs} ms</span>
            </span>
            <Link to="/conexion?vista=latencia" className="text-primario hover:underline">
              Calibrar →
            </Link>
          </p>
        </Card>

        <Card title="Bit" delay={140}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle
              label="Voz de Bit"
              value={settings.narration ? 'si' : 'no'}
              options={[
                { value: 'si', text: 'Encendida' },
                { value: 'no', text: 'Apagada' },
              ]}
              onChange={(value) => settings.setNarration(value === 'si')}
            />
            <Toggle
              label="Bit mientras tocas"
              value={settings.miniBit ? 'si' : 'no'}
              options={[
                { value: 'si', text: 'Visible' },
                { value: 'no', text: 'Escondido' },
              ]}
              onChange={(value) => settings.setMiniBit(value === 'si')}
            />
          </div>
          <p className="mt-3 text-sm text-texto-2">
            Mientras tocas, Bit va chico en una esquina: su antena se pone verde cuando aciertas y ámbar cuando fallas. Dale clic para
            esconderlo; queda la luz de su antena para volver a mostrarlo.
          </p>
        </Card>

        <ProfilesCard />

        <Card title="Tocar sin teclado" delay={160} className="lg:col-span-2">
          <p className="text-sm text-texto-2">
            Puedes tocar con el ratón sobre el teclado de la pantalla, o con las teclas{' '}
            <kbd className="font-datos text-texto">A S D F G H J K</kbd> de tu computadora; las negras están en{' '}
            <kbd className="font-datos text-texto">W E T Y U</kbd>. Usa <kbd className="font-datos text-texto">Z</kbd> y{' '}
            <kbd className="font-datos text-texto">X</kbd> para bajar o subir de octava. Octava actual:{' '}
            <span className="font-datos text-primario">{noteName((pcOctave + 1) * 12, settings.naming)}</span>.
          </p>
        </Card>

        <OfflineCard delay={200} />
      </div>
    </div>
  );
}
