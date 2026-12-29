import './touchControls.css';
import type { GameEngine } from '../game/gameEngine';

/** Distância (px) que o botão do direcional pode se afastar do centro. */
const STICK_RADIUS = 46;
/** Abaixo desta distância (px) o dedo é considerado parado. */
const DEAD_ZONE = 11;

/**
 * Controles de toque comuns a TODAS as fases (celular e tablet).
 *
 * - Direcional redondo no canto esquerdo: move em qualquer direção.
 * - Todo botão `.skill-btn` dentro de `#hud-skill-bar` responde assim que o dedo
 *   encosta. O navegador não gera `click` para o segundo dedo, então sem isso não
 *   daria para pular ou se abaixar enquanto anda. Habilidades novas entram sozinhas.
 *
 * O teclado e o mouse continuam funcionando normalmente.
 */
export class TouchControls {
  private readonly zone = document.createElement('div');
  private readonly base = document.createElement('div');
  private readonly knob = document.createElement('div');
  private pointerId: number | null = null;
  private center = { x: 0, y: 0 };

  constructor(private readonly engine: GameEngine) {
    this.buildStick();
    this.bindStick();
    this.bindSkillBar();

    if (window.matchMedia('(pointer: coarse)').matches) this.enable();
    // Notebook com tela de toque: liga no primeiro toque.
    window.addEventListener(
      'pointerdown',
      (ev) => {
        if (ev.pointerType === 'touch') this.enable();
      },
      { capture: true }
    );

    // Nunca deixa a criança "andando sozinha" ao ser pega, trocar de aba, etc.
    window.addEventListener('blur', this.releaseAll);
    document.addEventListener('visibilitychange', this.releaseAll);
    let wasPlaying = false;
    engine.subscribe((snap) => {
      const playing = snap.screen === 'playing';
      if (wasPlaying && !playing) this.releaseAll();
      wasPlaying = playing;
    });
  }

  private enable(): void {
    document.body.classList.add('touch-mode');
  }

  private buildStick(): void {
    this.zone.className = 'stick-zone';
    this.zone.setAttribute('aria-label', 'Direcional para andar');
    this.base.className = 'stick-base';
    this.knob.className = 'stick-knob';
    for (const [dir, symbol] of [['up', '▲'], ['down', '▼'], ['left', '◀'], ['right', '▶']]) {
      const arrow = document.createElement('span');
      arrow.className = `stick-arrow ${dir}`;
      arrow.textContent = symbol;
      this.base.append(arrow);
    }
    this.base.append(this.knob);
    this.zone.append(this.base);
    // Primeiro filho do HUD: fica por baixo dos outros botões.
    document.getElementById('hud')?.prepend(this.zone);
  }

  private bindStick(): void {
    this.zone.addEventListener('pointerdown', (ev) => {
      if (this.pointerId !== null) return;
      ev.preventDefault();
      this.pointerId = ev.pointerId;
      this.zone.setPointerCapture(ev.pointerId);

      // Fora do círculo, o direcional vem até o dedo.
      const rect = this.base.getBoundingClientRect();
      this.center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      const dx = ev.clientX - this.center.x;
      const dy = ev.clientY - this.center.y;
      if (Math.hypot(dx, dy) > rect.width / 2) {
        this.base.style.transform = `translate(${dx}px, ${dy}px)`;
        this.center = { x: ev.clientX, y: ev.clientY };
      }
      this.moveStick(ev);
    });
    this.zone.addEventListener('pointermove', (ev) => {
      if (ev.pointerId === this.pointerId) this.moveStick(ev);
    });
    const end = (ev: PointerEvent) => {
      if (ev.pointerId === this.pointerId) this.releaseStick();
    };
    this.zone.addEventListener('pointerup', end);
    this.zone.addEventListener('pointercancel', end);
    this.zone.addEventListener('lostpointercapture', end);
  }

  private moveStick(ev: PointerEvent): void {
    const dx = ev.clientX - this.center.x;
    const dy = ev.clientY - this.center.y;
    const dist = Math.hypot(dx, dy);
    const scale = dist > STICK_RADIUS ? STICK_RADIUS / dist : 1;
    this.knob.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
    if (dist < DEAD_ZONE) this.engine.setVirtualMove(0, 0);
    else this.engine.setVirtualMove(dx / dist, dy / dist);
  }

  private releaseStick(): void {
    this.pointerId = null;
    this.base.style.transform = '';
    this.knob.style.transform = '';
    this.engine.setVirtualMove(0, 0);
  }

  private releaseAll = (): void => {
    this.releaseStick();
    this.engine.setVirtualRun(false);
  };

  private bindSkillBar(): void {
    const bar = document.getElementById('hud-skill-bar');
    if (!bar) return;
    let handledByTouch: Element | null = null;

    bar.addEventListener('pointerdown', (ev) => {
      handledByTouch = null;
      if (ev.pointerType !== 'touch') return;
      const btn = (ev.target as Element).closest<HTMLButtonElement>('.skill-btn');
      if (!btn) return;
      btn.click();
      handledByTouch = btn;
    });
    // Ignora o clique que o navegador gera ao soltar o dedo (a ação já aconteceu).
    bar.addEventListener(
      'click',
      (ev) => {
        if (!ev.isTrusted || ev.detail === 0 || !handledByTouch) return;
        if (handledByTouch.contains(ev.target as Node)) ev.stopPropagation();
        handledByTouch = null;
      },
      { capture: true }
    );
    // Segurar o dedo em CORRER não pode abrir o menu do navegador.
    document.getElementById('hud')?.addEventListener('contextmenu', (ev) => ev.preventDefault());
  }
}
