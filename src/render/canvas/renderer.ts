import { FIELD, fitField, screenToField, type Viewport } from '../../core/viewport';
import { lerp, type Vec2 } from '../../sim/vec2';
import type { Body, World } from '../../sim/world';

const COLORS = { background: '#070a1a', line: '#33407a', cyan: '#29e7ff', puck: '#ffffff' };

/** Powyżej 2 obraz prawie się nie poprawia, a pikseli do rysowania szybko przybywa. */
const MAX_PIXEL_RATIO = 2;

export class CanvasRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private view: Viewport = fitField(FIELD.width, FIELD.height);
  private pixelRatio = 1;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Przeglądarka nie obsługuje Canvas 2D');
    this.canvas = canvas;
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  toField(x: number, y: number): Vec2 {
    return screenToField(this.view, x, y);
  }

  render(world: World, alpha: number): void {
    const { ctx, view, pixelRatio } = this;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Od tej chwili rysujemy w jednostkach boiska, a Canvas sam przelicza je na piksele.
    const scale = view.scale * pixelRatio;
    ctx.setTransform(scale, 0, 0, scale, view.offsetX * pixelRatio, view.offsetY * pixelRatio);

    this.drawField();
    this.drawBody(world.paddle, alpha, COLORS.cyan);
    this.drawBody(world.puck, alpha, COLORS.puck);
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    this.pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
    this.canvas.width = Math.round(clientWidth * this.pixelRatio);
    this.canvas.height = Math.round(clientHeight * this.pixelRatio);
    this.view = fitField(clientWidth, clientHeight);
  }

  private drawField(): void {
    const { ctx } = this;
    const { width, height } = FIELD;
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.rect(3, 3, width - 6, height - 6);
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.moveTo(width / 2 + 150, height / 2);
    ctx.arc(width / 2, height / 2, 150, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawBody(body: Body, alpha: number, color: string): void {
    const { ctx } = this;
    const { x, y } = lerp(body.previous, body.position, alpha);
    ctx.strokeStyle = color;

    // Poświata: szerokie, prawie przezroczyste obrysy pod ostrym. shadowBlur byłby wolniejszy.
    for (const [lineWidth, opacity] of [[36, 0.08], [22, 0.16], [8, 1]] as const) {
      ctx.globalAlpha = opacity;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.arc(x, y, body.radius - 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
