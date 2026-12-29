import { LEVELS } from '../core/levels';
import { PHASE_01_THIEVES } from '../core/levels/phase01_thieves';
import { getWord } from '../core/literacy';
import {
  buildNavGrid,
  distance2D,
  findNearestWalkable,
  findPathAStar,
  hasLineOfSight,
  isActuallyShieldedFromEnemies,
  isPointInRect,
  isPointInVisionCone,
  lerpAngle,
  resolveCircleRectCollisions,
  type NavGrid,
} from '../core/physics2d';
import type {
  EnemyRuntime,
  GameSnapshot,
  LevelDef,
  LevelId,
  PlayerProfile,
  PrologueStage,
  SaveState,
  SkillId,
  SoundWave,
  ThrowableKind,
  ThrownObject,
  Vec2,
} from '../core/types';
import { SceneManager, type ParentAnimState } from '../render/sceneManager';
import { phaseSounds } from '../render/phaseSounds';
import { soundFX } from '../render/soundFX';
import { voicePlayer } from '../render/voicePlayer';
import { PhaseActions } from './phaseActions';

const STORAGE_KEY = 'contos_marcantes_save_v2';

const DEFAULT_SAVE: SaveState = {
  profile: {
    protagonistId: 'leo',
    playerName: '',
    backpackColor: 'yellow',
    readingLevel: 'syllables',
    audioEnabled: true,
    sfxEnabled: true,
    browserVoiceFallback: false,
  },
  unlockedDiaryPhases: [],
  completedPhases: [],
};

export type SnapshotListener = (snapshot: GameSnapshot, save: SaveState) => void;

export class GameEngine {
  private readonly sceneManager: SceneManager;
  private readonly listeners = new Set<SnapshotListener>();

  private save: SaveState;
  private screen: 'title' | 'playing' | 'caught' | 'victory' = 'title';
  private level: LevelDef = PHASE_01_THIEVES;
  private navGrid: NavGrid | null = null;

  private playerPos: Vec2 = { x: 0, z: 9.6 };
  private playerFacing = Math.PI;
  private playerWalkCycle = 0;
  private stamina = 100;
  private crouching = false;
  private sneaking = false;
  private jumpTimer = 0;
  private readonly jumpDuration = 0.56;
  private heldItem: ThrowableKind | null = null;
  private aimingThrow = false;
  private mouseGroundTarget: Vec2 | null = null;
  private hiddenInCover = false;
  private idleTimer = 0;
  private stepSoundTimer = 0;
  private hazardSoundTimer = 0;

  private collectedPickups = new Set<string>();
  private enemies: EnemyRuntime[] = [];
  private parents: ParentAnimState[] = [];
  private soundWaves: SoundWave[] = [];
  private nextWaveId = 1;
  private thrown: ThrownObject | null = null;
  private lastTreatLandPos: Vec2 | null = null;

  private prologueStage: PrologueStage = 'find_bush';
  private prologueTimer = 0;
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
  /** Toggle de correr no celular/toque (permite correr usando só o polegar no joystick). */
  private virtualRunActive = false;

  private readonly phaseActions = new PhaseActions({
    getLevel: () => this.level,
    getPlayerPos: () => this.playerPos,
    setBanner: (wordKey, text) => {
      this.bannerWordKey = wordKey;
      this.bannerCustomText = text;
      this.emit();
    },
    emitSound: (at, radius, color, label, attracts) =>
      this.spawnSoundWave(at.x, at.z, radius, color, attracts ? 'player' : 'enemy', label),
    scareEnemies: (seconds) => this.scareEnemies(seconds),
    activateProp: (id, seconds) => this.sceneManager.activateProp(id, seconds),
  });

  constructor(container: HTMLElement) {
    this.save = this.loadSave();
    soundFX.enabled = this.save.profile.sfxEnabled;
    void voicePlayer.init();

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
    voicePlayer.stop();
    this.screen = 'playing';
    this.loadLevelInternal(LEVELS[levelId], false);
    this.emit();
    if (this.level.enemies.some((e) => e.kind === 'wolf')) phaseSounds.playHowl();
    voicePlayer.playClip(`${levelId}_intro`, {
      audioEnabled: this.save.profile.audioEnabled,
      allowBrowserFallback: this.save.profile.browserVoiceFallback,
      fallbackText: this.level.introSpeech,
    });
  }

  public restartLevel(): void {
    this.startLevel(this.level.id);
  }

  public goToTitle(): void {
    soundFX.playClick();
    voicePlayer.stop();
    this.screen = 'title';
    this.aimingThrow = false;
    this.virtualRunActive = false;
    this.virtualInput = { x: 0, z: 0 };
    this.loadLevelInternal(PHASE_01_THIEVES, true);
    this.emit();
  }

  public toggleAudio(): void {
    const next = !this.save.profile.audioEnabled;
    this.updateProfile({ audioEnabled: next, sfxEnabled: next });
    if (!next) voicePlayer.stop();
    else soundFX.playClick();
  }

