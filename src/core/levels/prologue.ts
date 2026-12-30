import type { LevelDef } from '../types';

/**
 * Prólogo — O Passeio na Praça (Tutorial)
 * - Os pais pedem para a criança ficar SEMPRE perto deles (nada de se esconder).
 * - 1ª desobediência: a criança se esconde atrás do arbusto à direita; os pais vão até lá e repreendem.
 * - 2ª desobediência: os pais retomam o passeio achando que ela está atrás, mas ela se esconde fundo
 *   atrás dos arbustos e da mureta de tijolo à esquerda; eles não a veem, saem procurando e anoitece.
 */
export const PROLOGUE_LEVEL: LevelDef = {
  id: 'prologue',
  number: 0,
  totalPhases: 11,
  title: 'Prólogo — O Passeio na Praça',
  subtitle: 'Os pais pediram para ficar perto... mas você quer brincar!',
  mode: 'sunset',
  groundStyle: 'park',
  bounds: { minX: -12, maxX: 12, minZ: -14, maxZ: 10 },
  spawn: { x: 0, z: 6.4 },
  spawnFacing: Math.PI, // olhando para os pais ao norte (-Z)
  exitZone: {
    x: 0,
    z: -12.6,
    w: 5.0,
    d: 2.2,
    labelWordKey: 'policia',
    initiallyOpen: false,
  },
  obstacles: [
    // Bordas da praça (abertura central ao sul para os pais saírem procurando)
    { id: 'wall-left', kind: 'wall', x: -12.6, z: -2, w: 1.2, d: 26, height: 2.4, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-right', kind: 'wall', x: 12.6, z: -2, w: 1.2, d: 26, height: 2.4, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-south-l', kind: 'wall', x: -7.8, z: 10.6, w: 9.6, d: 1.2, height: 1.8, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-south-r', kind: 'wall', x: 7.8, z: 10.6, w: 9.6, d: 1.2, height: 1.8, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-north-l', kind: 'wall', x: -7.8, z: -13.9, w: 9.8, d: 1.2, height: 2.2, color: '#5c4c3f', blocksVision: true, lowCover: false },
    { id: 'wall-north-r', kind: 'wall', x: 7.8, z: -13.9, w: 9.8, d: 1.2, height: 2.2, color: '#5c4c3f', blocksVision: true, lowCover: false },

    // Árvores e barracas compondo a praça
    { id: 'tree-nw', kind: 'tree', x: -9.4, z: -8.6, w: 2.0, d: 2.0, height: 4.8, color: '#2e6f40', blocksVision: true, lowCover: false },
    { id: 'tree-ne', kind: 'tree', x: 8.8, z: -7.2, w: 2.0, d: 2.0, height: 4.8, color: '#357a49', blocksVision: true, lowCover: false },
    { id: 'tree-sw', kind: 'tree', x: -9.0, z: 4.4, w: 2.0, d: 2.0, height: 4.2, color: '#2e6f40', blocksVision: true, lowCover: false },
    { id: 'tree-se', kind: 'tree', x: 9.0, z: 4.2, w: 2.0, d: 2.0, height: 4.5, color: '#3a844f', blocksVision: true, lowCover: false },

    { id: 'stall-l', kind: 'stall', x: -7.4, z: 0.2, w: 3.4, d: 2.0, height: 2.8, color: '#b45309', accentColor: '#fef3c7', blocksVision: true, lowCover: false },
    { id: 'stall-r', kind: 'stall', x: 7.4, z: -3.2, w: 3.4, d: 2.0, height: 2.8, color: '#1d4ed8', accentColor: '#fef08a', blocksVision: true, lowCover: false },

    // Bancos baixos
    { id: 'bench-l', kind: 'bench', x: -4.2, z: 4.8, w: 2.2, d: 0.9, height: 0.9, color: '#92400e', blocksVision: false, lowCover: true, jumpable: true },
    { id: 'bench-r', kind: 'bench', x: 4.2, z: 4.8, w: 2.2, d: 0.9, height: 0.9, color: '#92400e', blocksVision: false, lowCover: true, jumpable: true },

    // 2º esconderijo (bem fundo, noroeste — fora da visão direta de quem segue no caminho)
    { id: 'bush-hide-front', kind: 'bush', x: -4.6, z: -4.0, w: 3.6, d: 1.4, height: 1.75, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
    { id: 'bush-hide-side', kind: 'bush', x: -7.1, z: -5.6, w: 1.4, d: 2.8, height: 1.75, color: '#14532d', blocksVision: true, lowCover: true },
    { id: 'brick-hide-right', kind: 'brickWall', x: -2.2, z: -5.2, w: 1.0, d: 2.4, height: 1.45, color: '#9a3412', blocksVision: true, lowCover: true },

    // 1º esconderijo (à direita, bem visível já na abertura!)
    { id: 'bush-east', kind: 'bush', x: 4.8, z: 1.4, w: 3.0, d: 1.3, height: 1.5, color: '#166534', blocksVision: true, lowCover: true, labelWordKey: 'arbusto' },
  ],
  interactables: [
    // Pais posicionados na trilha central olhando para a criança
    { id: 'mom', kind: 'parent', parentVariant: 'mom', x: -1.1, z: 3.0, labelWordKey: 'mae' },
    { id: 'dad', kind: 'parent', parentVariant: 'dad', x: 1.1, z: 3.0, labelWordKey: 'pai' },
    // 1ª desobediência: atrás do arbusto à direita
    { id: 'hide-bush-1', kind: 'hideSpot', x: 5.0, z: -0.3, labelWordKey: 'aqui' },
    // 2ª desobediência: esconderijo fundo à esquerda (atrás dos dois arbustos e mureta)
    { id: 'hide-bush-2', kind: 'hideSpot', x: -4.6, z: -6.1, labelWordKey: 'arbusto' },
    { id: 'sign-police', kind: 'sign', x: 3.8, z: -11.8, labelWordKey: 'policia', text: 'POLÍCIA', color: '#0284c7' },
  ],
  streetLights: [
    { x: -4.8, z: -2.0, color: '#fcd34d', intensity: 16, distance: 16, hasPole: true, armDirX: 1 },
    { x: 4.8, z: -2.0, color: '#fcd34d', intensity: 16, distance: 16, hasPole: true, armDirX: -1 },
    { x: 0, z: -10.8, color: '#38bdf8', intensity: 14, distance: 16, hasPole: true, armDirX: 0 },
  ],
  enemies: [],
  activeSkills: ['crouch', 'sneak', 'run', 'jump'],
  wordKeys: ['pai', 'mae', 'aqui', 'medo'],
  introSpeech: 'Fique sempre bem pertinho da gente, tá? Nada de se esconder nem se afastar na praça!',
  introBannerWordKey: 'aqui',
  hintText: 'Os pais pediram para ficar perto... Mas que tal brincar de esconder atrás do arbusto à direita e apertar ABAIXAR (C)?',
  caughtHint: '',
  showBeacon: true,
  beaconZ: -26,
};
