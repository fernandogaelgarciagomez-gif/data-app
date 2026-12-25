// Bit en 3D (docs/modulos/11-mascota-y-narracion.md): el oso androide armado con figuras de three.js en el código,
// sin modelo de Blender. Lo carga src/ui/Bit3D.tsx solo cuando hace falta; sin WebGL se queda el boceto 2D.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BLACK_AFTER_WHITE, bitParts, floatingKey, type BitMood, type BitParts } from './parts';

// Colores de src/index.css
const PRIMARIO = 0xb46cff;
const SECUNDARIO = 0xff4fd8;
const ACENTO = 0x42e8ff;
const OK = 0x3dffa2;
const TARDE = 0xffc23d;
const OMITIDA = 0x5e5675;
const PLACA = 0x2a2140;
const PLACA_CLARA = 0x3d3260;
const UNION = 0x140d24;
const TECLA_BLANCA = 0xe4def5;
const TECLA_NEGRA = 0x1c1430;

export type BitSceneOptions = {
  level: number;
  mood: BitMood;
  reducedMotion: boolean;
  /** full: Bit completo · bust: cabeza y hombros, para el mini Bit mientras tocas. */
  view?: 'full' | 'bust';
  /** Saluda con la mano al aparecer (salvo dormido). */
  greet?: boolean;
  /** Baila con lo que tocas: un saltito por nota y un brazo arriba, alternando lados (Tocar libre). */
  dance?: boolean;
};

export type BitScene = {
  /** Se cumple cuando ya se puede dibujar sin trabar la página. */
  ready: Promise<void>;
  /** En un equipo lento: menos cuadros por segundo y menos resolución. */
  setLight(on: boolean): void;
  setLevel(level: number): void;
  setMood(mood: BitMood): void;
  /** Una nota tocada: Bit asiente, parpadean sus luces y se ilumina su tecla. */
  note(midi: number): void;
  /** Salto con los brazos arriba y ojos felices. */
  celebrate(): void;
  /** Saluda con la mano. */
  wave(): void;
  /** Ánimo: brazo arriba, cabeza de lado y antena ámbar. */
  cheer(): void;
  /** Acierto (antena verde y asiente) o fallo (antena ámbar y ladea la cabeza; nunca regaña). */
  react(kind: 'good' | 'miss'): void;
  /** Estrena una mejora: gira, un anillo de luz se expande y celebra. */
  upgrade(): void;
  /** Mientras habla la voz de Bit: la boca se mueve, la antena parpadea y señala hacia el texto. */
  setTalking(on: boolean): void;
  dispose(): void;
};

