import { PHASE_01_THIEVES } from '../core/levels/phase01_thieves';
import { PROLOGUE_LEVEL } from '../core/levels/prologue';
import { getWord, speakPtBR, stopSpeech } from '../core/literacy';
import {
  distance2D,
  hasLineOfSight,
  isNearLowCover,
  isPointInRect,
  isPointInVisionCone,
  lerpAngle,
  resolveCircleRectCollisions,
} from '../core/physics2d';
import type {
  EnemyRuntime,
  GameSnapshot,
  LevelDef,
  LevelId,
  PlayerProfile,
  SaveState,
  SoundWave,
  ThrownObject,
  Vec2,
} from '../core/types';
import { SceneManager } from '../render/sceneManager';
import { soundFX } from '../render/soundFX';

const STORAGE_KEY = 'contos_marcantes_save_v1';

const DEFAULT_SAVE: SaveState = {
  profile: {
    protagonistId: 'leo',
    playerName: '',
    backpackColor: 'yellow',
    readingLevel: 'syllables',
    audioEnabled: true,
    sfxEnabled: true,
  },
  unlockedDiaryPhases: [],
  completedPhases: [],
};

const LEVELS: Record<LevelId, LevelDef> = {
  prologue: PROLOGUE_LEVEL,
  phase01: PHASE_01_THIEVES,
};

export type SnapshotListener = (snapshot: GameSnapshot, save: SaveState) => void;

export class GameEngine {
  private readonly sceneManager: SceneManager;
  private readonly listeners = new Set<SnapshotListener>();

  private save: SaveState;
  private screen: 'title' | 'playing' | 'caught' | 'victory' = 'title';
  private level: LevelDef = PHASE_01_THIEVES;

  private playerPos: Vec2 = { x: 0, z: 7.5 };
  private playerFacing = Math.PI;
  private playerWalkCycle = 0;
  private stamina = 100;
  private crouching = false;
  private sneaking = false;
  private jumpTimer = 0;
  private readonly jumpDuration = 0.48;
  private holdingStone = false;
  private aimingThrow = false;
  private mouseGroundTarget: Vec2 | null = null;
  private hiddenInCover = false;
  private idleTimer = 0;
  private stepSoundTimer = 0;

  private collectedStones = new Set<string>();
  private enemies: EnemyRuntime[] = [];
  private soundWaves: SoundWave[] = [];
  private nextWaveId = 1;
  private thrown: ThrownObject | null = null;

  private prologueStage: 'find_bush' | 'transition' | 'go_exit' = 'find_bush';
  private prologueTransitionTimer = 0;
  private exitOpen = true;

  private bannerWordKey = 'pare';
  private bannerCustomText: string | undefined = undefined;
  private elapsedTime = 0;
  private stonesThrown = 0;
  private caughtCount = 0;
  private time = 0;
  private lastFrameTime = 0;
  private rafId = 0;
  private hudThrottle = 0;

  private keys = new Set<string>();
  private virtualInput: Vec2 = { x: 0, z: 0 };
  private virtualRunHeld = false;

  constructor(container: HTMLElement) {
    this.save = this.loadSave();
    soundFX.enabled = this.save.profile.sfxEnabled;

    this.sceneManager = new SceneManager(container);
    this.loadLevelInternal(PHASE_01_THIEVES, true);
    this.bindInputs();
    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.sceneManager.dispose();
  }

