import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useSettingsStore } from '../state/settingsStore';
import { BottomNav } from './BottomNav';
import { ConnectionBadge } from './ConnectionBadge';
import { pauseWhilePlaying, useLightEffects, useSlowStore, watchSpeed } from './effects';
import { ErrorBoundary } from './ErrorBoundary';
import { keepAwake } from './keepAwake';
import { KeyboardLostBanner } from './KeyboardLostBanner';
import { SoundBlockedBanner } from './SoundBlockedBanner';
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

/** Efectos ligeros en toda la página si se eligieron o si, en automático, el equipo va lento. */
function useEffectsLevel() {
  const light = useLightEffects();
  const watching = useSettingsStore((state) => state.effects) === 'auto' && !light;
  useEffect(() => {
    if (light) document.documentElement.dataset.efectos = 'ligeros';
    else delete document.documentElement.dataset.efectos;
  }, [light]);
  useEffect(() => pauseWhilePlaying(), []);
  useEffect(() => (watching ? watchSpeed(() => useSlowStore.setState({ slow: true })) : undefined), [watching]);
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
      className="flex min-w-0 flex-1 gap-0.5 self-end parado:invisible overflow-x-auto overflow-y-hidden [scrollbar-width:none]"
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      aria-label="Secciones"
    >
      {SECTIONS.map((item) => (
        <SectionTab key={item.to} {...item} />
      ))}
    </nav>
  );
}

/** Engrane de Ajustes, a la derecha de la barra. */
function SettingsLink() {
  return (
    <NavLink
      to="/ajustes"
      aria-label="Ajustes"
      title="Ajustes"
      className={({ isActive }) =>
        `flex size-9 items-center justify-center rounded-md border text-lg transition hover:border-primario hover:text-texto hover:shadow-[0_0_14px_rgb(180_108_255/0.3)] ${
          isActive ? 'border-primario bg-primario/15 text-texto' : 'border-linea bg-superficie/60 text-texto-2'
        }`
      }
    >
      <span aria-hidden="true">⚙</span>
    </NavLink>
  );
}

export function AppShell() {
  const { pathname, search } = useLocation();
  const section = pathname.split('/')[1] ?? '';
  // Modo exposición: sin pestañas, para que una visita no se salga a otra pantalla
  const kiosk = section === 'exposicion';
  // Dentro de una lección o una canción: en un celular, ese espacio es para tocar (la pantalla ya trae cómo regresar)
  const inside = pathname.split('/').filter(Boolean).length > 1;
  // Tocar libre acostado también necesita el alto; se sale con las pestañas de Ejercicios
  const playing = inside || (section === 'ejercicios' && new URLSearchParams(search).get('vista') === 'libre');
  // Donde se toca, la pantalla no se apaga; al salir de ahí también se deja la pantalla completa
  const practicing = kiosk || inside || section === 'ejercicios' || section === 'metronomo';
  useEffect(() => (practicing ? keepAwake() : undefined), [practicing]);
  useEffect(() => {
    if (!practicing && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, [practicing]);
  useScreenSettings();
  useEffectsLevel();
  // El título de la pestaña del navegador dice en qué sección estás: se ve en el historial y lo anuncian los lectores de pantalla
  useEffect(() => {
    document.title = pageTitle(pathname);
  }, [pathname]);
  // Toda pantalla ocupa justo la ventana: nunca hay scroll de página. Lo que no cabe se desplaza dentro de su panel.
  return (
    <div className="relative flex h-dvh flex-col overflow-hidden">
      <SciFiBackground />

      {/* Para quien navega con el teclado de la computadora: brinca las pestañas. Solo se ve al recibir el foco. */}
      <button
        type="button"
        onClick={() => document.getElementById('contenido')?.focus()}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:border focus:border-acento focus:bg-fondo focus:px-4 focus:py-2 focus:text-sm focus:text-texto"
        data-sonido="no"
      >
        Saltar al contenido
      </button>

      {!kiosk && <header className={`relative z-30 shrink-0 border-b border-linea/70 bg-fondo/60 backdrop-blur-md ${playing ? 'acostado:hidden' : ''}`}>
        <div className="mx-auto flex max-w-[84rem] items-center gap-4 px-4 pt-3 celular:gap-3 celular:pt-2">
          <Link to="/" className="group flex items-center gap-2 pb-3 celular:pb-2" aria-label="Data Piano, inicio">
            <span className="relative flex size-7 items-center justify-center">
              <span className="absolute inset-0 rotate-45 rounded-[4px] border border-primario/70 transition-transform duration-500 group-hover:rotate-[225deg]" />
              <span className="size-2 rounded-full bg-secundario shadow-[0_0_10px_var(--color-secundario)]" />
            </span>
            <span className="texto-neon font-titulo text-xl font-bold tracking-[0.2em] whitespace-nowrap animate-parpadeo acostado:hidden">DATA PIANO</span>
          </Link>
          <SectionNav pathname={pathname} />
          <div className="flex items-center gap-3 pb-3 celular:pb-2">
            <ProfileBadge />
            <ConnectionBadge />
            <SettingsLink />
          </div>
        </div>
        {/* Línea de luz que recorre el borde inferior */}
        <div className="h-px w-full overflow-hidden">
          <div
            className="adorno h-px w-1/3 bg-gradient-to-r from-transparent via-primario to-transparent"
            style={{ animation: 'barrido-horizontal 5s linear infinite' }}
          />
        </div>
      </header>}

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
        className="mx-auto flex min-h-0 w-full max-w-[84rem] flex-1 flex-col px-4 py-4 outline-none celular:px-3 celular:py-2 animate-entrar"
      >
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<p className="font-datos text-sm text-texto-2">Cargando…</p>}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      {!kiosk && !inside && <BottomNav />}

      <Toasts />
      <UpdateBanner />
      <KeyboardLostBanner />
      <SoundBlockedBanner />
      {!kiosk && <ProfilePicker />}
    </div>
  );
}
