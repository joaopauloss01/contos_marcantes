import type { LevelDef } from '../types';
import { cover, frame, lamp, solid } from './helpers';

/**
 * Fase 8 — O Aliciador do Galpão (bancadas, lonas, iscas de doces e um carrinho de caixas).
 * - Iscas são armadilhas: encostar nelas toca um sininho e ele vem correndo.
 * - Solução principal: passar ABAIXADO sob lonas e bancadas, ASSOBIAR para puxá-lo ao fundo e
 *   EMPURRAR o carrinho, que abre a passagem da escada e fecha o corredor.
 * - Solução alternativa: JOGAR uma pedra no latão do canto em vez de assobiar.
 */
export const PHASE_08_WAREHOUSE: LevelDef = {
  id: 'phase08',
  number: 8,
  totalPhases: 11,
  title: 'Fase 8 — O Aliciador do Galpão',
  subtitle: 'Diga NÃO aos doces e feche o corredor!',
  mode: 'night',
  groundStyle: 'concrete',
  bounds: { minX: -11, maxX: 11, minZ: -32, maxZ: 12 },
  spawn: { x: -7.6, z: 9.8 },
  spawnFacing: Math.PI,
  exitZone: { x: -6, z: -30.2, w: 4, d: 2.2, labelWordKey: 'saida', initiallyOpen: true },
  obstacles: [
    ...frame({ halfW: 11, south: 12, north: -32, gapX: -6, gapW: 4, height: 2.8, color: '#5b5560' }),

    // Entrada: parede do galpão com uma porta aberta (direita) e uma lona (esquerda)
    solid('front-m', 'wall', -0.8, 4.6, 9.6, 0.8, 2.6, { color: '#6b5f58' }),
    solid('front-r', 'wall', 9.4, 4.6, 3.2, 0.8, 2.6, { color: '#6b5f58' }),
    solid('front-l', 'wall', -10.2, 4.6, 1.6, 0.8, 2.6, { color: '#6b5f58' }),
    cover('tarp-1', 'tarp', -7.5, 4.6, 3.8, 0.8, 2.4, { color: '#0f766e', crawlable: true }),

    // Lado esquerdo: caminho abaixado
    cover('bench-1', 'workbench', -8.0, -1.4, 3.0, 1.8, 1.25, { crawlable: true }),
    cover('crates-1', 'crate', -4.6, 0.4, 1.8, 1.8, 1.5, { color: '#a16207', labelWordKey: 'caixa' }),
    cover('bench-2', 'workbench', -8.0, -7.0, 3.0, 1.8, 1.25, { crawlable: true }),
    cover('crates-2', 'crate', -5.0, -9.6, 1.8, 1.8, 1.5, { color: '#a16207', labelWordKey: 'caixa' }),
    cover('tarp-2', 'tarp', -8.0, -12.2, 5.6, 0.8, 2.4, { color: '#b45309', crawlable: true }),
    // Centro e direita
    cover('crates-3', 'crate', 1.2, -5.8, 2.2, 1.8, 1.5, { color: '#a16207', labelWordKey: 'caixa' }),
    cover('bench-3', 'workbench', 6.4, -1.8, 3.2, 1.8, 1.25, { crawlable: true }),
    cover('crates-4', 'crate', 0.4, -14.6, 2.2, 1.8, 1.5, { color: '#a16207', labelWordKey: 'caixa' }),
    cover('bucket', 'trashBin', 9.6, 1.6, 1.3, 1.3, 1.2, { color: '#64748b', metalNoise: true, labelWordKey: 'latao' }),

    // Parede do fundo com uma passagem (x de 3 a 7)
    solid('back-l', 'wall', -4.0, -19.6, 14.0, 0.8, 2.6, { color: '#6b5f58' }),
    solid('back-r', 'wall', 9.0, -19.6, 4.0, 0.8, 2.6, { color: '#6b5f58' }),
    // Sala da escada, fechada pelo carrinho de caixas
    solid('room-n', 'wall', -0.6, -30.2, 0.8, 3.6, 2.6, { color: '#6b5f58' }),
    solid('room-s', 'wall', -0.6, -21.6, 0.8, 3.4, 2.6, { color: '#6b5f58' }),
    solid('cart', 'cart', -0.6, -25.9, 1.3, 5.2, 2.0, { labelWordKey: 'caixa' }),
  ],
  interactables: [
    { id: 'prompt-tarp', kind: 'prompt', x: -7.6, z: 6.8, labelWordKey: 'abaixar', promptWordKey: 'abaixar', promptText: 'A-BAI-XE para passar por baixo da lona!' },
    { id: 'prompt-whistle', kind: 'prompt', x: -8.0, z: -9.6, labelWordKey: 'assobiar', promptWordKey: 'assobiar', promptText: 'AS-SO-BI-E aqui, depois passe por baixo da lona!' },
    {
      id: 'cart-handle', kind: 'cartHandle', x: 1.6, z: -25.9, labelWordKey: 'caixa',
      promptWordKey: 'bater', promptText: 'O carrinho de CAI-XAS! Aperte BA-TER para empurrar!',
      hit: {
        sound: 'roll', label: 'VRUUM!', color: '#fbbf24', radius: 10, attracts: false, once: true,
        movesObstacle: { id: 'cart', x: 5.0, z: -19.6, w: 4.4, d: 1.3 },
        wordKey: 'fugir', text: 'O corredor fechou! FU-JA pela escada!',
      },
    },
    { id: 'stone-1', kind: 'stone', x: -10.0, z: 1.4, labelWordKey: 'pedra' },
    { id: 'stone-2', kind: 'stone', x: -5.4, z: -5.4, labelWordKey: 'pedra' },
    { id: 'sign-nao-1', kind: 'sign', x: 2.6, z: 2.6, labelWordKey: 'nao', text: 'NÃO', color: '#dc2626' },
    { id: 'sign-nao-2', kind: 'sign', x: -2.4, z: -9.4, labelWordKey: 'nao', text: 'NÃO', color: '#dc2626' },
    { id: 'sign-trap', kind: 'sign', x: 8.8, z: -9.2, labelWordKey: 'nao', text: 'ARMADILHA', color: '#dc2626' },
    { id: 'sign-saida', kind: 'sign', x: -2.8, z: -30.0, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
    { id: 'stairs', kind: 'stairs', x: -6, z: -30.8, labelWordKey: 'saida' },
  ],
  hazards: [
    { id: 'bait-1', kind: 'bait', x: 4.4, z: 1.8, radius: 1.4, noiseRadius: 24 },
    { id: 'bait-2', kind: 'bait', x: -2.0, z: -11.6, radius: 1.3, noiseRadius: 24 },
    { id: 'bait-3', kind: 'bait', x: 7.6, z: -11.0, radius: 1.4, noiseRadius: 24 },
  ],
  streetLights: [
    lamp(5, 8, '#fcd34d', 18), lamp(4.6, 1.6, '#f9a8d4', 18), lamp(-8, -4, '#fcd34d', 18), lamp(2, -10, '#fcd34d', 24), lamp(6, -17, '#fcd34d', 20), lamp(4, -26, '#93c5fd', 22), lamp(-6, -27, '#93c5fd', 28),
  ],
  enemies: [
    {
      id: 'lurer', kind: 'lurer', name: 'O Aliciador',
      waypoints: [{ x: 4.6, z: -3.8 }, { x: 4.8, z: -9.0 }, { x: 4.6, z: -16.8 }, { x: -2.8, z: -16.6 }, { x: 3.6, z: -12.6 }, { x: -2.0, z: -3.0 }],
      patrolSpeed: 2.2, investigateSpeed: 3.7, chaseSpeed: 4.0,
      visionRange: 7.4, visionHalfAngleRad: 0.5, hearingRadius: 8.5,
      alertRate: 0.6, waypointWait: 1.0, investigateWait: 6.0, contactRadius: 0.9,
    },
  ],
  activeSkills: ['crouch', 'run', 'throw', 'whistle', 'hit'],
  whistle: {
    sound: 'whistle', label: 'FIU-FIU!', color: '#a3e635', radius: 22, attracts: true,
    wordKey: 'assobiar', text: 'FIU-FIU! Ele vem ver! A-BAI-XE e dê a volta!',
  },
  throwText: 'A PE-DRA voou! Ele vai ver o barulho!',
  throwLandText: 'BLAM! Ele foi olhar! Vá para o fundo do galpão!',
  wordKeys: ['nao', 'saida', 'caixa', 'fugir'],
  introSpeech: 'Um estranho está oferecendo doces. Eu digo não! Vou passar abaixado, sem tocar em nada!',
  introBannerWordKey: 'nao',
  hintText: 'NÃO toque nos doces! A-BAI-XE sob as lonas e vá até o carrinho.',
  caughtHint: 'Doces de estranhos: NÃO! Passe a-bai-xa-do sob as lonas e AS-SO-BI-E para enganar.',
  caughtTitle: 'Opa! O Aliciador te viu!',
  caughtEmoji: '🍭🚫',
  showBeacon: true,
  beaconZ: -44,
  diaryEntry: {
    phaseNumber: 8,
    title: 'O Aliciador do Galpão',
    antagonistName: 'O Aliciador',
    badgeEmoji: '🍭🚫',
    badgeSubtitle: 'Você disse NÃO aos doces e fechou o caminho do estranho!',
    wordKeys: ['nao', 'saida', 'caixa', 'fugir'],
    safetyTip:
      'Nunca acredite em estranhos que oferecem doces, presentes ou dizem que vão levar você aos seus pais. Diga NÃO e procure ajuda!',
    safetyTipSyllables: 'DO-CE DE ES-TRA-NHO? DI-GA NÃO E PRO-CU-RE A-JU-DA!',
  },
};
