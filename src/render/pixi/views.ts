import { Container, Graphics, GraphicsPath, type Sprite } from 'pixi.js';
import { FIELD } from '../../core/viewport';
import { GOAL_HALF_HEIGHT, PADDLE_RADIUS, PICKUP_RADIUS, PUCK_RADIUS } from '../../sim/config';
import type { Pickup, Player, PowerUpId } from '../../sim/types';
import type { Vec2 } from '../../sim/vec2';
import { COLORS, POWER_UP_LOOKS, SIDE_COLORS } from '../palette';
import { createGlow } from './glow';

export class PaddleView {
  readonly view = new Container();
  private readonly body = new Container();
  private readonly turbo = new Graphics();
  private readonly shield = new Graphics();
  private kick = 0;

  constructor({ side }: Player) {
    const color = SIDE_COLORS[side];
    const disc = new Graphics()
      .circle(0, 0, PADDLE_RADIUS - 4)
      .fill({ color, alpha: 0.16 })
      .stroke({ width: 8, color })
      .circle(0, 0, PADDLE_RADIUS * 0.45)
      .fill({ color, alpha: 0.3 })
      .stroke({ width: 5, color });
    this.body.addChild(createGlow(color, PADDLE_RADIUS * 4.2, 0.45), disc);

    // Trzy łuki krążące wokół paletki z naładowanym turbo.
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI * 2) / 3;
      const radius = PADDLE_RADIUS + 16;
      this.turbo
        .moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
        .arc(0, 0, radius, angle, angle + 1.3);
    }
    this.turbo.stroke({ width: 8, color: POWER_UP_LOOKS.turbo.color, cap: 'round' });

    const goalX = side === 'left' ? 8 : FIELD.width - 8;
    for (const [width, alpha] of [[44, 0.15], [24, 0.3], [10, 1]] as const) {
      this.shield
        .moveTo(goalX, FIELD.height / 2 - GOAL_HALF_HEIGHT)
        .lineTo(goalX, FIELD.height / 2 + GOAL_HALF_HEIGHT)
        .stroke({ width, alpha, color: POWER_UP_LOOKS.shield.color, cap: 'round' });
    }

    this.body.addChild(this.turbo);
    this.view.addChild(this.shield, this.body);
  }

  /** Krótkie „sprężynowanie” po uderzeniu. */
  punch(): void {
    this.kick = 1;
  }

  update(player: Player, position: Vec2, seconds: number, time: number): void {
    this.body.position.copyFrom(position);
    this.kick *= Math.exp(-seconds * 14);

    // Rozmiar dochodzi do celu płynnie, choć fizyka zmienia promień od razu.
    const target = player.paddle.radius / PADDLE_RADIUS;
    const { x: current } = this.body.scale;
    const settled = current / (1 + this.lastKick);
    const next = settled + (target - settled) * (1 - Math.exp(-seconds * 16));
    this.lastKick = this.kick * 0.12;
    this.body.scale.set(next * (1 + this.lastKick));

    // Wielka paletka miga w ostatniej sekundzie, żeby koniec nie zaskoczył.
    const bigLeft = player.effects.get('big') ?? Infinity;
    this.body.alpha = bigLeft < 1 && Math.sin(time * 30) > 0 ? 0.55 : 1;

    this.turbo.visible = player.effects.has('turbo');
    this.turbo.rotation = time * 5;
    this.shield.visible = player.effects.has('shield');
    this.shield.alpha = 0.8 + 0.2 * Math.sin(time * 6);
  }

  private lastKick = 0;
}

const TRAIL_LENGTH = 26;

export class PuckView {
  readonly view = new Container();
  private readonly body = new Container();
  private readonly glow = createGlow(COLORS.puck, PUCK_RADIUS * 5, 0.6);
  private readonly trail: Sprite[] = [];
  private readonly history: Vec2[] = [];

  constructor() {
    for (let i = 0; i < TRAIL_LENGTH; i += 1) {
      const fade = 1 - i / TRAIL_LENGTH;
      const sprite = createGlow(COLORS.puck, PUCK_RADIUS * 2.6 * fade + 12, 0.34 * fade);
      this.trail.push(sprite);
      this.view.addChild(sprite);
    }
    const disc = new Graphics()
      .circle(0, 0, PUCK_RADIUS - 4)
      .fill({ color: 0xffffff, alpha: 0.9 })
      .circle(0, 0, PUCK_RADIUS - 15)
      .stroke({ width: 5, color: COLORS.background, alpha: 0.75 });
    this.body.addChild(this.glow, disc);
    this.view.addChild(this.body);
  }

  /** Wywoływane w każdym kroku symulacji, więc długość smugi nie zależy od FPS. */
  record(position: Vec2, inPlay: boolean): void {
    if (!inPlay) {
      this.history.length = 0;
      return;
    }
    this.history.unshift({ ...position });
    if (this.history.length > TRAIL_LENGTH) this.history.pop();
  }

  update(position: Vec2, inPlay: boolean, color: number): void {
    this.view.visible = inPlay;
    this.body.position.copyFrom(position);
    this.glow.tint = color;
    this.trail.forEach((sprite, i) => {
      const point = this.history[i];
      sprite.visible = point !== undefined;
      if (point) sprite.position.copyFrom(point);
      sprite.tint = color;
    });
  }
}

export class PickupView {
  readonly view = new Container();
  private readonly icons = new Map<PowerUpId, Container>();
  private shownFor = 0;

  constructor() {
    for (const [id, { color, icon }] of Object.entries(POWER_UP_LOOKS)) {
      const symbol = new Graphics().path(new GraphicsPath(icon)).fill({ color: 0xffffff });
      symbol.pivot.set(12);
      symbol.scale.set(2.1);
      const ring = new Graphics()
        .circle(0, 0, PICKUP_RADIUS - 4)
        .fill({ color, alpha: 0.28 })
        .stroke({ width: 6, color });
      const item = new Container({ visible: false });
      item.addChild(createGlow(color, PICKUP_RADIUS * 4.5, 0.55), ring, symbol);
      this.icons.set(id as PowerUpId, item);
      this.view.addChild(item);
    }
  }

  update(pickup: Pickup | null, seconds: number, time: number): void {
    this.shownFor = pickup ? this.shownFor + seconds : 0;
    this.view.visible = pickup !== null;
    if (!pickup) return;
    this.view.position.copyFrom(pickup.position);
    this.icons.forEach((item, id) => (item.visible = id === pickup.id));
    const appear = Math.min(this.shownFor / 0.25, 1);
    this.view.scale.set(appear * (1 + 0.05 * Math.sin(time * 4)));
  }
}
