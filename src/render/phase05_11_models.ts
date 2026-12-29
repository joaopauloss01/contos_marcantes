import * as THREE from 'three';
import type { EnemyDef, GroundHazardDef, InteractableDef, LevelDef, ObstacleDef } from '../core/types';
import type { EnemyRig } from './modelFactory';
import { createSenses, highlightRing, mesh, std, type PhaseProp } from './phase03_04_models';

/** Modelos das Fases 5 a 11. Cada função devolve null quando o tipo pertence a outra fase. */

const glow = (color: string, opacity = 1): THREE.MeshBasicMaterial =>
  new THREE.MeshBasicMaterial({ color, fog: false, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });

const box = (w: number, h: number, d: number): THREE.BoxGeometry => new THREE.BoxGeometry(w, h, d);
const cyl = (rt: number, rb: number, h: number, seg = 14): THREE.CylinderGeometry => new THREE.CylinderGeometry(rt, rb, h, seg);
const ball = (r: number): THREE.SphereGeometry => new THREE.SphereGeometry(r, 16, 12);

function flat(geo: THREE.BufferGeometry, mat: THREE.Material, y: number, x = 0, z = 0): THREE.Mesh {
  const m = mesh(geo, mat, x, y, z, false);
  m.rotation.x = -Math.PI * 0.5;
  m.receiveShadow = true;
  return m;
}

function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// Chão
// ============================================================================

/** Cor de base, cor do rejunte e tamanho de cada peça, em metros. */
const GROUNDS: Partial<Record<LevelDef['groundStyle'], { base: string; line: string; tile: number; stagger: boolean }>> = {
  tunnel: { base: '#3d4a52', line: '#2b353c', tile: 3.2, stagger: false },
  cobble: { base: '#4a4658', line: '#2e2b3a', tile: 1.1, stagger: true },
  concrete: { base: '#474c50', line: '#35393d', tile: 4, stagger: false },
  courtyard: { base: '#474165', line: '#2f2b48', tile: 2.2, stagger: true },
};

export function createLateGround(level: LevelDef, w: number, d: number, midZ: number): THREE.Group {
  const group = new THREE.Group();
  const style = GROUNDS[level.groundStyle];
  if (style) {
    const tex = canvasTexture(256, (ctx) => {
      ctx.fillStyle = style.line;
      ctx.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 4; row++) {
        for (let col = -1; col < 4; col++) {
          const x = col * 64 + (style.stagger && row % 2 ? 32 : 0);
          ctx.fillStyle = style.base;
          ctx.globalAlpha = 0.86 + ((row * 5 + ((col + 4) % 4) * 3) % 4) * 0.045;
          ctx.fillRect(x + 2, row * 64 + 2, 60, 60);
        }
      }
      ctx.globalAlpha = 1;
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(w / (style.tile * 4), d / (style.tile * 4));
    group.add(flat(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }), 0, 0, midZ - 6));
    return group;
  }

  // Campinho em frente à Delegacia: grama, círculo do campo, rua e faixa de pedestres
  group.add(flat(new THREE.PlaneGeometry(w, d), std('#2f6b3c', 0.95), 0, 0, midZ - 6));
  const chalk = glow('#dbeafe', 0.35);
  group.add(flat(new THREE.RingGeometry(5.4, 5.6, 48), chalk, 0.02, 0, -14), flat(new THREE.PlaneGeometry(22, 0.2), chalk, 0.02, 0, -14));
  const roadZ = level.exitZone.z + 6.2;
  group.add(flat(new THREE.PlaneGeometry(w, 6.4), std('#1f2937', 0.95), 0.015, 0, roadZ));
  const stripe = glow('#f1f5f9', 0.85);
  for (let x = -3; x <= 3; x += 1.5) group.add(flat(new THREE.PlaneGeometry(0.8, 5.8), stripe, 0.03, x, roadZ));
  return group;
}

// ============================================================================
// Inimigos
// ============================================================================

export function createLateEnemyRig(def: EnemyDef): EnemyRig | null {
  switch (def.kind) {
    case 'rat':
      return createRatRig(def);
    case 'sackman':
      return createSackmanRig(def);
    case 'chupacabra':
      return createChupacabraRig(def);
    case 'lurer':
      return createLurerRig(def);
    case 'blob':
      return createBlobRig(def);
    case 'wizard':
      return createWizardRig(def);
    case 'crow':
      return createCrowRig(def);
    case 'probe':
      return createProbeRig(def);
    case 'ufo':
      return createUfoRig(def);
    default:
      return null;
  }
}

type Senses = Parameters<typeof createSenses>[2];

