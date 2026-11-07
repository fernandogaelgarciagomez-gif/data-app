// Campo "Nombre de la pieza" antes de guardar algo en Tus partituras (MP3 a piano, video a partitura).
import { MAX_TITLE } from '../import/title';

export function TitleField({ value, placeholder, onChange }: { value: string; placeholder: string; onChange: (value: string) => void }) {
  return (
    <label className="flex w-full max-w-md flex-col gap-1.5">
      <span className="etiqueta">Nombre de la pieza</span>
      <input
        type="text"
        value={value}
        maxLength={MAX_TITLE}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="rounded border border-linea bg-fondo/60 px-3 py-2"
      />
    </label>
  );
}
