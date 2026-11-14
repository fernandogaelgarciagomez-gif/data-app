import { chooseProfile, toastError, useProgressStore } from '../progress/progress';
import { Avatar } from './Avatar';

/** Avisos de logros, abajo a la derecha. */
export function Toasts() {
  const toasts = useProgressStore((state) => state.toasts);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="tarjeta animate-entrar">
          <div className="tarjeta-cuerpo flex items-center gap-3 px-4 py-3">
            <span className="text-xl text-tarde drop-shadow-[0_0_8px_var(--color-tarde)]">★</span>
            <span className="text-sm">{toast.text}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Selector de perfil al abrir la app, cuando hay más de uno (tipo Netflix). */
export function ProfilePicker() {
  const { needsPicker, profiles } = useProgressStore();
  if (!needsPicker) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-fondo/90 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="quien-toca">
      <div className="space-y-8 text-center">
        <h2 id="quien-toca" className="texto-neon font-titulo text-4xl font-bold">
          ¿Quién va a tocar?
        </h2>
        <div className="flex flex-wrap justify-center gap-6">
          {profiles.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => void chooseProfile(profile.id!).catch(toastError('No se pudo abrir ese perfil.'))}
              className="group flex w-32 flex-col items-center gap-3 rounded-lg p-3 transition hover:bg-superficie-2/60"
            >
              <Avatar name={profile.avatar} className="size-24 text-5xl transition group-hover:scale-105" />
              <span className="font-titulo text-lg">{profile.nombre}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
