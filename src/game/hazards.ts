import type { GroundHazardDef } from '../core/types';
import { playPhaseSound } from '../render/phaseSounds';
import { soundFX } from '../render/soundFX';

interface HazardInfo {
  /** Faz barulho que atrai os inimigos (a gosma só atrasa). */
  noisy: boolean;
  quietWhenSneaking: boolean;
  repeatSeconds: number;
  label: string;
  color: string;
  wordKey: string;
  text: string;
  play: () => void;
}

export const HAZARDS: Record<GroundHazardDef['kind'], HazardInfo> = {
  leaves: {
    noisy: true, quietWhenSneaking: true, repeatSeconds: 0.65, label: 'CREC!', color: '#f59e0b', wordKey: 'folhas',
    text: 'CREC! Folhas secas! Use SI-LÊN-CIO (Q) ou PU-LE!', play: () => soundFX.playLeavesCrunch(),
  },
  puddle: {
    noisy: true, quietWhenSneaking: true, repeatSeconds: 0.65, label: 'SPLASH!', color: '#38bdf8', wordKey: 'poca',
    text: 'SPLASH! Poça d’água! PU-LE por cima ou vá devagar!', play: () => soundFX.playWaterSplash(),
  },
  cans: {
    noisy: true, quietWhenSneaking: true, repeatSeconds: 0.8, label: 'CLANG!', color: '#fbbf24', wordKey: 'lata',
    text: 'CLANG! Latas no chão! Dê a volta ou use SI-LÊN-CIO!', play: () => playPhaseSound('clang'),
  },
  slime: {
    noisy: false, quietWhenSneaking: false, repeatSeconds: 1.4, label: '', color: '#a3e635', wordKey: 'pular',
    text: 'Eca, gosma! Ela gruda no pé. PU-LE por cima!', play: () => playPhaseSound('puff'),
  },
  rune: {
    noisy: true, quietWhenSneaking: false, repeatSeconds: 1.2, label: 'DIM-DOM!', color: '#c084fc', wordKey: 'magia',
    text: 'DIM-DOM! O desenho mágico tocou! Dê a volta nele!', play: () => playPhaseSound('chime'),
  },
  bait: {
    noisy: true, quietWhenSneaking: false, repeatSeconds: 1.2, label: 'DLIM!', color: '#f472b6', wordKey: 'nao',
    text: 'NÃO! Era uma armadilha! Fique longe dos doces!', play: () => playPhaseSound('bell'),
  },
};
