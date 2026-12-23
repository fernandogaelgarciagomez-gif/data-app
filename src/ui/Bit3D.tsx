// Bit en 3D (docs/modulos/11-mascota-y-narracion.md). three.js se descarga aparte, solo aquí: mientras carga,
// o si el navegador no tiene WebGL, se ve el boceto 2D. Asiente con cada nota, reacciona a lo que avisan las
// pantallas (src/ui/bit3d/reactions.ts), mueve la boca cuando habla la voz de Bit y despierta si tocas.
import { useEffect, useRef, useState } from 'react';
import { midiBus } from '../midi/bus';
import { prefersReducedMotion } from '../state/settingsStore';
import { Bit } from './Bit';
import { useLightEffects } from './effects';
import type { BitMood } from './bit3d/parts';
import { whenIdle } from './whenIdle';
import { onBitReaction, onBitTalking } from './bit3d/reactions';
import type { BitScene } from './bit3d/scene';

/** Lo que hace al aparecer: saludar, celebrar (3 estrellas), dar ánimo (menos de 60 %) o estrenar una mejora. */
export type BitIntro = 'wave' | 'celebrate' | 'cheer' | 'upgrade' | 'none';

type Bit3DProps = {
  level?: number;
  mood?: BitMood;
  className?: string;
  /** full: Bit completo · bust: cabeza y hombros (mini Bit mientras tocas). */
  view?: 'full' | 'bust';
  intro?: BitIntro;
  /** Baila con lo que tocas (Tocar libre). */
  dance?: boolean;
  /** Al hacerle clic; si no se pasa, saluda. */
  onClick?: () => void;
  title?: string;
};

export function Bit3D({ level = 0, mood = 'normal', className = 'mx-auto size-72 sm:size-80', view = 'full', intro = 'wave', dance, onClick, title }: Bit3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<BitScene | null>(null);
  const [ready, setReady] = useState(false);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  // Tocar una nota lo despierta hasta que se vuelva a abrir la pantalla
  const [awake, setAwake] = useState(false);
  const current: BitMood = mood === 'sleep' && !awake ? 'sleep' : 'normal';
  const moodRef = useRef(current);
  moodRef.current = current;

  // En un celular, el Bit de Inicio queda más abajo y el de las lecciones no se muestra: no se arma hasta que se vea
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof IntersectionObserver === 'undefined') return setNear(true);
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let cancelled = false;
    // Primero el contenido: armar a Bit ocupa el procesador un momento
    const cancelIdle = whenIdle(() => void import('./bit3d/scene')
      .then(({ createBitScene }) => {
        if (cancelled || !canvasRef.current) return;
        const scene = createBitScene(canvasRef.current, { level, mood: moodRef.current, reducedMotion: prefersReducedMotion(), view, dance, greet: intro === 'wave' });
        sceneRef.current = scene;
        if (intro === 'celebrate') scene.celebrate();
        else if (intro === 'cheer') scene.cheer();
        else if (intro === 'upgrade') scene.upgrade();
        // Mientras la tarjeta gráfica prepara los materiales se sigue viendo el Bit 2D
        void scene.ready.then(() => !cancelled && setReady(true));
      })
      .catch(() => !cancelled && setFailed(true)));
    return () => {
      cancelled = true;
      cancelIdle();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- el nivel y el ánimo se pasan después con setLevel y setMood; la vista y la entrada son de un solo uso
  }, [near]);

  useEffect(() => sceneRef.current?.setLevel(level), [level, ready]);
  useEffect(() => sceneRef.current?.setMood(current), [current, ready]);
  const light = useLightEffects();
  useEffect(() => sceneRef.current?.setLight(light), [light, ready]);

  useEffect(() => {
    const offNote = midiBus.on('noteOn', (event) => {
      if (moodRef.current === 'sleep') {
        setAwake(true);
        sceneRef.current?.celebrate();
      } else sceneRef.current?.note(event.midi);
    });
    const offReaction = onBitReaction((reaction) => {
      const scene = sceneRef.current;
      if (!scene || moodRef.current === 'sleep') return;
      if (reaction === 'good' || reaction === 'miss') scene.react(reaction);
      else if (reaction === 'celebrate') scene.celebrate();
      else if (reaction === 'cheer') scene.cheer();
      else scene.upgrade();
    });
    return () => {
      offNote();
      offReaction();
    };
  }, []);

  // Con la escena lista: si la voz ya estaba hablando, se entera enseguida
  useEffect(() => (ready ? onBitTalking((talking) => sceneRef.current?.setTalking(talking)) : undefined), [ready]);

  if (failed) return <Bit level={level} mood={mood} className={className} />;

  return (
    <div className={`relative ${className}`} aria-hidden="true" title={title}>
      {view === 'full' && <div className="absolute inset-[18%] rounded-full bg-primario/20 blur-3xl" />}
      {!ready && view === 'full' && <Bit level={level} mood={current} className="absolute inset-0 size-full" />}
      <canvas
        ref={canvasRef}
        className={`relative size-full cursor-pointer transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
        onClick={() => (onClick ? onClick() : sceneRef.current?.wave())}
      />
      {ready && current === 'sleep' && (
        <span className="absolute right-[22%] top-[12%] font-datos text-sm text-texto-2" style={{ animation: 'flotar 3s ease-in-out infinite' }}>
          zzz
        </span>
      )}
    </div>
  );
}
