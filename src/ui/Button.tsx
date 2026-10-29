import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router';

type Variant = 'primary' | 'secondary';

const STYLES: Record<Variant, string> = {
  primary:
    'bg-primario text-fondo font-medium hover:shadow-[0_0_18px_rgb(51_230_255/0.45)] disabled:opacity-40 disabled:shadow-none',
  secondary: 'border border-linea text-texto hover:border-primario hover:text-primario disabled:opacity-40',
};

const BASE = 'inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm transition';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return <button type="button" className={`${BASE} ${STYLES[variant]} ${className}`} {...props} />;
}

type ButtonLinkProps = { to: string; variant?: Variant; children: ReactNode };

export function ButtonLink({ to, variant = 'primary', children }: ButtonLinkProps) {
  return (
    <Link to={to} className={`${BASE} ${STYLES[variant]}`}>
      {children}
    </Link>
  );
}
