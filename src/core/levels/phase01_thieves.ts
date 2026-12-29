import type { LevelDef } from '../types';

/**
 * Fase 1 — Os Ladrões da Rua (Rua Urbana Real — 3 trechos, 3 ladrões com A* e cobertura honesta).
 * Sem "mesas" genéricas: apenas carros estacionados, furgão, ponto de ônibus, banca de jornal,
 * árvores, arbustos, muretas de tijolo e caçambas/lixeiras metálicas de rua!
 */
export const PHASE_01_THIEVES: LevelDef = {
  id: 'phase01',
  number: 1,
  totalPhases: 11,
  title: 'Fase 1 — Os Ladrões da Rua',
  subtitle: 'Despiste as lanternas entre carros e calçadas até a luz azul!',
  mode: 'night',
  groundStyle: 'street',
  bounds: { minX: -11.5, maxX: 11.5, minZ: -38, maxZ: 12 },
  spawn: { x: 0, z: 9.6 },
  spawnFacing: Math.PI, // olhando para o norte (-Z)
  exitZone: {
    x: 0,
    z: -36.2,
    w: 5.4,
    d: 2.2,
    labelWordKey: 'saida',
    initiallyOpen: true,
  },
  obstacles: [
    // Fachadas de lojas/casas fechadas nas duas calçadas delimitando a rua inteira
    { id: 'bldg-l1', kind: 'building', x: -13.4, z: 4, w: 3.6, d: 18, height: 6.4, color: '#243247', accentColor: '#3b82f6', blocksVision: true, lowCover: false },
    { id: 'bldg-l2', kind: 'building', x: -13.4, z: -13, w: 3.6, d: 16, height: 7.4, color: '#1f2d42', accentColor: '#f59e0b', blocksVision: true, lowCover: false },
    { id: 'bldg-l3', kind: 'building', x: -13.4, z: -30, w: 3.6, d: 18, height: 6.8, color: '#26364d', accentColor: '#0ea5e9', blocksVision: true, lowCover: false },
    { id: 'bldg-r1', kind: 'building', x: 13.4, z: 4, w: 3.6, d: 18, height: 6.2, color: '#273449', accentColor: '#eab308', blocksVision: true, lowCover: false },
    { id: 'bldg-r2', kind: 'building', x: 13.4, z: -13, w: 3.6, d: 16, height: 7.0, color: '#1e2c40', accentColor: '#ef4444', blocksVision: true, lowCover: false },
    { id: 'bldg-r3', kind: 'building', x: 13.4, z: -30, w: 3.6, d: 18, height: 6.5, color: '#28364a', accentColor: '#38bdf8', blocksVision: true, lowCover: false },

    // Muros de fechamento sul e norte (ao lado do portão/faixa da saída)
    { id: 'wall-south', kind: 'wall', x: 0, z: 12.6, w: 26, d: 1.2, height: 2.2, color: '#334155', blocksVision: true, lowCover: false },
    { id: 'wall-north-l', kind: 'wall', x: -7.8, z: -37.8, w: 10.2, d: 1.4, height: 2.8, color: '#334155', blocksVision: true, lowCover: false },
    { id: 'wall-north-r', kind: 'wall', x: 7.8, z: -37.8, w: 10.2, d: 1.4, height: 2.8, color: '#334155', blocksVision: true, lowCover: false },

    // === TRECHO SUL: Carros estacionados, árvores, lixeira e mureta ===
    { id: 'car-s1', kind: 'car', x: -4.8, z: 4.8, w: 2.1, d: 4.2, height: 1.45, color: '#1e3a5f', accentColor: '#cbd5e1', blocksVision: true, lowCover: true, labelWordKey: 'carro', facingY: 0 },
    { id: 'brick-s1', kind: 'brickWall', x: 5.6, z: 3.4, w: 2.8, d: 1.0, height: 1.35, color: '#9a3412', blocksVision: true, lowCover: true, labelWordKey: 'muro' },
    { id: 'tree-s-l', kind: 'tree', x: -9.4, z: 2.0, w: 1.7, d: 1.7, height: 4.6, color: '#1f5e36', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'tree-s-r', kind: 'tree', x: 9.4, z: 6.4, w: 1.7, d: 1.7, height: 4.6, color: '#266b3f', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'trash-s-l', kind: 'trashBin', x: -7.8, z: 6.8, w: 1.1, d: 1.1, height: 1.25, color: '#334155', blocksVision: true, lowCover: true, metalNoise: true, labelWordKey: 'lixeira' },
    { id: 'car-s2', kind: 'car', x: 4.8, z: -2.2, w: 2.1, d: 4.2, height: 1.45, color: '#7f1d1d', accentColor: '#e2e8f0', blocksVision: true, lowCover: true, labelWordKey: 'carro', facingY: 0 },
    { id: 'bush-s-l', kind: 'bush', x: -8.6, z: -3.2, w: 2.4, d: 1.3, height: 1.5, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'dumpster-s-l', kind: 'dumpster', x: -4.4, z: -5.4, w: 2.4, d: 1.5, height: 1.38, color: '#1e5f4d', blocksVision: true, lowCover: true, metalNoise: true, labelWordKey: 'latao' },

    // === TRECHO CENTRAL: Banca de jornal, ponto de ônibus, carro prata e mureta ===
    { id: 'newsstand-c-l', kind: 'newsstand', x: -9.1, z: -12.6, w: 2.6, d: 4.0, height: 2.7, color: '#b45309', accentColor: '#1e293b', blocksVision: true, lowCover: false },
    { id: 'busstop-c-r', kind: 'busStop', x: 8.9, z: -11.4, w: 2.4, d: 4.4, height: 2.7, color: '#0284c7', accentColor: '#bae6fd', blocksVision: true, lowCover: false },
    { id: 'car-c1', kind: 'car', x: -4.5, z: -14.2, w: 2.1, d: 4.2, height: 1.45, color: '#64748b', accentColor: '#f1f5f9', blocksVision: true, lowCover: true, labelWordKey: 'carro', facingY: 0 },
    { id: 'trash-c-r', kind: 'trashBin', x: 6.4, z: -9.2, w: 1.1, d: 1.1, height: 1.25, color: '#334155', blocksVision: true, lowCover: true, metalNoise: true, labelWordKey: 'lixeira' },
    { id: 'brick-c-r', kind: 'brickWall', x: 4.6, z: -16.8, w: 2.6, d: 1.0, height: 1.35, color: '#9a3412', blocksVision: true, lowCover: true, labelWordKey: 'muro' },
    { id: 'bush-c-l', kind: 'bush', x: -8.8, z: -18.8, w: 2.4, d: 1.3, height: 1.5, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'tree-c-r', kind: 'tree', x: 9.5, z: -19.2, w: 1.7, d: 1.7, height: 4.7, color: '#1f5e36', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },

    // === TRECHO NORTE: Furgão estacionado, carro cinza, caçamba e esquina da Delegacia ===
    { id: 'van-n1', kind: 'van', x: -2.6, z: -24.0, w: 5.0, d: 2.2, height: 2.15, color: '#cbd5e1', accentColor: '#334155', blocksVision: true, lowCover: false, labelWordKey: 'carro', facingY: Math.PI * 0.5 },
    { id: 'car-n1', kind: 'car', x: 4.9, z: -27.2, w: 2.1, d: 4.2, height: 1.45, color: '#475569', accentColor: '#cbd5e1', blocksVision: true, lowCover: true, labelWordKey: 'carro', facingY: 0 },
    { id: 'tree-n-l', kind: 'tree', x: -9.4, z: -27.0, w: 1.7, d: 1.7, height: 4.8, color: '#266b3f', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'dumpster-n-l', kind: 'dumpster', x: -6.2, z: -30.2, w: 2.2, d: 1.5, height: 1.38, color: '#1f4e5f', blocksVision: true, lowCover: true, metalNoise: true, labelWordKey: 'latao' },
    { id: 'bush-n-r', kind: 'bush', x: 9.2, z: -30.5, w: 2.4, d: 1.3, height: 1.5, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'brick-n-r', kind: 'brickWall', x: 5.8, z: -32.2, w: 2.8, d: 1.0, height: 1.35, color: '#9a3412', blocksVision: true, lowCover: true, labelWordKey: 'muro' },
  ],
  interactables: [
    // 5 pedras brilhantes distribuídas pelos 3 trechos da rua
    { id: 'stone-1', kind: 'stone', x: -2.0, z: 7.6, labelWordKey: 'pedra' },
    { id: 'stone-2', kind: 'stone', x: 3.4, z: 1.2, labelWordKey: 'pedra' },
    { id: 'stone-3', kind: 'stone', x: -6.2, z: -8.8, labelWordKey: 'pedra' },
    { id: 'stone-4', kind: 'stone', x: 4.0, z: -14.8, labelWordKey: 'pedra' },
    { id: 'stone-5', kind: 'stone', x: -6.8, z: -26.2, labelWordKey: 'pedra' },

    // Placas urbanas de leitura funcional
    { id: 'sign-pare', kind: 'sign', x: 5.8, z: 7.6, labelWordKey: 'pare', text: 'PARE', color: '#dc2626' },
    { id: 'sign-saida', kind: 'sign', x: 3.9, z: -34.8, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
  ],
  streetLights: [
    { x: -7.5, z: 7.8, color: '#f6b73c', intensity: 24, distance: 18, hasPole: true, armDirX: 1 },
    { x: 7.5, z: 0.4, color: '#f6b73c', intensity: 22, distance: 17, flicker: true, hasPole: true, armDirX: -1 },
    { x: -7.5, z: -7.8, color: '#f6b73c', intensity: 24, distance: 18, hasPole: true, armDirX: 1 },
    { x: 7.5, z: -16.8, color: '#f6b73c', intensity: 22, distance: 17, flicker: true, hasPole: true, armDirX: -1 },
    { x: -7.5, z: -25.4, color: '#f6b73c', intensity: 24, distance: 18, hasPole: true, armDirX: 1 },
    { x: 7.5, z: -33.2, color: '#f6b73c', intensity: 22, distance: 17, hasPole: true, armDirX: -1 },
  ],
  enemies: [
    {
      id: 'thief-1',
      kind: 'thief',
      name: 'Ladrão da Entrada',
      waypoints: [
        { x: -0.8, z: 5.2 },
        { x: -0.8, z: -4.5 },
        { x: 2.2, z: -5.8 },
        { x: 2.0, z: 2.2 },
      ],
      patrolSpeed: 2.35,
      investigateSpeed: 2.85,
      chaseSpeed: 3.35,
      visionRange: 7.2,
      visionHalfAngleRad: 0.45,
      hearingRadius: 16.0,
      startIndex: 1,
    },
    {
      id: 'thief-2',
      kind: 'thief',
      name: 'Ladrão do Ponto de Ônibus',
      waypoints: [
        { x: 4.2, z: -9.8 },
        { x: -2.0, z: -9.8 },
        { x: -1.6, z: -18.2 },
        { x: 4.2, z: -13.6 },
      ],
      patrolSpeed: 2.55,
      investigateSpeed: 2.95,
      chaseSpeed: 3.45,
      visionRange: 7.6,
      visionHalfAngleRad: 0.46,
      hearingRadius: 16.0,
      startIndex: 0,
    },
    {
      id: 'thief-3',
      kind: 'thief',
      name: 'Ladrão do Furgão',
      waypoints: [
        { x: 2.6, z: -22.2 },
        { x: 2.0, z: -32.0 },
        { x: -3.2, z: -32.2 },
        { x: -1.6, z: -27.6 },
      ],
      patrolSpeed: 2.5,
      investigateSpeed: 2.95,
      chaseSpeed: 3.4,
      visionRange: 7.4,
      visionHalfAngleRad: 0.45,
      hearingRadius: 16.0,
      startIndex: 1,
    },
  ],
  activeSkills: ['crouch', 'sneak', 'run', 'jump', 'throw'],
  wordKeys: ['pedra', 'luz', 'carro', 'pare'],
  introSpeech: 'Ih, são ladrões na rua! Esconda-se atrás dos carros e jogue uma pedra para despistar!',
  introBannerWordKey: 'pare',
  hintText: 'Fique ATRÁS dos carros, muretas ou arbustos! Jogue uma PE-DRA longe para despistar!',
  caughtHint: 'Opa! A lanterna te viu! Lembre: abaixar só esconde se houver um CAR-RO, MU-RO ou AR-BUS-TO entre você e o ladrão.',
  showBeacon: true,
  beaconZ: -48,
  nextLevelId: 'phase02',
  diaryEntry: {
    phaseNumber: 1,
    title: 'Os Ladrões da Rua',
    antagonistName: 'Ladrões das Lanternas',
    badgeEmoji: '🕵️🔦',
    badgeSubtitle: 'Você atravessou a rua escura usando inteligência e calma!',
    wordKeys: ['pedra', 'luz', 'carro', 'pare'],
    safetyTip: 'Quando vir algo perigoso na rua, não chegue perto nem enfrente: afaste-se com cuidado e procure um lugar iluminado e seguro.',
    safetyTipSyllables: 'A-FAS-TE-SE COM CUI-DA-DO E PRO-CU-RE A DE-LE-GA-CI-A.',
  },
};
