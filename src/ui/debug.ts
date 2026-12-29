import type { Game } from '../game/game';

/** Licznik widoczny po dopisaniu ?debug do adresu. */
export class DebugOverlay {
  private readonly element = document.createElement('output');
  private frames = 0;
  private seconds = 0;

  constructor() {
    this.element.id = 'debug';
    document.body.append(this.element);
  }

  update(game: Game, resolution: string, frameSeconds: number): void {
    this.frames += 1;
    this.seconds += frameSeconds;
    // Odświeżamy co ćwierć sekundy, bo zmiana DOM w każdej klatce też kosztuje.
    if (this.seconds < 0.25) return;
    const fps = Math.round(this.frames / this.seconds);
    this.element.textContent = `FPS ${fps} | ${resolution} | ${game.phase}`;
    this.frames = 0;
    this.seconds = 0;
  }
}
