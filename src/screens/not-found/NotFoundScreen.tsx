import { ButtonLink } from '../../ui/Button';

export function NotFoundScreen() {
  return (
    <div className="space-y-4 pt-10 text-center">
      <p className="font-datos text-6xl text-primario">404</p>
      <h1 className="font-titulo text-2xl font-semibold">Esta página no existe</h1>
      <ButtonLink to="/">Volver al inicio</ButtonLink>
    </div>
  );
}
