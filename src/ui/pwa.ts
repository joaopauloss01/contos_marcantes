import { getGraphicsMode, isMobileDevice, setGraphicsMode, syncGraphicsBodyClass } from '../render/graphicsConfig';
import { voicePlayer } from '../render/voicePlayer';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * Gerencia:
 * - Registro do Service Worker (PWA instalável e cache rápido no celular);
 * - Botão "Instalar no celular" (Android `beforeinstallprompt` + dica clara para iPhone/Safari);
 * - Botão de Tela Cheia + tentativa automática de girar para paisagem no Android;
 * - Alternador "Modo Leve (mais rápido no celular)".
 */
export function setupPwaAndMobileUi(onGraphicsChanged: () => void): void {
  syncGraphicsBodyClass();

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          // Procura versão nova ao abrir (o navegador sozinho demora) e ao voltar para o app
          void reg.update().catch(() => {});
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') void reg.update().catch(() => {});
          });
        })
        .catch(() => {
          // Ignora silenciosamente se SW for bloqueado em preview local
        });
    });
  }

  // Ao sair do app, a fala não pode continuar tocando com a tela apagada
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') voicePlayer.stop();
  });

  // ---- Instalação PWA ----
  const installBtn = document.getElementById('btn-install-pwa') as HTMLButtonElement | null;
  const installTip = document.getElementById('pwa-install-tip') as HTMLElement | null;
  const installTipText = document.getElementById('pwa-install-tip-text') as HTMLElement | null;
  const installTipClose = document.getElementById('btn-close-pwa-tip') as HTMLButtonElement | null;

  const isStandalone =
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((navigator as { standalone?: boolean }).standalone);

  let deferredPrompt: BeforeInstallPromptEvent | null = null;

  if (installBtn && isStandalone) {
    installBtn.classList.add('hidden');
  }

  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    deferredPrompt = ev as BeforeInstallPromptEvent;
    if (installBtn && !isStandalone) {
      installBtn.classList.remove('hidden');
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installBtn?.classList.add('hidden');
    installTip?.classList.add('hidden');
  });

  installBtn?.addEventListener('click', async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch {
        // ignorar
      }
      deferredPrompt = null;
      return;
    }

    if (installTip && installTipText) {
      const isIos = /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
      installTipText.textContent = isIos
        ? 'No iPhone/iPad: toque no botão Compartilhar (quadrado com seta para cima) e escolha "Adicionar à Tela de Início".'
        : 'No navegador do celular: toque nos 3 pontinhos (⋮) lá em cima e escolha "Instalar aplicativo" ou "Adicionar à tela inicial".';
      installTip.classList.remove('hidden');
    }
  });

  installTipClose?.addEventListener('click', () => {
    installTip?.classList.add('hidden');
  });

  // ---- Tela Cheia / Girar para paisagem ----
  const fullscreenBtn = document.getElementById('btn-fullscreen') as HTMLButtonElement | null;
  const fullscreenTitleBtn = document.getElementById('btn-fullscreen-title') as HTMLButtonElement | null;

  const toggleFullscreen = async (): Promise<void> => {
    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };

    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        if (docEl.requestFullscreen) await docEl.requestFullscreen({ navigationUI: 'hide' });
        else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();

        if (isMobileDevice()) {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (mode: string) => Promise<void>;
          };
          await orientation?.lock?.('landscape').catch(() => {
            // Navegador/iOS pode não permitir travar orientação — segue normal
          });
        }
      }
    } catch {
      // Fullscreen indisponível (ex.: Safari iPhone em aba normal)
    }
  };

  fullscreenBtn?.addEventListener('click', () => void toggleFullscreen());
  fullscreenTitleBtn?.addEventListener('click', () => void toggleFullscreen());

  // Esconde botão de tela cheia se API não existe (ex.: iPhone Safari fora do PWA)
  const canFullscreen =
    Boolean(document.documentElement.requestFullscreen) ||
    Boolean((document.documentElement as HTMLElement & { webkitRequestFullscreen?: unknown }).webkitRequestFullscreen);
  if (!canFullscreen) {
    fullscreenBtn?.classList.add('hidden');
    fullscreenTitleBtn?.classList.add('hidden');
  }

  // ---- Seletor de Modo Leve ----
  const liteChk = document.getElementById('chk-lite-gfx') as HTMLInputElement | null;
  if (liteChk) {
    liteChk.checked = getGraphicsMode() === 'lite';
    liteChk.addEventListener('change', () => {
      setGraphicsMode(liteChk.checked ? 'lite' : 'high');
      onGraphicsChanged();
    });
  }
}