function finishRig(root: THREE.Group, def: EnemyDef, senses: Senses, animate: (phase: number) => void): EnemyRig {
  const s = createSenses(root, def, senses);
  if (def.scale) root.scale.setScalar(def.scale);
  // O cone mostra o alcance real, mesmo com o boneco em outra escala
  if (def.scale) s.coneMesh.scale.setScalar(1 / def.scale);
  return {
    root,
    coneMesh: s.coneMesh,
    alertSprite: s.alertSprite,
    setSearching: s.setSearching,
    setWalkCycle: (phase, alertState) => {
      animate(phase);
      s.setAlert(alertState);
    },
  };
}

function createRatRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const fur = std('#8b7d74', 0.95);
  const pink = std('#f0a6a6', 0.8);
  const bodyGeo = ball(0.72);
  bodyGeo.scale(0.85, 0.85, 1.35);
  const head = new THREE.Group();
  head.position.set(0, 0.85, 1.05);
  const snout = new THREE.ConeGeometry(0.26, 0.62, 12);
  snout.rotateX(Math.PI * 0.5);
  head.add(mesh(ball(0.42), fur, 0, 0, 0), mesh(snout, fur, 0, -0.08, 0.48), mesh(ball(0.1), pink, 0, -0.06, 0.8));
  head.add(mesh(box(0.16, 0.18, 0.06), std('#f8fafc'), 0, -0.26, 0.6, false));
  for (const s of [-1, 1]) {
    const ear = mesh(cyl(0.27, 0.27, 0.07, 18), pink, s * 0.36, 0.38, -0.05);
    ear.rotation.x = Math.PI * 0.5;
    head.add(ear, mesh(ball(0.09), glow('#fef08a'), s * 0.18, 0.12, 0.35, false));
  }
  const tail = mesh(new THREE.TorusGeometry(0.75, 0.07, 8, 20, Math.PI * 0.9), pink, 0, 0.35, -1.55);
  tail.rotation.set(Math.PI * 0.5, 0, 0);
  const feet = [[-0.42, 0.55], [0.42, 0.55], [-0.42, -0.6], [0.42, -0.6]].map(([x, z]) => mesh(ball(0.19), pink, x, 0.16, z));
  root.add(mesh(bodyGeo, fur, 0, 0.72, -0.1), head, tail, ...feet);
  return finishRig(root, def, { color: '#fecaca', coneOpacity: 0.2, intensity: 24, lightY: 1.3, lightZ: 1.2, alertY: 2.4 }, (phase) => {
    feet.forEach((f, i) => (f.position.y = 0.16 + Math.max(0, Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI))) * 0.16));
    tail.rotation.z = Math.sin(phase * 0.6) * 0.4;
    head.rotation.z = Math.sin(phase * 0.5) * 0.08;
  });
}

function createSackmanRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const coat = std('#57534e', 0.95);
  const dark = std('#292524', 0.95);
  const legs = [-0.18, 0.18].map((x) => mesh(new THREE.CapsuleGeometry(0.12, 0.6, 6, 8), dark, x, 0.45, 0));
  const sackGeo = ball(0.85);
  sackGeo.scale(1, 1.1, 0.9);
  const sack = mesh(sackGeo, std('#b08d57', 0.98), 0.1, 1.6, -0.75);
  root.add(
    ...legs,
    mesh(cyl(0.3, 0.52, 1.45), coat, 0, 1.45, 0),
    mesh(ball(0.3), std('#d6b99c', 0.8), 0, 2.38, 0.08),
    mesh(cyl(0.34, 0.38, 0.22), dark, 0, 2.62, 0.05),
    mesh(cyl(0.52, 0.52, 0.05, 18), dark, 0, 2.52, 0.08),
    sack,
    mesh(cyl(0.12, 0.3, 0.36), std('#8a6a3c'), 0.1, 2.55, -0.62)
  );
  // Remendo do saco
  root.add(mesh(box(0.42, 0.42, 0.05), std('#c2410c'), 0.1, 1.7, -1.52, false));

  const earMat = new THREE.SpriteMaterial({
    map: canvasTexture(128, (ctx) => {
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '78px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👂', 64, 70);
    }),
    depthTest: false,
    fog: false,
  });
  const ear = new THREE.Sprite(earMat);
  ear.position.set(0, 4.1, 0);
  ear.renderOrder = 11;
  const earRing = flat(new THREE.RingGeometry((def.listen?.radius ?? 1) - 0.18, def.listen?.radius ?? 1, 64), glow('#fbbf24', 0.5), 0.19);
  ear.visible = earRing.visible = false;
  root.add(ear, earRing);

  const rig = finishRig(root, def, { color: '#fde68a', coneOpacity: 0.2, intensity: 30, lightY: 1.9, lightZ: 0.5, alertY: 3.6 }, (phase) => {
    legs[0].rotation.x = Math.sin(phase) * 0.4;
    legs[1].rotation.x = -legs[0].rotation.x;
    sack.rotation.z = Math.sin(phase) * 0.06;
    const s = 1.7 + Math.sin(performance.now() / 110) * 0.14;
    ear.scale.set(s, s, 1);
  });
  rig.setListening = (on) => {
    ear.visible = earRing.visible = on;
  };
  return rig;
}

function createChupacabraRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const skin = std('#4d7c5a', 0.85);
  const dark = std('#26483a', 0.9);
  const body = new THREE.Group();
  const bodyGeo = new THREE.CapsuleGeometry(0.36, 0.7, 8, 12);
  bodyGeo.rotateX(0.7);
  body.add(mesh(bodyGeo, skin, 0, 0.95, -0.05), mesh(ball(0.4), skin, 0, 1.55, 0.42));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.ConeGeometry(0.13, 0.6, 8), dark, s * 0.3, 1.98, 0.3);
    ear.rotation.z = -s * 0.45;
    body.add(ear, mesh(ball(0.13), glow('#86efac'), s * 0.17, 1.62, 0.74, false), mesh(new THREE.ConeGeometry(0.04, 0.13, 6), std('#f8fafc'), s * 0.09, 1.32, 0.75, false));
  }
  for (let i = 0; i < 4; i++) {
    const spike = mesh(new THREE.ConeGeometry(0.1, 0.36, 6), dark, 0, 1.45 - i * 0.24, -0.22 - i * 0.12);
    spike.rotation.x = -0.9;
    body.add(spike);
  }
  const legs = [-0.3, 0.3].map((x) => mesh(new THREE.CapsuleGeometry(0.13, 0.35, 6, 8), dark, x, 0.34, -0.1));
  root.add(body, ...legs);
  return finishRig(root, def, { color: '#bbf7d0', coneOpacity: 0.2, intensity: 24, lightY: 1.6, lightZ: 0.7, alertY: 2.9 }, (phase) => {
    // Anda aos pulinhos
    const hop = Math.abs(Math.sin(phase * 0.6));
    body.position.y = hop * 0.42;
    legs.forEach((l) => (l.position.y = 0.34 + hop * 0.32));
  });
}

function createLurerRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const suit = std('#7e4a86', 0.8);
  const dark = std('#2e1a38', 0.9);
  const legs = [-0.17, 0.17].map((x) => mesh(new THREE.CapsuleGeometry(0.12, 0.45, 6, 8), dark, x, 0.38, 0));
  const candy = new THREE.Group();
  candy.position.set(0.62, 1.35, 0.42);
  candy.add(mesh(cyl(0.03, 0.03, 0.6, 6), std('#f8fafc'), 0, 0, 0), mesh(ball(0.23), glow('#f472b6'), 0, 0.4, 0));
  const arm = mesh(new THREE.CapsuleGeometry(0.09, 0.5, 6, 8), suit, 0.45, 1.4, 0.2);
  arm.rotation.set(-0.9, 0, 0.5);
  root.add(
    ...legs,
    mesh(cyl(0.3, 0.42, 1.1), suit, 0, 1.2, 0),
    mesh(ball(0.29), std('#e0bfa0', 0.8), 0, 1.98, 0),
    // Máscara: sorriso falso
    mesh(cyl(0.36, 0.36, 0.06, 18), dark, 0, 2.18, 0),
    mesh(cyl(0.24, 0.27, 0.42), dark, 0, 2.4, 0),
    mesh(box(0.3, 0.07, 0.04), glow('#fef3c7'), 0, 1.88, 0.28, false),
    arm,
    candy
  );
  return finishRig(root, def, { color: '#fbcfe8', coneOpacity: 0.22, intensity: 34, lightY: 1.8, lightZ: 0.4, alertY: 3.1 }, (phase) => {
    legs[0].rotation.x = Math.sin(phase) * 0.45;
    legs[1].rotation.x = -legs[0].rotation.x;
    candy.rotation.y = phase * 0.4;
  });
}

function createBlobRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const jelly = new THREE.MeshStandardMaterial({
    color: '#a855f7', emissive: '#7e22ce', emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.88,
  });
  const body = new THREE.Group();
  const dome = new THREE.SphereGeometry(1.45, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
  body.add(mesh(dome, jelly, 0, 0.15, 0), mesh(ball(0.5), jelly, 1.15, 0.3, 0.4), mesh(ball(0.42), jelly, -1.2, 0.26, -0.3), mesh(ball(0.36), jelly, -0.5, 0.24, 1.25));
  for (const s of [-1, 1]) {
    body.add(mesh(ball(0.27), std('#f8fafc', 0.3), s * 0.45, 1.05, 1.02, false), mesh(ball(0.13), std('#1e1b4b', 0.3), s * 0.45, 1.06, 1.25, false));
  }
  const mouth = mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 16, Math.PI), std('#4c1d95'), 0, 0.66, 1.3, false);
  mouth.rotation.z = Math.PI;
  body.add(mouth);
  root.add(body);
  let frozen = false;
  const rig = finishRig(root, def, { color: '#d9f99d', coneOpacity: 0, intensity: 12, lightY: 2.2, lightZ: 0.6, alertY: 2.9 }, () => {
    const t = performance.now() / 300;
    if (!frozen) body.scale.set(1 + Math.sin(t) * 0.06, 1 - Math.sin(t) * 0.09, 1 + Math.cos(t) * 0.06);
  });
  rig.setResting = (resting) => {
    if (resting === frozen) return;
    frozen = resting;
    jelly.color.set(resting ? '#a5e8ff' : '#a855f7');
    jelly.emissive.set(resting ? '#0ea5e9' : '#7e22ce');
  };
  return rig;
}

function createWizardRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const robe = std('#3b2a78', 0.9);
  const trim = std('#fbbf24', 0.4, 0.3);
  const hat = mesh(new THREE.ConeGeometry(0.36, 1.05, 14), robe, 0, 2.75, -0.04);
  hat.rotation.x = -0.14;
  const staff = new THREE.Group();
  staff.position.set(0.62, 0, 0.3);
  const orb = mesh(ball(0.2), glow('#c084fc'), 0, 2.45, 0, false);
  staff.add(mesh(cyl(0.05, 0.06, 2.3, 8), std('#5c3a21'), 0, 1.15, 0), orb);
  const beardGeo = new THREE.ConeGeometry(0.22, 0.6, 10);
  beardGeo.rotateX(Math.PI);
  root.add(
    mesh(cyl(0.24, 0.68, 1.9), robe, 0, 0.98, 0),
    mesh(cyl(0.69, 0.72, 0.12, 18), trim, 0, 0.12, 0),
    mesh(ball(0.29), std('#d8c3b0', 0.8), 0, 2.1, 0),
    mesh(beardGeo, std('#e2e8f0'), 0, 1.75, 0.2),
    mesh(cyl(0.58, 0.58, 0.06, 20), robe, 0, 2.28, 0),
    hat,
    staff
  );
  return finishRig(root, def, { color: '#d8b4fe', coneOpacity: 0.24, intensity: 34, lightY: 2.2, lightZ: 0.4, alertY: 3.8 }, (phase) => {
    staff.position.y = Math.abs(Math.sin(phase * 0.5)) * 0.14;
    orb.scale.setScalar(1 + Math.sin(performance.now() / 200) * 0.18);
  });
}

function createCrowRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const black = std('#111827', 0.7);
  const wood = std('#5c4a3a', 0.95);
  const bird = new THREE.Group();
  bird.position.y = 2.5;
  const bodyGeo = ball(0.3);
  bodyGeo.scale(0.85, 0.95, 1.35);
  const beak = new THREE.ConeGeometry(0.08, 0.3, 8);
  beak.rotateX(Math.PI * 0.5);
  const wings = [-1, 1].map((s) => mesh(box(0.08, 0.3, 0.6), black, s * 0.28, 0.02, -0.05));
  bird.add(mesh(bodyGeo, black, 0, 0, 0), mesh(ball(0.2), black, 0, 0.32, 0.26), mesh(beak, std('#f59e0b'), 0, 0.3, 0.52, false), ...wings);
  for (const s of [-1, 1]) bird.add(mesh(ball(0.05), glow('#fca5a5'), s * 0.12, 0.38, 0.4, false));
  root.add(mesh(cyl(0.08, 0.12, 2.1, 8), wood, 0, 1.05, 0), mesh(box(1.2, 0.1, 0.1), wood, 0, 2.12, 0), bird);
  let resting = false;
  const rig = finishRig(root, def, { color: '#fca5a5', coneOpacity: 0.14, intensity: 0, lightY: 2.4, lightZ: 0.2, alertY: 3.7 }, () => {
    const t = performance.now() / 1000;
    // Distraído, o corvo bate as asas e olha para o céu
    wings.forEach((w, i) => (w.rotation.z = resting ? (i ? 1 : -1) * (0.7 + Math.sin(t * 18) * 0.6) : 0));
    bird.rotation.x = resting ? -0.5 : 0;
    bird.rotation.y = Math.sin(t * 1.3) * 0.7;
  });
  rig.setResting = (r) => (resting = r);
  return rig;
}

function createProbeRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const shell = std('#94a3b8', 0.25, 0.7);
  const drone = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 26), std('#4ade80', 0.4, 0.3), 0, 0, 0);
  ring.rotation.x = Math.PI * 0.5;
  drone.add(mesh(ball(0.42), shell, 0, 0, 0), mesh(ball(0.2), glow('#4ade80'), 0, 0.02, 0.32, false), ring, mesh(cyl(0.02, 0.02, 0.5, 6), shell, 0, 0.6, 0), mesh(ball(0.08), glow('#f87171'), 0, 0.88, 0, false));
  root.add(drone);
  return finishRig(root, def, { color: '#86efac', coneOpacity: 0.24, intensity: 34, lightY: 1.7, lightZ: 0.4, alertY: 3.1 }, () => {
    const t = performance.now() / 1000;
    drone.position.y = 1.65 + Math.sin(t * 2.2) * 0.16;
    ring.rotation.z = t * 2;
  });
}

function createUfoRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const ship = new THREE.Group();
  const hull = ball(2.3);
  hull.scale(1, 0.24, 1);
  const dome = new THREE.SphereGeometry(0.95, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  ship.add(
    mesh(hull, std('#94a3b8', 0.3, 0.7), 0, 0, 0),
    mesh(dome, new THREE.MeshStandardMaterial({ color: '#a7f3d0', emissive: '#10b981', emissiveIntensity: 0.4, transparent: true, opacity: 0.55, roughness: 0.1 }), 0, 0.35, 0),
    mesh(ball(0.36), std('#84cc16', 0.6), 0, 0.72, 0)
  );
  for (const s of [-1, 1]) ship.add(mesh(ball(0.11), std('#0f172a', 0.2), s * 0.15, 0.8, 0.29, false));
  const bulbs = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return mesh(ball(0.15), glow(i % 2 ? '#fde047' : '#4ade80'), Math.cos(a) * 1.95, -0.12, Math.sin(a) * 1.95, false);
  });
  ship.add(...bulbs);
  const beam = mesh(new THREE.CylinderGeometry(0.7, def.visionRange, 4.4, 28, 1, true), glow('#4ade80', 0.2), 0, 2.2, 0, false);
  (beam.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
  root.add(ship, beam);
  const rig = finishRig(root, def, { color: '#4ade80', coneOpacity: 0.34, intensity: 60, lightY: 4.2, lightZ: 0, alertY: 6.4 }, () => {
    const t = performance.now() / 1000;
    ship.position.y = 4.8 + Math.sin(t * 1.6) * 0.22;
    ship.rotation.y = t * 0.8;
  });
  const setSearching = rig.setSearching;
  rig.setSearching = (on) => {
    setSearching?.(on);
    beam.visible = on;
  };
  return rig;
}

// ============================================================================
// Obstáculos (com colisão)
// ============================================================================

