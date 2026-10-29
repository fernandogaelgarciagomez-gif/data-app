const SYMBOLS: Record<string, string> = { oso: 'ʕ•ᴥ•ʔ', estrella: '★', cohete: '🚀', nota: '♪', rayo: 'ϟ', luna: '☾' };

/** Avatar de un perfil: un símbolo en un círculo de luz. */
export function Avatar({ name, className = 'size-10 text-xl' }: { name: string; className?: string }) {
  const symbol = SYMBOLS[name] ?? '♪';
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full border-2 border-primario/70 bg-gradient-to-b from-superficie-2 to-fondo text-acento shadow-[0_0_20px_rgb(180_108_255/0.35)] ${className}`}
      aria-hidden="true"
    >
      <span className={name === 'oso' ? 'text-[0.45em] font-datos' : ''}>{symbol}</span>
    </span>
  );
}
