import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';
import { Card } from './Card';

type ErrorBoundaryProps = {
  /** Lo que identifica la pantalla (la ruta): al cambiar, se vuelve a intentar. */
  resetKey: string;
  children: ReactNode;
};
type ErrorBoundaryState = { error: Error | null; resetKey: string };

// Como lo dicen Chrome, Firefox y Safari cuando no llega el archivo de una pantalla, y Vite cuando no llega su CSS
const MISSING_FILE = /dynamically imported module|Importing a module script failed|Unable to preload CSS/i;

/**
 * El archivo de la pantalla no se pudo descargar: casi siempre es de una versión que ya no está en el servidor.
 * React guarda ese fallo, así que volver a dibujar no lo arregla: solo recargar.
 */
export function isMissingFile(error: unknown): boolean {
  return error instanceof Error && MISSING_FILE.test(error.message);
}

/**
 * Si una pantalla falla al dibujarse, muestra un aviso en su lugar y deja viva la barra de pestañas.
 * Sin esto, React desmonta toda la app y queda la página en blanco. El caso más común es abrir una pantalla
 * después de una actualización, cuando su archivo viejo ya no está en el servidor: recargar lo arregla.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { error };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: ErrorBoundaryState): ErrorBoundaryState | null {
    return props.resetKey === state.resetKey ? null : { error: null, resetKey: props.resetKey };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('La pantalla falló al dibujarse', info.componentStack);
    // Sigue contando como error no atrapado: lo ven la consola y las pruebas de interfaz (e2e/support.ts)
    if (typeof reportError === 'function') reportError(error);
  }

  override render() {
    if (!this.state.error) return this.props.children;
    const missingFile = isMissingFile(this.state.error);
    return (
      <Card className="mx-auto mt-6 w-full max-w-lg">
        <div role="alert" className="flex flex-col items-center gap-4 py-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-full border border-tarde/60 font-datos text-xl text-tarde">!</span>
          <h1 className="font-titulo text-2xl font-semibold">
            {missingFile ? 'Esta pantalla no se pudo descargar' : 'Esta pantalla tuvo un problema'}
          </h1>
          <p className="text-texto-2">
            {missingFile
              ? 'Tu progreso está guardado. Puede haber una versión nueva de Data Piano o faltar internet: recarga la página.'
              : 'Tu progreso está guardado. Inténtalo otra vez; si sigue igual, recarga la página.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            {!missingFile && <Button onClick={() => this.setState({ error: null })}>Intentar otra vez</Button>}
            <Button variant={missingFile ? 'primary' : 'secondary'} onClick={() => window.location.reload()}>
              Recargar la página
            </Button>
          </div>
        </div>
      </Card>
    );
  }
}