export function createLateObstacle(obs: ObstacleDef): THREE.Group | null {
  const g = new THREE.Group();
  const { w, d, height: h } = obs;
  const color = obs.color ?? '#94a3b8';
  switch (obs.kind) {
    case 'pipe': {
      const long = Math.max(w, d);
      const geo = cyl(h * 0.5, h * 0.5, long, 18);
      if (w > d) geo.rotateZ(Math.PI * 0.5);
      else geo.rotateX(Math.PI * 0.5);
      const hole = cyl(h * 0.4, h * 0.4, long + 0.04, 18);
      if (w > d) hole.rotateZ(Math.PI * 0.5);
      else hole.rotateX(Math.PI * 0.5);
      g.add(mesh(geo, std(color, 0.6, 0.4), 0, h * 0.5, 0), mesh(hole, std('#0b1120', 1), 0, h * 0.5, 0, false));
      return g;
    }
    case 'hayBale': {
      g.add(mesh(box(w, h, d), std('#d9a441', 1), 0, h * 0.5, 0));
      for (const x of [-0.25, 0.25]) g.add(mesh(box(0.08, h + 0.03, d + 0.03), std('#92400e'), w * x, h * 0.5, 0, false));
      return g;
    }
    case 'coop': {
      const roof = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.5, 4), std('#b91c1c'), 0, h * 0.85, 0);
      roof.rotation.y = Math.PI * 0.25;
      g.add(mesh(box(w, h * 0.62, d), std('#c08552', 0.95), 0, h * 0.31, 0), roof, mesh(box(0.8, 0.9, 0.05), std('#1c1917'), 0, 0.5, d * 0.5 + 0.02, false));
      for (const x of [-0.35, 0.35]) g.add(mesh(box(0.5, 0.4, 0.05), glow('#fde68a'), x * w, h * 0.4, d * 0.5 + 0.02, false));
      return g;
    }
    case 'workbench': {
      const wood = std('#a16207', 0.9);
      g.add(mesh(box(w, 0.14, d), wood, 0, h, 0));
      for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(mesh(box(0.14, h, 0.14), wood, x * (w * 0.5 - 0.1), h * 0.5, z * (d * 0.5 - 0.1)));
      g.add(mesh(box(0.5, 0.3, 0.3), std('#dc2626'), -w * 0.15, h + 0.22, 0), mesh(cyl(0.12, 0.12, 0.34), std('#38bdf8'), w * 0.22, h + 0.24, 0.1));
      return g;
    }
    case 'tarp': {
      // Lona: a parte de cima é fechada e a barra fica aberta para passar abaixado
      const cloth = std(color, 0.95);
      g.add(mesh(box(w, h - 1.0, 0.1), cloth, 0, 1.0 + (h - 1.0) * 0.5, 0));
      const folds = Math.max(2, Math.round(w / 0.7));
      for (let i = 0; i < folds; i++) g.add(mesh(cyl(0.1, 0.13, h - 1.0, 8), cloth, -w * 0.5 + (i + 0.5) * (w / folds), 1.0 + (h - 1.0) * 0.5, 0.06));
      for (const x of [-1, 1]) g.add(mesh(cyl(0.07, 0.07, h, 8), std('#64748b'), x * w * 0.5, h * 0.5, 0));
      return g;
    }
    case 'cart': {
      const crate = std('#b7793f', 0.95);
      g.add(mesh(box(w, 0.16, d), std('#475569', 0.5, 0.5), 0, 0.4, 0));
      const n = Math.max(1, Math.round(Math.max(w, d) / 1.3));
      const long = w > d;
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n - 0.5) * Math.max(w, d);
        g.add(mesh(box(1.12, 1.0, 1.0), crate, long ? o : 0, 1.0, long ? 0 : o));
        if (i % 2 === 0) g.add(mesh(box(0.85, 0.75, 0.8), std('#d19a5b', 0.95), long ? o : 0, 1.9, long ? 0 : o));
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const wheel = cyl(0.2, 0.2, 0.12);
        wheel.rotateZ(Math.PI * 0.5);
        g.add(mesh(wheel, std('#0f172a'), x * w * 0.42, 0.2, z * d * 0.42));
      }
      return g;
    }
    case 'hydrant': {
      const red = std('#dc2626', 0.45, 0.2);
      const side = cyl(0.17, 0.17, 1.15);
      side.rotateZ(Math.PI * 0.5);
      g.add(mesh(cyl(0.34, 0.42, 1.15), red, 0, 0.58, 0), mesh(ball(0.36), red, 0, 1.18, 0), mesh(side, std('#cbd5e1', 0.3, 0.6), 0, 0.75, 0));
      return g;
    }
    case 'statue': {
      const stone = std('#a3a8bd', 0.95);
      g.add(mesh(box(w, 0.7, d), std('#6b7190', 0.95), 0, 0.35, 0), mesh(cyl(0.26, 0.48, 1.3), stone, 0, 1.35, 0), mesh(ball(0.32), stone, 0, 2.25, 0));
      for (const s of [-1, 1]) {
        const wing = mesh(box(0.1, 0.9, 0.5), stone, s * 0.5, 1.6, -0.1);
        wing.rotation.z = s * -0.4;
        g.add(wing);
      }
      return g;
    }
    case 'station': {
      // Delegacia: fachada clara, porta aberta iluminada e faixa azul
      const wall = std('#e2e8f0', 0.9);
      g.add(mesh(box(w, h, d), wall, 0, h * 0.5, 0), mesh(box(w + 0.2, 0.7, d + 0.2), std('#0284c7', 0.6), 0, h - 0.5, 0));
      for (const x of [-0.3, 0, 0.3]) g.add(mesh(box(1.4, 1.2, 0.06), glow('#fde68a'), x * w, h * 0.5, d * 0.5 + 0.03, false));
      return g;
    }
    default:
      return null;
  }
}

// ============================================================================
// Armadilhas do chão
// ============================================================================

export function createLateHazard(h: GroundHazardDef): THREE.Group {
  const g = new THREE.Group();
  const r = h.radius;
  if (h.kind === 'cans') {
    g.add(flat(new THREE.CircleGeometry(r, 22), glow('#fbbf24', 0.16), 0.01));
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3;
      const geo = cyl(0.13, 0.13, 0.36, 12);
      geo.rotateX(Math.PI * 0.5);
      const can = mesh(geo, std(['#e2e8f0', '#ef4444', '#38bdf8'][i % 3], 0.35, 0.6), Math.cos(a) * r * 0.62, 0.13, Math.sin(a) * r * 0.62);
      can.rotation.y = i * 1.3;
      g.add(can);
    }
  } else if (h.kind === 'slime') {
    const goo = new THREE.MeshStandardMaterial({ color: '#84cc16', emissive: '#4d7c0f', emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.85 });
    g.add(flat(new THREE.CircleGeometry(r, 24), goo, 0.02));
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3;
      g.add(flat(new THREE.CircleGeometry(r * 0.38, 14), goo, 0.03 + i * 0.002, Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85));
    }
  } else if (h.kind === 'rune') {
    const m = glow('#c084fc', 0.85);
    g.add(flat(new THREE.CircleGeometry(r, 30), glow('#7e22ce', 0.35), 0.01), flat(new THREE.RingGeometry(r * 0.86, r, 34), m, 0.02), flat(new THREE.RingGeometry(r * 0.42, r * 0.52, 3), m, 0.03), flat(new THREE.RingGeometry(r * 0.6, r * 0.67, 5), m, 0.03));
  } else {
    // Isca: doces brilhantes dentro de um círculo rosa
    g.add(flat(new THREE.CircleGeometry(r, 26), glow('#f472b6', 0.3), 0.01), flat(new THREE.RingGeometry(r * 0.88, r, 30), glow('#f472b6', 0.9), 0.02));
    ['#f472b6', '#fde047', '#38bdf8', '#4ade80'].forEach((c, i) => {
      const a = i * 1.57 + 0.4;
      const x = Math.cos(a) * r * 0.45;
      const z = Math.sin(a) * r * 0.45;
      if (i % 2) g.add(mesh(box(0.36, 0.36, 0.36), glow(c), x, 0.2, z));
      else g.add(mesh(ball(0.2), glow(c), x, 0.55, z), mesh(cyl(0.025, 0.025, 0.5, 6), std('#f8fafc'), x, 0.25, z));
    });
  }
  return g;
}

