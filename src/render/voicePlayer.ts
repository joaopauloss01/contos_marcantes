import { speakPtBR, stopSpeech } from '../core/literacy';
import { VOICE_CLIPS } from '../core/voiceCatalog';

/**
 * Reprodutor de vozes MP3 reais (/audio/pt-br/<filename>).
 *
 * Lê uma única vez `/audio/pt-br/manifest.json` ({ available: string[] }).
 * - Se o arquivo estiver listado, toca o MP3 real com voz natural brasileira.
 * - Se NÃO estiver listado, não faz nenhum request HTTP (ZERO erros 404 no console!)
 *   e não força a voz robótica do navegador automaticamente.
 * - O fallback `speechSynthesis` só fala se o usuário clicar manualmente numa palavra
 *   ou ativar a opção "Voz temporária do navegador".
 */
class VoicePlayer {
  private available = new Set<string>();
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private currentAudio: HTMLAudioElement | null = null;

  public async init(): Promise<void> {
    if (this.loaded) return;
    if (this.loadingPromise) return this.loadingPromise;
    this.loadingPromise = (async () => {
      try {
        const res = await fetch('/audio/pt-br/manifest.json', { cache: 'no-cache' });
        if (res.ok) {
          const data = (await res.json()) as { available?: unknown };
          if (Array.isArray(data.available)) {
            for (const f of data.available) {
              if (typeof f === 'string') this.available.add(f);
            }
          }
        }
      } catch {
        // Sem manifest ainda — segue silencioso sem erros
      } finally {
        this.loaded = true;
      }
    })();
    return this.loadingPromise;
  }

  public stop(): void {
    if (this.currentAudio) {
      try {
        this.currentAudio.pause();
        this.currentAudio.currentTime = 0;
      } catch {
        // ignorar
      }
      this.currentAudio = null;
    }
    stopSpeech();
  }

  public playClip(
    clipId: string,
    opts: {
      audioEnabled: boolean;
      allowBrowserFallback: boolean;
      fallbackText?: string;
    }
  ): void {
    if (!opts.audioEnabled) return;
    const clip = VOICE_CLIPS[clipId];
    const filename = clip?.filename;

    this.stop();

    const speakFallback = (): void => {
      if (!opts.allowBrowserFallback) return;
      const text = opts.fallbackText ?? clip?.text;
      if (text) speakPtBR(text, true);
    };

    if (filename && this.available.has(filename)) {
      const audio = new Audio(`/audio/pt-br/${filename}`);
      this.currentAudio = audio;
      void audio.play().catch((err: unknown) => {
        // Outra fala já começou, ou o navegador bloqueou o som antes do primeiro toque
        if (this.currentAudio !== audio) return;
        if (err instanceof DOMException && (err.name === 'AbortError' || err.name === 'NotAllowedError')) return;
        // O arquivo não carregou (por exemplo, sem internet)
        speakFallback();
      });
      return;
    }

    speakFallback();
  }

  public playWord(
    wordKey: string,
    opts: { audioEnabled: boolean; isManualClick: boolean; browserFallbackEnabled: boolean; spokenText: string }
  ): void {
    this.playClip(`word_${wordKey}`, {
      audioEnabled: opts.isManualClick ? true : opts.audioEnabled,
      allowBrowserFallback: opts.isManualClick || opts.browserFallbackEnabled,
      fallbackText: opts.spokenText,
    });
  }
}

export const voicePlayer = new VoicePlayer();
