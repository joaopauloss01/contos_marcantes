import * as THREE from 'three';
import type {
  BackpackColor,
  EnemyDef,
  ObstacleDef,
  ProtagonistId,
} from '../core/types';
import { BACKPACK_HEX } from '../core/types';

/**
 * Fábrica Modular de Modelos 3D (Greyboxing Estilizado).
 *
 * Ponto de extensão para o Blender:
 * Quando houver modelos .glb exportados do Blender, basta usar `GLTFLoader`
 * dentro destas mesmas funções e retornar o mesmo `CharacterRig` / `EnemyRig`
 * sem alterar nenhuma linha da lógica em `src/core/` ou `src/game/`.
 */

export interface CharacterPose {
  moving: boolean;
  running: boolean;
  sneaking: boolean;
  crouching: boolean;
  jumpY: number;
  holdingStone: boolean;
  walkCycle: number;
}

export interface CharacterRig {
  root: THREE.Group;
  setPose: (pose: CharacterPose) => void;
  setBackpackColor: (color: BackpackColor) => void;
}

export interface EnemyRig {
  root: THREE.Group;
  spotlight: THREE.SpotLight;
  spotTarget: THREE.Object3D;
  coneMesh: THREE.Mesh;
  alertSprite: THREE.Sprite;
  setWalkCycle: (phase: number, alertState: 'none' | 'question' | 'exclaim') => void;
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

function makeBadgeSpriteTexture(symbol: string, bg: string, fg: string): THREE.CanvasTexture {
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
    ctx.font = '900 72px "Fredoka", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, size / 2, size / 2 + 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

  // Pernas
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

  // Tronco (moletom/jaqueta)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.36, 8, 12), jacketMat);
  torso.position.y = 0.78;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Mochila escolar colorida
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.22), backpackMat);
  pack.position.set(0, 0.82, -0.28);
  pack.castShadow = true;
  bodyPivot.add(pack);
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.06), backpackMat);
  packPocket.position.set(0, 0.72, -0.4);
  bodyPivot.add(packPocket);

  // Braços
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

  // Pedra na mão quando coletada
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
  rightArm.add(heldStone);

  bodyPivot.add(leftArm, rightArm);

  // Cabeça
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.32, 0.02);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 14), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Olhos expressivos
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.2 });
  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  [-0.1, 0.1].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), eyeMat);
    eye.position.set(ex, 0.02, 0.26);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeHighlightMat);
    glint.position.set(ex + 0.015, 0.04, 0.305);
    headGroup.add(eye, glint);
  });

  // Cabelo / capuz (Léo) ou maria-chiquinhas + laço (Lia)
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

  // Anel sutil de leitura do jogador no chão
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
      leftArm.rotation.x = -swing * amp * 0.7;
      rightArm.rotation.x = pose.holdingStone ? -0.9 : swing * amp * 0.7;

      const crouchScaleY = pose.crouching ? 0.66 : 1;
      const bob = pose.moving ? Math.abs(Math.cos(pose.walkCycle)) * (pose.running ? 0.08 : 0.03) : 0;
      bodyPivot.scale.y += (crouchScaleY - bodyPivot.scale.y) * 0.25;
      bodyPivot.position.y = pose.jumpY + bob;
      bodyPivot.rotation.x = pose.running ? 0.18 : pose.crouching ? 0.22 : 0;

      heldStone.visible = pose.holdingStone;
      (ring.material as THREE.MeshBasicMaterial).color.set(
        pose.crouching ? '#4ade80' : '#38bdf8'
      );
      (ring.material as THREE.MeshBasicMaterial).opacity = pose.crouching ? 0.68 : 0.4;
    },
  };
}

