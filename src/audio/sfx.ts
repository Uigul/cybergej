import type { Game } from '../game/game';
import { PUCK_MAX_SPEED } from '../sim/config';

const MUTED_KEY = 'neon-hockey:muted';

interface Tone {
  from: number;
  to?: number;
  seconds: number;
  volume: number;
  type?: OscillatorType;
  delay?: number;
}

/** Dźwięki tworzone w Web Audio, bez plików. */
export class Sfx {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private lastImpactAt = 0;
  private isMuted = readMuted();

  constructor({ events }: Game) {
    events.on('hit', ({ speed, turbo }) => {
      this.impact(260, speed);
      if (turbo) this.play({ from: 180, to: 1400, seconds: 0.25, volume: 0.25, type: 'sawtooth' });
    });
    events.on('wall', ({ speed }) => this.impact(150, speed));
    events.on('block', () => {
      this.play({ from: 900, to: 300, seconds: 0.35, volume: 0.3, type: 'square' });
    });
    events.on('spawn', () => this.play({ from: 700, to: 1000, seconds: 0.15, volume: 0.15 }));
    events.on('pickup', () => this.melody([660, 880, 1320], 0.06, 0.25));
    events.on('goal', () => this.melody([392, 523, 659, 784], 0.09, 0.35));
    events.on('countdown', () => this.play({ from: 440, seconds: 0.12, volume: 0.3 }));
    events.on('phase', ({ from, to }) => {
      if (from === 'countdown' && to === 'playing') this.play({ from: 880, seconds: 0.3, volume: 0.3 });
      if (to === 'finished') this.melody([523, 659, 784, 1047, 784, 1047], 0.13, 0.35);
    });
  }

  get muted(): boolean {
    return this.isMuted;
  }

  set muted(value: boolean) {
    this.isMuted = value;
    if (this.output) this.output.gain.value = value ? 0 : 1;
    try {
      localStorage.setItem(MUTED_KEY, String(value));
    } catch {
      // Tryb prywatny może blokować zapis. Ustawienie zadziała do zamknięcia karty.
    }
  }

  /** Przeglądarka pozwala włączyć dźwięk dopiero po dotknięciu strony. */
  unlock(): void {
    if (!this.context) {
      this.context = new AudioContext();
      this.output = this.context.createGain();
      this.output.gain.value = this.isMuted ? 0 : 1;
      this.output.connect(this.context.destination);
    }
    void this.context.resume();
  }

  private impact(pitch: number, speed: number): void {
    const now = performance.now();
    if (now - this.lastImpactAt < 40) return;
    this.lastImpactAt = now;
    const power = Math.min(speed / PUCK_MAX_SPEED, 1);
    this.play({
      from: pitch * (1 + power),
      to: pitch * 0.5,
      seconds: 0.09,
      volume: 0.12 + power * 0.45,
      type: 'triangle',
    });
  }

  private melody(notes: number[], gap: number, volume: number): void {
    notes.forEach((from, i) =>
      this.play({ from, seconds: gap * 2.2, volume, type: 'triangle', delay: i * gap }),
    );
  }

  private play({ from, to = from, seconds, volume, type = 'sine', delay = 0 }: Tone): void {
    const { context, output } = this;
    if (!context || !output || this.isMuted) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(output);
    oscillator.start(start);
    oscillator.stop(start + seconds);
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTED_KEY) === 'true';
  } catch {
    return false;
  }
}
