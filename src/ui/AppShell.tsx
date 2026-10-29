import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { ConnectionBadge } from './ConnectionBadge';
import { SciFiBackground } from './SciFiBackground';

const navClass = ({ isActive }: { isActive: boolean }) =>
  `group relative py-1 font-datos text-xs uppercase tracking-[0.18em] transition-colors ${
    isActive ? 'text-texto' : 'text-texto-2 hover:text-texto'
  }`;

function NavItem({ to, end, children }: { to: string; end?: boolean; children: string }) {
  return (
    <NavLink to={to} end={end} className={navClass}>
      {({ isActive }) => (
        <>
          {children}
          <span
            className={`absolute -bottom-0.5 left-0 h-px bg-gradient-to-r from-primario to-secundario transition-all duration-300 ${
              isActive ? 'w-full shadow-[0_0_8px_var(--color-primario)]' : 'w-0 group-hover:w-full'
            }`}
          />
        </>
      )}
    </NavLink>
  );
}

export function AppShell() {
  const { pathname } = useLocation();

  return (
    <div className="relative flex min-h-screen flex-col">
      <SciFiBackground />

      <header className="sticky top-0 z-30 border-b border-linea/70 bg-fondo/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-8 px-4 py-3">
          <Link to="/" className="group flex items-center gap-2" aria-label="Data, inicio">
            <span className="relative flex size-7 items-center justify-center">
              <span className="absolute inset-0 rotate-45 rounded-[4px] border border-primario/70 transition-transform duration-500 group-hover:rotate-[225deg]" />
              <span className="size-2 rounded-full bg-secundario shadow-[0_0_10px_var(--color-secundario)]" />
            </span>
            <span className="texto-neon font-titulo text-xl font-bold tracking-[0.35em] animate-parpadeo">DATA</span>
          </Link>
          <nav className="flex gap-6" aria-label="Principal">
            <NavItem to="/" end>
              Inicio
            </NavItem>
            <NavItem to="/conexion">Mi teclado</NavItem>
          </nav>
          <div className="ml-auto">
            <ConnectionBadge />
          </div>
        </div>
        {/* Línea de luz que recorre el borde inferior */}
        <div className="h-px w-full overflow-hidden">
          <div
            className="h-px w-1/3 bg-gradient-to-r from-transparent via-primario to-transparent"
            style={{ animation: 'barrido-horizontal 5s linear infinite' }}
          />
        </div>
      </header>

      {/* Barrido de escaneo al cambiar de pantalla */}
      <div
        key={`barrido-${pathname}`}
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 bg-gradient-to-b from-transparent via-primario/25 to-transparent"
        style={{ animation: 'barrido 0.9s ease-out forwards' }}
        aria-hidden="true"
      />

      <main key={pathname} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 animate-entrar">
        <Outlet />
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-6 font-datos text-[11px] uppercase tracking-[0.2em] text-texto-2/60">
        Data · prototipo v0.1 · gratis y en español
      </footer>
    </div>
  );
}
