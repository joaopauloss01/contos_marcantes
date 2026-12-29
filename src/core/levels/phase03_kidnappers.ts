import type { LevelDef } from '../types';

/**
 * Fase 3 — Os Sequestradores (avenida vazia, van com faróis compridos e beco de SAÍDA).
 * - A van fica na pista; a criança avança pelas calçadas, atrás dos carros estacionados.
 * - Solução principal: SIRENE (UII-UII!) no muro com eco e depois CORRER até o beco.
 * - Solução alternativa: BATER no carro com luzinha vermelha para disparar o alarme.
 */
export const PHASE_03_KIDNAPPERS: LevelDef = {
  id: 'phase03',
  number: 3,
  totalPhases: 11,
  title: 'Fase 3 — Os Sequestradores',
  subtitle: 'Fuja dos faróis da van e corra para o beco!',
  mode: 'night',
  groundStyle: 'street',
  bounds: { minX: -11.5, maxX: 11.5, minZ: -36, maxZ: 12 },
  spawn: { x: -9.2, z: 9.4 },
  spawnFacing: Math.PI,
  exitZone: { x: 0, z: -34.2, w: 3.4, d: 2.2, labelWordKey: 'saida', initiallyOpen: true },
  obstacles: [
    // Fachadas fechadas dos dois lados da avenida
    { id: 'bldg-l1', kind: 'building', x: -13.4, z: 3, w: 3.6, d: 19, height: 7.2, color: '#2a2f4a', accentColor: '#a855f7', blocksVision: true, lowCover: false },
    { id: 'bldg-l2', kind: 'building', x: -13.4, z: -22, w: 3.6, d: 30, height: 6.4, color: '#1f2d42', accentColor: '#0ea5e9', blocksVision: true, lowCover: false },
    { id: 'bldg-r1', kind: 'building', x: 13.4, z: 3, w: 3.6, d: 19, height: 6.6, color: '#26364d', accentColor: '#ef4444', blocksVision: true, lowCover: false },
    { id: 'bldg-r2', kind: 'building', x: 13.4, z: -22, w: 3.6, d: 30, height: 7.4, color: '#28364a', accentColor: '#f59e0b', blocksVision: true, lowCover: false },
    { id: 'wall-south', kind: 'wall', x: 0, z: 12.6, w: 26, d: 1.2, height: 2.2, color: '#334155', blocksVision: true, lowCover: false },

    // Fim da avenida: só um beco estreito, onde a van não entra
    { id: 'alley-l', kind: 'wall', x: -6.7, z: -34.4, w: 10.0, d: 3.4, height: 3.4, color: '#3b4660', blocksVision: true, lowCover: false },
    { id: 'alley-r', kind: 'wall', x: 6.7, z: -34.4, w: 10.0, d: 3.4, height: 3.4, color: '#3b4660', blocksVision: true, lowCover: false },

    // Carros estacionados junto ao meio-fio (cobertura contra os faróis)
    { id: 'car-l1', kind: 'car', x: -6.2, z: 5.0, w: 2.1, d: 4.2, height: 1.45, color: '#1e3a5f', accentColor: '#cbd5e1', blocksVision: true, lowCover: true, labelWordKey: 'carro' },
    { id: 'car-l2', kind: 'car', x: -6.2, z: -1.2, w: 2.1, d: 4.2, height: 1.45, color: '#7c2d12', accentColor: '#e2e8f0', blocksVision: true, lowCover: true, labelWordKey: 'carro' },
    { id: 'car-alarm', kind: 'car', x: -6.2, z: -13.0, w: 2.1, d: 4.2, height: 1.45, color: '#ca8a04', accentColor: '#fef9c3', blocksVision: true, lowCover: true, labelWordKey: 'carro' },
    { id: 'car-l4', kind: 'car', x: -6.2, z: -23.0, w: 2.1, d: 4.2, height: 1.45, color: '#475569', accentColor: '#cbd5e1', blocksVision: true, lowCover: true, labelWordKey: 'carro' },
    { id: 'car-r1', kind: 'car', x: 6.2, z: 4.0, w: 2.1, d: 4.2, height: 1.45, color: '#14532d', accentColor: '#dcfce7', blocksVision: true, lowCover: true, labelWordKey: 'carro' },
    { id: 'car-r2', kind: 'car', x: 6.2, z: -5.0, w: 2.1, d: 4.2, height: 1.45, color: '#64748b', accentColor: '#f1f5f9', blocksVision: true, lowCover: true, labelWordKey: 'carro' },
    { id: 'car-r3', kind: 'car', x: 6.2, z: -17.4, w: 2.1, d: 4.2, height: 1.45, color: '#831843', accentColor: '#fce7f3', blocksVision: true, lowCover: true, labelWordKey: 'carro' },
    { id: 'car-r4', kind: 'car', x: 6.2, z: -25.4, w: 2.1, d: 4.2, height: 1.45, color: '#1e3a5f', accentColor: '#cbd5e1', blocksVision: true, lowCover: true, labelWordKey: 'carro' },

    // Calçadas: muretas, lixeiras e árvores
    { id: 'brick-l1', kind: 'brickWall', x: -9.6, z: -6.6, w: 2.6, d: 1.0, height: 1.35, color: '#9a3412', blocksVision: true, lowCover: true, labelWordKey: 'muro' },
    { id: 'trash-l1', kind: 'trashBin', x: -10.4, z: 2.0, w: 1.1, d: 1.1, height: 1.25, color: '#334155', blocksVision: true, lowCover: true, labelWordKey: 'lixeira' },
    { id: 'bush-l1', kind: 'bush', x: -9.6, z: -18.4, w: 2.4, d: 1.3, height: 1.5, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'tree-r1', kind: 'tree', x: 9.8, z: 0.4, w: 1.7, d: 1.7, height: 4.6, color: '#1f5e36', blocksVision: true, lowCover: false, labelWordKey: 'arvore' },
    { id: 'bush-r1', kind: 'bush', x: 9.8, z: -10.6, w: 2.4, d: 1.3, height: 1.5, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },

    // Muro alto com eco, na calçada direita (abrigo fora da luz dos faróis)
    { id: 'echo-wall', kind: 'wall', x: 10.9, z: -21.4, w: 0.8, d: 4.6, height: 3.2, color: '#5b6b8c', blocksVision: true, lowCover: false },
  ],
  interactables: [
    {
      id: 'echo-1',
      kind: 'echoSpot',
      x: 9.0,
      z: -21.4,
      labelWordKey: 'eco',
      promptWordKey: 'imitar',
      promptText: 'Este muro faz ECO! Aperte I-MI-TAR para fazer a SI-RE-NE!',
    },
    {
      id: 'alarm-1',
      kind: 'alarmCar',
      x: -6.2,
      z: -13.0,
      labelWordKey: 'alarme',
      promptWordKey: 'bater',
      promptText: 'O carro tem A-LAR-ME! Aperte BA-TER para fazer barulho!',
      hit: {
        sound: 'alarm', label: 'BII-BII!', color: '#ef4444', radius: 26, attracts: false, scares: { seconds: 11 }, propSeconds: 11,
        wordKey: 'alarme', text: 'O A-LAR-ME espantou a van! COR-RA para o beco!',
      },
    },
    { id: 'sign-saida', kind: 'sign', x: 3.0, z: -31.8, labelWordKey: 'saida', text: 'SAÍDA', color: '#16a34a' },
    { id: 'sign-policia', kind: 'sign', x: -3.0, z: -31.8, labelWordKey: 'policia', text: 'POLÍCIA', color: '#0284c7' },
  ],
  streetLights: [
    { x: 7.5, z: 8.6, color: '#f6b73c', intensity: 22, distance: 17, hasPole: true, armDirX: -1 },
    { x: -7.5, z: -4.2, color: '#f6b73c', intensity: 22, distance: 17, flicker: true, hasPole: true, armDirX: 1 },
    { x: 7.5, z: -13.4, color: '#f6b73c', intensity: 22, distance: 17, hasPole: true, armDirX: -1 },
    { x: -7.5, z: -27.6, color: '#f6b73c', intensity: 24, distance: 18, hasPole: true, armDirX: 1 },
  ],
  enemies: [
    {
      id: 'van',
      kind: 'van',
      name: 'Van Escura',
      waypoints: [
        { x: 2.4, z: 0.0 },
        { x: 2.4, z: -8.0 },
        { x: 2.0, z: -19.0 },
        { x: -2.0, z: -20.0 },
        { x: -2.4, z: -9.0 },
        { x: -2.4, z: 0.0 },
      ],
      patrolSpeed: 3.0,
      investigateSpeed: 3.0,
      chaseSpeed: 3.0,
      visionRange: 10,
      visionHalfAngleRad: 0.42,
      hearingRadius: 0,
      startIndex: 2,
      staysOnRoute: true,
      alertRate: 0.5,
      waypointWait: 1.5,
      scanAmplitude: 1.1,
      contactRadius: 1.9,
      fleeTo: { x: 2.4, z: 9.0 },
      fleeSpeed: 8.5,
    },
    {
      id: 'kidnapper-1',
      kind: 'kidnapper',
      name: 'Vulto da Calçada',
      waypoints: [
        { x: -3.8, z: -17.0 },
        { x: -3.8, z: -27.0 },
        { x: -8.8, z: -27.0 },
        { x: -8.8, z: -21.0 },
      ],
      patrolSpeed: 2.0,
      investigateSpeed: 2.6,
      chaseSpeed: 3.2,
      visionRange: 6.4,
      visionHalfAngleRad: 0.45,
      hearingRadius: 8.5,
      startIndex: 1,
      alertRate: 0.7,
      contactRadius: 0.8,
      fleeTo: { x: -1.6, z: 8.0 },
      fleeSpeed: 6.4,
    },
    {
      id: 'kidnapper-2',
      kind: 'kidnapper',
      name: 'Vulto da Esquina',
      waypoints: [
        { x: -2.4, z: -29.6 },
        { x: 0, z: -26.4 },
        { x: 2.4, z: -29.6 },
      ],
      patrolSpeed: 1.8,
      investigateSpeed: 2.6,
      chaseSpeed: 3.2,
      visionRange: 7.0,
      visionHalfAngleRad: 0.5,
      hearingRadius: 8.5,
      startIndex: 0,
      alertRate: 0.7,
      contactRadius: 0.8,
      fleeTo: { x: 0.6, z: 7.0 },
      fleeSpeed: 6.4,
    },
  ],
  activeSkills: ['crouch', 'sneak', 'run', 'mimic', 'hit'],
  mimicNeedsEcho: true,
  mimic: {
    sound: 'siren', label: 'UII-UII!', color: '#38bdf8', radius: 26, attracts: false, scares: { seconds: 11 },
    wordKey: 'correr', text: 'Eles acham que é a PO-LÍ-CI-A! COR-RA para o beco!',
  },
  wordKeys: ['carro', 'rua', 'ajuda', 'policia'],
  introSpeech: 'Melhor não ficar no meio da rua! Esses estranhos não parecem confiáveis!',
  introBannerWordKey: 'rua',
  hintText: 'Vá pela calçada, a-bai-xe atrás dos carros e ache o muro com ECO!',
  caughtHint:
    'Fique na calçada e a-bai-xe atrás de um CAR-RO quando o farol vier. A SI-RE-NE espanta a van!',
  caughtTitle: 'Opa! Os estranhos te viram!',
  caughtEmoji: '🚐😮',
  showBeacon: true,
  beaconZ: -46,
  diaryEntry: {
    phaseNumber: 3,
    title: 'Os Sequestradores',
    antagonistName: 'Os Estranhos da Van',
    badgeEmoji: '🚐🚨',
    badgeSubtitle: 'Você ficou longe dos estranhos e espantou a van com esperteza!',
    wordKeys: ['carro', 'rua', 'ajuda', 'policia'],
    safetyTip:
      'Se um estranho em um carro chamar você, nunca se aproxime! Faça barulho, procure abrigo e corra para um lugar seguro.',
    safetyTipSyllables: 'NUN-CA CHE-GUE PER-TO DO CAR-RO DE UM ES-TRA-NHO. FA-ÇA BA-RU-LHO E COR-RA!',
  },
};