  public toggleCrouch(): void {
    if (this.screen !== 'playing') return;
    soundFX.unlock();
    this.crouching = !this.crouching;
    if (this.crouching) this.virtualRunActive = false;
    soundFX.playCrouch(this.crouching);
    if (this.crouching && this.level.id === 'prologue' && this.prologueStage === 'find_bush') {
      this.checkPrologueHideTrigger();
    }
    if (
      this.crouching &&
      isActuallyShieldedFromEnemies(this.playerPos, true, this.enemies, this.level.obstacles)
    ) {
      this.bannerWordKey = 'escondido';
      this.bannerCustomText = undefined;
    }
    this.emit();
  }

  public toggleSneak(): void {
    if (this.screen !== 'playing') return;
    soundFX.unlock();
    this.sneaking = !this.sneaking;
    if (this.sneaking) this.virtualRunActive = false;
    soundFX.playClick();
    this.emit();
  }

  public toggleVirtualRun(): void {
    if (this.screen !== 'playing') return;
    soundFX.unlock();
    this.virtualRunActive = !this.virtualRunActive;
    if (this.virtualRunActive) {
      this.crouching = false;
      this.sneaking = false;
    }
    soundFX.playClick();
    this.emit();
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

  /** ASSOBIAR, IMITAR e BATER (ver phaseActions.ts). */
  public useSkill(skill: SkillId): void {
    if (this.screen !== 'playing') return;
    soundFX.unlock();
    this.phaseActions.use(skill);
  }

  public triggerThrowButton(): void {
    if (this.screen !== 'playing' || !this.level.activeSkills.includes('throw')) return;
    soundFX.unlock();
    if (!this.heldItem) {
      const hintWord = this.level.id === 'phase02' ? 'osso' : 'pedra';
      this.bannerWordKey = hintWord;
      this.bannerCustomText =
        this.level.id === 'phase02'
          ? 'Procure um OS-SO ou GRA-VE-TO brilhante!'
          : 'Procure uma PE-DRA brilhante!';
      this.emit();
      return;
    }
    if (this.aimingThrow) {
      this.throwItemTo(this.getDefaultThrowTarget());
    } else {
      this.aimingThrow = true;
      soundFX.playClick();
      this.bannerWordKey = 'jogar';
      this.bannerCustomText =
        this.heldItem === 'stone'
          ? 'Toque no chão (perto da lixeira faz mais barulho!)'
          : 'Toque longe da saída ou em JO-GAR de novo!';
      this.emit();
    }
  }

  public speakWord(wordKey: string): void {
    soundFX.unlock();
    const w = getWord(wordKey);
    voicePlayer.playWord(wordKey, {
      audioEnabled: true,
      isManualClick: true,
      browserFallbackEnabled: true,
      spokenText: w.spoken,
    });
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
      virtualRunActive: this.virtualRunActive,
      hiddenInCover: this.hiddenInCover,
      heldItem: this.heldItem,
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
    this.navGrid = buildNavGrid(level.bounds, level.obstacles, 1.0, 0.52);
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
    this.virtualRunActive = false;
    this.virtualInput = { x: 0, z: 0 };
    this.jumpTimer = 0;
    this.heldItem = null;
    this.aimingThrow = false;
    this.hiddenInCover = false;
    this.idleTimer = 0;
    this.phaseActions.reset();
    this.hazardSoundTimer = 0;
    this.collectedPickups.clear();
    this.soundWaves = [];
    this.thrown = null;
    this.lastTreatLandPos = null;
    this.elapsedTime = 0;
    this.stonesThrown = 0;
    this.prologueStage = 'find_bush';
    this.prologueTimer = 0;
    this.exitOpen = this.level.exitZone.initiallyOpen;

    this.parents = this.level.interactables
      .filter((i) => i.kind === 'parent')
      .map((i) => ({
        id: i.parentVariant ?? 'mom',
        x: i.x,
        z: i.z,
        facingAngle: 0,
        moving: false,
        walkCycle: 0,
        visible: true,
      }));

    this.enemies = this.level.enemies.map((def) => {
      const idx = def.startIndex ?? 0;
      const start = def.waypoints[idx] ?? def.waypoints[0];
      const nextIdx = (idx + 1) % def.waypoints.length;
      const next = def.waypoints[nextIdx] ?? start;
      const path = this.navGrid ? findPathAStar(this.navGrid, start, next) : [next];
      return {
        def,
        x: start.x,
        z: start.z,
        facingAngle: Math.atan2(next.x - start.x, next.z - start.z),
        waypointIndex: nextIdx,
        state: 'patrol',
        alertProgress: 0,
        investigateTarget: null,
        waitTimer: 0,
        walkCycle: Math.random() * 6,
        scanOffset: 0,
        path,
        stuckTimer: 0,
        lastPos: { x: start.x, z: start.z },
        distractedByTreat: false,
        loseSightTimer: 0,
        stateTimer: 0,
      };
    });
  }

  private bindInputs(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    const dom = this.sceneManager.renderer.domElement;
    dom.addEventListener('pointermove', (ev) => {
      if (this.screen !== 'playing' || !this.heldItem) return;
      this.mouseGroundTarget = this.sceneManager.screenToGround(ev.clientX, ev.clientY);
    });
    dom.addEventListener('pointerdown', (ev) => {
      if (this.screen !== 'playing') return;
      if (ev.target !== dom) return;
      soundFX.unlock();
      if (this.heldItem) {
        const hit = this.sceneManager.screenToGround(ev.clientX, ev.clientY);
        if (hit) {
          this.throwItemTo(this.clampThrowTarget(hit));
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
        if (this.heldItem) {
          const target =
            this.aimingThrow && this.mouseGroundTarget
              ? this.clampThrowTarget(this.mouseGroundTarget)
              : this.getDefaultThrowTarget();
          this.throwItemTo(target);
        } else {
          this.triggerThrowButton();
        }
      } else if (code === 'KeyV') {
        this.useSkill('whistle');
      } else if (code === 'KeyG') {
        this.useSkill('mimic');
      } else if (code === 'KeyX') {
        this.useSkill('hit');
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
      x: this.playerPos.x + Math.sin(this.playerFacing) * 7.2,
      z: this.playerPos.z + Math.cos(this.playerFacing) * 7.2,
    };
    return this.clampThrowTarget(raw);
  }

  private clampThrowTarget(target: Vec2): Vec2 {
    const dx = target.x - this.playerPos.x;
    const dz = target.z - this.playerPos.z;
    const maxRange = 11.5;
    const dist = Math.hypot(dx, dz);
    let tx = target.x;
    let tz = target.z;
    if (dist > maxRange) {
      tx = this.playerPos.x + (dx / dist) * maxRange;
      tz = this.playerPos.z + (dz / dist) * maxRange;
    } else if (dist < 1.8 && dist > 0.01) {
      tx = this.playerPos.x + (dx / dist) * 2.4;
      tz = this.playerPos.z + (dz / dist) * 2.4;
    }
    return {
      x: Math.max(this.level.bounds.minX + 0.8, Math.min(this.level.bounds.maxX - 0.8, tx)),
      z: Math.max(this.level.bounds.minZ + 0.8, Math.min(this.level.bounds.maxZ - 0.8, tz)),
    };
  }

  private throwItemTo(target: Vec2): void {
    if (!this.heldItem || this.thrown) return;
    const kind = this.heldItem;
    this.heldItem = null;
    this.aimingThrow = false;
    this.stonesThrown += 1;
    this.playerFacing = Math.atan2(target.x - this.playerPos.x, target.z - this.playerPos.z);

    this.thrown = {
      startX: this.playerPos.x,
      startZ: this.playerPos.z,
      targetX: target.x,
      targetZ: target.z,
      progress: 0,
      duration: 0.44,
      kind,
    };

    soundFX.playJump();
    this.bannerWordKey = 'jogar';
    this.bannerCustomText =
      kind === 'stone'
        ? 'Olhe os ladrões indo checar o barulho!'
        : 'Olhe o cachorro correndo buscar!';
    this.emit();
  }

  private isRunningNow(): boolean {
    const shiftHeld =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualRunActive;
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
      this.updateEnemies(dt, false);
    }

    const jumpY =
      this.jumpTimer > 0
        ? Math.sin((this.jumpTimer / this.jumpDuration) * Math.PI) * 1.35
        : 0;

    let aimPreview: { from: Vec2; to: Vec2 } | null = null;
    if (this.screen === 'playing' && this.heldItem && this.aimingThrow) {
      const target = this.mouseGroundTarget
        ? this.clampThrowTarget(this.mouseGroundTarget)
        : this.getDefaultThrowTarget();
      aimPreview = { from: this.playerPos, to: target };
    }

    let showGuideArrowTo: Vec2 | null = null;
    if (this.screen === 'playing' && this.idleTimer > 6.0) {
      if (this.level.id === 'prologue' && this.prologueStage === 'find_bush') {
        showGuideArrowTo = { x: -4.6, z: -6.1 };
      } else if (this.exitOpen) {
        showGuideArrowTo = { x: this.level.exitZone.x, z: this.level.exitZone.z };
      }
    }

    let cameraOverride: { pos: Vec2; y: number; lookAt: Vec2 } | null = null;
    if (this.level.id === 'prologue' && this.prologueStage === 'parents_leaving') {
      cameraOverride = {
        pos: { x: 0, z: 14.5 },
        y: 12.2,
        lookAt: { x: 0, z: 2.0 },
      };
    } else if (this.level.id === 'prologue' && this.prologueStage === 'beacon_pan') {
      cameraOverride = {
        pos: { x: 0, z: -2.0 },
        y: 10.6,
        lookAt: { x: 0, z: -26.0 },
      };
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
        heldItem: this.heldItem,
        walkCycle: this.playerWalkCycle,
      },
      parents: this.parents,
      enemies: this.enemies,
      soundWaves: this.soundWaves,
      thrown: this.thrown,
      aimPreview,
      showGuideArrowTo,
      cameraOverride,
    });

    this.hudThrottle += dt;
    if (this.screen === 'playing' && this.hudThrottle >= 0.1) {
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

    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
    }

    const inCutscene =
      this.level.id === 'prologue' &&
      (this.prologueStage === 'parents_leaving' || this.prologueStage === 'beacon_pan');
    const moveVec = inCutscene ? { x: 0, z: 0 } : this.readMoveVector();
    const moving = Math.hypot(moveVec.x, moveVec.z) > 0.05;
    const running = moving && this.isRunningNow();

    if (running) {
      this.stamina = Math.max(0, this.stamina - dt * 28);
      if (this.stamina <= 5) this.virtualRunActive = false;
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 22);
    }

    if (moving) {
      this.idleTimer = 0;
      let speed = 4.2;
      if (this.crouching) speed = 2.6;
      else if (this.sneaking) speed = 2.25;
      else if (running) speed = 6.4;

      const candidate = {
        x: this.playerPos.x + moveVec.x * speed * dt,
        z: this.playerPos.z + moveVec.z * speed * dt,
      };
      this.playerPos = resolveCircleRectCollisions(
        candidate,
        0.42,
        this.level.obstacles,
        this.level.bounds,
        this.jumpTimer > 0.05
      );
      const targetAngle = Math.atan2(moveVec.x, moveVec.z);
      this.playerFacing = lerpAngle(this.playerFacing, targetAngle, dt * 12);
      this.playerWalkCycle += dt * (running ? 14 : this.crouching || this.sneaking ? 6 : 9.5);

      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0 && this.jumpTimer <= 0) {
        if (running) {
          this.stepSoundTimer = 0.28;
          soundFX.playStep(true);
          this.spawnSoundWave(this.playerPos.x, this.playerPos.z, 9.5, '#f59e0b', 'player');
        } else if (!this.sneaking && !this.crouching) {
          this.stepSoundTimer = 0.48;
          soundFX.playStep(false);
          // Na fase do cachorro, passos normais perto dele já fazem barulho audível!
          const stepRadius = this.level.id === 'phase02' ? 5.8 : 2.4;
          this.spawnSoundWave(this.playerPos.x, this.playerPos.z, stepRadius, '#94a3b8', 'player');
        } else {
          this.stepSoundTimer = 0.5;
        }
      }

      // Armadilhas sonoras no chão (folhas secas / poças) — pulo ou SI-LÊN-CIO evitam o ruído!
      if (this.hazardSoundTimer > 0) this.hazardSoundTimer -= dt;
      if (
        this.level.hazards &&
        this.jumpTimer <= 0 &&
        !this.sneaking &&
        this.hazardSoundTimer <= 0
      ) {
        for (const h of this.level.hazards) {
          if (distance2D(this.playerPos, h) <= h.radius) {
            this.hazardSoundTimer = 0.65;
            if (h.kind === 'leaves') {
              soundFX.playLeavesCrunch();
              this.bannerWordKey = 'folhas';
              this.bannerCustomText = 'CREC! Folhas secas! Use SI-LÊN-CIO (Q) ou PU-LE!';
              this.spawnSoundWave(this.playerPos.x, this.playerPos.z, h.noiseRadius, '#f59e0b', 'hazard', 'CREC!');
            } else {
              soundFX.playWaterSplash();
              this.bannerWordKey = 'poca';
              this.bannerCustomText = 'SPLASH! Poça d’água! PU-LE por cima ou vá devagar!';
              this.spawnSoundWave(this.playerPos.x, this.playerPos.z, h.noiseRadius, '#38bdf8', 'hazard', 'SPLASH!');
            }
            this.emit();
            break;
          }
        }
      }
    } else {
      this.idleTimer += dt;
      if (this.hazardSoundTimer > 0) this.hazardSoundTimer -= dt;
    }

