import type { LevelId, ThrowableKind } from './types';

export interface CoachContext {
  levelId: LevelId;
  isPrologue: boolean;
  elapsedTime: number;
  idleTimer: number;
  fearLevel: number;
  chased: boolean;
  hiddenInCover: boolean;
  inHideout: boolean;
  nearestEnemyDist: number;
  heldItem: ThrowableKind | null;
  heldItemDuration: number;
  exitOpen: boolean;
  hasNearHitTarget: boolean;
  hasHitSkill: boolean;
  hasRotatedCamera: boolean;
  caughtCount: number;
  recentDistraction: boolean;
  usedTipIds: ReadonlySet<string>;
  manualRequest?: boolean;
}

export interface CoachTip {
  clipId: string;
  wordKey: string;
  text: string;
  oncePerPhase?: boolean;
}

export const COACH_TIPS = {
  stayCalm: {
    clipId: 'coach_stay_calm',
    wordKey: 'calma',
    text: 'Calma, você consegue! Corra e se abaixe atrás de um abrigo!',
  },
  throwItem: {
    clipId: 'coach_throw_item',
    wordKey: 'jogar',
    text: 'Você está com um objeto na mão! Toque longe do perigo para jogar e distrair!',
  },
  tapHit: {
    clipId: 'coach_tap_hit',
    wordKey: 'bater',
    text: 'Toque na tela ou aperte bater para acionar esse objeto!',
  },
  distracted: {
    clipId: 'coach_distracted',
    wordKey: 'coragem',
    text: 'Isso! Deu certo! Aproveite agora que o caminho abriu!',
    oncePerPhase: true,
  },
  goodHide: {
    clipId: 'coach_good_hide',
    wordKey: 'escondido',
    text: 'Shhh... muito bem! Continue bem escondidinho até o perigo passar!',
    oncePerPhase: true,
  },
  goExit: {
    clipId: 'coach_go_exit',
    wordKey: 'saida',
    text: 'A saída já está aberta! Siga a luz azul para avançar!',
  },
  cameraTip: {
    clipId: 'coach_camera_tip',
    wordKey: 'luz',
    text: 'Dica: arraste o dedo na tela ou use os botões da câmera para olhar ao redor!',
    oncePerPhase: true,
  },
  observe: {
    clipId: 'coach_observe',
    wordKey: 'calma',
    text: 'Respire fundo! Observe por onde o perigo passa e escolha o melhor esconderijo!',
  },
  courage: {
    clipId: 'coach_courage',
    wordKey: 'coragem',
    text: 'Você está indo muito bem! Use sua inteligência, você tem muita coragem!',
  },
} as const satisfies Record<string, CoachTip>;

export const RETRY_COACH_TIP: CoachTip = {
  clipId: 'coach_retry_encourage',
  wordKey: 'coragem',
  text: 'Não desanime! Agora você já sabe o segredo. Respire fundo e tente de novo!',
};

/**
 * Escolhe uma fala contextual de orientação ou incentivo da narradora.
 * Durante o Prólogo retorna null (a cena já tem narração roteirizada),
 * salvo em pedido manual pelo botão 💡.
 */
export function pickNarratorCoachTip(ctx: CoachContext): CoachTip | null {
  const manual = Boolean(ctx.manualRequest);
  if (ctx.isPrologue && !manual) return null;

  const canShow = (tip: CoachTip): boolean =>
    manual || !tip.oncePerPhase || !ctx.usedTipIds.has(tip.clipId);

  if ((ctx.chased || ctx.fearLevel >= 0.78) && canShow(COACH_TIPS.stayCalm)) {
    return COACH_TIPS.stayCalm;
  }

  if (ctx.heldItem !== null && (ctx.heldItemDuration >= 7 || manual) && canShow(COACH_TIPS.throwItem)) {
    return COACH_TIPS.throwItem;
  }

  if (ctx.hasHitSkill && ctx.hasNearHitTarget && (ctx.idleTimer >= 3.5 || manual) && canShow(COACH_TIPS.tapHit)) {
    return COACH_TIPS.tapHit;
  }

  if (ctx.recentDistraction && canShow(COACH_TIPS.distracted)) {
    return COACH_TIPS.distracted;
  }

  if (
    (ctx.hiddenInCover || ctx.inHideout) &&
    ctx.nearestEnemyDist <= 6.5 &&
    !ctx.chased &&
    canShow(COACH_TIPS.goodHide)
  ) {
    return COACH_TIPS.goodHide;
  }

  if (ctx.exitOpen && (ctx.idleTimer >= 8 || manual) && canShow(COACH_TIPS.goExit)) {
    return COACH_TIPS.goExit;
  }

  if (!ctx.hasRotatedCamera && ctx.elapsedTime >= 15 && !manual && canShow(COACH_TIPS.cameraTip)) {
    return COACH_TIPS.cameraTip;
  }

  if (ctx.idleTimer >= 11 || manual) {
    const pickObserve = Math.floor(ctx.elapsedTime) % 2 === 0 && !ctx.usedTipIds.has(COACH_TIPS.observe.clipId);
    if (pickObserve || (manual && !ctx.usedTipIds.has(COACH_TIPS.observe.clipId))) {
      return COACH_TIPS.observe;
    }
    if (manual && ctx.usedTipIds.has(COACH_TIPS.observe.clipId) && ctx.usedTipIds.has(COACH_TIPS.courage.clipId)) {
      return Math.floor(ctx.elapsedTime) % 2 === 0 ? COACH_TIPS.observe : COACH_TIPS.courage;
    }
    return COACH_TIPS.courage;
  }

  return null;
}
