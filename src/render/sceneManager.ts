import * as THREE from 'three';
import type {
  BackpackColor,
  EnemyRuntime,
  LevelDef,
  ProtagonistId,
  SoundWave,
  ThrownObject,
  Vec2,
} from '../core/types';
import {
  createChildRig,
  createObstacleMesh,
  createParentRig,
  createPoliceBeaconTower,
  createSignMesh,
  createStoneMesh,
  createThiefRig,
  type CharacterRig,
  type EnemyRig,
} from './modelFactory';

interface StoneVisual {
  group: THREE.Group;
  ring: THREE.Mesh;
  rock: THREE.Mesh;
}

/**
 * Gerencia cena Three.js, câmera aérea 3ª pessoa estilo Resident Evil,
 * iluminação atmosférica (pôr do sol -> noite), ondas sonoras e mira de arremesso.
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
  private enemyRigs = new Map<string, EnemyRig>();
  private stoneVisuals = new Map<string, StoneVisual>();
  private hideSpotRing: THREE.Mesh | null = null;
  private exitGateMesh: THREE.Mesh | null = null;
  private exitGlowLight: THREE.PointLight | null = null;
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
  private atmosphereNightFactor = 1; // 0 = sunset, 1 = night
  private targetNightFactor = 1;
  private shakeTime = 0;

  private readonly sunsetSky = new THREE.Color('#f4a261');
  private readonly nightSky = new THREE.Color('#0c1626');
  private readonly sunsetFog = new THREE.Color('#d99066');
  private readonly nightFog = new THREE.Color('#0e1a2b');
  private readonly sunsetSun = new THREE.Color('#ffe0a3');
  private readonly moonColor = new THREE.Color('#93c5fd');

  constructor(private readonly container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = this.nightSky.clone();
    this.fog = new THREE.FogExp2(this.nightFog.getHex(), 0.022);
    this.scene.fog = this.fog;

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.5, 130);
    this.camera.position.set(0, 12.8, 12.2);

    this.hemiLight = new THREE.HemisphereLight('#93c5fd', '#1e293b', 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#93c5fd', 0.9);
    this.dirLight.position.set(-14, 24, 14);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 70;
    const d = 28;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    this.scene.add(this.levelGroup, this.fxGroup);

    // Pedra arremessada em arco
    this.thrownMesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        emissive: '#38bdf8',
        emissiveIntensity: 0.6,
      })
    );
    this.thrownMesh.visible = false;
    this.fxGroup.add(this.thrownMesh);

    // Linha tracejada da mira de arremesso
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

    // Guia visual sutil azul quando a criança fica parada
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
        opacity: 0.72,
      })
    );
    this.guideArrow.position.y = 0.09;
    this.guideArrow.visible = false;
    this.fxGroup.add(this.guideArrow);

    window.addEventListener('resize', this.handleResize);
  }

  public dispose(): void {
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public loadLevel(
    level: LevelDef,
    protagonistId: ProtagonistId,
    backpackColor: BackpackColor
  ): void {
    this.clearGroup(this.levelGroup);
    this.enemyRigs.clear();
    this.stoneVisuals.clear();
    this.flickerLights = [];
    this.hideSpotRing = null;
    this.exitGateMesh = null;
    this.exitGlowLight = null;
    this.beaconRotator = null;
    this.beaconGroup = null;
    this.clearSoundWaves();

    this.atmosphereNightFactor = level.mode === 'night' ? 1 : 0;
    this.targetNightFactor = this.atmosphereNightFactor;
    this.applyAtmosphere(this.atmosphereNightFactor);

    // Chão principal
    const groundW = level.bounds.maxX - level.bounds.minX + 16;
    const groundD = level.bounds.maxZ - level.bounds.minZ + 22;
    const groundColor = level.mode === 'sunset' ? '#3d6e42' : '#1e293b';
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(groundW, groundD),
      new THREE.MeshStandardMaterial({ color: groundColor, roughness: 0.94, metalness: 0.05 })
    );
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.set(
      (level.bounds.minX + level.bounds.maxX) * 0.5,
      0,
      (level.bounds.minZ + level.bounds.maxZ) * 0.5 - 3
    );
    ground.receiveShadow = true;
    this.levelGroup.add(ground);

    // Faixa de calçada / caminho central para guiar o olhar da criança
    const pathMat = new THREE.MeshStandardMaterial({
      color: level.mode === 'sunset' ? '#c2b280' : '#273549',
      roughness: 0.9,
    });
    const path = new THREE.Mesh(
      new THREE.PlaneGeometry(level.mode === 'sunset' ? 4.2 : 12.0, level.bounds.maxZ - level.bounds.minZ + 2),
      pathMat
    );
    path.rotation.x = -Math.PI * 0.5;
    path.position.set(0, 0.015, (level.bounds.minZ + level.bounds.maxZ) * 0.5);
    path.receiveShadow = true;
    this.levelGroup.add(path);

    // Obstáculos greybox
    for (const obs of level.obstacles) {
      this.levelGroup.add(createObstacleMesh(obs));
    }

    // Portão / Zona de saída norte
    const exitPad = new THREE.Mesh(
      new THREE.PlaneGeometry(level.exitZone.w, level.exitZone.d),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: level.exitZone.initiallyOpen ? 0.36 : 0.08,
      })
    );
    exitPad.rotation.x = -Math.PI * 0.5;
    exitPad.position.set(level.exitZone.x, 0.03, level.exitZone.z);
    this.exitGateMesh = exitPad;
    this.levelGroup.add(exitPad);

    // Arco de saída
    const archMat = new THREE.MeshStandardMaterial({ color: '#0284c7', metalness: 0.4, roughness: 0.45 });
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.45), archMat);
    leftPost.position.set(level.exitZone.x - level.exitZone.w * 0.5, 1.8, level.exitZone.z - 0.6);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.45), archMat);
    rightPost.position.set(level.exitZone.x + level.exitZone.w * 0.5, 1.8, level.exitZone.z - 0.6);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(level.exitZone.w + 0.6, 0.48, 0.48), archMat);
    topBar.position.set(level.exitZone.x, 3.6, level.exitZone.z - 0.6);
    this.levelGroup.add(leftPost, rightPost, topBar);

    this.exitGlowLight = new THREE.PointLight('#38bdf8', level.exitZone.initiallyOpen ? 26 : 4, 16, 1.2);
    this.exitGlowLight.position.set(level.exitZone.x, 2.4, level.exitZone.z + 0.4);
    this.levelGroup.add(this.exitGlowLight);

    // Interativos (pedras, placas, pais, arbusto-alvo)
    for (const item of level.interactables) {
      if (item.kind === 'stone') {
        const visual = createStoneMesh();
        visual.group.position.set(item.x, 0, item.z);
        this.levelGroup.add(visual.group);
        this.stoneVisuals.set(item.id, visual);
      } else if (item.kind === 'sign') {
        const sign = createSignMesh(item.text ?? item.labelWordKey.toUpperCase(), item.color ?? '#dc2626');
        sign.position.set(item.x, 0, item.z);
        this.levelGroup.add(sign);
      } else if (item.kind === 'parent') {
        const parent = createParentRig(item.parentVariant ?? 'mom');
        parent.position.set(item.x, 0, item.z);
        parent.rotation.y = 0; // olhando para o filho ao sul
        this.levelGroup.add(parent);
      } else if (item.kind === 'hideSpot') {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.95, 1.28, 32),
          new THREE.MeshBasicMaterial({
            color: '#4ade80',
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
          })
        );
        ring.rotation.x = -Math.PI * 0.5;
        ring.position.set(item.x, 0.045, item.z);
        this.levelGroup.add(ring);
        this.hideSpotRing = ring;
      }
    }

    // Postes de luz e iluminação pontual
    level.streetLights.forEach((sl, idx) => {
      const light = new THREE.PointLight(sl.color, sl.intensity, sl.distance, 1.3);
      light.position.set(sl.x, sl.hasPole ? 4.4 : 2.6, sl.z);
      this.levelGroup.add(light);

      if (sl.flicker) {
        this.flickerLights.push({ light, base: sl.intensity, phase: idx * 2.1 });
      }

      if (sl.hasPole) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.12, 4.6, 8),
          new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.5 })
        );
        pole.position.set(sl.x, 2.3, sl.z);
        pole.castShadow = true;
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 10),
          new THREE.MeshBasicMaterial({ color: sl.color })
        );
        bulb.position.set(sl.x, 4.65, sl.z);
        this.levelGroup.add(pole, bulb);
      }
    });

    // Torre/Farol azul giratório da Delegacia ao longe no horizonte
    if (level.showBeacon) {
      const beacon = createPoliceBeaconTower();
      beacon.group.position.set(0, 0, level.beaconZ);
      beacon.group.visible = level.exitZone.initiallyOpen;
      this.beaconGroup = beacon.group;
      this.beaconRotator = beacon.rotatingLightGroup;
      this.levelGroup.add(beacon.group);
    }

    // Protagonista
    this.childRig = createChildRig(protagonistId, backpackColor);
    this.childRig.root.position.set(level.spawn.x, 0, level.spawn.z);
    this.childRig.root.rotation.y = level.spawnFacing;
    this.levelGroup.add(this.childRig.root);

    // Inimigos
    for (const enemyDef of level.enemies) {
      const rig = createThiefRig(enemyDef);
      this.levelGroup.add(rig.root);
      this.enemyRigs.set(enemyDef.id, rig);
    }

    this.cameraTarget.set(level.spawn.x, 0, level.spawn.z);
  }

  public setTargetNight(isNight: boolean): void {
    this.targetNightFactor = isNight ? 1 : 0;
  }

  public openExitGateVisual(): void {
    if (this.exitGateMesh) {
      (this.exitGateMesh.material as THREE.MeshBasicMaterial).opacity = 0.42;
    }
    if (this.exitGlowLight) {
      this.exitGlowLight.intensity = 30;
    }
    if (this.beaconGroup) {
      this.beaconGroup.visible = true;
    }
    if (this.hideSpotRing) {
      this.hideSpotRing.visible = false;
    }
  }

  public triggerShake(duration = 0.35): void {
    this.shakeTime = duration;
  }

  public setStoneCollected(id: string, collected: boolean): void {
    const visual = this.stoneVisuals.get(id);
    if (visual) visual.group.visible = !collected;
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
      holdingStone: boolean;
      walkCycle: number;
    };
    enemies: EnemyRuntime[];
    soundWaves: SoundWave[];
    thrown: ThrownObject | null;
    aimPreview: { from: Vec2; to: Vec2 } | null;
    showGuideArrowTo: Vec2 | null;
  }): void {
    const { dt, time, level } = params;

    // Transição atmosférica suave (usada no Prólogo ao anoitecer)
    if (Math.abs(this.atmosphereNightFactor - this.targetNightFactor) > 0.005) {
      this.atmosphereNightFactor += (this.targetNightFactor - this.atmosphereNightFactor) * Math.min(1, dt * 1.45);
      this.applyAtmosphere(this.atmosphereNightFactor);
    }

    // Luzes oscilantes
    for (const fl of this.flickerLights) {
      fl.light.intensity =
        fl.base * (0.86 + Math.sin(time * 9.5 + fl.phase) * 0.09 + Math.sin(time * 23 + fl.phase) * 0.05);
    }

    // Farol azul da Delegacia girando
    if (this.beaconRotator) {
      this.beaconRotator.rotation.y = time * 1.9;
    }

    // Pulso das pedras brilhantes e do arbusto do Prólogo
    this.stoneVisuals.forEach((sv, idxStr) => {
      if (!sv.group.visible) return;
      const offset = idxStr.length * 0.7;
      const s = 1 + Math.sin(time * 4 + offset) * 0.14;
      sv.ring.scale.set(s, s, 1);
      sv.rock.rotation.y = time * 1.4 + offset;
    });
    if (this.hideSpotRing && this.hideSpotRing.visible) {
      const s = 1 + Math.sin(time * 3.8) * 0.12;
      this.hideSpotRing.scale.set(s, s, 1);
    }

    // Atualiza protagonista
    if (this.childRig) {
      this.childRig.root.position.set(params.playerPos.x, 0, params.playerPos.z);
      this.childRig.root.rotation.y = params.playerFacing;
      this.childRig.setPose(params.playerPose);
    }

    // Atualiza inimigos
    for (const e of params.enemies) {
      const rig = this.enemyRigs.get(e.def.id);
      if (!rig) continue;
      rig.root.position.set(e.x, 0, e.z);
      rig.root.rotation.y = e.facingAngle;
      const alertState =
        e.state === 'chase' || e.alertProgress > 0.72
          ? 'exclaim'
          : e.state === 'investigate' || e.alertProgress > 0.15
          ? 'question'
          : 'none';
      rig.setWalkCycle(e.walkCycle, alertState);
    }

    // Atualiza ondas sonoras
    this.syncSoundWaves(params.soundWaves);

    // Atualiza pedra voando em arco
    if (params.thrown) {
      this.thrownMesh.visible = true;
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

    // Arco pontilhado de mira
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

    // Seta guia sutil caso a criança fique parada procurando a saída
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

    // Câmera aérea elevada estilo Resident Evil clássico com tracking suave
    if (params.screen === 'title') {
      const orbitX = Math.sin(time * 0.24) * 5.2;
      const orbitZ = -3.0 + Math.cos(time * 0.18) * 3.0;
      this.camera.position.set(orbitX, 11.4, orbitZ + 12.2);
      this.camera.lookAt(0, 1.0, -8.5);
    } else {
      const desiredX = THREE.MathUtils.clamp(params.playerPos.x * 0.72, level.bounds.minX + 5.5, level.bounds.maxX - 5.5);
      const desiredZ = params.playerPos.z;
      this.cameraTarget.x += (desiredX - this.cameraTarget.x) * Math.min(1, dt * 4.5);
      this.cameraTarget.z += (desiredZ - this.cameraTarget.z) * Math.min(1, dt * 4.5);

      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTime > 0) {
        this.shakeTime -= dt;
        const mag = Math.min(1, this.shakeTime * 3) * 0.35;
        shakeX = (Math.random() - 0.5) * mag;
        shakeY = (Math.random() - 0.5) * mag;
      }

      this.camera.position.set(
        this.cameraTarget.x + shakeX,
        12.4 + shakeY,
        this.cameraTarget.z + 10.8
      );
      this.camera.lookAt(this.cameraTarget.x, 0.4, this.cameraTarget.z - 2.4);
    }

    this.renderer.render(this.scene, this.camera);
  }

  private applyAtmosphere(night: number): void {
    const bg = this.sunsetSky.clone().lerp(this.nightSky, night);
    const fogCol = this.sunsetFog.clone().lerp(this.nightFog, night);
    const dirCol = this.sunsetSun.clone().lerp(this.moonColor, night);

    this.scene.background = bg;
    this.fog.color.copy(fogCol);
    this.fog.density = THREE.MathUtils.lerp(0.011, 0.021, night);
    this.dirLight.color.copy(dirCol);
    this.dirLight.intensity = THREE.MathUtils.lerp(1.35, 0.78, night);
    this.hemiLight.intensity = THREE.MathUtils.lerp(1.05, 0.65, night);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.12, 1.18, night);
  }

  private syncSoundWaves(waves: SoundWave[]): void {
    const activeIds = new Set<number>();
    for (const w of waves) {
      activeIds.add(w.id);
      let mesh = this.soundWaveMeshes.get(w.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.RingGeometry(0.84, 1.0, 36),
          new THREE.MeshBasicMaterial({
            color: w.color,
            transparent: true,
            opacity: 0.75,
            side: THREE.DoubleSide,
            depthWrite: false,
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
  }

  private clearGroup(group: THREE.Group): void {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
    }
  }
}