export function createParentRig(variant: 'mom' | 'dad'): THREE.Group {
  const group = new THREE.Group();
  const shirtColor = variant === 'mom' ? '#f59e0b' : '#0ea5e9';
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.78, 8, 12),
    new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65 })
  );
  body.position.y = 0.86;
  body.castShadow = true;

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#ecc09f', roughness: 0.7 })
  );
  head.position.y = 1.66;
  head.castShadow = true;

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.295, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    new THREE.MeshStandardMaterial({ color: variant === 'mom' ? '#451a03' : '#1e293b', roughness: 0.8 })
  );
  hair.position.set(0, 1.7, -0.02);

  group.add(body, head, hair);
  return group;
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

  // Saco nas costas (silhueta bem clara vista de cima)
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

  // Lanterna na mão direita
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

  // SpotLight real apontando à frente (+Z no espaço local)
  const spotlight = new THREE.SpotLight('#ffe484', 52, def.visionRange + 2.8, def.visionHalfAngleRad + 0.08, 0.55, 1.2);
  spotlight.position.set(0.38, 1.18, 0.45);
  spotlight.castShadow = true;
  spotlight.shadow.mapSize.set(512, 512);
  const spotTarget = new THREE.Object3D();
  spotTarget.position.set(0, 0, def.visionRange);
  root.add(spotlight, spotTarget);
  spotlight.target = spotTarget;

  // Cone visual translúcido no chão para leitura imediata de perigo pelas crianças
  const coneShape = new THREE.Shape();
  coneShape.moveTo(0, 0);
  const segments = 20;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = -def.visionHalfAngleRad + t * def.visionHalfAngleRad * 2;
    const px = Math.sin(angle) * def.visionRange;
    const py = Math.cos(angle) * def.visionRange;
    coneShape.lineTo(px, py);
  }
  coneShape.lineTo(0, 0);
  const coneGeo = new THREE.ShapeGeometry(coneShape);
  // Mapeia XY do shape para XZ no chão com +Y virando +Z
  coneGeo.rotateX(Math.PI * 0.5);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.y = 0.045;
  root.add(coneMesh);

  // Sprite flutuante ? / !
  const qTex = makeBadgeSpriteTexture('?', '#f59e0b', '#0f172a');
  const eTex = makeBadgeSpriteTexture('!', '#ef4444', '#ffffff');
  const alertMat = new THREE.SpriteMaterial({ map: qTex, transparent: true, depthTest: false });
  const alertSprite = new THREE.Sprite(alertMat);
  alertSprite.position.set(0, 2.55, 0);
  alertSprite.scale.set(0.95, 0.95, 1);
  alertSprite.visible = false;
  root.add(alertSprite);

  return {
    root,
    spotlight,
    spotTarget,
    coneMesh,
    alertSprite,
    setWalkCycle: (phase: number, alertState: 'none' | 'question' | 'exclaim') => {
      const s = Math.sin(phase) * 0.45;
      leftLeg.rotation.x = s;
      rightLeg.rotation.x = -s;
      torso.position.y = 1.02 + Math.abs(Math.cos(phase)) * 0.04;

      if (alertState === 'none') {
        alertSprite.visible = false;
        coneMat.color.set('#fde047');
        coneMat.opacity = 0.21;
        spotlight.color.set('#ffe484');
      } else if (alertState === 'question') {
        alertSprite.visible = true;
        alertMat.map = qTex;
        coneMat.color.set('#fb923c');
        coneMat.opacity = 0.28;
        spotlight.color.set('#fdba74');
      } else {
        alertSprite.visible = true;
        alertMat.map = eTex;
        coneMat.color.set('#ef4444');
        coneMat.opacity = 0.34;
        spotlight.color.set('#f87171');
      }
    },
  };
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

      // Toldo de loja + portas de aço estilizadas na face virada para o beco
      const innerSign = obs.x < 0 ? 1 : -1;
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.25, obs.d * 0.65),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#3b82f6', roughness: 0.7 })
      );
      awning.position.set(innerSign * (obs.w * 0.5 + 0.35), 2.8, 0);
      awning.rotation.z = innerSign * -0.25;
      awning.castShadow = true;
      group.add(awning);

      // Janelinhas superiores suavemente iluminadas
      for (let wz = -obs.d * 0.3; wz <= obs.d * 0.3; wz += obs.d * 0.3) {
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(1.1, 1.3),
          new THREE.MeshBasicMaterial({ color: '#334155' })
        );
        win.position.set(innerSign * (obs.w * 0.5 + 0.02), obs.height * 0.68, wz);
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

    case 'crate': {
      const crateMat = new THREE.MeshStandardMaterial({
        color: obs.color ?? '#a16207',
        roughness: 0.85,
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(obs.w, obs.height, obs.d), crateMat);
      box.position.y = obs.height * 0.5;
      box.castShadow = true;
      box.receiveShadow = true;
      group.add(box);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.06, 0.14, obs.d + 0.06),
        new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 })
      );
      trim.position.y = obs.height - 0.1;
      group.add(trim);
      break;
    }

    case 'dumpster': {
      const bin = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w, obs.height, obs.d),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#1e5f4d', metalness: 0.35, roughness: 0.6 })
      );
      bin.position.y = obs.height * 0.5;
      bin.castShadow = true;
      bin.receiveShadow = true;
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(obs.w + 0.12, 0.16, obs.d + 0.12),
        new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 })
      );
      lid.position.y = obs.height + 0.06;
      lid.castShadow = true;
      group.add(bin, lid);
      break;
    }

    case 'car': {
      const carGroup = new THREE.Group();
      const chassisW = obs.facingY ? obs.d : obs.w;
      const chassisD = obs.facingY ? obs.w : obs.d;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(chassisW, 0.72, chassisD),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#64748b', metalness: 0.45, roughness: 0.4 })
      );
      base.position.y = 0.55;
      base.castShadow = true;
      base.receiveShadow = true;

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(chassisW * 0.88, 0.62, chassisD * 0.54),
        new THREE.MeshStandardMaterial({ color: obs.accentColor ?? '#cbd5e1', metalness: 0.2, roughness: 0.35 })
      );
      cabin.position.set(0, 1.15, -chassisD * 0.05);
      cabin.castShadow = true;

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

    case 'bush': {
      const mat = new THREE.MeshStandardMaterial({ color: obs.color ?? '#166534', roughness: 0.9 });
      const offsets: Array<[number, number, number, number]> = [
        [0, 0.68, 0, 0.82],
        [-obs.w * 0.28, 0.56, 0.08, 0.66],
        [obs.w * 0.28, 0.58, -0.05, 0.68],
        [-0.3, 0.95, 0, 0.54],
        [0.32, 0.9, 0.05, 0.52],
      ];
      offsets.forEach(([ox, oy, oz, r]) => {
        const sphere = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), mat);
        sphere.position.set(ox, oy, oz);
        sphere.castShadow = true;
        sphere.receiveShadow = true;
        group.add(sphere);
      });
      break;
    }

    case 'tree': {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.4, 2.2, 10),
        new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.95 })
      );
      trunk.position.y = 1.1;
      trunk.castShadow = true;
      const crown1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.5, 1),
        new THREE.MeshStandardMaterial({ color: obs.color ?? '#2e6f40', roughness: 0.85 })
      );
      crown1.position.y = 3.1;
      crown1.castShadow = true;
      const crown2 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.1, 1),
        new THREE.MeshStandardMaterial({ color: '#3a844f', roughness: 0.85 })
      );
      crown2.position.set(0.3, 4.1, 0.2);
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

  const tex = makeTextTexture(text, {
    bg: color,
    fg: '#ffffff',
    border: '#fefce8',
    fontSize: text.length > 5 ? 46 : 64,
  });
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.88, 0.1),
    [
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshStandardMaterial({ color }),
      new THREE.MeshBasicMaterial({ map: tex }),
      new THREE.MeshStandardMaterial({ color }),
    ]
  );
  board.position.y = 2.05;
  board.castShadow = true;

  group.add(pole, board);
  return group;
}