    // Se a criança ainda estiver colada sobre uma cerca ao terminar o pulo, garante posição válida
    if (this.jumpTimer <= 0) {
      this.playerPos = resolveCircleRectCollisions(
        this.playerPos,
        0.42,
        this.level.obstacles,
        this.level.bounds,
        false
      );
    }

    this.hiddenInCover = isActuallyShieldedFromEnemies(
      this.playerPos,
      this.crouching,
      this.enemies,
      this.level.obstacles
    );

    // Coleta automática de itens arremessáveis (pedra, osso, graveto)
    if (!this.heldItem) {
      for (const item of this.level.interactables) {
        if (
          (item.kind !== 'stone' && item.kind !== 'bone' && item.kind !== 'stick') ||
          this.collectedPickups.has(item.id)
        ) {
          continue;
        }
        if (distance2D(this.playerPos, item) < 1.35) {
          this.collectedPickups.add(item.id);
          this.heldItem = item.kind;
          this.sceneManager.setPickupCollected(item.id, true);
          soundFX.playPickup();
          this.bannerWordKey = item.labelWordKey;
          if (item.kind === 'bone') {
            this.bannerCustomText = 'Você pegou um OS-SO! Jogue longe para distrair o cão!';
            voicePlayer.playClip('phase02_pickup_bone', {
              audioEnabled: this.save.profile.audioEnabled,
              allowBrowserFallback: this.save.profile.browserVoiceFallback,
            });
          } else if (item.kind === 'stick') {
            this.bannerCustomText = 'Você pegou um GRA-VE-TO! Jogue longe para o cão ir buscar!';
            voicePlayer.playClip('phase02_pickup_stick', {
              audioEnabled: this.save.profile.audioEnabled,
              allowBrowserFallback: this.save.profile.browserVoiceFallback,
            });
          } else {
            this.bannerCustomText = 'Você pegou uma PE-DRA! Toque no chão para jogar!';
            voicePlayer.playClip('phase01_pickup_stone', {
              audioEnabled: this.save.profile.audioEnabled,
              allowBrowserFallback: this.save.profile.browserVoiceFallback,
            });
          }
          this.emit();
          break;
        }
      }
    }

