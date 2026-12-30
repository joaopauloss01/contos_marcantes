import { PHASES } from '../core/levels';
import { getWord, renderSyllableBadgeHTML } from '../core/literacy';
import type { ReadingLevel, SaveState } from '../core/types';
import type { GameEngine } from '../game/gameEngine';
import { VOICE_CLIPS } from '../core/voiceCatalog';

type Step = 'welcome' | 'cards' | 'dial' | 'reunion' | 'ending';

/** Cartões da mini-interação: só os dois primeiros são da família. */
const CARDS: Array<{ wordKey: string; correct: boolean }> = [
  { wordKey: 'lobo', correct: false },
  { wordKey: 'mae', correct: true },
  { wordKey: 'bolha', correct: false },
  { wordKey: 'pai', correct: true },
];

/** Número de brincadeira, curto para a criança copiar do cartão. */
const HOME_NUMBER = '2583';

const clipText = (id: string): string => VOICE_CLIPS[id]?.text ?? '';

/**
 * Epílogo — A Delegacia e o Reencontro. História ilustrada em cinco passos:
 * Helena recebe a criança, a criança escolhe os cartões dos pais, disca o número,
 * o sol nasce com o abraço e o Diário aparece completo.
 */
export class Epilogue {
  private readonly root: HTMLElement;
  private readonly picked = new Set<string>();
  private dialed = '';
  private save: SaveState | null = null;

  constructor(
    private readonly engine: GameEngine,
    private readonly onClose: () => void
  ) {
    this.root = document.createElement('section');
    this.root.id = 'epilogue';
    this.root.className = 'epilogue hidden';
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', 'Final da história: a Delegacia');
    document.getElementById('app')?.appendChild(this.root);
    this.root.addEventListener('click', (ev) => this.onClick(ev));
    document.addEventListener('keydown', (ev) => this.onKeyDown(ev));
  }

  public open(save: SaveState): void {
    this.save = save;
    this.picked.clear();
    this.dialed = '';
    this.root.classList.remove('hidden');
    this.show('welcome');
  }

  private onKeyDown(ev: KeyboardEvent): void {
    if (this.root.classList.contains('hidden') || ev.key !== 'Tab') return;
    const focusables = Array.from(
      this.root.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (ev.shiftKey && (active === first || !this.root.contains(active))) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && (active === last || !this.root.contains(active))) {
      ev.preventDefault();
      first.focus();
    }
  }

  private onClick(ev: MouseEvent): void {
    const btn = (ev.target as HTMLElement).closest('button');
    if (!btn) return;
    const { go, card, digit, speak } = btn.dataset;
    if (go === 'close') {
      this.root.classList.add('hidden');
      this.onClose();
    } else if (go) this.show(go as Step);
    else if (speak) this.engine.speakWord(speak);
    else if (card) this.pickCard(btn, card);
    else if (digit) this.pressDigit(digit);
  }

  private pickCard(btn: HTMLButtonElement, wordKey: string): void {
    this.engine.speakWord(wordKey);
    if (!CARDS.find((c) => c.wordKey === wordKey)?.correct) {
      btn.classList.add('wrong');
      this.setHint('Esse não é da sua família! Procure a MÃE e o PAI.');
      window.setTimeout(() => btn.classList.remove('wrong'), 600);
      return;
    }
    this.picked.add(wordKey);
    btn.classList.add('right');
    if (CARDS.every((c) => !c.correct || this.picked.has(c.wordKey))) {
      this.setHint('Isso! Agora vamos ligar!');
      window.setTimeout(() => this.show('dial'), 900);
    } else {
      this.setHint('Muito bem! Falta mais um.');
    }
  }

  private pressDigit(digit: string): void {
    if (this.dialed.length >= HOME_NUMBER.length) return;
    if (HOME_NUMBER[this.dialed.length] !== digit) {
      this.setHint(`Quase! O próximo número é o ${HOME_NUMBER[this.dialed.length]}.`);
      return;
    }
    this.dialed += digit;
    this.root.querySelectorAll('.epi-number span').forEach((el, i) => el.classList.toggle('done', i < this.dialed.length));
    if (this.dialed === HOME_NUMBER) {
      this.setHint('Trim, trim... Alô? Eles estão vindo!');
      window.setTimeout(() => this.show('reunion'), 1500);
    } else {
      this.setHint('Isso! Continue!');
    }
  }

  private setHint(text: string): void {
    const el = this.root.querySelector('.epi-hint');
    if (el) el.textContent = text;
  }

