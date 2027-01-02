import * as THREE from 'three';
import type {
  BackpackColor,
  EnemyDef,
  GroundHazardDef,
  ObstacleDef,
  ProtagonistId,
  ThrowableKind,
} from '../core/types';
import { BACKPACK_HEX } from '../core/types';
import { createLateHazard, createLateObstacle } from './phase05_11_models';
import { createPhaseObstacle } from './phase03_04_models';
import { isLiteMode } from './graphicsConfig';

/**
 * Fábrica Modular de Modelos 3D (Greyboxing Estilizado — Rua, Praça e Terreno do Cão).
 *
 * Ponto de extensão para o Blender:
 * Quando houver modelos .glb exportados do Blender, basta usar `GLTFLoader`
 * dentro destas mesmas funções e retornar os mesmos rigs sem alterar `src/core/` ou `src/game/`.
 */

export interface CharacterPose {
  moving: boolean;
  running: boolean;
  sneaking: boolean;
  crouching: boolean;
  jumpY: number;
  heldItem: ThrowableKind | null;
  walkCycle: number;
  hitSwing?: number; // 0..1
}

export interface CharacterRig {
  root: THREE.Group;
  setPose: (pose: CharacterPose) => void;
  setBackpackColor: (color: BackpackColor) => void;
}

export interface ParentRig {
  root: THREE.Group;
  setWalking: (moving: boolean, walkCycle: number) => void;
}

export type EnemyAlertVisual = 'none' | 'question' | 'exclaim' | 'treat';

export interface EnemyRig {
  root: THREE.Group;
  coneMesh: THREE.Mesh;
  alertSprite: THREE.Sprite;
  /** Apaga a luz e o cone quando o inimigo não está procurando (fugindo ou descansando). */
  setSearching?: (searching: boolean) => void;
  /** Mostra a orelha acesa (Monstro do Saco). */
  setListening?: (listening: boolean) => void;
  /** Parado sem procurar: corvo distraído, Bolha congelada. */
  setResting?: (resting: boolean) => void;
  setWalkCycle: (phase: number, alertState: EnemyAlertVisual) => void;
}

