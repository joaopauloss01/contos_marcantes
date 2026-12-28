import { PHASE_01_THIEVES } from '../core/levels/phase01_thieves';
import { getWord, renderSyllableBadgeHTML, renderWordHTML } from '../core/literacy';
import type {
  BackpackColor,
  GameSnapshot,
  ProtagonistId,
  ReadingLevel,
  SaveState,
  SkillId,
} from '../core/types';
import type { GameEngine } from '../game/gameEngine';

/**
 * Controla toda a camada de interface (Tela inicial, HUD educativo, Susto lúdico e Diário de Coragem).
 */
export class HudController {
  private titleScreen = document.getElementById('screen-title') as HTMLElement;
  private hud = document.getElementById('hud') as HTMLElement;
  private modalCaught = document.getElementById('modal-caught') as HTMLElement;
  private modalDiary = document.getElementById('modal-diary') as HTMLElement;

  private playerNameInput = document.getElementById('input-player-name') as HTMLInputElement;
  private hudPortrait = document.getElementById('hud-portrait') as HTMLElement;
  private hudName = document.getElementById('hud-name') as HTMLElement;
  private hudStaminaFill = document.getElementById('hud-stamina-fill') as HTMLElement;
  private hudProgressLabel = document.getElementById('hud-progress-label') as HTMLElement;
  private hudBannerWord = document.getElementById('hud-banner-word') as HTMLElement;
  private hudBannerSub = document.getElementById('hud-banner-sub') as HTMLElement;
  private hudCoverPill = document.getElementById('hud-cover-pill') as HTMLElement;
  private hudHandSlot = document.getElementById('hud-hand-slot') as HTMLElement;
  private hudHandIcon = document.getElementById('hud-hand-icon') as HTMLElement;
  private hudHandWord = document.getElementById('hud-hand-word') as HTMLElement;
  private audioBtn = document.getElementById('btn-toggle-audio') as HTMLButtonElement;
  private caughtTip = document.getElementById('caught-tip') as HTMLElement;
  private dangerVignette = document.getElementById('danger-vignette') as HTMLElement;
  private browserVoiceChk = document.getElementById('chk-browser-voice') as HTMLInputElement;

  private diaryStamp = document.getElementById('diary-stamp') as HTMLElement;
  private diaryContent = document.getElementById('diary-content') as HTMLElement;
  private diaryVictoryActions = document.getElementById('diary-victory-actions') as HTMLElement;

  private lastSnapshot: GameSnapshot | null = null;
  private lastSave: SaveState | null = null;
  private diaryOpenManual = false;
  private lastRenderedBannerKey = '';
  private lastReadingLevel: ReadingLevel = 'syllables';

  constructor(private readonly engine: GameEngine) {
    this.bindEvents();
    this.engine.subscribe((snap, save) => this.render(snap, save));
  }

