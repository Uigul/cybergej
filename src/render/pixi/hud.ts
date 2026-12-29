import { Container, Text } from 'pixi.js';
import { FIELD } from '../../core/viewport';
import { opponentOf, SIDES, type Side, type World } from '../../sim/types';
import { SIDE_COLORS } from '../palette';

export const HUD_FONT = 'Unbounded';

const MESSAGE_SECONDS = 1.3;

/** Napisy jednego gracza, obrócone tak, żeby czytał je ze swojej strony tabletu. */
class PlayerHud {
  readonly view = new Container();
  private readonly score: Text;
  private readonly message: Text;
  private messageLeft = 0;
  private messageLength = MESSAGE_SECONDS;
  private messageScale = 1;

  constructor(side: Side) {
    this.score = this.createText(120, SIDE_COLORS[side]);
    this.score.alpha = 0.42;
    this.message = this.createText(76, 0xffffff);
    this.message.y = 150; // bliżej gracza niż wynik
    this.view.addChild(this.score, this.message);
    this.view.position.set(FIELD.width / 2 + (side === 'left' ? -235 : 235), FIELD.height / 2);
    this.view.rotation = side === 'left' ? Math.PI / 2 : -Math.PI / 2;
  }

  private createText(fontSize: number, fill: number): Text {
    return new Text({
      anchor: 0.5,
      style: { fontFamily: HUD_FONT, fontWeight: '700', fontSize, fill },
    });
  }

  showMessage(text: string, color: number, seconds = MESSAGE_SECONDS, scale = 1): void {
    this.message.text = text;
    this.message.style.fill = color;
    this.messageLeft = seconds;
    this.messageLength = seconds;
    this.messageScale = scale;
  }

  update(score: string, visible: boolean, seconds: number): void {
    this.view.visible = visible;
    if (this.score.text !== score) this.score.text = score;
    this.messageLeft = Math.max(this.messageLeft - seconds, 0);
    const age = this.messageLength - this.messageLeft;
    this.message.visible = this.messageLeft > 0;
    this.message.alpha = Math.min(this.messageLeft / 0.3, 1);
    this.message.scale.set(this.messageScale * (1 + 0.5 * Math.exp(-age * 12)));
  }
}

export class Hud {
  readonly view = new Container();
  private readonly players: Record<Side, PlayerHud> = {
    left: new PlayerHud('left'),
    right: new PlayerHud('right'),
  };

  constructor() {
    for (const side of SIDES) this.view.addChild(this.players[side].view);
  }

  showTo(side: Side, text: string, color: number, seconds?: number, scale?: number): void {
    this.players[side].showMessage(text, color, seconds, scale);
  }

  update(world: World, visible: boolean, seconds: number): void {
    for (const side of SIDES) {
      const own = world.players[side].score;
      const other = world.players[opponentOf(side)].score;
      this.players[side].update(`${own}:${other}`, visible, seconds);
    }
  }
}
