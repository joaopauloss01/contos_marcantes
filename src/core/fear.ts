import { distance2D } from './physics2d';
import type { EnemyState, Vec2 } from './types';

export interface FearEnemySample {
  x: number;
  z: number;
  state: EnemyState;
  alertProgress: number;
  visionRange: number;
  hearingRadius: number;
  listening: boolean;
  distractedByTreat: boolean;
}

export interface FearOptions {
  hiddenInCover: boolean;
  inHideout: boolean;
  isNightPrologue: boolean;
}

export interface FearResult {
  /** Nível contínuo de medo entre 0 (tranquilo) e 1 (perigo iminente). */
  fearLevel: number;
  /** Batimentos cardíacos por minuto estimados (62..156 BPM). */
  heartbeatBpm: number;
  /** Distância até o inimigo ativo mais próximo (Infinity se nenhum). */
  nearestEnemyDist: number;
  /** True quando há pelo menos um inimigo perseguindo diretamente. */
  chased: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Calcula o nível de medo da criança (0..1) e o ritmo do coração (BPM)
 * com base na distância, estado e alerta dos inimigos ativos ao redor.
 */
export function computeFearLevel(
  playerPos: Vec2,
  enemies: readonly FearEnemySample[],
  opts: FearOptions
): FearResult {
  let maxTension = 0;
  let nearestEnemyDist = Infinity;
  let chased = false;

  for (const e of enemies) {
    if (e.state === 'flee' || e.state === 'rest' || e.distractedByTreat) continue;

    const d = distance2D(playerPos, e);
    if (d < nearestEnemyDist) nearestEnemyDist = d;

    const dangerRadius = Math.max(9.5, e.visionRange * 1.15, e.hearingRadius * 1.05);
    const prox = clamp(1 - (d - 1.4) / Math.max(1, dangerRadius - 1.4), 0, 1);
    const curved = Math.pow(prox, 1.35);

    let tension = 0;
    if (e.state === 'chase') {
      chased = true;
      tension = Math.max(curved * 0.4 + 0.6, 0.78 + (1 - clamp(d / 8, 0, 1)) * 0.22);
    } else if (e.state === 'investigate') {
      tension = Math.min(1, curved * 0.72 + 0.22 + e.alertProgress * 0.25);
    } else if (e.listening && d <= e.hearingRadius + 2) {
      tension = Math.max(curved * 0.75, 0.48);
    } else {
      tension = Math.min(1, curved * 0.62 + e.alertProgress * 0.45);
    }

    if (tension > maxTension) maxTension = tension;
  }

  if (!chased) {
    if (opts.inHideout) maxTension *= 0.62;
    else if (opts.hiddenInCover) maxTension *= 0.78;
  }

  if (opts.isNightPrologue) {
    maxTension = Math.max(maxTension, 0.24);
  }

  const fearLevel = clamp(maxTension, 0, 1);
  const heartbeatBpm = Math.round(62 + fearLevel * 94);
  return { fearLevel, heartbeatBpm, nearestEnemyDist, chased };
}
