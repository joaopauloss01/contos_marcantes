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
  isJumping: boolean,
  isCrawling = false
): Vec2 {
  let x = pos.x;
  let z = pos.z;

  for (const obs of obstacles) {
    if (isJumping && obs.jumpable) continue;
    if (isCrawling && obs.crawlable) continue;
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
 *
 * IMPORTANTE:
 * - Retângulos de visão são encolhidos em 0.10 de cada lado para evitar falsos
 *   bloqueios quando a criança está encostada *na frente* do obstáculo.
 * - Abaixar só esconde quando há de fato um obstáculo (`lowCover: true` ou alto)
 *   ENTRE o inimigo e a criança. A campo aberto na lanterna, mesmo abaixada, é vista!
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

    const shrunk: Rect2D = {
      x: obs.x,
      z: obs.z,
      w: Math.max(0.2, obs.w - 0.2),
      d: Math.max(0.2, obs.d - 0.2),
    };
    if (segmentIntersectsRect(from, to, shrunk)) {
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
 * Indica se a criança está próxima de algum obstáculo de cobertura baixa.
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

/**
 * Verifica se a criança está REALMENTE protegida da visão de algum inimigo
 * (abaixada + há cobertura entre ela e o inimigo mais próximo ou dentro do alcance).
 */
export function isActuallyShieldedFromEnemies(
  pos: Vec2,
  crouching: boolean,
  enemies: Array<{ x: number; z: number }>,
  obstacles: ObstacleDef[]
): boolean {
  if (!crouching) return false;
  if (!isNearLowCover(pos, obstacles, 1.3)) return false;
  if (enemies.length === 0) return true;
  // Considera protegida se pelo menos o inimigo mais próximo estiver com a linha de visão bloqueada
  let nearest = enemies[0];
  let bestD = distance2D(pos, nearest);
  for (let i = 1; i < enemies.length; i++) {
    const d = distance2D(pos, enemies[i]);
    if (d < bestD) {
      bestD = d;
      nearest = enemies[i];
    }
  }
  return !hasLineOfSight(nearest, pos, obstacles, true);
}

// ============================================================================
// Grade 2D & Pathfinding A* (ladrões contornam carros, bancas, muros e árvores)
// ============================================================================

export interface NavGrid {
  minX: number;
  minZ: number;
  cols: number;
  rows: number;
  cellSize: number;
  blocked: Uint8Array;
}

export function buildNavGrid(
  bounds: LevelBounds,
  obstacles: ObstacleDef[],
  cellSize = 1.0,
  padding = 0.52
): NavGrid {
  const cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / cellSize));
  const rows = Math.max(1, Math.ceil((bounds.maxZ - bounds.minZ) / cellSize));
  const blocked = new Uint8Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = bounds.minX + (c + 0.5) * cellSize;
      const wz = bounds.minZ + (r + 0.5) * cellSize;
      for (const obs of obstacles) {
        const hw = obs.w * 0.5 + padding;
        const hd = obs.d * 0.5 + padding;
        if (Math.abs(wx - obs.x) <= hw && Math.abs(wz - obs.z) <= hd) {
          blocked[r * cols + c] = 1;
          break;
        }
      }
    }
  }

  return { minX: bounds.minX, minZ: bounds.minZ, cols, rows, cellSize, blocked };
}

function worldToCell(grid: NavGrid, pos: Vec2): { c: number; r: number } {
  const c = Math.max(0, Math.min(grid.cols - 1, Math.floor((pos.x - grid.minX) / grid.cellSize)));
  const r = Math.max(0, Math.min(grid.rows - 1, Math.floor((pos.z - grid.minZ) / grid.cellSize)));
  return { c, r };
}

function cellToWorld(grid: NavGrid, c: number, r: number): Vec2 {
  return {
    x: grid.minX + (c + 0.5) * grid.cellSize,
    z: grid.minZ + (r + 0.5) * grid.cellSize,
  };
}

function isCellBlocked(grid: NavGrid, c: number, r: number): boolean {
  if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return true;
  return grid.blocked[r * grid.cols + c] === 1;
}

/**
 * Encontra a célula caminhável mais próxima de um ponto (busca em anéis até raio 6).
 */
export function findNearestWalkable(grid: NavGrid, pos: Vec2): Vec2 {
  const start = worldToCell(grid, pos);
  if (!isCellBlocked(grid, start.c, start.r)) {
    return pos;
  }

  let bestC = -1;
  let bestR = -1;
  let bestDistSq = Infinity;
  for (let rad = 1; rad <= 6; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = start.c + dc;
        const nr = start.r + dr;
        if (!isCellBlocked(grid, nc, nr)) {
          const dSq = dc * dc + dr * dr;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestC = nc;
            bestR = nr;
          }
        }
      }
    }
    if (bestC !== -1) return cellToWorld(grid, bestC, bestR);
  }
  return pos;
}