  private bindEvents(): void {
    // Protagonista
    document.querySelectorAll<HTMLButtonElement>('[data-protagonist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.protagonist as ProtagonistId;
        this.engine.updateProfile({ protagonistId: id });
      });
    });

    // Cor da mochila
    document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.color as BackpackColor;
        this.engine.updateProfile({ backpackColor: color });
      });
    });

    // Nome
    this.playerNameInput.addEventListener('input', () => {
      this.engine.updateProfile({ playerName: this.playerNameInput.value.trim() });
    });

    // Nível de leitura
    document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const level = btn.dataset.level as ReadingLevel;
        this.engine.updateProfile({ readingLevel: level });
      });
    });

    // Fallback opcional de voz do navegador
    this.browserVoiceChk.addEventListener('change', () => {
      this.engine.updateProfile({ browserVoiceFallback: this.browserVoiceChk.checked });
    });

    // Botões principais da tela inicial
    document.getElementById('btn-start-prologue')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.engine.startLevel('prologue');
    });
    document.getElementById('btn-start-phase1')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.engine.startLevel('phase01');
    });
    document.getElementById('btn-open-diary-title')?.addEventListener('click', () => {
      this.diaryOpenManual = true;
      this.renderDiary();
      this.modalDiary.classList.remove('hidden');
    });

    // Botões HUD
    this.audioBtn.addEventListener('click', () => this.engine.toggleAudio());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.engine.restartLevel());
    document.getElementById('btn-menu')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.engine.goToTitle();
    });
    document.getElementById('btn-open-diary-hud')?.addEventListener('click', () => {
      this.diaryOpenManual = true;
      this.renderDiary();
      this.modalDiary.classList.remove('hidden');
    });
    document.getElementById('hud-literacy-banner')?.addEventListener('click', () => {
      if (this.lastSnapshot) {
        this.engine.speakWord(this.lastSnapshot.bannerWordKey);
      }
    });

    // Habilidades
    document.getElementById('btn-skill-crouch')?.addEventListener('click', () => this.engine.toggleCrouch());
    document.getElementById('btn-skill-sneak')?.addEventListener('click', () => this.engine.toggleSneak());
    const runBtn = document.getElementById('btn-skill-run');
    runBtn?.addEventListener('pointerdown', () => this.engine.setVirtualRun(true));
    runBtn?.addEventListener('pointerup', () => this.engine.setVirtualRun(false));
    runBtn?.addEventListener('pointerleave', () => this.engine.setVirtualRun(false));
    document.getElementById('btn-skill-jump')?.addEventListener('click', () => this.engine.triggerJump());
    document.getElementById('btn-skill-throw')?.addEventListener('click', () => this.engine.triggerThrowButton());

    // D-pad virtual
    document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) => {
      const dir = btn.dataset.dir;
      const move = (active: boolean) => {
        if (!active) {
          this.engine.setVirtualMove(0, 0);
          return;
        }
        if (dir === 'up') this.engine.setVirtualMove(0, -1);
        else if (dir === 'down') this.engine.setVirtualMove(0, 1);
        else if (dir === 'left') this.engine.setVirtualMove(-1, 0);
        else if (dir === 'right') this.engine.setVirtualMove(1, 0);
      };
      btn.addEventListener('pointerdown', () => move(true));
      btn.addEventListener('pointerup', () => move(false));
      btn.addEventListener('pointerleave', () => move(false));
      btn.addEventListener('pointercancel', () => move(false));
    });

    // Modal Susto Lúdico
    document.getElementById('btn-retry-caught')?.addEventListener('click', () => this.engine.restartLevel());
    document.getElementById('btn-caught-menu')?.addEventListener('click', () => this.engine.goToTitle());

    // Modal Diário
    document.getElementById('btn-close-diary')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
    });
    document.getElementById('btn-diary-replay')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
      this.engine.startLevel('phase01');
    });
    document.getElementById('btn-diary-menu')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
      this.engine.goToTitle();
    });
  }

  private render(snap: GameSnapshot, save: SaveState): void {
    this.lastSnapshot = snap;
    this.lastSave = save;
    const { profile } = save;

    // Atualiza seletores da tela inicial
    document.querySelectorAll<HTMLButtonElement>('[data-protagonist]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.protagonist === profile.protagonistId);
    });
    document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.color === profile.backpackColor);
    });
    document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.level === profile.readingLevel);
    });
    if (document.activeElement !== this.playerNameInput && this.playerNameInput.value !== profile.playerName) {
      this.playerNameInput.value = profile.playerName;
    }
    this.browserVoiceChk.checked = profile.browserVoiceFallback;

    // Borda vermelha suave pulsando quando a lanterna toca na criança
    if (snap.screen === 'playing' && snap.maxAlertLevel > 0.25) {
      this.dangerVignette.style.opacity = String(Math.min(0.92, (snap.maxAlertLevel - 0.2) * 1.15));
    } else {
      this.dangerVignette.style.opacity = '0';
    }

    // Controle de visibilidade das telas
    this.titleScreen.classList.toggle('hidden', snap.screen !== 'title');
    this.hud.classList.toggle('hidden', snap.screen !== 'playing');
    this.modalCaught.classList.toggle('hidden', snap.screen !== 'caught');

    if (snap.screen === 'victory') {
      this.renderDiary();
      this.modalDiary.classList.remove('hidden');
    } else if (!this.diaryOpenManual) {
      this.modalDiary.classList.add('hidden');
    }

    // Atualiza HUD
    const defaultName = profile.protagonistId === 'leo' ? 'LÉO' : 'LIA';
    this.hudPortrait.textContent = profile.protagonistId === 'leo' ? '👦' : '👧';
    this.hudName.textContent = profile.playerName ? profile.playerName.toUpperCase() : defaultName;
    this.hudStaminaFill.style.width = `${snap.stamina}%`;
    this.audioBtn.textContent = snap.muted ? '🔇' : '🔊';

    this.hudProgressLabel.textContent =
      snap.level.number === 0
        ? 'Prólogo'
        : `Fase ${snap.level.number} / ${snap.level.totalPhases}`;

    // Faixa de alfabetização
    const bannerSig = `${snap.bannerWordKey}|${snap.bannerCustomText ?? ''}|${profile.readingLevel}|${snap.level.id}`;
    if (bannerSig !== this.lastRenderedBannerKey || this.lastReadingLevel !== profile.readingLevel) {
      this.lastRenderedBannerKey = bannerSig;
      this.lastReadingLevel = profile.readingLevel;
      this.hudBannerWord.innerHTML = renderWordHTML(snap.bannerWordKey, profile.readingLevel, {
        showIcon: true,
        includeSentence: profile.readingLevel === 'sentences',
      });
      this.hudBannerSub.textContent = snap.bannerCustomText ?? snap.level.hintText;
    }

    // Pílula de cobertura
    if (snap.hiddenInCover) {
      this.hudCoverPill.classList.remove('hidden');
      this.hudCoverPill.innerHTML = `🛡️ ${renderSyllableBadgeHTML('escondido', profile.readingLevel)}`;
    } else {
      this.hudCoverPill.classList.add('hidden');
    }

    // Botões de habilidade visíveis conforme a fase
    const skillLabelMap: Record<SkillId, { id: string; wordKey: string }> = {
      crouch: { id: 'lbl-crouch', wordKey: 'abaixar' },
      sneak: { id: 'lbl-sneak', wordKey: 'silencio' },
      run: { id: 'lbl-run', wordKey: 'correr' },
      jump: { id: 'lbl-jump', wordKey: 'pular' },
      throw: { id: 'lbl-throw', wordKey: 'jogar' },
      whistle: { id: 'lbl-whistle', wordKey: 'aqui' },
      mimic: { id: 'lbl-mimic', wordKey: 'aqui' },
      hit: { id: 'lbl-hit', wordKey: 'aqui' },
    };

    document.querySelectorAll<HTMLButtonElement>('.skill-btn').forEach((btn) => {
      const skill = btn.dataset.skill as SkillId;
      btn.classList.toggle('hidden', !snap.level.activeSkills.includes(skill));
      const meta = skillLabelMap[skill];
      const lbl = document.getElementById(meta.id);
      if (lbl) lbl.innerHTML = renderSyllableBadgeHTML(meta.wordKey, profile.readingLevel);
    });

    document.getElementById('btn-skill-crouch')?.classList.toggle('active', snap.crouching);
    document.getElementById('btn-skill-sneak')?.classList.toggle('active', snap.sneaking);
    document.getElementById('btn-skill-run')?.classList.toggle('active', snap.running);
    const throwBtn = document.getElementById('btn-skill-throw');
    throwBtn?.classList.toggle('disabled', !snap.holdingStone);
    throwBtn?.classList.toggle('aiming', snap.aimingThrow);

    // Mão / Inventário
    this.hudHandSlot.classList.toggle('has-item', snap.holdingStone);
    if (snap.holdingStone) {
      this.hudHandIcon.textContent = '🪨';
      this.hudHandWord.innerHTML = renderSyllableBadgeHTML('pedra', profile.readingLevel);
    } else {
      this.hudHandIcon.textContent = '✋';
      this.hudHandWord.textContent = 'Vazia';
    }

    // Dica de susto lúdico
    if (snap.screen === 'caught') {
      this.caughtTip.textContent = snap.level.caughtHint;
    }
  }

  private renderDiary(): void {
    const save = this.lastSave;
    const entry = PHASE_01_THIEVES.diaryEntry;
    if (!save || !entry) return;

    const unlocked = save.unlockedDiaryPhases.includes(1);
    const level = save.profile.readingLevel;
    this.diaryStamp.textContent = unlocked
      ? `Página 1 de 11 • Conquistada!`
      : `Página 1 de 11 • Bloqueada`;

    if (!unlocked) {
      this.diaryContent.innerHTML = `
        <div class="diary-locked">
          <div style="font-size:2.4rem;margin-bottom:8px;">🔒</div>
          <p>Conclua a <strong>Fase 1 — Os Ladrões do Beco</strong> para desbloquear a primeira figurinha, as palavras aprendidas e a dica de segurança!</p>
        </div>
      `;
      this.diaryVictoryActions.classList.add('hidden');
      return;
    }

    this.diaryVictoryActions.classList.remove('hidden');
    const wordsHtml = entry.wordKeys
      .map((wk) => {
        const w = getWord(wk);
        return `
          <button type="button" class="diary-word-card" data-speak="${wk}">
            ${renderWordHTML(wk, level, { showIcon: true })}
            <span style="margin-left:auto;font-size:0.9rem;opacity:0.75;" aria-label="Ouvir ${w.word}">🔊</span>
          </button>
        `;
      })
      .join('');

    this.diaryContent.innerHTML = `
      <div class="diary-sticker">
        <div class="diary-sticker-emoji" aria-hidden="true">${entry.badgeEmoji}</div>
        <div>
          <h3>${entry.title}</h3>
          <p>${entry.badgeSubtitle}</p>
        </div>
      </div>

      <div class="diary-words-grid">
        ${wordsHtml}
      </div>

      <div class="diary-tip-box">
        <strong>🛡️ Dica de Segurança:</strong>
        <p>${level === 'syllables' ? entry.safetyTipSyllables : entry.safetyTip}</p>
      </div>
    `;

    this.diaryContent.querySelectorAll<HTMLButtonElement>('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.speak;
        if (key) this.engine.speakWord(key);
      });
    });
  }
}