export function createStoneMesh(): { group: THREE.Group; ring: THREE.Mesh; rock: THREE.Mesh } {
  const group = new THREE.Group();
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
      roughness: 0.5,
    })
  );
  rock.position.y = 0.28;
  rock.castShadow = true;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.52, 24),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI * 0.5;
  ring.position.y = 0.04;

  group.add(rock, ring);
  return { group, ring, rock };
}

export function createPoliceBeaconTower(): {
  group: THREE.Group;
  rotatingLightGroup: THREE.Group;
} {
  const group = new THREE.Group();

  const building = new THREE.Mesh(
    new THREE.BoxGeometry(9, 10, 6),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 })
  );
  building.position.y = 5;
  group.add(building);

  const labelTex = makeTextTexture('POLÍCIA', {
    bg: '#0284c7',
    fg: '#ffffff',
    border: '#bae6fd',
    width: 320,
    height: 96,
    fontSize: 52,
  });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 1.7),
    new THREE.MeshBasicMaterial({ map: labelTex })
  );
  sign.position.set(0, 7.6, 3.05);
  group.add(sign);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  dome.position.y = 10.6;
  group.add(dome);

  const rotatingLightGroup = new THREE.Group();
  rotatingLightGroup.position.y = 10.6;

  const beamGeo = new THREE.ConeGeometry(4.2, 22, 16, 1, true);
  beamGeo.rotateX(Math.PI * 0.5);
  beamGeo.translate(0, 0, 11);
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  rotatingLightGroup.add(beam1, beam2);

  const blueLight = new THREE.PointLight('#38bdf8', 50, 40, 1.2);
  rotatingLightGroup.add(blueLight);

  group.add(rotatingLightGroup);
  return { group, rotatingLightGroup };
}
