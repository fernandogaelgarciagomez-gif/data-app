import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

type Variant = 'primary' | 'secondary';

const STYLES: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-primario to-secundario text-fondo font-semibold animate-latido hover:brightness-110 hover:-translate-y-0.5 disabled:opacity-40 disabled:animate-none',
  secondary:
    'border border-linea bg-superficie/60 text-texto hover:border-primario hover:text-primario hover:shadow-[0_0_14px_rgb(180_108_255/0.3)] disabled:opacity-40',
};

const BASE =
  'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-md px-5 py-2.5 text-sm transition duration-200';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button type="button" data-sonido={variant === 'primary' ? 'confirmar' : undefined} className={`${BASE} ${STYLES[variant]} ${className}`} {...props} />;
}

type ButtonLinkProps = { to: string; variant?: Variant; children: ReactNode };

export function ButtonLink({ to, variant = 'primary', children }: ButtonLinkProps) {
  return (
    <Link to={to} data-sonido={variant === 'primary' ? 'confirmar' : undefined} className={`${BASE} ${STYLES[variant]}`}>
      {children}
    </Link>
  );
}
