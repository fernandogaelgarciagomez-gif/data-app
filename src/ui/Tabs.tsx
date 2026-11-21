import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

export type TabItem<T extends string> = { id: T; label: string; badge?: ReactNode };

type TabsProps<T extends string> = {
  tabs: TabItem<T>[];
  selected: T;
  onSelect: (id: T) => void;
  label: string;
  /** El panel recibe el alto que sobra (pantallas sin scroll); sin esto, mide lo que mida su contenido. */
  fill?: boolean;
  children: ReactNode;
};

/** Pestañas accesibles: flechas izquierda/derecha, Inicio y Fin para moverse entre ellas. */
export function Tabs<T extends string>({ tabs, selected, onSelect, label, fill = false, children }: TabsProps<T>) {
  const baseId = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.id === selected);
    const moves: Record<string, number> = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + tabs.length) % tabs.length;
    onSelect(tabs[next].id);
    buttons.current[next]?.focus();
  };

  return (
    <div className={fill ? 'flex min-h-0 flex-1 flex-col' : undefined}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex shrink-0 gap-1 overflow-x-auto overflow-y-hidden border-b border-linea"
      >
        {tabs.map((tab, i) => {
          const active = tab.id === selected;
          return (
            <button
              key={tab.id}
              ref={(element) => {
                buttons.current[i] = element;
              }}
              id={`${baseId}-tab-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={active}
              aria-controls={`${baseId}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => onSelect(tab.id)}
              className={`relative flex shrink-0 items-center gap-2 px-4 py-2.5 font-datos text-sm uppercase tracking-[0.1em] transition-colors ${
                active ? 'text-texto' : 'text-texto-2 hover:text-texto'
              }`}
            >
              {tab.badge}
              {tab.label}
              <span
                className={`absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-gradient-to-r from-primario to-secundario transition-all duration-300 ${
                  active ? 'opacity-100 shadow-[0_0_10px_var(--color-primario)]' : 'scale-x-0 opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>
      <div
        key={selected}
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${selected}`}
        className={`animate-entrar ${fill ? 'flex min-h-0 flex-1 flex-col pt-3' : 'pt-5'}`}
      >
        {children}
      </div>
    </div>
  );
}
