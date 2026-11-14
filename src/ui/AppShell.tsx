import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useSettingsStore } from '../state/settingsStore';
import { APP_VERSION } from '../version';
import { ConnectionBadge } from './ConnectionBadge';
import { ErrorBoundary } from './ErrorBoundary';
import { KeyboardLostBanner } from './KeyboardLostBanner';
import { ProfileBadge } from './ProfileBadge';
import { ProfilePicker, Toasts } from './ProgressOverlay';
import { UpdateBanner } from './UpdateBanner';
import { SciFiBackground } from './SciFiBackground';
import { SECTIONS, pageTitle } from './sections';

// Ancho de la orilla desvanecida de las pestañas, en px
const FADE = 24;

function SectionTab({ to, label, end }: { to: string; label: string; end?: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative shrink-0 rounded-t-md px-2 py-2.5 font-datos text-sm uppercase tracking-[0.02em] transition-colors ${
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

/** Tamaño de texto y movimiento de Ajustes → Pantalla, aplicados a toda la página. */
function useScreenSettings() {
  const textScale = useSettingsStore((state) => state.textScale);
  const motion = useSettingsStore((state) => state.motion);
  useEffect(() => {
    document.documentElement.style.fontSize = `${textScale}%`;
  }, [textScale]);
  useEffect(() => {
    if (motion === 'calm') document.documentElement.dataset.movimiento = 'tranquilo';
    else delete document.documentElement.dataset.movimiento;
  }, [motion]);
}

/** Desplaza las pestañas lo justo para que la activa se vea completa, fuera de la orilla desvanecida. */
function revealActive(nav: HTMLElement) {
  const tab = nav.querySelector('[aria-current="page"]');
  if (!tab) return;
  const box = nav.getBoundingClientRect();
  const target = tab.getBoundingClientRect();
  if (target.left < box.left + FADE) nav.scrollLeft -= box.left + FADE - target.left;
  else if (target.right > box.right - FADE) nav.scrollLeft += target.right - (box.right - FADE);
}

/** Pestañas de secciones: si no caben, se desvanecen en la orilla donde hay más y la activa queda a la vista. */
function SectionNav({ pathname }: { pathname: string }) {
  const nav = useRef<HTMLElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const element = nav.current;
    if (!element) return;
    const update = () =>
      setEdges({
        left: element.scrollLeft > 1,
        right: element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
      });
    const onResize = () => {
      revealActive(element);
      update();
    };
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(onResize);
    observer.observe(element);
    return () => {
      element.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    // Después del primer dibujo: antes, el ancho de las pestañas todavía puede cambiar
    const frame = requestAnimationFrame(() => nav.current && revealActive(nav.current));
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  const mask = `linear-gradient(to right, ${edges.left ? 'transparent' : 'black'}, black ${FADE}px, black calc(100% - ${FADE}px), ${edges.right ? 'transparent' : 'black'})`;

  return (
    <nav
      ref={nav}
      className="flex min-w-0 flex-1 gap-0.5 self-end overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      aria-label="Secciones"
    >
      {SECTIONS.map((item) => (
        <SectionTab key={item.to} {...item} />
      ))}
    </nav>
  );
}

export function AppShell() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[1] ?? '';
  useScreenSettings();
  // El título de la pestaña del navegador dice en qué sección estás: se ve en el historial y lo anuncian los lectores de pantalla
  useEffect(() => {
    document.title = pageTitle(pathname);
  }, [pathname]);
  // Una partitura o una lección abierta ocupa justo la pantalla: sin scroll de página ni pie.
  const fitScreen = /^\/(partituras|lecciones)\/[^/]+/.test(pathname);

  return (
    <div className={`relative flex flex-col ${fitScreen ? 'h-dvh' : 'min-h-screen'}`}>
      <SciFiBackground />

      {/* Para quien navega con el teclado de la computadora: brinca las nueve pestañas. Solo se ve al recibir el foco. */}
      <button
        type="button"
        onClick={() => document.getElementById('contenido')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:border focus:border-acento focus:bg-fondo focus:px-4 focus:py-2 focus:text-sm focus:text-texto"
        data-sonido="no"
      >
        Saltar al contenido
      </button>

      <header className="sticky top-0 z-30 border-b border-linea/70 bg-fondo/60 backdrop-blur-md">
        <div className="mx-auto flex max-w-[84rem] items-center gap-4 px-4 pt-3">
          <Link to="/" className="group flex items-center gap-2 pb-3" aria-label="Data Piano, inicio">
            <span className="relative flex size-7 items-center justify-center">
              <span className="absolute inset-0 rotate-45 rounded-[4px] border border-primario/70 transition-transform duration-500 group-hover:rotate-[225deg]" />
              <span className="size-2 rounded-full bg-secundario shadow-[0_0_10px_var(--color-secundario)]" />
            </span>
            <span className="texto-neon font-titulo text-xl font-bold tracking-[0.2em] whitespace-nowrap animate-parpadeo">DATA PIANO</span>
          </Link>
          <SectionNav pathname={pathname} />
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
        id="contenido"
        tabIndex={-1}
        className={`mx-auto w-full max-w-6xl flex-1 px-4 outline-none animate-entrar ${fitScreen ? 'flex min-h-0 flex-col py-4' : 'py-8'}`}
      >
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <Toasts />
      <UpdateBanner />
      <KeyboardLostBanner />
      <ProfilePicker />

      {!fitScreen && (
        <footer className="mx-auto w-full max-w-6xl px-4 pb-6 font-datos text-sm uppercase tracking-[0.1em] text-texto-2/60">
          Data Piano · prototipo v{APP_VERSION} · gratis y en español · sonido de piano: Salamander Grand Piano (CC-BY 3.0)
        </footer>
      )}
    </div>
  );
}
