import { ButtonLink } from './Button';
import { Card } from './Card';

type NoticeProps = {
  title: string;
  text?: string;
  back: { to: string; label: string };
  icon?: string;
};

/** Aviso a pantalla completa cuando no se puede abrir algo: no existe o todavía tiene candado. */
export function Notice({ title, text, back, icon = '?' }: NoticeProps) {
  return (
    <Card className="mx-auto mt-6 w-full max-w-lg">
      <div className="flex flex-col items-center gap-4 py-4 text-center">
        <span className="flex size-12 items-center justify-center rounded-full border border-primario/60 font-datos text-xl text-primario shadow-[0_0_18px_rgb(180_108_255/0.35)]">
          {icon}
        </span>
        <h1 className="font-titulo text-2xl font-semibold">{title}</h1>
        {text && <p className="text-texto-2">{text}</p>}
        <ButtonLink to={back.to} variant="secondary">
          ← {back.label}
        </ButtonLink>
      </div>
    </Card>
  );
}
