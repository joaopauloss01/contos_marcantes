import type { PhaseSoundId } from '../core/types';
import { soundFX } from './soundFX';

interface Tone {
  type: OscillatorType;
  /** Pares [segundos desde o início, frequência em Hz]. */
  points: Array<[number, number]>;
  start: number;
  duration: number;
  volume: number;
}

function play(tones: Tone[]): void {
  const ctx = soundFX.ensureContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const t of tones) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const at = now + t.start;
    osc.type = t.type;
    t.points.forEach(([dt, freq], i) => {
      if (i === 0) osc.frequency.setValueAtTime(freq, at + dt);
      else osc.frequency.linearRampToValueAtTime(freq, at + dt);
    });
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(t.volume, at + 0.03);
    gain.gain.setValueAtTime(t.volume, at + t.duration * 0.7);
    gain.gain.linearRampToValueAtTime(0.0001, at + t.duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + t.duration + 0.02);
  }
}

/** Sons sintetizados das fases, a partir da Fase 3 (mesmo contexto e botão de mudo do soundFX). */
export const phaseSounds = {
  playWhistle(): void {
    play([
      { type: 'sine', points: [[0, 1300], [0.16, 2100]], start: 0, duration: 0.2, volume: 0.07 },
      { type: 'sine', points: [[0, 1900], [0.1, 2200], [0.3, 1250]], start: 0.26, duration: 0.34, volume: 0.07 },
    ]);
  },
  playSiren(withEcho: boolean): void {
    const wail = (start: number, volume: number): Tone => ({
      type: 'triangle',
      points: [[0, 520], [0.35, 980], [0.7, 520], [1.05, 980], [1.4, 520]],
      start,
      duration: 1.45,
      volume,
    });
    play(withEcho ? [wail(0, 0.1), wail(0.22, 0.05), wail(0.44, 0.025)] : [wail(0, 0.03)]);
  },
  playCarAlarm(): void {
    play(
      Array.from({ length: 8 }, (_, i): Tone => ({
        type: 'square',
        points: [[0, i % 2 === 0 ? 880 : 660]],
        start: i * 0.24,
        duration: 0.2,
        volume: 0.035,
      }))
    );
  },
  playBell(): void {
    play(
      [0, 0.12, 0.24, 0.36].map((start): Tone => ({
        type: 'sine',
        points: [[0, 2350]],
        start,
        duration: 0.3,
        volume: 0.05,
      }))
    );
  },
  playHowl(): void {
    play([{ type: 'sine', points: [[0, 300], [0.35, 520], [1.0, 500], [1.5, 280]], start: 0, duration: 1.55, volume: 0.07 }]);
  },
};

const tone = (type: OscillatorType, start: number, duration: number, volume: number, ...points: Tone['points']): Tone => ({
  type,
  start,
  duration,
  volume,
  points,
});

const SOUNDS: Record<PhaseSoundId, () => void> = {
  whistle: () => phaseSounds.playWhistle(),
  siren: () => phaseSounds.playSiren(true),
  alarm: () => phaseSounds.playCarAlarm(),
  bell: () => phaseSounds.playBell(),
  howl: () => phaseSounds.playHowl(),
  meow: () =>
    play([0, 0.2, 0.4].map((s, i) => tone('sawtooth', s, 0.75, 0.05 / (i + 1), [0, 520], [0.2, 880], [0.75, 430]))),
  goat: () =>
    play([tone('sawtooth', 0, 0.8, 0.045, ...Array.from({ length: 14 }, (_, i): [number, number] => [i * 0.06, i % 2 ? 430 : 350]))]),
  crow: () => play([0, 0.3].map((s) => tone('sawtooth', s, 0.22, 0.05, [0, 640], [0.08, 760], [0.22, 420]))),
  clang: () => play([0, 0.16, 0.3, 0.42].map((s, i) => tone('square', s, 0.16, 0.035 - i * 0.006, [0, 980 - i * 90], [0.16, 640]))),
  switchOn: () => play([tone('square', 0, 0.06, 0.05, [0, 240]), tone('sine', 0.1, 0.8, 0.06, [0, 420], [0.8, 940])]),
  freeze: () => play([0, 0.09, 0.18, 0.27, 0.36].map((s, i) => tone('triangle', s, 0.4, 0.05, [0, 900 + i * 260], [0.4, 1500 + i * 260]))),
  roll: () => play([0, 0.15, 0.3, 0.45, 0.6].map((s) => tone('triangle', s, 0.14, 0.09, [0, 130], [0.14, 90]))),
  squeak: () => play([0, 0.18].map((s) => tone('sine', s, 0.16, 0.06, [0, 1700], [0.16, 2400]))),
  growl: () => play([tone('triangle', 0, 0.6, 0.09, [0, 170], [0.3, 120], [0.6, 150])]),
  puff: () => play([tone('sine', 0, 0.35, 0.08, [0, 700], [0.35, 180])]),
  chime: () => play([0, 0.12, 0.24].map((s, i) => tone('sine', s, 0.55, 0.05, [0, [880, 1108, 1318][i]]))),
  listen: () => play([tone('sine', 0, 0.3, 0.06, [0, 330]), tone('sine', 0.32, 0.4, 0.06, [0, 247])]),
  beam: () => play([tone('sine', 0, 0.9, 0.06, [0, 220], [0.45, 440], [0.9, 220])]),
};

export function playPhaseSound(id: PhaseSoundId): void {
  SOUNDS[id]();
}
