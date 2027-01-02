import type { Vec2 } from './types';

export const CAMERA_PITCH_MIN = -0.24;
export const CAMERA_PITCH_MAX = 0.30;

export function clampCameraPitch(pitch: number): number {
  if (pitch < CAMERA_PITCH_MIN) return CAMERA_PITCH_MIN;
  if (pitch > CAMERA_PITCH_MAX) return CAMERA_PITCH_MAX;
  return pitch;
}

/** Mantém qualquer ângulo dentro de [-PI, PI]. */
export function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Converte a direção do direcional/teclado na tela em movimento no mundo 3D
 * relativo ao ângulo horizontal atual da câmera (estilo Minecraft em 3ª pessoa).
 *
 * - inputX: +1 direita na tela, -1 esquerda na tela
 * - inputZ: -1 cima/frente na tela, +1 baixo/trás na tela
 * - cameraYaw: 0 = câmera ao sul olhando para -Z; +PI/2 = câmera a leste olhando para -X
 */
export function screenInputToWorldMove(inputX: number, inputZ: number, cameraYaw: number): Vec2 {
  const cos = Math.cos(cameraYaw);
  const sin = Math.sin(cameraYaw);
  const wx = inputX * cos + inputZ * sin;
  const wz = -inputX * sin + inputZ * cos;
  const len = Math.hypot(wx, wz);
  if (len > 1) {
    return { x: wx / len, z: wz / len };
  }
  return { x: wx, z: wz };
}
