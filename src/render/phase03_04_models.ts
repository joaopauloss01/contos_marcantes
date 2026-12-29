import * as THREE from 'three';
import type { EnemyDef, InteractableDef, ObstacleDef, SoundWave } from '../core/types';
import { createThiefRig, makeBadgeSpriteTexture, type EnemyRig } from './modelFactory';

/** Modelos das Fases 3 e 4: van, vultos, Lobo, riacho, ponte, bicicleta e muro com eco. */

const std = (color: string, roughness = 0.85, metalness = 0): THREE.MeshStandardMaterial =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });

function mesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  return m;
}

// ============================================================================
// Inimigos
// ============================================================================

export function createEnemyRig(def: EnemyDef): EnemyRig {
  switch (def.kind) {
    case 'van':
      return createVanRig(def);
    case 'kidnapper':
      return createKidnapperRig(def);
    case 'wolf':
      return createWolfRig(def);
    default:
      return createThiefRig(def);
  }
}

/** Partes comuns: luz, cone de visão no chão e balão de alerta. */
function createSenses(
  root: THREE.Group,
  def: EnemyDef,
  opts: { color: string; coneOpacity: number; intensity: number; lightY: number; lightZ: number; alertY: number }
): Pick<EnemyRig, 'spotlight' | 'spotTarget' | 'coneMesh' | 'alertSprite'> & {
  setAlert: (state: 'none' | 'question' | 'exclaim') => void;
} {
  const spotlight = new THREE.SpotLight(opts.color, opts.intensity, def.visionRange + 3, def.visionHalfAngleRad + 0.08, 0.55, 1.15);
  spotlight.position.set(0, opts.lightY, opts.lightZ);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0, def.visionRange);
  spotlight.target = spotTarget;

  // Setor de círculo no plano do chão, com o centro apontando para +Z
  const coneGeo = new THREE.CircleGeometry(def.visionRange, 28, Math.PI * 0.5 - def.visionHalfAngleRad, def.visionHalfAngleRad * 2);
  coneGeo.rotateX(Math.PI * 0.5);
  const coneMat = new THREE.MeshBasicMaterial({
    color: opts.color,
    transparent: true,
    opacity: opts.coneOpacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.y = 0.16;

  const qTex = makeBadgeSpriteTexture('?', '#f59e0b', '#0f172a');
  const eTex = makeBadgeSpriteTexture('!', '#ef4444', '#ffffff');
  const alertMat = new THREE.SpriteMaterial({ map: qTex, transparent: true, depthTest: false });
  const alertSprite = new THREE.Sprite(alertMat);
  alertSprite.position.set(0, opts.alertY, 0);
  alertSprite.visible = false;
  root.add(spotlight, spotTarget, coneMesh, alertSprite);

  return {
    spotlight,
    spotTarget,
    coneMesh,
    alertSprite,
    setAlert: (state) => {
      alertSprite.visible = state !== 'none';
      if (state !== 'none') alertMat.map = state === 'question' ? qTex : eTex;
      const color = state === 'none' ? opts.color : state === 'question' ? '#fb923c' : '#ef4444';
      coneMat.color.set(color);
      spotlight.color.set(color);
      coneMat.opacity = opts.coneOpacity + (state === 'none' ? 0 : state === 'question' ? 0.07 : 0.15);
    },
  };
}

function createVanRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const paint = std('#1f2937', 0.4, 0.45);
  const glass = std('#64748b', 0.2, 0.6);
  const W = 2.1;
  const L = 4.8;

  root.add(
    mesh(new THREE.BoxGeometry(W, 1.6, L * 0.76), paint, 0, 1.2, -L * 0.12),
    mesh(new THREE.BoxGeometry(W, 0.9, L * 0.26), paint, 0, 0.85, L * 0.38),
    mesh(new THREE.BoxGeometry(W * 0.86, 0.6, 0.1), glass, 0, 1.6, L * 0.27, false),
    mesh(new THREE.BoxGeometry(W + 0.04, 0.14, L * 0.76), std('#475569'), 0, 0.95, -L * 0.12, false)
  );

  const lamp = new THREE.MeshBasicMaterial({ color: '#f8fafc', fog: false });
  const tail = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  for (const side of [-0.7, 0.7]) {
    root.add(
      mesh(new THREE.BoxGeometry(0.4, 0.26, 0.08), lamp, side, 0.85, L * 0.51 + 0.02, false),
      mesh(new THREE.BoxGeometry(0.3, 0.3, 0.06), tail, side, 0.95, -L * 0.5 - 0.02, false)
    );
  }

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12);
  wheelGeo.rotateZ(Math.PI * 0.5);
  const wheelMat = std('#0b1120', 0.9);
  const wheels = [
    [-W * 0.5, L * 0.32],
    [W * 0.5, L * 0.32],
    [-W * 0.5, -L * 0.32],
    [W * 0.5, -L * 0.32],
  ].map(([x, z]) => mesh(wheelGeo, wheelMat, x, 0.36, z));
  root.add(...wheels);

  const senses = createSenses(root, def, { color: '#f1f5f9', coneOpacity: 0.2, intensity: 90, lightY: 1.3, lightZ: L * 0.5, alertY: 3.1 });
  return {
    root,
    ...senses,
    setWalkCycle: (phase, alertState) => {
      for (const w of wheels) w.rotation.x = phase;
      senses.setAlert(alertState);
    },
  };
}

function createKidnapperRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const coat = std('#312e4a');
  const dark = std('#15172a', 0.9);

  const legGeo = new THREE.CapsuleGeometry(0.11, 0.38, 6, 8);
  const leftLeg = mesh(legGeo, dark, -0.17, 0.34, 0);
  const rightLeg = mesh(legGeo, dark, 0.17, 0.34, 0);
  const torso = mesh(new THREE.CylinderGeometry(0.28, 0.46, 1.1, 12), coat, 0, 1.12, 0);
  root.add(
    leftLeg,
    rightLeg,
    torso,
    mesh(new THREE.SphereGeometry(0.27, 14, 12), std('#c9a58d', 0.75), 0, 1.86, 0),
    // Chapéu de aba larga: silhueta diferente da dos ladrões da Fase 1
    mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 18), dark, 0, 2.02, 0),
    mesh(new THREE.CylinderGeometry(0.26, 0.29, 0.26, 14), dark, 0, 2.17, 0)
  );

  const senses = createSenses(root, def, { color: '#c4b5fd', coneOpacity: 0.24, intensity: 40, lightY: 1.7, lightZ: 0.4, alertY: 2.95 });
  return {
    root,
    ...senses,
    setWalkCycle: (phase, alertState) => {
      const s = Math.sin(phase) * 0.45;
      leftLeg.rotation.x = s;
      rightLeg.rotation.x = -s;
      senses.setAlert(alertState);
    },
  };
}

function createWolfRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const fur = std('#6b7a90', 0.95);
  const darkFur = std('#3f4a5c', 0.95);
  const lightFur = std('#cbd5e1', 0.95);

  const bodyGeo = new THREE.CapsuleGeometry(0.42, 1.15, 8, 14);
  bodyGeo.rotateX(Math.PI * 0.5);
  const body = mesh(bodyGeo, fur, 0, 0.98, -0.1);
  const mane = mesh(new THREE.DodecahedronGeometry(0.58, 1), darkFur, 0, 1.12, 0.5);

  const head = new THREE.Group();
  head.position.set(0, 1.42, 1.0);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fde047', fog: false });
  const snoutGeo = new THREE.BoxGeometry(0.28, 0.24, 0.5);
  head.add(
    mesh(new THREE.SphereGeometry(0.37, 14, 12), fur, 0, 0, 0),
    mesh(snoutGeo, lightFur, 0, -0.1, 0.42),
    mesh(new THREE.SphereGeometry(0.09, 8, 8), std('#0f172a', 0.4), 0, 0.02, 0.68, false)
  );
  for (const side of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.15, 0.42, 8), darkFur, side * 0.21, 0.42, -0.05);
    ear.rotation.z = side * -0.18;
    head.add(ear, mesh(new THREE.SphereGeometry(0.07, 8, 8), eyeMat, side * 0.16, 0.14, 0.31, false));
  }

  const tailGeo = new THREE.ConeGeometry(0.2, 1.1, 10);
  tailGeo.translate(0, 0.55, 0);
  const tail = mesh(tailGeo, darkFur, 0, 1.1, -0.95);
  tail.rotation.x = -1.9;

  const legGeo = new THREE.CapsuleGeometry(0.1, 0.5, 6, 8);
  legGeo.translate(0, -0.3, 0);
  const legs = [
    [-0.26, 0.5],
    [0.26, 0.5],
    [-0.26, -0.7],
    [0.26, -0.7],
  ].map(([x, z]) => mesh(legGeo, darkFur, x, 0.72, z));
  root.add(body, mane, head, tail, ...legs);

  const senses = createSenses(root, def, { color: '#fde68a', coneOpacity: 0.2, intensity: 26, lightY: 1.6, lightZ: 1.2, alertY: 2.7 });
  return {
    root,
    ...senses,
    setWalkCycle: (phase, alertState) => {
      const s = Math.sin(phase * 0.8) * 0.5;
      legs.forEach((leg, i) => {
        leg.rotation.x = i === 0 || i === 3 ? s : -s;
      });
      tail.rotation.z = Math.sin(phase * 0.5) * 0.35;
      head.position.y = 1.42 + Math.sin(phase * 0.8) * 0.04;
      senses.setAlert(alertState);
    },
  };
}

