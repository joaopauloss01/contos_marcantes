export type GraphicsMode = 'lite' | 'high';

const STORAGE_KEY = 'contos_marcantes_gfx_mode_v1';

/** Detecta se o acesso está sendo feito em celular/tablet (toque / tela compacta). */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  const smallSide = Math.min(window.screen?.width || window.innerWidth, window.screen?.height || window.innerHeight) <= 900;
  return coarse || uaMobile || smallSide;
}

export function getGraphicsMode(): GraphicsMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'lite' || saved === 'high') return saved;
  } catch {
    // localStorage indisponível
  }
  return isMobileDevice() ? 'lite' : 'high';
}

export function setGraphicsMode(mode: GraphicsMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // ignorar
  }
  syncGraphicsBodyClass(mode);
}

export function isLiteMode(): boolean {
  return getGraphicsMode() === 'lite';
}

export function syncGraphicsBodyClass(mode: GraphicsMode = getGraphicsMode()): void {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('lite-gfx', mode === 'lite');
}
