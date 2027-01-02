/**
 * Camada Core (TypeScript puro — SEM imports de Three.js).
 * Permite reutilizar toda a lógica, enredo e fases com qualquer renderizador
 * ou trocar geometrias greybox por modelos .glb do Blender no futuro.
 */

export type ProtagonistId = 'leo' | 'lia';
export type BackpackColor = 'red' | 'yellow' | 'blue' | 'green';
export type ReadingLevel = 'pre' | 'syllables' | 'sentences';
export type DifficultyId = 'easy' | 'normal' | 'hard' | 'master';

export type SkillId =
  | 'sneak'
  | 'run'
  | 'crouch'
  | 'jump'
  | 'throw'
  | 'whistle'
  | 'mimic'
  | 'hit';

export type LevelId = 'prologue' | 'phase01' | 'phase02' | 'phase03' | 'phase04' | 'phase05' | 'phase06'
  | 'phase07' | 'phase08' | 'phase09' | 'phase10' | 'phase11';
export type ThrowableKind = 'stone' | 'bone' | 'stick' | 'can';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Rect2D {
  x: number; // centro X
  z: number; // centro Z
  w: number; // largura (eixo X)
  d: number; // profundidade (eixo Z)
}

export type ObstacleKind =
  | 'building'
  | 'wall'
  | 'crate'
  | 'dumpster'
  | 'car'
  | 'bush'
  | 'tree'
  | 'bench'
  | 'stall'
  | 'gate'
  | 'busStop'
  | 'newsstand'
  | 'van'
  | 'brickWall'
  | 'trashBin'
  | 'water'
  | 'doghouse'
  | 'lowFence'
  | 'log'
  | 'pipe'
  | 'hayBale'
  | 'coop'
  | 'workbench'
  | 'tarp'
  | 'cart'
  | 'hydrant'
  | 'statue'
  | 'station';

export interface ObstacleDef extends Rect2D {
  id: string;
  kind: ObstacleKind;
  height: number;
  color?: string;
  accentColor?: string;
  blocksVision: boolean;
  /** Quando true, protege a criança da visão inimiga SE o obstáculo estiver ENTRE o inimigo e a criança abaixada. */
  lowCover: boolean;
  /** Quando true, a criança pode pular por cima (ex.: cercas baixas, troncos). */
  jumpable?: boolean;
  /** Quando true, a criança passa por baixo se estiver abaixada (bancadas, lonas). Os inimigos não passam. */
  crawlable?: boolean;
  /** Rótulo educativo opcional mostrado ao se aproximar. */
  labelWordKey?: string;
  /** Rotação visual opcional em radianos (alinhada ao AABB). */
  facingY?: number;
  /** Quando true, pedras jogadas perto fazem barulho metálico mais alto (BLAM!). */
  metalNoise?: boolean;
}

export type InteractableKind =
  | 'stone'
  | 'bone'
  | 'stick'
  | 'can'
  | 'sign'
  | 'hideSpot'
  | 'parent'
  /** Muro com eco: aqui a imitação de sirene funciona. */
  | 'echoSpot'
  /** Objetos acionados com BATER. */
  | 'alarmCar'
  | 'bikeBell'
  /** Ponto invisível que só mostra uma dica quando a criança chega perto. */
  | 'prompt'
  | 'canStack'
  | 'lightSwitch'
  | 'cartHandle'
  | 'valve'
  | 'candle'
  | 'alarmButton'
  /** Esconderijos: abaixada aqui, a criança some de vista por completo. */
  | 'bigBox'
  | 'shelter'
  /** Apenas visuais (sem colisão). */
  | 'shield'
  | 'stairs'
  | 'bridge'
  | 'steppingStone';

export type PhaseSoundId =
  | 'whistle' | 'siren' | 'alarm' | 'bell' | 'howl' | 'meow' | 'goat' | 'crow' | 'clang'
  | 'switchOn' | 'freeze' | 'roll' | 'squeak' | 'growl' | 'puff' | 'chime' | 'listen' | 'beam';

/** Quem é atingido por uma habilidade. Sem `ids`, vale para todos; sem `radius`, em qualquer distância. */
export interface EnemyReach {
  seconds: number;
  radius?: number;
  ids?: string[];
}