/** Brillo redondo para las luces: sin posprocesado, que no deja el fondo transparente. */
function glowTexture(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Envolvente de un golpe: sube rápido y se apaga en `decay` segundos más o menos. */
const hit = (age: number, decay: number) => (age < 0 ? 0 : Math.exp(-age / decay) * (1 - Math.exp(-age * 40)));
const smooth = (x: number) => x * x * (3 - 2 * x);

export function createBitScene(canvas: HTMLCanvasElement, options: BitSceneOptions): BitScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.55;
  room.dispose();

  // La posición depende de la vista y del tamaño: la pone resize()
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  scene.add(new THREE.HemisphereLight(PRIMARIO, 0x08050f, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(2, 3, 4);
  const rimPink = new THREE.DirectionalLight(SECUNDARIO, 2.2);
  rimPink.position.set(-3, 2, -3);
  const rimCyan = new THREE.DirectionalLight(ACENTO, 1.8);
  rimCyan.position.set(3, 1, -2.5);
  scene.add(key, rimPink, rimCyan);

  // Todo lo que se crea se anota para liberarlo al desmontar
  const disposables: { dispose(): void }[] = [pmrem, scene.environment];
  const track = <T extends { dispose(): void }>(item: T) => (disposables.push(item), item);
  const glowMap = track(glowTexture());

  const standard = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
    track(new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.55, ...extra }));
  const light = (color: number) => track(new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: 2, roughness: 0.3 }));
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, position?: [number, number, number]) => {
    const item = new THREE.Mesh(track(geometry), material);
    if (position) item.position.set(...position);
    parent.add(item);
    return item;
  };
  const glow = (color: number, size: number, parent: THREE.Object3D, position: [number, number, number]) => {
    const sprite = new THREE.Sprite(
      track(new THREE.SpriteMaterial({ map: glowMap, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })),
    );
    sprite.scale.setScalar(size);
    sprite.position.set(...position);
    parent.add(sprite);
    return sprite;
  };

  const plate = standard(PLACA);
  const plateLight = standard(PLACA_CLARA, { roughness: 0.5 });
  const joint = standard(UNION, { roughness: 0.7 });
  const visorGlass = standard(0x05030a, { roughness: 0.12, metalness: 0.8 });

  const root = new THREE.Group();
  scene.add(root);
  const body = new THREE.Group();
  root.add(body);

  // Piernas y botas
  const bootLightMat = light(OK);
  const bootLights: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    mesh(new THREE.CapsuleGeometry(0.17, 0.22, 6, 16), joint, body, [side * 0.27, -1.05, 0]);
    mesh(new RoundedBoxGeometry(0.36, 0.17, 0.46, 3, 0.07), plate, body, [side * 0.28, -1.3, 0.05]);
    bootLights.push(mesh(new THREE.BoxGeometry(0.26, 0.035, 0.02), bootLightMat, body, [side * 0.28, -1.3, 0.285]));
  }

  // Torso con panel y la insignia ♯
  const torso = mesh(new THREE.SphereGeometry(0.62, 40, 28), plate, body, [0, -0.45, 0]);
  torso.scale.set(1, 1.05, 0.85);
  mesh(new RoundedBoxGeometry(0.56, 0.5, 0.12, 3, 0.05), plateLight, body, [0, -0.43, 0.46]);
  const badge = new THREE.Group();
  badge.position.set(0, -0.4, 0.53);
  body.add(badge);
  const badgeMat = light(SECUNDARIO);
  for (const x of [-0.035, 0.035]) mesh(new THREE.BoxGeometry(0.024, 0.2, 0.02), badgeMat, badge, [x, 0, 0]).rotation.set(0, 0, -0.12);
  for (const y of [-0.04, 0.04]) mesh(new THREE.BoxGeometry(0.17, 0.024, 0.02), badgeMat, badge, [0, y, 0]).rotation.set(0, 0, 0.22);
  const badgeGlow = glow(SECUNDARIO, 0.55, badge, [0, 0, 0.02]);

  // 6 · Chaqueta abierta al frente
  const jacket = new THREE.Group();
  jacket.position.set(0, -0.45, 0);
  body.add(jacket);
  const jacketMat = standard(0x3a2160, { side: THREE.DoubleSide, emissive: PRIMARIO, emissiveIntensity: 0.08, metalness: 0.2, roughness: 0.6 });
  // Una capa sobre el torso sin la parte de arriba, la de abajo ni el frente, para que se vean los brazos y el panel
  const coat = mesh(new THREE.SphereGeometry(0.64, 40, 24, Math.PI / 2 + 0.6, Math.PI * 2 - 1.2, 0.62, 1.7), jacketMat, jacket);
  coat.scale.set(1.04, 1.08, 0.9);
  const lapelMat = light(PRIMARIO);
  for (const side of [-1, 1]) {
    const lapel = mesh(new THREE.BoxGeometry(0.028, 0.62, 0.028), lapelMat, jacket, [side * 0.37, 0.02, 0.47]);
    lapel.rotation.set(0.05, side * 0.6, side * 0.08);
  }

  // Brazos: el pivote en el hombro sirve para saludar y celebrar
  const armPlateMat = light(ACENTO);
  const arms = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.6, -0.17, 0);
    body.add(pivot);
    const arm = new THREE.Group();
    arm.rotation.z = side * 0.22;
    pivot.add(arm);
    mesh(new THREE.CapsuleGeometry(0.13, 0.36, 6, 16), plate, arm, [0, -0.3, 0]);
    mesh(new THREE.SphereGeometry(0.15, 20, 14), plateLight, arm, [0, -0.6, 0]);
    const armPlate = mesh(new THREE.BoxGeometry(0.05, 0.28, 0.07), armPlateMat, arm, [side * 0.12, -0.28, 0.02]);
    return { pivot, side, armPlate };
  });

  // Cabeza: el pivote en el cuello sirve para asentir y mirar
  const neck = new THREE.Group();
  neck.position.set(0, 0.1, 0);
  body.add(neck);
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0);
  neck.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.62, 40, 28), plate, head);
  skull.scale.set(1.12, 0.92, 0.95);

  // Orejas de oso
  const innerEarMat = standard(PRIMARIO, { emissive: PRIMARIO, emissiveIntensity: 0.35, metalness: 0.2 });
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.21, 24, 16), plate, head, [side * 0.5, 0.44, -0.08]);
    ear.scale.set(1, 1, 0.6);
    const inner = mesh(new THREE.SphereGeometry(0.12, 20, 12), innerEarMat, head, [side * 0.51, 0.45, 0.02]);
    inner.scale.set(1, 1, 0.35);
  }

  // Audífonos; 4 · aros con luz
  const phoneRingMat = light(SECUNDARIO);
  const phoneRings: THREE.Mesh[] = [];
  const band = mesh(new THREE.TorusGeometry(0.7, 0.035, 8, 40, Math.PI), joint, head, [0, 0, -0.12]);
  band.scale.set(1.02, 0.9, 1);
  for (const side of [-1, 1]) {
    const cup = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 28), plateLight, head, [side * 0.69, -0.02, 0]);
    cup.rotation.z = Math.PI / 2;
    const ring = mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 32), phoneRingMat, head, [side * 0.77, -0.02, 0]);
    ring.rotation.y = Math.PI / 2;
    phoneRings.push(ring);
  }

  // Visor curvo con los ojos de luz
  const visor = mesh(new THREE.CylinderGeometry(0.645, 0.645, 0.3, 40, 1, false, -0.85, 1.7), visorGlass, head, [0, 0.02, 0]);
  visor.scale.set(1.1, 1, 0.98);
  const visorSurface = (angle: number, y: number): [number, number, number] => [
    0.645 * 1.1 * Math.sin(angle),
    y,
    0.645 * 0.98 * Math.cos(angle) + 0.006,
  ];
  const eyeMat = light(ACENTO);
  const eyes = new THREE.Group();
  const happyEyes = new THREE.Group();
  head.add(eyes, happyEyes);
  for (const angle of [-0.3, 0.3]) {
    const eye = mesh(new THREE.CapsuleGeometry(0.032, 0.13, 4, 12), eyeMat, eyes, visorSurface(angle, 0.04));
    eye.rotation.set(0, angle, Math.PI / 2);
    glow(ACENTO, 0.38, eyes, visorSurface(angle, 0.04));
    // Ojos felices: un arco hacia arriba, como ^ ^
    const happy = mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 18, Math.PI), eyeMat, happyEyes, visorSurface(angle, 0.01));
    happy.rotation.set(0, angle, 0);
  }
  happyEyes.visible = false;
  const smile = mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 18, Math.PI), eyeMat, head, visorSurface(0, -0.08));
  smile.rotation.z = Math.PI;

  // Hocico de oso con nariz
  const muzzle = mesh(new THREE.SphereGeometry(0.17, 24, 16), plateLight, head, [0, -0.27, 0.48]);
  muzzle.scale.set(1.25, 0.75, 0.7);
  mesh(new THREE.SphereGeometry(0.045, 12, 10), joint, head, [0, -0.22, 0.6]).scale.set(1.3, 0.8, 0.8);

  // 1 · Antena: la luz es cian; verde al celebrar
  mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 8), joint, head, [0, 0.7, 0]);
  const antennaMat = light(ACENTO);
  const antennaBall = mesh(new THREE.SphereGeometry(0.055, 16, 12), antennaMat, head, [0, 0.87, 0]);
  const antennaGlow = glow(ACENTO, 0.5, head, [0, 0.87, 0]);

  // 10 · Aro de luz sobre la cabeza
  const halo = mesh(new THREE.TorusGeometry(0.34, 0.018, 8, 48), light(SECUNDARIO), head, [0, 1.02, 0]);
  halo.rotation.x = Math.PI / 2 - 0.25;

  // 8 · Estela holográfica a los pies
  const trail = new THREE.Group();
  trail.position.set(0, -1.42, 0);
  root.add(trail);
  const trailDisc = mesh(
    new THREE.RingGeometry(0.45, 0.9, 48),
    track(new THREE.MeshBasicMaterial({ color: ACENTO, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })),
    trail,
  );
  trailDisc.rotation.x = -Math.PI / 2;
  const sparks = Array.from({ length: 14 }, (_, i) => glow(i % 2 ? ACENTO : PRIMARIO, 0.16 + (i % 3) * 0.05, trail, [0, 0, 0]));

  // 9 · Teclado flotante propio: una octava que se ilumina con lo que tocas
  const keyboard = new THREE.Group();
  keyboard.position.set(0, -0.98, 0.95);
  keyboard.rotation.x = 0.55;
  root.add(keyboard);
  mesh(new RoundedBoxGeometry(1.0, 0.06, 0.36, 2, 0.02), standard(0x1c1430, { emissive: PRIMARIO, emissiveIntensity: 0.25 }), keyboard, [0, -0.03, -0.02]);
  const keyWidth = 0.13;
  const whiteKeys = Array.from({ length: 7 }, (_, i) => {
    const material = standard(TECLA_BLANCA, { emissive: ACENTO, emissiveIntensity: 0, metalness: 0.1, roughness: 0.35 });
    mesh(new RoundedBoxGeometry(keyWidth - 0.012, 0.04, 0.3, 2, 0.01), material, keyboard, [(i - 3) * keyWidth, 0.02, 0]);
    return material;
  });
  const blackKeys = BLACK_AFTER_WHITE.map((white) => {
    const material = standard(TECLA_NEGRA, { emissive: SECUNDARIO, emissiveIntensity: 0, metalness: 0.2 });
    mesh(new RoundedBoxGeometry(0.075, 0.045, 0.18, 2, 0.01), material, keyboard, [(white - 2.5) * keyWidth, 0.055, -0.06]);
    return material;
  });
  const keyHits = { white: new Array<number>(7).fill(-10), black: new Array<number>(5).fill(-10) };

  // Boca para cuando habla: una barra de luz bajo los ojos que se abre y se cierra
  const mouth = mesh(new THREE.CapsuleGeometry(0.016, 0.08, 4, 10), eyeMat, head, visorSurface(0, -0.075));
  mouth.rotation.z = Math.PI / 2;
  mouth.visible = false;

  // Anillo de luz que se expande al estrenar una mejora
  const burstMat = track(
    new THREE.MeshBasicMaterial({ color: PRIMARIO, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
  );
  const burst = mesh(new THREE.RingGeometry(0.92, 1, 64), burstMat, root, [0, 0.1, -0.5]);

  // Estado de la animación (en segundos del reloj)
  let parts: BitParts = bitParts(options.level);
  let mood = options.mood;
  const reduced = options.reducedMotion;
  const view = options.view ?? 'full';
  // A 30 cuadros por segundo Bit se ve igual de vivo y cuesta la mitad
  let minFrame = 1 / 30;
  const started = performance.now();
  const now = () => (performance.now() - started) / 1000;
  let lastFrame = -1;
  let lastNote = -10;
  let notes = 0;
  let waveAt = options.greet === false || mood === 'sleep' ? -10 : 0.3;
  let celebrateAt = -10;
  let cheerAt = -10;
  let upgradeAt = -10;
  let reactAt = -10;
  let reaction: 'good' | 'miss' = 'good';
  let talking = false;
  let talkBlend = 0;
  let nextBlink = 2 + Math.random() * 3;
  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };

  const applyParts = () => {
    antennaMat.emissive.setHex(parts.antennaLight ? ACENTO : OMITIDA);
    antennaMat.emissiveIntensity = parts.antennaLight ? 2.2 : 0.4;
    antennaGlow.visible = parts.antennaLight;
    smile.visible = parts.expressions && mood !== 'sleep';
    for (const { armPlate } of arms) armPlate.visible = parts.armPlates;
    for (const ring of phoneRings) ring.visible = parts.headphoneLights;
    badgeMat.emissive.setHex(parts.badgeGlow ? SECUNDARIO : OMITIDA);
    badgeMat.emissiveIntensity = parts.badgeGlow ? 2.4 : 0.6;
    badgeGlow.visible = parts.badgeGlow;
    jacket.visible = parts.jacket;
    for (const boot of bootLights) boot.visible = parts.bootLights;
    // El busto no muestra lo que va a los pies
    trail.visible = parts.trail && view === 'full';
    keyboard.visible = parts.keyboard && view === 'full';
    halo.visible = parts.complete;
    // La versión completa tiene las placas con un borde rosa
    plate.emissive.setHex(parts.complete ? SECUNDARIO : 0x000000);
    plate.emissiveIntensity = parts.complete ? 0.06 : 0;
  };
  applyParts();

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // En un lienzo angosto se aleja la cámara para que quepa todo Bit
    if (view === 'bust') {
      camera.position.set(0, 0.62, 4.2 * Math.max(1, 1 / camera.aspect));
      camera.lookAt(0, 0.48, 0);
    } else {
      camera.position.set(0, 0.15, 7.6 * Math.max(1, 0.9 / camera.aspect));
      camera.lookAt(0, 0.05, 0);
    }
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  const onPointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = THREE.MathUtils.clamp((event.clientX - (rect.left + rect.width / 2)) / window.innerWidth, -0.5, 0.5);
    pointer.y = THREE.MathUtils.clamp((event.clientY - (rect.top + rect.height * 0.35)) / window.innerHeight, -0.5, 0.5);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  const frame = () => {
    const t = now();
    if (t - lastFrame < minFrame - 0.004) return;
    const delta = lastFrame < 0 ? 0 : Math.min(t - lastFrame, 0.1);
    lastFrame = t;
    const asleep = mood === 'sleep';
    const motion = reduced ? 0 : 1;
    const ease = 1 - Math.exp(-delta * 4);
    talkBlend += ((talking && !asleep ? 1 : 0) - talkBlend) * (1 - Math.exp(-delta * 6));

    // Flotar y respirar (el busto flota menos: va pegado a la orilla de la tarjeta)
    root.position.y = motion * Math.sin(t * 1.7) * (view === 'bust' ? 0.025 : 0.06);
    const breath = 1 + Math.sin(t * (asleep ? 1.1 : 2.2)) * (asleep ? 0.025 : 0.012);
    body.scale.set(1, breath, 1);

    // Mejora nueva: un giro completo y el anillo de luz
    const reveal = t - upgradeAt;
    const revealing = reveal >= 0 && reveal < 1.4;
    burst.visible = revealing;
    if (revealing) {
      const grow = smooth(Math.min(1, reveal / 1.2));
      burst.scale.setScalar(0.4 + grow * 1.9);
      burstMat.opacity = (1 - grow) * 0.9;
    }
    const spin = revealing ? smooth(Math.min(1, reveal)) * Math.PI * 2 : 0;

    // Mirar al puntero (dormido, cabeza abajo)
    look.x += ((asleep ? 0 : pointer.x * 1.4) - look.x) * ease;
    look.y += ((asleep ? 0 : pointer.y * 0.9) - look.y) * ease;
    const reacted = t - reactAt;
    const nod =
      Math.max(hit(t - lastNote, 0.14), reaction === 'good' ? hit(reacted, 0.18) : 0) * 0.22 + talkBlend * Math.sin(t * 6) * 0.03 * motion;
    const cheering = t - cheerAt >= 0 && t - cheerAt < 2.2;
    const cheerPose = cheering ? smooth(Math.min(1, (t - cheerAt) * 4, (2.2 - (t - cheerAt)) * 4)) : 0;
    // Al fallar ladea la cabeza, como diciendo "otra vez"
    const tilt = (reaction === 'miss' ? hit(reacted, 0.45) * 0.28 : 0) + cheerPose * 0.16;
    neck.rotation.set(
      (asleep ? 0.38 : 0) + look.y * 0.5 + nod,
      look.x * 0.7 + (reaction === 'miss' ? hit(reacted, 0.3) * Math.sin(reacted * 20) * 0.08 : 0),
      asleep ? 0.12 : tilt + motion * Math.sin(t * 0.9) * 0.04,
    );
    body.rotation.y = look.x * 0.35 + motion * Math.sin(t * 0.5) * 0.08 + spin;

    // Celebrar: dos saltos con los brazos arriba (también después del giro de la mejora)
    const party = t - celebrateAt;
    const partying = party >= 0 && party < 1.6;
    if (partying) root.position.y += Math.abs(Math.sin((party / 1.6) * Math.PI * 2)) * (view === 'bust' ? 0.12 : 0.32) * (1 - party / 1.6);
    const groove = options.dance && !asleep ? hit(t - lastNote, 0.16) * motion : 0;
    root.position.y += groove * 0.14;

    // Brazos: saludo con la mano derecha (a la derecha de la pantalla), arriba al celebrar,
    // arriba al dar ánimo y señalando hacia el texto mientras habla
    const greeting = t - waveAt;
    for (const { pivot, side } of arms) {
      let raise = 0;
      if (partying) raise = smooth(Math.min(1, party * 5)) * 2.5 + Math.sin(party * 18) * 0.15;
      else if (side > 0 && greeting >= 0 && greeting < 2) {
        const envelope = smooth(Math.min(1, greeting * 4, (2 - greeting) * 4));
        raise = envelope * (2.4 + Math.sin(greeting * 12) * 0.35);
      } else if (side > 0) raise = cheerPose * 1.9 + talkBlend * (1.15 + Math.sin(t * 2.2) * 0.12 * motion);
      if (!partying && side === (notes % 2 ? 1 : -1)) raise += groove * 1.1;
      pivot.rotation.z = side * raise + (asleep ? 0 : motion * Math.sin(t * 1.7 + side) * 0.04);
      pivot.rotation.x = side > 0 ? -(cheerPose * 0.5 + talkBlend * 0.35) : 0;
    }

    // Ojos: parpadeo, felices al celebrar o dar ánimo (desde la Unidad 2) y apagados al dormir
    if (t > nextBlink + 0.13) nextBlink = t + 2.5 + Math.random() * 3.5;
    const blinking = t > nextBlink && !reduced;
    const happy = (partying || cheering) && parts.expressions;
    eyes.visible = !asleep && !happy;
    happyEyes.visible = !asleep && happy;
    eyes.scale.y = blinking ? 0.15 : 1;
    visorGlass.emissive.setHex(asleep ? 0x000000 : ACENTO);
    visorGlass.emissiveIntensity = asleep ? 0 : 0.03 + hit(t - lastNote, 0.25) * 0.08 + talkBlend * 0.04;

    // Boca al hablar: se abre y se cierra con un ritmo irregular, como las sílabas
    const open = talkBlend * (0.5 + 0.5 * Math.sin(t * 17)) * (0.55 + 0.45 * Math.sin(t * 5.3));
    mouth.visible = talkBlend > 0.05;
    mouth.scale.set(1 + open * 2.4, 0.85 + open * 0.4, 1);
    smile.visible = parts.expressions && !asleep && talkBlend < 0.05;

    // Luces: verde al acertar o celebrar, ámbar al fallar o dar ánimo, cian el resto del tiempo
    const flash = Math.max(hit(t - lastNote, 0.3), hit(reacted, 0.35), revealing ? hit(reveal, 0.6) : 0);
    const recent = reacted >= 0 && reacted < 0.7;
    const antennaColor = partying ? OK : cheering ? TARDE : recent ? (reaction === 'good' ? OK : TARDE) : ACENTO;
    const talkBlink = talkBlend > 0.5 ? (Math.sin(t * 9) > 0 ? 1.3 : 0.6) : 1;
    // Sin la mejora de la Unidad 1 la antena está apagada, pero igual se prende un momento para avisar
    const signal = !asleep && (partying || cheering || recent);
    const lit = parts.antennaLight || signal;
    antennaMat.emissive.setHex(lit ? antennaColor : OMITIDA);
    antennaGlow.material.color.setHex(antennaColor);
    antennaGlow.visible = lit;
    antennaMat.emissiveIntensity = lit ? (asleep ? 0.6 : (2 + flash * 3 + Math.sin(t * 3) * 0.4 * motion) * talkBlink) : 0.4;
    // Los ojos también toman el color un momento: en el mini Bit es lo que más se nota
    eyeMat.emissive.setHex(recent ? antennaColor : ACENTO);
    antennaGlow.scale.setScalar(asleep ? 0.25 : 0.45 + flash * 0.35);
    antennaBall.scale.setScalar(1 + flash * 0.4);
    bootLightMat.emissiveIntensity = asleep ? 0.3 : 1 + flash * 4 + (0.5 + 0.5 * Math.sin(t * 4)) * motion;
    phoneRingMat.emissiveIntensity = asleep ? 0.4 : 1.6 + flash * 2;
    badgeGlow.material.opacity = 0.7 + flash * 0.3;

    // Estela, aro y teclado
    if (trail.visible) {
      sparks.forEach((spark, i) => {
        const angle = t * (0.6 + (i % 4) * 0.15) + (i / sparks.length) * Math.PI * 2;
        const radius = 0.55 + (i % 3) * 0.14;
        spark.position.set(Math.cos(angle) * radius, 0.05 + ((t * 0.4 + i * 0.37) % 1) * 0.5 * motion, Math.sin(angle) * radius * 0.5);
        spark.material.opacity = 0.9 - ((t * 0.4 + i * 0.37) % 1) * 0.8 * motion;
      });
      trailDisc.rotation.z = t * 0.3;
    }
    if (parts.complete) halo.rotation.z = t * 0.8;
    if (keyboard.visible) {
      keyboard.position.y = -0.98 + motion * Math.sin(t * 1.3 + 1) * 0.04;
      whiteKeys.forEach((material, i) => (material.emissiveIntensity = hit(t - keyHits.white[i], 0.35) * 1.6));
      blackKeys.forEach((material, i) => (material.emissiveIntensity = hit(t - keyHits.black[i], 0.35) * 2.2));
    }

    renderer.render(scene, camera);
  };

  // Solo se dibuja cuando se ve: ahorra batería en la laptop
  let onScreen = true;
  let compiled = false;
  let disposed = false;
  const updateLoop = () => renderer.setAnimationLoop(compiled && !disposed && onScreen && !document.hidden ? frame : null);
  const intersection = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    updateLoop();
  });
  intersection.observe(canvas);
  document.addEventListener('visibilitychange', updateLoop);
  // Los materiales se preparan aparte; dibujar de golpe congelaba la página
  const start = () => {
    compiled = true;
    updateLoop();
  };
  const ready = renderer.compileAsync(scene, camera).then(start, start);

  return {
    ready,
    setLight(on) {
      minFrame = 1 / (on ? 15 : 30);
      renderer.setPixelRatio(on ? 1 : Math.min(window.devicePixelRatio, 2));
    },
    setLevel(level) {
      parts = bitParts(level);
      applyParts();
    },
    setMood(next) {
      mood = next;
      applyParts();
    },
    note(midi) {
      const t = now();
      lastNote = t;
      notes += 1;
      const { white, index } = floatingKey(midi);
      (white ? keyHits.white : keyHits.black)[index] = t;
    },
    celebrate() {
      celebrateAt = now();
    },
    wave() {
      const t = now();
      if (t - waveAt > 2) waveAt = t;
    },
    cheer() {
      cheerAt = now();
    },
    react(kind) {
      reaction = kind;
      reactAt = now();
    },
    upgrade() {
      upgradeAt = now();
      celebrateAt = upgradeAt + 1;
    },
    setTalking(on) {
      talking = on;
    },
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', updateLoop);
      window.removeEventListener('pointermove', onPointer);
      for (const item of disposables) item.dispose();
      renderer.dispose();
    },
  };
}
