import type { LevelDef, ObstacleDef } from '../types';

/**
 * Riacho: corta o parque de lado a lado. Só dá para passar pela PONTE (centro)
 * ou PULANDO de pedra em pedra na travessia da direita.
 */
const STONES_X = 8.6;
const STONES_W = 2.4;
const WATER_STRIPS_Z = [-11.1, -13.3, -15.5];
const STEPPING_STONES_Z = [-12.2, -14.4];

const water = (id: string, x: number, z: number, w: number, d: number, jumpable: boolean): ObstacleDef => ({
  id,
  kind: 'water',
  x,
  z,
  w,
  d,
  height: 0.05,
  blocksVision: false,
  lowCover: false,
  jumpable,
});

/**
 * Fase 4 — O Lobo Mau (parque à noite, riacho, ponte e tronco caído).
 * - Solução principal: ASSOBIAR longe da ponte, dar a volta, CORRER pela ponte e PULAR o tronco.
 * - Solução alternativa: BATER no sino da bicicleta e PULAR as pedras do riacho.
 */
export const PHASE_04_WOLF: LevelDef = {
  id: 'phase04',
  number: 4,
  totalPhases: 11,
  title: 'Fase 4 — O Lobo Mau',
  subtitle: 'Engane o Lobo e atravesse o riacho!',
  mode: 'night',
  groundStyle: 'park',
  bounds: { minX: -12, maxX: 12, minZ: -32, maxZ: 12 },
  spawn: { x: 0, z: 9.6 },
  spawnFacing: Math.PI,
  exitZone: { x: 0, z: -30.2, w: 5.0, d: 2.2, labelWordKey: 'saida', initiallyOpen: true },
  obstacles: [
    // Cerca do parque
    { id: 'fence-l', kind: 'wall', x: -12.6, z: -10, w: 1.2, d: 46, height: 1.8, color: '#4b3a2c', blocksVision: true, lowCover: false },
    { id: 'fence-r', kind: 'wall', x: 12.6, z: -10, w: 1.2, d: 46, height: 1.8, color: '#4b3a2c', blocksVision: true, lowCover: false },
    { id: 'fence-s', kind: 'wall', x: 0, z: 12.6, w: 26, d: 1.2, height: 1.8, color: '#4b3a2c', blocksVision: true, lowCover: false },
    { id: 'fence-nl', kind: 'wall', x: -7.6, z: -31.8, w: 9.6, d: 1.2, height: 1.8, color: '#4b3a2c', blocksVision: true, lowCover: false },
    { id: 'fence-nr', kind: 'wall', x: 7.6, z: -31.8, w: 9.6, d: 1.2, height: 1.8, color: '#4b3a2c', blocksVision: true, lowCover: false },

    // Riacho (a ponte ocupa x de -1.6 a 1.6)
    water('water-l', -6.8, -13.3, 10.4, 5.4, false),
    water('water-r', 4.5, -13.3, 5.8, 5.4, false),
    water('water-edge', 10.9, -13.3, 2.2, 5.4, false),
    ...WATER_STRIPS_Z.map((z, i) => water(`water-jump-${i}`, STONES_X, z, STONES_W, 1.0, true)),

    // Lado oeste: arbustos em volta dos quais a criança dá a volta depois de assobiar
    { id: 'bush-w1', kind: 'bush', x: -3.0, z: -2.4, w: 8.0, d: 1.4, height: 1.6, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'tree-w1', kind: 'tree', x: -9.8, z: 1.0, w: 1.8, d: 1.8, height: 4.8, color: '#1f5e36', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'tree-w2', kind: 'tree', x: -9.6, z: -7.4, w: 1.8, d: 1.8, height: 4.6, color: '#266b3f', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'bush-w2', kind: 'bush', x: -4.6, z: 3.6, w: 3.0, d: 1.3, height: 1.5, color: '#14532d', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },

    // Centro: banco e tronco de árvore
    { id: 'bench-c', kind: 'bench', x: 3.4, z: 6.6, w: 2.2, d: 0.9, height: 0.9, color: '#92400e', blocksVision: false, lowCover: true, jumpable: true },
    { id: 'tree-c', kind: 'tree', x: 4.0, z: 1.4, w: 1.8, d: 1.8, height: 4.8, color: '#266b3f', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },

    // Lado leste: cerca viva que separa a bicicleta das pedras do caminho do Lobo
    { id: 'hedge-e', kind: 'bush', x: 5.6, z: -4.0, w: 1.4, d: 7.0, height: 1.6, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'tree-e1', kind: 'tree', x: 10.6, z: 5.6, w: 1.8, d: 1.8, height: 4.8, color: '#1f5e36', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },

    // Margem norte
    { id: 'tree-n1', kind: 'tree', x: -7.0, z: -20.0, w: 1.8, d: 1.8, height: 4.8, color: '#266b3f', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'bush-n1', kind: 'bush', x: 5.2, z: -20.4, w: 3.0, d: 1.3, height: 1.5, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },

    // Tronco caído: último obstáculo, só PULANDO (o Lobo não passa daqui)
    { id: 'hedge-nl', kind: 'bush', x: -7.6, z: -24.6, w: 9.0, d: 1.4, height: 1.7, color: '#14532d', blocksVision: true, lowCover: true },
    { id: 'hedge-nr', kind: 'bush', x: 7.6, z: -24.6, w: 9.0, d: 1.4, height: 1.7, color: '#14532d', blocksVision: true, lowCover: true },
    { id: 'log', kind: 'log', x: 0, z: -24.6, w: 6.2, d: 0.9, height: 0.8, color: '#6b4423', blocksVision: false, lowCover: true, jumpable: true, labelWordKey: 'tronco' },
  ],
  interactables: [
    { id: 'bridge', kind: 'bridge', x: 0, z: -13.3, labelWordKey: 'ponte' },
    ...STEPPING_STONES_Z.map((z, i) => ({
      id: `step-${i}`,
      kind: 'steppingStone' as const,
      x: STONES_X,
      z,
      labelWordKey: 'pular',
    })),
    {
      id: 'bike',
      kind: 'bikeBell',
      x: 8.4,
      z: 1.6,
      labelWordKey: 'sino',
      promptWordKey: 'bater',
      promptText: 'A bicicleta tem um SI-NO! Aperte BA-TER e saia de perto!',
      hit: {
        sound: 'bell', label: 'TRIIM!', color: '#fbbf24', radius: 26, attracts: true, propSeconds: 2,
        wordKey: 'sino', text: 'TRIIM! O LO-BO vem aí! Vá para as pedras do riacho!',
      },
    },
    {
      id: 'prompt-whistle',
      kind: 'prompt',
      x: -8.4,
      z: 0.0,
      labelWordKey: 'assobiar',
      promptWordKey: 'assobiar',
      promptText: 'Bom lugar! Aperte AS-SO-BI-AR e dê a volta no ar-bus-to!',
    },
    {
      id: 'prompt-stones',
      kind: 'prompt',
      x: STONES_X,
      z: -9.6,
      labelWordKey: 'pular',
      promptWordKey: 'pular',
      promptText: 'PU-LE de pedra em pedra para atravessar!',
    },
    {
      id: 'prompt-log',
      kind: 'prompt',
      x: 0,
      z: -22.8,
      labelWordKey: 'tronco',
      promptWordKey: 'pular',
      promptText: 'Um TRON-CO caído! PU-LE por cima!',
    },
    { id: 'sign-ponte', kind: 'sign', x: -3.0, z: -9.8, labelWordKey: 'ponte', text: 'PONTE', color: '#92400e' },
    { id: 'sign-saida', kind: 'sign', x: 3.8, z: -29.4, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
  ],
  streetLights: [
    { x: -3.4, z: 7.4, color: '#fcd34d', intensity: 18, distance: 16, hasPole: true, armDirX: 1 },
    { x: 11.0, z: -1.4, color: '#fcd34d', intensity: 16, distance: 15, hasPole: true, armDirX: -1 },
    { x: -3.0, z: -17.6, color: '#fcd34d', intensity: 18, distance: 16, hasPole: true, armDirX: 1 },
    { x: 3.4, z: -27.4, color: '#fcd34d', intensity: 18, distance: 15, hasPole: true, armDirX: -1 },
  ],
  enemies: [
    {
      id: 'wolf',
      kind: 'wolf',
      name: 'Lobo Mau',
      waypoints: [
        { x: -3.4, z: -7.4 },
        { x: 2.4, z: -8.2 },
        { x: 0, z: -9.6 },
        { x: 0, z: -18.4 },
        { x: 0, z: -9.6 },
      ],
      patrolSpeed: 2.5,
      investigateSpeed: 3.4,
      chaseSpeed: 5.3,
      visionRange: 7.4,
      visionHalfAngleRad: 0.55,
      hearingRadius: 9,
      startIndex: 0,
      alertRate: 0.6,
      investigateWait: 6.0,
      chaseSeconds: 2.6,
      chaseSound: 'howl',
      restWordKey: 'lobo',
      restText: 'Ufa! O LO-BO cansou e perdeu você de vista!',
      contactRadius: 1.0,
    },
  ],
  activeSkills: ['crouch', 'run', 'jump', 'whistle', 'hit'],
  whistle: {
    sound: 'whistle', label: 'FIU-FIU!', color: '#a3e635', radius: 22, attracts: true,
    wordKey: 'assobiar', text: 'FIU-FIU! O LO-BO ouviu! Saia daí e dê a volta!',
  },
  wordKeys: ['lobo', 'mato', 'correr', 'ponte'],
  introSpeech: 'Auuu! É o Lobo Mau, bem em frente à ponte! Preciso pensar no caminho mais esperto!',
  introBannerWordKey: 'lobo',
  hintText: 'AS-SO-BI-E longe da PON-TE, espere o LO-BO vir e dê a volta!',
  caughtHint:
    'Primeiro chame o LO-BO para longe: AS-SO-BI-E ou BA-TA no SI-NO. Se ele te vir, COR-RA!',
  caughtTitle: 'Opa! O Lobo te achou!',
  caughtEmoji: '🐺😮',
  showBeacon: true,
  beaconZ: -42,
  diaryEntry: {
    phaseNumber: 4,
    title: 'O Lobo Mau',
    antagonistName: 'Lobo Mau',
    badgeEmoji: '🐺🌉',
    badgeSubtitle: 'Você pensou com calma e enganou o Lobo Mau!',
    wordKeys: ['lobo', 'mato', 'correr', 'ponte'],
    safetyTip:
      'Mesmo quando o coração bate rápido, parar para pensar no caminho mais esperto ajuda a vencer o medo.',
    safetyTipSyllables: 'PA-RE, RES-PI-RE E PEN-SE NO CA-MI-NHO MAIS ES-PER-TO.',
  },
};
