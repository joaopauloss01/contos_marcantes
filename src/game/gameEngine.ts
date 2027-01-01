import { clampCameraPitch, normalizeAngle, screenInputToWorldMove } from '../core/cameraMath';
import {
  applyDifficultyToLevel,
  getDifficulty,
  isPositionLitByStreetLight,
  pickBestDifficulty,
} from '../core/difficulty';
import { computeFearLevel } from '../core/fear';
import { LEVELS } from '../core/levels';
import { PHASE_01_THIEVES } from '../core/levels/phase01_thieves';
import { getWord } from '../core/literacy';
import {
  pickNarratorCoachTip,
  RETRY_COACH_TIP,
  type CoachContext,
} from '../core/narratorCoach';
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
  DifficultyId,
  EnemyReach,
  EnemyRuntime,
  GameSnapshot,
  LevelDef,
  LevelId,
  PlayerProfile,
  PrologueStage,
  Rect2D,
  SaveState,
  SkillId,
  SoundWave,
  ThrowableKind,
  ThrownObject,
  Vec2,
} from '../core/types';
import { playMonsterSound } from '../render/monsterAudio';
import { SceneManager, type ParentAnimState } from '../render/sceneManager';
import { phaseSounds, playPhaseSound } from '../render/phaseSounds';
import { soundFX } from '../render/soundFX';
import { voicePlayer } from '../render/voicePlayer';
import { HAZARDS } from './hazards';
import { PhaseActions } from './phaseActions';

const STORAGE_KEY = 'contos_marcantes_save_v2';

const DEFAULT_SAVE: SaveState = {
  profile: {
    protagonistId: 'leo',
    playerName: '',
    backpackColor: 'yellow',
    readingLevel: 'syllables',
    difficulty: 'normal',
    audioEnabled: true,
    sfxEnabled: true,
    browserVoiceFallback: false,
  },
  unlockedDiaryPhases: [],
  completedPhases: [],
  bestDifficultyByPhase: {},
};

export type SnapshotListener = (snapshot: GameSnapshot, save: SaveState) => void;

export class GameEngine {
  private readonly sceneManager: SceneManager;
  private readonly listeners = new Set<SnapshotListener>();

  private save: SaveState;
  private storageWarning = false;
  private paused = false;
  private screen: 'title' | 'playing' | 'caught' | 'victory' = 'title';
  private baseLevel: LevelDef = PHASE_01_THIEVES;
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
  /** Abaixada dentro de uma caixa ou embaixo de um brinquedo: ninguém vê. */
  private hideoutId: string | null = null;
  private playerMoving = false;
  private idleTimer = 0;
  private stepSoundTimer = 0;
  private hazardSoundTimer = 0;
  private carAlarmCooldown = 0;
  private radioAlertCooldown = 0;
  private circledEnemies = new Set<string>();

  private collectedPickups = new Set<string>();
  private enemies: EnemyRuntime[] = [];
  private parents: ParentAnimState[] = [];
  private soundWaves: SoundWave[] = [];
  private nextWaveId = 1;
  private thrown: ThrownObject | null = null;
  private lastTreatLandPos: Vec2 | null = null;

  private prologueStage: PrologueStage = 'first_hide';
  private prologueTimer = 0;
  private prologueWarnWaveSent = false;
  private prologueSearchWaveSent = false;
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

  // Câmera orbital estilo Minecraft (yaw/pitch)
  private cameraYaw = 0;
  private targetCameraYaw = 0;
  private cameraPitch = 0;
  private targetCameraPitch = 0;
  private camTurnDir: -1 | 0 | 1 = 0;
  private hasRotatedCamera = false;
  private activeCamPointerId: number | null = null;
  private camDragStartX = 0;
  private camDragStartY = 0;
  private camDragLastX = 0;
  private camDragLastY = 0;
  private camDragged = false;

  // Medo, batimento cardíaco e vibração
  private fearLevel = 0;
  private beatPulse = 0;
  private heartbeatTimer = 0.6;
  private nearestEnemyDist = Infinity;
  private chasedNow = false;

  // Sons/falas ambientes dos monstros e guia da narradora
  private enemyAudioTimer = 2.8;
  private coachCooldown = 9.0;
  private usedCoachTips = new Set<string>();
  private heldItemDuration = 0;
  private recentDistractionTimer = 0;
  private lastLevelCaughtCount = 0;

