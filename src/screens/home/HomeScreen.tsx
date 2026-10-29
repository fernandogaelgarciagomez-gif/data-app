import { ButtonLink } from '../../ui/Button';
import { Card } from '../../ui/Card';

const COMING_SOON = [
  { title: 'Ruta de lecciones', text: '10 unidades desde cero, guiadas por Bit.' },
  { title: 'Biblioteca', text: 'Canciones de dominio público y tus propias partituras.' },
  { title: 'Herramientas', text: 'Metrónomo, detector de acordes y entrenamiento de oído.' },
];

export function HomeScreen() {
  return (
    <div className="space-y-10">
      <section className="max-w-2xl space-y-5 pt-6">
        <p className="etiqueta">Prototipo · semana 1</p>
        <h1 className="font-titulo text-5xl font-bold tracking-[0.2em]">DATA</h1>
        <p className="text-xl text-texto">Un maestro de piano gratuito que escucha lo que tocas.</p>
        <p className="text-texto-2">
          Conecta tu teclado por USB y aprende desde cero: la app reconoce cada tecla, la dibuja en la partitura y te
          dice si fue la nota correcta y a tiempo.
        </p>
        <ButtonLink to="/conexion">Probar mi teclado</ButtonLink>
      </section>

      <section aria-labelledby="proximamente">
        <h2 id="proximamente" className="etiqueta mb-3">
          Próximamente
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {COMING_SOON.map((item) => (
            <Card key={item.title}>
              <h3 className="font-titulo text-lg font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-texto-2">{item.text}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
