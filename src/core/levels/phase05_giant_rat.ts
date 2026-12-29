import type { LevelDef } from '../types';
import { cover, frame, hop, lamp, solid } from './helpers';

/**
 * Fase 5 — O Rato Gigante do Bueiro (túnel com canal de água no meio e passarelas dos lados).
 * - Solução principal: PULAR a água, andar em SILÊNCIO e IMITAR um gato perto do rato.
 * - Solução alternativa: BATER nas latas da passarela direita; elas rolam para longe e o rato vai atrás.
 */
export const PHASE_05_RAT: LevelDef = {
  id: 'phase05',
  number: 5,
  totalPhases: 11,
  title: 'Fase 5 — O Rato Gigante',
  subtitle: 'Pule a água e imite um gato!',
  mode: 'night',
  groundStyle: 'tunnel',
  bounds: { minX: -9, maxX: 9, minZ: -32, maxZ: 12 },
  spawn: { x: -5.6, z: 9.4 },
  spawnFacing: Math.PI,
  exitZone: { x: 0, z: -30.2, w: 4.4, d: 2.2, labelWordKey: 'saida', initiallyOpen: true },
  obstacles: [
    ...frame({ halfW: 9, south: 12, north: -32, gapX: 0, gapW: 4.4, height: 3, color: '#54636b' }),

    // Canal no meio do túnel e braços de água que cortam as passarelas (só PULANDO)
    solid('canal', 'water', 0, -2.2, 4.4, 17.6, 0.05, { blocksVision: false }),
    hop('gap-l1', 'water', -5.6, 3.6, 6.8, 1.2, 0.05),
    hop('gap-l2', 'water', -5.6, -6.0, 6.8, 1.2, 0.05),
    hop('gap-r1', 'water', 5.6, 1.4, 6.8, 1.2, 0.05),
    hop('gap-r2', 'water', 5.6, -7.6, 6.8, 1.2, 0.05),

    // Canos e caixas para se esconder no salão do rato
    cover('pipe-l', 'pipe', -5.6, -12.6, 3.6, 1.4, 1.4, { color: '#8a5a44' }),
    cover('pipe-r', 'pipe', 4.6, -12.6, 3.4, 1.4, 1.4, { color: '#8a5a44' }),
    cover('crate-c', 'crate', -1.2, -19.6, 1.8, 1.6, 1.3, { color: '#92703f', labelWordKey: 'caixa' }),
    // Toca do rato: cano grande na parede direita
    solid('nest', 'pipe', 8.0, -22.4, 2.0, 3.0, 2.6, { color: '#475569' }),
  ],
  interactables: [
    { id: 'prompt-jump', kind: 'prompt', x: -5.6, z: 5.6, labelWordKey: 'agua', promptWordKey: 'pular', promptText: 'Tem Á-GUA no caminho! PU-LE por cima!' },
    { id: 'prompt-meow', kind: 'prompt', x: -5.6, z: -10.4, labelWordKey: 'gato', promptWordKey: 'miau', promptText: 'O RA-TO tem medo de GA-TO! Aperte I-MI-TAR!' },
    {
      id: 'cans', kind: 'canStack', x: 7.4, z: -10.0, labelWordKey: 'lata',
      promptWordKey: 'bater', promptText: 'Uma pilha de LA-TAS! Aperte BA-TER!',
      hit: {
        sound: 'clang', label: 'CLANG!', color: '#fbbf24', radius: 24, attracts: true, soundAt: { x: -6.6, z: -15.6 }, propSeconds: 2,
        wordKey: 'lata', text: 'As LA-TAS rolaram para longe! Vá pela direita em SI-LÊN-CIO!',
      },
    },
    { id: 'sign-silencio', kind: 'sign', x: -2.9, z: -9.6, labelWordKey: 'silencio', text: 'SILÊNCIO', color: '#7c3aed' },
    { id: 'sign-saida', kind: 'sign', x: 3.4, z: -30.4, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
    { id: 'stairs', kind: 'stairs', x: 0, z: -30.8, labelWordKey: 'saida' },
  ],
  hazards: [
    { id: 'pud-1', kind: 'puddle', x: -4.0, z: -1.4, radius: 1.3, noiseRadius: 9 },
    { id: 'pud-2', kind: 'puddle', x: 7.0, z: -3.0, radius: 1.3, noiseRadius: 9 },
    { id: 'pud-3', kind: 'puddle', x: 3.0, z: -17.0, radius: 1.5, noiseRadius: 13 },
    { id: 'can-1', kind: 'cans', x: -3.6, z: -23.6, radius: 1.2, noiseRadius: 13 },
  ],
  streetLights: [
    lamp(-6, 6, '#fcd34d', 24), lamp(6, -1, '#fcd34d', 24), lamp(-6, -9, '#86efac', 24), lamp(4, -16, '#fcd34d', 24), lamp(-2, -26, '#93c5fd', 28),
  ],
  enemies: [
    {
      id: 'rat', kind: 'rat', name: 'Rato Gigante',
      waypoints: [{ x: 0, z: -25.2 }, { x: -4.2, z: -21.4 }, { x: 0.6, z: -17.4 }, { x: 3.8, z: -21.4 }],
      patrolSpeed: 2.3, investigateSpeed: 3.6, chaseSpeed: 5.2,
      visionRange: 7.0, visionHalfAngleRad: 0.55, hearingRadius: 8,
      alertRate: 0.9, waypointWait: 0.8, investigateWait: 6.5, contactRadius: 1.0,
      chaseSeconds: 2.8, chaseSound: 'squeak', restWordKey: 'rato', restText: 'Ufa! O RA-TO perdeu você de vista!',
      fleeTo: { x: 6.2, z: -22.4 }, fleeSpeed: 7, scale: 1.15,
    },
  ],
  activeSkills: ['sneak', 'crouch', 'jump', 'mimic', 'hit'],
  mimicEmoji: '🐱',
  mimic: {
    sound: 'meow', label: 'MIAU!', color: '#fdba74', radius: 20, attracts: false, scares: { seconds: 11, radius: 16 },
    wordKey: 'miau', text: 'MI-AU! O RA-TO correu para o cano! Vá para a SA-Í-DA!',
    missText: 'MI-AU! O RA-TO está longe e não ouviu. Chegue mais perto!',
  },
  wordKeys: ['rato', 'gato', 'miau', 'agua'],
  introSpeech: 'Que túnel escuro! Tem um Rato Gigante lá na frente. Do que será que os ratos têm medo?',
  introBannerWordKey: 'rato',
  hintText: 'PU-LE a Á-GUA, ande em SI-LÊN-CIO e I-MI-TE um GA-TO!',
  caughtHint: 'Quando o RA-TO estiver perto, I-MI-TE um GA-TO: MI-AU! Ele foge para o cano.',
  caughtTitle: 'Opa! O Rato Gigante te achou!',
  caughtEmoji: '🐀😮',
  showBeacon: true,
  beaconZ: -44,
  diaryEntry: {
    phaseNumber: 5,
    title: 'O Rato Gigante',
    antagonistName: 'Rato Gigante',
    badgeEmoji: '🐀🐱',
    badgeSubtitle: 'Você usou a voz com esperteza e o Rato Gigante fugiu!',
    wordKeys: ['rato', 'gato', 'miau', 'agua'],
    safetyTip: 'Às vezes, parecer confiante e usar a voz com inteligência assusta até os problemas que parecem gigantes.',
    safetyTipSyllables: 'U-SE A SU-A VOZ COM CO-RA-GEM E IN-TE-LI-GÊN-CIA.',
  },
};
