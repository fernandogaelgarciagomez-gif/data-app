import { Link, NavLink, Outlet } from 'react-router';
import { ConnectionBadge } from './ConnectionBadge';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm ${isActive ? 'text-primario' : 'text-texto-2 hover:text-texto'}`;

export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-linea bg-fondo/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <Link to="/" className="font-titulo text-xl font-bold tracking-[0.3em] text-texto" aria-label="Data, inicio">
            DATA
          </Link>
          <nav className="flex gap-5" aria-label="Principal">
            <NavLink to="/" end className={navClass}>
              Inicio
            </NavLink>
            <NavLink to="/conexion" className={navClass}>
              Mi teclado
            </NavLink>
          </nav>
          <div className="ml-auto">
            <ConnectionBadge />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
