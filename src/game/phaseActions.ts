import { distance2D } from '../core/physics2d';
import type { InteractableDef, LevelDef, SkillId, Vec2 } from '../core/types';
import { phaseSounds } from '../render/phaseSounds';

/** O que as habilidades precisam do motor do jogo. */
export interface PhaseActionHost {
  getLevel(): LevelDef;
  getPlayerPos(): Vec2;
  setBanner(wordKey: string, text: string): void;
  /** Onda sonora visível; com `attracts`, os inimigos no alcance vão investigar. */
  emitSound(at: Vec2, radius: number, color: string, label: string, attracts: boolean): void;
  /** Põe para correr quem tem medo de sirene. Retorna quantos fugiram. */
  scareEnemies(seconds: number): number;
  activateProp(id: string, seconds: number): void;
}

const COOLDOWN = 2.5;
const PROMPT_RADIUS = 3.0;
const ECHO_RADIUS = 2.4;
const HIT_RADIUS = 3.4;
const FLEE_SECONDS = 11;

/** Habilidades ASSOBIAR, IMITAR e BATER, e as dicas de lugar das fases. */
export class PhaseActions {
  private cooldown = 0;
  private nearPromptId: string | null = null;

  constructor(private readonly host: PhaseActionHost) {}

  public reset(): void {
    this.cooldown = 0;
    this.nearPromptId = null;
  }

  public update(dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const near = this.findNear(PROMPT_RADIUS, (i) => i.promptText !== undefined);
    if (near && near.id !== this.nearPromptId) {
      this.host.setBanner(near.promptWordKey ?? near.labelWordKey, near.promptText ?? '');
    }
    this.nearPromptId = near?.id ?? null;
  }

  public use(skill: SkillId): void {
    if (this.cooldown > 0 || !this.host.getLevel().activeSkills.includes(skill)) return;
    if (skill === 'whistle') this.whistle();
    else if (skill === 'mimic') this.mimic();
    else if (skill === 'hit') this.hit();
  }

  private whistle(): void {
    this.cooldown = COOLDOWN;
    phaseSounds.playWhistle();
    this.host.emitSound(this.host.getPlayerPos(), 22, '#a3e635', 'FIU-FIU!', true);
    this.host.setBanner('assobiar', 'FIU-FIU! O LO-BO ouviu! Saia daí e dê a volta!');
  }

  private mimic(): void {
    if (this.host.getLevel().mimicSound !== 'siren') return;
    this.cooldown = COOLDOWN;
    const echo = this.findNear(ECHO_RADIUS, (i) => i.kind === 'echoSpot');
    phaseSounds.playSiren(echo !== null);
    if (!echo) {
      this.host.emitSound(this.host.getPlayerPos(), 3.5, '#93c5fd', 'uii...', false);
      this.host.setBanner('eco', 'Saiu baixinho... Procure o muro com E-CO, no círculo azul!');
      return;
    }
    this.host.activateProp(echo.id, 2.5);
    this.host.emitSound(this.host.getPlayerPos(), 26, '#38bdf8', 'UII-UII!', false);
    this.host.scareEnemies(FLEE_SECONDS);
    this.host.setBanner('correr', 'Eles acham que é a PO-LÍ-CI-A! COR-RA para o beco!');
  }

  private hit(): void {
    const target = this.findNear(HIT_RADIUS, (i) => i.kind === 'alarmCar' || i.kind === 'bikeBell');
    if (!target) {
      this.host.setBanner('bater', 'Chegue perto de algo que faz barulho e aperte BA-TER!');
      return;
    }
    this.cooldown = COOLDOWN;
    if (target.kind === 'alarmCar') {
      phaseSounds.playCarAlarm();
      this.host.activateProp(target.id, FLEE_SECONDS);
      this.host.emitSound(target, 26, '#ef4444', 'BII-BII!', false);
      this.host.scareEnemies(FLEE_SECONDS);
      this.host.setBanner('alarme', 'O A-LAR-ME espantou a van! COR-RA para o beco!');
    } else {
      phaseSounds.playBell();
      this.host.activateProp(target.id, 2.0);
      this.host.emitSound(target, 26, '#fbbf24', 'TRIIM!', true);
      this.host.setBanner('sino', 'TRIIM! O LO-BO vem aí! Vá para as pedras do riacho!');
    }
  }

  private findNear(radius: number, match: (i: InteractableDef) => boolean): InteractableDef | null {
    const pos = this.host.getPlayerPos();
    let best: InteractableDef | null = null;
    let bestDist = radius;
    for (const item of this.host.getLevel().interactables) {
      if (!match(item)) continue;
      const d = distance2D(pos, item);
      if (d <= bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }
}