/** O que acontece quando a criança assobia, imita um som ou bate em um objeto. */
export interface SkillEffect {
  sound: PhaseSoundId;
  label: string;
  color: string;
  /** Alcance da onda sonora. */
  radius: number;
  /** Os inimigos no alcance vão investigar o som. */
  attracts: boolean;
  /** Onde o barulho acontece, se não for no próprio lugar (ex.: lata que rola para longe). */
  soundAt?: Vec2;
  /** Põe para correr até `fleeTo`. */
  scares?: EnemyReach;
  /** Deixa parado e sem procurar (corvos distraídos, Bolha congelada). */
  pauses?: EnemyReach;
  /** Empurra um obstáculo para outro lugar (carrinho de caixas). */
  movesObstacle?: { id: string } & Rect2D;
  /** Segundos de animação do objeto. */
  propSeconds?: number;
  /** Só funciona uma vez e conta para abrir a saída (`exitNeeds`). */
  once?: boolean;
  wordKey: string;
  text: string;
  /** Dica quando `scares`/`pauses` não alcança ninguém. */
  missText?: string;
}

export interface InteractableDef {
  id: string;
  kind: InteractableKind;
  x: number;
  z: number;
  labelWordKey: string;
  text?: string;
  color?: string;
  parentVariant?: 'mom' | 'dad';
  noiseBoost?: boolean;
  collected?: boolean;
  /** Palavra e dica mostradas na faixa quando a criança chega perto. */
  promptWordKey?: string;
  promptText?: string;
  /** O que BATER faz neste objeto. */
  hit?: SkillEffect;
  /** Uma pedra que cai perto também aciona o objeto (velas). */
  stoneActivates?: boolean;
}

/** Armadilha sonora de chão (folhas secas estalam, poças espirram). */
export interface GroundHazardDef {
  id: string;
  kind: 'leaves' | 'puddle' | 'cans' | 'slime' | 'rune' | 'bait';
  x: number;
  z: number;
  radius: number;
  noiseRadius: number;
}

export interface StreetLightDef {
  x: number;
  z: number;
  color: string;
  intensity: number;
  distance: number;
  flicker?: boolean;
  hasPole?: boolean;
  /** Direção para onde o braço em L do poste de rua se projeta (+1 direita, -1 esquerda). */
  armDirX?: number;
}

export interface EnemyDef {
  id: string;
  kind: 'thief' | 'dog' | 'van' | 'kidnapper' | 'wolf'
    | 'rat' | 'sackman' | 'chupacabra' | 'lurer' | 'blob' | 'wizard' | 'crow' | 'probe' | 'ufo';
  name: string;
  waypoints: Vec2[];
  patrolSpeed: number;
  investigateSpeed: number;
  chaseSpeed: number;
  visionRange: number;
  visionHalfAngleRad: number;
  hearingRadius: number;
  startIndex?: number;
  /** Multiplica a velocidade com que o inimigo percebe a criança (padrão 1). */
  alertRate?: number;
  /** Segundos parado em cada ponto da ronda (padrão 0.65). */
  waypointWait?: number;
  /** Quanto vira para os lados enquanto está parado (padrão 0.7). */
  scanAmplitude?: number;
  /** Segundos procurando no lugar do barulho (padrão 3.6). */
  investigateWait?: number;
  /** Nunca sai da ronda para investigar (ex.: van, que só anda na pista). */
  staysOnRoute?: boolean;
  /** Encostar no inimigo a esta distância conta como ser achado. */
  contactRadius?: number;
  /** Em vez de achar na hora, persegue por estes segundos e depois perde o rastro. */
  chaseSeconds?: number;
  /** Som, palavra e aviso quando começa a perseguir e quando desiste. */
  chaseSound?: PhaseSoundId;
  restWordKey?: string;
  restText?: string;
  /** Ao perceber a criança, chama este inimigo em vez de achá-la (corvos, sondas). */
  calls?: string;
  callText?: string;
  /** Voa por cima dos obstáculos. */
  flies?: boolean;
  /** Para e escuta: quem se mexer por perto enquanto a orelha está acesa é ouvido. */
  listen?: { every: number; lasts: number; radius: number };
  /** Para onde corre quando se assusta. */
  fleeTo?: Vec2;
  fleeSpeed?: number;
  scale?: number;
  /** Segundos que o inimigo fica distraído com um osso/graveto arremessado. */
  distractDuration?: number;
}

export type EnemyState = 'patrol' | 'investigate' | 'chase' | 'flee' | 'rest';

export interface EnemyRuntime {
  def: EnemyDef;
  x: number;
  z: number;
  facingAngle: number; // 0 = +Z, atan2(dx, dz)
  waypointIndex: number;
  state: EnemyState;
  alertProgress: number; // 0..1
  investigateTarget: Vec2 | null;
  waitTimer: number;
  walkCycle: number;
  scanOffset: number;
  path: Vec2[];
  stuckTimer: number;
  lastPos: Vec2;
  /** Tempo restante do estado atual (perseguir, fugir ou descansar). */
  stateTimer: number;
  /** True quando está roendo/cheirando um osso ou graveto arremessado. */
  distractedByTreat: boolean;
  /** Timer para perder o rastro quando a criança quebra a linha de visão na perseguição. */
  loseSightTimer: number;
  /** Escuta atenta (Monstro do Saco). */
  listening: boolean;
  listenTimer: number;
}

