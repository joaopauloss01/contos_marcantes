import { PHASE_01_THIEVES } from '../core/levels/phase01_thieves';
import { PHASE_02_MAD_DOG } from '../core/levels/phase02_mad_dog';
import { getWord, renderSyllableBadgeHTML, renderWordHTML } from '../core/literacy';
import type {
  BackpackColor,
  DiaryEntry,
  GameSnapshot,
  LevelId,
  ProtagonistId,
  ReadingLevel,
  SaveState,
  SkillId,
} from '../core/types';
import type { GameEngine } from '../game/gameEngine';

const DIARY_ENTRIES: Record<number, DiaryEntry | undefined> = {
  1: PHASE_01_THIEVES.diaryEntry,
  2: PHASE_02_MAD_DOG.diaryEntry,
};

/**
 * Controla toda a camada de interface:
 * - Tela inicial (com Fase 1 e Fase 2);
 * - HUD educativo e Joystick Virtual 360° multitouch para celular;
 * - Modal de Susto Lúdico contextual;
 * - Diário de Coragem multi-página.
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
  private caughtEmoji = document.getElementById('caught-emoji') as HTMLElement;
  private caughtTitle = document.getElementById('caught-title') as HTMLElement;
  private caughtTip = document.getElementById('caught-tip') as HTMLElement;
  private dangerVignette = document.getElementById('danger-vignette') as HTMLElement;
  private browserVoiceChk = document.getElementById('chk-browser-voice') as HTMLInputElement;

  private diaryStamp = document.getElementById('diary-stamp') as HTMLElement;
  private diaryContent = document.getElementById('diary-content') as HTMLElement;
  private diaryVictoryActions = document.getElementById('diary-victory-actions') as HTMLElement;
  private diaryNextBtn = document.getElementById('btn-diary-next') as HTMLButtonElement;
  private diaryTeaser = document.getElementById('diary-next-teaser') as HTMLElement;

  private joystickEl = document.getElementById('virtual-joystick') as HTMLElement;
  private joystickKnob = document.getElementById('joystick-knob') as HTMLElement;
  private activeJoyPointerId: number | null = null;

  private lastSnapshot: GameSnapshot | null = null;
  private lastSave: SaveState | null = null;
  private diaryOpenManual = false;
  private activeDiaryPage = 1;
  private lastRenderedBannerKey = '';
  private lastReadingLevel: ReadingLevel = 'syllables';

  constructor(private readonly engine: GameEngine) {
    this.bindEvents();
    this.bindJoystick();
    this.engine.subscribe((snap, save) => this.render(snap, save));
  }

  private bindEvents(): void {
    document.querySelectorAll<HTMLButtonElement>('[data-protagonist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.protagonist as ProtagonistId;
        this.engine.updateProfile({ protagonistId: id });
      });
    });

    document.querySelectorAll<HTMLButtonElement>('[data-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.color as BackpackColor;
        this.engine.updateProfile({ backpackColor: color });
      });
    });

    this.playerNameInput.addEventListener('input', () => {
      this.engine.updateProfile({ playerName: this.playerNameInput.value.trim() });
    });

    document.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const level = btn.dataset.level as ReadingLevel;
        this.engine.updateProfile({ readingLevel: level });
      });
    });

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
    document.getElementById('btn-start-phase2')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.engine.startLevel('phase02');
    });
    document.getElementById('btn-open-diary-title')?.addEventListener('click', () => {
      this.diaryOpenManual = true;
      this.renderDiary();
      this.modalDiary.classList.remove('hidden');
    });

    // Evita que toques no HUD disparem arremesso acidental no canvas 3D
    this.hud.addEventListener('pointerdown', (ev) => {
      if ((ev.target as HTMLElement).closest('button, #virtual-joystick, .hud-cluster, .skill-bar, .hand-slot')) {
        ev.stopPropagation();
      }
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
      if (this.lastSnapshot && this.lastSnapshot.level.number > 0) {
        this.activeDiaryPage = this.lastSnapshot.level.number;
      }
      this.renderDiary();
      this.modalDiary.classList.remove('hidden');
    });
    document.getElementById('hud-literacy-banner')?.addEventListener('click', () => {
      if (this.lastSnapshot) {
        this.engine.speakWord(this.lastSnapshot.bannerWordKey);
      }
    });

    // Habilidades (todas como toggle amigável no celular!)
    document.getElementById('btn-skill-crouch')?.addEventListener('click', () => this.engine.toggleCrouch());
    document.getElementById('btn-skill-sneak')?.addEventListener('click', () => this.engine.toggleSneak());
    document.getElementById('btn-skill-run')?.addEventListener('click', () => this.engine.toggleVirtualRun());
    document.getElementById('btn-skill-jump')?.addEventListener('click', () => this.engine.triggerJump());
    document.getElementById('btn-skill-throw')?.addEventListener('click', () => this.engine.triggerThrowButton());

    // Modal Susto Lúdico
    document.getElementById('btn-retry-caught')?.addEventListener('click', () => this.engine.restartLevel());
    document.getElementById('btn-caught-menu')?.addEventListener('click', () => this.engine.goToTitle());

    // Abas do Diário de Coragem
    document.querySelectorAll<HTMLButtonElement>('[data-diary-page]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const page = Number(tab.dataset.diaryPage) || 1;
        this.activeDiaryPage = page;
        this.renderDiary();
      });
    });

    // Ações do Diário
    document.getElementById('btn-close-diary')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
    });
    this.diaryNextBtn.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
      const next = this.lastSnapshot?.level.nextLevelId;
      if (next) this.engine.startLevel(next);
      else this.engine.startLevel('phase02');
    });
    document.getElementById('btn-diary-replay')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
      const id: LevelId = this.activeDiaryPage === 2 ? 'phase02' : 'phase01';
      this.engine.startLevel(id);
    });
    document.getElementById('btn-diary-menu')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
      this.engine.goToTitle();
    });
  }

  /**
   * Joystick analógico 360° multitouch usando Pointer Capture.
   * Funciona no celular (dedo arrastando) e também com mouse no PC.
   */
  private bindJoystick(): void {
    const updateFromClient = (clientX: number, clientY: number) => {
      const rect = this.joystickEl.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxDist = rect.width * 0.36;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxDist && dist > 0) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
      }
      this.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      const nx = dist < 4 ? 0 : dx / maxDist;
      const nz = dist < 4 ? 0 : dy / maxDist;
      this.engine.setVirtualMove(nx, nz);
    };

    const reset = () => {
      this.activeJoyPointerId = null;
      this.joystickEl.classList.remove('active');
      this.joystickKnob.style.transform = 'translate(0px, 0px)';
      this.engine.setVirtualMove(0, 0);
    };

    this.joystickEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (this.activeJoyPointerId !== null) return;
      this.activeJoyPointerId = ev.pointerId;
      this.joystickEl.classList.add('active');
      try {
        this.joystickEl.setPointerCapture(ev.pointerId);
      } catch {
        // fallback gracioso
      }
      updateFromClient(ev.clientX, ev.clientY);
    });

    this.joystickEl.addEventListener('pointermove', (ev) => {
      if (ev.pointerId !== this.activeJoyPointerId) return;
      ev.preventDefault();
      ev.stopPropagation();
      updateFromClient(ev.clientX, ev.clientY);
    });

    this.joystickEl.addEventListener('pointerup', (ev) => {
      if (ev.pointerId !== this.activeJoyPointerId) return;
      ev.stopPropagation();
      reset();
    });

    this.joystickEl.addEventListener('pointercancel', (ev) => {
      if (ev.pointerId !== this.activeJoyPointerId) return;
      reset();
    });
  }

  private render(snap: GameSnapshot, save: SaveState): void {
    const prevScreen = this.lastSnapshot?.screen;
    this.lastSnapshot = snap;
    this.lastSave = save;
    const { profile } = save;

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

    if (snap.screen === 'playing' && snap.maxAlertLevel > 0.25) {
      this.dangerVignette.style.opacity = String(Math.min(0.92, (snap.maxAlertLevel - 0.2) * 1.15));
    } else {
      this.dangerVignette.style.opacity = '0';
    }

    this.titleScreen.classList.toggle('hidden', snap.screen !== 'title');
    this.hud.classList.toggle('hidden', snap.screen !== 'playing');
    this.modalCaught.classList.toggle('hidden', snap.screen !== 'caught');

    if (snap.screen === 'victory') {
      if (prevScreen !== 'victory' && snap.level.number > 0) {
        this.activeDiaryPage = snap.level.number;
      }
      this.renderDiary();
      this.modalDiary.classList.remove('hidden');
    } else if (!this.diaryOpenManual) {
      this.modalDiary.classList.add('hidden');
    }

    const defaultName = profile.protagonistId === 'leo' ? 'LÉO' : 'LIA';
    this.hudPortrait.textContent = profile.protagonistId === 'leo' ? '👦' : '👧';
    this.hudName.textContent = profile.playerName ? profile.playerName.toUpperCase() : defaultName;
    this.hudStaminaFill.style.width = `${snap.stamina}%`;
    this.audioBtn.textContent = snap.muted ? '🔇' : '🔊';

    this.hudProgressLabel.textContent =
      snap.level.number === 0
        ? 'Prólogo'
        : `Fase ${snap.level.number} / ${snap.level.totalPhases}`;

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

    if (snap.hiddenInCover) {
      this.hudCoverPill.classList.remove('hidden');
      this.hudCoverPill.innerHTML = `🛡️ ${renderSyllableBadgeHTML('escondido', profile.readingLevel)}`;
    } else {
      this.hudCoverPill.classList.add('hidden');
    }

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
    document.getElementById('btn-skill-run')?.classList.toggle('active', snap.running || snap.virtualRunActive);
    const throwBtn = document.getElementById('btn-skill-throw');
    throwBtn?.classList.toggle('disabled', !snap.heldItem);
    throwBtn?.classList.toggle('aiming', snap.aimingThrow);

    // Mão / Inventário
    this.hudHandSlot.classList.toggle('has-item', Boolean(snap.heldItem));
    if (snap.heldItem === 'bone') {
      this.hudHandIcon.textContent = '🦴';
      this.hudHandWord.innerHTML = renderSyllableBadgeHTML('osso', profile.readingLevel);
    } else if (snap.heldItem === 'stick') {
      this.hudHandIcon.textContent = '🪵';
      this.hudHandWord.innerHTML = renderSyllableBadgeHTML('graveto', profile.readingLevel);
    } else if (snap.heldItem === 'stone') {
      this.hudHandIcon.textContent = '🪨';
      this.hudHandWord.innerHTML = renderSyllableBadgeHTML('pedra', profile.readingLevel);
    } else {
      this.hudHandIcon.textContent = '✋';
      this.hudHandWord.textContent = 'Vazia';
    }

    if (snap.screen === 'caught') {
      if (snap.level.id === 'phase02') {
        this.caughtEmoji.textContent = '🐕😮';
        this.caughtTitle.textContent = 'Opa! O cachorro te alcançou!';
      } else {
        this.caughtEmoji.textContent = '🔦😮';
        this.caughtTitle.textContent = 'Opa! A lanterna te achou!';
      }
      this.caughtTip.textContent = snap.level.caughtHint;
    }
  }

  private renderDiary(): void {
    const save = this.lastSave;
    const entry = DIARY_ENTRIES[this.activeDiaryPage];
    if (!save || !entry) return;

    document.querySelectorAll<HTMLButtonElement>('[data-diary-page]').forEach((tab) => {
      const p = Number(tab.dataset.diaryPage);
      tab.classList.toggle('active', p === this.activeDiaryPage);
      tab.classList.toggle('unlocked', save.unlockedDiaryPhases.includes(p));
    });

    const unlocked = save.unlockedDiaryPhases.includes(this.activeDiaryPage);
    const level = save.profile.readingLevel;
    this.diaryStamp.textContent = unlocked
      ? `Página ${this.activeDiaryPage} de 11 • Conquistada!`
      : `Página ${this.activeDiaryPage} de 11 • Bloqueada`;

    // Botão Próxima Fase
    if (this.lastSnapshot?.screen === 'victory' && this.lastSnapshot.level.nextLevelId === 'phase02') {
      this.diaryNextBtn.textContent = '▶ Fase 2: Cachorro Louco';
      this.diaryNextBtn.classList.remove('hidden');
    } else if (this.activeDiaryPage === 1 && unlocked) {
      this.diaryNextBtn.textContent = '▶ Jogar Fase 2: Cachorro Louco';
      this.diaryNextBtn.classList.remove('hidden');
    } else {
      this.diaryNextBtn.classList.add('hidden');
    }

    this.diaryTeaser.innerHTML =
      this.activeDiaryPage === 1
        ? 'Próxima fase disponível: <strong>Fase 2 — O Cachorro Louco</strong> 🐕'
        : 'Próxima fase em breve: <strong>Fase 3 — Os Sequestradores</strong> 🚐';

    if (!unlocked) {
      const phaseTitle = this.activeDiaryPage === 1 ? 'Fase 1 — Os Ladrões da Rua' : 'Fase 2 — O Cachorro Louco';
      this.diaryContent.innerHTML = `
        <div class="diary-locked">
          <div style="font-size:2.4rem;margin-bottom:8px;">🔒</div>
          <p>Conclua a <strong>${phaseTitle}</strong> para desbloquear esta figurinha, as palavras aprendidas e a dica de segurança!</p>
        </div>
      `;
      this.diaryVictoryActions.classList.toggle('hidden', true);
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