function makeTextTexture(
  text: string,
  opts: {
    bg: string;
    fg: string;
    border?: string;
    width?: number;
    height?: number;
    fontSize?: number;
  }
): THREE.CanvasTexture {
  const w = opts.width ?? 256;
  const h = opts.height ?? 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, w, h);
    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
    }
    ctx.fillStyle = opts.fg;
    ctx.font = `800 ${opts.fontSize ?? 58}px "Fredoka", "Nunito", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeBadgeSpriteTexture(symbol: string, bg: string, fg: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 54, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = '900 66px "Fredoka", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, size / 2, size / 2 + 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let sharedAlertTextures: {
  question: THREE.CanvasTexture;
  exclaim: THREE.CanvasTexture;
  treat: THREE.CanvasTexture;
} | null = null;

/** Cache compartilhado para os balões ?, ! e osso (evita vazar texturas ao recriar fases). */
export function getSharedAlertTextures(): {
  question: THREE.CanvasTexture;
  exclaim: THREE.CanvasTexture;
  treat: THREE.CanvasTexture;
} {
  if (!sharedAlertTextures) {
    const question = makeBadgeSpriteTexture('?', '#f59e0b', '#0f172a');
    const exclaim = makeBadgeSpriteTexture('!', '#ef4444', '#ffffff');
    const treat = makeBadgeSpriteTexture('🦴', '#fef3c7', '#78350f');
    question.userData.shared = true;
    exclaim.userData.shared = true;
    treat.userData.shared = true;
    sharedAlertTextures = { question, exclaim, treat };
  }
  return sharedAlertTextures;
}

function buildBoneMesh(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#fefce8',
    emissive: '#fbbf24',
    emissiveIntensity: 0.28,
    roughness: 0.45,
  });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065 * scale, 0.065 * scale, 0.46 * scale, 8), mat);
  shaft.rotation.z = Math.PI * 0.5;
  const endGeo = new THREE.SphereGeometry(0.08 * scale, 8, 8);
  [
    [-0.22, 0.06],
    [-0.22, -0.06],
    [0.22, 0.06],
    [0.22, -0.06],
  ].forEach(([ox, oz]) => {
    const e = new THREE.Mesh(endGeo, mat);
    e.position.set(ox * scale, 0, oz * scale);
    g.add(e);
  });
  g.add(shaft);
  return g;
}

function buildStickMesh(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#854d0e',
    emissive: '#a16207',
    emissiveIntensity: 0.25,
    roughness: 0.85,
  });
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * scale, 0.055 * scale, 0.56 * scale, 8), mat);
  main.rotation.z = Math.PI * 0.42;
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.03 * scale, 0.22 * scale, 6), mat);
  twig.position.set(0.08 * scale, 0.05 * scale, 0.07 * scale);
  twig.rotation.x = 0.7;
  g.add(main, twig);
  return g;
}

export function createChildRig(
  protagonistId: ProtagonistId,
  backpackColor: BackpackColor
): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#f3c6a5', roughness: 0.72 });
  const jacketColor = protagonistId === 'leo' ? '#2563eb' : '#e11d48';
  const jacketMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#fef08a',
    emissive: '#a16207',
    emissiveIntensity: 0.28,
    roughness: 0.45,
  });
  const hairColor = protagonistId === 'leo' ? '#3b2414' : '#2d1a12';
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const backpackMat = new THREE.MeshStandardMaterial({
    color: BACKPACK_HEX[backpackColor],
    roughness: 0.55,
  });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.16, 0.42, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.16, 0.42, 0);

  const legGeo = new THREE.CapsuleGeometry(0.095, 0.22, 6, 10);
  const shoeGeo = new THREE.BoxGeometry(0.18, 0.12, 0.28);

  const lLegMesh = new THREE.Mesh(legGeo, pantsMat);
  lLegMesh.position.y = -0.16;
  lLegMesh.castShadow = true;
  const lShoe = new THREE.Mesh(shoeGeo, shoeMat);
  lShoe.position.set(0, -0.35, 0.06);
  lShoe.castShadow = true;
  leftLeg.add(lLegMesh, lShoe);

  const rLegMesh = new THREE.Mesh(legGeo, pantsMat);
  rLegMesh.position.y = -0.16;
  rLegMesh.castShadow = true;
  const rShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rShoe.position.set(0, -0.35, 0.06);
  rShoe.castShadow = true;
  rightLeg.add(rLegMesh, rShoe);

  bodyPivot.add(leftLeg, rightLeg);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.36, 8, 12), jacketMat);
  torso.position.y = 0.78;
  torso.castShadow = true;
  bodyPivot.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.22), backpackMat);
  pack.position.set(0, 0.82, -0.28);
  pack.castShadow = true;
  bodyPivot.add(pack);
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), backpackMat);
  packPocket.position.set(0, 0.72, -0.4);
  bodyPivot.add(packPocket);

  const armGeo = new THREE.CapsuleGeometry(0.08, 0.28, 6, 8);
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.34, 0.96, 0);
  const lArmMesh = new THREE.Mesh(armGeo, jacketMat);
  lArmMesh.position.y = -0.14;
  lArmMesh.castShadow = true;
  leftArm.add(lArmMesh);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.34, 0.96, 0);
  const rArmMesh = new THREE.Mesh(armGeo, jacketMat);
  rArmMesh.position.y = -0.14;
  rArmMesh.castShadow = true;
  rightArm.add(rArmMesh);

  // Itens na mão (pedra, osso ou graveto)
  const heldStone = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      emissive: '#38bdf8',
      emissiveIntensity: 0.45,
      roughness: 0.5,
    })
  );
  heldStone.position.set(0, -0.32, 0.12);
  heldStone.visible = false;

  const heldBone = buildBoneMesh(0.78);
  heldBone.position.set(0, -0.32, 0.16);
  heldBone.visible = false;

  const heldStick = buildStickMesh(0.85);
  heldStick.position.set(0, -0.32, 0.16);
  heldStick.visible = false;

  rightArm.add(heldStone, heldBone, heldStick);

  bodyPivot.add(leftArm, rightArm);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.32, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeMat);
    eye.position.set(ex, 0.02, 0.26);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeHighlightMat);
    glint.position.set(ex + 0.015, 0.04, 0.305);
    headGroup.add(eye, glint);
  });

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.325, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.rotation.x = -0.18;
  hairCap.position.y = 0.02;
  headGroup.add(hairCap);

  if (protagonistId === 'leo') {
    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 16), jacketMat);
    hood.rotation.x = Math.PI * 0.5;
    hood.position.set(0, -0.25, -0.05);
    headGroup.add(hood);
  } else {
    const puffGeo = new THREE.SphereGeometry(0.13, 10, 10);
    [-0.29, 0.29].forEach((px) => {
      const puff = new THREE.Mesh(puffGeo, hairMat);
      puff.position.set(px, 0.1, -0.12);
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), backpackMat);
      bow.position.set(px * 0.85, 0.17, -0.06);
      headGroup.add(puff, bow);
    });
  }

  bodyPivot.add(headGroup);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.56, 28),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.03;
  root.add(ring);

  return {
    root,
    setBackpackColor: (color: BackpackColor) => {
      backpackMat.color.set(BACKPACK_HEX[color]);
    },
    setPose: (pose: CharacterPose) => {
      const swing = pose.moving ? Math.sin(pose.walkCycle) : 0;
      const amp = pose.running ? 0.85 : pose.sneaking ? 0.35 : 0.6;
      leftLeg.rotation.x = swing * amp;
      rightLeg.rotation.x = -swing * amp;
      const hitSwing = pose.hitSwing && pose.hitSwing > 0 ? Math.sin(pose.hitSwing * Math.PI) : 0;
      leftArm.rotation.x = -swing * amp * 0.7;
      rightArm.rotation.x = hitSwing > 0 ? -1.7 * hitSwing : pose.heldItem ? -0.9 : swing * amp * 0.7;

      const crouchScaleY = pose.crouching ? 0.66 : 1;
      const bob = pose.moving ? Math.abs(Math.cos(pose.walkCycle)) * (pose.running ? 0.08 : 0.03) : 0;
      bodyPivot.scale.y += (crouchScaleY - bodyPivot.scale.y) * 0.25;
      bodyPivot.position.y = pose.jumpY + bob;
      bodyPivot.rotation.x = pose.running ? 0.18 : pose.crouching ? 0.22 : 0;
      bodyPivot.rotation.y = hitSwing * 0.35;

      heldStone.visible = pose.heldItem === 'stone' || pose.heldItem === 'can';
      heldBone.visible = pose.heldItem === 'bone';
      heldStick.visible = pose.heldItem === 'stick';
      (ring.material as THREE.MeshBasicMaterial).color.set(
        pose.crouching ? '#4ade80' : pose.sneaking ? '#fbbf24' : '#38bdf8'
      );
      (ring.material as THREE.MeshBasicMaterial).opacity = pose.crouching || pose.sneaking ? 0.68 : 0.4;
    },
  };
}

export function createParentRig(variant: 'mom' | 'dad'): ParentRig {
  const root = new THREE.Group();
  const shirtColor = variant === 'mom' ? '#f59e0b' : '#0ea5e9';
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.18, 0.56, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.18, 0.56, 0);
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.34, 6, 8);
  const ll = new THREE.Mesh(legGeo, pantsMat);
  ll.position.y = -0.22;
  ll.castShadow = true;
  const rl = new THREE.Mesh(legGeo, pantsMat);
  rl.position.y = -0.22;
  rl.castShadow = true;
  leftLeg.add(ll);
  rightLeg.add(rl);

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.52, 8, 12),
    new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 })
  );
  torso.position.y = 1.06;
  torso.castShadow = true;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#ecc09f', roughness: 0.7 })
  );
  head.position.y = 1.72;
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({ color: variant === 'mom' ? '#451a03' : '#1e293b', roughness: 0.8 })
  );
  hair.position.set(0, 1.76, -0.02);

  root.add(leftLeg, rightLeg, torso, head, hair);

  return {
    root,
    setWalking: (moving: boolean, walkCycle: number) => {
      const swing = moving ? Math.sin(walkCycle) * 0.55 : 0;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      torso.position.y = 1.06 + (moving ? Math.abs(Math.cos(walkCycle)) * 0.045 : 0);
    },
  };
}

export function createThiefRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({ color: '#1e2433', roughness: 0.85 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d8b49c', roughness: 0.75 });
  const beanieMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.9 });
  const sackMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.92 });

  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 6, 8), pantsMat);
  leftLeg.position.set(-0.18, 0.32, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 6, 8), pantsMat);
  rightLeg.position.set(0.18, 0.32, 0);
  rightLeg.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.62, 8, 12), coatMat);
  torso.position.y = 1.02;
  torso.castShadow = true;

  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), sackMat);
  sack.scale.set(1.0, 1.25, 0.85);
  sack.position.set(0.05, 1.15, -0.38);
  sack.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), skinMat);
  head.position.y = 1.68;
  head.castShadow = true;

  const beanie = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
    beanieMat
  );
  beanie.position.y = 1.72;

  const flashlight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.055, 0.32, 10),
    new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.3 })
  );
  flashlight.rotation.x = Math.PI * 0.5;
  flashlight.position.set(0.38, 1.08, 0.36);

  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.065, 12),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  lens.position.set(0.38, 1.08, 0.525);

  root.add(leftLeg, rightLeg, torso, sack, head, beanie, flashlight, lens);

  const lite = isLiteMode();
  const spotlight = new THREE.SpotLight('#ffe484', 58, def.visionRange + 3.0, def.visionHalfAngleRad + 0.08, 0.55, 1.15);
  spotlight.position.set(0.38, 1.18, 0.45);
  if (!lite) {
    spotlight.castShadow = true;
    spotlight.shadow.mapSize.set(512, 512);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, 0, def.visionRange);
    root.add(spotlight, spotTarget);
    spotlight.target = spotTarget;
  }

  const coneShape = new THREE.Shape();
  coneShape.moveTo(0, 0);
  const segments = 22;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = -def.visionHalfAngleRad + t * def.visionHalfAngleRad * 2;
    coneShape.lineTo(Math.sin(angle) * def.visionRange, Math.cos(angle) * def.visionRange);
  }
  coneShape.lineTo(0, 0);
  const coneGeo = new THREE.ShapeGeometry(coneShape);
  coneGeo.rotateX(Math.PI * 0.5);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: lite ? 0.32 : 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.y = 0.045;
  root.add(coneMesh);

  const { question: qTex, exclaim: eTex } = getSharedAlertTextures();
  const alertMat = new THREE.SpriteMaterial({ map: qTex, transparent: true, depthTest: false });
  const alertSprite = new THREE.Sprite(alertMat);
  alertSprite.position.set(0, 2.55, 0);
  alertSprite.scale.set(0.95, 0.95, 1);
  alertSprite.visible = false;
  root.add(alertSprite);

  return {
    root,
    coneMesh,
    alertSprite,
    setWalkCycle: (phase: number, alertState: EnemyAlertVisual) => {
      const s = Math.sin(phase) * 0.45;
      leftLeg.rotation.x = s;
      rightLeg.rotation.x = -s;
      torso.position.y = 1.02 + Math.abs(Math.cos(phase)) * 0.04;

      if (alertState === 'none') {
        alertSprite.visible = false;
        coneMat.color.set('#fde047');
        coneMat.opacity = 0.23;
        spotlight.color.set('#ffe484');
      } else if (alertState === 'question' || alertState === 'treat') {
        alertSprite.visible = true;
        alertMat.map = qTex;
        coneMat.color.set('#fb923c');
        coneMat.opacity = 0.3;
        spotlight.color.set('#fdba74');
      } else {
        alertSprite.visible = true;
        alertMat.map = eTex;
        coneMat.color.set('#ef4444');
        coneMat.opacity = 0.38;
        spotlight.color.set('#f87171');
      }
    },
  };
}

/**
 * Cachorro Louco 3D (Fase 2) — quadrúpede estilizado com pelos arrepiados,
 * coleira vermelha, olhos amarelos brilhantes, rabo balançando e badge de osso (🦴).
 */
export function createDogRig(def: EnemyDef): EnemyRig {
  const root = new THREE.Group();
  const s = def.scale ?? 1.25;
  const bodyGroup = new THREE.Group();
  bodyGroup.scale.setScalar(s);
  root.add(bodyGroup);

  const furMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.92 });
  const spikeMat = new THREE.MeshStandardMaterial({ color: '#473c35', roughness: 0.95 });
  const collarMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.5 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#fde047', fog: false });

  // Tronco
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.54, 1.18), furMat);
  torso.position.set(0, 0.62, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Pelos arrepiados no dorso
  [-0.32, 0, 0.32].forEach((sz) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 6), spikeMat);
    spike.position.set(0, 0.98, sz);
    bodyGroup.add(spike);
  });

  // 4 patas
  const legGeo = new THREE.CapsuleGeometry(0.095, 0.32, 6, 8);
  const legFL = new THREE.Mesh(legGeo, furMat);
  legFL.position.set(-0.22, 0.28, 0.42);
  const legFR = new THREE.Mesh(legGeo, furMat);
  legFR.position.set(0.22, 0.28, 0.42);
  const legBL = new THREE.Mesh(legGeo, furMat);
  legBL.position.set(-0.22, 0.28, -0.42);
  const legBR = new THREE.Mesh(legGeo, furMat);
  legBR.position.set(0.22, 0.28, -0.42);
  [legFL, legFR, legBL, legBR].forEach((l) => {
    l.castShadow = true;
    bodyGroup.add(l);
  });

  // Coleira vermelha arrebentada
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 8, 14), collarMat);
  collar.position.set(0, 0.72, 0.54);
  bodyGroup.add(collar);

  // Cabeça + focinho + orelhas pontudas + olhos brilhantes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.72);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.48), furMat);
  head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.34), spikeMat);
  snout.position.set(0, -0.06, 0.32);
  const earGeo = new THREE.ConeGeometry(0.11, 0.28, 5);
  const earL = new THREE.Mesh(earGeo, furMat);
  earL.position.set(-0.18, 0.3, -0.04);
  earL.rotation.z = 0.2;
  const earR = new THREE.Mesh(earGeo, furMat);
  earR.position.set(0.18, 0.3, -0.04);
  earR.rotation.z = -0.2;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
  eyeL.position.set(-0.14, 0.06, 0.24);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
  eyeR.position.set(0.14, 0.06, 0.24);
  headGroup.add(head, snout, earL, earR, eyeL, eyeR);
  bodyGroup.add(headGroup);

  if (!isLiteMode()) {
    const eyeGlow = new THREE.PointLight('#fbbf24', 10, 6.5, 1.5);
    eyeGlow.position.set(0, 0.9, 1.15);
    bodyGroup.add(eyeGlow);
  }

  // Rabo
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.46, 6), furMat);
  tail.position.set(0, 0.84, -0.72);
  tail.rotation.x = -0.65;
  bodyGroup.add(tail);

  // Cone visual de visão/faro no chão
  const coneShape = new THREE.Shape();
  coneShape.moveTo(0, 0);
  const segments = 22;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = -def.visionHalfAngleRad + t * def.visionHalfAngleRad * 2;
    coneShape.lineTo(Math.sin(angle) * def.visionRange, Math.cos(angle) * def.visionRange);
  }
  coneShape.lineTo(0, 0);
  const coneGeo = new THREE.ShapeGeometry(coneShape);
  coneGeo.rotateX(Math.PI * 0.5);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.y = 0.045;
  root.add(coneMesh);

  // Anel sutil de audição ao redor do cachorro
  const hearRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.28, 30),
    new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  hearRing.rotation.x = -Math.PI * 0.5;
  hearRing.position.y = 0.035;
  root.add(hearRing);

  // Sprites flutuantes ?, ! e 🦴
  const { question: qTex, exclaim: eTex, treat: tTex } = getSharedAlertTextures();
  const alertMat = new THREE.SpriteMaterial({ map: qTex, transparent: true, depthTest: false });
  const alertSprite = new THREE.Sprite(alertMat);
  alertSprite.position.set(0, 2.25, 0);
  alertSprite.scale.set(0.95, 0.95, 1);
  alertSprite.visible = false;
  root.add(alertSprite);

  return {
    root,
    coneMesh,
    alertSprite,
    setWalkCycle: (phase: number, alertState: EnemyAlertVisual) => {
      const a = Math.sin(phase) * 0.6;
      legFL.rotation.x = a;
      legBR.rotation.x = a;
      legFR.rotation.x = -a;
      legBL.rotation.x = -a;
      tail.rotation.z = Math.sin(phase * (alertState === 'treat' ? 3.2 : 1.4)) * 0.5;
      headGroup.rotation.x = alertState === 'treat' ? 0.45 : 0;

      if (alertState === 'none') {
        alertSprite.visible = false;
        coneMat.color.set('#fb923c');
        coneMat.opacity = 0.22;
        coneMesh.visible = true;
      } else if (alertState === 'question') {
        alertSprite.visible = true;
        alertMat.map = qTex;
        coneMat.color.set('#f59e0b');
        coneMat.opacity = 0.3;
        coneMesh.visible = true;
      } else if (alertState === 'treat') {
        alertSprite.visible = true;
        alertMat.map = tTex;
        coneMesh.visible = false;
      } else {
        alertSprite.visible = true;
        alertMat.map = eTex;
        coneMat.color.set('#ef4444');
        coneMat.opacity = 0.4;
        coneMesh.visible = true;
      }
    },
  };
}

export function createBeaconSiren(scale = 1): {
  group: THREE.Group;
  rotator: THREE.Group;
} {
  const group = new THREE.Group();

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45 * scale, 0.55 * scale, 0.3 * scale, 14),
    new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.4 })
  );
  group.add(base);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.42 * scale, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', fog: false })
  );
  dome.position.y = 0.26 * scale;
  group.add(dome);

  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.72 * scale, 12, 10),
    new THREE.MeshBasicMaterial({
      color: '#0ea5e9',
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  halo.position.y = 0.26 * scale;
  group.add(halo);

  const rotator = new THREE.Group();
  rotator.position.y = 0.28 * scale;

  const beamLen = 14 * scale;
  const beamGeo = new THREE.ConeGeometry(2.6 * scale, beamLen, 16, 1, true);
  beamGeo.rotateX(Math.PI * 0.5);
  beamGeo.translate(0, 0, beamLen * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const b1 = new THREE.Mesh(beamGeo, beamMat);
  const b2 = new THREE.Mesh(beamGeo, beamMat);
  b2.rotation.y = Math.PI;
  rotator.add(b1, b2);

  const blueLight = new THREE.PointLight('#38bdf8', 48 * scale, 26 * scale, 1.2);
  rotator.add(blueLight);

  group.add(rotator);
  return { group, rotator };
}

export function createObstacleMesh(obs: ObstacleDef): THREE.Object3D {
  const group = new THREE.Group();
  group.position.set(obs.x, 0, obs.z);

  switch (obs.kind) {
    case 'building': {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#273449', roughness: 0.85 })
      );
      body.position.y = obs.height * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);

      const innerSign = obs.x < 0 ? 1 : -1;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.25, obs.d * 0.65),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#3b82f6', roughness: 0.7 })
      );
      awning.position.set(innerSign * (obs.w * 0.5 + 0.35), 2.8, 0);
      awning.rotation.z = innerSign * -0.25;
      awning.castShadow = true;
      group.add(awning);

      const shutter = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 2.5),
        new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.5, roughness: 0.6 })
      );
      shutter.position.set(innerSign * (obs.w * 0.5 + 0.03), 1.25, 0);
      shutter.rotation.y = innerSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      group.add(shutter);

      for (let wz = -obs.d * 0.3; wz <= obs.d * 0.3; wz += obs.d * 0.3) {
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1, 1.3),
          new THREE.MeshBasicMaterial({ color: wz === 0 ? '#fde68a' : '#334155', transparent: true, opacity: wz === 0 ? 0.3 : 1 })
        );
        win.position.set(innerSign * (obs.w * 0.5 + 0.03), obs.height * 0.68, wz);
        win.rotation.y = innerSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        group.add(win);
      }
      break;
    }

    case 'wall': {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#475569', roughness: 0.9 })
      );
      wall.position.y = obs.height * 0.5;
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
      break;
    }

    case 'brickWall': {
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#9a3412', roughness: 0.92 })
      );
      wall.position.y = obs.height * 0.5;
      wall.castShadow = true;
      wall.receiveShadow = true;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.14, 0.16, obs.d + 0.14),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 })
      );
      cap.position.y = obs.height + 0.04;
      cap.castShadow = true;
      group.add(wall, cap);
      break;
    }

    case 'doghouse': {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w - 0.25, obs.height * 0.65, obs.d - 0.2),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#92400e', roughness: 0.88 })
      );
      base.position.y = obs.height * 0.325;
      base.castShadow = true;
      base.receiveShadow = true;

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(obs.w, obs.d) * 0.72, obs.height * 0.58, 4),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#7f1d1d', roughness: 0.78 })
      );
      roof.position.y = obs.height * 0.86;
      roof.rotation.y = Math.PI * 0.25;
      roof.castShadow = true;

      const door = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, 1.05),
        new THREE.MeshBasicMaterial({ color: '#090d16' })
      );
      door.position.set(obs.w * 0.5 - 0.1, 0.55, 0);
      door.rotation.y = Math.PI * 0.5;

      const bowl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.34, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.4 })
      );
      bowl.position.set(obs.w * 0.5 + 0.35, 0.08, 0.4);
      group.add(base, roof, door, bowl);
      break;
    }

    case 'lowFence': {
      const woodMat = new THREE.MeshStandardMaterial({ color: obs.color ?? '#854d0e', roughness: 0.88 });
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(obs.w, 0.12, 0.1), woodMat);
      rail1.position.y = obs.height * 0.72;
      const rail2 = new THREE.Mesh(new THREE.BoxGeometry(obs.w, 0.12, 0.1), woodMat);
      rail2.position.y = obs.height * 0.34;
      group.add(rail1, rail2);

      const posts = Math.max(3, Math.round(obs.w / 0.95));
      const postGeo = new THREE.BoxGeometry(0.16, obs.height, 0.14);
      for (let i = 0; i < posts; i++) {
        const t = i / (posts - 1) - 0.5;
        const p = new THREE.Mesh(postGeo, woodMat);
        p.position.set(t * (obs.w - 0.2), obs.height * 0.5, 0);
        p.castShadow = true;
        group.add(p);
      }
      // Faixa sutil amarela no topo indicando que dá para PULAR
      const topMark = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, 0.05, 0.14),
        new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.55 })
      );
      topMark.position.y = obs.height + 0.02;
      group.add(topMark);
      break;
    }

    case 'log': {
      const barkMat = new THREE.MeshStandardMaterial({ color: obs.color ?? '#6b4226', roughness: 0.95 });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, obs.w, 12), barkMat);
      cyl.rotation.z = Math.PI * 0.5;
      cyl.position.y = 0.36;
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      const ringMat = new THREE.MeshStandardMaterial({ color: '#d6b180', roughness: 0.9 });
      [-obs.w * 0.5, obs.w * 0.5].forEach((ex) => {
        const cap = new THREE.Mesh(new THREE.CircleGeometry(0.34, 12), ringMat);
        cap.position.set(ex, 0.36, 0);
        cap.rotation.y = ex > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        group.add(cap);
      });
      group.add(cyl);
      break;
    }

    case 'crate': {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#a16207', roughness: 0.85 })
      );
      box.position.y = obs.height * 0.5;
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);
      break;
    }

    case 'dumpster': {
      const bin = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#1e5f4d', metalness: 0.4, roughness: 0.55 })
      );
      bin.position.y = obs.height * 0.5;
      bin.castShadow = true;
      bin.receiveShadow = true;
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.12, 0.18, obs.d + 0.12),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 })
      );
      lid.position.y = obs.height + 0.06;
      lid.castShadow = true;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.04, 0.12, obs.d + 0.04),
        new THREE.MeshBasicMaterial({ color: '#facc15' })
      );
      stripe.position.y = obs.height * 0.72;
      group.add(bin, lid, stripe);
      break;
    }

    case 'trashBin': {
      const cyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46, 0.42, obs.height, 14),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#334155', metalness: 0.55, roughness: 0.42 })
      );
      cyl.position.y = obs.height * 0.5;
      cyl.castShadow = true;
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.06, 8, 16),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.65, roughness: 0.35 })
      );
      rim.rotation.x = Math.PI * 0.5;
      rim.position.y = obs.height;
      group.add(cyl, rim);
      break;
    }

    case 'car': {
      const carGroup = new THREE.Group();
      const chassisW = obs.facingY ? obs.d : obs.w;
      const chassisD = obs.facingY ? obs.w : obs.d;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(chassisW, 0.68, chassisD),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#64748b', metalness: 0.48, roughness: 0.38 })
      );
      base.position.y = 0.54;
      base.castShadow = true;
      base.receiveShadow = true;

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(chassisW * 0.88, 0.58, chassisD * 0.54),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#cbd5e1', metalness: 0.25, roughness: 0.3 })
      );
      cabin.position.set(0, 1.12, -chassisD * 0.05);
      cabin.castShadow = true;

      const hlMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
      const tlMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
      [-chassisW * 0.32, chassisW * 0.32].forEach((lx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.06), hlMat);
        hl.position.set(lx, 0.58, chassisD * 0.5 + 0.01);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.06), tlMat);
        tl.position.set(lx, 0.58, -chassisD * 0.5 - 0.01);
        carGroup.add(hl, tl);
      });

      const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12);
      wheelGeo.rotateZ(Math.PI * 0.5);
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 });
      [
        [-chassisW * 0.48, chassisD * 0.3],
        [chassisW * 0.48, chassisD * 0.3],
        [-chassisW * 0.48, -chassisD * 0.3],
        [chassisW * 0.48, -chassisD * 0.3],
      ].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.28, wz);
        carGroup.add(w);
      });

      carGroup.add(base, cabin);
      carGroup.rotation.y = obs.facingY ?? 0;
      group.add(carGroup);
      break;
    }

    case 'van': {
      const vanGroup = new THREE.Group();
      const vw = obs.facingY ? obs.d : obs.w;
      const vd = obs.facingY ? obs.w : obs.d;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(vw, 1.72, vd),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#cbd5e1', metalness: 0.3, roughness: 0.48 })
      );
      body.position.y = 1.15;
      body.castShadow = true;
      body.receiveShadow = true;

      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(vw * 0.86, 0.62, 0.1),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.2 })
      );
      windshield.position.set(0, 1.52, vd * 0.5 + 0.02);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(vw + 0.04, 0.22, vd + 0.04),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#0284c7', roughness: 0.6 })
      );
      stripe.position.y = 0.86;

      const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
      wheelGeo.rotateZ(Math.PI * 0.5);
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9 });
      [
        [-vw * 0.48, vd * 0.32],
        [vw * 0.48, vd * 0.32],
        [-vw * 0.48, -vd * 0.32],
        [vw * 0.48, -vd * 0.32],
      ].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.32, wz);
        vanGroup.add(w);
      });

      vanGroup.add(body, windshield, stripe);
      vanGroup.rotation.y = obs.facingY ?? 0;
      group.add(vanGroup);
      break;
    }

    case 'busStop': {
      const metalMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.35,
        roughness: 0.2,
      });
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.2, 0.18, obs.d + 0.2),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#0284c7', roughness: 0.5 })
      );
      roof.position.y = obs.height;
      roof.castShadow = true;

      const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, obs.height - 0.3, obs.d - 0.3), glassMat);
      backGlass.position.set(obs.w * 0.42, obs.height * 0.5, 0);

      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.14, obs.d * 0.68),
        new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 })
      );
      bench.position.set(obs.w * 0.15, 0.52, 0);

      const postGeo = new THREE.CylinderGeometry(0.08, 0.08, obs.height, 8);
      [
        [obs.w * 0.42, -obs.d * 0.44],
        [obs.w * 0.42, obs.d * 0.44],
        [-obs.w * 0.42, -obs.d * 0.44],
      ].forEach(([px, pz]) => {
        const p = new THREE.Mesh(postGeo, metalMat);
        p.position.set(px, obs.height * 0.5, pz);
        p.castShadow = true;
        group.add(p);
      });

      const busTex = makeTextTexture('ÔNIBUS', {
        bg: '#0284c7',
        fg: '#ffffff',
        border: '#e0f2fe',
        width: 220,
        height: 80,
        fontSize: 44,
      });
      const busSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.4), new THREE.MeshBasicMaterial({ map: busTex }));
      busSign.position.set(-obs.w * 0.52, 2.35, -obs.d * 0.44);
      busSign.rotation.y = -Math.PI * 0.5;
      group.add(roof, backGlass, bench, busSign);
      break;
    }

    case 'newsstand': {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#1e293b', roughness: 0.78 })
      );
      box.position.y = obs.height * 0.5;
      box.castShadow = true;
      box.receiveShadow = true;

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.55, 0.28, obs.d + 0.45),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#b45309', roughness: 0.65 })
      );
      roof.position.y = obs.height + 0.1;
      roof.castShadow = true;

      const jorTex = makeTextTexture('JORNAL', {
        bg: '#d97706',
        fg: '#fffbeb',
        border: '#fef3c7',
        width: 256,
        height: 80,
        fontSize: 48,
      });
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(obs.d * 0.68, 0.62),
        new THREE.MeshBasicMaterial({ map: jorTex })
      );
      sign.position.set(obs.w * 0.5 + 0.04, obs.height - 0.35, 0);
      sign.rotation.y = Math.PI * 0.5;

      group.add(box, roof, sign);
      break;
    }

    case 'bush': {
      const mat = new THREE.MeshStandardMaterial({ color: obs.color ?? '#166534', roughness: 0.9 });
      const steps = Math.max(3, Math.round(Math.max(obs.w, obs.d) / 0.85));
      for (let i = 0; i < steps; i++) {
        const t = steps === 1 ? 0 : i / (steps - 1) - 0.5;
        const ox = obs.w >= obs.d ? t * (obs.w - 0.9) : (i % 2 === 0 ? -0.1 : 0.1);
        const oz = obs.d > obs.w ? t * (obs.d - 0.9) : (i % 2 === 0 ? 0.08 : -0.08);
        const r = Math.min(obs.height * 0.52, 0.88);
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
        s.position.set(ox, r * 0.9, oz);
        s.castShadow = true;
        s.receiveShadow = true;
        group.add(s);
      }
      break;
    }

    case 'tree': {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.38, 2.2, 10),
        new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.95 })
      );
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      const crown1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.45, 1),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#2e6f40', roughness: 0.85 })
      );
      crown1.position.y = 3.1;
      crown1.castShadow = true;
      const crown2 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.05, 1),
        new THREE.MeshStandardMaterial({ color: '#3a844f', roughness: 0.85 })
      );
      crown2.position.set(0.25, 4.0, 0.2);
      group.add(trunk, crown1, crown2);
      break;
    }

    case 'bench': {
      const woodMat = new THREE.MeshStandardMaterial({ color: obs.color ?? '#92400e', roughness: 0.85 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(obs.w, 0.14, obs.d), woodMat);
      seat.position.y = 0.5;
      seat.castShadow = true;
      const back = new THREE.Mesh(new THREE.BoxGeometry(obs.w, 0.48, 0.12), woodMat);
      back.position.set(0, 0.78, -obs.d * 0.4);
      back.castShadow = true;
      const legMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7 });
      [-obs.w * 0.4, obs.w * 0.4].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, obs.d * 0.85), legMat);
        leg.position.set(lx, 0.25, 0);
        group.add(leg);
      });
      group.add(seat, back);
      break;
    }

    case 'stall': {
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, 1.0, obs.d),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.88 })
      );
      counter.position.y = 0.5;
      counter.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.3, 0.32, obs.d + 0.4),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#b45309', roughness: 0.75 })
      );
      roof.position.y = obs.height;
      roof.castShadow = true;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.32, 0.14, obs.d + 0.42),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#fef3c7', roughness: 0.7 })
      );
      stripe.position.y = obs.height - 0.12;
      group.add(counter, roof, stripe);

      const postGeo = new THREE.BoxGeometry(0.12, obs.height, 0.12);
      const postMat = new THREE.MeshStandardMaterial({ color: '#451a03' });
      [
        [-obs.w * 0.46, -obs.d * 0.42],
        [obs.w * 0.46, -obs.d * 0.42],
        [-obs.w * 0.46, obs.d * 0.42],
        [obs.w * 0.46, obs.d * 0.42],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(px, obs.height * 0.5, pz);
        group.add(post);
      });
      break;
    }

    case 'gate': {
      const g = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.4 })
      );
      g.position.y = obs.height * 0.5;
      group.add(g);
      break;
    }

    default:
      group.add(createLateObstacle(obs) ?? createPhaseObstacle(obs));
  }

  return group;
}

export function createHazardMesh(hazard: GroundHazardDef): THREE.Group {
  const group = new THREE.Group();
  group.position.set(hazard.x, 0.025, hazard.z);

  if (hazard.kind === 'leaves') {
    const base = new THREE.Mesh(
      new THREE.CircleGeometry(hazard.radius, 18),
      new THREE.MeshBasicMaterial({
        color: '#92400e',
        transparent: true,
        opacity: 0.36,
      })
    );
    base.rotation.x = -Math.PI * 0.5;
    group.add(base);

    const colors = ['#b45309', '#d97706', '#9a3412', '#a16207'];
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (i % 3) * 0.4;
      const dist = ((i * 37) % 100) / 100 * (hazard.radius * 0.85);
      const leaf = new THREE.Mesh(
        new THREE.CircleGeometry(0.24 + (i % 3) * 0.07, 5),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.9 })
      );
      leaf.rotation.x = -Math.PI * 0.5;
      leaf.rotation.z = ang;
      leaf.position.set(Math.cos(ang) * dist, 0.02 + (i % 4) * 0.01, Math.sin(ang) * dist);
      group.add(leaf);
    }
  } else if (hazard.kind !== 'puddle') {
    group.add(createLateHazard(hazard));
  } else {
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(hazard.radius, 20),
      new THREE.MeshStandardMaterial({
        color: '#1d4ed8',
        emissive: '#0c4a6e',
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.5,
        transparent: true,
        opacity: 0.78,
      })
    );
    puddle.rotation.x = -Math.PI * 0.5;
    puddle.scale.set(1.08, 0.88, 1);
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(hazard.radius * 0.86, hazard.radius * 0.98, 22),
      new THREE.MeshBasicMaterial({
        color: '#7dd3fc',
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      })
    );
    rim.rotation.x = -Math.PI * 0.5;
    rim.scale.set(1.08, 0.88, 1);
    rim.position.y = 0.01;
    group.add(puddle, rim);
  }

  return group;
}

export function createSignMesh(text: string, color: string): THREE.Group {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.07, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.5, roughness: 0.4 })
  );
  pole.position.y = 1.1;
  pole.castShadow = true;

  const isWide = text.length > 5;
  const tex = makeTextTexture(text, {
    bg: color,
    fg: '#ffffff',
    border: '#fefce8',
    width: isWide ? 340 : 256,
    height: 128,
    fontSize: isWide ? 48 : 64,
  });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(isWide ? 2.2 : 1.75, 0.88, 0.1),
    [
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshBasicMaterial({ map: tex, fog: false }),
      new THREE.MeshStandardMaterial({ color }),
    ]
  );
  board.position.y = 2.05;
  board.castShadow = true;

  group.add(pole, board);
  return group;
}

export function createThrowablePickupMesh(kind: ThrowableKind): {
  group: THREE.Group;
  ring: THREE.Mesh;
  item: THREE.Object3D;
} {
  const group = new THREE.Group();
  let item: THREE.Object3D;
  let ringColor = '#38bdf8';

  if (kind === 'can') {
    item = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.5, 14),
      new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#7f1d1d', emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.35 })
    );
    item.position.y = 0.34;
    ringColor = '#fbbf24';
  } else if (kind === 'bone') {
    item = buildBoneMesh(1.3);
    item.position.y = 0.28;
    ringColor = '#fbbf24';
  } else if (kind === 'stick') {
    item = buildStickMesh(1.3);
    item.position.y = 0.28;
    ringColor = '#f59e0b';
  } else {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        emissive: '#38bdf8',
        emissiveIntensity: 0.42,
        roughness: 0.5,
      })
    );
    rock.position.y = 0.28;
    rock.castShadow = true;
    item = rock;
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.56, 24),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.04;

  group.add(item, ring);
  return { group, ring, item };
}

export function createPoliceBeaconTower(): {
  group: THREE.Group;
  rotatingLightGroup: THREE.Group;
} {
  const group = new THREE.Group();

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(10, 9.2, 6),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.82 })
  );
  building.position.y = 4.6;
  group.add(building);

  const labelTex = makeTextTexture('POLÍCIA', {
    bg: '#0284c7',
    fg: '#ffffff',
    border: '#bae6fd',
    width: 384,
    height: 112,
    fontSize: 64,
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.0),
    new THREE.MeshBasicMaterial({ map: labelTex, fog: false })
  );
  sign.position.set(0, 7.0, 3.05);
  group.add(sign);

  const siren = createBeaconSiren(1.55);
  siren.group.position.y = 9.35;
  group.add(siren.group);

  return { group, rotatingLightGroup: siren.rotator };
}
