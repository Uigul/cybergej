import type { PlayerInput } from '../sim/world';
import type { Vec2 } from '../sim/vec2';

const KEY_DIRECTIONS: Record<string, Vec2> = {
  KeyW: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  KeyA: { x: -1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

/** Zbiera dotyk, mysz i WASD. Symulacja odczytuje stan przez read(). */
export class Controls {
  private pointerId: number | null = null;
  private target: Vec2 | null = null;
  private readonly keys = new Set<string>();
  private readonly toField: (x: number, y: number) => Vec2;

  constructor(canvas: HTMLCanvasElement, toField: (x: number, y: number) => Vec2) {
    this.toField = toField;

    canvas.addEventListener('pointerdown', (event) => {
      if (this.pointerId !== null) return; // drugi palec dojdzie w etapie 2
      this.pointerId = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
      this.follow(event);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerId === this.pointerId) this.follow(event);
    });
    canvas.addEventListener('pointerup', this.release);
    // System może zabrać dotyk, np. przy geście z krawędzi ekranu.
    canvas.addEventListener('pointercancel', this.release);

    window.addEventListener('keydown', (event) => this.keys.add(event.code));
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    // Po przełączeniu okna keyup nie nadejdzie, więc klawisz „wisiałby” wciśnięty.
    window.addEventListener('blur', () => this.keys.clear());
  }

  read(): PlayerInput {
    const direction = { x: 0, y: 0 };
    for (const key of this.keys) {
      direction.x += KEY_DIRECTIONS[key]?.x ?? 0;
      direction.y += KEY_DIRECTIONS[key]?.y ?? 0;
    }
    return { target: this.target, direction };
  }

  private follow(event: PointerEvent): void {
    this.target = this.toField(event.clientX, event.clientY);
  }

  // Funkcja strzałkowa zachowuje „this”, gdy przekazujemy ją do addEventListener.
  private readonly release = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    this.pointerId = null;
    this.target = null;
  };
}
