import * as THREE from 'three';
import type {
  BackpackColor,
  EnemyRuntime,
  LevelDef,
  Rect2D,
  ProtagonistId,
  SoundWave,
  ThrowableKind,
  ThrownObject,
  Vec2,
} from '../core/types';
import {
  createBeaconSiren,
  createChildRig,
  createHazardMesh,
  createObstacleMesh,
  createParentRig,
  createPoliceBeaconTower,
  createSignMesh,
  createThrowablePickupMesh,
  type CharacterRig,
  type EnemyAlertVisual,
  type EnemyRig,
  type ParentRig,
} from './modelFactory';
import { createEnemyRig, createPhaseProp, FloatingLabels, type PhaseProp } from './phase03_04_models';
import { createLateEnemyRig, createLateGround, createLateProp } from './phase05_11_models';
import { isLiteMode, syncGraphicsBodyClass } from './graphicsConfig';

export interface ParentAnimState {
  id: 'mom' | 'dad';
  x: number;
  z: number;
  facingAngle: number;
  moving: boolean;
  walkCycle: number;
  visible: boolean;
}

interface PickupVisual {
  group: THREE.Group;
  ring: THREE.Mesh;
  item: THREE.Object3D;
}

/**
 * Gerencia cena Three.js (Praça, Rua Urbana Real e Terreno do Cachorro Louco).
 */
export class SceneManager {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;

  private readonly levelGroup = new THREE.Group();
  private readonly fxGroup = new THREE.Group();

  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private childRig: CharacterRig | null = null;
  private parentRigs = new Map<string, ParentRig>();
  private enemyRigs = new Map<string, EnemyRig>();
  private phaseProps = new Map<string, PhaseProp>();
  private obstacleMeshes = new Map<string, THREE.Object3D>();
  /** Obstáculos empurrados, deslizando até o novo lugar. */
  private movingObstacles = new Map<string, Rect2D>();
  private propActiveUntil = new Map<string, number>();
  private lastTime = 0;
  private floatingLabels: FloatingLabels;
  private pickupVisuals = new Map<string, PickupVisual>();
  private hideSpotRings = new Map<string, THREE.Mesh>();
  private exitGateMesh: THREE.Mesh | null = null;
  private exitGlowLight: THREE.PointLight | null = null;
  private exitSirenGroup: THREE.Group | null = null;
  private exitSirenRotator: THREE.Group | null = null;
  private flickerLights: Array<{ light: THREE.PointLight; base: number; phase: number }> = [];
  private beaconRotator: THREE.Group | null = null;
  private beaconGroup: THREE.Group | null = null;

  private soundWaveMeshes = new Map<number, THREE.Mesh>();
  private thrownMesh: THREE.Mesh;
  private aimLine: THREE.Line;
  private aimTargetRing: THREE.Mesh;
  private guideArrow: THREE.Mesh;

  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();

  private cameraTarget = new THREE.Vector3(0, 0, 0);
  private cameraFocus = new THREE.Vector3(0, 0.4, 0);
  private atmosphereNightFactor = 1;
  private targetNightFactor = 1;
  private shakeTime = 0;

  private readonly sunsetSky = new THREE.Color('#f4a261');
  private readonly nightSky = new THREE.Color('#0c1626');
  private readonly sunsetFog = new THREE.Color('#d99066');
  private readonly nightFog = new THREE.Color('#0e1a2b');
  private readonly sunsetSun = new THREE.Color('#ffe0a3');
  private readonly moonColor = new THREE.Color('#93c5fd');

  constructor(private readonly container: HTMLElement) {
    const lite = isLiteMode();
    syncGraphicsBodyClass(lite ? 'lite' : 'high');

    this.renderer = new THREE.WebGLRenderer({
      antialias: !lite,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = lite ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = lite ? 1.28 : 1.2;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = this.nightSky.clone();
    this.fog = new THREE.FogExp2(this.nightFog.getHex(), 0.017);
    this.scene.fog = this.fog;

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.5, 160);
    this.camera.position.set(0, 12.8, 12.2);

    this.hemiLight = new THREE.HemisphereLight('#93c5fd', '#1e293b', lite ? 1.1 : 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#93c5fd', lite ? 1.05 : 0.9);
    this.dirLight.position.set(-14, 24, 14);
    this.dirLight.castShadow = true;
    const shadowSize = lite ? 512 : 1024;
    this.dirLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 90;
    const d = 36;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    this.scene.add(this.levelGroup, this.fxGroup);
    this.floatingLabels = new FloatingLabels(this.fxGroup);

    this.thrownMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#38bdf8',
        emissiveIntensity: 0.55,
      })
    );
    this.thrownMesh.visible = false;
    this.fxGroup.add(this.thrownMesh);

