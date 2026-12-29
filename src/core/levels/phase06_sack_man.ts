import type { LevelDef } from '../types';
import { cover, frame, pole, solid } from './helpers';

/**
 * Fase 6 — O Monstro do Saco (rua antiga de pedra, caixas grandes de papelão e portão de ferro).
 * - Ele para e ESCUTA de tempos em tempos: com a orelha acesa, só escapa quem fica parado.
 * - Solução principal: andar entre as CAIXAS quando a orelha apaga e JOGAR uma lata para a direita no fim.
 * - Solução alternativa: ASSOBIAR do último ponto e se esconder na caixa.
 */
export const PHASE_06_SACK_MAN: LevelDef = {
  id: 'phase06',
  number: 6,
  totalPhases: 11,
  title: 'Fase 6 — O Monstro do Saco',
  subtitle: 'Brinque de estátua e chegue ao portão!',
  mode: 'night',
  groundStyle: 'cobble',
  bounds: { minX: -11, maxX: 11, minZ: -32, maxZ: 12 },
  spawn: { x: -6.4, z: 9.4 },
  spawnFacing: Math.PI,
  exitZone: { x: -6, z: -30.2, w: 3.8, d: 2.2, labelWordKey: 'porta', initiallyOpen: true },
  obstacles: [
    ...frame({ halfW: 11, south: 12, north: -32, gapX: -6, gapW: 3.8, height: 2.6, color: '#4a3f55' }),
    solid('house-l1', 'building', -12.9, 2, 3.8, 18, 5.6, { color: '#54405e', accentColor: '#f59e0b' }),
    solid('house-l2', 'building', -12.9, -20, 3.8, 22, 6.4, { color: '#3e4a63', accentColor: '#dc2626' }),
    solid('house-r1', 'building', 12.9, 0, 3.8, 20, 6.2, { color: '#5a463f', accentColor: '#22c55e' }),
    solid('house-r2', 'building', 12.9, -21, 3.8, 20, 5.4, { color: '#46405e', accentColor: '#38bdf8' }),

    cover('wall-1', 'brickWall', -4.6, 4.4, 3.6, 1.0, 1.35, { color: '#9a3412', labelWordKey: 'muro' }),
    cover('barrel-1', 'trashBin', 3.6, 2.4, 1.3, 1.3, 1.3, { color: '#475569', metalNoise: true, labelWordKey: 'lixeira' }),
    cover('wall-2', 'brickWall', 6.4, -7.2, 4.0, 1.0, 1.35, { color: '#9a3412', labelWordKey: 'muro' }),
    cover('bench-1', 'crate', -4.2, -9.2, 1.8, 1.4, 1.3, { color: '#92703f', labelWordKey: 'caixa' }),
    cover('wall-3', 'brickWall', -7.4, -16.0, 4.2, 1.0, 1.35, { color: '#9a3412', labelWordKey: 'muro' }),
    cover('barrel-2', 'dumpster', 8.8, -26.6, 2.4, 1.6, 1.4, { color: '#166534', metalNoise: true, labelWordKey: 'lixeira' }),
  ],
  interactables: [
    { id: 'box-1', kind: 'bigBox', x: -7.8, z: 1.0, labelWordKey: 'caixa', promptWordKey: 'caixa', promptText: 'Uma CAI-XA grande! Entre e aperte A-BAI-XAR!' },
    { id: 'box-2', kind: 'bigBox', x: 7.6, z: -3.4, labelWordKey: 'caixa' },
    { id: 'box-3', kind: 'bigBox', x: -8.6, z: -9.6, labelWordKey: 'caixa' },
    { id: 'box-4', kind: 'bigBox', x: -8.4, z: -20.4, labelWordKey: 'caixa', promptWordKey: 'jogar', promptText: 'JO-GUE a LA-TA para a direita ou AS-SO-BI-E e entre na CAI-XA!' },
    { id: 'can-1', kind: 'can', x: -5.4, z: -2.6, labelWordKey: 'lata' },
    { id: 'can-2', kind: 'can', x: 5.4, z: -10.2, labelWordKey: 'lata' },
    { id: 'can-3', kind: 'can', x: -5.6, z: -18.4, labelWordKey: 'lata' },
    { id: 'sign-pare', kind: 'sign', x: -10.0, z: 6.4, labelWordKey: 'pare', text: 'PARE', color: '#dc2626' },
    { id: 'sign-porta', kind: 'sign', x: -2.9, z: -30.2, labelWordKey: 'porta', text: 'PORTA', color: '#16a34a' },
  ],
  hazards: [
    { id: 'cans-1', kind: 'cans', x: 0, z: 0.2, radius: 1.3, noiseRadius: 14 },
    { id: 'cans-2', kind: 'cans', x: -5.2, z: -12.8, radius: 1.1, noiseRadius: 14 },
    { id: 'cans-3', kind: 'cans', x: 1.6, z: -20.4, radius: 1.3, noiseRadius: 14 },
  ],
  streetLights: [
    pole(-10, 3.6, '#fbbf24', 22, { flicker: true }), pole(10, -4.4, '#fbbf24', 22, { flicker: true }),
    pole(-10, -13.0, '#fbbf24', 22, { flicker: true }), pole(10, -20.0, '#fbbf24', 22, { flicker: true }), pole(-10, -27.4, '#fbbf24', 24),
  ],
  enemies: [
    {
      id: 'sackman', kind: 'sackman', name: 'Monstro do Saco',
      waypoints: [{ x: 1.0, z: -6.4 }, { x: 2.0, z: -15.6 }, { x: -3.4, z: -23.6 }, { x: 3.2, z: -26.0 }, { x: 2.6, z: -14.0 }],
      patrolSpeed: 1.9, investigateSpeed: 2.7, chaseSpeed: 3.2,
      visionRange: 7.2, visionHalfAngleRad: 0.5, hearingRadius: 8,
      alertRate: 0.55, waypointWait: 1.0, investigateWait: 5.5, contactRadius: 1.0,
      listen: { every: 4.6, lasts: 2.2, radius: 12 },
    },
  ],
  activeSkills: ['crouch', 'sneak', 'throw', 'whistle'],
  whistle: {
    sound: 'whistle', label: 'FIU-FIU!', color: '#a3e635', radius: 20, attracts: true,
    wordKey: 'assobiar', text: 'FIU-FIU! Ele vem aí! Entre na CAI-XA ou saia de perto!',
  },
  throwText: 'A LA-TA voou longe! Ele vai atrás do barulho!',
  throwLandText: 'BLAM! Ele foi ver a LA-TA! Vá para a POR-TA!',
  wordKeys: ['saco', 'ouvir', 'parar', 'porta'],
  introSpeech: 'É o Monstro do Saco! Quando a orelha acender, eu viro estátua!',
  introBannerWordKey: 'saco',
  hintText: 'Orelha acesa: PA-RE! Orelha apagada: ande em SI-LÊN-CIO!',
  caughtHint: 'Quando a orelha acender, fique PA-RA-DO. Dentro da CAI-XA, abaixe e ninguém te vê!',
  caughtTitle: 'Opa! O Monstro do Saco te ouviu!',
  caughtEmoji: '👂😮',
  showBeacon: true,
  beaconZ: -44,
  diaryEntry: {
    phaseNumber: 6,
    title: 'O Monstro do Saco',
    antagonistName: 'Monstro do Saco',
    badgeEmoji: '👂📦',
    badgeSubtitle: 'Você esperou a hora certa e passou sem fazer barulho!',
    wordKeys: ['saco', 'ouvir', 'parar', 'porta'],
    safetyTip: 'Saber a hora de parar, esperar e observar em silêncio ajuda você a enxergar a saída certa.',
    safetyTipSyllables: 'PA-RE, ES-PE-RE E OB-SER-VE. A SA-Í-DA A-PA-RE-CE.',
  },
};