function lineClearOnGrid(grid: NavGrid, a: Vec2, b: Vec2): boolean {
  const dist = distance2D(a, b);
  const steps = Math.max(2, Math.ceil(dist / (grid.cellSize * 0.45)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
    const cell = worldToCell(grid, p);
    if (isCellBlocked(grid, cell.c, cell.r)) return false;
  }
  return true;
}

const ASTAR_DIRS: Array<[number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

/**
 * A* clássico em grade 8-direções (sem cortar quinas bloqueadas) + simplificação de linha reta.
 */
export function findPathAStar(grid: NavGrid, startPos: Vec2, goalPos: Vec2): Vec2[] {
  const safeStart = findNearestWalkable(grid, startPos);
  const safeGoal = findNearestWalkable(grid, goalPos);

  if (lineClearOnGrid(grid, startPos, safeGoal)) {
    return [safeGoal];
  }

  const start = worldToCell(grid, safeStart);
  const goal = worldToCell(grid, safeGoal);
  const total = grid.cols * grid.rows;

  const startIdx = start.r * grid.cols + start.c;
  const goalIdx = goal.r * grid.cols + goal.c;
  if (startIdx === goalIdx) return [safeGoal];

  const gScore = new Float32Array(total);
  const fScore = new Float32Array(total);
  const cameFrom = new Int32Array(total);
  const state = new Uint8Array(total); // 0 = unseen, 1 = open, 2 = closed
  gScore.fill(Infinity);
  fScore.fill(Infinity);
  cameFrom.fill(-1);

  const open: number[] = [startIdx];
  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(goal.c - start.c, goal.r - start.r);
  state[startIdx] = 1;

  let iterations = 0;
  let closestIdx = startIdx;
  let closestH = fScore[startIdx];

  while (open.length > 0 && iterations < 1200) {
    iterations++;
    // Extrai o menor fScore
    let bestPos = 0;
    for (let i = 1; i < open.length; i++) {
      if (fScore[open[i]] < fScore[open[bestPos]]) bestPos = i;
    }
    const current = open[bestPos];
    open.splice(bestPos, 1);

    if (current === goalIdx) {
      closestIdx = goalIdx;
      break;
    }
    state[current] = 2;

    const cc = current % grid.cols;
    const cr = Math.floor(current / grid.cols);

    for (const [dc, dr, cost] of ASTAR_DIRS) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (isCellBlocked(grid, nc, nr)) continue;
      // Evita cortar quinas em diagonais
      if (dc !== 0 && dr !== 0) {
        if (isCellBlocked(grid, cc + dc, cr) || isCellBlocked(grid, cc, cr + dr)) {
          continue;
        }
      }
      const nIdx = nr * grid.cols + nc;
      if (state[nIdx] === 2) continue;

      const tentativeG = gScore[current] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        const h = Math.hypot(goal.c - nc, goal.r - nr);
        fScore[nIdx] = tentativeG + h;
        if (h < closestH) {
          closestH = h;
          closestIdx = nIdx;
        }
        if (state[nIdx] !== 1) {
          open.push(nIdx);
          state[nIdx] = 1;
        }
      }
    }
  }

  // Reconstrói caminho do nó alcançado mais próximo até o início
  const raw: Vec2[] = [];
  let cur = closestIdx;
  while (cur !== -1 && cur !== startIdx) {
    const c = cur % grid.cols;
    const r = Math.floor(cur / grid.cols);
    raw.push(cellToWorld(grid, c, r));
    cur = cameFrom[cur];
  }
  raw.reverse();
  if (raw.length === 0) return [safeGoal];
  if (closestIdx === goalIdx) {
    raw[raw.length - 1] = safeGoal;
  }

  // Simplificação gulosa (remove nós intermediários quando há linha reta livre)
  const smooth: Vec2[] = [];
  let anchor: Vec2 = startPos;
  let i = 0;
  while (i < raw.length) {
    let furthest = i;
    for (let j = raw.length - 1; j > i; j--) {
      if (lineClearOnGrid(grid, anchor, raw[j])) {
        furthest = j;
        break;
      }
    }
    smooth.push(raw[furthest]);
    anchor = raw[furthest];
    i = furthest + 1;
  }

  return smooth;
}
