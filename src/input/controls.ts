import { FIELD } from '../core/viewport';
import type { Inputs, PlayerInput, Side } from '../sim/types';
import type { Vec2 } from '../sim/vec2';

const KEYS: Record<string, { side: Side; x: number; y: number }> = {
  KeyW: { side: 'left', x: 0, y: -1 },
  KeyS: { side: 'left', x: 0, y: 1 },
  KeyA: { side: 'left', x: -1, y: 0 },
  KeyD: { side: 'left', x: 1, y: 0 },
  ArrowUp: { side: 'right', x: 0, y: -1 },
  ArrowDown: { side: 'right', x: 0, y: 1 },
  ArrowLeft: { side: 'right', x: -1, y: 0 },
  ArrowRight: { side: 'right', x: 1, y: 0 },
};

/** Zbiera dotyk, mysz i klawiaturę. Każdy palec należy do gracza, na którego połowie zaczął. */
export class Controls {
  private readonly fingers = new Map<number, { side: Side; target: Vec2 }>();
  private readonly keys = new Set<string>();
  private readonly toField: (x: number, y: number) => Vec2;

  constructor(canvas: HTMLCanvasElement, toField: (x: number, y: number) => Vec2) {
    this.toField = toField;

    canvas.addEventListener('pointerdown', (event) => {
      const target = this.toField(event.clientX, event.clientY);
      const side: Side = target.x < FIELD.width / 2 ? 'left' : 'right';
      canvas.setPointerCapture(event.pointerId);
      this.fingers.set(event.pointerId, { side, target });
    });
    canvas.addEventListener('pointermove', (event) => {
      const finger = this.fingers.get(event.pointerId);
      if (finger) finger.target = this.toField(event.clientX, event.clientY);
    });
    // System może zabrać dotyk (pointercancel), np. przy geście z krawędzi ekranu.
    for (const name of ['pointerup', 'pointercancel'] as const) {
      canvas.addEventListener(name, (event) => this.fingers.delete(event.pointerId));
    }

    window.addEventListener('keydown', (event) => this.keys.add(event.code));
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    // Po przełączeniu okna keyup nie nadejdzie, więc klawisz „wisiałby” wciśnięty.
    window.addEventListener('blur', () => this.keys.clear());
  }

  read(): Inputs {
    return { left: this.readSide('left'), right: this.readSide('right') };
  }

  private readSide(side: Side): PlayerInput {
    // Liczy się pierwszy palec na połowie, więc oparta później dłoń nie przejmie paletki.
    let target: Vec2 | null = null;
    for (const finger of this.fingers.values()) {
      if (finger.side === side) {
        target = finger.target;
        break;
      }
    }
    const direction = { x: 0, y: 0 };
    for (const code of this.keys) {
      const key = KEYS[code];
      if (key?.side !== side) continue;
      direction.x += key.x;
      direction.y += key.y;
    }
    return { target, direction };
  }
}
