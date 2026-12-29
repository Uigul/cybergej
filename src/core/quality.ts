const LEVELS = [1, 0.8, 0.65, 0.5];
const WINDOW_SECONDS = 1.5;
const MIN_FPS = 50;

/** Obniża rozdzielczość, gdy urządzenie przez dłuższą chwilę nie nadąża. */
export class QualityGovernor {
  private level = 0;
  private frames = 0;
  private seconds = 0;
  private slowWindows = 0;

  /** Zwraca nowy mnożnik rozdzielczości albo null, gdy nic się nie zmienia. */
  sample(frameSeconds: number): number | null {
    if (frameSeconds > 0.25) return null; // powrót z tła, a nie wolna klatka
    this.frames += 1;
    this.seconds += frameSeconds;
    if (this.seconds < WINDOW_SECONDS) return null;

    const isSlow = this.frames / this.seconds < MIN_FPS;
    this.frames = 0;
    this.seconds = 0;
    this.slowWindows = isSlow ? this.slowWindows + 1 : 0;
    if (this.slowWindows < 2 || this.level === LEVELS.length - 1) return null;

    this.slowWindows = 0;
    this.level += 1;
    return LEVELS[this.level] ?? null;
  }
}
