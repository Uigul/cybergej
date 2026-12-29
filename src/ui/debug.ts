import type { World } from '../sim/world';

/** Licznik widoczny po dopisaniu ?debug do adresu. */
export class DebugOverlay {
  private readonly element = document.createElement('output');
  private frames = 0;
  private seconds = 0;

  constructor() {
    this.element.id = 'debug';
    document.body.append(this.element);
  }

  update(world: World, frameSeconds: number): void {
    this.frames += 1;
    this.seconds += frameSeconds;
    // Odświeżamy co ćwierć sekundy, bo zmiana DOM w każdej klatce też kosztuje.
    if (this.seconds < 0.25) return;
    const fps = Math.round(this.frames / this.seconds);
    const { x, y } = world.paddle.position;
    this.element.textContent = `FPS ${fps} | paletka ${Math.round(x)},${Math.round(y)}`;
    this.frames = 0;
    this.seconds = 0;
  }
}
