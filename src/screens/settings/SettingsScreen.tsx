import { Link, useLocation, useSearchParams } from 'react-router';
import { APP_VERSION } from '../../version';
import { FitBox } from '../../ui/FitBox';
import { Screen } from '../../ui/Screen';
import { Tabs } from '../../ui/Tabs';
import { playNote } from '../../audio/output';
import { narrate, useNarrationStore } from '../../audio/narration';
import { unlockAudio } from '../../audio/piano';
import { noteName, type Naming } from '../../music/notes';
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

const TABS = [
  { id: 'teclado', label: 'Teclado y sonido' },
  { id: 'practica', label: 'Práctica y Bit' },
  { id: 'pantalla', label: 'Pantalla' },
  { id: 'perfiles', label: 'Perfiles' },
  { id: 'sin-internet', label: 'Sin internet' },
] as const;
type View = (typeof TABS)[number]['id'];
const DEFAULT: View = 'teclado';

export function SettingsScreen() {
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  // `/ajustes#perfiles` (el perfil de la barra de arriba) abre la pestaña de perfiles
  const asked = params.get('vista') ?? (hash === '#perfiles' ? 'perfiles' : null);
  const view: View = TABS.some((tab) => tab.id === asked) ? (asked as View) : DEFAULT;
  const settings = useSettingsStore();
  const piano = useAudioStore((state) => state.piano);
  const hasOutput = useMidiStore((state) => state.outputId !== null);
  const pcOctave = useKeysStore((state) => state.pcOctave);

  return (
    <Screen label="Configuración del sistema" title="Ajustes" layout="fill">
      {/* Una pestaña por grupo: así cada uno cabe en la ventana sin scroll */}
      <Tabs label="Ajustes" fill selected={view} onSelect={(next) => setParams(next === DEFAULT ? {} : { vista: next }, { replace: true })} tabs={[...TABS]}>
        <FitBox>
      <div className="grid gap-4 lg:grid-cols-2">
        {view === 'teclado' && (
          <>
        <div className="space-y-4">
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

        <TypingCard naming={settings.naming} pcOctave={pcOctave} />
        </div>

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
            <p className="mt-2 text-sm text-tarde">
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
            <p className="text-sm text-texto-2">
              Acentos, compases, subida automática y más en la pestaña{' '}
              <Link to="/metronomo" className="text-primario hover:underline">
                Metrónomo
              </Link>
              .
            </p>
          </div>
          <div className="mt-4">
            <Toggle
              label="Sonidos de la interfaz"
              value={settings.uiSounds ? 'si' : 'no'}
              options={[
                { value: 'si', text: 'Encendidos' },
                { value: 'no', text: 'Apagados' },
              ]}
              onChange={(value) => settings.setUiSounds(value === 'si')}
            />
            <p className="mt-2 text-sm text-texto-2">Un clic suave por la laptop al usar botones y pestañas.</p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={testSound} data-sonido="no">
              ▶ Probar sonido
            </Button>
            <p className="text-sm text-texto-2">{PIANO_TEXT[piano]}</p>
          </div>
        </Card>

          </>
        )}

        {view === 'practica' && (
          <>
        <Card title="Práctica con el pulso" delay={120}>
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
          <p className="mt-3 text-sm text-texto-2">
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
          <VoiceTest />
          <div className="mt-4">
            <Toggle
              label="Avance automático en las lecciones"
              value={settings.autoAdvance ? 'si' : 'no'}
              options={[
                { value: 'si', text: 'Encendido' },
                { value: 'no', text: 'Apagado' },
              ]}
              onChange={(value) => settings.setAutoAdvance(value === 'si')}
            />
            <p className="mt-1 text-sm text-texto-2">
              Cuando Bit termina de hablar o superas un paso, la lección sigue sola. También la manejas desde el piano: la tecla más aguda
              avanza y la más grave repite o empieza.
            </p>
          </div>
          <p className="mt-3 text-sm text-texto-2">
            Mientras tocas, Bit va chico en una esquina: su antena se pone verde cuando aciertas y ámbar cuando fallas. Dale clic para
            esconderlo; queda la luz de su antena para volver a mostrarlo.
          </p>
        </Card>
          </>
        )}

        {view === 'pantalla' && (
        <Card title="Pantalla" delay={150}>
          {/* El tamaño del texto va en su propia fila: a 150 % sus cuatro botones no caben en media tarjeta */}
          <Toggle
            label="Tamaño del texto"
            value={settings.textScale}
            options={[
              { value: 100, text: '100%' },
              { value: 115, text: '115%' },
              { value: 130, text: '130%' },
              { value: 150, text: '150%' },
            ]}
            onChange={settings.setTextScale}
          />
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Toggle
              label="Partitura"
              value={settings.paperScore ? 'papel' : 'oscura'}
              options={[
                { value: 'oscura', text: 'Oscura' },
                { value: 'papel', text: 'Papel' },
              ]}
              onChange={(value) => settings.setPaperScore(value === 'papel')}
            />
            <Toggle
              label="Movimiento"
              value={settings.motion}
              options={[
                { value: 'full', text: 'Completo' },
                { value: 'calm', text: 'Tranquilo' },
              ]}
              onChange={settings.setMotion}
            />
          </div>
          <div className="mt-4">
            <Toggle
              label="Efectos"
              value={settings.effects}
              options={[
                { value: 'auto', text: 'Automático' },
                { value: 'full', text: 'Completos' },
                { value: 'light', text: 'Ligeros' },
              ]}
              onChange={settings.setEffects}
            />
          </div>
          <p className="mt-3 text-sm text-texto-2">
            Papel pone la partitura sobre fondo claro, para quien lea mejor así. Tranquilo deja quietos el fondo, las tarjetas y a Bit;
            también pasa solo si tu sistema pide reducir el movimiento. Efectos: en automático, la app baja los adornos si nota que tu equipo
            va lento, por ejemplo con poca batería.
          </p>
        </Card>
        )}

        {view === 'perfiles' && <ProfilesCard />}

        {view === 'sin-internet' && (
          <>
            <OfflineCard delay={0} />
            {/* Antes iba en el pie de cada página; ahora no hay pie para que todo quepa en la ventana */}
            <Card title="Acerca de" delay={80}>
              <p className="text-sm text-texto-2">
                Data Piano · prototipo v{APP_VERSION} · costo bajo o mínimo y en español. Sonido de piano: Salamander Grand Piano (CC-BY 3.0).
              </p>
            </Card>
          </>
        )}
      </div>
        </FitBox>
      </Tabs>
    </Screen>
  );
}

