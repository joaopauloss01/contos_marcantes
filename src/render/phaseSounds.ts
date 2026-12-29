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

/** Sons sintetizados das Fases 3 e 4 (mesmo contexto e botão de mudo do soundFX). */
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