// ============================================================================
// Obstáculos (com colisão)
// ============================================================================

export function createPhaseObstacle(obs: ObstacleDef): THREE.Group {
  const group = new THREE.Group();
  if (obs.kind === 'water') {
    const water = mesh(
      new THREE.PlaneGeometry(obs.w, obs.d),
      new THREE.MeshStandardMaterial({ color: '#1d6fa5', emissive: '#0c4a6e', emissiveIntensity: 0.55, roughness: 0.25, metalness: 0.2 }),
      0,
      0.05,
      0,
      false
    );
    water.rotation.x = -Math.PI * 0.5;
    water.receiveShadow = true;
    group.add(water);
  } else if (obs.kind === 'log') {
    const r = obs.height * 0.5;
    const geo = new THREE.CylinderGeometry(r, r * 1.1, obs.w, 14);
    geo.rotateZ(Math.PI * 0.5);
    group.add(mesh(geo, std(obs.color ?? '#6b4423', 0.95), 0, r, 0));
    const ringGeo = new THREE.CircleGeometry(r * 0.8, 14);
    for (const side of [-1, 1]) {
      const cut = mesh(ringGeo, std('#d6a86a'), side * (obs.w * 0.5 + 0.01), r, 0, false);
      cut.rotation.y = side * Math.PI * 0.5;
      group.add(cut);
    }
  }
  return group;
}

// ============================================================================
// Objetos de cena (sem colisão)
// ============================================================================

export interface PhaseProp {
  group: THREE.Group;
  animate: (time: number, active: boolean) => void;
}

function highlightRing(color: string, inner: number, outer: number): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, 36),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.17;
  return ring;
}

export function createPhaseProp(item: InteractableDef): PhaseProp | null {
  switch (item.kind) {
    case 'echoSpot':
      return createEchoSpot();
    case 'alarmCar':
      return createAlarmLight();
    case 'bikeBell':
      return createBike();
    case 'bridge':
      return { group: createBridge(), animate: () => {} };
    case 'steppingStone': {
      const group = new THREE.Group();
      group.add(mesh(new THREE.CylinderGeometry(1.0, 1.12, 0.16, 9), std('#94a3b8', 0.9), 0, 0.09, 0));
      group.children[0].scale.z = 0.62;
      // Água em volta da pedra (a faixa entre os trechos puláveis não tem obstáculo)
      const water = createPhaseObstacle({ id: item.id, kind: 'water', x: 0, z: 0, w: 2.4, d: 1.2, height: 0.05, blocksVision: false, lowCover: false });
      group.add(water);
      return { group, animate: () => {} };
    }
    default:
      return null;
  }
}