    // Item arremessado
    if (this.thrown) {
      this.thrown.progress += dt / this.thrown.duration;
      if (this.thrown.progress >= 1) {
        const hitX = this.thrown.targetX;
        const hitZ = this.thrown.targetZ;
        const kind = this.thrown.kind;
        this.thrown = null;

        if (kind === 'bone' || kind === 'stick') {
          this.lastTreatLandPos = { x: hitX, z: hitZ };
          soundFX.playStoneBounce();
          this.bannerWordKey = kind === 'bone' ? 'osso' : 'graveto';
          this.bannerCustomText = 'TOC! Corra em SI-LÊN-CIO enquanto o cão vai buscar!';
          this.spawnSoundWave(hitX, hitZ, 18.5, '#fbbf24', 'treat', 'TOC!');
        } else {
          let nearMetal = false;
          for (const obs of this.level.obstacles) {
            if (!obs.metalNoise) continue;
            if (distance2D({ x: hitX, z: hitZ }, obs) <= Math.max(obs.w, obs.d) * 0.5 + 2.5) {
              nearMetal = true;
              break;
            }
          }
          const waveRadius = nearMetal ? 19.5 : 16.0;
          const label = nearMetal ? 'BLAM!' : 'TLEC!';
          soundFX.playStoneBounce();
          this.bannerWordKey = 'jogar';
          this.bannerCustomText = nearMetal
            ? 'BLAM! Bateu no metal! Os ladrões ouviram bem longe!'
            : 'TLEC! Os ladrões estão indo investigar!';
          this.spawnSoundWave(hitX, hitZ, waveRadius, nearMetal ? '#fbbf24' : '#38bdf8', 'stone', label);
        }
        this.emit();
      }
    }

