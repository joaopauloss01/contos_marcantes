import { distance2D } from '../core/physics2d';
import type { EnemyReach, InteractableDef, LevelDef, Rect2D, SkillEffect, SkillId, Vec2 } from '../core/types';
import { phaseSounds, playPhaseSound } from '../render/phaseSounds';

/** O que as habilidades precisam do motor do jogo. */
export interface PhaseActionHost {
  getLevel(): LevelDef;
  getPlayerPos(): Vec2;
  setBanner(wordKey: string, text: string): void;
  /** Onda sonora visível; com `attracts`, os inimigos no alcance vão investigar. */
  emitSound(at: Vec2, radius: number, color: string, label: string, attracts: boolean): void;
  /** Espanta ou deixa parados os inimigos alcançados. Retorna quantos foram. */
  affectEnemies(mode: 'scare' | 'pause', reach: EnemyReach, from: Vec2): number;
  activateProp(id: string, seconds: number): void;
  moveObstacle(id: string, to: Rect2D): void;
  /** Todos os objetos de `exitNeeds` foram acionados. */
  openExit(): void;
}

const COOLDOWN = 2.5;
const PROMPT_RADIUS = 3.0;
const ECHO_RADIUS = 2.4;
const HIT_RADIUS = 3.4;
const STONE_HIT_RADIUS = 2.2;

/** Habilidades ASSOBIAR, IMITAR e BATER, e as dicas de lugar das fases. O efeito de cada uma vem dos dados da fase. */
export class PhaseActions {
  private cooldown = 0;
  private nearPromptId: string | null = null;
  private readonly done = new Set<string>();

  constructor(private readonly host: PhaseActionHost) {}

  public reset(): void {
    this.cooldown = 0;
    this.nearPromptId = null;
    this.done.clear();
  }

  public isDone(id: string): boolean {
    return this.done.has(id);
  }

  public update(dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    const near = this.findNear(this.host.getPlayerPos(), PROMPT_RADIUS, (i) => i.promptText !== undefined);
    if (near && near.id !== this.nearPromptId) {
      this.host.setBanner(near.promptWordKey ?? near.labelWordKey, near.promptText ?? '');
    }
    this.nearPromptId = near?.id ?? null;
  }

  public use(skill: SkillId): void {
    const level = this.host.getLevel();
    if (this.cooldown > 0 || !level.activeSkills.includes(skill)) return;
    if (skill === 'whistle' && level.whistle) this.apply(level.whistle, this.host.getPlayerPos());
    else if (skill === 'mimic') this.mimic(level);
    else if (skill === 'hit') this.hit();
  }

  /** Pedra que caiu em cima de um objeto (vela). Retorna true quando acionou. */
  public stoneLanded(at: Vec2): boolean {
    const target = this.findNear(at, STONE_HIT_RADIUS, (i) => i.stoneActivates === true);
    if (!target?.hit) return false;
    this.apply(target.hit, target, target);
    return true;
  }

  private mimic(level: LevelDef): void {
    if (!level.mimic) return;
    const pos = this.host.getPlayerPos();
    if (!level.mimicNeedsEcho) {
      this.apply(level.mimic, pos);
      return;
    }
    const echo = this.findNear(pos, ECHO_RADIUS, (i) => i.kind === 'echoSpot');
    if (echo) {
      this.apply(level.mimic, pos);
      this.host.activateProp(echo.id, 2.5);
      return;
    }
    this.cooldown = COOLDOWN;
    phaseSounds.playSiren(false);
    this.host.emitSound(pos, 3.5, '#93c5fd', 'uii...', false);
    this.host.setBanner('eco', 'Saiu baixinho... Procure o muro com E-CO, no círculo azul!');
  }

  private hit(): void {
    const target = this.findNear(this.host.getPlayerPos(), HIT_RADIUS, (i) => i.hit !== undefined);
    if (!target?.hit) {
      this.host.setBanner('bater', 'Chegue perto de um objeto com círculo e aperte BA-TER!');
      return;
    }
    this.apply(target.hit, target, target);
  }

  private apply(effect: SkillEffect, from: Vec2, item?: InteractableDef): void {
    this.cooldown = COOLDOWN;
    playPhaseSound(effect.sound);
    if (item) this.host.activateProp(item.id, effect.once ? Infinity : effect.propSeconds ?? 2);
    this.host.emitSound(effect.soundAt ?? from, effect.radius, effect.color, effect.label, effect.attracts);

    let reached = 0;
    if (effect.scares) reached += this.host.affectEnemies('scare', effect.scares, from);
    if (effect.pauses) reached += this.host.affectEnemies('pause', effect.pauses, from);
    const missed = (effect.scares || effect.pauses) && reached === 0 && effect.missText;
    this.host.setBanner(effect.wordKey, missed ? effect.missText! : effect.text);

    if (effect.movesObstacle) this.host.moveObstacle(effect.movesObstacle.id, effect.movesObstacle);
    if (item && effect.once) {
      this.done.add(item.id);
      const needs = this.host.getLevel().exitNeeds;
      if (needs?.includes(item.id) && needs.every((id) => this.done.has(id))) this.host.openExit();
    }
  }

  private findNear(pos: Vec2, radius: number, match: (i: InteractableDef) => boolean): InteractableDef | null {
    let best: InteractableDef | null = null;
    let bestDist = radius;
    for (const item of this.host.getLevel().interactables) {
      if (this.done.has(item.id) || !match(item)) continue;
      const d = distance2D(pos, item);
      if (d <= bestDist) {
        best = item;
        bestDist = d;
      }
    }
    return best;
  }
}