export interface SoundWave {
  id: number;
  x: number;
  z: number;
  radius: number;
  maxRadius: number;
  color: string;
  label?: string;
  age: number;
  duration: number;
  source: 'player' | 'stone' | 'treat' | 'hazard' | 'enemy';
}

export interface ThrownObject {
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  progress: number;
  duration: number;
  kind: ThrowableKind;
}

export interface LiteracyWord {
  key: string;
  word: string;
  syllables: string[];
  icon: string;
  spoken: string;
  sentence: string;
}

export interface DiaryEntry {
  phaseNumber: number;
  title: string;
  antagonistName: string;
  badgeEmoji: string;
  badgeSubtitle: string;
  wordKeys: string[];
  safetyTip: string;
  safetyTipSyllables: string;
}

export interface ExitZoneDef extends Rect2D {
  labelWordKey: string;
  initiallyOpen: boolean;
}

export interface LevelBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface LevelDef {
  id: LevelId;
  number: number; // 0 = prólogo, 1 = fase 1, 2 = fase 2
  totalPhases: number;
  title: string;
  subtitle: string;
  mode: 'sunset' | 'night';
  groundStyle: 'park' | 'street' | 'yard' | 'tunnel' | 'cobble' | 'concrete' | 'courtyard' | 'field';
  bounds: LevelBounds;
  spawn: Vec2;
  spawnFacing: number;
  exitZone: ExitZoneDef;
  obstacles: ObstacleDef[];
  interactables: InteractableDef[];
  hazards?: GroundHazardDef[];
  streetLights: StreetLightDef[];
  enemies: EnemyDef[];
  activeSkills: SkillId[];
  whistle?: SkillEffect;
  mimic?: SkillEffect;
  /** Emoji do botão IMITAR (padrão: sirene). */
  mimicEmoji?: string;
  /** Quando true, IMITAR só funciona no muro com eco. */
  mimicNeedsEcho?: boolean;
  /** Avisos do arremesso (padrão: textos da Fase 1). */
  throwText?: string;
  throwLandText?: string;
  /** Objetos que precisam ser acionados para abrir a saída, e o aviso quando abre. */
  exitNeeds?: string[];
  exitOpenText?: string;
  exitClosedText?: string;
  wordKeys: string[];
  introSpeech: string;
  introBannerWordKey: string;
  hintText: string;
  caughtHint: string;
  caughtTitle?: string;
  caughtEmoji?: string;
  showBeacon: boolean;
  beaconZ: number;
  nextLevelId?: LevelId;
  diaryEntry?: DiaryEntry;
}

export interface PlayerProfile {
  protagonistId: ProtagonistId;
  playerName: string;
  backpackColor: BackpackColor;
  readingLevel: ReadingLevel;
  difficulty: DifficultyId;
  audioEnabled: boolean;
  sfxEnabled: boolean;
  browserVoiceFallback: boolean;
}

export interface SaveState {
  profile: PlayerProfile;
  unlockedDiaryPhases: number[];
  completedPhases: number[];
  bestDifficultyByPhase?: Record<number, DifficultyId>;
}

export type PrologueStage =
  | 'first_hide'
  | 'parents_warn'
  | 'second_hide'
  | 'parents_leaving'
  | 'beacon_pan'
  | 'go_exit';

export interface GameSnapshot {
  screen: 'title' | 'playing' | 'caught' | 'victory';
  level: LevelDef;
  difficulty: DifficultyId;
  stamina: number; // 0..100
  crouching: boolean;
  sneaking: boolean;
  running: boolean;
  virtualRunActive: boolean;
  hiddenInCover: boolean;
  heldItem: ThrowableKind | null;
  aimingThrow: boolean;
  bannerWordKey: string;
  bannerCustomText?: string;
  prologueStage?: PrologueStage;
  elapsedTime: number;
  stonesThrown: number;
  caughtCount: number;
  muted: boolean;
  maxAlertLevel: number;
  fearLevel: number; // 0..1
  heartbeatPulse: number; // 0..1
  cameraYaw: number; // rad
  storageWarning: boolean;
}

export const BACKPACK_HEX: Record<BackpackColor, string> = {
  red: '#ef4444',
  yellow: '#f59e0b',
  blue: '#38bdf8',
  green: '#22c55e',
};