  // Animação curta de bater / tapa na tela
  private hitAnimTimer = 0;
  private readonly hitAnimDuration = 0.28;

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
    affectEnemies: (mode, reach, from) => this.affectEnemies(mode, reach, from),
    activateProp: (id, seconds) => this.sceneManager.activateProp(id, seconds),
    moveObstacle: (id, to) => this.moveObstacle(id, to),
    openExit: () => this.openExit(),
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
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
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
    const prevProtagonist = this.save.profile.protagonistId;
    const prevBackpack = this.save.profile.backpackColor;
    this.save = {
      ...this.save,
      profile: { ...this.save.profile, ...partial },
    };
    soundFX.enabled = this.save.profile.sfxEnabled;
    this.persistSave();
    if (this.screen === 'title') {
      if (this.save.profile.protagonistId !== prevProtagonist) {
        this.sceneManager.replaceChildRig(
          this.save.profile.protagonistId,
          this.save.profile.backpackColor,
          this.playerPos,
          this.playerFacing
        );
      } else if (this.save.profile.backpackColor !== prevBackpack) {
        this.sceneManager.updateChildBackpack(this.save.profile.backpackColor);
      }
    }
    this.emit();
  }

  public retrySave(): boolean {
    const ok = this.persistSave();
    this.emit();
    return ok;
  }

  public setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      this.clearLiveInputs();
      this.aimingThrow = false;
      soundFX.stopVibration();
    }
    this.emit();
  }

  private clearLiveInputs(): void {
    this.keys.clear();
    this.virtualInput = { x: 0, z: 0 };
    this.virtualRunActive = false;
    this.camTurnDir = 0;
    this.activeCamPointerId = null;
    this.camDragged = false;
  }

  public rotateCameraBy(deltaYaw: number, deltaPitch = 0): void {
    if (this.screen !== 'playing' || this.paused) return;
    if (this.isPrologueCutscene()) return;
    this.targetCameraYaw = normalizeAngle(this.targetCameraYaw + deltaYaw);
    if (deltaPitch !== 0) {
      this.targetCameraPitch = clampCameraPitch(this.targetCameraPitch + deltaPitch);
    }
    if (Math.abs(deltaYaw) > 0.001 || Math.abs(deltaPitch) > 0.001) {
      this.hasRotatedCamera = true;
    }
  }

  public setCameraTurnDir(dir: -1 | 0 | 1): void {
    if (this.paused || this.screen !== 'playing') {
      this.camTurnDir = 0;
      return;
    }
    this.camTurnDir = dir;
    if (dir !== 0) this.hasRotatedCamera = true;
  }

  public resetCamera(): void {
    if (this.screen !== 'playing' || this.paused) return;
    this.targetCameraYaw = 0;
    this.targetCameraPitch = 0;
    soundFX.playClick();
    this.emit();
  }

  private isPrologueCutscene(): boolean {
    return (
      this.level.id === 'prologue' &&
      (this.prologueStage === 'parents_warn' ||
        this.prologueStage === 'parents_leaving' ||
        this.prologueStage === 'beacon_pan')
    );
  }

  public requestNarratorHint(): void {
    if (this.screen !== 'playing' || this.paused) return;
    soundFX.unlock();
    if (this.level.id === 'prologue') {
      this.bannerWordKey = this.prologueStage === 'go_exit' ? 'policia' : 'aqui';
      if (this.prologueStage === 'first_hide') {
        this.bannerCustomText = this.level.hintText;
        voicePlayer.playClip('prologue_stay_close', {
          audioEnabled: true,
          allowBrowserFallback: true,
          fallbackText: this.level.introSpeech,
        });
      } else if (this.prologueStage === 'second_hide') {
        voicePlayer.playClip('prologue_warn', {
          audioEnabled: true,
          allowBrowserFallback: true,
          fallbackText: this.bannerCustomText ?? this.level.hintText,
        });
      } else {
        voicePlayer.playClip('prologue_beacon', {
          audioEnabled: true,
          allowBrowserFallback: true,
          fallbackText: 'Siga a luz azul girando da Delegacia de Polícia!',
        });
      }
      this.emit();
      return;
    }
    const tip = pickNarratorCoachTip({ ...this.buildCoachContext(), manualRequest: true });
    if (!tip) return;
    this.bannerWordKey = tip.wordKey;
    this.bannerCustomText = tip.text;
    this.usedCoachTips.add(tip.clipId);
    this.coachCooldown = 14.0;
    voicePlayer.playClip(tip.clipId, {
      audioEnabled: true,
      allowBrowserFallback: true,
      fallbackText: tip.text,
    });
    this.emit();
  }

  private hasSkill(skill: SkillId): boolean {
    return this.level.activeSkills.includes(skill);
  }

  public startLevel(levelId: LevelId): void {
    const isRetryAfterCatch = this.screen === 'caught' && this.level.id === levelId && levelId !== 'prologue';
    soundFX.unlock();
    soundFX.playClick();
    voicePlayer.stop();
    soundFX.stopVibration();
    this.paused = false;
    this.clearLiveInputs();
    this.screen = 'playing';
    this.loadLevelInternal(LEVELS[levelId], false);
    this.emit();
    if (this.level.enemies.some((e) => e.kind === 'wolf')) phaseSounds.playHowl();
    if (isRetryAfterCatch) {
      this.lastLevelCaughtCount += 1;
      this.bannerWordKey = RETRY_COACH_TIP.wordKey;
      this.bannerCustomText = RETRY_COACH_TIP.text;
      voicePlayer.playClip(RETRY_COACH_TIP.clipId, {
        audioEnabled: this.save.profile.audioEnabled,
        allowBrowserFallback: this.save.profile.browserVoiceFallback,
        fallbackText: RETRY_COACH_TIP.text,
      });
      this.emit();
      return;
    }
    this.lastLevelCaughtCount = 0;
    const introClipId = levelId === 'prologue' ? 'prologue_stay_close' : `${levelId}_intro`;
    voicePlayer.playClip(introClipId, {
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
    soundFX.stopVibration();
    this.paused = false;
    this.screen = 'title';
    this.aimingThrow = false;
    this.clearLiveInputs();
    this.loadLevelInternal(PHASE_01_THIEVES, true);
    this.emit();
  }

  public toggleAudio(): void {
    const next = !this.save.profile.audioEnabled;
    this.updateProfile({ audioEnabled: next, sfxEnabled: next });
    if (!next) {
      voicePlayer.stop();
      soundFX.stopVibration();
    } else {
      soundFX.playClick();
    }
  }

  public applyGraphicsMode(): void {
    this.sceneManager.applyGraphicsMode();
    this.loadLevelInternal(this.baseLevel, this.screen === 'title');
    this.emit();
  }

  public setDifficulty(difficulty: DifficultyId): void {
    if (difficulty === this.save.profile.difficulty) return;
    this.save = {
      ...this.save,
      profile: { ...this.save.profile, difficulty },
    };
    this.persistSave();
    this.loadLevelInternal(this.baseLevel, this.screen === 'title');
    this.emit();
  }

  public toggleCrouch(): void {
    if (this.screen !== 'playing' || this.paused || !this.hasSkill('crouch')) return;
    if (
      this.level.id === 'prologue' &&
      (this.prologueStage === 'parents_warn' ||
        this.prologueStage === 'parents_leaving' ||
        this.prologueStage === 'beacon_pan')
    ) {
      return;
    }
    soundFX.unlock();
    this.crouching = !this.crouching;
    if (this.crouching) this.virtualRunActive = false;
    soundFX.playCrouch(this.crouching);
    if (
      this.crouching &&
      this.level.id === 'prologue' &&
      (this.prologueStage === 'first_hide' || this.prologueStage === 'second_hide')
    ) {
      this.checkPrologueHideTrigger();
    }
    if (
      this.crouching &&
      this.level.id !== 'prologue' &&
      isActuallyShieldedFromEnemies(this.playerPos, true, this.enemies, this.level.obstacles)
    ) {
      this.bannerWordKey = 'escondido';
      this.bannerCustomText = undefined;
    }
    this.emit();
  }

  public toggleSneak(): void {
    if (this.screen !== 'playing' || this.paused || !this.hasSkill('sneak')) return;
    soundFX.unlock();
    this.sneaking = !this.sneaking;
    if (this.sneaking) this.virtualRunActive = false;
    soundFX.playClick();
    this.emit();
  }

  public toggleVirtualRun(): void {
    if (this.screen !== 'playing' || this.paused || !this.hasSkill('run')) return;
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
    if (this.paused) {
      this.virtualInput = { x: 0, z: 0 };
      return;
    }
    this.virtualInput = { x, z };
  }

  public triggerJump(): void {
    if (this.screen !== 'playing' || this.paused || this.jumpTimer > 0 || !this.hasSkill('jump')) return;
    soundFX.unlock();
    this.jumpTimer = this.jumpDuration;
    this.crouching = false;
    soundFX.playJump();
    this.emit();
  }

  /** ASSOBIAR, IMITAR e BATER (ver phaseActions.ts). */
  public useSkill(skill: SkillId): void {
    if (this.screen !== 'playing' || this.paused || !this.hasSkill(skill)) return;
    soundFX.unlock();
    if (skill === 'hit') {
      this.triggerHitAction();
      return;
    }
    this.phaseActions.use(skill);
  }

  private triggerHitAction(tapWorldPos?: Vec2, silentMiss = false): void {
    this.hitAnimTimer = this.hitAnimDuration;
    soundFX.playTapHit();
    soundFX.vibratePattern(24);
    const hitObject = this.phaseActions.use('hit', tapWorldPos, silentMiss);
    if (!hitObject) {
      const fxPos = {
        x: this.playerPos.x + Math.sin(this.playerFacing) * 0.9,
        z: this.playerPos.z + Math.cos(this.playerFacing) * 0.9,
      };
      this.spawnSoundWave(fxPos.x, fxPos.z, 1.85, '#fbbf24', 'player', 'PAF!');
    }
    this.emit();
  }

  private buildCoachContext(): CoachContext {
    return {
      levelId: this.level.id,
      isPrologue: this.level.id === 'prologue',
      elapsedTime: this.elapsedTime,
      idleTimer: this.idleTimer,
      fearLevel: this.fearLevel,
      chased: this.chasedNow,
      hiddenInCover: this.hiddenInCover,
      inHideout: this.hideoutId !== null,
      nearestEnemyDist: this.nearestEnemyDist,
      heldItem: this.heldItem,
      heldItemDuration: this.heldItemDuration,
      exitOpen: this.exitOpen,
      hasNearHitTarget: this.phaseActions.hasNearHitTarget(this.playerPos),
      hasHitSkill: this.hasSkill('hit'),
      hasRotatedCamera: this.hasRotatedCamera,
      caughtCount: this.lastLevelCaughtCount,
      recentDistraction: this.recentDistractionTimer > 0,
      usedTipIds: this.usedCoachTips,
    };
  }

  public triggerThrowButton(): void {
    if (this.screen !== 'playing' || this.paused || !this.hasSkill('throw')) return;
    soundFX.unlock();
    if (!this.heldItem) {
      const hasCans = this.level.interactables.some((i) => i.kind === 'can');
      const hintWord = this.level.id === 'phase02' ? 'osso' : hasCans ? 'lata' : 'pedra';
      this.bannerWordKey = hintWord;
      this.bannerCustomText =
        this.level.id === 'phase02'
          ? 'Procure um OS-SO ou GRA-VE-TO brilhante!'
          : hasCans
            ? 'Procure uma LA-TA brilhante!'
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
        this.heldItem === 'stone' || this.heldItem === 'can'
          ? 'Toque no chão (perto da lixeira faz mais barulho!)'
          : 'Toque longe da saída ou em JO-GAR de novo!';
      this.emit();
    }
  }

  /** Fala do Epílogo (mesmas regras de áudio das fases). */
  public playStoryClip(clipId: string, fallbackText: string): void {
    voicePlayer.playClip(clipId, {
      audioEnabled: this.save.profile.audioEnabled,
      allowBrowserFallback: this.save.profile.browserVoiceFallback,
      fallbackText,
    });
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
      difficulty: this.save.profile.difficulty,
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
      fearLevel: this.fearLevel,
      heartbeatPulse: this.beatPulse,
      cameraYaw: this.cameraYaw,
      storageWarning: this.storageWarning,
    };
  }

  private loadLevelInternal(rawLevel: LevelDef, isTitlePreview: boolean): void {
    this.baseLevel = rawLevel;
    const scaled = applyDifficultyToLevel(rawLevel, this.save.profile.difficulty);
    // Cópia rasa: empurrar o carrinho troca um obstáculo sem mexer nos dados da fase
    this.level = { ...scaled, obstacles: [...scaled.obstacles] };
    this.navGrid = buildNavGrid(this.level.bounds, this.level.obstacles, 1.0, 0.52);
    this.sceneManager.loadLevel(
      this.level,
      this.save.profile.protagonistId,
      this.save.profile.backpackColor
    );
    this.resetEntities();
    if (!isTitlePreview) {
      this.bannerWordKey = this.level.introBannerWordKey;
      this.bannerCustomText = undefined;
    }
  }

  private resetEntities(): void {
    this.paused = false;
    this.clearLiveInputs();
    this.playerPos = { ...this.level.spawn };
    this.playerFacing = this.level.spawnFacing;
    this.playerWalkCycle = 0;
    this.stamina = 100;
    this.crouching = false;
    this.sneaking = false;
    this.jumpTimer = 0;
    this.heldItem = null;
    this.aimingThrow = false;
    this.hiddenInCover = false;
    this.hideoutId = null;
    this.playerMoving = false;
    this.idleTimer = 0;
    this.phaseActions.reset();
    this.hazardSoundTimer = 0;
    this.carAlarmCooldown = 0;
    this.radioAlertCooldown = 0;
    this.circledEnemies.clear();
    this.collectedPickups.clear();
    this.soundWaves = [];
    this.thrown = null;
    this.lastTreatLandPos = null;
    this.elapsedTime = 0;
    this.stonesThrown = 0;
    this.prologueStage = 'first_hide';
    this.prologueTimer = 0;
    this.prologueWarnWaveSent = false;
    this.prologueSearchWaveSent = false;
    this.exitOpen = this.level.exitZone.initiallyOpen;
    this.cameraYaw = 0;
    this.targetCameraYaw = 0;
    this.cameraPitch = 0;
    this.targetCameraPitch = 0;
    this.camTurnDir = 0;
    this.fearLevel = 0;
    this.beatPulse = 0;
    this.heartbeatTimer = 0.6;
    this.nearestEnemyDist = Infinity;
    this.chasedNow = false;
    this.enemyAudioTimer = 2.8;
    this.coachCooldown = 9.0;
    this.usedCoachTips.clear();
    this.heldItemDuration = 0;
    this.recentDistractionTimer = 0;
    this.hitAnimTimer = 0;
    if (this.level.id === 'prologue') {
      this.sceneManager.setActiveHideSpot('hide-bush-1');
    }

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
        listening: false,
        listenTimer: 0,
        stateTimer: 0,
      };
    });
  }

  private bindInputs(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    const dom = this.sceneManager.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('contextmenu', (ev) => ev.preventDefault());

    dom.addEventListener('pointerdown', (ev) => {
      if (this.screen !== 'playing' || this.paused) return;
      if (ev.target !== dom) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0 && ev.button !== 2) return;
      soundFX.unlock();
      if (this.activeCamPointerId !== null) return;
      this.activeCamPointerId = ev.pointerId;
      this.camDragStartX = ev.clientX;
      this.camDragStartY = ev.clientY;
      this.camDragLastX = ev.clientX;
      this.camDragLastY = ev.clientY;
      this.camDragged = false;
      try {
        dom.setPointerCapture(ev.pointerId);
      } catch {
        // fallback gracioso
      }
    });

    dom.addEventListener('pointermove', (ev) => {
      if (this.screen !== 'playing' || this.paused) return;
      if (ev.pointerId === this.activeCamPointerId) {
        if (!this.camDragged && Math.hypot(ev.clientX - this.camDragStartX, ev.clientY - this.camDragStartY) >= 10) {
          this.camDragged = true;
        }
        if (this.camDragged) {
          const dx = ev.clientX - this.camDragLastX;
          const dy = ev.clientY - this.camDragLastY;
          this.rotateCameraBy(-dx * 0.0085, dy * 0.0045);
        }
        this.camDragLastX = ev.clientX;
        this.camDragLastY = ev.clientY;
      }
      if (this.heldItem && ev.pointerType === 'mouse') {
        this.mouseGroundTarget = this.sceneManager.screenToGround(ev.clientX, ev.clientY);
      }
    });

    const endCanvasPointer = (ev: PointerEvent, isCancel: boolean) => {
      if (ev.pointerId !== this.activeCamPointerId) return;
      const wasDragged = this.camDragged;
      this.activeCamPointerId = null;
      this.camDragged = false;
      try {
        dom.releasePointerCapture(ev.pointerId);
      } catch {
        // ignorar
      }
      if (!isCancel && !wasDragged && this.screen === 'playing' && !this.paused && !this.isPrologueCutscene()) {
        if (ev.pointerType !== 'mouse' || ev.button === 0) {
          this.handleCanvasTap(ev.clientX, ev.clientY);
        }
      }
    };

    dom.addEventListener('pointerup', (ev) => endCanvasPointer(ev, false));
    dom.addEventListener('pointercancel', (ev) => endCanvasPointer(ev, true));
  }

  private handleCanvasTap(clientX: number, clientY: number): void {
    const tapWorld = this.sceneManager.screenToGround(clientX, clientY);
    if (this.hasSkill('hit') && tapWorld && this.phaseActions.findHitTargetAt(this.playerPos, tapWorld)) {
      this.triggerHitAction(tapWorld);
      return;
    }
    if (this.heldItem && this.hasSkill('throw') && tapWorld) {
      this.throwItemTo(this.clampThrowTarget(tapWorld));
      return;
    }
    if (this.hasSkill('hit')) {
      this.triggerHitAction(tapWorld ?? undefined, true);
    }
  }

  private onWindowBlur = (): void => {
    this.clearLiveInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.visibilityState === 'hidden') {
      this.clearLiveInputs();
    }
  };

  private isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  private onKeyDown = (ev: KeyboardEvent): void => {
    if (this.screen !== 'playing' || this.paused || this.isEditableTarget(ev.target)) return;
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

    if (code === 'KeyC' || code === 'ControlLeft' || code === 'ControlRight') {
      this.toggleCrouch();
    } else if (code === 'KeyQ') {
      this.toggleSneak();
    } else if (code === 'Space') {
      this.triggerJump();
    } else if (code === 'KeyE' || code === 'KeyF') {
      if (!this.hasSkill('throw')) return;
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
    } else if (code === 'KeyJ' || code === 'BracketLeft') {
      this.rotateCameraBy(0.45);
    } else if (code === 'KeyL' || code === 'BracketRight') {
      this.rotateCameraBy(-0.45);
    } else if (code === 'KeyK') {
      this.resetCamera();
    } else if (code === 'KeyR') {
      this.restartLevel();
    } else if (code === 'Escape' && this.aimingThrow) {
      this.aimingThrow = false;
      this.emit();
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
      kind === 'stone' || kind === 'can'
        ? this.level.throwText ?? 'Olhe os ladrões indo checar o barulho!'
        : 'Olhe o cachorro correndo buscar!';
    this.emit();
  }

  private isRunningNow(): boolean {
    if (!this.hasSkill('run')) return false;
    const shiftHeld =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualRunActive;
    return shiftHeld && !this.crouching && !this.sneaking && this.stamina > 8;
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    if (this.screen === 'playing' && !this.paused) {
      this.time += dt;
      if (this.camTurnDir !== 0 && !this.isPrologueCutscene()) {
        this.targetCameraYaw = normalizeAngle(this.targetCameraYaw + this.camTurnDir * dt * 2.1);
      }
      const yawDiff = normalizeAngle(this.targetCameraYaw - this.cameraYaw);
      this.cameraYaw = normalizeAngle(this.cameraYaw + yawDiff * Math.min(1, dt * 11));
      this.cameraPitch += (this.targetCameraPitch - this.cameraPitch) * Math.min(1, dt * 11);
      this.updatePlaying(dt);
    } else if (this.screen === 'title') {
      this.time += dt;
      this.updateEnemies(dt, false);
    }

    const jumpY =
      this.jumpTimer > 0
        ? Math.sin((this.jumpTimer / this.jumpDuration) * Math.PI) * 1.35
        : 0;
    const hitSwing =
      this.hitAnimTimer > 0
        ? 1 - this.hitAnimTimer / this.hitAnimDuration
        : 0;

    let aimPreview: { from: Vec2; to: Vec2 } | null = null;
    if (this.screen === 'playing' && !this.paused && this.heldItem && this.aimingThrow) {
      const target = this.mouseGroundTarget
        ? this.clampThrowTarget(this.mouseGroundTarget)
        : this.getDefaultThrowTarget();
      aimPreview = { from: this.playerPos, to: target };
    }

    let showGuideArrowTo: Vec2 | null = null;
    if (this.screen === 'playing' && this.idleTimer > 6.0) {
      if (this.level.id === 'prologue' && this.prologueStage === 'first_hide') {
        const s1 = this.level.interactables.find((i) => i.id === 'hide-bush-1');
        showGuideArrowTo = s1 ? { x: s1.x, z: s1.z } : { x: 5.0, z: -0.3 };
      } else if (this.level.id === 'prologue' && this.prologueStage === 'second_hide') {
        const s2 = this.level.interactables.find((i) => i.id === 'hide-bush-2');
        showGuideArrowTo = s2 ? { x: s2.x, z: s2.z } : { x: -4.6, z: -6.1 };
      } else if (!this.exitOpen && this.level.exitNeeds) {
        const next = this.level.interactables.find((i) => this.level.exitNeeds?.includes(i.id) && !this.phaseActions.isDone(i.id));
        if (next) showGuideArrowTo = { x: next.x, z: next.z };
      } else if (this.exitOpen) {
        showGuideArrowTo = { x: this.level.exitZone.x, z: this.level.exitZone.z };
      }
    }

    let cameraOverride: { pos: Vec2; y: number; lookAt: Vec2 } | null = null;
    if (this.level.id === 'prologue' && this.prologueStage === 'parents_warn') {
      cameraOverride = {
        pos: { x: 2.6, z: 7.4 },
        y: 10.6,
        lookAt: { x: 3.2, z: 0.4 },
      };
    } else if (this.level.id === 'prologue' && this.prologueStage === 'parents_leaving') {
      cameraOverride = {
        pos: { x: 0, z: 14.5 },
        y: 12.2,
        lookAt: { x: 0, z: 2.5 },
      };
    } else if (this.level.id === 'prologue' && this.prologueStage === 'beacon_pan') {
      cameraOverride = {
        pos: { x: 0, z: -2.0 },
        y: 10.6,
        lookAt: { x: 0, z: -26.0 },
      };
    }

    this.sceneManager.update({
      dt: this.paused ? 0 : dt,
      time: this.time,
      screen: this.screen,
      level: this.level,
      playerPos: this.playerPos,
      playerFacing: this.playerFacing,
      playerPose: {
        moving: this.paused ? false : this.isMovingInput(),
        running: this.paused ? false : this.isRunningNow() && this.isMovingInput(),
        sneaking: this.sneaking,
        crouching: this.crouching,
        jumpY,
        heldItem: this.heldItem,
        walkCycle: this.playerWalkCycle,
        hitSwing,
      },
      parents: this.parents,
      enemies: this.enemies,
      soundWaves: this.soundWaves,
      thrown: this.thrown,
      aimPreview,
      showGuideArrowTo,
      cameraOverride,
      cameraYaw: this.cameraYaw,
      cameraPitch: this.cameraPitch,
    });

    this.hudThrottle += dt;
    if (this.screen === 'playing' && !this.paused && this.hudThrottle >= 0.08) {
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
    if (len < 0.001) return { x: 0, z: 0 };
    return screenInputToWorldMove(x, z, this.cameraYaw);
  }

  private updatePlaying(dt: number): void {
    this.elapsedTime += dt;
    const crawling = this.crouching || this.isUnderCrawlable();

    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
    }

    const inCutscene =
      this.level.id === 'prologue' &&
      (this.prologueStage === 'parents_warn' ||
        this.prologueStage === 'parents_leaving' ||
        this.prologueStage === 'beacon_pan');
    const moveVec = inCutscene ? { x: 0, z: 0 } : this.readMoveVector();
    const moving = Math.hypot(moveVec.x, moveVec.z) > 0.05;
    const running = moving && this.isRunningNow();

    const diffCfg = getDifficulty(this.save.profile.difficulty);
    if (this.carAlarmCooldown > 0) this.carAlarmCooldown -= dt;
    if (this.radioAlertCooldown > 0) this.radioAlertCooldown -= dt;

    if (running) {
      this.stamina = Math.max(0, this.stamina - dt * 28 * diffCfg.staminaDrainMult);
      if (this.stamina <= 5) this.virtualRunActive = false;
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 22);
    }

    this.playerMoving = moving;

    if (moving) {
      this.idleTimer = 0;
      let speed = 4.2;
      if (this.crouching) speed = 2.6;
      else if (this.sneaking) speed = 2.25;
      else if (running) speed = 6.4;
      if (this.jumpTimer <= 0 && this.isOnSlime()) speed *= 0.45;

      const candidate = {
        x: this.playerPos.x + moveVec.x * speed * dt,
        z: this.playerPos.z + moveVec.z * speed * dt,
      };
      this.playerPos = resolveCircleRectCollisions(
        candidate,
        0.42,
        this.level.obstacles,
        this.level.bounds,
        this.jumpTimer > 0.05,
        crawling
      );
      const targetAngle = Math.atan2(moveVec.x, moveVec.z);
      this.playerFacing = lerpAngle(this.playerFacing, targetAngle, dt * 12);
      this.playerWalkCycle += dt * (running ? 14 : this.crouching || this.sneaking ? 6 : 9.5);

      // Obstáculo inteligente (Desafiador/Mestre): correr colado em carro/van dispara o alarme!
      if (running && !this.sneaking && !this.crouching && diffCfg.carAlarmRadius > 0 && this.carAlarmCooldown <= 0) {
        const nearCar = this.level.obstacles.find(
          (o) => (o.kind === 'car' || o.kind === 'van') && distance2D(this.playerPos, o) <= Math.max(o.w, o.d) * 0.5 + 1.15
        );
        if (nearCar) {
          this.carAlarmCooldown = 7.5;
          playPhaseSound('alarm');
          this.sceneManager.triggerShake(0.22);
          this.bannerWordKey = 'alarme';
          this.bannerCustomText = 'BI-BI! Correr perto do carro disparou o A-LAR-ME! Passe em SI-LÊN-CIO!';
          this.spawnSoundWave(nearCar.x, nearCar.z, diffCfg.carAlarmRadius, '#f87171', 'hazard', 'BI-BI!');
          this.emit();
        }
      }

      this.stepSoundTimer -= dt;
      if (this.stepSoundTimer <= 0 && this.jumpTimer <= 0) {
        if (running) {
          this.stepSoundTimer = 0.28;
          soundFX.playStep(true);
          this.spawnSoundWave(
            this.playerPos.x,
            this.playerPos.z,
            9.5 * diffCfg.stepNoiseMult,
            '#f59e0b',
            'player'
          );
        } else if (!this.sneaking && !this.crouching) {
          this.stepSoundTimer = 0.48;
          soundFX.playStep(false);
          // Na fase do cachorro, passos normais perto dele já fazem barulho audível!
          const baseStepRadius = this.level.id === 'phase02' ? 5.8 : 2.4;
          this.spawnSoundWave(
            this.playerPos.x,
            this.playerPos.z,
            baseStepRadius * diffCfg.stepNoiseMult,
            '#94a3b8',
            'player'
          );
        } else {
          this.stepSoundTimer = 0.5;
        }
      }

      // Armadilhas do chão (ver hazards.ts): o pulo evita todas, o SI-LÊN-CIO evita algumas
      if (this.hazardSoundTimer > 0) this.hazardSoundTimer -= dt;
      if (this.level.hazards && this.jumpTimer <= 0 && this.hazardSoundTimer <= 0) {
        for (const h of this.level.hazards) {
          if (distance2D(this.playerPos, h) > h.radius) continue;
          const info = HAZARDS[h.kind];
          if (this.sneaking && info.quietWhenSneaking) continue;
          this.hazardSoundTimer = info.repeatSeconds;
          info.play();
          this.bannerWordKey = info.wordKey;
          this.bannerCustomText = info.text;
          if (info.noisy) {
            this.spawnSoundWave(this.playerPos.x, this.playerPos.z, h.noiseRadius, info.color, 'hazard', info.label);
          }
          this.emit();
          break;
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
        false,
        crawling
      );
    }

    this.updateHideout();
    const inParentsWarn = this.level.id === 'prologue' && this.prologueStage === 'parents_warn';
    this.hiddenInCover = inParentsWarn
      ? false
      : this.hideoutId !== null || isActuallyShieldedFromEnemies(
          this.playerPos,
          this.crouching,
          this.enemies,
          this.level.obstacles
        );

    // Coleta automática de itens arremessáveis (pedra, osso, graveto)
    if (!this.heldItem) {
      for (const item of this.level.interactables) {
        if (
          (item.kind !== 'stone' && item.kind !== 'bone' && item.kind !== 'stick' && item.kind !== 'can') ||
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
          } else if (item.kind === 'can') {
            this.bannerCustomText = 'Você pegou uma LA-TA! Toque no chão para jogar!';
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
        } else if (!this.phaseActions.stoneLanded({ x: hitX, z: hitZ })) {
          let nearMetal = false;
          for (const obs of this.level.obstacles) {
            if (!obs.metalNoise) continue;
            if (distance2D({ x: hitX, z: hitZ }, obs) <= Math.max(obs.w, obs.d) * 0.5 + 2.5) {
              nearMetal = true;
              break;
            }
          }
          const waveRadius = nearMetal ? diffCfg.metalNoiseRadius : 16.0;
          const label = nearMetal ? 'BLAM!' : 'TLEC!';
          soundFX.playStoneBounce();
          this.bannerWordKey = 'jogar';
          this.bannerCustomText = this.level.throwLandText ?? (nearMetal
            ? 'BLAM! Bateu no metal! Os ladrões ouviram bem longe!'
            : 'TLEC! Os ladrões estão indo investigar!');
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

    if (this.hitAnimTimer > 0) this.hitAnimTimer = Math.max(0, this.hitAnimTimer - dt);
    if (this.recentDistractionTimer > 0) this.recentDistractionTimer = Math.max(0, this.recentDistractionTimer - dt);
    if (this.heldItem) this.heldItemDuration += dt;
    else this.heldItemDuration = 0;

    // Medo, batimento cardíaco e vibração tátil no celular
    const isNightPrologue =
      this.level.id === 'prologue' &&
      (this.prologueStage === 'parents_leaving' ||
        this.prologueStage === 'beacon_pan' ||
        this.prologueStage === 'go_exit');
    const fear = computeFearLevel(
      this.playerPos,
      this.enemies.map((e) => ({
        x: e.x,
        z: e.z,
        state: e.state,
        alertProgress: e.alertProgress,
        visionRange: e.def.visionRange,
        hearingRadius: e.def.hearingRadius,
        listening: e.listening,
        distractedByTreat: e.distractedByTreat,
      })),
      {
        hiddenInCover: this.hiddenInCover,
        inHideout: this.hideoutId !== null,
        isNightPrologue,
      }
    );
    this.nearestEnemyDist = fear.nearestEnemyDist;
    this.chasedNow = fear.chased;
    const fearRate = fear.fearLevel > this.fearLevel ? 2.8 : 1.1;
    this.fearLevel += (fear.fearLevel - this.fearLevel) * Math.min(1, dt * fearRate);
    this.beatPulse = Math.max(0, this.beatPulse - dt * 4.2);

    this.heartbeatTimer -= dt;
    if (this.heartbeatTimer <= 0 && this.fearLevel >= 0.16) {
      const bpm = Math.round(62 + this.fearLevel * 94);
      this.heartbeatTimer = 60 / bpm;
      this.beatPulse = 1;
      soundFX.playHeartbeat(this.fearLevel);
      if (this.fearLevel >= 0.35) {
        const strong = Math.round(18 + this.fearLevel * 38);
        const soft = Math.round(10 + this.fearLevel * 22);
        soundFX.vibratePattern([strong, 95, soft]);
      }
    }

    // Guia e incentivo automático da narradora
    this.coachCooldown -= dt;
    if (this.coachCooldown <= 0 && !voicePlayer.isPlaying() && !inCutscene) {
      const tip = pickNarratorCoachTip(this.buildCoachContext());
      if (tip) {
        this.bannerWordKey = tip.wordKey;
        this.bannerCustomText = tip.text;
        if (tip.oncePerPhase) this.usedCoachTips.add(tip.clipId);
        this.coachCooldown = 15.0;
        voicePlayer.playClipIfIdle(tip.clipId, {
          audioEnabled: this.save.profile.audioEnabled,
          allowBrowserFallback: this.save.profile.browserVoiceFallback,
          fallbackText: tip.text,
        });
        this.emit();
      } else {
        this.coachCooldown = 1.5;
      }
    }

    if (!this.exitOpen && this.level.exitClosedText && isPointInRect(this.playerPos, this.level.exitZone)) {
      this.bannerWordKey = this.level.exitZone.labelWordKey;
      this.bannerCustomText = this.level.exitClosedText;
    }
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
    if (this.prologueStage === 'first_hide') {
      for (const p of this.parents) {
        p.moving = false;
        const lookAngle = Math.atan2(this.playerPos.x - p.x, this.playerPos.z - p.z);
        p.facingAngle = lerpAngle(p.facingAngle, lookAngle, dt * 4);
      }
      this.checkPrologueHideTrigger();
      return;
    }

    if (this.prologueStage === 'second_hide') {
      for (const p of this.parents) {
        const tx = p.id === 'mom' ? -1.1 : 1.1;
        const tz = 4.8;
        const dx = tx - p.x;
        const dz = tz - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.12) {
          const step = Math.min(dist, dt * 1.9);
          p.x += (dx / dist) * step;
          p.z += (dz / dist) * step;
          p.moving = true;
          p.facingAngle = lerpAngle(p.facingAngle, Math.atan2(dx, dz), dt * 6);
          p.walkCycle += dt * 6.5;
        } else {
          p.moving = false;
          p.facingAngle = lerpAngle(p.facingAngle, 0, dt * 5);
        }
      }
      this.checkPrologueHideTrigger();
      return;
    }

    this.prologueTimer += dt;

    if (this.prologueStage === 'parents_warn') {
      for (const p of this.parents) {
        const tx = p.id === 'mom' ? 2.0 : 2.4;
        const tz = p.id === 'mom' ? 0.4 : 1.8;
        const dx = tx - p.x;
        const dz = tz - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.15) {
          const step = Math.min(dist, dt * 3.2);
          p.x += (dx / dist) * step;
          p.z += (dz / dist) * step;
          p.moving = true;
          p.facingAngle = lerpAngle(p.facingAngle, Math.atan2(dx, dz), dt * 7);
          p.walkCycle += dt * 8.5;
        } else {
          p.moving = false;
          const lookAngle = Math.atan2(this.playerPos.x - p.x, this.playerPos.z - p.z);
          p.facingAngle = lerpAngle(p.facingAngle, lookAngle, dt * 7);
        }
      }

      if (this.prologueTimer >= 0.45 && !this.prologueWarnWaveSent) {
        this.prologueWarnWaveSent = true;
        this.spawnSoundWave(2.2, 1.0, 4.2, '#fbbf24', 'enemy', 'NÃO!');
      }

      if (this.prologueTimer >= 3.4) {
        this.prologueStage = 'second_hide';
        this.prologueTimer = 0;
        this.crouching = false;
        this.sceneManager.setActiveHideSpot('hide-bush-2');
        this.bannerWordKey = 'arbusto';
        this.bannerCustomText =
          'Os pais estão seguindo em frente... Desobedeça de novo e esconda-se ATRÁS dos arbustos à esquerda (C)!';
        this.emit();
      }
      return;
    }

    if (this.prologueStage === 'parents_leaving') {
      if (this.prologueTimer < 1.5) {
        for (const p of this.parents) {
          p.moving = false;
          p.facingAngle = Math.PI + Math.sin(this.prologueTimer * 4.5 + (p.id === 'mom' ? 0 : 1.5)) * 0.9;
        }
        if (this.prologueTimer >= 0.5 && !this.prologueSearchWaveSent) {
          this.prologueSearchWaveSent = true;
          this.spawnSoundWave(0, 4.4, 5.0, '#38bdf8', 'enemy', 'CADÊ?');
        }
      } else {
        for (const p of this.parents) {
          if (p.z < 13.5) {
            p.moving = true;
            p.facingAngle = lerpAngle(p.facingAngle, 0, dt * 6);
            p.z += dt * 4.0;
            p.walkCycle += dt * 10.0;
          } else {
            p.moving = false;
            p.visible = false;
          }
        }
      }

      if (this.prologueTimer >= 4.6) {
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
    if (!this.crouching) return;
    if (this.prologueStage === 'first_hide') {
      const spot1 = this.level.interactables.find((i) => i.id === 'hide-bush-1');
      if (!spot1 || distance2D(this.playerPos, spot1) >= 1.85) return;
      this.prologueStage = 'parents_warn';
      this.prologueTimer = 0;
      this.prologueWarnWaveSent = false;
      this.sceneManager.setActiveHideSpot(null);
      soundFX.playAlertQuestion();
      this.bannerWordKey = 'pare';
      this.bannerCustomText = 'NÃO! Nada de esconde-esconde! Venha logo e fique atrás de mim!';
      voicePlayer.playClip('prologue_warn', {
        audioEnabled: this.save.profile.audioEnabled,
        allowBrowserFallback: this.save.profile.browserVoiceFallback,
        fallbackText: 'Ei! Eu falei nada de esconde-esconde! Venha logo e fique bem atrás de mim!',
      });
      this.emit();
    } else if (this.prologueStage === 'second_hide') {
      const spot2 = this.level.interactables.find((i) => i.id === 'hide-bush-2');
      if (!spot2 || distance2D(this.playerPos, spot2) >= 1.85) return;
      this.prologueStage = 'parents_leaving';
      this.prologueTimer = 0;
      this.prologueSearchWaveSent = false;
      this.sceneManager.setActiveHideSpot(null);
      this.sceneManager.setTargetNight(true);
      soundFX.playNightTransition();
      this.bannerWordKey = 'medo';
      this.bannerCustomText =
        'Eles não me viram e foram embora! Eu não devia ter desobedecido... Já ficou de noite!';
      voicePlayer.playClip('prologue_lost', {
        audioEnabled: this.save.profile.audioEnabled,
        allowBrowserFallback: this.save.profile.browserVoiceFallback,
        fallbackText:
          'Hihi, não me acharam... Ué? Mamãe? Papai? Eles foram embora! Eu não devia ter desobedecido... já ficou de noite!',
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
        e.path = this.pathTo(e, safeTarget);
        e.waitTimer = 0;
        e.stuckTimer = 0;
        e.alertProgress = 0.25;
        this.recentDistractionTimer = 3.0;
        soundFX.playDogBark();
        continue;
      }

      if (e.state !== 'chase' && !e.distractedByTreat) {
        if (e.def.kind === 'dog') soundFX.playDogBark();
        else soundFX.playAlertQuestion();
        const safeTarget = this.navGrid ? findNearestWalkable(this.navGrid, { x, z }) : { x, z };
        e.state = 'investigate';
        e.investigateTarget = safeTarget;
        e.path = this.pathTo(e, safeTarget);
        e.waitTimer = 0;
        e.stuckTimer = 0;
        e.alertProgress = Math.max(e.alertProgress, 0.35);
        if (source === 'stone' || source === 'treat') {
          this.recentDistractionTimer = 3.0;
        }
      }
    }
  }

  private updateEnemies(dt: number, detectPlayer: boolean): void {
    const diffCfg = getDifficulty(this.save.profile.difficulty);
    if (detectPlayer) {
      this.enemyAudioTimer -= dt;
      if (this.enemyAudioTimer <= 0) {
        let nearest: EnemyRuntime | null = null;
        let bestDist = 14.5;
        for (const e of this.enemies) {
          if (e.state === 'flee' || e.state === 'rest' || e.distractedByTreat) continue;
          const d = distance2D(this.playerPos, e);
          if (d < bestDist) {
            bestDist = d;
            nearest = e;
          }
        }
        if (nearest) {
          const event = nearest.state === 'chase' ? 'chase' : nearest.state === 'investigate' ? 'alert' : 'ambient';
          const vis = playMonsterSound(nearest.def.kind, event, bestDist, this.save.profile.audioEnabled);
          this.spawnSoundWave(nearest.x, nearest.z, vis.radius, vis.color, 'enemy', vis.label);
          this.enemyAudioTimer =
            nearest.state === 'chase' ? 2.8 + Math.random() * 1.7 : 4.2 + Math.random() * 4.6;
        } else {
          this.enemyAudioTimer = 2.0;
        }
      }
    }
    const exposedUnderLight =
      detectPlayer &&
      diffCfg.lightExposureBonus > 0 &&
      !this.crouching &&
      !this.hideoutId &&
      isPositionLitByStreetLight(this.playerPos, this.level.streetLights);

    for (const e of this.enemies) {
      if (this.updateSpecialState(e, dt, diffCfg.loseSightMult)) {
        if (this.screen === 'caught') return;
        continue;
      }
      if (e.state !== 'patrol') {
        e.listening = false;
        e.listenTimer = 0;
      }
      if (detectPlayer && this.isTouchingPlayer(e)) {
        this.triggerCaught();
        return;
      }

      let seesPlayer = false;

      if (detectPlayer && !e.distractedByTreat && !this.hideoutId) {
        const effectiveVisionRange = exposedUnderLight
          ? e.def.visionRange * (1 + diffCfg.lightExposureBonus)
          : e.def.visionRange;
        const inCone = isPointInVisionCone(
          { x: e.x, z: e.z },
          e.facingAngle,
          e.def.visionHalfAngleRad,
          effectiveVisionRange,
          this.playerPos
        );
        if (inCone) {
          seesPlayer = e.def.flies || hasLineOfSight(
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
            const vis = playMonsterSound(e.def.kind, 'chase', distance2D(this.playerPos, e), this.save.profile.audioEnabled);
            this.spawnSoundWave(e.x, e.z, vis.radius, vis.color, 'enemy', vis.label);
            soundFX.vibratePattern([70, 40, 90]);
            this.enemyAudioTimer = 2.8;
            this.tryRadioAlert(e, diffCfg.radioAlertRadius);
          }
          e.alertProgress = 1;
          e.loseSightTimer = 0;
          const safePlayer = this.navGrid
            ? findNearestWalkable(this.navGrid, this.playerPos)
            : { ...this.playerPos };
          e.investigateTarget = safePlayer;
          if (Math.random() < 0.25 || e.path.length === 0) {
            e.path = this.pathTo(e, safePlayer);
          }
        } else if (e.state === 'chase') {
          e.loseSightTimer += dt;
          if (e.loseSightTimer >= 2.2 * diffCfg.loseSightMult) {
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
          if (e.alertProgress >= 0.78 && e.alertProgress < 1 && !e.def.staysOnRoute) {
            this.tryRadioAlert(e, diffCfg.radioAlertRadius);
          }
          if (e.alertProgress >= 1) {
            if (e.def.calls) {
              this.callForHelp(e, e.def.calls);
              continue;
            }
            e.state = 'chase';
            this.tryRadioAlert(e, diffCfg.radioAlertRadius);
            if (e.def.chaseSeconds) {
              e.stateTimer = e.def.chaseSeconds;
              playPhaseSound(e.def.chaseSound ?? 'growl');
              const vis = playMonsterSound(e.def.kind, 'chase', distance2D(this.playerPos, e), this.save.profile.audioEnabled);
              this.spawnSoundWave(e.x, e.z, vis.radius, vis.color, 'enemy', vis.label);
              soundFX.vibratePattern([70, 40, 90]);
              this.enemyAudioTimer = 2.8;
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
            e.path = this.pathTo(e, safeTarget);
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

            // Mestre: contorna a cobertura baixa mais próxima para checar o outro lado!
            if (
              diffCfg.coverCircling &&
              !e.def.flies &&
              !e.def.staysOnRoute &&
              !this.circledEnemies.has(e.def.id) &&
              e.waitTimer >= 1.1 &&
              distance2D(e, this.playerPos) < 6.5
            ) {
              const nearCover = this.level.obstacles.find(
                (o) => o.lowCover && distance2D(e, o) <= Math.max(o.w, o.d) * 0.5 + 3.2
              );
              if (nearCover) {
                const dx = this.playerPos.x - nearCover.x;
                const dz = this.playerPos.z - nearCover.z;
                const norm = Math.hypot(dx, dz) || 1;
                const peekSide = e.x >= nearCover.x ? -1 : 1;
                const rawPeek = {
                  x: Math.max(
                    this.level.bounds.minX + 1.0,
                    Math.min(this.level.bounds.maxX - 1.0, nearCover.x + (dz / norm) * 2.1 * peekSide)
                  ),
                  z: Math.max(
                    this.level.bounds.minZ + 1.0,
                    Math.min(this.level.bounds.maxZ - 1.0, nearCover.z - (dx / norm) * 2.1 * peekSide)
                  ),
                };
                const safePeek = this.navGrid ? findNearestWalkable(this.navGrid, rawPeek) : rawPeek;
                this.circledEnemies.add(e.def.id);
                e.investigateTarget = safePeek;
                e.path = this.pathTo(e, safePeek);
                e.waitTimer = 0;
                continue;
              }
            }

            if (e.waitTimer >= (e.def.investigateWait ?? 3.6)) {
              this.returnToPatrol(e);
            }
          }
          continue;
        }
        // A van freia e aponta os faróis enquanto a criança estiver na luz
        if (e.def.staysOnRoute && seesPlayer) continue;
      }

      if (detectPlayer && e.state === 'patrol' && e.def.listen && this.updateListening(e, dt, e.def.listen)) continue;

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
            // Desafiador/Mestre: olhada ocasional por cima do ombro ao deixar o ponto da ronda
            if (diffCfg.lookBackChance > 0 && !e.def.staysOnRoute && Math.random() < diffCfg.lookBackChance) {
              e.facingAngle += Math.PI * 0.72;
            }
            e.waypointIndex = (e.waypointIndex + 1) % e.def.waypoints.length;
            const nextWp = e.def.waypoints[e.waypointIndex];
            e.path = this.pathTo(e, nextWp);
          }
        } else {
          if (e.path.length === 0) {
            e.path = this.pathTo(e, target);
          }
          this.followPath(e, e.def.patrolSpeed, dt, target);
        }
      }
    }
  }

  /** Comunicação tática (Desafiador/Mestre): alerta o colega mais próximo sem avisar o mapa inteiro. */
  private tryRadioAlert(caller: EnemyRuntime, radioRadius: number): void {
    if (radioRadius <= 0 || this.radioAlertCooldown > 0) return;
    let nearest: EnemyRuntime | null = null;
    let bestDist = radioRadius;
    for (const buddy of this.enemies) {
      if (buddy.def.id === caller.def.id) continue;
      if (
        buddy.def.staysOnRoute ||
        buddy.state === 'chase' ||
        buddy.state === 'flee' ||
        buddy.state === 'rest'
      ) {
        continue;
      }
      const d = distance2D(caller, buddy);
      if (d <= bestDist) {
        bestDist = d;
        nearest = buddy;
      }
    }
    if (!nearest) return;

    this.radioAlertCooldown = 8.0;
    const goal =
      this.navGrid && !nearest.def.flies
        ? findNearestWalkable(this.navGrid, this.playerPos)
        : { ...this.playerPos };
    nearest.state = 'investigate';
    nearest.investigateTarget = goal;
    nearest.path = this.pathTo(nearest, goal);
    nearest.waitTimer = 0;
    nearest.stuckTimer = 0;
    nearest.alertProgress = Math.max(nearest.alertProgress, 0.38);
    this.spawnSoundWave(caller.x, caller.z, 5.2, '#f87171', 'enemy', 'VEM!');
  }

  private isTouchingPlayer(e: EnemyRuntime): boolean {
    return !this.hideoutId && e.def.contactRadius !== undefined && distance2D(e, this.playerPos) < e.def.contactRadius;
  }

  /** Espanta (foge até `fleeTo`) ou paralisa os inimigos alcançados por uma habilidade. */
  private affectEnemies(mode: 'scare' | 'pause', reach: EnemyReach, from: Vec2): number {
    let count = 0;
    for (const e of this.enemies) {
      if (reach.ids && !reach.ids.includes(e.def.id)) continue;
      if (reach.radius !== undefined && distance2D(e, from) > reach.radius) continue;
      if (mode === 'scare' && !e.def.fleeTo) continue;
      count += 1;
      e.state = mode === 'scare' ? 'flee' : 'rest';
      e.stateTimer = reach.seconds;
      e.alertProgress = 0;
      e.investigateTarget = null;
      e.stuckTimer = 0;
      e.path = mode === 'scare' && e.def.fleeTo ? this.pathTo(e, e.def.fleeTo) : [];
    }
    if (count > 0) this.recentDistractionTimer = 3.0;
    return count;
  }

  private pathTo(e: EnemyRuntime, goal: Vec2): Vec2[] {
    return this.navGrid && !e.def.flies ? findPathAStar(this.navGrid, e, goal) : [goal];
  }

  private moveObstacle(id: string, to: Rect2D): void {
    this.level.obstacles = this.level.obstacles.map((o) =>
      o.id === id ? { ...o, x: to.x, z: to.z, w: to.w, d: to.d } : o
    );
    this.navGrid = buildNavGrid(this.level.bounds, this.level.obstacles, 1.0, 0.52);
    this.sceneManager.moveObstacle(id, to);
    for (const e of this.enemies) e.path = [];
  }

  private openExit(): void {
    this.exitOpen = true;
    this.sceneManager.openExitGateVisual();
    for (const i of this.level.interactables) if (i.kind === 'shield') this.sceneManager.activateProp(i.id, Infinity);
    this.affectEnemies('scare', { seconds: 90 }, this.playerPos);
    if (this.level.exitOpenText) {
      this.bannerWordKey = 'saida';
      this.bannerCustomText = this.level.exitOpenText;
    }
    this.emit();
  }

  private updateHideout(): void {
    const spot = this.crouching
      ? this.level.interactables.find(
          (i) => (i.kind === 'bigBox' || i.kind === 'shelter') && distance2D(this.playerPos, i) < 1.15
        )
      : undefined;
    this.hideoutId = spot?.id ?? null;
    if (spot) this.sceneManager.activateProp(spot.id, 0.15);
  }

  private isUnderCrawlable(): boolean {
    return this.level.obstacles.some((o) => o.crawlable && isPointInRect(this.playerPos, o));
  }

  private isOnSlime(): boolean {
    return (this.level.hazards ?? []).some((h) => h.kind === 'slime' && distance2D(this.playerPos, h) <= h.radius);
  }

  /** Corvos e sondas não pegam a criança: avisam onde ela está e ficam um tempo sem procurar. */
  private callForHelp(e: EnemyRuntime, helperId: string): void {
    playPhaseSound(e.def.chaseSound ?? 'chime');
    this.spawnSoundWave(e.x, e.z, 8, '#f87171', 'enemy', 'ALI!');
    e.state = 'rest';
    e.stateTimer = 4;
    e.alertProgress = 0;
    const helper = this.enemies.find((h) => h.def.id === helperId);
    if (helper && helper.state !== 'flee' && helper.state !== 'rest') {
      const goal =
        this.navGrid && !helper.def.flies ? findNearestWalkable(this.navGrid, this.playerPos) : { ...this.playerPos };
      helper.state = 'investigate';
      helper.investigateTarget = goal;
      helper.path = this.pathTo(helper, goal);
      helper.waitTimer = 0;
    }
    this.bannerWordKey = 'correr';
    this.bannerCustomText = e.def.callText ?? 'Você foi vista! Saia daí!';
    this.emit();
  }

  /** Brincadeira de estátua: com a orelha acesa, só escapa quem fica parado. */
  private updateListening(e: EnemyRuntime, dt: number, listen: { every: number; lasts: number; radius: number }): boolean {
    const near = distance2D(e, this.playerPos) <= listen.radius;
    const wasListening = e.listening;
    e.listenTimer += dt;
    e.listening = e.listenTimer >= listen.every && e.listenTimer < listen.every + listen.lasts;

    if (e.listening && !wasListening && near) {
      playPhaseSound('listen');
      this.bannerWordKey = 'parar';
      this.bannerCustomText = 'A orelha acendeu! PA-RE como uma estátua!';
      this.emit();
    }
    // 0,6 s de tolerância para a criança conseguir parar
    if (e.listening && near && this.playerMoving && e.listenTimer > listen.every + 0.6) {
      const goal = this.navGrid ? findNearestWalkable(this.navGrid, this.playerPos) : { ...this.playerPos };
      e.state = 'investigate';
      e.investigateTarget = goal;
      e.path = this.pathTo(e, goal);
      e.waitTimer = 0;
      e.alertProgress = Math.max(e.alertProgress, 0.35);
      soundFX.playAlertQuestion();
      this.bannerWordKey = 'ouvir';
      this.bannerCustomText = 'Ele ouviu você! Saia daí ou entre numa CAI-XA!';
      this.emit();
      return true;
    }
    if (!e.listening && wasListening) {
      e.listenTimer = 0;
      if (near) {
        this.bannerWordKey = 'silencio';
        this.bannerCustomText = 'A orelha apagou! Agora ande devagar!';
        this.emit();
      }
    }
    return e.listening;
  }

  /**
   * Fugir, perseguir por pouco tempo e descansar.
   * Retorna true quando o inimigo já foi atualizado neste quadro.
   */
  private updateSpecialState(e: EnemyRuntime, dt: number, loseSightMult = 1): boolean {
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
      // Sem enxergar a criança, perde o rastro mais rápido (ajustado pelo nível de dificuldade)
      const sees =
        distance2D(e, this.playerPos) <= e.def.visionRange &&
        hasLineOfSight(e, this.playerPos, this.level.obstacles, this.crouching);
      e.stateTimer -= dt * (sees ? 1 : 3 / Math.max(0.5, loseSightMult));
      const goal = this.navGrid ? findNearestWalkable(this.navGrid, this.playerPos) : this.playerPos;
      e.path = this.pathTo(e, goal);
      this.followPath(e, e.def.chaseSpeed, dt, goal);
      if (e.stateTimer <= 0) {
        e.state = 'rest';
        e.stateTimer = 3;
        e.alertProgress = 0;
        this.bannerWordKey = e.def.restWordKey ?? 'calma';
        this.bannerCustomText = e.def.restText ?? 'Ufa! Ele perdeu você de vista!';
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
    this.circledEnemies.delete(e.def.id);
    const wp = e.def.waypoints[e.waypointIndex] ?? { x: e.x, z: e.z };
    e.path = this.pathTo(e, wp);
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
    const resolved = e.def.flies ? next : resolveCircleRectCollisions(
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
    soundFX.vibratePattern([110, 50, 140]);
    voicePlayer.playClip(`${this.level.id}_caught`, {
      audioEnabled: this.save.profile.audioEnabled,
      allowBrowserFallback: this.save.profile.browserVoiceFallback,
    });
    this.emit();
  }

  private onPhaseVictory(): void {
    this.screen = 'victory';
    soundFX.stopVibration();
    soundFX.playVictory();
    const num = this.level.number;
    if (num > 0) {
      if (!this.save.completedPhases.includes(num)) {
        this.save.completedPhases = [...this.save.completedPhases, num];
      }
      if (!this.save.unlockedDiaryPhases.includes(num)) {
        this.save.unlockedDiaryPhases = [...this.save.unlockedDiaryPhases, num];
      }
      const prevBest = this.save.bestDifficultyByPhase?.[num];
      this.save.bestDifficultyByPhase = {
        ...(this.save.bestDifficultyByPhase ?? {}),
        [num]: pickBestDifficulty(prevBest, this.save.profile.difficulty),
      };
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
      const profile = { ...DEFAULT_SAVE.profile, ...(parsed.profile ?? {}) };
      if (!profile.difficulty) profile.difficulty = 'normal';
      return {
        profile,
        unlockedDiaryPhases: Array.isArray(parsed.unlockedDiaryPhases) ? parsed.unlockedDiaryPhases : [],
        completedPhases: Array.isArray(parsed.completedPhases) ? parsed.completedPhases : [],
        bestDifficultyByPhase:
          parsed.bestDifficultyByPhase && typeof parsed.bestDifficultyByPhase === 'object'
            ? parsed.bestDifficultyByPhase
            : {},
      };
    } catch {
      return structuredClone(DEFAULT_SAVE);
    }
  }

  private persistSave(): boolean {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.save));
      this.storageWarning = false;
      return true;
    } catch {
      this.storageWarning = true;
      return false;
    }
  }
}
