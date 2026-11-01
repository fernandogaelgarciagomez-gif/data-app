import { useEffect, useRef } from 'react';
import { prefersReducedMotion, useSettingsStore } from '../state/settingsStore';

type Star = { x: number; y: number; z: number; speed: number; phase: number };

const STAR_COUNT = 110;

/** Estrellas que suben despacio y titilan, dibujadas en un canvas. */
function Starfield() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Al cambiar Ajustes → Pantalla → Movimiento, las estrellas se vuelven a dibujar quietas o en movimiento
  const motion = useSettingsStore((state) => state.motion);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const stars: Star[] = Array.from({ length: STAR_COUNT }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random(),
      speed: 0.004 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
    }));

    const still = prefersReducedMotion();
    let frame = 0;
    let previous = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(64, now - previous) / 1000;
      previous = now;
      ctx.clearRect(0, 0, width, height);
      for (const star of stars) {
        if (!still) {
          star.y -= star.speed * dt * (0.4 + star.z);
          if (star.y < -0.02) {
            star.y = 1.02;
            star.x = Math.random();
          }
        }
        const twinkle = 0.55 + 0.45 * Math.sin(now / 700 + star.phase);
        const size = 0.4 + star.z * 1.6;
        ctx.globalAlpha = (0.25 + star.z * 0.6) * twinkle;
        ctx.fillStyle = star.z > 0.8 ? '#ff4fd8' : star.z > 0.55 ? '#b46cff' : '#e9e0ff';
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [motion]);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

/** Fondo fijo: nebulosas que se mueven, estrellas, piso de cuadrícula en perspectiva y líneas de escaneo. */
export function SciFiBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Nebulosas */}
      <div
        className="absolute -left-[20vw] -top-[25vh] h-[80vh] w-[70vw] rounded-full opacity-60 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgb(140 60 255 / 0.55), transparent 65%)',
          animation: 'nebulosa 22s ease-in-out infinite',
        }}
      />
      <div
        className="absolute -right-[15vw] top-[20vh] h-[70vh] w-[60vw] rounded-full opacity-50 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgb(255 79 216 / 0.35), transparent 65%)',
          animation: 'nebulosa 28s ease-in-out infinite reverse',
        }}
      />
      <div
        className="absolute bottom-[-30vh] left-[25vw] h-[60vh] w-[50vw] rounded-full opacity-40 blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgb(66 232 255 / 0.25), transparent 65%)',
          animation: 'nebulosa 34s ease-in-out infinite',
        }}
      />

      <Starfield />

      {/* Piso de cuadrícula en perspectiva que avanza hacia ti */}
      <div className="absolute inset-x-0 bottom-0 h-[45vh] [perspective:500px]">
        <div
          className="absolute inset-x-[-50%] bottom-[-10%] h-[160%] origin-bottom"
          style={{
            transform: 'rotateX(72deg)',
            backgroundImage:
              'linear-gradient(rgb(180 108 255 / 0.35) 1px, transparent 1px), linear-gradient(90deg, rgb(180 108 255 / 0.35) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            animation: 'avanzar-piso 3s linear infinite',
            maskImage: 'linear-gradient(to top, black 10%, transparent 85%)',
            WebkitMaskImage: 'linear-gradient(to top, black 10%, transparent 85%)',
          }}
        />
      </div>

      {/* Líneas de escaneo y viñeta */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'repeating-linear-gradient(0deg, #fff 0 1px, transparent 1px 3px)' }}
      />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at center, transparent 50%, rgb(8 5 15 / 0.85))' }} />
    </div>
  );
}