    for (let i = this.soundWaves.length - 1; i >= 0; i--) {
      const w = this.soundWaves[i];
      w.age += dt;
      w.radius = (w.age / w.duration) * w.maxRadius;
      if (w.age >= w.duration) {
        this.soundWaves.splice(i, 1);
      }
    }

    if (this.level.id === 'prologue') {
      this.updatePrologue(dt);
    }

    this.phaseActions.update(dt);
    this.updateEnemies(dt, true);
    if (this.screen !== 'playing') return;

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
      return;
    }

    this.prologueTimer += dt;

    if (this.prologueStage === 'parents_leaving') {
      if (this.prologueTimer < 1.2) {
        for (const p of this.parents) {
          p.moving = false;
          p.facingAngle = Math.PI + Math.sin(this.prologueTimer * 4.5 + (p.id === 'mom' ? 0 : 1.5)) * 0.9;
        }
      } else {
        for (const p of this.parents) {
          if (p.z < 13.0) {
            p.moving = true;
            p.facingAngle = lerpAngle(p.facingAngle, 0, dt * 6);
            p.z += dt * 3.8;
            p.walkCycle += dt * 9.5;
          } else {
            p.moving = false;
            p.visible = false;
          }
        }
      }

      if (this.prologueTimer >= 4.3) {
        this.prologueStage = 'beacon_pan';
        this.prologueTimer = 0;
        this.exitOpen = true;
        this.sceneManager.openExitGateVisual();
        this.bannerWordKey = 'policia';
        this.bannerCustomText = 'Olhe a luz azul girando da PO-LÍ-CI-A!';
        voicePlayer.playClip('prologue_beacon', {
          audioEnabled: this.save.profile.audioEnabled,
          allowBrowserFallback: this.save.profile.browserVoiceFallback,
        });
        this.emit();
      }
    } else if (this.prologueStage === 'beacon_pan') {
      if (this.prologueTimer >= 2.8) {
        this.prologueStage = 'go_exit';
        this.prologueTimer = 0;
        this.bannerCustomText = 'Agora siga até o portão azul da PO-LÍ-CI-A!';
        this.emit();
      }
    }
  }

  private checkPrologueHideTrigger(): void {
    const spot = this.level.interactables.find((i) => i.kind === 'hideSpot');
    if (!spot || !this.crouching) return;
    if (distance2D(this.playerPos, spot) < 1.85) {
      this.prologueStage = 'parents_leaving';
      this.prologueTimer = 0;
      this.sceneManager.setTargetNight(true);
      soundFX.playNightTransition();
      this.bannerWordKey = 'medo';
      this.bannerCustomText = 'Cadê a mamãe e o papai?! Já está anoitecendo...';
      voicePlayer.playClip('prologue_hide', {
        audioEnabled: this.save.profile.audioEnabled,
        allowBrowserFallback: this.save.profile.browserVoiceFallback,
      });
      this.emit();
    }
  }

  private spawnSoundWave(
    x: number,
    z: number,
    maxRadius: number,
    color: string,
    source: SoundWave['source'],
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
      duration: source === 'stone' || source === 'treat' || source === 'hazard' ? 1.15 : 0.68,
      source,
    };
    this.soundWaves.push(wave);

    const loudEnough =
      source === 'stone' || source === 'treat' || source === 'hazard' || (source === 'player' && maxRadius >= 5.0);
    if (!loudEnough) return;

    for (const e of this.enemies) {
      if (e.def.staysOnRoute || e.state === 'flee' || e.state === 'rest') continue;
      const d = distance2D({ x: e.x, z: e.z }, { x, z });
      const hearDist = e.def.kind === 'dog' ? Math.max(e.def.hearingRadius, maxRadius) : Math.max(e.def.hearingRadius, maxRadius);
      if (d > hearDist) continue;

      // Osso/graveto distrai até mesmo um cachorro perseguindo!
      if (source === 'treat' && e.def.kind === 'dog') {
        const safeTarget = this.navGrid ? findNearestWalkable(this.navGrid, { x, z }) : { x, z };
        e.state = 'investigate';
        e.distractedByTreat = false;
        e.investigateTarget = safeTarget;
        e.path = this.navGrid ? findPathAStar(this.navGrid, e, safeTarget) : [safeTarget];
        e.waitTimer = 0;
        e.stuckTimer = 0;
        e.alertProgress = 0.25;
        soundFX.playDogBark();
        continue;
      }

      if (e.state !== 'chase' && !e.distractedByTreat) {
        if (e.def.kind === 'dog') soundFX.playDogBark();
        else soundFX.playAlertQuestion();
        const safeTarget = this.navGrid ? findNearestWalkable(this.navGrid, { x, z }) : { x, z };
        e.state = 'investigate';
        e.investigateTarget = safeTarget;
        e.path = this.navGrid ? findPathAStar(this.navGrid, e, safeTarget) : [safeTarget];
        e.waitTimer = 0;
        e.stuckTimer = 0;
        e.alertProgress = Math.max(e.alertProgress, 0.35);
      }
    }
  }

  private updateEnemies(dt: number, detectPlayer: boolean): void {
    for (const e of this.enemies) {
      if (this.updateSpecialState(e, dt)) {
        if (this.screen === 'caught') return;
        continue;
      }
      if (detectPlayer && this.isTouchingPlayer(e)) {
        this.triggerCaught();
        return;
      }

      let seesPlayer = false;

      if (detectPlayer && !e.distractedByTreat) {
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

      // === CACHORRO LOUCO: perseguição real até encostar ou quebrar linha de visão! ===
      if (e.def.kind === 'dog') {
        if (detectPlayer && !e.distractedByTreat && distance2D(e, this.playerPos) < 0.98) {
          this.triggerCaught();
          return;
        }

        if (seesPlayer) {
          if (e.state !== 'chase') {
            e.state = 'chase';
            soundFX.playDogBark();
          }
          e.alertProgress = 1;
          e.loseSightTimer = 0;
          const safePlayer = this.navGrid
            ? findNearestWalkable(this.navGrid, this.playerPos)
            : { ...this.playerPos };
          e.investigateTarget = safePlayer;
          if (Math.random() < 0.25 || e.path.length === 0) {
            e.path = this.navGrid ? findPathAStar(this.navGrid, e, safePlayer) : [safePlayer];
          }
        } else if (e.state === 'chase') {
          e.loseSightTimer += dt;
          if (e.loseSightTimer >= 2.2) {
            e.loseSightTimer = 0;
            this.returnToPatrol(e);
          }
        } else {
          e.alertProgress = Math.max(0, e.alertProgress - dt * 0.55);
        }

        if (e.state === 'chase' && e.investigateTarget) {
          this.followPath(e, e.def.chaseSpeed, dt, e.investigateTarget);
          continue;
        }

        if (e.state === 'investigate' && e.investigateTarget) {
          const distToGoal = distance2D(e, e.investigateTarget);
          if (distToGoal > 0.9 && e.path.length > 0 && !e.distractedByTreat) {
            this.followPath(e, e.def.investigateSpeed, dt, e.investigateTarget);
          } else {
            const isNearTreat =
              this.lastTreatLandPos && distance2D(e, this.lastTreatLandPos) < 2.2;
            if (isNearTreat && !e.distractedByTreat) {
              e.distractedByTreat = true;
              soundFX.playDogTreat();
            }
            e.waitTimer += dt;
            e.scanOffset += dt * (e.distractedByTreat ? 1.2 : 2.8);
            if (!e.distractedByTreat) {
              e.facingAngle += Math.sin(e.scanOffset) * dt * 1.8;
            }
            const dur = e.distractedByTreat ? e.def.distractDuration ?? 5.2 : 3.0;
            if (e.waitTimer >= dur) {
              if (e.distractedByTreat) {
                e.distractedByTreat = false;
                this.lastTreatLandPos = null;
              }
              this.returnToPatrol(e);
            }
          }
          continue;
        }
      } else {
        // === LADRÕES (Fase 1), van, vultos e Lobo (Fases 3 e 4) ===
        if (seesPlayer) {
          const rate = (this.crouching ? 2.3 : 3.0) * (e.def.alertRate ?? 1);
          e.alertProgress = Math.min(1, e.alertProgress + dt * rate);
          e.facingAngle = lerpAngle(
            e.facingAngle,
            Math.atan2(this.playerPos.x - e.x, this.playerPos.z - e.z),
            dt * 8
          );
          if (e.alertProgress >= 1) {
            e.state = 'chase';
            if (e.def.chaseSeconds) {
              e.stateTimer = e.def.chaseSeconds;
              phaseSounds.playHowl();
              this.bannerWordKey = 'correr';
              this.bannerCustomText = 'Ele te viu! COR-RA!';
              this.emit();
              continue;
            }
            this.triggerCaught();
            return;
          } else if (e.state === 'patrol' && !e.def.staysOnRoute) {
            const safeTarget = this.navGrid
              ? findNearestWalkable(this.navGrid, this.playerPos)
              : { ...this.playerPos };
            e.state = 'investigate';
            e.investigateTarget = safeTarget;
            e.path = this.navGrid ? findPathAStar(this.navGrid, e, safeTarget) : [safeTarget];
            soundFX.playAlertQuestion();
          }
        } else {
          e.alertProgress = Math.max(0, e.alertProgress - dt * 0.65);
        }

        if (e.state === 'investigate' && e.investigateTarget) {
          const distToGoal = distance2D(e, e.investigateTarget);
          if (distToGoal > 0.85 && e.path.length > 0) {
            this.followPath(e, e.def.investigateSpeed, dt, e.investigateTarget);
          } else {
            e.waitTimer += dt;
            e.scanOffset += dt * 2.6;
            e.facingAngle += Math.sin(e.scanOffset) * dt * 1.8;
            if (e.waitTimer >= (e.def.investigateWait ?? 3.6)) {
              this.returnToPatrol(e);
            }
          }
          continue;
        }
        // A van freia e aponta os faróis enquanto a criança estiver na luz
        if (e.def.staysOnRoute && seesPlayer) continue;
      }

      // Patrulha comum via A*
      if (e.state === 'patrol' && e.def.waypoints.length > 0) {
        const target = e.def.waypoints[e.waypointIndex];
        const distToWp = distance2D(e, target);
        if (distToWp < 0.65) {
          e.waitTimer += dt;
          e.scanOffset += dt * 1.8;
          e.facingAngle += Math.sin(e.scanOffset) * dt * (e.def.scanAmplitude ?? 0.7);
          if (e.waitTimer >= (e.def.waypointWait ?? 0.65)) {
            e.waitTimer = 0;
            e.waypointIndex = (e.waypointIndex + 1) % e.def.waypoints.length;
            const nextWp = e.def.waypoints[e.waypointIndex];
            e.path = this.navGrid ? findPathAStar(this.navGrid, e, nextWp) : [nextWp];
          }
        } else {
          if (e.path.length === 0) {
            e.path = this.navGrid ? findPathAStar(this.navGrid, e, target) : [target];
          }
          this.followPath(e, e.def.patrolSpeed, dt, target);
        }
      }
    }
  }

  private isTouchingPlayer(e: EnemyRuntime): boolean {
    return e.def.contactRadius !== undefined && distance2D(e, this.playerPos) < e.def.contactRadius;
  }

  /** Assusta quem tem medo de sirene: foge e fica sem procurar a criança por alguns segundos. */
  private scareEnemies(seconds: number): number {
    let scared = 0;
    for (const e of this.enemies) {
      if (!e.def.scaredBySiren || !e.def.fleeTo) continue;
      scared += 1;
      e.state = 'flee';
      e.stateTimer = seconds;
      e.alertProgress = 0;
      e.investigateTarget = null;
      e.stuckTimer = 0;
      e.path = this.navGrid ? findPathAStar(this.navGrid, e, e.def.fleeTo) : [e.def.fleeTo];
    }
    return scared;
  }

  /**
   * Fugir (sirene), perseguir por pouco tempo e descansar (Lobo).
   * Retorna true quando o inimigo já foi atualizado neste quadro.
   */
  private updateSpecialState(e: EnemyRuntime, dt: number): boolean {
    if (e.state === 'flee' && e.def.fleeTo) {
      e.stateTimer -= dt;
      if (distance2D(e, e.def.fleeTo) > 0.8) {
        this.followPath(e, e.def.fleeSpeed ?? e.def.chaseSpeed, dt, e.def.fleeTo);
      }
      if (e.stateTimer <= 0) this.returnToPatrol(e);
      return true;
    }

    if (e.state === 'chase' && e.def.chaseSeconds) {
      if (this.isTouchingPlayer(e)) {
        this.triggerCaught();
        return true;
      }
      // Sem enxergar a criança, perde o rastro bem mais rápido
      const sees =
        distance2D(e, this.playerPos) <= e.def.visionRange &&
        hasLineOfSight(e, this.playerPos, this.level.obstacles, this.crouching);
      e.stateTimer -= dt * (sees ? 1 : 3);
      const goal = this.navGrid ? findNearestWalkable(this.navGrid, this.playerPos) : this.playerPos;
      e.path = this.navGrid ? findPathAStar(this.navGrid, e, goal) : [goal];
      this.followPath(e, e.def.chaseSpeed, dt, goal);
      if (e.stateTimer <= 0) {
        e.state = 'rest';
        e.stateTimer = 3;
        e.alertProgress = 0;
        this.bannerWordKey = 'lobo';
        this.bannerCustomText = 'Ufa! O LO-BO cansou e perdeu você de vista!';
        this.emit();
      }
      return true;
    }

    if (e.state === 'rest') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) this.returnToPatrol(e);
      return true;
    }
    return false;
  }

  private returnToPatrol(e: EnemyRuntime): void {
    e.state = 'patrol';
    e.investigateTarget = null;
    e.waitTimer = 0;
    e.stuckTimer = 0;
    e.alertProgress = 0;
    e.distractedByTreat = false;
    const wp = e.def.waypoints[e.waypointIndex] ?? { x: e.x, z: e.z };
    e.path = this.navGrid ? findPathAStar(this.navGrid, e, wp) : [wp];
  }

  private followPath(e: EnemyRuntime, speed: number, dt: number, finalGoal: Vec2): void {
    const node = e.path[0] ?? finalGoal;
    const dist = distance2D(e, node);
    if (dist < 0.45 && e.path.length > 0) {
      e.path.shift();
      return;
    }
    this.moveEnemyToward(e, node, speed, dt);

    const moved = distance2D(e, e.lastPos);
    if (moved < 0.08 * dt * 60 * 0.25) {
      e.stuckTimer += dt;
      if (e.stuckTimer > 0.95) {
        e.stuckTimer = 0;
        if (this.navGrid) {
          const newGoal = findNearestWalkable(this.navGrid, finalGoal);
          e.path = findPathAStar(this.navGrid, e, newGoal);
        }
        if (e.state === 'investigate' && distance2D(e, finalGoal) < 2.2) {
          e.path = [];
        } else if (e.state === 'patrol' && e.path.length === 0) {
          e.waypointIndex = (e.waypointIndex + 1) % e.def.waypoints.length;
        }
      }
    } else {
      e.stuckTimer = Math.max(0, e.stuckTimer - dt);
    }
    e.lastPos = { x: e.x, z: e.z };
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
      0.48,
      this.level.obstacles,
      this.level.bounds,
      false
    );
    e.x = resolved.x;
    e.z = resolved.z;
    e.facingAngle = lerpAngle(e.facingAngle, Math.atan2(dx, dz), dt * 7);
    e.walkCycle += dt * (speed * 3.8);
  }

  private triggerCaught(): void {
    this.screen = 'caught';
    this.caughtCount += 1;
    this.sceneManager.triggerShake(0.45);
    soundFX.playCaughtSpook();
    voicePlayer.playClip(`${this.level.id}_caught`, {
      audioEnabled: this.save.profile.audioEnabled,
      allowBrowserFallback: this.save.profile.browserVoiceFallback,
    });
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
    voicePlayer.playClip(`${this.level.id}_victory`, {
      audioEnabled: this.save.profile.audioEnabled,
      allowBrowserFallback: this.save.profile.browserVoiceFallback,
    });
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
      // ignorar
    }
  }
}