  private show(step: Step): void {
    // A criança pode ter fechado a tela antes de o passo seguinte chegar
    if (!this.save || this.root.classList.contains('hidden')) return;
    const { profile } = this.save;
    const child = profile.protagonistId === 'leo' ? '👦' : '👧';
    const sunrise = step === 'reunion' || step === 'ending';
    const cast =
      step === 'reunion'
        ? `<span>👩</span><span class="epi-hug">❤️</span><span>${child}</span><span class="epi-hug">❤️</span><span>👨</span>`
        : `<span>👮‍♀️</span><span class="epi-small">${step === 'welcome' ? '🥛' : '☎️'}</span><span>${child}</span>`;
    const scene =
      step === 'ending'
        ? ''
        : `<div class="epi-scene ${sunrise ? 'sunrise' : ''}" aria-hidden="true">
            <div class="epi-window"><i class="epi-sun"></i></div>
            <div class="epi-badge">POLÍCIA</div>
            <div class="epi-cast">${cast}</div>
            <div class="epi-floor"></div>
          </div>`;

    this.root.innerHTML = `<div class="epi-card">${scene}${this.body(step, profile.readingLevel)}</div>`;
    this.root.scrollTop = 0;
    requestAnimationFrame(() => {
      const firstBtn = this.root.querySelector<HTMLButtonElement>('button:not([disabled])');
      firstBtn?.focus();
    });
    const clipId = { welcome: 'epilogue_welcome', cards: 'epilogue_call', dial: 'epilogue_dial', reunion: 'epilogue_reunion', ending: 'epilogue_ending' }[step];
    this.engine.playStoryClip(clipId, clipText(clipId));
  }

  private body(step: Step, level: ReadingLevel): string {
    const speech = (who: string, clipId: string): string =>
      `<p class="epi-speech"><strong>${who}</strong>${clipText(clipId)}</p>`;
    const next = (to: string, label: string): string =>
      `<button type="button" class="btn-primary" data-go="${to}">${label}</button>`;

    switch (step) {
      case 'welcome':
        return `${speech('Policial Helena', 'epilogue_welcome')}${next('cards', '▶ Ligar para casa')}`;
      case 'cards':
        return `${speech('Policial Helena', 'epilogue_call')}
          <div class="epi-cards">${CARDS.map(
            (c) => `<button type="button" class="epi-pick" data-card="${c.wordKey}">
              <span aria-hidden="true">${getWord(c.wordKey).icon}</span>${renderSyllableBadgeHTML(c.wordKey, level)}</button>`
          ).join('')}</div>
          <p class="epi-hint" aria-live="polite">Quais são os cartões da sua família?</p>`;
      case 'dial':
        return `${speech('Policial Helena', 'epilogue_dial')}
          <div class="epi-number">${[...HOME_NUMBER].map((n) => `<span>${n}</span>`).join('')}</div>
          <div class="epi-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-digit="${n}">${n}</button>`).join('')}</div>
          <p class="epi-hint" aria-live="polite">Comece pelo ${HOME_NUMBER[0]}!</p>`;
      case 'reunion':
        return `${speech('Mamãe e Papai', 'epilogue_reunion')}${next('ending', '📓 Ver o Diário completo')}`;
      case 'ending':
        return this.endingHTML(level);
    }
  }

  private endingHTML(level: ReadingLevel): string {
    const unlocked = this.save?.unlockedDiaryPhases ?? [];
    const earned = PHASES.filter((p) => unlocked.includes(p.number));
    const words = [...new Set(earned.flatMap((p) => p.diaryEntry?.wordKeys ?? []))];
    return `<h2>Diário de Coragem</h2>
      <p class="epi-message">${clipText('epilogue_ending')}</p>
      <h3>${earned.length} de ${PHASES.length} figurinhas</h3>
      <div class="epi-stickers">${PHASES.map((p) => {
        const has = unlocked.includes(p.number);
        return `<div class="epi-sticker ${has ? '' : 'locked'}"><span aria-hidden="true">${has ? p.diaryEntry?.badgeEmoji : '🔒'}</span><small>${p.number}. ${p.diaryEntry?.title}</small></div>`;
      }).join('')}</div>
      <h3>${words.length} palavras aprendidas</h3>
      <div class="epi-words">${words
        .map((k) => `<button type="button" data-speak="${k}">${getWord(k).icon} ${renderSyllableBadgeHTML(k, level)}</button>`)
        .join('')}</div>
      <p class="epi-tip"><strong>🛡️ Para lembrar:</strong> se você se perder, procure um policial ou peça ajuda em um lugar seguro. O telefone da Polícia é 190.</p>
      <button type="button" class="btn-primary" data-go="close">🏠 Voltar ao início</button>`;
  }
}
