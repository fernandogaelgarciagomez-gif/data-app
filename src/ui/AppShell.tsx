import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { ConnectionBadge } from './ConnectionBadge';
import { ProfileBadge } from './ProfileBadge';
import { ProfilePicker, Toasts } from './ProgressOverlay';
import { UpdateBanner } from './UpdateBanner';
import { SciFiBackground } from './SciFiBackground';

// Una pestaña por sección de la app
const SECTIONS = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/lecciones', label: 'Lecciones' },
  { to: '/partituras', label: 'Partituras' },
  { to: '/libre', label: 'Tocar libre' },
  { to: '/herramientas', label: 'Herramientas' },
  { to: '/metronomo', label: 'Metrónomo' },
  { to: '/progreso', label: 'Progreso' },
  { to: '/conexion', label: 'Mi teclado' },
  { to: '/ajustes', label: 'Ajustes' },
];

function SectionTab({ to, label, end }: { to: string; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative shrink-0 rounded-t-md px-2 py-2.5 font-datos text-[11px] uppercase tracking-[0.08em] transition-colors ${
          isActive
            ? 'bg-gradient-to-b from-primario/20 to-transparent text-texto'
            : 'text-texto-2 hover:bg-superficie-2/50 hover:text-texto'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {label}
          <span
            className={`absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-gradient-to-r from-primario to-secundario transition-all duration-300 ${
              isActive ? 'opacity-100 shadow-[0_0_10px_var(--color-primario)]' : 'scale-x-0 opacity-0'
            }`}
          />
        </>
      )}
    </NavLink>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[1] ?? '';
  // Una partitura o una lección abierta ocupa justo la pantalla: sin scroll de página ni pie.
  const fitScreen = /^\/(partituras|lecciones)\/[^/]+/.test(pathname);

  return (
    <div className={`relative flex flex-col ${fitScreen ? 'h-dvh' : 'min-h-screen'}`}>
      <SciFiBackground />

      <header className="sticky top-0 z-30 border-b border-linea/70 bg-fondo/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 pt-3">
          <Link to="/" className="group flex items-center gap-2 pb-3" aria-label="Data, inicio">
            <span className="relative flex size-7 items-center justify-center">
              <span className="absolute inset-0 rotate-45 rounded-[4px] border border-primario/70 transition-transform duration-500 group-hover:rotate-[225deg]" />
              <span className="size-2 rounded-full bg-secundario shadow-[0_0_10px_var(--color-secundario)]" />
            </span>
            <span className="texto-neon font-titulo text-xl font-bold tracking-[0.35em] animate-parpadeo">DATA</span>
          </Link>
          <nav className="flex min-w-0 flex-1 gap-0.5 self-end overflow-x-auto overflow-y-hidden [scrollbar-width:none]" aria-label="Secciones">
            {SECTIONS.map((item) => (
              <SectionTab key={item.to} {...item} />
            ))}
          </nav>
          <div className="flex items-center gap-3 pb-3">
            <ProfileBadge />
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

      {/* Barrido de escaneo al cambiar de sección */}
      <div
        key={`barrido-${section}`}
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 bg-gradient-to-b from-transparent via-primario/25 to-transparent"
        style={{ animation: 'barrido 0.9s ease-out forwards' }}
        aria-hidden="true"
      />

      <main
        key={section}
        className={`mx-auto w-full max-w-6xl flex-1 px-4 animate-entrar ${fitScreen ? 'flex min-h-0 flex-col py-4' : 'py-8'}`}
      >
        <Outlet />
      </main>

      <Toasts />
      <UpdateBanner />
      <ProfilePicker />

      {!fitScreen && (
        <footer className="mx-auto w-full max-w-6xl px-4 pb-6 font-datos text-[11px] uppercase tracking-[0.2em] text-texto-2/60">
          Data · prototipo v0.2 · gratis y en español · sonido de piano: Salamander Grand Piano (CC-BY 3.0)
        </footer>
      )}
    </div>
  );
}