function createEchoSpot(): PhaseProp {
  const group = new THREE.Group();
  const rings = [0.7, 1.05, 1.4].map((r) => highlightRing('#38bdf8', r, r + 0.13));
  group.add(...rings);
  return {
    group,
    animate: (time, active) => {
      const speed = active ? 9 : 3;
      rings.forEach((r, i) => {
        (r.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.5 * Math.max(0, Math.sin(time * speed - i * 1.1));
      });
    },
  };
}

function createAlarmLight(): PhaseProp {
  const group = new THREE.Group();
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ef4444', fog: false });
  const bulb = mesh(new THREE.SphereGeometry(0.17, 12, 10), bulbMat, 0, 1.55, 0, false);
  const light = new THREE.PointLight('#ef4444', 0, 9, 1.3);
  light.position.set(0, 2.0, 0);
  const ring = highlightRing('#f87171', 2.5, 2.68);
  group.add(bulb, light, ring);
  return {
    group,
    animate: (time, active) => {
      const on = Math.sin(time * (active ? 16 : 5)) > 0;
      bulbMat.color.set(on ? '#ff5252' : '#5b1010');
      light.intensity = on ? (active ? 40 : 7) : 0;
    },
  };
}

function createBike(): PhaseProp {
  const group = new THREE.Group();
  const bike = new THREE.Group();
  const frame = std('#dc2626', 0.5, 0.3);
  const metal = std('#cbd5e1', 0.35, 0.6);
  const wheelGeo = new THREE.TorusGeometry(0.4, 0.05, 8, 22);
  const tyre = std('#0f172a');
  const bar = (x1: number, y1: number, x2: number, y2: number, mat: THREE.Material): THREE.Mesh => {
    const m = mesh(new THREE.CylinderGeometry(0.04, 0.04, Math.hypot(x2 - x1, y2 - y1), 8), mat, (x1 + x2) / 2, (y1 + y2) / 2, 0);
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI * 0.5;
    return m;
  };
  const bell = mesh(
    new THREE.SphereGeometry(0.17, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 0.7, roughness: 0.3 }),
    0.5,
    1.22,
    0
  );
  bike.add(
    mesh(wheelGeo, tyre, -0.62, 0.42, 0),
    mesh(wheelGeo, tyre, 0.62, 0.42, 0),
    bar(-0.62, 0.42, -0.2, 0.9, frame),
    bar(-0.2, 0.9, 0.46, 0.92, frame),
    bar(-0.05, 0.42, 0.46, 0.92, frame),
    bar(-0.62, 0.42, -0.05, 0.42, frame),
    bar(0.62, 0.42, 0.44, 1.12, metal),
    mesh(new THREE.BoxGeometry(0.36, 0.08, 0.2), tyre, -0.24, 1.0, 0),
    mesh(new THREE.BoxGeometry(0.07, 0.07, 0.62), metal, 0.44, 1.12, 0),
    bell
  );
  bike.scale.setScalar(1.25);
  bike.rotation.x = -0.16;
  const ring = highlightRing('#fbbf24', 1.3, 1.46);
  group.add(bike, ring);
  return {
    group,
    animate: (time, active) => {
      bell.scale.setScalar(active ? 1.3 + Math.sin(time * 45) * 0.25 : 1);
      ring.scale.setScalar(1 + Math.sin(time * 4) * 0.07);
    },
  };
}

function createBridge(): THREE.Group {
  const group = new THREE.Group();
  const wood = std('#8a5a33', 0.9);
  const rail = std('#5c3a21', 0.9);
  const plankGeo = new THREE.BoxGeometry(3.2, 0.12, 0.46);
  for (let z = -2.8; z <= 2.8; z += 0.56) {
    const p = mesh(plankGeo, wood, 0, 0.07, z, false);
    p.receiveShadow = true;
    group.add(p);
  }
  for (const x of [-1.62, 1.62]) {
    group.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 6.0), rail, x, 0.95, 0));
    for (const z of [-2.8, -0.95, 0.95, 2.8]) {
      group.add(mesh(new THREE.BoxGeometry(0.16, 1.0, 0.16), rail, x, 0.5, z));
    }
  }
  return group;
}

// ============================================================================
// Onomatopeias escritas na tela (FIU-FIU!, UII-UII!, TLEC!...)
// ============================================================================

export class FloatingLabels {
  private readonly sprites = new Map<number, THREE.Sprite>();

  constructor(private readonly parent: THREE.Group) {}

  public sync(waves: SoundWave[]): void {
    const alive = new Set<number>();
    for (const w of waves) {
      if (!w.label) continue;
      alive.add(w.id);
      let sprite = this.sprites.get(w.id);
      if (!sprite) {
        sprite = createLabelSprite(w.label, w.color);
        this.parent.add(sprite);
        this.sprites.set(w.id, sprite);
      }
      const t = w.age / w.duration;
      sprite.position.set(w.x, 2.4 + t * 1.3, w.z);
      sprite.material.opacity = Math.min(1, (1 - t) * 2.5);
    }
    for (const [id, sprite] of this.sprites) {
      if (alive.has(id)) continue;
      this.parent.remove(sprite);
      sprite.material.map?.dispose();
      sprite.material.dispose();
      this.sprites.delete(id);
    }
  }
}

function createLabelSprite(text: string, color: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.font = '800 96px "Fredoka", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 20;
    ctx.strokeStyle = '#0f172a';
    ctx.strokeText(text, 256, 84);
    ctx.fillStyle = color;
    ctx.fillText(text, 256, 84);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, fog: false }));
  sprite.scale.set(4.4, 1.375, 1);
  sprite.renderOrder = 10;
  return sprite;
}
