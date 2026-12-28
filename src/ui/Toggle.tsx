type ToggleProps<T extends string | number> = {
  label: string;
  value: T;
  options: { value: T; text: string }[];
  onChange: (value: T) => void;
  /** Sin el letrero a la vista (los lectores de pantalla sí lo leen), para una fila de botones. */
  bare?: boolean;
};

/** Grupo de botones donde solo uno está activo. */
export function Toggle<T extends string | number>({ label, value, options, onChange, bare = false }: ToggleProps<T>) {
  return (
    // min-w-0: un fieldset no se encoge por debajo de su contenido y, con texto grande, se encimaba con el de al lado
    <fieldset className={`flex flex-col gap-1.5 ${bare ? 'shrink-0' : 'min-w-0'}`}>
      <legend className={bare ? 'sr-only' : 'etiqueta mb-1.5'}>{label}</legend>
      <div className="flex flex-wrap rounded-md border border-linea bg-fondo/40 p-0.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 whitespace-nowrap rounded px-3 py-1.5 text-sm transition ${
              value === option.value
                ? 'bg-gradient-to-r from-primario/25 to-secundario/20 text-texto shadow-[inset_0_0_0_1px_rgb(180_108_255/0.6)]'
                : 'text-texto-2 hover:text-texto'
            }`}
          >
            {option.text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