/** Para comprobar antes de una clase o una exposición que Bit habla, y si lo hace sin internet. */
function VoiceTest() {
  const { status, voice } = useNarrationStore();
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button variant="secondary" onClick={() => narrate('Hola, soy Bit. Así se oye mi voz.')} data-sonido="no">
        🔊 Probar la voz
      </Button>
      <p className="min-w-0 flex-1 text-sm text-texto-2" aria-live="polite">
        {status === 'failed'
          ? 'Bit no pudo hablar: esta computadora no tiene una voz en español. Se agrega en Windows → Hora e idioma → Voz.'
          : voice
            ? `${voice.name}. ${voice.local ? 'Funciona sin internet.' : 'Necesita internet.'}`
            : 'Usa las voces instaladas en tu computadora, así que también habla sin internet.'}
      </p>
    </div>
  );
}

/** Cómo tocar con el ratón o con el teclado de la computadora. */
function TypingCard({ naming, pcOctave }: { naming: Naming; pcOctave: number }) {
  return (
    <Card title="Tocar sin teclado" delay={160}>
      <p className="text-sm text-texto-2">
        Puedes tocar con el ratón sobre el teclado de la pantalla, o con las teclas <kbd className="font-datos text-texto">A S D F G H J K</kbd> de tu
        computadora; las negras están en <kbd className="font-datos text-texto">W E T Y U</kbd>. Usa <kbd className="font-datos text-texto">Z</kbd> y{' '}
        <kbd className="font-datos text-texto">X</kbd> para bajar o subir de octava. Octava actual:{' '}
        <span className="font-datos text-primario">{noteName((pcOctave + 1) * 12, naming)}</span>.
      </p>
    </Card>
  );
}
