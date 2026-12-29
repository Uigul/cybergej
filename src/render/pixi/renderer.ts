import { Application, Container } from 'pixi.js';
import { FIELD, fitField, screenToField, type Viewport } from '../../core/viewport';
import { QualityGovernor } from '../../core/quality';
import type { Game } from '../../game/game';
import { PUCK_MAX_SPEED } from '../../sim/config';
import { opponentOf, SIDES, type Side } from '../../sim/types';
import { lerp, type Vec2 } from '../../sim/vec2';
import { COLORS, POWER_UP_LOOKS, SIDE_COLORS } from '../palette';
import { Background } from './background';
import { createField } from './field';
import { Hud, HUD_FONT } from './hud';
import { Particles } from './particles';
import { PaddleView, PickupView, PuckView } from './views';

/** Powyżej 2 obraz prawie się nie poprawia, a pikseli do rysowania szybko przybywa. */
const MAX_PIXEL_RATIO = 2;
const MAX_SHAKE = 26;

export class PixiRenderer {
  private readonly app: Application;
  private readonly game: Game;
  private readonly stage = new Container();
  private readonly background = new Background();
  private readonly particles = new Particles();
  private readonly hud = new Hud();
  private readonly puck = new PuckView();
  private readonly pickup = new PickupView();
  private readonly paddles: Record<Side, PaddleView>;
  private readonly governor = new QualityGovernor();
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private view: Viewport = fitField(FIELD.width, FIELD.height);
  private quality = 1;
  private shake = 0;
  private time = 0;

  static async create(canvas: HTMLCanvasElement, game: Game): Promise<PixiRenderer> {
    const app = new Application();
    // Pixi rysuje napis do tekstury od razu, więc font musi być gotowy wcześniej.
    const fontReady = document.fonts.load(`700 100px ${HUD_FONT}`, '0123456789ąćęłńóśżź').catch(() => []);
    await Promise.all([
      app.init({
        canvas,
        preference: 'webgl',
        background: COLORS.background,
        antialias: true,
        autoDensity: true,
        autoStart: false, // klatki odmierza nasza własna pętla
        sharedTicker: false,
      }),
      fontReady,
    ]);
    return new PixiRenderer(app, game);
  }

  private constructor(app: Application, game: Game) {
    this.app = app;
    this.game = game;
    this.paddles = {
      left: new PaddleView(game.world.players.left),
      right: new PaddleView(game.world.players.right),
    };
    this.stage.addChild(
      this.background.view,
      createField(),
      this.hud.view,
      this.pickup.view,
      this.puck.view,
      this.paddles.left.view,
      this.paddles.right.view,
      this.particles.view,
    );
    app.stage.addChild(this.stage);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.listen();
  }

  /** Rozdzielczość renderowania w pikselach, do podglądu w ?debug. */
  get resolutionLabel(): string {
    return `${this.app.renderer.width}×${this.app.renderer.height}`;
  }

  toField(x: number, y: number): Vec2 {
    return screenToField(this.view, x, y);
  }

  /** Po każdym kroku symulacji. */
  recordStep(): void {
    const { puck, puckInPlay } = this.game.world;
    this.puck.record(puck.position, puckInPlay);
  }

  render(alpha: number, seconds: number): void {
    const quality = this.governor.sample(seconds);
    if (quality !== null) {
      this.quality = quality;
      this.resize();
    }

    // Po powrocie z tła efekty nie powinny przeskoczyć o całą przerwę.
    const dt = Math.min(seconds, 0.1);
    this.time += dt;

    const { world, phase } = this.game;
    const puckColor = world.lastTouch ? SIDE_COLORS[world.lastTouch] : COLORS.puck;
    const puckPosition = lerp(world.puck.previous, world.puck.position, alpha);

    for (const side of SIDES) {
      const player = world.players[side];
      const { previous, position } = player.paddle;
      this.paddles[side].update(player, lerp(previous, position, alpha), dt, this.time);
    }
    this.puck.update(puckPosition, world.puckInPlay, puckColor);
    this.pickup.update(world.pickup, dt, this.time);
    this.particles.update(dt);
    this.hud.update(world, phase !== 'menu' && phase !== 'finished', dt);
    this.background.update(dt, world.puckInPlay ? puckPosition : null, puckColor);
    this.applyShake(dt);
    this.app.render();
  }

  private listen(): void {
    const { events } = this.game;

    events.on('hit', ({ side, point, speed, turbo }) => {
      const power = Math.min(speed / PUCK_MAX_SPEED, 1);
      const color = turbo ? POWER_UP_LOOKS.turbo.color : SIDE_COLORS[side];
      this.paddles[side].punch();
      this.particles.burst(point, color, turbo ? 40 : 4 + Math.round(power * 16), 300 + power * 700);
      if (power > 0.3 || turbo) this.background.addWave(point, color, turbo ? 0.9 : power * 0.5);
      this.addShake(turbo ? 0.6 : power * 0.25);
    });
    events.on('wall', ({ point, speed }) => {
      this.particles.burst(point, COLORS.puck, 3 + Math.round(speed / 300), 200 + speed * 0.25);
    });
    events.on('block', ({ side, point }) => {
      const { color } = POWER_UP_LOOKS.shield;
      this.particles.burst(point, color, 40, 900);
      this.background.addWave(point, color, 0.8);
      this.hud.showTo(side, 'Obrona!', color);
      this.addShake(0.5);
    });
    events.on('pickup', ({ side, id, point }) => {
      const { color, name } = POWER_UP_LOOKS[id];
      this.particles.burst(point, color, 30, 700);
      this.background.addWave(point, color, 0.5);
      this.hud.showTo(side, name, color);
    });
    events.on('goal', ({ scorer, point }) => {
      const color = SIDE_COLORS[scorer];
      const mouth = { x: Math.min(Math.max(point.x, 0), FIELD.width), y: point.y };
      this.particles.burst(mouth, color, 130, 1700);
      this.background.addWave(mouth, color, 1.6);
      this.hud.showTo(scorer, 'Gol!', color, 1.6);
      this.hud.showTo(opponentOf(scorer), 'Stracony gol', 0xffffff, 1.6);
      this.addShake(1);
    });
    events.on('deadlock', ({ point }) => {
      this.puck.record(point, false); // bez smugi przez pół boiska
      this.background.addWave(point, COLORS.puck, 0.6);
      for (const side of SIDES) this.hud.showTo(side, 'Od środka', 0xffffff);
    });
    events.on('countdown', ({ value }) => {
      for (const side of SIDES) this.hud.showTo(side, String(value), 0xffffff, 0.95, 2);
    });
    events.on('phase', ({ from, to }) => {
      if (from !== 'countdown' || to !== 'playing') return;
      for (const side of SIDES) this.hud.showTo(side, 'Start!', 0xffffff, 0.7);
    });
  }

  private addShake(amount: number): void {
    this.shake = Math.min(this.shake + amount, 1);
  }

  private applyShake(seconds: number): void {
    const { scale, offsetX, offsetY } = this.view;
    this.shake *= Math.exp(-seconds * 6);
    // Kwadrat sprawia, że małe wstrząsy są ledwie widoczne, a duże wyraźne.
    const reach = this.reducedMotion.matches ? 0 : this.shake ** 2 * MAX_SHAKE * scale;
    this.stage.position.set(
      offsetX + (Math.random() * 2 - 1) * reach,
      offsetY + (Math.random() * 2 - 1) * reach,
    );
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const resolution = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO) * this.quality;
    this.app.renderer.resize(width, height, resolution);
    this.view = fitField(width, height);
    this.stage.scale.set(this.view.scale);
  }
}