  public subscribe(fn: SnapshotListener): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot(), this.save);
    return () => this.listeners.delete(fn);
  }

  public getSave(): SaveState {
    return this.save;
  }

  public updateProfile(partial: Partial<PlayerProfile>): void {
    this.save = {
      ...this.save,
      profile: { ...this.save.profile, ...partial },
    };
    soundFX.enabled = this.save.profile.sfxEnabled;
    this.persistSave();
    // Atualiza o personagem visível no fundo da tela inicial
    if (this.screen === 'title') {
      this.sceneManager.loadLevel(
        this.level,
        this.save.profile.protagonistId,
        this.save.profile.backpackColor
      );
      this.resetEntities();
    }
    this.emit();
  }

  public startLevel(levelId: LevelId): void {
    soundFX.unlock();
    soundFX.playClick();
    stopSpeech();
    this.screen = 'playing';
    this.loadLevelInternal(LEVELS[levelId], false);
    this.emit();
    speakPtBR(this.level.introSpeech, this.save.profile.audioEnabled);
  }

  public restartLevel(): void {
    this.startLevel(this.level.id);
  }

  public goToTitle(): void {
    soundFX.playClick();
    stopSpeech();
    this.screen = 'title';
    this.aimingThrow = false;
    this.loadLevelInternal(PHASE_01_THIEVES, true);
    this.emit();
  }

  public toggleAudio(): void {
    const next = !this.save.profile.audioEnabled;
    this.updateProfile({ audioEnabled: next, sfxEnabled: next });
    if (!next) stopSpeech();
    else soundFX.playClick();
  }

  public toggleCrouch(): void {
    if (this.screen !== 'playing') return;
    soundFX.unlock();
    this.crouching = !this.crouching;
    soundFX.playCrouch(this.crouching);
    if (this.crouching && this.level.id === 'prologue' && this.prologueStage === 'find_bush') {
      this.checkPrologueHideTrigger();
    }
    if (this.crouching && isNearLowCover(this.playerPos, this.level.obstacles)) {
      this.bannerWordKey = 'escondido';
      this.bannerCustomText = undefined;
    }
    this.emit();
  }

  public toggleSneak(): void {
    if (this.screen !== 'playing') return;
    soundFX.unlock();
    this.sneaking = !this.sneaking;
    soundFX.playClick();
    this.emit();
  }

  public setVirtualRun(active: boolean): void {
    this.virtualRunHeld = active;
  }

  public setVirtualMove(x: number, z: number): void {
    this.virtualInput = { x, z };
  }

  public triggerJump(): void {
    if (this.screen !== 'playing' || this.jumpTimer > 0) return;
    soundFX.unlock();
    this.jumpTimer = this.jumpDuration;
    this.crouching = false;
    soundFX.playJump();
    this.emit();
  }

  public triggerThrowButton(): void {
    if (this.screen !== 'playing') return;
    soundFX.unlock();
    if (!this.holdingStone) {
      speakPtBR('Pegue uma pedra brilhante no chão!', this.save.profile.audioEnabled);
      this.bannerWordKey = 'pedra';
      this.bannerCustomText = 'Procure uma PE-DRA brilhante!';
      this.emit();
      return;
    }
    if (this.aimingThrow) {
      // Segundo clique arremessa na direção para onde a criança está olhando
      const target = this.getDefaultThrowTarget();
      this.throwStoneTo(target);
    } else {
      this.aimingThrow = true;
      soundFX.playClick();
      this.bannerWordKey = 'jogar';
      this.bannerCustomText = 'Clique no chão ou aperte JO-GAR de novo!';
      this.emit();
    }
  }

  public speakWord(wordKey: string): void {
    soundFX.unlock();
    const w = getWord(wordKey);
    speakPtBR(w.spoken, true);
  }

  public speakText(text: string): void {
    soundFX.unlock();
    speakPtBR(text, true);
  }

  public getSnapshot(): GameSnapshot {
    let maxAlertLevel = 0;
    for (const e of this.enemies) {
      if (e.alertProgress > maxAlertLevel) maxAlertLevel = e.alertProgress;
    }
    return {
      screen: this.screen,
      level: this.level,
      stamina: Math.round(this.stamina),
      crouching: this.crouching,
      sneaking: this.sneaking,
      running: this.isRunningNow(),
      hiddenInCover: this.hiddenInCover,
      holdingStone: this.holdingStone,
      aimingThrow: this.aimingThrow,
      bannerWordKey: this.bannerWordKey,
      bannerCustomText: this.bannerCustomText,
      prologueStage: this.level.id === 'prologue' ? this.prologueStage : undefined,
      elapsedTime: this.elapsedTime,
      stonesThrown: this.stonesThrown,
      caughtCount: this.caughtCount,
      muted: !this.save.profile.audioEnabled,
      maxAlertLevel,
    };
  }

  private loadLevelInternal(level: LevelDef, isTitlePreview: boolean): void {
    this.level = level;
    this.sceneManager.loadLevel(
      level,
      this.save.profile.protagonistId,
      this.save.profile.backpackColor
    );
    this.resetEntities();
    if (!isTitlePreview) {
      this.bannerWordKey = level.introBannerWordKey;
      this.bannerCustomText = undefined;
    }
  }

  private resetEntities(): void {
    this.playerPos = { ...this.level.spawn };
    this.playerFacing = this.level.spawnFacing;
    this.playerWalkCycle = 0;
    this.stamina = 100;
    this.crouching = false;
    this.sneaking = false;
    this.jumpTimer = 0;
    this.holdingStone = false;
    this.aimingThrow = false;
    this.hiddenInCover = false;
    this.idleTimer = 0;
    this.collectedStones.clear();
    this.soundWaves = [];
    this.thrown = null;
    this.elapsedTime = 0;
    this.stonesThrown = 0;
    this.prologueStage = 'find_bush';
    this.prologueTransitionTimer = 0;
    this.exitOpen = this.level.exitZone.initiallyOpen;

    this.enemies = this.level.enemies.map((def) => {
      const idx = def.startIndex ?? 0;
      const start = def.waypoints[idx] ?? def.waypoints[0];
      const next = def.waypoints[(idx + 1) % def.waypoints.length] ?? start;
      return {
        def,
        x: start.x,
        z: start.z,
        facingAngle: Math.atan2(next.x - start.x, next.z - start.z),
        waypointIndex: (idx + 1) % def.waypoints.length,
        state: 'patrol',
        alertProgress: 0,
        investigateTarget: null,
        waitTimer: 0,
        walkCycle: Math.random() * 6,
        scanOffset: 0,
      };
    });
  }

  private bindInputs(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    const dom = this.sceneManager.renderer.domElement;
    dom.addEventListener('pointermove', (ev) => {
      if (this.screen !== 'playing' || !this.holdingStone) return;
      this.mouseGroundTarget = this.sceneManager.screenToGround(ev.clientX, ev.clientY);
    });
    dom.addEventListener('pointerdown', (ev) => {
      if (this.screen !== 'playing') return;
      soundFX.unlock();
      if (this.holdingStone) {
        const hit = this.sceneManager.screenToGround(ev.clientX, ev.clientY);
        if (hit) {
          this.throwStoneTo(this.clampThrowTarget(hit));
        }
      }
    });
  }

  private onKeyDown = (ev: KeyboardEvent): void => {
    const code = ev.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      ev.preventDefault();
    }

    if (ev.repeat) return;
    soundFX.unlock();
    this.keys.add(code);

    if (this.screen === 'playing') {
      if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') {
        this.toggleCrouch();
      } else if (code === 'KeyQ') {
        this.toggleSneak();
      } else if (code === 'Space') {
        this.triggerJump();
      } else if (code === 'KeyE' || code === 'KeyF') {
        if (this.holdingStone) {
          const target = this.aimingThrow && this.mouseGroundTarget
            ? this.clampThrowTarget(this.mouseGroundTarget)
            : this.getDefaultThrowTarget();
          this.throwStoneTo(target);
        } else {
          this.triggerThrowButton();
        }
      } else if (code === 'KeyR') {
        this.restartLevel();
      } else if (code === 'Escape' && this.aimingThrow) {
        this.aimingThrow = false;
        this.emit();
      }
    }
  };

  private onKeyUp = (ev: KeyboardEvent): void => {
    this.keys.delete(ev.code);
  };

  private getDefaultThrowTarget(): Vec2 {
    const raw = {
      x: this.playerPos.x + Math.sin(this.playerFacing) * 6.2,
      z: this.playerPos.z + Math.cos(this.playerFacing) * 6.2,
    };
    return this.clampThrowTarget(raw);
  }

  private clampThrowTarget(target: Vec2): Vec2 {
    const dx = target.x - this.playerPos.x;
    const dz = target.z - this.playerPos.z;
    const maxRange = 9.0;
    const dist = Math.hypot(dx, dz);
    let tx = target.x;
    let tz = target.z;
    if (dist > maxRange) {
      tx = this.playerPos.x + (dx / dist) * maxRange;
      tz = this.playerPos.z + (dz / dist) * maxRange;
    } else if (dist < 1.8 && dist > 0.01) {
      tx = this.playerPos.x + (dx / dist) * 2.2;
      tz = this.playerPos.z + (dz / dist) * 2.2;
    }
    return {
      x: Math.max(this.level.bounds.minX + 0.8, Math.min(this.level.bounds.maxX - 0.8, tx)),
      z: Math.max(this.level.bounds.minZ + 0.8, Math.min(this.level.bounds.maxZ - 0.8, tz)),
    };
  }

  private throwStoneTo(target: Vec2): void {
    if (!this.holdingStone || this.thrown) return;
    this.holdingStone = false;
    this.aimingThrow = false;
    this.stonesThrown += 1;
    this.playerFacing = Math.atan2(target.x - this.playerPos.x, target.z - this.playerPos.z);

    this.thrown = {
      startX: this.playerPos.x,
      startZ: this.playerPos.z,
      targetX: target.x,
      targetZ: target.z,
      progress: 0,
      duration: 0.42,
      kind: 'stone',
    };

    soundFX.playJump();
    this.bannerWordKey = 'jogar';
    this.bannerCustomText = 'TLEC! Olhe os ladrões indo ver!';
    this.emit();
  }

  private isRunningNow(): boolean {
    const shiftHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualRunHeld;
    return shiftHeld && !this.crouching && !this.sneaking && this.stamina > 8;
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.time += dt;

    if (this.screen === 'playing') {
      this.updatePlaying(dt);
    } else if (this.screen === 'title') {
      // Mantém ladrões patrulhando suavemente no fundo da tela inicial
      this.updateEnemies(dt, false);
    }

    const jumpY =
      this.jumpTimer > 0
        ? Math.sin((this.jumpTimer / this.jumpDuration) * Math.PI) * 1.15
        : 0;

    let aimPreview: { from: Vec2; to: Vec2 } | null = null;
    if (this.screen === 'playing' && this.holdingStone && this.aimingThrow) {
      const target = this.mouseGroundTarget
        ? this.clampThrowTarget(this.mouseGroundTarget)
        : this.getDefaultThrowTarget();
      aimPreview = { from: this.playerPos, to: target };
    }

    let showGuideArrowTo: Vec2 | null = null;
    if (this.screen === 'playing' && this.idleTimer > 6.5) {
      if (this.level.id === 'prologue' && this.prologueStage === 'find_bush') {
        showGuideArrowTo = { x: 0, z: -3.4 };
      } else if (this.exitOpen) {
        showGuideArrowTo = { x: this.level.exitZone.x, z: this.level.exitZone.z };
      }
    }

    this.sceneManager.update({
      dt,
      time: this.time,
      screen: this.screen,
      level: this.level,
      playerPos: this.playerPos,
      playerFacing: this.playerFacing,
      playerPose: {
        moving: this.isMovingInput(),
        running: this.isRunningNow() && this.isMovingInput(),
        sneaking: this.sneaking,
        crouching: this.crouching,
        jumpY,
        holdingStone: this.holdingStone,
        walkCycle: this.playerWalkCycle,
      },
      enemies: this.enemies,
      soundWaves: this.soundWaves,
      thrown: this.thrown,
      aimPreview,
      showGuideArrowTo,
    });

    this.hudThrottle += dt;
    if (this.screen === 'playing' && this.hudThrottle >= 0.12) {
      this.hudThrottle = 0;
      this.emit();
    }
  };

  private isMovingInput(): boolean {
    const v = this.readMoveVector();
    return Math.hypot(v.x, v.z) > 0.05;
  }

  private readMoveVector(): Vec2 {
    let x = this.virtualInput.x;
    let z = this.virtualInput.z;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z };
  }

  private updatePlaying(dt: number): void {
    this.elapsedTime += dt;

    // Pulo
    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
    }

    // Movimento do jogador (travado apenas durante o piscar de anoitecer no Prólogo)
    const canMove = !(this.level.id === 'prologue' && this.prologueStage === 'transition');
    const moveVec = canMove ? this.readMoveVector() : { x: 0, z: 0 };
    const moving = Math.hypot(moveVec.x, moveVec.z) > 0.05;
    const running = moving && this.isRunningNow();

    if (running) {
      this.stamina = Math.max(0, this.stamina - dt * 28);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 22);
    }

    if (moving) {
      this.idleTimer = 0;
      let speed = 4.0;
      if (this.crouching) speed = 2.45;
      else if (this.sneaking) speed = 2.15;
      else if (running) speed = 6.2;

      const candidate = {
        x: this.playerPos.x + moveVec.x * speed * dt,
        z: this.playerPos.z + moveVec.z * speed * dt,
      };
      this.playerPos = resolveCircleRectCollisions(
        candidate,
        0.42,
        this.level.obstacles,
        this.level.bounds,
        this.jumpTimer > 0.08
      );
      const targetAngle = Math.atan2(moveVec.x, moveVec.z);
      this.playerFacing = lerpAngle(this.playerFacing, targetAngle, dt * 12);
      this.playerWalkCycle += dt * (running ? 14 : this.crouching || this.sneaking ? 6 : 9.5);

      // Ondas sonoras ao correr
      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0 && this.jumpTimer <= 0) {
        if (running) {
          this.stepSoundTimer = 0.28;
          soundFX.playStep(true);
          this.spawnSoundWave(this.playerPos.x, this.playerPos.z, 7.2, '#f59e0b', 'player');
        } else if (!this.sneaking && !this.crouching) {
          this.stepSoundTimer = 0.48;
          soundFX.playStep(false);
          this.spawnSoundWave(this.playerPos.x, this.playerPos.z, 2.2, '#94a3b8', 'player');
        } else {
          this.stepSoundTimer = 0.5;
        }
      }
    } else {
      this.idleTimer += dt;
    }

    // Cobertura
    const nearCover = isNearLowCover(this.playerPos, this.level.obstacles);
    this.hiddenInCover = this.crouching && nearCover;

    // Coleta automática de pedras ao se aproximar com a mão vazia
    if (!this.holdingStone) {
      for (const item of this.level.interactables) {
        if (item.kind !== 'stone' || this.collectedStones.has(item.id)) continue;
        if (distance2D(this.playerPos, item) < 1.25) {
          this.collectedStones.add(item.id);
          this.holdingStone = true;
          this.sceneManager.setStoneCollected(item.id, true);
          soundFX.playPickup();
          this.bannerWordKey = 'pedra';
          this.bannerCustomText = 'Você pegou uma PE-DRA! Clique no chão ou em JO-GAR.';
          speakPtBR('Pedra! Clique onde quer jogar para despistar os ladrões.', this.save.profile.audioEnabled);
          this.emit();
          break;
        }
      }
    }

    // Atualiza pedra arremessada
    if (this.thrown) {
      this.thrown.progress += dt / this.thrown.duration;
      if (this.thrown.progress >= 1) {
        const hitX = this.thrown.targetX;
        const hitZ = this.thrown.targetZ;
        this.thrown = null;
        soundFX.playStoneBounce();
        this.spawnSoundWave(hitX, hitZ, 11.2, '#38bdf8', 'stone', 'TLEC!');
      }
    }

    // Atualiza ondas sonoras
    for (let i = this.soundWaves.length - 1; i >= 0; i--) {
      const w = this.soundWaves[i];
      w.age += dt;
      w.radius = (w.age / w.duration) * w.maxRadius;
      if (w.age >= w.duration) {
        this.soundWaves.splice(i, 1);
      }
    }

    // Fluxo especial do Prólogo
    if (this.level.id === 'prologue') {
      this.updatePrologue(dt);
    }

    // Inimigos
    this.updateEnemies(dt, true);

    // Saída concluída
    if (this.exitOpen && isPointInRect(this.playerPos, this.level.exitZone)) {
      if (this.level.id === 'prologue') {
        soundFX.playVictory();
        this.startLevel('phase01');
      } else {
        this.onPhaseVictory();
      }
    }
  }

  private updatePrologue(dt: number): void {
    if (this.prologueStage === 'find_bush') {
      this.checkPrologueHideTrigger();
    } else if (this.prologueStage === 'transition') {
      this.prologueTransitionTimer += dt;
      if (this.prologueTransitionTimer >= 2.2) {
        this.prologueStage = 'go_exit';
        this.exitOpen = true;
        this.sceneManager.openExitGateVisual();
        this.bannerWordKey = 'policia';
        this.bannerCustomText = 'Siga a luz azul da PO-LÍ-CI-A!';
        speakPtBR(
          'Ficou escuro! Lembre do que seus pais falaram: siga a luz azul da Delegacia de Polícia!',
          this.save.profile.audioEnabled
        );
        this.emit();
      }
    }
  }

  private checkPrologueHideTrigger(): void {
    const spot = this.level.interactables.find((i) => i.kind === 'hideSpot');
    if (!spot || !this.crouching) return;
    if (distance2D(this.playerPos, spot) < 1.95) {
      this.prologueStage = 'transition';
      this.prologueTransitionTimer = 0;
      this.sceneManager.setTargetNight(true);
      soundFX.playNightTransition();
      this.bannerWordKey = 'medo';
      this.bannerCustomText = 'Achou!... Ei, já ficou de noite!';
      speakPtBR('Achou! Ué... cadê todo mundo? Já escureceu!', this.save.profile.audioEnabled);
      this.emit();
    }
  }

  private spawnSoundWave(
    x: number,
    z: number,
    maxRadius: number,
    color: string,
    source: 'player' | 'stone' | 'enemy',
    label?: string
  ): void {
    const wave: SoundWave = {
      id: this.nextWaveId++,
      x,
      z,
      radius: 0.2,
      maxRadius,
      color,
      label,
      age: 0,
      duration: source === 'stone' ? 0.95 : 0.65,
      source,
    };
    this.soundWaves.push(wave);

    // Notifica inimigos que ouvirem o som
    if (source === 'stone' || (source === 'player' && maxRadius >= 5.0)) {
      for (const e of this.enemies) {
        const d = distance2D({ x: e.x, z: e.z }, { x, z });
        if (d <= Math.max(e.def.hearingRadius, maxRadius)) {
          if (e.state !== 'chase') {
            if (e.state === 'patrol') {
              soundFX.playAlertQuestion();
            }
            e.state = 'investigate';
            e.investigateTarget = { x, z };
            e.waitTimer = 0;
            e.alertProgress = Math.max(e.alertProgress, 0.35);
          }
        }
      }
    }
  }

  private updateEnemies(dt: number, detectPlayer: boolean): void {
    for (const e of this.enemies) {
      let seesPlayer = false;

      if (detectPlayer) {
        const inCone = isPointInVisionCone(
          { x: e.x, z: e.z },
          e.facingAngle,
          e.def.visionHalfAngleRad,
          e.def.visionRange,
          this.playerPos
        );
        if (inCone) {
          seesPlayer = hasLineOfSight(
            { x: e.x, z: e.z },
            this.playerPos,
            this.level.obstacles,
            this.crouching
          );
        }
      }

      if (seesPlayer) {
        e.alertProgress = Math.min(1, e.alertProgress + dt * 2.1);
        e.facingAngle = lerpAngle(
          e.facingAngle,
          Math.atan2(this.playerPos.x - e.x, this.playerPos.z - e.z),
          dt * 7
        );
        if (e.alertProgress >= 1) {
          e.state = 'chase';
          this.triggerCaught();
          return;
        } else if (e.state === 'patrol') {
          e.state = 'investigate';
          e.investigateTarget = { ...this.playerPos };
          soundFX.playAlertQuestion();
        }
      } else {
        e.alertProgress = Math.max(0, e.alertProgress - dt * 0.7);
      }

      // Movimentação IA
      if (e.state === 'investigate' && e.investigateTarget) {
        const dist = distance2D(e, e.investigateTarget);
        if (dist > 0.7) {
          this.moveEnemyToward(e, e.investigateTarget, e.def.investigateSpeed, dt);
        } else {
          e.waitTimer += dt;
          e.scanOffset += dt * 2.4;
          e.facingAngle += Math.sin(e.scanOffset) * dt * 1.6;
          if (e.waitTimer >= 3.4) {
            e.state = 'patrol';
            e.investigateTarget = null;
            e.waitTimer = 0;
          }
        }
      } else if (e.state === 'patrol' && e.def.waypoints.length > 0) {
        const target = e.def.waypoints[e.waypointIndex];
        const dist = distance2D(e, target);
        if (dist < 0.45) {
          e.waitTimer += dt;
          if (e.waitTimer >= 0.85) {
            e.waitTimer = 0;
            e.waypointIndex = (e.waypointIndex + 1) % e.def.waypoints.length;
          }
        } else {
          this.moveEnemyToward(e, target, e.def.patrolSpeed, dt);
        }
      }
    }
  }

  private moveEnemyToward(e: EnemyRuntime, target: Vec2, speed: number, dt: number): void {
    const dx = target.x - e.x;
    const dz = target.z - e.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return;
    const next = {
      x: e.x + (dx / len) * speed * dt,
      z: e.z + (dz / len) * speed * dt,
    };
    const resolved = resolveCircleRectCollisions(
      next,
      0.5,
      this.level.obstacles,
      this.level.bounds,
      false
    );
    e.x = resolved.x;
    e.z = resolved.z;
    e.facingAngle = lerpAngle(e.facingAngle, Math.atan2(dx, dz), dt * 6);
    e.walkCycle += dt * (speed * 3.8);
  }

  private triggerCaught(): void {
    this.screen = 'caught';
    this.caughtCount += 1;
    this.sceneManager.triggerShake(0.45);
    soundFX.playCaughtSpook();
    speakPtBR(
      'Opa! A lanterna te achou! Vamos tentar de novo com calma!',
      this.save.profile.audioEnabled
    );
    this.emit();
  }

  private onPhaseVictory(): void {
    this.screen = 'victory';
    soundFX.playVictory();
    const num = this.level.number;
    if (num > 0) {
      if (!this.save.completedPhases.includes(num)) {
        this.save.completedPhases = [...this.save.completedPhases, num];
      }
      if (!this.save.unlockedDiaryPhases.includes(num)) {
        this.save.unlockedDiaryPhases = [...this.save.unlockedDiaryPhases, num];
      }
      this.persistSave();
    }
    speakPtBR(
      'Muito bem! Você despistou os ladrões e desbloqueou uma página do Diário de Coragem!',
      this.save.profile.audioEnabled
    );
    this.emit();
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap, this.save));
  }

  private loadSave(): SaveState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      return {
        profile: { ...DEFAULT_SAVE.profile, ...(parsed.profile ?? {}) },
        unlockedDiaryPhases: Array.isArray(parsed.unlockedDiaryPhases) ? parsed.unlockedDiaryPhases : [],
        completedPhases: Array.isArray(parsed.completedPhases) ? parsed.completedPhases : [],
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  private persistSave(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignorar caso storage esteja bloqueado.
    }
  }
}
