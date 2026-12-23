import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { BOTTOM_SECTIONS, MORE_SECTIONS } from './sections';

const ITEM = 'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-sm tracking-tighter transition-colors';

/** Secciones abajo, al alcance del pulgar: solo en un celular parado, donde las pestañas no caben arriba. */
export function BottomNav() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const inMore = MORE_SECTIONS.some((item) => pathname.startsWith(item.to));

  return (
    <nav className="relative z-30 hidden shrink-0 border-t border-linea bg-fondo parado:flex" aria-label="Secciones">
      {BOTTOM_SECTIONS.map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `${ITEM} ${isActive ? 'text-primario' : 'text-texto-2'}`}>
          <span aria-hidden="true" className="text-lg leading-none">
            {item.icon}
          </span>
          <span className="max-w-full truncate">{item.label}</span>
        </NavLink>
      ))}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${ITEM} ${inMore || open ? 'text-primario' : 'text-texto-2'}`}>
        <span aria-hidden="true" className="text-lg leading-none">
          ⋯
        </span>
        Más
      </button>
      {open && (
        <>
          <button type="button" aria-label="Cerrar el menú" className="fixed inset-0 -z-10 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute bottom-full right-2 mb-2 flex w-48 flex-col overflow-hidden rounded-md border border-linea bg-superficie-2">
            {MORE_SECTIONS.map((item) => (
              <Link key={item.to} to={item.to} className="px-4 py-3 text-base hover:text-primario">
                {item.label}
              </Link>
            ))}
          </div>
        </>
      )}
    </nav>
  );
}