    const aimGeo = new THREE.BufferGeometry();
    aimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(20 * 3), 3));
    this.aimLine = new THREE.Line(
      aimGeo,
      new THREE.LineDashedMaterial({
        color: '#38bdf8',
        dashSize: 0.38,
        gapSize: 0.24,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.aimLine.visible = false;
    this.fxGroup.add(this.aimLine);

    this.aimTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.58, 28),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.aimTargetRing.rotation.x = -Math.PI * 0.5;
    this.aimTargetRing.position.y = 0.08;
    this.aimTargetRing.visible = false;
    this.fxGroup.add(this.aimTargetRing);

    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 0.65);
    arrowShape.lineTo(0.42, -0.35);
    arrowShape.lineTo(0, -0.1);
    arrowShape.lineTo(-0.42, -0.35);
    arrowShape.closePath();
    const arrowGeo = new THREE.ShapeGeometry(arrowShape);
    arrowGeo.rotateX(Math.PI * 0.5);
    this.guideArrow = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        fog: false,
      })
    );
    this.guideArrow.position.y = 0.09;
    this.guideArrow.visible = false;
    this.fxGroup.add(this.guideArrow);

    window.addEventListener('resize', this.handleResize);
    // Ao entrar em tela cheia ou girar, o Android pode avisar antes de a área ter o tamanho final
    this.resizeObserver.observe(container);
    this.handleResize();
  }

  public dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.resizeObserver.disconnect();
    this.clearSoundWaves();
    this.clearGroup(this.levelGroup);
    this.clearGroup(this.fxGroup);
    this.dirLight.shadow.map?.dispose();
    this.dirLight.shadow.map = null;
    this.renderer.dispose();
  }

  public updateChildBackpack(color: BackpackColor): void {
    this.childRig?.setBackpackColor(color);
  }

  public replaceChildRig(
    protagonistId: ProtagonistId,
    backpackColor: BackpackColor,
    pos: Vec2,
    facing: number
  ): void {
    if (this.childRig) {
      this.levelGroup.remove(this.childRig.root);
      this.disposeObjectTree(this.childRig.root);
      this.childRig = null;
    }
    const rig = createChildRig(protagonistId, backpackColor);
    rig.root.position.set(pos.x, 0, pos.z);
    rig.root.rotation.y = facing;
    this.levelGroup.add(rig.root);
    this.childRig = rig;
  }

  public applyGraphicsMode(): void {
    const lite = isLiteMode();
    syncGraphicsBodyClass(lite ? 'lite' : 'high');
    this.renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.type = lite ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    const shadowSize = lite ? 512 : 1024;
    if (this.dirLight.shadow.mapSize.x !== shadowSize) {
      this.dirLight.shadow.mapSize.set(shadowSize, shadowSize);
      this.dirLight.shadow.map?.dispose();
      this.dirLight.shadow.map = null;
    }
    this.applyAtmosphere(this.atmosphereNightFactor);
    this.handleResize();
  }

  private resizeObserver = new ResizeObserver(() => this.handleResize());

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    // Em pé no celular, mantém FOV mais fechado (máx. 54°) para que personagem e cenário fiquem bem maiores!
    if (this.camera.aspect < 1) {
      const portraitFov = 46 + (1 - Math.max(0.45, this.camera.aspect)) * 15;
      this.camera.fov = THREE.MathUtils.clamp(portraitFov, 46, 54);
    } else {
      this.camera.fov = 46;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public loadLevel(
    level: LevelDef,
    protagonistId: ProtagonistId,
    backpackColor: BackpackColor
  ): void {
    this.clearGroup(this.levelGroup);
    this.parentRigs.clear();
    this.enemyRigs.clear();
    this.pickupVisuals.clear();
    this.phaseProps.clear();
    this.propActiveUntil.clear();
    this.obstacleMeshes.clear();
    this.movingObstacles.clear();
    this.flickerLights = [];
    this.hideSpotRings.clear();
    this.exitGateMesh = null;
    this.exitGlowLight = null;
    this.exitSirenGroup = null;
    this.exitSirenRotator = null;
    this.beaconRotator = null;
    this.beaconGroup = null;
    this.clearSoundWaves();

    this.atmosphereNightFactor = level.mode === 'night' ? 1 : 0;
    this.targetNightFactor = this.atmosphereNightFactor;
    this.applyAtmosphere(this.atmosphereNightFactor);

    const lenZ = level.bounds.maxZ - level.bounds.minZ;
    const midZ = (level.bounds.minZ + level.bounds.maxZ) * 0.5;
    const groundW = level.bounds.maxX - level.bounds.minX + 18;
    const groundD = lenZ + 34;

    if (level.groundStyle === 'street') {
      const asphalt = new THREE.Mesh(
        new THREE.PlaneGeometry(groundW, groundD),
        new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: 0.94, metalness: 0.04 })
      );
      asphalt.rotation.x = -Math.PI * 0.5;
      asphalt.position.set(0, 0, midZ - 6);
      asphalt.receiveShadow = true;
      this.levelGroup.add(asphalt);

      const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#3b4656', roughness: 0.92 });
      const curbMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });
      [-9.5, 9.5].forEach((sx) => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.14, lenZ + 6), sidewalkMat);
        sw.position.set(sx, 0.07, midZ);
        sw.receiveShadow = true;
        this.levelGroup.add(sw);
        const curbX = sx < 0 ? -7.0 : 7.0;
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, lenZ + 6), curbMat);
        curb.position.set(curbX, 0.08, midZ);
        this.levelGroup.add(curb);
      });

      const dashMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
      for (let dz = level.bounds.maxZ - 1.5; dz >= level.bounds.minZ + 4.5; dz -= 3.6) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 1.8), dashMat);
        dash.rotation.x = -Math.PI * 0.5;
        dash.position.set(0, 0.02, dz);
        this.levelGroup.add(dash);
      }

      const stripeMat = new THREE.MeshBasicMaterial({ color: '#e2e8f0' });
      for (let sx = -5.6; sx <= 5.6; sx += 1.4) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2.4), stripeMat);
        stripe.rotation.x = -Math.PI * 0.5;
        stripe.position.set(sx, 0.025, level.exitZone.z + 2.4);
        this.levelGroup.add(stripe);
      }
    } else if (level.groundStyle === 'yard') {
      // Gramado noturno escuro com trilha central de terra batida (Fase 2 — Cachorro Louco)
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(groundW, groundD),
        new THREE.MeshStandardMaterial({ color: '#1b3523', roughness: 0.96, metalness: 0.02 })
      );
      grass.rotation.x = -Math.PI * 0.5;
      grass.position.set(0, 0, midZ - 6);
      grass.receiveShadow = true;
      this.levelGroup.add(grass);

      const dirt = new THREE.Mesh(
        new THREE.PlaneGeometry(6.8, lenZ + 4),
        new THREE.MeshStandardMaterial({ color: '#453528', roughness: 0.96 })
      );
      dirt.rotation.x = -Math.PI * 0.5;
      dirt.position.set(0, 0.014, midZ);
      dirt.receiveShadow = true;
      this.levelGroup.add(dirt);
    } else if (level.groundStyle !== 'park') {
      this.levelGroup.add(createLateGround(level, groundW, groundD, midZ));
    } else {
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(groundW, groundD),
        new THREE.MeshStandardMaterial({ color: '#3b6b40', roughness: 0.94, metalness: 0.04 })
      );
      grass.rotation.x = -Math.PI * 0.5;
      grass.position.set(0, 0, midZ - 6);
      grass.receiveShadow = true;
      this.levelGroup.add(grass);

      const path = new THREE.Mesh(
        new THREE.PlaneGeometry(4.6, lenZ + 8),
        new THREE.MeshStandardMaterial({ color: '#c2b280', roughness: 0.9 })
      );
      path.rotation.x = -Math.PI * 0.5;
      path.position.set(0, 0.015, midZ);
      path.receiveShadow = true;
      this.levelGroup.add(path);
    }

    // Armadilhas sonoras no chão (folhas secas, poças)
    if (level.hazards) {
      for (const h of level.hazards) {
        this.levelGroup.add(createHazardMesh(h));
      }
    }

    // Obstáculos greybox
    for (const obs of level.obstacles) {
      const obsMesh = createObstacleMesh(obs);
      this.obstacleMeshes.set(obs.id, obsMesh);
      this.levelGroup.add(obsMesh);
    }

    // Portão / Zona de saída norte + giroflex azul
    const exitPad = new THREE.Mesh(
      new THREE.PlaneGeometry(level.exitZone.w, level.exitZone.d),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: level.exitZone.initiallyOpen ? 0.42 : 0.08,
        fog: false,
      })
    );
    exitPad.rotation.x = -Math.PI * 0.5;
    exitPad.position.set(level.exitZone.x, 0.03, level.exitZone.z);
    this.exitGateMesh = exitPad;
    this.levelGroup.add(exitPad);

    const archMat = new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.45, roughness: 0.4 });
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.45), archMat);
    leftPost.position.set(level.exitZone.x - level.exitZone.w * 0.5, 1.9, level.exitZone.z - 0.6);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.45), archMat);
    rightPost.position.set(level.exitZone.x + level.exitZone.w * 0.5, 1.9, level.exitZone.z - 0.6);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(level.exitZone.w + 0.6, 0.48, 0.48), archMat);
    topBar.position.set(level.exitZone.x, 3.8, level.exitZone.z - 0.6);
    this.levelGroup.add(leftPost, rightPost, topBar);

    const exitSiren = createBeaconSiren(0.85);
    exitSiren.group.position.set(level.exitZone.x, 4.18, level.exitZone.z - 0.6);
    exitSiren.group.visible = level.exitZone.initiallyOpen;
    this.exitSirenGroup = exitSiren.group;
    this.exitSirenRotator = exitSiren.rotator;
    this.levelGroup.add(exitSiren.group);

    this.exitGlowLight = new THREE.PointLight('#38bdf8', level.exitZone.initiallyOpen ? 36 : 4, 22, 1.2);
    this.exitGlowLight.position.set(level.exitZone.x, 2.8, level.exitZone.z + 0.8);
    this.levelGroup.add(this.exitGlowLight);

    // Interativos
    for (const item of level.interactables) {
      if (item.kind === 'stone' || item.kind === 'bone' || item.kind === 'stick' || item.kind === 'can') {
        const visual = createThrowablePickupMesh(item.kind);
        visual.group.position.set(item.x, 0, item.z);
        this.levelGroup.add(visual.group);
        this.pickupVisuals.set(item.id, visual);
      } else if (item.kind === 'sign') {
        const sign = createSignMesh(item.text ?? item.labelWordKey.toUpperCase(), item.color ?? '#dc2626');
        sign.position.set(item.x, 0, item.z);
        this.levelGroup.add(sign);
      } else if (item.kind === 'parent') {
        const rig = createParentRig(item.parentVariant ?? 'mom');
        rig.root.position.set(item.x, 0, item.z);
        rig.root.rotation.y = 0;
        this.levelGroup.add(rig.root);
        this.parentRigs.set(item.id, rig);
      } else if (item.kind === 'hideSpot') {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.28, 32),
          new THREE.MeshBasicMaterial({
            color: '#4ade80',
            transparent: true,
            opacity: 0.82,
            side: THREE.DoubleSide,
          })
        );
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(item.x, 0.045, item.z);
        this.levelGroup.add(ring);
        this.hideSpotRings.set(item.id, ring);
        ring.visible = this.hideSpotRings.size === 1;
      } else {
        const prop = createLateProp(item, level) ?? createPhaseProp(item);
        if (prop) {
          prop.group.position.set(item.x, 0, item.z);
          this.levelGroup.add(prop.group);
          this.phaseProps.set(item.id, prop);
        }
      }
    }

    // Postes em L (no modo leve, mantém todos os postes/lâmpadas visíveis, mas limita a 2 PointLights reais)
    const lite = isLiteMode();
    const lightStep = lite && level.streetLights.length > 2 ? Math.ceil(level.streetLights.length / 2) : 1;
    let addedStreetLights = 0;

    level.streetLights.forEach((sl, idx) => {
      const armDir = sl.armDirX ?? 0;
      const bulbX = sl.x + armDir * 1.4;
      const createRealLight = !lite || (idx % lightStep === 0 && addedStreetLights < 2);
      if (createRealLight) {
        const light = new THREE.PointLight(sl.color, sl.intensity, sl.distance, 1.28);
        light.position.set(bulbX, sl.hasPole ? 4.6 : 2.6, sl.z);
        this.levelGroup.add(light);
        addedStreetLights++;

        if (sl.flicker) {
          this.flickerLights.push({ light, base: sl.intensity, phase: idx * 2.1 });
        }
      }

      if (sl.hasPole) {
        const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.45 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 5.0, lite ? 6 : 8), poleMat);
        pole.position.set(sl.x, 2.5, sl.z);
        pole.castShadow = !lite;
        this.levelGroup.add(pole);

        if (armDir !== 0) {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 0.12), poleMat);
          arm.position.set(sl.x + armDir * 0.72, 4.95, sl.z);
          this.levelGroup.add(arm);
        }

        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 10),
          new THREE.MeshBasicMaterial({ color: sl.color, fog: false })
        );
        bulb.position.set(bulbX, 4.85, sl.z);
        this.levelGroup.add(bulb);
      }
    });

    if (level.showBeacon) {
      const beacon = createPoliceBeaconTower();
      beacon.group.position.set(0, 0, level.beaconZ);
      beacon.group.visible = level.exitZone.initiallyOpen || level.number > 0;
      this.beaconGroup = beacon.group;
      this.beaconRotator = beacon.rotatingLightGroup;
      this.levelGroup.add(beacon.group);
    }

    this.childRig = createChildRig(protagonistId, backpackColor);
    this.childRig.root.position.set(level.spawn.x, 0, level.spawn.z);
    this.childRig.root.rotation.y = level.spawnFacing;
    this.levelGroup.add(this.childRig.root);

    for (const enemyDef of level.enemies) {
      const rig = createLateEnemyRig(enemyDef) ?? createEnemyRig(enemyDef);
      this.levelGroup.add(rig.root);
      this.enemyRigs.set(enemyDef.id, rig);
    }

    this.cameraTarget.set(level.spawn.x, 0, level.spawn.z);
    this.cameraFocus.set(level.spawn.x, 0.4, level.spawn.z - 2.4);
  }

  public setTargetNight(isNight: boolean): void {
    this.targetNightFactor = isNight ? 1 : 0;
  }

  public setActiveHideSpot(activeId: string | null): void {
    this.hideSpotRings.forEach((ring, id) => {
      ring.visible = activeId !== null && id === activeId;
    });
  }

  public openExitGateVisual(): void {
    if (this.exitGateMesh) {
      (this.exitGateMesh.material as THREE.MeshBasicMaterial).opacity = 0.46;
    }
    if (this.exitGlowLight) {
      this.exitGlowLight.intensity = 38;
    }
    if (this.exitSirenGroup) {
      this.exitSirenGroup.visible = true;
    }
    if (this.beaconGroup) {
      this.beaconGroup.visible = true;
    }
    this.setActiveHideSpot(null);
  }

  public triggerShake(duration = 0.35): void {
    this.shakeTime = duration;
  }

  public setPickupCollected(id: string, collected: boolean): void {
    const visual = this.pickupVisuals.get(id);
    if (visual) visual.group.visible = !collected;
  }

  /** Anima um objeto do cenário (alarme, sino, eco) por alguns segundos. */
  public activateProp(id: string, seconds: number): void {
    this.propActiveUntil.set(id, this.lastTime + seconds);
  }

  public moveObstacle(id: string, to: Rect2D): void {
    this.movingObstacles.set(id, to);
  }

  public screenToGround(clientX: number, clientY: number): Vec2 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      return { x: hit.x, z: hit.z };
    }
    return null;
  }

  public update(params: {
    dt: number;
    time: number;
    screen: 'title' | 'playing' | 'caught' | 'victory';
    level: LevelDef;
    playerPos: Vec2;
    playerFacing: number;
    playerPose: {
      moving: boolean;
      running: boolean;
      sneaking: boolean;
      crouching: boolean;
      jumpY: number;
      heldItem: ThrowableKind | null;
      walkCycle: number;
      hitSwing?: number;
    };
    parents: ParentAnimState[];
    enemies: EnemyRuntime[];
    soundWaves: SoundWave[];
    thrown: ThrownObject | null;
    aimPreview: { from: Vec2; to: Vec2 } | null;
    showGuideArrowTo: Vec2 | null;
    cameraOverride?: { pos: Vec2; y: number; lookAt: Vec2 } | null;
    cameraYaw?: number;
    cameraPitch?: number;
  }): void {
    const { dt, time, level } = params;
    this.lastTime = time;
    this.phaseProps.forEach((prop, id) => prop.animate(time, time < (this.propActiveUntil.get(id) ?? 0)));

    for (const [id, to] of this.movingObstacles) {
      const m = this.obstacleMeshes.get(id);
      if (!m) continue;
      const k = Math.min(1, dt * 5);
      m.position.x += (to.x - m.position.x) * k;
      m.position.z += (to.z - m.position.z) * k;
    }

    if (Math.abs(this.atmosphereNightFactor - this.targetNightFactor) > 0.005) {
      this.atmosphereNightFactor += (this.targetNightFactor - this.atmosphereNightFactor) * Math.min(1, dt * 1.15);
      this.applyAtmosphere(this.atmosphereNightFactor);
    }

    for (const fl of this.flickerLights) {
      fl.light.intensity =
        fl.base * (0.86 + Math.sin(time * 9.5 + fl.phase) * 0.09 + Math.sin(time * 23 + fl.phase) * 0.05);
    }

    if (this.beaconRotator) {
      this.beaconRotator.rotation.y = time * 4.0;
    }
    if (this.exitSirenRotator) {
      this.exitSirenRotator.rotation.y = time * 4.8;
    }

    this.pickupVisuals.forEach((pv, idxStr) => {
      if (!pv.group.visible) return;
      const offset = idxStr.length * 0.7;
      const s = 1 + Math.sin(time * 4 + offset) * 0.14;
      pv.ring.scale.set(s, s, 1);
      pv.item.rotation.y = time * 1.5 + offset;
    });
    this.hideSpotRings.forEach((ring) => {
      if (ring.visible) {
        const s = 1 + Math.sin(time * 3.8) * 0.12;
        ring.scale.set(s, s, 1);
      }
    });

    if (this.childRig) {
      this.childRig.root.position.set(params.playerPos.x, 0, params.playerPos.z);
      this.childRig.root.rotation.y = params.playerFacing;
      this.childRig.setPose(params.playerPose);
    }

    for (const ps of params.parents) {
      const rig = this.parentRigs.get(ps.id);
      if (!rig) continue;
      rig.root.visible = ps.visible;
      rig.root.position.set(ps.x, 0, ps.z);
      rig.root.rotation.y = ps.facingAngle;
      rig.setWalking(ps.moving, ps.walkCycle);
    }

    for (const e of params.enemies) {
      const rig = this.enemyRigs.get(e.def.id);
      if (!rig) continue;
      rig.root.position.set(e.x, 0, e.z);
      rig.root.rotation.y = e.facingAngle;
      let alertState: EnemyAlertVisual = 'none';
      if (e.distractedByTreat) alertState = 'treat';
      else if (e.state === 'chase' || e.alertProgress > 0.72) alertState = 'exclaim';
      else if (e.state === 'investigate' || e.alertProgress > 0.15) alertState = 'question';
      rig.setWalkCycle(e.walkCycle, alertState);
      rig.setSearching?.(e.state !== 'flee' && e.state !== 'rest');
      rig.setListening?.(e.listening);
      rig.setResting?.(e.state === 'rest');
    }

    this.syncSoundWaves(params.soundWaves);
    this.floatingLabels.sync(params.soundWaves);

    if (params.thrown) {
      this.thrownMesh.visible = true;
      const mat = this.thrownMesh.material as THREE.MeshStandardMaterial;
      if (params.thrown.kind === 'bone') {
        mat.color.set('#fefce8');
        mat.emissive.set('#fbbf24');
        this.thrownMesh.scale.set(1.5, 0.7, 0.7);
      } else if (params.thrown.kind === 'stick') {
        mat.color.set('#92400e');
        mat.emissive.set('#f59e0b');
        this.thrownMesh.scale.set(1.9, 0.45, 0.45);
      } else {
        mat.color.set('#f8fafc');
        mat.emissive.set('#38bdf8');
        this.thrownMesh.scale.set(1, 1, 1);
      }
      const p = params.thrown.progress;
      const x = THREE.MathUtils.lerp(params.thrown.startX, params.thrown.targetX, p);
      const z = THREE.MathUtils.lerp(params.thrown.startZ, params.thrown.targetZ, p);
      const y = 0.75 * (1 - p) + 0.15 * p + Math.sin(p * Math.PI) * 2.8;
      this.thrownMesh.position.set(x, y, z);
      this.thrownMesh.rotation.x += dt * 10;
      this.thrownMesh.rotation.z += dt * 8;
    } else {
      this.thrownMesh.visible = false;
    }

    if (params.aimPreview) {
      const { from, to } = params.aimPreview;
      const attr = this.aimLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 20; i++) {
        const t = i / 19;
        const ax = THREE.MathUtils.lerp(from.x, to.x, t);
        const az = THREE.MathUtils.lerp(from.z, to.z, t);
        const ay = 0.8 * (1 - t) + 0.1 * t + Math.sin(t * Math.PI) * 2.8;
        attr.setXYZ(i, ax, ay, az);
      }
      attr.needsUpdate = true;
      this.aimLine.computeLineDistances();
      this.aimLine.visible = true;
      this.aimTargetRing.position.set(to.x, 0.08, to.z);
      this.aimTargetRing.visible = true;
    } else {
      this.aimLine.visible = false;
      this.aimTargetRing.visible = false;
    }

    if (params.showGuideArrowTo) {
      const dx = params.showGuideArrowTo.x - params.playerPos.x;
      const dz = params.showGuideArrowTo.z - params.playerPos.z;
      const angle = Math.atan2(dx, dz);
      this.guideArrow.visible = true;
      this.guideArrow.position.set(
        params.playerPos.x + Math.sin(angle) * 1.65,
        0.1,
        params.playerPos.z + Math.cos(angle) * 1.65
      );
      this.guideArrow.rotation.y = angle;
    } else {
      this.guideArrow.visible = false;
    }

    if (params.screen === 'title') {
      const orbitX = Math.sin(time * 0.24) * 5.0;
      const orbitZ = -18.0 + Math.cos(time * 0.18) * 3.5;
      this.camera.position.set(orbitX, 11.4, orbitZ + 12.2);
      this.camera.lookAt(0, 2.2, -36.0);
    } else if (params.cameraOverride) {
      const desiredPos = new THREE.Vector3(
        params.cameraOverride.pos.x,
        params.cameraOverride.y,
        params.cameraOverride.pos.z
      );
      const desiredLook = new THREE.Vector3(
        params.cameraOverride.lookAt.x,
        2.2,
        params.cameraOverride.lookAt.z
      );
      this.camera.position.lerp(desiredPos, Math.min(1, dt * 3.2));
      this.cameraFocus.lerp(desiredLook, Math.min(1, dt * 3.5));
      this.camera.lookAt(this.cameraFocus);
    } else {
      const isPortrait = this.camera.aspect < 1;
      const isShortLandscape = !isPortrait && (this.container.clientHeight || window.innerHeight) < 520;
      const yaw = params.cameraYaw ?? 0;
      const pitch = params.cameraPitch ?? 0;
      const rotAmount = Math.min(1, Math.abs(Math.sin(yaw)));
      const followXFactor = THREE.MathUtils.lerp(isPortrait ? 0.88 : 0.68, 1.0, rotAmount);
      const sideMargin = THREE.MathUtils.lerp(isPortrait ? 2.5 : 5.5, 1.5, rotAmount);
      const desiredX = THREE.MathUtils.clamp(
        params.playerPos.x * followXFactor,
        level.bounds.minX + sideMargin,
        level.bounds.maxX - sideMargin
      );
      const desiredZ = params.playerPos.z;
      this.cameraTarget.x += (desiredX - this.cameraTarget.x) * Math.min(1, dt * 6.0);
      this.cameraTarget.z += (desiredZ - this.cameraTarget.z) * Math.min(1, dt * 6.0);

      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        const mag = Math.min(1, this.shakeTime * 3) * 0.35;
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }

      const camY = isPortrait ? 9.2 : isShortLandscape ? 10.4 : 12.2;
      const baseDist = isPortrait ? 7.9 : isShortLandscape ? 8.8 : 10.4;
      const actualY = THREE.MathUtils.clamp(camY * (1 + pitch * 0.85), 6.2, 16.0);
      const actualDist = THREE.MathUtils.clamp(baseDist * (1 - pitch * 0.45), 5.6, 13.5);
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const lookAhead = isPortrait ? 1.4 : 2.2;

      const desiredPos = new THREE.Vector3(
        this.cameraTarget.x + Math.sin(yaw) * actualDist + shakeX,
        actualY + shakeY,
        this.cameraTarget.z + Math.cos(yaw) * actualDist
      );
      const followRate = Math.min(1, dt * (Math.abs(yaw) > 0.02 ? 8.5 : 5.5));
      this.camera.position.lerp(desiredPos, followRate);
      const lookTarget = new THREE.Vector3(
        this.cameraTarget.x + fwdX * lookAhead,
        0.7,
        this.cameraTarget.z + fwdZ * lookAhead
      );
      this.cameraFocus.lerp(lookTarget, Math.min(1, dt * 8.5));
      this.camera.lookAt(this.cameraFocus);
    }

    this.renderer.render(this.scene, this.camera);
  }

  private applyAtmosphere(night: number): void {
    const lite = isLiteMode();
    const bg = this.sunsetSky.clone().lerp(this.nightSky, night);
    const fogCol = this.sunsetFog.clone().lerp(this.nightFog, night);
    const dirCol = this.sunsetSun.clone().lerp(this.moonColor, night);

    this.scene.background = bg;
    this.fog.color.copy(fogCol);
    this.fog.density = THREE.MathUtils.lerp(0.01, lite ? 0.0135 : 0.0165, night);
    this.dirLight.color.copy(dirCol);
    this.dirLight.intensity = THREE.MathUtils.lerp(1.35, lite ? 1.05 : 0.82, night);
    this.hemiLight.intensity = THREE.MathUtils.lerp(1.1, lite ? 0.98 : 0.68, night);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.14, lite ? 1.28 : 1.2, night);
  }

  private syncSoundWaves(waves: SoundWave[]): void {
    const activeIds = new Set<number>();
    for (const w of waves) {
      activeIds.add(w.id);
      let mesh = this.soundWaveMeshes.get(w.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.RingGeometry(0.88, 1.0, 40),
          new THREE.MeshBasicMaterial({
            color: w.color,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
            depthWrite: false,
            fog: false,
          })
        );
        mesh.rotation.x = -Math.PI * 0.5;
        mesh.position.set(w.x, 0.06, w.z);
        this.fxGroup.add(mesh);
        this.soundWaveMeshes.set(w.id, mesh);
      }
      const scale = Math.max(0.15, w.radius);
      mesh.scale.set(scale, scale, 1);
      const t = w.age / w.duration;
      (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * 0.72);
    }

    for (const [id, mesh] of this.soundWaveMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.fxGroup.remove(mesh);
        mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
        this.soundWaveMeshes.delete(id);
      }
    }
  }

  private clearSoundWaves(): void {
    for (const mesh of this.soundWaveMeshes.values()) {
      this.fxGroup.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.soundWaveMeshes.clear();
    this.floatingLabels.sync([]);
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      this.disposeObjectTree(child);
    }
  }

  private disposeObjectTree(root: THREE.Object3D): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    const texKeys = [
      'map',
      'alphaMap',
      'aoMap',
      'bumpMap',
      'displacementMap',
      'emissiveMap',
      'envMap',
      'lightMap',
      'metalnessMap',
      'normalMap',
      'roughnessMap',
    ] as const;

    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        if (obj.geometry) geometries.add(obj.geometry);
      }
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Line ||
        obj instanceof THREE.Points ||
        obj instanceof THREE.Sprite
      ) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m) materials.add(m);
        }
      }
      if (obj instanceof THREE.Light) {
        const lightWithShadow = obj as THREE.Light & {
          shadow?: { map?: THREE.WebGLRenderTarget | null };
          dispose?: () => void;
        };
        if (lightWithShadow.shadow?.map) {
          lightWithShadow.shadow.map.dispose();
          lightWithShadow.shadow.map = null;
        }
        lightWithShadow.dispose?.();
      }
    });

    for (const mat of materials) {
      const rec = mat as unknown as Record<string, unknown>;
      for (const k of texKeys) {
        const val = rec[k];
        if (val instanceof THREE.Texture && !val.userData?.shared) {
          textures.add(val);
        }
      }
    }

    for (const tex of textures) tex.dispose();
    for (const mat of materials) mat.dispose();
    for (const geo of geometries) geo.dispose();
  }
}
