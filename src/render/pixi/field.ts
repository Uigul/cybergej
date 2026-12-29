import { Container, Graphics } from 'pixi.js';
import { FIELD } from '../../core/viewport';
import { CORNER_RADIUS, GOAL_HALF_HEIGHT } from '../../sim/config';
import { SIDES, type Side } from '../../sim/types';
import { COLORS, SIDE_COLORS } from '../palette';

const MIDDLE = { x: FIELD.width / 2, y: FIELD.height / 2 };

/** Nieruchome linie boiska. Rysowane raz, potem karta graficzna tylko je odtwarza. */
export function createField(): Container {
  const field = new Container();

  const lines = new Graphics()
    .moveTo(MIDDLE.x, 0)
    .lineTo(MIDDLE.x, MIDDLE.y - 150)
    .moveTo(MIDDLE.x, MIDDLE.y + 150)
    .lineTo(MIDDLE.x, FIELD.height)
    .circle(MIDDLE.x, MIDDLE.y, 150)
    .stroke({ width: 5, color: COLORS.line });
  field.addChild(lines);

  for (const side of SIDES) field.addChild(createHalf(side));
  return field;
}

function createHalf(side: Side): Graphics {
  const goalX = side === 'left' ? 0 : FIELD.width;
  const inset = side === 'left' ? 5 : -5;
  const color = SIDE_COLORS[side];
  const top = MIDDLE.y - GOAL_HALF_HEIGHT;
  const bottom = MIDDLE.y + GOAL_HALF_HEIGHT;
  const half = new Graphics();

  // Banda z przerwą na bramkę: szeroka poświata pod ostrą linią.
  for (const [width, alpha] of [[26, 0.1], [14, 0.2], [6, 1]] as const) {
    half
      .moveTo(MIDDLE.x, 5)
      .arcTo(goalX + inset, 5, goalX + inset, top, CORNER_RADIUS)
      .lineTo(goalX + inset, top)
      .moveTo(goalX + inset, bottom)
      .arcTo(goalX + inset, FIELD.height - 5, MIDDLE.x, FIELD.height - 5, CORNER_RADIUS)
      .lineTo(MIDDLE.x, FIELD.height - 5)
      .stroke({ width, color, alpha, join: 'round' });
  }

  // Pole bramkowe i słupki.
  const start = side === 'left' ? -Math.PI / 2 : Math.PI / 2;
  half
    .moveTo(goalX, side === 'left' ? MIDDLE.y - 230 : MIDDLE.y + 230)
    .arc(goalX, MIDDLE.y, 230, start, start + Math.PI)
    .stroke({ width: 4, color, alpha: 0.35 })
    .circle(goalX, top, 14)
    .circle(goalX, bottom, 14)
    .fill({ color });
  return half;
}
