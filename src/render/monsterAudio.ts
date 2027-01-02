import type { EnemyDef } from '../core/types';
import { soundFX } from './soundFX';
import { voicePlayer } from './voicePlayer';

export type MonsterEvent = 'ambient' | 'alert' | 'chase';

export interface MonsterAudioVisual {
  label: string;
  color: string;
  radius: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function playSynthGrowl(
  type: OscillatorType,
  points: Array<[number, number]>,
  duration: number,
  volume: number,
  filterFreq = 900,
  startDelay = 0
): void {
  const ctx = soundFX.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime + startDelay;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = type;
  points.forEach(([t, freq], i) => {
    if (i === 0) osc.frequency.setValueAtTime(freq, now + t);
    else osc.frequency.linearRampToValueAtTime(freq, now + t);
  });
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.06, duration * 0.2));
  gain.gain.setValueAtTime(volume * 0.85, now + duration * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

function playSynthHiss(duration: number, volume: number, centerFreq: number, q = 1.6): void {
  const ctx = soundFX.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(centerFreq, now);
  filter.Q.setValueAtTime(q, now);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

/**
 * Reproduz sons espaciais (rosnados, assobios, borbulhas, gritos lúdicos) e falas curtas
 * dos 14 tipos de monstros/vilões, retornando os dados para exibir a onda sonora visual.
 */
export function playMonsterSound(
  kind: EnemyDef['kind'],
  event: MonsterEvent,
  dist: number,
  audioEnabled: boolean
): MonsterAudioVisual {
  const vol = clamp(1 - (dist - 2.0) / 14.0, 0.18, 1.0);
  const boost = event === 'chase' ? 1.25 : event === 'alert' ? 1.05 : 0.78;
  const gain = Math.min(0.16, 0.085 * vol * boost);
  const voiceChance = event === 'chase' ? 0.85 : event === 'alert' ? 0.75 : 0.65;

  const tryVoice = (clipId: string): boolean => {
    if (Math.random() > voiceChance) return false;
    return voicePlayer.playAmbientVoice(clipId, {
      audioEnabled,
      volume: clamp(vol * 0.88, 0.22, 0.9),
    });
  };

  switch (kind) {
    case 'dog':
      if (event === 'chase') {
        playSynthGrowl('sawtooth', [[0, 260], [0.12, 110], [0.22, 240], [0.38, 105]], 0.42, gain, 1100);
        return { label: 'GRR-AU!', color: '#f87171', radius: 5.0 };
      }
      playSynthGrowl('sawtooth', [[0, 125], [0.28, 86], [0.55, 112]], 0.6, gain * 0.9, 480);
      return { label: 'GRRR...', color: '#fbbf24', radius: 4.2 };

    case 'wolf':
      if (event === 'chase') {
        playSynthGrowl('sawtooth', [[0, 195], [0.2, 105], [0.45, 290], [0.85, 140]], 0.88, gain, 1200);
        return { label: 'ROAAAR!', color: '#f87171', radius: 5.6 };
      }
      playSynthGrowl('sine', [[0, 290], [0.32, 500], [0.78, 470], [1.15, 250]], 1.2, gain * 0.9, 1400);
      return { label: 'AUUU!', color: '#c084fc', radius: 5.2 };

    case 'thief':
      if (event === 'chase') {
        if (!tryVoice('villain_thief_spot')) {
          playSynthGrowl('triangle', [[0, 660], [0.15, 440], [0.3, 300]], 0.34, gain * 0.9, 1600);
        }
        return { label: 'EI! PARA!', color: '#f87171', radius: 4.8 };
      }
      if (tryVoice('villain_thief_patrol')) {
        return { label: 'QUEM TÁ AÍ?', color: '#fbbf24', radius: 4.5 };
      }
      playSynthHiss(0.35, gain * 0.7, 2200, 2.2);
      return { label: 'PSIU...', color: '#fbbf24', radius: 3.8 };

    case 'van':
      if (event === 'chase') {
        playSynthGrowl('square', [[0, 240], [0.18, 185], [0.36, 240]], 0.42, gain * 0.65, 950);
        return { label: 'FOM-FOM!', color: '#f87171', radius: 5.4 };
      }
      playSynthGrowl('sawtooth', [[0, 68], [0.45, 58], [0.9, 64]], 0.92, gain * 0.65, 240);
      return { label: 'VRUMM...', color: '#94a3b8', radius: 4.6 };

    case 'kidnapper':
      if (event === 'chase') {
        tryVoice('villain_alert_found');
        playSynthGrowl('sawtooth', [[0, 220], [0.22, 130]], 0.32, gain * 0.8, 700);
        return { label: 'ACHOU!', color: '#f87171', radius: 4.8 };
      }
      if (tryVoice('villain_kidnapper_lure')) {
        return { label: 'VEM CÁ...', color: '#fb923c', radius: 4.4 };
      }
      playSynthHiss(0.45, gain * 0.65, 1650, 1.8);
      return { label: 'SHHHH!', color: '#fb923c', radius: 3.9 };

    case 'rat':
      playSynthGrowl(
        'triangle',
        event === 'chase' ? [[0, 1900], [0.09, 2750], [0.22, 1500]] : [[0, 1600], [0.11, 2200]],
        0.26,
        gain * 0.85,
        3400
      );
      if (event !== 'ambient') {
        playSynthGrowl('triangle', [[0, 1850], [0.1, 2600]], 0.18, gain * 0.7, 3400, 0.18);
      }
      return { label: event === 'chase' ? 'QUIIIII!' : 'QUI-QUI!', color: event === 'chase' ? '#f87171' : '#a3e635', radius: 4.4 };

    case 'sackman':
      if (tryVoice(event === 'chase' ? 'villain_alert_found' : 'villain_sackman_listen')) {
        return { label: event === 'chase' ? 'TE PEGUEI!' : 'PASSINHOS...', color: event === 'chase' ? '#f87171' : '#fbbf24', radius: 4.8 };
      }
      playSynthGrowl('sawtooth', [[0, 96], [0.35, 72], [0.7, 88]], 0.74, gain * 0.85, 360);
      playSynthHiss(0.55, gain * 0.6, 520, 1.2);
      return { label: 'ARRASTA...', color: '#a8a29e', radius: 4.5 };

    case 'chupacabra':
      if (event === 'chase') {
        tryVoice('villain_monster_growl');
        playSynthHiss(0.5, gain * 0.95, 2900, 2.0);
        playSynthGrowl('sawtooth', [[0, 340], [0.14, 155], [0.35, 420]], 0.4, gain, 1800);
        return { label: 'SKRIII!', color: '#f87171', radius: 5.2 };
      }
      playSynthHiss(0.42, gain * 0.8, 2500, 1.8);
      playSynthGrowl('sawtooth', [[0, 210], [0.25, 118]], 0.35, gain * 0.75, 1100);
      return { label: 'GRRR-TSS!', color: '#4ade80', radius: 4.4 };

    case 'lurer':
      if (event === 'chase') {
        tryVoice('villain_alert_found');
        return { label: 'PEGUEI!', color: '#f87171', radius: 4.8 };
      }
      if (tryVoice('villain_lurer_bait')) {
        return { label: 'DOCE...?', color: '#f472b6', radius: 4.6 };
      }
      playSynthGrowl('sine', [[0, 540], [0.16, 480], [0.34, 410]], 0.4, gain * 0.65, 1500);
      return { label: 'HE-HE...', color: '#f472b6', radius: 4.0 };

    case 'blob':
      playSynthGrowl('sine', [[0, 140], [0.14, 290], [0.28, 120]], 0.32, gain * 0.9, 650);
      playSynthGrowl('sine', [[0, 180], [0.12, 340], [0.24, 150]], 0.28, gain * 0.75, 720, 0.22);
      return { label: event === 'chase' ? 'SHLOOORP!' : 'GLUB-GLUB!', color: '#a3e635', radius: 4.8 };

    case 'wizard':
      if (tryVoice(event === 'chase' ? 'villain_alert_found' : 'villain_wizard_laugh')) {
        return { label: 'MUAHAHA!', color: '#c084fc', radius: 5.2 };
      }
      playSynthGrowl('sawtooth', [[0, 220], [0.25, 311], [0.5, 207]], 0.6, gain * 0.8, 1100);
      return { label: 'HU-HU-HU!', color: '#c084fc', radius: 4.8 };

    case 'crow':
      playSynthGrowl('sawtooth', [[0, 680], [0.09, 820], [0.24, 430]], 0.25, gain * 0.85, 2100);
      playSynthGrowl('sawtooth', [[0, 640], [0.08, 790], [0.22, 410]], 0.24, gain * 0.75, 2100, 0.26);
      return { label: 'CRÁ-CRÁ!', color: '#fbbf24', radius: 4.4 };

    case 'probe':
    case 'ufo':
    default:
      playSynthGrowl(
        'sine',
        event === 'chase'
          ? [[0, 320], [0.22, 690], [0.44, 300], [0.66, 760]]
          : [[0, 240], [0.35, 420], [0.7, 220]],
        0.78,
        gain * 0.8,
        1900
      );
      return {
        label: event === 'chase' ? 'WEE-WOO!' : 'WOO-OOO!',
        color: '#22d3ee',
        radius: 5.2,
      };
  }
}
