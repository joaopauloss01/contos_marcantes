import type { ObstacleDef, ObstacleKind, StreetLightDef } from '../types';

/** Obstáculo que esconde a criança abaixada. */
export const cover = (id: string, kind: ObstacleKind, x: number, z: number, w: number, d: number, height: number, extra: Partial<ObstacleDef> = {}): ObstacleDef => ({
  id, kind, x, z, w, d, height, blocksVision: true, lowCover: true, ...extra,
});

/** Obstáculo alto: ninguém vê através dele. */
export const solid = (id: string, kind: ObstacleKind, x: number, z: number, w: number, d: number, height: number, extra: Partial<ObstacleDef> = {}): ObstacleDef =>
  cover(id, kind, x, z, w, d, height, { lowCover: false, ...extra });

/** Obstáculo que não tapa a visão e só se passa pulando. */
export const hop = (id: string, kind: ObstacleKind, x: number, z: number, w: number, d: number, height: number, extra: Partial<ObstacleDef> = {}): ObstacleDef =>
  cover(id, kind, x, z, w, d, height, { blocksVision: false, lowCover: false, jumpable: true, ...extra });

/** Paredes em volta do mapa, com a abertura da saída no lado norte. */
export function frame(o: { halfW: number; south: number; north: number; gapX: number; gapW: number; height: number; color: string }): ObstacleDef[] {
  const { halfW, south, north, gapX, gapW, height, color } = o;
  const depth = south - north;
  const wall = (id: string, x: number, z: number, w: number, d: number): ObstacleDef => solid(id, 'wall', x, z, w, d, height, { color });
  const leftW = gapX - gapW * 0.5 + halfW;
  const rightW = halfW - gapX - gapW * 0.5;
  return [
    wall('frame-l', -halfW - 0.6, south - depth * 0.5, 1.2, depth + 2),
    wall('frame-r', halfW + 0.6, south - depth * 0.5, 1.2, depth + 2),
    wall('frame-s', 0, south + 0.6, halfW * 2 + 2.4, 1.2),
    wall('frame-nl', -halfW + leftW * 0.5, north + 0.2, leftW, 1.2),
    wall('frame-nr', halfW - rightW * 0.5, north + 0.2, rightW, 1.2),
  ];
}

export const pole = (x: number, z: number, color = '#fcd34d', intensity = 20, extra: Partial<StreetLightDef> = {}): StreetLightDef => ({
  x, z, color, intensity, distance: 17, hasPole: true, armDirX: x < 0 ? 1 : -1, ...extra,
});

/** Lâmpada de teto ou de parede, sem poste. */
export const lamp = (x: number, z: number, color: string, intensity = 20): StreetLightDef => ({ x, z, color, intensity, distance: 16 });
