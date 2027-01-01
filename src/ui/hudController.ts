import { getDifficulty } from '../core/difficulty';
import { getNextPhase, PHASES } from '../core/levels';
import { getWord, renderSyllableBadgeHTML, renderWordHTML } from '../core/literacy';
import type {
  BackpackColor,
  DifficultyId,
  GameSnapshot,
  LevelDef,
  ProtagonistId,
  ReadingLevel,
  SaveState,
  SkillId,
} from '../core/types';
import type { GameEngine } from '../game/gameEngine';
import { Epilogue } from './epilogue';

/** Ex.: "Fase 3: Os Sequestradores" */
const phaseLabel = (level: LevelDef): string =>
  `Fase ${level.number}: ${level.diaryEntry?.title ?? level.title}`;

/**
 * Controla toda a camada de interface:
 * - Tela inicial (com um botão por fase);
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
  private hudFearWrap = document.getElementById('hud-fear-wrap') as HTMLElement | null;
  private hudFearHeart = document.getElementById('hud-fear-heart') as HTMLElement | null;
  private hudFearFill = document.getElementById('hud-fear-fill') as HTMLElement | null;
  private hudProgressLabel = document.getElementById('hud-progress-label') as HTMLElement;
  private hudBannerWord = document.getElementById('hud-banner-word') as HTMLElement;
  private hudBannerSub = document.getElementById('hud-banner-sub') as HTMLElement;
  private hudCoverPill = document.getElementById('hud-cover-pill') as HTMLElement;
  private hudHandSlot = document.getElementById('hud-hand-slot') as HTMLElement;
  private hudHandIcon = document.getElementById('hud-hand-icon') as HTMLElement;
  private hudHandWord = document.getElementById('hud-hand-word') as HTMLElement;
  private audioBtn = document.getElementById('btn-toggle-audio') as HTMLButtonElement;
  private narratorHintBtn = document.getElementById('btn-narrator-hint') as HTMLButtonElement | null;
  private camLeftBtn = document.getElementById('btn-cam-left') as HTMLButtonElement | null;
  private camPadBtn = document.getElementById('btn-cam-pad') as HTMLButtonElement | null;
  private camRightBtn = document.getElementById('btn-cam-right') as HTMLButtonElement | null;
  private caughtEmoji = document.getElementById('caught-emoji') as HTMLElement;
  private caughtTitle = document.getElementById('caught-title') as HTMLElement;
  private caughtTip = document.getElementById('caught-tip') as HTMLElement;
  private dangerVignette = document.getElementById('danger-vignette') as HTMLElement;
  private browserVoiceChk = document.getElementById('chk-browser-voice') as HTMLInputElement;
  private difficultyHint = document.getElementById('difficulty-hint') as HTMLElement | null;
  private hudDiffBadge = document.getElementById('hud-diff-badge') as HTMLElement | null;
  private titleSaveWarning = document.getElementById('title-save-warning') as HTMLElement | null;
  private hudSaveWarning = document.getElementById('hud-save-warning') as HTMLElement | null;
  private diarySaveWarning = document.getElementById('diary-save-warning') as HTMLElement | null;

  private diaryStamp = document.getElementById('diary-stamp') as HTMLElement;
  private diaryContent = document.getElementById('diary-content') as HTMLElement;
  private diaryVictoryActions = document.getElementById('diary-victory-actions') as HTMLElement;
  private diaryNextBtn = document.getElementById('btn-diary-next') as HTMLButtonElement;
  private diaryReplayBtn = document.getElementById('btn-diary-replay') as HTMLButtonElement;
  private diaryMenuBtn = document.getElementById('btn-diary-menu') as HTMLButtonElement;
  private diaryTeaser = document.getElementById('diary-next-teaser') as HTMLElement;

  private joystickEl = document.getElementById('virtual-joystick') as HTMLElement;
  private joystickKnob = document.getElementById('joystick-knob') as HTMLElement;
  private activeJoyPointerId: number | null = null;
  private resetJoystickFn: (() => void) | null = null;
  private resetCamControlsFn: (() => void) | null = null;

  private lastSnapshot: GameSnapshot | null = null;
  private lastSave: SaveState | null = null;
  private diaryOpenManual = false;
  private diaryOpener: HTMLElement | null = null;
  private activeDiaryPage = 1;
  private lastRenderedBannerKey = '';
  private lastReadingLevel: ReadingLevel = 'syllables';
  private lastStorageWarning: boolean | null = null;

  private readonly epilogue: Epilogue;
  private epilogueBtn: HTMLButtonElement | null = null;

  constructor(private readonly engine: GameEngine) {
    this.epilogue = new Epilogue(engine, () => this.engine.goToTitle());
    this.bindEvents();
    this.bindJoystick();
    this.bindCameraControls();
    this.engine.subscribe((snap, save) => this.render(snap, save));
  }

  /** Cria os botões da tela inicial e as abas do Diário das fases que ainda não estão no index.html. */
  private buildPhaseButtons(): void {
    const row = document.querySelector('.title-actions-phases');
    const tabs = document.querySelector('.diary-tabs');
    for (const level of PHASES) {
      if (row && !document.getElementById(`btn-start-phase${level.number}`)) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = `btn-start-phase${level.number}`;
        btn.className = 'btn-ghost';
        btn.textContent = `${level.diaryEntry?.badgeEmoji ?? '▶'} ${phaseLabel(level)}`;
        btn.addEventListener('click', () => this.playPhase(level));
        row.appendChild(btn);
      }
      if (tabs && !tabs.querySelector(`[data-diary-page="${level.number}"]`)) {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'diary-tab';
        tab.dataset.diaryPage = String(level.number);
        tab.textContent = `${level.number}. ${level.diaryEntry?.title.replace(/^Os? /, '') ?? level.title}`;
        tabs.appendChild(tab);
      }
    }
    if (row) {
      this.epilogueBtn = document.createElement('button');
      this.epilogueBtn.type = 'button';
      this.epilogueBtn.id = 'btn-epilogue';
      this.epilogueBtn.className = 'btn-secondary hidden';
      this.epilogueBtn.textContent = '🏠 Final: A Delegacia';
      this.epilogueBtn.addEventListener('click', () => this.openEpilogue());
      row.appendChild(this.epilogueBtn);
    }
  }

  /** Última fase concluída: a história pode continuar na Delegacia. */
  private isStoryComplete(save: SaveState | null): boolean {
    return save?.completedPhases.includes(PHASES[PHASES.length - 1].number) ?? false;
  }

  private openEpilogue(): void {
    if (!this.lastSave) return;
    this.diaryOpenManual = false;
    this.modalDiary.classList.add('hidden');
    this.engine.setPaused(false);
    this.syncModalAccessibility();
    this.epilogue.open(this.lastSave);
  }

  private diaryLevel(): LevelDef {
    return PHASES.find((l) => l.number === this.activeDiaryPage) ?? PHASES[0];
  }

  private playPhase(level: LevelDef): void {
    this.diaryOpenManual = false;
    this.modalDiary.classList.add('hidden');
    this.engine.setPaused(false);
    this.syncModalAccessibility();
    this.engine.startLevel(level.id);
  }

  private openDiaryManual(opener: HTMLElement | null): void {
    this.diaryOpener = opener;
    this.diaryOpenManual = true;
    this.resetJoystickFn?.();
    this.resetCamControlsFn?.();
    if (this.lastSnapshot?.screen === 'playing') {
      this.engine.setPaused(true);
    }
    this.renderDiary();
    this.modalDiary.classList.remove('hidden');
    this.syncModalAccessibility();
    document.getElementById('btn-close-diary')?.focus();
  }

  private closeDiary(): void {
    this.diaryOpenManual = false;
    this.modalDiary.classList.add('hidden');
    if (this.lastSnapshot?.screen === 'victory') {
      this.engine.goToTitle();
      this.syncModalAccessibility();
      const target =
        document.getElementById('btn-start-prologue') ??
        document.getElementById('btn-open-diary-title');
      target?.focus();
      return;
    }
    this.engine.setPaused(false);
    this.syncModalAccessibility();
    if (this.diaryOpener && this.diaryOpener.isConnected && this.diaryOpener.offsetParent !== null) {
      this.diaryOpener.focus();
    } else if (this.lastSnapshot?.screen === 'playing') {
      document.getElementById('btn-open-diary-hud')?.focus();
    } else {
      document.getElementById('btn-open-diary-title')?.focus();
    }
    this.diaryOpener = null;
  }

  private syncModalAccessibility(): void {
    const diaryOpen = !this.modalDiary.classList.contains('hidden');
    const caughtOpen = !this.modalCaught.classList.contains('hidden');
    const modalOpen = diaryOpen || caughtOpen;
    for (const bg of [this.titleScreen, this.hud]) {
      (bg as HTMLElement & { inert: boolean }).inert = modalOpen;
      if (modalOpen) bg.setAttribute('inert', '');
      else bg.removeAttribute('inert');
    }
  }

  private onGlobalKeyDown = (ev: KeyboardEvent): void => {
    const diaryOpen = !this.modalDiary.classList.contains('hidden');
    const caughtOpen = !this.modalCaught.classList.contains('hidden');
    if (!diaryOpen && !caughtOpen) return;

    if (ev.key === 'Escape' && diaryOpen) {
      ev.preventDefault();
      this.closeDiary();
      return;
    }

    if (ev.key !== 'Tab') return;
    const modal = diaryOpen ? this.modalDiary : this.modalCaught;
    const focusables = Array.from(
      modal.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (ev.shiftKey && (active === first || !modal.contains(active))) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && (active === last || !modal.contains(active))) {
      ev.preventDefault();
      first.focus();
    }
  };

  private bindEvents(): void {
    this.buildPhaseButtons();
    document.addEventListener('keydown', this.onGlobalKeyDown);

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

    document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const diff = btn.dataset.difficulty as DifficultyId;
        this.engine.setDifficulty(diff);
      });
    });

    document.querySelectorAll<HTMLButtonElement>('[data-retry-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine.retrySave();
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
    document.getElementById('btn-open-diary-title')?.addEventListener('click', (ev) => {
      this.openDiaryManual(ev.currentTarget as HTMLElement);
    });

    // Evita que toques no HUD disparem arremesso/rotação acidental no canvas 3D
    this.hud.addEventListener('pointerdown', (ev) => {
      if (
        (ev.target as HTMLElement).closest(
          'button, #virtual-joystick, .camera-controls, .hud-cluster, .skill-bar, .hand-slot, .save-warning'
        )
      ) {
        ev.stopPropagation();
      }
    });

    // Botões HUD
    this.audioBtn.addEventListener('click', () => this.engine.toggleAudio());
    this.narratorHintBtn?.addEventListener('click', () => this.engine.requestNarratorHint());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.engine.restartLevel());
    document.getElementById('btn-menu')?.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.engine.goToTitle();
    });
    document.getElementById('btn-open-diary-hud')?.addEventListener('click', (ev) => {
      if (this.lastSnapshot && this.lastSnapshot.level.number > 0) {
        this.activeDiaryPage = this.lastSnapshot.level.number;
      }
      this.openDiaryManual(ev.currentTarget as HTMLElement);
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

    (['whistle', 'mimic', 'hit'] as const).forEach((skill) => {
      document.getElementById(`btn-skill-${skill}`)?.addEventListener('click', () => this.engine.useSkill(skill));
    });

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
      this.closeDiary();
    });
    this.diaryNextBtn.addEventListener('click', () => {
      const next = getNextPhase(this.diaryLevel());
      if (next) this.playPhase(next);
      else this.openEpilogue();
    });
    this.diaryReplayBtn.addEventListener('click', () => this.playPhase(this.diaryLevel()));
    this.diaryMenuBtn.addEventListener('click', () => {
      this.diaryOpenManual = false;
      this.modalDiary.classList.add('hidden');
      this.engine.setPaused(false);
      this.engine.goToTitle();
      this.syncModalAccessibility();
      document.getElementById('btn-start-prologue')?.focus();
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
    this.resetJoystickFn = reset;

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

  /**
   * Botões de câmera (estilo Minecraft):
   * - Segurar ⟲ / ⟳ gira suavemente; toque rápido dá um passo de 0,35 rad.
   * - Arrastar 🎥 gira livremente; toque rápido centraliza atrás do personagem.
   */
  private bindCameraControls(): void {
    const activeTurnPointers = new Map<number, HTMLElement>();
    const bindTurnBtn = (btn: HTMLButtonElement | null, dir: -1 | 1) => {
      if (!btn) return;
      let downAt = 0;
      const stop = (ev?: PointerEvent) => {
        if (ev && !activeTurnPointers.has(ev.pointerId)) return;
        if (ev) {
          activeTurnPointers.delete(ev.pointerId);
          try { btn.releasePointerCapture(ev.pointerId); } catch {}
        } else {
          activeTurnPointers.clear();
        }
        btn.classList.remove('active');
        this.engine.setCameraTurnDir(0);
      };
      btn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        downAt = performance.now();
        activeTurnPointers.set(ev.pointerId, btn);
        btn.classList.add('active');
        try { btn.setPointerCapture(ev.pointerId); } catch {}
        this.engine.setCameraTurnDir(dir);
      });
      btn.addEventListener('pointerup', (ev) => {
        ev.stopPropagation();
        const elapsed = performance.now() - downAt;
        stop(ev);
        if (elapsed < 180) {
          this.engine.rotateCameraBy(dir * 0.35);
        }
      });
      btn.addEventListener('pointercancel', (ev) => stop(ev));
    };

    bindTurnBtn(this.camLeftBtn, 1);
    bindTurnBtn(this.camRightBtn, -1);

    let padPointerId: number | null = null;
    let padStartX = 0;
    let padStartY = 0;
    let padLastX = 0;
    let padLastY = 0;
    let padDragged = false;

    const resetPad = () => {
      padPointerId = null;
      padDragged = false;
      this.camPadBtn?.classList.remove('active');
    };

    if (this.camPadBtn) {
      this.camPadBtn.addEventListener('pointerdown', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (padPointerId !== null) return;
        padPointerId = ev.pointerId;
        padStartX = ev.clientX;
        padStartY = ev.clientY;
        padLastX = ev.clientX;
        padLastY = ev.clientY;
        padDragged = false;
        this.camPadBtn?.classList.add('active');
        try { this.camPadBtn?.setPointerCapture(ev.pointerId); } catch {}
      });
      this.camPadBtn.addEventListener('pointermove', (ev) => {
        if (ev.pointerId !== padPointerId) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (!padDragged && Math.hypot(ev.clientX - padStartX, ev.clientY - padStartY) >= 8) {
          padDragged = true;
        }
        if (padDragged) {
          this.engine.rotateCameraBy(-(ev.clientX - padLastX) * 0.014, (ev.clientY - padLastY) * 0.008);
        }
        padLastX = ev.clientX;
        padLastY = ev.clientY;
      });
      const finishPad = (ev: PointerEvent, isCancel: boolean) => {
        if (ev.pointerId !== padPointerId) return;
        ev.stopPropagation();
        const wasDragged = padDragged;
        try { this.camPadBtn?.releasePointerCapture(ev.pointerId); } catch {}
        resetPad();
        if (!isCancel && !wasDragged) {
          this.engine.resetCamera();
        }
      };
      this.camPadBtn.addEventListener('pointerup', (ev) => finishPad(ev, false));
      this.camPadBtn.addEventListener('pointercancel', (ev) => finishPad(ev, true));
    }

    this.resetCamControlsFn = () => {
      activeTurnPointers.forEach((btn) => btn.classList.remove('active'));
      activeTurnPointers.clear();
      this.engine.setCameraTurnDir(0);
      resetPad();
    };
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
    const diffCfg = getDifficulty(profile.difficulty);
    document.querySelectorAll<HTMLButtonElement>('[data-difficulty]').forEach((btn) => {
      const active = btn.dataset.difficulty === diffCfg.id;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-checked', String(active));
    });
    if (this.difficultyHint) {
      this.difficultyHint.textContent = diffCfg.subtitle;
    }
    if (this.hudDiffBadge) {
      this.hudDiffBadge.textContent = `${diffCfg.emoji} ${diffCfg.shortLabel}`;
      this.hudDiffBadge.dataset.diff = diffCfg.id;
      this.hudDiffBadge.title = `Dificuldade: ${diffCfg.label} — ${diffCfg.subtitle}`;
    }
    if (this.lastStorageWarning !== snap.storageWarning) {
      this.lastStorageWarning = snap.storageWarning;
      for (const el of [this.titleSaveWarning, this.hudSaveWarning, this.diarySaveWarning]) {
        el?.classList.toggle('hidden', !snap.storageWarning);
      }
    }
    if (document.activeElement !== this.playerNameInput && this.playerNameInput.value !== profile.playerName) {
      this.playerNameInput.value = profile.playerName;
    }
    this.browserVoiceChk.checked = profile.browserVoiceFallback;

    if (snap.screen === 'playing') {
      const alertOp = snap.maxAlertLevel > 0.25 ? (snap.maxAlertLevel - 0.2) * 1.15 : 0;
      const fearOp = snap.fearLevel > 0.22 ? (snap.fearLevel - 0.18) * 0.85 : 0;
      const pulseBoost = snap.fearLevel > 0.25 ? snap.heartbeatPulse * 0.16 : 0;
      this.dangerVignette.style.opacity = String(Math.min(0.95, Math.max(alertOp, fearOp) + pulseBoost));
    } else {
      this.dangerVignette.style.opacity = '0';
    }

    if (this.hudFearFill && this.hudFearWrap && this.hudFearHeart) {
      this.hudFearFill.style.width = `${Math.round(snap.fearLevel * 100)}%`;
      const isPanic = snap.fearLevel >= 0.7;
      const isTense = !isPanic && snap.fearLevel >= 0.35;
      this.hudFearWrap.classList.toggle('panic', isPanic);
      this.hudFearWrap.classList.toggle('tense', isTense);
      this.hudFearHeart.textContent = isPanic ? '❤️' : isTense ? '💓' : '💗';
      const scale = 1 + snap.heartbeatPulse * (0.18 + snap.fearLevel * 0.34);
      this.hudFearHeart.style.transform = `scale(${scale.toFixed(3)})`;
    }

    this.camPadBtn?.classList.toggle('rotated', Math.abs(snap.cameraYaw) > 0.12);

    this.epilogueBtn?.classList.toggle('hidden', !this.isStoryComplete(save));
    this.titleScreen.classList.toggle('hidden', snap.screen !== 'title');
    this.hud.classList.toggle('hidden', snap.screen !== 'playing');
    this.modalCaught.classList.toggle('hidden', snap.screen !== 'caught');

    if (snap.screen === 'victory') {
      if (prevScreen !== 'victory' && snap.level.number > 0) {
        this.activeDiaryPage = snap.level.number;
      }
      this.renderDiary();
      this.modalDiary.classList.remove('hidden');
      this.syncModalAccessibility();
      if (prevScreen !== 'victory') {
        const target = !this.diaryNextBtn.classList.contains('hidden')
          ? this.diaryNextBtn
          : document.getElementById('btn-close-diary');
        target?.focus();
      }
    } else if (!this.diaryOpenManual) {
      this.modalDiary.classList.add('hidden');
      this.syncModalAccessibility();
    } else {
      this.syncModalAccessibility();
    }

    if (snap.screen === 'caught' && prevScreen !== 'caught') {
      this.resetJoystickFn?.();
      this.resetCamControlsFn?.();
      document.getElementById('btn-retry-caught')?.focus();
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
      whistle: { id: 'lbl-whistle', wordKey: 'assobiar' },
      mimic: { id: 'lbl-mimic', wordKey: 'imitar' },
      hit: { id: 'lbl-hit', wordKey: 'bater' },
    };

    document.querySelectorAll<HTMLButtonElement>('.skill-btn').forEach((btn) => {
      const skill = btn.dataset.skill as SkillId;
      btn.classList.toggle('hidden', !snap.level.activeSkills.includes(skill));
      const meta = skillLabelMap[skill];
      const lbl = document.getElementById(meta.id);
      if (lbl) lbl.innerHTML = renderSyllableBadgeHTML(meta.wordKey, profile.readingLevel);
    });

    const mimicEmoji = document.querySelector('#btn-skill-mimic .skill-emoji');
    if (mimicEmoji) mimicEmoji.textContent = snap.level.mimicEmoji ?? '🚨';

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
    } else if (snap.heldItem === 'can') {
      this.hudHandIcon.textContent = '🥫';
      this.hudHandWord.innerHTML = renderSyllableBadgeHTML('lata', profile.readingLevel);
    } else if (snap.heldItem === 'stone') {
      this.hudHandIcon.textContent = '🪨';
      this.hudHandWord.innerHTML = renderSyllableBadgeHTML('pedra', profile.readingLevel);
    } else {
      this.hudHandIcon.textContent = '✋';
      this.hudHandWord.textContent = 'Vazia';
    }

    if (snap.screen === 'caught') {
      this.caughtEmoji.textContent = snap.level.caughtEmoji ?? '🔦😮';
      this.caughtTitle.textContent = snap.level.caughtTitle ?? 'Opa! A lanterna te achou!';
      this.caughtTip.textContent = snap.level.caughtHint;
    }
  }

  private renderDiary(): void {
    const save = this.lastSave;
    const page = this.diaryLevel();
    const entry = page.diaryEntry;
    if (!save || !entry) return;

    document.querySelectorAll<HTMLButtonElement>('[data-diary-page]').forEach((tab) => {
      const p = Number(tab.dataset.diaryPage);
      tab.classList.toggle('active', p === page.number);
      if (p === page.number && tab.parentElement) {
        // No próximo quadro, porque o Diário ainda pode estar escondido agora
        const strip = tab.parentElement;
        requestAnimationFrame(() => (strip.scrollLeft = tab.offsetLeft - strip.offsetLeft - 40));
      }
      const tabUnlocked = save.unlockedDiaryPhases.includes(p);
      tab.classList.toggle('unlocked', tabUnlocked);
      if (!tab.dataset.baseLabel) tab.dataset.baseLabel = tab.textContent?.trim() ?? '';
      const bestId = save.bestDifficultyByPhase?.[p];
      const medal = bestId ? getDifficulty(bestId).medalEmoji : tabUnlocked ? '🥈' : '';
      tab.innerHTML = medal
        ? `${tab.dataset.baseLabel}<span class="diary-medal-tab" aria-label="Medalha conquistada">${medal}</span>`
        : tab.dataset.baseLabel;
    });

    const unlocked = save.unlockedDiaryPhases.includes(page.number);
    const level = save.profile.readingLevel;
    const pageBestId = save.bestDifficultyByPhase?.[page.number];
    const pageMedal = unlocked ? getDifficulty(pageBestId ?? 'normal') : null;
    this.diaryStamp.textContent = pageMedal
      ? `Página ${page.number} de ${page.totalPhases} • ${pageMedal.medalEmoji} ${pageMedal.medalLabel}`
      : `Página ${page.number} de ${page.totalPhases} • Bloqueada`;

    // Botão Próxima Fase
    const next = getNextPhase(page);
    this.diaryNextBtn.classList.toggle('hidden', !unlocked);
    this.diaryNextBtn.textContent = next ? `▶ ${phaseLabel(next)}` : '🏠 Entrar na Delegacia';
    this.diaryTeaser.textContent = '';

    if (!unlocked) {
      this.diaryContent.innerHTML = `
        <div class="diary-locked">
          <div style="font-size:2.4rem;margin-bottom:8px;">🔒</div>
          <p>Conclua a <strong>${page.title}</strong> para desbloquear a figurinha, as palavras aprendidas e a dica de segurança!</p>
        </div>
      `;
      const isVictory = this.lastSnapshot?.screen === 'victory';
      this.diaryVictoryActions.classList.toggle('hidden', !isVictory);
      this.diaryReplayBtn.classList.toggle('hidden', isVictory);
      this.diaryMenuBtn.classList.remove('hidden');
      return;
    }

    this.diaryVictoryActions.classList.remove('hidden');
    this.diaryReplayBtn.classList.remove('hidden');
    this.diaryMenuBtn.classList.remove('hidden');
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
          ${
            pageMedal
              ? `<span class="diary-medal-pill">${pageMedal.medalEmoji} Medalha ${pageMedal.medalLabel} (${pageMedal.label})</span>`
              : ''
          }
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
