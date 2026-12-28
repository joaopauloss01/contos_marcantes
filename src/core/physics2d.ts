import type { LevelBounds, ObstacleDef, Rect2D, Vec2 } from './types';

export function distance2D(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return Math.hypot(dx, dz);
}

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function lerpAngle(current: number, target: number, factor: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * Math.min(1, Math.max(0, factor));
}

export function isPointInRect(point: Vec2, rect: Rect2D): boolean {
  const hw = rect.w * 0.5;
  const hd = rect.d * 0.5;
  return (
    point.x >= rect.x - hw &&
    point.x <= rect.x + hw &&
    point.z >= rect.z - hd &&
    point.z <= rect.z + hd
  );
}

/**
 * Resolve colisões deslizantes entre círculo (criança ou inimigo) e obstáculos AABB.
 * Mantém o personagem dentro dos limites do mapa.
 */
export function resolveCircleRectCollisions(
  pos: Vec2,
  radius: number,
  obstacles: ObstacleDef[],
  bounds: LevelBounds,
  isJumping: boolean
): Vec2 {
  let x = pos.x;
  let z = pos.z;

  for (const obs of obstacles) {
    // Permite pular por cima de obstáculos marcados como jumpable quando estiver no ar.
    if (isJumping && obs.jumpable) continue;
    // Portões fechados também colidem; arbustos pequenos de decoração podem não colidir se não forem sólidos.
    const hw = obs.w * 0.5;
    const hd = obs.d * 0.5;
    const closestX = Math.max(obs.x - hw, Math.min(x, obs.x + hw));
    const closestZ = Math.max(obs.z - hd, Math.min(z, obs.z + hd));
    const dx = x - closestX;
    const dz = z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        // Centro dentro do retângulo: empurra pela menor penetração.
        const penLeft = Math.abs(x - (obs.x - hw));
        const penRight = Math.abs(obs.x + hw - x);
        const penTop = Math.abs(z - (obs.z - hd));
        const penBottom = Math.abs(obs.z + hd - z);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) x = obs.x - hw - radius;
        else if (minPen === penRight) x = obs.x + hw + radius;
        else if (minPen === penTop) z = obs.z - hd - radius;
        else z = obs.z + hd + radius;
      }
    }
  }

  x = Math.max(bounds.minX + radius, Math.min(bounds.maxX - radius, x));
  z = Math.max(bounds.minZ + radius, Math.min(bounds.maxZ - radius, z));

  return { x, z };
}

/**
 * Teste Liang-Barsky de interseção entre segmento 2D e retângulo AABB.
 */
export function segmentIntersectsRect(a: Vec2, b: Vec2, rect: Rect2D): boolean {
  const minX = rect.x - rect.w * 0.5;
  const maxX = rect.x + rect.w * 0.5;
  const minZ = rect.z - rect.d * 0.5;
  const maxZ = rect.z + rect.d * 0.5;

  const dx = b.x - a.x;
  const dz = b.z - a.z;

  let t0 = 0;
  let t1 = 1;

  const checks: Array<[number, number]> = [
    [-dx, a.x - minX],
    [dx, maxX - a.x],
    [-dz, a.z - minZ],
    [dz, maxZ - a.z],
  ];

  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return false;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return false;
        if (r < t1) t1 = r;
      }
    }
  }

  return t0 <= t1;
}

/**
 * Verifica se há linha de visão desobstruída entre dois pontos.
 * Obstáculos `lowCover: true` só bloqueiam visão se o alvo estiver abaixado.
 */
export function hasLineOfSight(
  from: Vec2,
  to: Vec2,
  obstacles: ObstacleDef[],
  targetCrouching: boolean
): boolean {
  for (const obs of obstacles) {
    if (!obs.blocksVision) continue;
    if (obs.lowCover && !targetCrouching) continue;
    if (segmentIntersectsRect(from, to, obs)) {
      return false;
    }
  }
  return true;
}

/**
 * Verifica se `point` está dentro do cone de visão (lanterna) de um inimigo.
 */
export function isPointInVisionCone(
  origin: Vec2,
  facingAngle: number,
  halfAngleRad: number,
  range: number,
  point: Vec2
): boolean {
  const dx = point.x - origin.x;
  const dz = point.z - origin.z;
  const distSq = dx * dx + dz * dz;
  if (distSq > range * range) return false;
  if (distSq < 0.04) return true;

  const angleToPoint = Math.atan2(dx, dz);
  const delta = Math.abs(normalizeAngle(angleToPoint - facingAngle));
  return delta <= halfAngleRad;
}

/**
 * Indica se a criança está próxima o bastante de um obstáculo de cobertura baixa.
 */
export function isNearLowCover(pos: Vec2, obstacles: ObstacleDef[], margin = 1.25): boolean {
  for (const obs of obstacles) {
    if (!obs.lowCover) continue;
    const hw = obs.w * 0.5 + margin;
    const hd = obs.d * 0.5 + margin;
    if (Math.abs(pos.x - obs.x) <= hw && Math.abs(pos.z - obs.z) <= hd) {
      return true;
    }
  }
  return false;
}
