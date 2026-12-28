import type { LevelDef } from '../types';

/**
 * Fase 1 — Os Ladrões do Beco
 * Habilidades principais: Abaixar/Esconder + Jogar Pedra (também vencível em furtividade pura).
 */
export const PHASE_01_THIEVES: LevelDef = {
  id: 'phase01',
  number: 1,
  totalPhases: 11,
  title: 'Fase 1 — Os Ladrões do Beco',
  subtitle: 'Passe sem ser visto pelas lanternas!',
  mode: 'night',
  bounds: { minX: -11, maxX: 11, minZ: -24, maxZ: 10 },
  spawn: { x: 0, z: 7.5 },
  spawnFacing: Math.PI, // olhando para o norte (-Z)
  exitZone: {
    x: 0,
    z: -22.2,
    w: 5.0,
    d: 2.2,
    labelWordKey: 'saida',
    initiallyOpen: true,
  },
  obstacles: [
    // Fachadas de lojas fechadas delimitando o beco (estilo corredor atmosférico RE)
    { id: 'shop-l1', kind: 'building', x: -12.8, z: 3, w: 3.6, d: 14, height: 6.2, color: '#273449', accentColor: '#3b82f6', blocksVision: true, lowCover: false },
    { id: 'shop-l2', kind: 'building', x: -12.8, z: -13, w: 3.6, d: 18, height: 7.2, color: '#1f2d42', accentColor: '#f59e0b', blocksVision: true, lowCover: false },
    { id: 'shop-r1', kind: 'building', x: 12.8, z: 3, w: 3.6, d: 14, height: 6.6, color: '#243247', accentColor: '#0ea5e9', blocksVision: true, lowCover: false },
    { id: 'shop-r2', kind: 'building', x: 12.8, z: -13, w: 3.6, d: 18, height: 6.0, color: '#2a384e', accentColor: '#eab308', blocksVision: true, lowCover: false },

    // Muros sul e norte ao redor do portão de saída
    { id: 'wall-south', kind: 'wall', x: 0, z: 10.6, w: 24, d: 1.2, height: 2.4, color: '#334155', blocksVision: true, lowCover: false },
    { id: 'wall-north-l', kind: 'wall', x: -7.2, z: -23.8, w: 9.2, d: 1.4, height: 2.8, color: '#334155', blocksVision: true, lowCover: false },
    { id: 'wall-north-r', kind: 'wall', x: 7.2, z: -23.8, w: 9.2, d: 1.4, height: 2.8, color: '#334155', blocksVision: true, lowCover: false },

    // Coberturas baixas: caixotes de madeira (CAI-XA)
    { id: 'crate-start-l', kind: 'crate', x: -3.2, z: 3.6, w: 2.4, d: 1.5, height: 1.25, color: '#a16207', blocksVision: true, lowCover: true, labelWordKey: 'caixa' },
    { id: 'crate-mid-l1', kind: 'crate', x: -6.8, z: -3.8, w: 2.5, d: 1.8, height: 1.35, color: '#92400e', blocksVision: true, lowCover: true, labelWordKey: 'caixa' },
    { id: 'crate-mid-r1', kind: 'crate', x: 6.4, z: 0.6, w: 2.2, d: 1.8, height: 1.3, color: '#a16207', blocksVision: true, lowCover: true, labelWordKey: 'caixa' },
    { id: 'crate-top-l', kind: 'crate', x: -5.4, z: -13.6, w: 2.6, d: 1.6, height: 1.3, color: '#b45309', blocksVision: true, lowCover: true, labelWordKey: 'caixa' },
    { id: 'crate-top-c', kind: 'crate', x: 0.2, z: -10.8, w: 2.4, d: 1.4, height: 1.28, color: '#a16207', blocksVision: true, lowCover: true, labelWordKey: 'caixa' },

    // Latões de lixo metálicos (LA-TÃO)
    { id: 'dumpster-r1', kind: 'dumpster', x: 6.8, z: -6.4, w: 2.2, d: 1.6, height: 1.38, color: '#1e5f4d', blocksVision: true, lowCover: true, labelWordKey: 'latao' },
    { id: 'dumpster-l1', kind: 'dumpster', x: -7.2, z: -18.2, w: 2.2, d: 1.6, height: 1.38, color: '#1e5f4d', blocksVision: true, lowCover: true, labelWordKey: 'latao' },
    { id: 'dumpster-r2', kind: 'dumpster', x: 6.6, z: -16.8, w: 2.2, d: 1.6, height: 1.38, color: '#1f4e5f', blocksVision: true, lowCover: true, labelWordKey: 'latao' },

    // Carro estacionado (ótimo abrigo lateral)
    { id: 'car-1', kind: 'car', x: 2.4, z: -2.6, w: 4.2, d: 2.0, height: 1.45, color: '#64748b', accentColor: '#e2e8f0', blocksVision: true, lowCover: true, labelWordKey: 'carro', facingY: Math.PI * 0.5 },
    { id: 'car-2', kind: 'car', x: -3.2, z: -17.6, w: 2.0, d: 4.0, height: 1.45, color: '#7c2d12', accentColor: '#e2e8f0', blocksVision: true, lowCover: true, labelWordKey: 'carro', facingY: 0 },
  ],
  interactables: [
    // Pedras estrategicamente posicionadas e fáceis de ver
    { id: 'stone-1', kind: 'stone', x: -1.4, z: 4.8, labelWordKey: 'pedra' },
    { id: 'stone-2', kind: 'stone', x: 4.4, z: -4.6, labelWordKey: 'pedra' },
    { id: 'stone-3', kind: 'stone', x: -2.8, z: -11.4, labelWordKey: 'pedra' },

    // Placas educativas de leitura funcional
    { id: 'sign-pare', kind: 'sign', x: 4.6, z: 5.8, labelWordKey: 'pare', text: 'PARE', color: '#dc2626' },
    { id: 'sign-saida', kind: 'sign', x: 3.4, z: -21.2, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
  ],
  streetLights: [
    { x: -8.6, z: 5.2, color: '#f6b73c', intensity: 22, distance: 16, hasPole: true },
    { x: 8.6, z: -1.6, color: '#f6b73c', intensity: 20, distance: 15, flicker: true, hasPole: true },
    { x: -8.6, z: -11.0, color: '#f6b73c', intensity: 22, distance: 16, hasPole: true },
    { x: 8.6, z: -17.6, color: '#f6b73c', intensity: 20, distance: 15, hasPole: true },
    { x: 0, z: -21.8, color: '#38bdf8', intensity: 20, distance: 14, hasPole: false },
  ],
  enemies: [
    {
      id: 'thief-1',
      kind: 'thief',
      name: 'Ladrão da Esquina',
      waypoints: [
        { x: -3.2, z: -0.4 },
        { x: -2.8, z: -7.4 },
        { x: 3.4, z: -7.4 },
        { x: 2.2, z: -0.2 },
      ],
      patrolSpeed: 2.05,
      investigateSpeed: 2.6,
      chaseSpeed: 3.1,
      visionRange: 6.4,
      visionHalfAngleRad: 0.44,
      hearingRadius: 10.5,
      startIndex: 1,
    },
    {
      id: 'thief-2',
      kind: 'thief',
      name: 'Ladrão do Portão',
      waypoints: [
        { x: 4.0, z: -12.6 },
        { x: -0.2, z: -15.4 },
        { x: 4.2, z: -19.2 },
        { x: -0.4, z: -19.2 },
      ],
      patrolSpeed: 1.95,
      investigateSpeed: 2.55,
      chaseSpeed: 3.0,
      visionRange: 6.2,
      visionHalfAngleRad: 0.42,
      hearingRadius: 10.5,
      startIndex: 0,
    },
  ],
  activeSkills: ['crouch', 'sneak', 'run', 'jump', 'throw'],
  wordKeys: ['pedra', 'luz', 'caixa', 'pare'],
  introSpeech: 'Ih, são ladrões! Abaixe atrás das caixas e jogue uma pedra para despistar as lanternas!',
  introBannerWordKey: 'pare',
  hintText: 'Pegue a PE-DRA, aperte A-BAI-XAR (C) atrás das caixas e jogue para longe!',
  caughtHint: 'Opa! A lanterna te achou! Tente se abaixar atrás de uma CAI-XA ou jogar uma PE-DRA para longe.',
  showBeacon: true,
  beaconZ: -44,
  diaryEntry: {
    phaseNumber: 1,
    title: 'Os Ladrões do Beco',
    antagonistName: 'Ladrões das Lanternas',
    badgeEmoji: '🕵️🔦',
    badgeSubtitle: 'Você usou inteligência e calma para despistar!',
    wordKeys: ['pedra', 'luz', 'caixa', 'pare'],
    safetyTip: 'Quando vir algo perigoso na rua, não chegue perto nem enfrente: afaste-se com cuidado e procure um lugar seguro.',
    safetyTipSyllables: 'A-FAS-TE-SE COM CUI-DA-DO E PRO-CU-RE A DE-LE-GA-CI-A.',
  },
};
