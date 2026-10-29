import { ButtonLink } from '../../ui/Button';
import { Card } from '../../ui/Card';

const COMING_SOON = [
  { title: 'Partitura en vivo', text: 'Lo que tocas aparece en el pentagrama al instante.', tag: 'Ya disponible · Tocar libre' },
  { title: 'Práctica calificada', text: 'Verde, amarillo o rojo en cada nota, a tiempo y con fuerza.', tag: 'Semana 3' },
  { title: 'Ruta de lecciones', text: '10 unidades desde cero, guiadas por Bit.', tag: 'Semana 5' },
];

const STATS = [
  { value: '61', label: 'teclas' },
  { value: '<50', label: 'ms de respuesta' },
  { value: '10', label: 'unidades' },
  { value: '$0', label: 'para siempre' },
];

const EQ_BARS = [0.6, 1, 0.75, 0.9, 0.5, 0.85, 0.65, 1, 0.7, 0.55, 0.95, 0.6];

/** Boceto animado de Bit, el oso androide guía (el diseño final está pendiente). */
function BitSketch() {
  return (
    <div className="relative mx-auto flex size-72 items-center justify-center sm:size-80" aria-hidden="true">
      {/* Órbitas */}
      <div
        className="absolute inset-0 rounded-full border border-primario/30"
        style={{ animation: 'orbita 18s linear infinite' }}
      >
        <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-secundario shadow-[0_0_12px_var(--color-secundario)]" />
      </div>
      <div
        className="absolute inset-8 rounded-full border border-dashed border-acento/30"
        style={{ animation: 'orbita 12s linear infinite reverse' }}
      >
        <span className="absolute -bottom-1 left-1/3 size-2 rounded-full bg-acento shadow-[0_0_10px_var(--color-acento)]" />
      </div>
      <div className="absolute inset-16 rounded-full bg-primario/20 blur-2xl" />

      {/* Cabeza */}
      <div className="relative animate-flotar">
        {/* Antena */}
        <div className="absolute -top-9 left-1/2 h-8 w-0.5 -translate-x-1/2 bg-linea">
          <span className="absolute -top-2 left-1/2 size-3 -translate-x-1/2 rounded-full bg-acento shadow-[0_0_12px_var(--color-acento)] animate-parpadeo" />
        </div>
        {/* Orejas con audífonos */}
        <span className="absolute -left-5 -top-3 size-12 rounded-full border-2 border-primario/60 bg-superficie-2" />
        <span className="absolute -right-5 -top-3 size-12 rounded-full border-2 border-primario/60 bg-superficie-2" />
        <div className="relative flex size-36 flex-col items-center justify-center rounded-[42%] border-2 border-primario/70 bg-gradient-to-b from-[#2a2140] to-[#120c22] shadow-[0_0_40px_rgb(180_108_255/0.45)]">
          {/* Visor */}
          <div className="relative h-9 w-28 overflow-hidden rounded-full border border-acento/50 bg-fondo">
            <span className="absolute left-5 top-1/2 h-1.5 w-6 -translate-y-1/2 rounded-full bg-acento shadow-[0_0_10px_var(--color-acento)]" />
            <span className="absolute right-5 top-1/2 h-1.5 w-6 -translate-y-1/2 rounded-full bg-acento shadow-[0_0_10px_var(--color-acento)]" />
            <span
              className="absolute inset-y-0 w-6 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              style={{ animation: 'barrido-horizontal 2.6s ease-in-out infinite' }}
            />
          </div>
          {/* Insignia ♯ */}
          <span className="mt-3 font-datos text-lg text-secundario drop-shadow-[0_0_6px_var(--color-secundario)]">♯</span>
        </div>
      </div>
    </div>
  );
}

export function HomeScreen() {
  return (
    <div className="space-y-14">
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-6">
          <p className="etiqueta">Prototipo v0.2 · semana 2</p>
          <h1 className="resplandor">
            <span className="texto-neon block font-titulo text-7xl font-bold tracking-[0.25em] sm:text-8xl">DATA</span>
          </h1>
          <p className="font-titulo text-2xl text-texto">
            Un maestro de piano gratuito que <span className="text-secundario">escucha</span> lo que tocas.
          </p>
          <p className="max-w-xl text-texto-2">
            Conecta tu teclado por USB y aprende desde cero: Data reconoce cada tecla, la dibuja en la partitura y te
            dice si fue la nota correcta, a tiempo y con la fuerza indicada.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <ButtonLink to="/conexion">Probar mi teclado →</ButtonLink>
            <div className="flex h-8 items-end gap-1" aria-hidden="true">
              {EQ_BARS.map((peak, i) => (
                <span
                  key={i}
                  className="w-1.5 origin-bottom rounded-sm bg-gradient-to-t from-primario to-secundario"
                  style={{
                    height: `${peak * 100}%`,
                    animation: `ecualizador ${0.7 + (i % 4) * 0.18}s ease-in-out ${i * 0.07}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
        <BitSketch />
      </section>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4" aria-label="Datos del prototipo">
        {STATS.map((stat, i) => (
          <div
            key={stat.label}
            className="animate-entrar border-l-2 border-primario/60 pl-4"
            style={{ animationDelay: `${200 + i * 90}ms` }}
          >
            <p className="font-datos text-3xl text-texto">{stat.value}</p>
            <p className="etiqueta mt-1">{stat.label}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="proximamente">
        <h2 id="proximamente" className="etiqueta mb-4">
          Próximamente
        </h2>
        <div className="grid gap-5 sm:grid-cols-3">
          {COMING_SOON.map((item, i) => (
            <Card key={item.title} delay={400 + i * 120}>
              <p className="font-datos text-[11px] uppercase tracking-[0.18em] text-secundario">{item.tag}</p>
              <h3 className="mt-2 font-titulo text-lg font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-texto-2">{item.text}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
