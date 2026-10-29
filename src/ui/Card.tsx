import type { ReactNode } from 'react';

type CardProps = {
  title?: string;
  children: ReactNode;
  className?: string;
};

export function Card({ title, children, className = '' }: CardProps) {
  return (
    <section className={`tarjeta ${className}`}>
      <div className="tarjeta-cuerpo p-5">
        {title && <h2 className="etiqueta mb-3">{title}</h2>}
        {children}
      </div>
    </section>
  );
}
