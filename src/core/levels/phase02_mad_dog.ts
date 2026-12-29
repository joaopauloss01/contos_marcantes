import type { LevelDef } from '../types';

/**
 * Fase 2 — O Cachorro Louco
 * Cenário: Terreno baldio / quintal murado do portão quebrado à noite.
 * Habilidades principais: Andar Silenciosamente (Q) + Pular (Espaço) + Jogar Osso/Graveto (E / toque).
 */
export const PHASE_02_MAD_DOG: LevelDef = {
  id: 'phase02',
  number: 2,
  totalPhases: 11,
  title: 'Fase 2 — O Cachorro Louco',
  subtitle: 'Pule as folhas secas e distraia o cão com um osso!',
  mode: 'night',
  groundStyle: 'yard',
  bounds: { minX: -11.5, maxX: 11.5, minZ: -36, maxZ: 12 },
  spawn: { x: 0, z: 9.8 },
  spawnFacing: Math.PI,
  exitZone: {
    x: 0,
    z: -34.2,
    w: 5.4,
    d: 2.2,
    labelWordKey: 'saida',
    initiallyOpen: true,
  },
  obstacles: [
    // Muros e cercas altas delimitando o terreno baldio
    { id: 'wall-l', kind: 'brickWall', x: -12.3, z: -12, w: 1.4, d: 50, height: 2.6, color: '#5c4033', blocksVision: true, lowCover: false },
    { id: 'wall-r', kind: 'brickWall', x: 12.3, z: -12, w: 1.4, d: 50, height: 2.6, color: '#5c4033', blocksVision: true, lowCover: false },
    { id: 'wall-s', kind: 'brickWall', x: 0, z: 12.6, w: 26, d: 1.2, height: 2.0, color: '#5c4033', blocksVision: true, lowCover: false },
    { id: 'wall-nl', kind: 'brickWall', x: -7.8, z: -35.8, w: 10.2, d: 1.4, height: 2.6, color: '#5c4033', blocksVision: true, lowCover: false },
    { id: 'wall-nr', kind: 'brickWall', x: 7.8, z: -35.8, w: 10.2, d: 1.4, height: 2.6, color: '#5c4033', blocksVision: true, lowCover: false },

    // === TRECHO 1: Entrada do Portão Quebrado ===
    { id: 'bush-s-l', kind: 'bush', x: -8.0, z: 6.2, w: 3.2, d: 1.5, height: 1.55, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'brick-s-r', kind: 'brickWall', x: 7.2, z: 4.8, w: 3.2, d: 1.0, height: 1.35, color: '#9a3412', blocksVision: true, lowCover: true, labelWordKey: 'muro' },
    { id: 'log-1', kind: 'log', x: 0, z: 4.6, w: 4.8, d: 0.9, height: 0.7, color: '#6b4226', blocksVision: false, lowCover: false, jumpable: true },
    { id: 'tree-s-l', kind: 'tree', x: -9.5, z: 0.2, w: 1.8, d: 1.8, height: 4.8, color: '#1f5e36', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'tree-s-r', kind: 'tree', x: 9.4, z: -0.8, w: 1.8, d: 1.8, height: 4.6, color: '#266b3f', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },

    // === TRECHO 2: Pátio da Casinha do Cachorro ===
    { id: 'lowFence-mid-l', kind: 'lowFence', x: -4.8, z: -3.4, w: 5.0, d: 0.65, height: 0.78, color: '#854d0e', blocksVision: false, lowCover: false, jumpable: true, labelWordKey: 'cerca' },
    { id: 'doghouse-1', kind: 'doghouse', x: -6.8, z: -8.8, w: 3.0, d: 2.6, height: 2.25, color: '#92400e', accentColor: '#7f1d1d', blocksVision: true, lowCover: false },
    { id: 'lowFence-mid-r', kind: 'lowFence', x: 5.6, z: -11.4, w: 4.8, d: 0.65, height: 0.78, color: '#854d0e', blocksVision: false, lowCover: false, jumpable: true, labelWordKey: 'cerca' },
    { id: 'car-old', kind: 'car', x: 6.2, z: -16.8, w: 2.1, d: 4.2, height: 1.45, color: '#52525b', accentColor: '#a1a1aa', blocksVision: true, lowCover: true, labelWordKey: 'carro', facingY: 0 },
    { id: 'bush-mid-l', kind: 'bush', x: -8.4, z: -17.4, w: 2.8, d: 1.5, height: 1.55, color: '#14532d', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'tree-mid-l', kind: 'tree', x: -9.4, z: -22.2, w: 1.8, d: 1.8, height: 4.9, color: '#1f5e36', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },

    // === TRECHO 3: A Cerca Baixa da Saída ===
    { id: 'brick-n-l', kind: 'brickWall', x: -6.8, z: -26.6, w: 3.0, d: 1.0, height: 1.35, color: '#9a3412', blocksVision: true, lowCover: true, labelWordKey: 'muro' },
    { id: 'bush-n-r', kind: 'bush', x: 7.8, z: -26.2, w: 3.0, d: 1.5, height: 1.55, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'lowFence-exit', kind: 'lowFence', x: 0, z: -30.2, w: 6.8, d: 0.65, height: 0.78, color: '#854d0e', blocksVision: false, lowCover: false, jumpable: true, labelWordKey: 'cerca' },
  ],
  hazards: [
    // Folhas secas (CREC!) e poças d'água (SPLASH!) — passar pulando ou em SI-LÊN-CIO evita o barulho!
    { id: 'leaves-1', kind: 'leaves', x: 0, z: 6.8, radius: 1.85, noiseRadius: 15.5 },
    { id: 'puddle-1', kind: 'puddle', x: -3.8, z: 1.8, radius: 1.75, noiseRadius: 14.5 },
    { id: 'leaves-2', kind: 'leaves', x: 1.2, z: -8.8, radius: 2.1, noiseRadius: 16.0 },
    { id: 'puddle-2', kind: 'puddle', x: -2.2, z: -15.4, radius: 1.9, noiseRadius: 14.5 },
    { id: 'leaves-3', kind: 'leaves', x: 3.4, z: -20.8, radius: 1.9, noiseRadius: 15.5 },
    { id: 'leaves-4', kind: 'leaves', x: 0, z: -27.2, radius: 2.0, noiseRadius: 15.5 },
    { id: 'puddle-3', kind: 'puddle', x: -5.6, z: -31.8, radius: 1.7, noiseRadius: 14.5 },
  ],
  interactables: [
    // Ossos e gravetos para jogar longe e distrair o cachorro!
    { id: 'bone-1', kind: 'bone', x: -4.8, z: 8.0, labelWordKey: 'osso' },
    { id: 'stick-1', kind: 'stick', x: 5.2, z: 1.6, labelWordKey: 'graveto' },
    { id: 'bone-2', kind: 'bone', x: -7.4, z: -13.4, labelWordKey: 'osso' },
    { id: 'stick-2', kind: 'stick', x: 2.6, z: -15.4, labelWordKey: 'graveto' },
    { id: 'bone-3', kind: 'bone', x: 5.8, z: -23.6, labelWordKey: 'osso' },

    // Placas educativas
    { id: 'sign-dog', kind: 'sign', x: 4.4, z: 8.2, labelWordKey: 'cao', text: 'CÃO BRAVO', color: '#dc2626' },
    { id: 'sign-saida', kind: 'sign', x: 4.0, z: -33.2, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
  ],
  streetLights: [
    { x: -7.8, z: 8.4, color: '#f6b73c', intensity: 22, distance: 18, hasPole: true, armDirX: 1 },
    { x: 7.8, z: -4.2, color: '#f6b73c', intensity: 20, distance: 18, flicker: true, hasPole: true, armDirX: -1 },
    { x: -7.8, z: -20.0, color: '#f6b73c', intensity: 22, distance: 18, hasPole: true, armDirX: 1 },
    { x: 7.8, z: -31.8, color: '#f6b73c', intensity: 20, distance: 17, hasPole: true, armDirX: -1 },
  ],
  enemies: [
    {
      id: 'mad-dog',
      kind: 'dog',
      name: 'Cachorro Louco',
      scale: 1.28,
      waypoints: [
        { x: -0.4, z: -1.0 },
        { x: 2.8, z: -6.2 },
        { x: -1.6, z: -11.4 },
        { x: 1.6, z: -24.2 },
        { x: -4.6, z: -22.2 },
        { x: -1.4, z: -11.6 },
      ],
      patrolSpeed: 2.75,
      investigateSpeed: 4.35,
      chaseSpeed: 4.9,
      visionRange: 6.4,
      visionHalfAngleRad: 0.62,
      hearingRadius: 18.0,
      distractDuration: 5.2,
      startIndex: 1,
    },
  ],
  activeSkills: ['crouch', 'sneak', 'run', 'jump', 'throw'],
  wordKeys: ['cao', 'pular', 'chao', 'calma'],
  introSpeech: 'Um cachorro bravo! Ande em silêncio, pule as folhas secas e jogue um osso para longe!',
  introBannerWordKey: 'cao',
  hintText: 'Use SI-LÊN-CIO (Q), PU-LE folhas/poças/cerca e jogue o OS-SO longe!',
  caughtHint: 'Opa! O cachorro te ouviu ou te viu! Mantenha a CAL-MA, use SI-LÊN-CIO, PU-LE as folhas e jogue o OS-SO longe.',
  caughtTitle: 'Opa! O cachorro te alcançou!',
  caughtEmoji: '🐕😮',
  showBeacon: true,
  beaconZ: -46,
  diaryEntry: {
    phaseNumber: 2,
    title: 'O Cachorro Louco',
    antagonistName: 'Cão Bravo do Portão',
    badgeEmoji: '🐕🦴',
    badgeSubtitle: 'Você manteve a calma, andou em silêncio e pulou os obstáculos!',
    wordKeys: ['cao', 'pular', 'chao', 'calma'],
    safetyTip: 'Com animais bravos ou assustados, mantenha a calma, não grite e não corra para cima deles — afaste-se devagar.',
    safetyTipSyllables: 'MAN-TE-NHA A CAL-MA E A-FAS-TE-SE DE-VA-GAR.',
  },
};
