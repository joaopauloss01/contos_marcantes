import { getGraphicsMode, isMobileDevice, setGraphicsMode, syncGraphicsBodyClass } from '../render/graphicsConfig';
import { voicePlayer } from '../render/voicePlayer';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * A página aberta continua sendo a antiga quando o service worker novo assume.
 * Recarrega sozinha, mas só no menu inicial, para não interromper a partida nem a digitação do nome.
 */
function reloadOnNewVersion(): void {
  if (!('serviceWorker' in navigator)) return;
  // Sem controle anterior é a primeira visita: a página já é a mais nova
  if (!navigator.serviceWorker.controller) return;

  const title = document.getElementById('screen-title');
  let reloading = false;
  const tryReload = (): boolean => {
    const onTitle = title !== null && !title.classList.contains('hidden') && !title.inert;
    if (reloading || !onTitle || document.activeElement?.matches('input[type="text"]')) return false;
    reloading = true;
    window.location.reload();
    return true;
  };

  navigator.serviceWorker.addEventListener(
    'controllerchange',
    () => {
      if (tryReload()) return;
      const timer = window.setInterval(() => {
        if (tryReload()) window.clearInterval(timer);
      }, 1000);
    },
    { once: true }
  );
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
  reloadOnNewVersion();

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

  const docEl = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    webkitExitFullscreen?: () => Promise<void> | void;
  };
  const orientation = screen.orientation as
    | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
    | undefined;
  const isFullscreen = (): boolean => Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

  const enterFullscreen = async (): Promise<void> => {
    if (docEl.requestFullscreen) await docEl.requestFullscreen({ navigationUI: 'hide' });
    else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
  };

  let lockedLandscape = false;
  const toggleFullscreen = async (): Promise<void> => {
    try {
      const wasFullscreen = isFullscreen();
      if (wasFullscreen && !isStandalone) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
        lockedLandscape = false;
        return;
      }
      if (!wasFullscreen) await enterFullscreen();
      if (!isMobileDevice()) return;
      // No app instalado a tela cheia é permanente: o botão só deita e volta a soltar a tela
      if (wasFullscreen && lockedLandscape) {
        orientation?.unlock();
        lockedLandscape = false;
      } else if (orientation?.lock) {
        await orientation.lock('landscape');
        lockedLandscape = true;
      }
    } catch {
      // Tela cheia ou trava de orientação indisponível (ex.: Safari do iPhone)
    }
  };

  fullscreenBtn?.addEventListener('click', () => void toggleFullscreen());
  fullscreenTitleBtn?.addEventListener('click', () => void toggleFullscreen());

  // No Android, o "display: fullscreen" do manifest pode deixar uma faixa na altura da câmera
  // ou manter as barras do sistema. A API de tela cheia ocupa tudo, mas exige um toque.
  if (isStandalone && isMobileDevice()) {
    const fillScreen = (ev: Event): void => {
      const target = ev.target as Element | null;
      // O campo de nome precisa do teclado, e os botões de tela cheia tratam o próprio clique
      if (isFullscreen() || document.activeElement?.matches('input[type="text"]')) return;
      if (target?.closest?.('input, label, #btn-fullscreen, #btn-fullscreen-title')) return;
      void enterFullscreen().catch(() => {});
    };
    document.addEventListener('pointerup', fillScreen, { capture: true });
  }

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
