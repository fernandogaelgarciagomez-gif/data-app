import type { ReactNode } from 'react';

type CardProps = {
  title?: string;
  children: ReactNode;
  className?: string;
  /** Retraso de la animación de entrada, en ms, para que las tarjetas aparezcan una tras otra. */
  delay?: number;
};

export function Card({ title, children, className = '', delay = 0 }: CardProps) {
  return (
    <section className={`tarjeta ${className}`} style={{ animationDelay: `${delay}ms, 0ms` }}>
      <div className="tarjeta-cuerpo p-5">
        {title && <h2 className="etiqueta mb-3">{title}</h2>}
        {children}
      </div>
    </section>
  );
}
