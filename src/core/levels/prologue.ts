import type { LevelDef } from '../types';

export const PROLOGUE_LEVEL: LevelDef = {
  id: 'prologue',
  number: 0,
  totalPhases: 11,
  title: 'Prólogo — A Praça do Esconde-Esconde',
  subtitle: 'Brinque com seus pais e encontre um esconderijo!',
  mode: 'sunset',
  bounds: { minX: -12, maxX: 12, minZ: -14, maxZ: 10 },
  spawn: { x: 0, z: 6.2 },
  spawnFacing: Math.PI, // olhando para o norte (-Z)
  exitZone: {
    x: 0,
    z: -12.6,
    w: 4.8,
    d: 2.2,
    labelWordKey: 'policia',
    initiallyOpen: false,
  },
  obstacles: [
    // Bordas verdes da praça
    { id: 'wall-left', kind: 'wall', x: -12.6, z: -2, w: 1.2, d: 26, height: 2.4, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-right', kind: 'wall', x: 12.6, z: -2, w: 1.2, d: 26, height: 2.4, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-south', kind: 'wall', x: 0, z: 10.6, w: 26, d: 1.2, height: 1.8, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-north-l', kind: 'wall', x: -7.6, z: -13.9, w: 10, d: 1.2, height: 2.2, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-north-r', kind: 'wall', x: 7.6, z: -13.9, w: 10, d: 1.2, height: 2.2, color: '#5c4c3f', blocksVision: true, lowCover: false },

    // Árvores e bancos acolhedores da praça
    { id: 'tree-nw', kind: 'tree', x: -8.2, z: -6.5, w: 2.2, d: 2.2, height: 4.6, color: '#2e6f40', blocksVision: true, lowCover: false },
    { id: 'tree-ne', kind: 'tree', x: 8.6, z: -7.2, w: 2.2, d: 2.2, height: 4.8, color: '#357a49', blocksVision: true, lowCover: false },
    { id: 'tree-sw', kind: 'tree', x: -8.8, z: 4.4, w: 2.0, d: 2.0, height: 4.2, color: '#2e6f40', blocksVision: true, lowCover: false },
    { id: 'tree-se', kind: 'tree', x: 8.8, z: 4.0, w: 2.0, d: 2.0, height: 4.5, color: '#3a844f', blocksVision: true, lowCover: false },

    // Barracas de feira coloridas
    { id: 'stall-l', kind: 'stall', x: -6.2, z: 0.4, w: 3.4, d: 2.0, height: 2.8, color: '#b45309', accentColor: '#fef3c7', blocksVision: true, lowCover: false },
    { id: 'stall-r', kind: 'stall', x: 6.2, z: 0.8, w: 3.4, d: 2.0, height: 2.8, color: '#1d4ed8', accentColor: '#fef08a', blocksVision: true, lowCover: false },

    // Bancos baixos
    { id: 'bench-l', kind: 'bench', x: -3.4, z: 4.5, w: 2.2, d: 0.9, height: 0.9, color: '#92400e', blocksVision: false, lowCover: true, jumpable: true },
    { id: 'bench-r', kind: 'bench', x: 3.4, z: 4.5, w: 2.2, d: 0.9, height: 0.9, color: '#92400e', blocksVision: false, lowCover: true, jumpable: true },

    // Arbusto central de esconderijo (objetivo do tutorial!)
    { id: 'bush-goal', kind: 'bush', x: 0, z: -5.2, w: 2.8, d: 1.6, height: 1.45, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
  ],
  interactables: [
    { id: 'mom', kind: 'parent', parentVariant: 'mom', x: -1.1, z: 2.2, labelWordKey: 'mae' },
    { id: 'dad', kind: 'parent', parentVariant: 'dad', x: 1.2, z: 2.3, labelWordKey: 'pai' },
    { id: 'hide-bush', kind: 'hideSpot', x: 0, z: -3.4, labelWordKey: 'aqui' },
    { id: 'sign-police', kind: 'sign', x: 3.4, z: -12.0, labelWordKey: 'policia', text: 'POLÍCIA', color: '#0284c7' },
  ],
  streetLights: [
    { x: -4.2, z: -2.0, color: '#fcd34d', intensity: 14, distance: 16, hasPole: true },
    { x: 4.2, z: -2.0, color: '#fcd34d', intensity: 14, distance: 16, hasPole: true },
    { x: 0, z: -10.8, color: '#38bdf8', intensity: 10, distance: 14, hasPole: true },
  ],
  enemies: [],
  activeSkills: ['crouch', 'sneak', 'run', 'jump'],
  wordKeys: ['pai', 'mae', 'aqui', 'medo'],
  introSpeech: 'Vamos brincar de esconde-esconde! Vá até o arbusto brilhante e aperte abaixar!',
  introBannerWordKey: 'aqui',
  hintText: 'Ande até o arbusto brilhante ao norte e aperte ABAIXAR (tecla C)!',
  caughtHint: '',
  showBeacon: true,
  beaconZ: -38,
};
