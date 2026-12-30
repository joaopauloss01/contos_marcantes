import type { DifficultyId, LevelDef, StreetLightDef, Vec2 } from './types';

/**
 * Núcleo puro de Dificuldade, Inteligência de Obstáculos e IA Tática (sem imports de Three.js).
 * Permite transformar qualquer uma das 11 fases dinamicamente sem duplicar arquivos de fase.
 */
export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  shortLabel: string;
  subtitle: string;
  emoji: string;
  medalEmoji: string;
  medalLabel: string;
  rank: number;

  // Escalas de inimigos
  speedMult: number;
  visionRangeMult: number;
  visionAngleMult: number;
  alertRateMult: number;
  hearingMult: number;
  investigateWaitMult: number;
  waypointWaitMult: number;
  loseSightMult: number;
  treatDurationMult: number;

  // Escalas do jogador / ambiente
  stepNoiseMult: number;
  hazardNoiseMult: number;
  staminaDrainMult: number;
  metalNoiseRadius: number;
  maxPickupRatio: number;

  // Recursos de IA tática e obstáculos inteligentes
  lightExposureBonus: number; // +0.20 = 20% mais alcance se exposto sob poste aceso
  carAlarmRadius: number; // 0 = desligado; >0 = correr perto de carro/van dispara alarme
  radioAlertRadius: number; // 0 = desligado; >0 = alerta chama colega mais próximo
  lookBackChance: number; // 0..1 chance de olhar por cima do ombro ao parar na ronda
  coverCircling: boolean; // no Mestre, inimigo investiga contornando o obstáculo próximo
}

export const DIFFICULTY_ORDER: DifficultyId[] = ['easy', 'normal', 'hard', 'master'];

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Fácil',
    shortLabel: 'Fácil',
    subtitle: 'Explorador — mais calma e tempo para pensar',
    emoji: '🌱',
    medalEmoji: '🥉',
    medalLabel: 'Bronze',
    rank: 1,

    speedMult: 0.8,
    visionRangeMult: 0.82,
    visionAngleMult: 0.88,
    alertRateMult: 0.7,
    hearingMult: 0.82,
    investigateWaitMult: 0.8,
    waypointWaitMult: 1.25,
    loseSightMult: 0.7,
    treatDurationMult: 1.3,

    stepNoiseMult: 0.75,
    hazardNoiseMult: 0.78,
    staminaDrainMult: 0.75,
    metalNoiseRadius: 19.5,
    maxPickupRatio: 1.0,

    lightExposureBonus: 0,
    carAlarmRadius: 0,
    radioAlertRadius: 0,
    lookBackChance: 0,
    coverCircling: false,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    subtitle: 'Aventureiro — equilíbrio ideal (padrão)',
    emoji: '⭐',
    medalEmoji: '🥈',
    medalLabel: 'Prata',
    rank: 2,

    speedMult: 1.0,
    visionRangeMult: 1.0,
    visionAngleMult: 1.0,
    alertRateMult: 1.0,
    hearingMult: 1.0,
    investigateWaitMult: 1.0,
    waypointWaitMult: 1.0,
    loseSightMult: 1.0,
    treatDurationMult: 1.0,

    stepNoiseMult: 1.0,
    hazardNoiseMult: 1.0,
    staminaDrainMult: 1.0,
    metalNoiseRadius: 19.5,
    maxPickupRatio: 1.0,

    lightExposureBonus: 0,
    carAlarmRadius: 0,
    radioAlertRadius: 0,
    lookBackChance: 0,
    coverCircling: false,
  },
  hard: {
    id: 'hard',
    label: 'Desafiador',
    shortLabel: 'Desafiador',
    subtitle: 'Estrategista — alarmes, postes e patrulhas espertas',
    emoji: '🔥',
    medalEmoji: '🥇',
    medalLabel: 'Ouro',
    rank: 3,

    speedMult: 1.16,
    visionRangeMult: 1.14,
    visionAngleMult: 1.08,
    alertRateMult: 1.35,
    hearingMult: 1.18,
    investigateWaitMult: 1.25,
    waypointWaitMult: 0.8,
    loseSightMult: 1.35,
    treatDurationMult: 0.85,

    stepNoiseMult: 1.2,
    hazardNoiseMult: 1.22,
    staminaDrainMult: 1.18,
    metalNoiseRadius: 23.0,
    maxPickupRatio: 0.8,

    lightExposureBonus: 0.2,
    carAlarmRadius: 14.0,
    radioAlertRadius: 12.0,
    lookBackChance: 0.35,
    coverCircling: false,
  },
  master: {
    id: 'master',
    label: 'Mestre',
    shortLabel: 'Mestre',
    subtitle: 'Sombra — IA tática, flanco de cobertura e risco máximo',
    emoji: '👑',
    medalEmoji: '💎',
    medalLabel: 'Diamante',
    rank: 4,

    speedMult: 1.28,
    visionRangeMult: 1.24,
    visionAngleMult: 1.16,
    alertRateMult: 1.65,
    hearingMult: 1.32,
    investigateWaitMult: 1.48,
    waypointWaitMult: 0.65,
    loseSightMult: 1.7,
    treatDurationMult: 0.72,

    stepNoiseMult: 1.38,
    hazardNoiseMult: 1.35,
    staminaDrainMult: 1.32,
    metalNoiseRadius: 26.0,
    maxPickupRatio: 0.6,

    lightExposureBonus: 0.35,
    carAlarmRadius: 18.0,
    radioAlertRadius: 17.0,
    lookBackChance: 0.58,
    coverCircling: true,
  },
};

