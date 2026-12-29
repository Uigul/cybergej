export const STEP_SECONDS = 1 / 120;

/** Po powrocie z tła nadrabiamy najwyżej tyle czasu, zamiast symulować całą przerwę. */
const MAX_FRAME_SECONDS = 0.1;

/** Zamienia nierówne klatki przeglądarki na równe kroki symulacji. */
export class FixedTimestep {
  private accumulator = 0;
  private readonly onStep: (dt: number) => void;

  constructor(onStep: (dt: number) => void) {
    this.onStep = onStep;
  }

  /**
   * Wykonuje tyle kroków, ile mieści się w czasie klatki.
   * Zwraca, jaka część następnego kroku już upłynęła (od 0 do 1).
   */
  advance(frameSeconds: number): number {
    this.accumulator += Math.min(frameSeconds, MAX_FRAME_SECONDS);
    while (this.accumulator >= STEP_SECONDS) {
      this.onStep(STEP_SECONDS);
      this.accumulator -= STEP_SECONDS;
    }
    return this.accumulator / STEP_SECONDS;
  }
}

export interface LoopCallbacks {
  update: (dt: number) => void;
  render: (alpha: number, frameSeconds: number) => void;
}

export function startLoop({ update, render }: LoopCallbacks): void {
  const timestep = new FixedTimestep(update);
  let last: number | undefined;

  const frame = (now: number): void => {
    const frameSeconds = last === undefined ? 0 : (now - last) / 1000;
    last = now;
    render(timestep.advance(frameSeconds), frameSeconds);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
