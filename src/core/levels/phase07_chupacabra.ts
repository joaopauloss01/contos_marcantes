import type { LevelDef } from '../types';
import { cover, frame, hop, lamp, pole, solid } from './helpers';

/**
 * Fase 7 — O Chupa-Cabra (chácara com galinheiro, holofote velho e cerca baixa nos fundos).
 * - Solução principal: IMITAR um bode longe do poste, dar a volta e BATER no interruptor do holofote.
 * - Solução alternativa: JOGAR uma pedra para tirar a criatura de perto do poste.
 * - No fim, PULAR a cerca.
 */
export const PHASE_07_CHUPACABRA: LevelDef = {
  id: 'phase07',
  number: 7,
  totalPhases: 11,
  title: 'Fase 7 — O Chupa-Cabra',
  subtitle: 'Acenda o holofote e pule a cerca!',
  mode: 'night',
  groundStyle: 'yard',
  bounds: { minX: -12, maxX: 12, minZ: -32, maxZ: 12 },
  spawn: { x: 0, z: 9.6 },
  spawnFacing: Math.PI,
  exitZone: { x: 0, z: -30.2, w: 5, d: 2.2, labelWordKey: 'saida', initiallyOpen: true },
  obstacles: [
    ...frame({ halfW: 12, south: 12, north: -32, gapX: 0, gapW: 5, height: 1.8, color: '#5b4330' }),
    cover('hay-1', 'hayBale', -7.0, 0.6, 3.4, 1.5, 1.4),
    cover('hay-2', 'hayBale', 4.6, 3.2, 3.0, 1.5, 1.4),
    cover('bush-1', 'bush', 0, -2.6, 3.6, 1.4, 1.5, { color: '#166534', labelWordKey: 'arbusto' }),
    solid('tree-1', 'tree', 10.0, 5.0, 1.8, 1.8, 4.8, { color: '#266b3f', labelWordKey: 'arvore' }),
    solid('tree-2', 'tree', -10.2, -8.6, 1.8, 1.8, 4.6, { color: '#1f5e36', labelWordKey: 'arvore' }),
    cover('bush-2', 'bush', 9.4, -5.6, 3.0, 1.4, 1.5, { color: '#14532d', labelWordKey: 'arbusto' }),
    solid('coop', 'coop', -6.0, -15.4, 4.2, 3.2, 2.6),
    cover('hay-3', 'hayBale', 2.4, -10.0, 2.8, 1.5, 1.4),
    // Cerca dos fundos: só PULANDO
    solid('back-l', 'wall', -8.0, -25.4, 8.0, 0.8, 1.7, { color: '#5b4330' }),
    solid('back-r', 'wall', 8.0, -25.4, 8.0, 0.8, 1.7, { color: '#5b4330' }),
    hop('fence', 'lowFence', 0, -25.4, 8.2, 0.6, 0.85, { color: '#a16207', labelWordKey: 'cerca' }),
  ],
  interactables: [
    { id: 'prompt-goat', kind: 'prompt', x: -7.0, z: 3.0, labelWordKey: 'som', promptWordKey: 'som', promptText: 'Aqui é longe do poste! Aperte I-MI-TAR: MÉÉ! Depois dê a volta!' },
    {
      id: 'switch', kind: 'lightSwitch', x: 7.6, z: -13.2, labelWordKey: 'luz',
      promptWordKey: 'luz', promptText: 'O botão da LUZ! Aperte BA-TER para acender!',
      hit: {
        sound: 'switchOn', label: 'CLIC!', color: '#fef08a', radius: 14, attracts: false, scares: { seconds: 45 }, propSeconds: 45,
        wordKey: 'luz', text: 'A LUZ acendeu! Ele fugiu! PU-LE a CER-CA!',
      },
    },
    { id: 'prompt-fence', kind: 'prompt', x: 0, z: -23.4, labelWordKey: 'cerca', promptWordKey: 'cerca', promptText: 'PU-LE a CER-CA para sair!' },
    { id: 'stone-1', kind: 'stone', x: 4.6, z: 5.4, labelWordKey: 'pedra' },
    { id: 'stone-2', kind: 'stone', x: 10.0, z: -2.6, labelWordKey: 'pedra' },
    { id: 'stone-3', kind: 'stone', x: -3.4, z: 5.8, labelWordKey: 'pedra' },
    { id: 'sign-luz', kind: 'sign', x: 10.0, z: -14.6, labelWordKey: 'luz', text: 'LUZ', color: '#ca8a04' },
    { id: 'sign-saida', kind: 'sign', x: 3.8, z: -30.2, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
  ],
  hazards: [
    { id: 'leaf-1', kind: 'leaves', x: 3.8, z: -6.2, radius: 1.4, noiseRadius: 12 },
    { id: 'leaf-2', kind: 'leaves', x: -3.0, z: -7.0, radius: 1.4, noiseRadius: 12 },
  ],
  streetLights: [pole(-10.8, 6.4, '#fcd34d', 26), lamp(6.0, 0.0, '#93c5fd', 22), lamp(-3.0, -7.0, '#93c5fd', 24), lamp(-6.0, -12.6, '#fcd34d', 18), pole(-10.8, -20.4, '#93c5fd', 22), pole(4.6, -28.0, '#fcd34d', 24)],
  enemies: [
    {
      id: 'chupacabra', kind: 'chupacabra', name: 'Chupa-Cabra',
      waypoints: [{ x: -2.0, z: -13.0 }, { x: 5.4, z: -14.6 }, { x: 5.6, z: -18.6 }, { x: 0, z: -21.6 }, { x: -2.4, z: -17.6 }],
      patrolSpeed: 2.9, investigateSpeed: 4.2, chaseSpeed: 5.4,
      visionRange: 7.0, visionHalfAngleRad: 0.55, hearingRadius: 9,
      alertRate: 0.6, waypointWait: 0.9, investigateWait: 6.5, contactRadius: 1.0,
      chaseSeconds: 2.4, chaseSound: 'growl', restText: 'Ufa! O Chupa-Cabra perdeu você de vista!',
      fleeTo: { x: -10.4, z: -22.6 }, fleeSpeed: 8,
    },
  ],
  activeSkills: ['crouch', 'jump', 'throw', 'mimic', 'hit'],
  mimicEmoji: '🐐',
  mimic: {
    sound: 'goat', label: 'MÉÉ!', color: '#fde68a', radius: 26, attracts: true,
    wordKey: 'som', text: 'MÉÉ! Ele acha que é um bode! Saia daí e vá para a LUZ!',
  },
  throwText: 'A PE-DRA voou! Ele vai atrás do SOM!',
  throwLandText: 'TLEC! Ele foi ver o SOM! Corra para o poste da LUZ!',
  wordKeys: ['luz', 'cerca', 'bater', 'som'],
  introSpeech: 'É o Chupa-Cabra da história do vovô! Dizem que ele odeia luz forte...',
  introBannerWordKey: 'som',
  hintText: 'I-MI-TE um bode longe do poste e depois acenda a LUZ!',
  caughtHint: 'Faça um SOM longe do poste, espere ele vir, dê a volta e acenda a LUZ!',
  caughtTitle: 'Opa! O Chupa-Cabra te achou!',
  caughtEmoji: '👽🐐',
  showBeacon: true,
  beaconZ: -44,
  diaryEntry: {
    phaseNumber: 7,
    title: 'O Chupa-Cabra',
    antagonistName: 'Chupa-Cabra',
    badgeEmoji: '🐐💡',
    badgeSubtitle: 'Você acendeu a luz e o medo do escuro foi embora!',
    wordKeys: ['luz', 'cerca', 'bater', 'som'],
    safetyTip: 'Quando alguma coisa nos assusta no escuro, procurar um lugar bem iluminado traz segurança.',
    safetyTipSyllables: 'COM ME-DO DO ES-CU-RO? PRO-CU-RE UM LU-GAR COM LUZ.',
  },
};
