import type { LevelDef } from '../types';
import { cover, frame, lamp, solid } from './helpers';

/**
 * Fase 9 — A Bolha Devoradora (fábrica antiga com hidrante no centro e gosma no chão).
 * - A Bolha não enxerga: vai devagar até o último barulho e volta para tapar o portão.
 * - Solução principal: JOGAR uma pedra perto do hidrante, esperar a Bolha chegar e BATER na válvula.
 * - Solução alternativa: ASSOBIAR perto do hidrante em vez de usar a pedra.
 */
export const PHASE_09_BLOB: LevelDef = {
  id: 'phase09',
  number: 9,
  totalPhases: 11,
  title: 'Fase 9 — A Bolha Devoradora',
  subtitle: 'Leve a Bolha até a água gelada!',
  mode: 'night',
  groundStyle: 'concrete',
  bounds: { minX: -11, maxX: 11, minZ: -32, maxZ: 12 },
  spawn: { x: 0, z: 9.6 },
  spawnFacing: Math.PI,
  exitZone: { x: 0, z: -30.2, w: 4, d: 2.2, labelWordKey: 'saida', initiallyOpen: true },
  obstacles: [
    ...frame({ halfW: 11, south: 12, north: -32, gapX: 0, gapW: 4, height: 2.8, color: '#4d5a56' }),
    solid('hydrant', 'hydrant', 0, -8.0, 1.1, 1.1, 1.3, { blocksVision: false }),
    cover('pipe-l', 'pipe', -8.6, -2.0, 4.6, 1.5, 1.5, { color: '#0e7490' }),
    cover('pipe-r', 'pipe', 8.6, 0.6, 4.6, 1.5, 1.5, { color: '#0e7490' }),
    cover('crate-l', 'crate', -4.0, 4.2, 2.0, 1.8, 1.4, { color: '#7c6a4d', labelWordKey: 'caixa' }),
    cover('pipe-l2', 'pipe', -8.2, -14.0, 5.4, 1.5, 1.5, { color: '#0e7490' }),
    cover('pipe-r2', 'pipe', 8.2, -14.0, 5.4, 1.5, 1.5, { color: '#0e7490' }),
    cover('crate-n1', 'crate', -5.0, -20.6, 2.2, 1.8, 1.4, { color: '#7c6a4d', labelWordKey: 'caixa' }),
    cover('crate-n2', 'crate', 5.0, -20.6, 2.2, 1.8, 1.4, { color: '#7c6a4d', labelWordKey: 'caixa' }),
    // Corredor do portão, que a Bolha tapa com o corpo
    solid('gate-l', 'wall', -6.6, -27.6, 8.8, 0.8, 2.4, { color: '#4d5a56' }),
    solid('gate-r', 'wall', 6.6, -27.6, 8.8, 0.8, 2.4, { color: '#4d5a56' }),
  ],
  interactables: [
    { id: 'prompt-stone', kind: 'prompt', x: 3.6, z: 5.4, labelWordKey: 'bolha', promptWordKey: 'jogar', promptText: 'JO-GUE a PE-DRA perto do hidrante vermelho!' },
    {
      id: 'valve', kind: 'valve', x: 0, z: -8.0, labelWordKey: 'agua',
      promptWordKey: 'agua', promptText: 'Á-GUA gelada! Espere a BO-LHA chegar e aperte BA-TER!',
      hit: {
        sound: 'freeze', label: 'BRRR!', color: '#7dd3fc', radius: 9, attracts: false, pauses: { seconds: 14, radius: 5.2 }, propSeconds: 4,
        wordKey: 'frio', text: 'Que FRI-O! A BO-LHA congelou! COR-RA para o portão!',
        missText: 'A Á-GUA jorrou, mas a BO-LHA está longe. Chame ela primeiro!',
      },
    },
    { id: 'stone-1', kind: 'stone', x: 3.6, z: 7.2, labelWordKey: 'pedra' },
    { id: 'stone-2', kind: 'stone', x: -7.6, z: 1.0, labelWordKey: 'pedra' },
    { id: 'stone-3', kind: 'stone', x: 8.6, z: -4.0, labelWordKey: 'pedra' },
    { id: 'sign-agua', kind: 'sign', x: -2.6, z: -6.8, labelWordKey: 'agua', text: 'ÁGUA', color: '#0284c7' },
    { id: 'sign-saida', kind: 'sign', x: 3.2, z: -30.2, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
  ],
  hazards: [
    { id: 'goo-1', kind: 'slime', x: 0, z: 1.6, radius: 1.7, noiseRadius: 0 },
    { id: 'goo-2', kind: 'slime', x: 4.4, z: -6.2, radius: 1.5, noiseRadius: 0 },
    { id: 'goo-3', kind: 'slime', x: -4.0, z: -11.6, radius: 1.5, noiseRadius: 0 },
    { id: 'goo-4', kind: 'slime', x: 2.4, z: -16.0, radius: 1.6, noiseRadius: 0 },
    { id: 'goo-5', kind: 'slime', x: -1.6, z: -20.6, radius: 1.5, noiseRadius: 0 },
  ],
  streetLights: [
    lamp(-7, 6, '#fcd34d', 20), lamp(7, 4, '#bef264', 18), lamp(0, -7, '#7dd3fc', 30), lamp(-7, -17, '#fcd34d', 20), lamp(7, -18, '#bef264', 18), lamp(0, -26, '#93c5fd', 28),
  ],
  enemies: [
    {
      id: 'blob', kind: 'blob', name: 'Bolha Devoradora',
      waypoints: [{ x: 0, z: -25.2 }],
      patrolSpeed: 2.3, investigateSpeed: 2.5, chaseSpeed: 2.5,
      // Não enxerga: só segue barulho
      visionRange: 0.1, visionHalfAngleRad: 0.1, hearingRadius: 6,
      waypointWait: 2, scanAmplitude: 0.4, investigateWait: 9, contactRadius: 1.75,
    },
  ],
  activeSkills: ['run', 'jump', 'throw', 'whistle', 'hit'],
  whistle: {
    sound: 'whistle', label: 'FIU-FIU!', color: '#a3e635', radius: 24, attracts: true,
    wordKey: 'assobiar', text: 'FIU-FIU! A BO-LHA vem para cá! Fique do outro lado do hidrante!',
  },
  throwText: 'A PE-DRA voou! A BO-LHA vai atrás do barulho!',
  throwLandText: 'TLEC! A BO-LHA está indo devagar até lá!',
  wordKeys: ['bolha', 'agua', 'frio', 'pular'],
  introSpeech: 'Uma Bolha gigante está tapando o portão! Ela é lenta e segue todo barulho. E se eu usar a água gelada?',
  introBannerWordKey: 'bolha',
  hintText: 'Faça barulho perto do hidrante, espere a BO-LHA e BA-TA na válvula!',
  caughtHint: 'A BO-LHA segue o barulho. JO-GUE a PE-DRA perto da Á-GUA e fique do outro lado!',
  caughtTitle: 'Opa! A Bolha te lambuzou!',
  caughtEmoji: '🫧😮',
  showBeacon: true,
  beaconZ: -44,
  diaryEntry: {
    phaseNumber: 9,
    title: 'A Bolha Devoradora',
    antagonistName: 'Bolha Devoradora',
    badgeEmoji: '🫧🧊',
    badgeSubtitle: 'Você congelou a Bolha usando a cabeça!',
    wordKeys: ['bolha', 'agua', 'frio', 'pular'],
    safetyTip:
      'Problemas que crescem devagar não somem se a gente fingir que não vê. Usar o ambiente com criatividade abre o caminho.',
    safetyTipSyllables: 'NÃO FI-QUE PA-RA-DO COM UM PRO-BLE-MA. PEN-SE E PE-ÇA A-JU-DA.',
  },
};