// ============================================================================
// Objetos de cena
// ============================================================================

export function createLateProp(item: InteractableDef, level: LevelDef): PhaseProp | null {
  const g = new THREE.Group();
  const still = (): PhaseProp => ({ group: g, animate: () => {} });
  const pulse = (ring: THREE.Mesh, time: number, active: boolean): void => {
    ring.visible = !active;
    ring.scale.setScalar(1 + Math.sin(time * 4) * 0.07);
  };

  switch (item.kind) {
    case 'canStack': {
      const cans = [[-0.32, 0.25, 0], [0.32, 0.25, 0], [0, 0.75, 0]].map(([x, y, z], i) => mesh(cyl(0.27, 0.27, 0.5), std(['#cbd5e1', '#ef4444', '#fbbf24'][i], 0.35, 0.6), x, y, z));
      const ring = highlightRing('#fbbf24', 1.1, 1.26);
      g.add(...cans, ring);
      return {
        group: g,
        animate: (t, on) => {
          pulse(ring, t, on);
          cans.forEach((c, i) => (c.rotation.z = on ? Math.sin(t * 30 + i) * 0.35 : 0));
        },
      };
    }
    case 'lightSwitch': {
      const lampMat = glow('#475569');
      const ring = highlightRing('#fde047', 1.2, 1.36);
      const light = new THREE.SpotLight('#fff7cc', 0, 34, 0.95, 0.5, 0.8);
      light.position.set(0, 5.6, 0);
      light.target.position.set(-6, 0, -5);
      const pool = flat(new THREE.CircleGeometry(6.5, 36), glow('#fef9c3', 0.2), 0.14, -5, -5);
      g.add(mesh(cyl(0.11, 0.15, 5.6, 10), std('#64748b', 0.5, 0.5), 0, 2.8, 0), mesh(box(1.1, 0.7, 0.5), std('#334155'), -0.2, 5.6, 0), mesh(box(0.95, 0.5, 0.08), lampMat, -0.2, 5.55, 0.28, false), mesh(box(0.42, 0.6, 0.24), std('#dc2626'), 0, 1.35, 0.2), ring, light, light.target, pool);
      return {
        group: g,
        animate: (t, on) => {
          pulse(ring, t, on);
          lampMat.color.set(on ? '#fffbeb' : '#475569');
          light.intensity = on ? 260 : 0;
          pool.visible = on;
        },
      };
    }
    case 'cartHandle':
    case 'valve': {
      const isValve = item.kind === 'valve';
      const ring = highlightRing(isValve ? '#38bdf8' : '#fbbf24', 1.3, 1.46);
      g.add(ring);
      if (!isValve) return { group: g, animate: (t, on) => pulse(ring, t, on) };
      const wheel = mesh(new THREE.TorusGeometry(0.32, 0.07, 8, 18), std('#f87171', 0.4), 0, 1.65, 0);
      wheel.rotation.x = Math.PI * 0.5;
      const drops = Array.from({ length: 26 }, () => mesh(ball(0.13), glow('#bae6fd', 0.85), 0, 0, 0, false));
      g.add(wheel, ...drops);
      return {
        group: g,
        animate: (t, on) => {
          pulse(ring, t, false);
          if (on) wheel.rotation.z = t * 9;
          drops.forEach((dr, i) => {
            const p = (t * 1.4 + i / drops.length) % 1;
            const a = i * 2.4;
            dr.visible = on;
            dr.position.set(Math.cos(a) * p * 3, 1.2 + Math.sin(p * Math.PI) * 1.5 - p, Math.sin(a) * p * 3);
          });
        },
      };
    }
    case 'candle': {
      const flame = mesh(new THREE.ConeGeometry(0.2, 0.62, 10), glow('#fb923c'), 0, 2.5, 0, false);
      const core = mesh(ball(0.12), glow('#fef08a'), 0, 2.32, 0, false);
      const light = new THREE.PointLight('#c084fc', 14, 8, 1.4);
      light.position.set(0, 2.6, 0);
      const ring = highlightRing('#c084fc', 1.0, 1.16);
      g.add(mesh(cyl(0.45, 0.6, 0.4), std('#4c4672'), 0, 0.2, 0), mesh(cyl(0.22, 0.26, 1.8), std('#f5f3ff', 0.6), 0, 1.25, 0), flame, core, light, ring);
      return {
        group: g,
        animate: (t, out) => {
          pulse(ring, t, out);
          flame.visible = core.visible = !out;
          light.intensity = out ? 0 : 12 + Math.sin(t * 13 + item.x) * 3;
          flame.scale.set(1, 1 + Math.sin(t * 16 + item.x) * 0.16, 1);
        },
      };
    }
    case 'alarmButton': {
      const btnMat = glow('#ef4444');
      const btn = mesh(cyl(0.42, 0.42, 0.26, 20), btnMat, 0, 1.52, 0);
      const ring = highlightRing('#f87171', 1.5, 1.68);
      const skyBeam = mesh(new THREE.CylinderGeometry(2.4, 0.4, 26, 20, 1, true), glow('#ffffff', 0.3), 0, 14, 0, false);
      const light = new THREE.PointLight('#ffffff', 0, 30, 0.9);
      light.position.set(0, 5, 0);
      g.add(mesh(cyl(0.5, 0.65, 1.4), std('#fbbf24', 0.6), 0, 0.7, 0), btn, ring, skyBeam, light);
      return {
        group: g,
        animate: (t, on) => {
          pulse(ring, t, on);
          btnMat.color.set(on || Math.sin(t * 5) > 0 ? '#ff5252' : '#991b1b');
          skyBeam.visible = on;
          light.intensity = on ? 160 : 0;
        },
      };
    }
    case 'bigBox': {
      const card = std('#c89b63', 0.98);
      const inside = std('#7c5a32', 1);
      const shell = new THREE.Group();
      shell.add(mesh(box(1.9, 1.3, 0.1), card, 0, 0.65, -0.9), mesh(box(0.1, 1.3, 1.9), card, -0.95, 0.65, 0), mesh(box(0.1, 1.3, 1.9), card, 0.95, 0.65, 0), mesh(box(1.9, 0.5, 0.1), card, 0, 0.25, 0.9));
      const lid = mesh(box(2.0, 0.1, 2.0), card, 0, 1.36, 0);
      const ring = highlightRing('#4ade80', 1.45, 1.6);
      g.add(shell, lid, flat(new THREE.PlaneGeometry(1.8, 1.8), inside, 0.15), ring);
      return {
        group: g,
        animate: (t, inUse) => {
          // Fechada enquanto a criança está dentro, com a tampa tremendo de leve
          lid.position.set(0, inUse ? 1.3 : 1.36, inUse ? 0 : -1.2);
          lid.rotation.x = inUse ? Math.sin(t * 7) * 0.015 : -1.05;
          ring.scale.setScalar(1 + Math.sin(t * 4) * 0.05);
        },
      };
    }
    case 'shelter': {
      const ring = highlightRing('#4ade80', 1.35, 1.5);
      const metal = std('#94a3b8', 0.4, 0.5);
      if (item.text === 'BANCO') {
        g.add(mesh(box(2.4, 0.14, 1.3), std('#b45309'), 0, 1.15, 0));
        for (const x of [-1.05, 1.05]) g.add(mesh(box(0.14, 1.15, 1.2), metal, x, 0.57, 0));
      } else {
        const slide = mesh(box(1.1, 0.1, 3.0), std('#f97316', 0.5), 0, 1.45, 0.25);
        slide.rotation.x = 0.42;
        g.add(slide, mesh(box(1.2, 0.12, 0.9), std('#38bdf8', 0.6), 0, 2.05, -1.5));
        for (const x of [-0.5, 0.5]) for (const z of [-1.85, -1.15]) g.add(mesh(cyl(0.06, 0.06, 2.1, 8), metal, x, 1.05, z));
      }
      g.add(ring);
      return { group: g, animate: (t) => ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06) };
    }
    case 'shield': {
      const mat = glow('#c084fc', 0.34);
      mat.side = THREE.DoubleSide;
      const wall = mesh(new THREE.PlaneGeometry(level.exitZone.w, 3.2), mat, 0, 1.6, 0, false);
      g.add(wall);
      return {
        group: g,
        animate: (t, gone) => {
          wall.visible = !gone;
          mat.opacity = 0.28 + Math.sin(t * 3) * 0.1;
        },
      };
    }
    case 'stairs': {
      for (let i = 0; i < 6; i++) g.add(mesh(box(level.exitZone.w - 0.6, 0.3 + i * 0.3, 0.42), std('#cbd5e1', 0.9), 0, 0.15 + i * 0.15, -i * 0.42));
      return still();
    }
    default:
      return null;
  }
}
