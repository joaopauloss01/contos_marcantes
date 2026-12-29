import type { InteractableDef, LevelDef } from '../types';
import { cover, frame, pole } from './helpers';

const candle = (id: string, x: number, z: number, promptText?: string): InteractableDef => ({
  id, kind: 'candle', x, z, labelWordKey: 'vela', stoneActivates: true,
  promptWordKey: promptText ? 'vela' : undefined, promptText,
  hit: {
    sound: 'puff', label: 'FFFU!', color: '#c4b5fd', radius: 4, attracts: false, once: true,
    wordKey: 'vela', text: 'FFFU! Uma VE-LA apagou! Apague todas para A-BRIR o portão!',
  },
});

/**
 * Fase 10 — O Feiticeiro das Sombras (pátio do casarão, estátuas, runas, corvos e 3 velas mágicas).
 * - As 3 velas fecham o portão. Uma pedra que cai perto apaga a vela; de perto, BATER também apaga.
 * - Os corvos avisam o Feiticeiro quando veem a criança. IMITAR um corvo os distrai.
 */
export const PHASE_10_WIZARD: LevelDef = {
  id: 'phase10',
  number: 10,
  totalPhases: 11,
  title: 'Fase 10 — O Feiticeiro das Sombras',
  subtitle: 'Apague as três velas mágicas!',
  mode: 'night',
  groundStyle: 'courtyard',
  bounds: { minX: -12, maxX: 12, minZ: -32, maxZ: 12 },
  spawn: { x: 0, z: 9.6 },
  spawnFacing: Math.PI,
  exitZone: { x: 0, z: -30.2, w: 5, d: 2.2, labelWordKey: 'abrir', initiallyOpen: false },
  exitNeeds: ['candle-l', 'candle-c', 'candle-r'],
  exitOpenText: 'As três VE-LAS apagaram! O portão vai A-BRIR! Vá para a luz azul!',
  exitClosedText: 'O portão está fechado por MA-GI-A! Apague as três VE-LAS!',
  obstacles: [
    ...frame({ halfW: 12, south: 12, north: -32, gapX: 0, gapW: 5, height: 2.4, color: '#3b3560' }),
    cover('statue-1', 'statue', -4.4, 3.6, 1.7, 1.7, 2.6),
    cover('statue-2', 'statue', 4.4, 3.6, 1.7, 1.7, 2.6),
    cover('hedge-1', 'bush', 0, -1.6, 4.4, 1.3, 1.5, { color: '#1e4d3b', labelWordKey: 'arbusto' }),
    cover('statue-3', 'statue', -8.6, -4.6, 1.7, 1.7, 2.6),
    cover('statue-4', 'statue', 8.6, -4.6, 1.7, 1.7, 2.6),
    cover('statue-5', 'statue', 0, -8.8, 1.9, 1.9, 2.6),
    cover('hedge-2', 'bush', -7.6, -13.4, 4.0, 1.3, 1.5, { color: '#1e4d3b', labelWordKey: 'arbusto' }),
    cover('hedge-3', 'bush', 7.6, -13.4, 4.0, 1.3, 1.5, { color: '#1e4d3b', labelWordKey: 'arbusto' }),
    cover('statue-6', 'statue', 0, -18.4, 1.7, 1.7, 2.6),
  ],
  interactables: [
    candle('candle-l', -7.4, -22.6, 'Uma VE-LA mágica! JO-GUE uma PE-DRA ou aperte BA-TER!'),
    candle('candle-c', 0, -25.6),
    candle('candle-r', 7.4, -22.6, 'Uma VE-LA mágica! JO-GUE uma PE-DRA ou aperte BA-TER!'),
    { id: 'shield', kind: 'shield', x: 0, z: -29.0, labelWordKey: 'magia' },
    { id: 'prompt-crow-l', kind: 'prompt', x: -8.4, z: -11.2, labelWordKey: 'imitar', promptWordKey: 'imitar', promptText: 'Corvos vigias! I-MI-TE um corvo para distrair eles!' },
    { id: 'prompt-crow-r', kind: 'prompt', x: 8.4, z: -11.2, labelWordKey: 'imitar', promptWordKey: 'imitar', promptText: 'Corvos vigias! I-MI-TE um corvo para distrair eles!' },
    { id: 'stone-1', kind: 'stone', x: -6.8, z: 5.6, labelWordKey: 'pedra' },
    { id: 'stone-2', kind: 'stone', x: 6.8, z: 5.6, labelWordKey: 'pedra' },
    { id: 'stone-3', kind: 'stone', x: -10.4, z: -12.0, labelWordKey: 'pedra' },
    { id: 'stone-4', kind: 'stone', x: 10.4, z: -12.0, labelWordKey: 'pedra' },
    { id: 'stone-5', kind: 'stone', x: 0, z: -20.4, labelWordKey: 'pedra' },
  ],
  hazards: [
    { id: 'rune-1', kind: 'rune', x: 0, z: 1.6, radius: 1.5, noiseRadius: 16 },
    { id: 'rune-2', kind: 'rune', x: -4.6, z: -7.6, radius: 1.5, noiseRadius: 16 },
    { id: 'rune-3', kind: 'rune', x: 4.6, z: -7.6, radius: 1.5, noiseRadius: 16 },
    { id: 'rune-4', kind: 'rune', x: -3.2, z: -21.8, radius: 1.4, noiseRadius: 16 },
    { id: 'rune-5', kind: 'rune', x: 3.4, z: -21.8, radius: 1.4, noiseRadius: 16 },
  ],
  streetLights: [
    pole(-11, 7, '#c4b5fd', 20), pole(11, 1, '#c4b5fd', 20), pole(-11, -8, '#c4b5fd', 20), pole(11, -17, '#c4b5fd', 20), pole(-4.4, -28.4, '#93c5fd', 22),
  ],
  enemies: [
    {
      id: 'wizard', kind: 'wizard', name: 'Feiticeiro das Sombras',
      waypoints: [{ x: -5.4, z: -5.0 }, { x: 5.4, z: -5.0 }, { x: 4.6, z: -11.4 }, { x: 3.6, z: -16.4 }, { x: -3.6, z: -16.4 }, { x: -4.6, z: -11.4 }],
      patrolSpeed: 2.2, investigateSpeed: 3.2, chaseSpeed: 3.4,
      visionRange: 7.2, visionHalfAngleRad: 0.5, hearingRadius: 7,
      alertRate: 0.55, waypointWait: 1.1, investigateWait: 4.0, contactRadius: 0.95,
      fleeTo: { x: -11, z: 8 }, fleeSpeed: 6,
    },
    ...([[-9.4, -18.0], [9.4, -18.0]] as const).map(([x, z], i) => ({
      id: `crow-${i + 1}`, kind: 'crow' as const, name: 'Corvo vigia',
      waypoints: [{ x, z }],
      patrolSpeed: 0, investigateSpeed: 0, chaseSpeed: 0,
      visionRange: 6.2, visionHalfAngleRad: Math.PI, hearingRadius: 0,
      alertRate: 0.45, staysOnRoute: true, calls: 'wizard', chaseSound: 'crow' as const,
      callText: 'CRÁ! O corvo avisou o Feiticeiro! Esconda-se atrás do ar-bus-to!',
    })),
  ],
  activeSkills: ['crouch', 'sneak', 'throw', 'mimic', 'hit'],
  mimicEmoji: '🐦‍⬛',
  mimic: {
    sound: 'crow', label: 'CRÁ-CRÁ!', color: '#94a3b8', radius: 12, attracts: false, pauses: { seconds: 14, radius: 15, ids: ['crow-1', 'crow-2'] },
    wordKey: 'imitar', text: 'CRÁ-CRÁ! Os corvos se distraíram! Apague a VE-LA agora!',
    missText: 'CRÁ-CRÁ! Os corvos estão longe. Chegue mais perto!',
  },
  throwText: 'A PE-DRA voou! Será que acerta a VE-LA?',
  throwLandText: 'TLEC! Não acertou a VE-LA, e o Feiticeiro foi ver o barulho!',
  wordKeys: ['magia', 'vela', 'fogo', 'abrir'],
  introSpeech: 'A luz da Delegacia está pertinho! Se eu apagar as três velas, a magia do Feiticeiro acaba!',
  introBannerWordKey: 'magia',
  hintText: 'Apague as três VE-LAS para A-BRIR o portão. Não pise nos desenhos mágicos!',
  caughtHint: 'A-BAI-XE atrás das estátuas quando ele olhar, e I-MI-TE um corvo perto das VE-LAS.',
  caughtTitle: 'Opa! O Feiticeiro te viu!',
  caughtEmoji: '🧙😮',
  showBeacon: true,
  beaconZ: -42,
  diaryEntry: {
    phaseNumber: 10,
    title: 'O Feiticeiro das Sombras',
    antagonistName: 'Feiticeiro das Sombras',
    badgeEmoji: '🧙🕯️',
    badgeSubtitle: 'Você apagou as velas e a magia sombria acabou!',
    wordKeys: ['magia', 'vela', 'fogo', 'abrir'],
    safetyTip:
      'Medos imaginários e histórias assustadoras só parecem invencíveis no escuro. Um passo corajoso de cada vez apaga o medo! E, na vida real, vela e fogo são só para adultos.',
    safetyTipSyllables: 'UM PAS-SO DE CA-DA VEZ A-PA-GA O ME-DO. FO-GO É SÓ PA-RA A-DUL-TOS.',
  },
};