export function getDifficulty(id: DifficultyId | undefined): DifficultyConfig {
  if (id && id in DIFFICULTIES) return DIFFICULTIES[id];
  return DIFFICULTIES.normal;
}

export function pickBestDifficulty(a: DifficultyId | undefined, b: DifficultyId): DifficultyId {
  if (!a || !(a in DIFFICULTIES)) return b;
  return DIFFICULTIES[b].rank > DIFFICULTIES[a].rank ? b : a;
}

function isThrowablePickup(kind: string): boolean {
  return kind === 'stone' || kind === 'bone' || kind === 'stick' || kind === 'can';
}

/**
 * Aplica multiplicadores e regras do nível escolhido sobre qualquer `LevelDef`
 * de forma imutável (nunca altera o arquivo original da fase).
 */
export function applyDifficultyToLevel(base: LevelDef, difficultyId: DifficultyId): LevelDef {
  const cfg = getDifficulty(difficultyId);

  // Não reduz itens no prólogo ou se já houver poucos; garante sempre >= 2 itens arremessáveis quando houver >= 2
  let interactables = [...base.interactables];
  if (base.number > 0 && cfg.maxPickupRatio < 1) {
    const pickups = base.interactables.filter((i) => isThrowablePickup(i.kind));
    if (pickups.length > 2) {
      const keepCount = Math.max(2, Math.round(pickups.length * cfg.maxPickupRatio));
      const keepIds = new Set<string>();
      for (let i = 0; i < keepCount; i++) {
        // Mantém itens bem espalhados pelos trechos da fase
        const idx = Math.min(pickups.length - 1, Math.floor((i * pickups.length) / keepCount));
        keepIds.add(pickups[idx].id);
      }
      interactables = base.interactables.filter((i) => !isThrowablePickup(i.kind) || keepIds.has(i.id));
    }
  }

  const enemies = base.enemies.map((e) => ({
    ...e,
    patrolSpeed: Number((e.patrolSpeed * cfg.speedMult).toFixed(2)),
    investigateSpeed: Number((e.investigateSpeed * cfg.speedMult).toFixed(2)),
    chaseSpeed: Number((e.chaseSpeed * cfg.speedMult).toFixed(2)),
    visionRange: Number((e.visionRange * cfg.visionRangeMult).toFixed(2)),
    visionHalfAngleRad:
      e.visionHalfAngleRad >= Math.PI - 0.01
        ? Math.PI
        : Math.min(1.05, Number((e.visionHalfAngleRad * cfg.visionAngleMult).toFixed(3))),
    hearingRadius: Number((e.hearingRadius * cfg.hearingMult).toFixed(2)),
    alertRate: Number(((e.alertRate ?? 1) * cfg.alertRateMult).toFixed(2)),
    waypointWait: Number(((e.waypointWait ?? 0.65) * cfg.waypointWaitMult).toFixed(2)),
    investigateWait: Number(((e.investigateWait ?? 3.6) * cfg.investigateWaitMult).toFixed(2)),
    distractDuration:
      e.distractDuration !== undefined
        ? Number((e.distractDuration * cfg.treatDurationMult).toFixed(2))
        : undefined,
    listen: e.listen
      ? {
          every: Math.max(3.2, Number((e.listen.every * cfg.waypointWaitMult).toFixed(2))),
          lasts: Number((e.listen.lasts * (difficultyId === 'easy' ? 0.8 : difficultyId === 'master' ? 1.25 : 1)).toFixed(2)),
          radius: Number((e.listen.radius * cfg.hearingMult).toFixed(2)),
        }
      : undefined,
  }));

  const hazards = base.hazards?.map((h) => ({
    ...h,
    noiseRadius: Number((h.noiseRadius * cfg.hazardNoiseMult).toFixed(2)),
  }));

  return {
    ...base,
    obstacles: [...base.obstacles],
    interactables,
    hazards,
    enemies,
  };
}

/** Verifica se a criança está diretamente iluminada por algum poste de rua (para bônus de exposição). */
export function isPositionLitByStreetLight(pos: Vec2, lights: StreetLightDef[]): boolean {
  for (const sl of lights) {
    const lx = sl.x + (sl.armDirX ?? 0) * 1.4;
    const dx = pos.x - lx;
    const dz = pos.z - sl.z;
    const effectiveRadius = Math.max(3.8, sl.distance * 0.28);
    if (dx * dx + dz * dz <= effectiveRadius * effectiveRadius) {
      return true;
    }
  }
  return false;
}
