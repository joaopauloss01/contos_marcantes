import { voicePlayer } from '../render/voicePlayer';

/** Evento do Chrome/Android que permite abrir a janela de instalação. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STEPS = {
  ios: [
    'Abra esta página no Safari.',
    'Toque no botão Compartilhar (quadrado com uma seta para cima). Se ele não aparecer, toque antes nos três pontinhos.',
    'Escolha "Adicionar à Tela de Início" e deixe "Abrir como app web" ligado, se aparecer.',
    'Toque em "Adicionar".',
  ],
  android: [
    'Abra esta página no Chrome.',
    'Toque nos três pontinhos, no canto de cima.',
    'Escolha "Instalar app" ou "Adicionar à tela inicial".',
    'Confirme em "Instalar".',
  ],
};

function isInstalled(): boolean {
  return (
    window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectPhone(): keyof typeof STEPS | null {
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  // O iPad se apresenta como Mac, mas só ele tem tela de toque
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  return null;
}

function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        // O app pode ficar dias aberto em segundo plano: procura versão nova ao voltar
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void reg.update().catch(() => {});
        });
      })
      .catch(() => {
        // Sem service worker o jogo continua funcionando, só que com internet
      });
  });
}

function setupInstallButton(): void {
  const btn = document.getElementById('btn-install-app');
  const steps = document.getElementById('install-steps');
  const phone = detectPhone();
  if (!btn || !steps || isInstalled()) return;

  let promptEvent: InstallPromptEvent | null = null;
  if (phone) {
    btn.classList.remove('hidden');
    for (const text of STEPS[phone]) {
      const li = document.createElement('li');
      li.textContent = text;
      steps.append(li);
    }
  }

  window.addEventListener('beforeinstallprompt', (ev) => {
    ev.preventDefault();
    promptEvent = ev as InstallPromptEvent;
    btn.classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    btn.classList.add('hidden');
    steps.classList.add('hidden');
  });

  btn.addEventListener('click', () => {
    if (promptEvent) {
      const ev = promptEvent;
      promptEvent = null; // o navegador só deixa usar cada evento uma vez
      void ev.prompt();
      if (!phone) btn.classList.add('hidden');
      return;
    }
    const hidden = steps.classList.toggle('hidden');
    btn.setAttribute('aria-expanded', String(!hidden));
    if (!hidden) steps.scrollIntoView({ block: 'nearest' });
  });
}

/** Tudo que faz o jogo se comportar como aplicativo instalado. */
export function enableInstallableApp(): void {
  registerServiceWorker();
  setupInstallButton();
  // Ao sair do app, a fala não pode continuar tocando com a tela apagada
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') voicePlayer.stop();
  });
}
