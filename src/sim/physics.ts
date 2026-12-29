import { FIELD } from '../core/viewport';
import { CORNER_RADIUS, GOAL_HALF_HEIGHT, PADDLE_BOUNCE, WALL_BOUNCE } from './config';
import type { Body, Side } from './types';
import type { Vec2 } from './vec2';

export interface Impact {
  point: Vec2;
  /** Prędkość zderzenia wzdłuż normalnej. */
  speed: number;
  /** Czyja tarcza zatrzymała krążek, jeśli to była tarcza. */
  shield?: Side;
}

/** Odbija ciało od powierzchni o danej normalnej. Zwraca siłę zderzenia albo 0. */
function bounce(body: Body, normal: Vec2, bounciness: number, surface: Vec2 = { x: 0, y: 0 }): number {
  const { velocity } = body;
  const approach = (velocity.x - surface.x) * normal.x + (velocity.y - surface.y) * normal.y;
  if (approach >= 0) return 0; // już się oddala
  velocity.x -= (1 + bounciness) * approach * normal.x;
  velocity.y -= (1 + bounciness) * approach * normal.y;
  return -approach;
}

export function limitSpeed(body: Body, limit: number): void {
  const speed = Math.hypot(body.velocity.x, body.velocity.y);
  if (speed <= limit) return;
  body.velocity.x *= limit / speed;
  body.velocity.y *= limit / speed;
}

/** Zderza krążek z paletką o nieskończonej masie. Zwraca null, gdy się nie stykają. */
export function collideWithPaddle(puck: Body, paddle: Body, paddlePosition: Vec2): Impact | null {
  const dx = puck.position.x - paddlePosition.x;
  const dy = puck.position.y - paddlePosition.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = puck.radius + paddle.radius;
  if (distance >= minDistance) return null;

  const normal = distance > 0 ? { x: dx / distance, y: dy / distance } : { x: 1, y: 0 };
  puck.position.x = paddlePosition.x + normal.x * minDistance;
  puck.position.y = paddlePosition.y + normal.y * minDistance;
  return {
    point: {
      x: paddlePosition.x + normal.x * paddle.radius,
      y: paddlePosition.y + normal.y * paddle.radius,
    },
    speed: bounce(puck, normal, PADDLE_BOUNCE, paddle.velocity),
  };
}

/** Gdy koło wystaje poza zaokrąglony róg, zwraca poprawne położenie i normalną do środka boiska. */
export function resolveCorner(point: Vec2, radius: number): { position: Vec2; normal: Vec2 } | null {
  const centerX = Math.min(Math.max(point.x, CORNER_RADIUS), FIELD.width - CORNER_RADIUS);
  const centerY = Math.min(Math.max(point.y, CORNER_RADIUS), FIELD.height - CORNER_RADIUS);
  const dx = centerX - point.x;
  const dy = centerY - point.y;
  if (dx === 0 || dy === 0) return null; // poza narożnikami działają proste bandy
  const distance = Math.hypot(dx, dy);
  const reach = CORNER_RADIUS - radius;
  if (distance <= reach) return null;
  const normal = { x: dx / distance, y: dy / distance };
  return { position: { x: centerX - normal.x * reach, y: centerY - normal.y * reach }, normal };
}

/** Zderza krążek z bandami, słupkami i tarczami. Bramki bez tarczy są otwarte. */
export function collideWithField(puck: Body, isGuarded: (side: Side) => boolean): Impact[] {
  const { position, radius } = puck;
  const impacts: Impact[] = [];

  const corner = resolveCorner(position, radius);
  if (corner) {
    Object.assign(position, corner.position);
    impacts.push({
      point: { x: position.x - corner.normal.x * radius, y: position.y - corner.normal.y * radius },
      speed: bounce(puck, corner.normal, WALL_BOUNCE),
    });
    return impacts;
  }

  if (position.y < radius) {
    position.y = radius;
    impacts.push({ point: { x: position.x, y: 0 }, speed: bounce(puck, { x: 0, y: 1 }, WALL_BOUNCE) });
  } else if (position.y > FIELD.height - radius) {
    position.y = FIELD.height - radius;
    impacts.push({
      point: { x: position.x, y: FIELD.height },
      speed: bounce(puck, { x: 0, y: -1 }, WALL_BOUNCE),
    });
  }

  const side: Side = position.x < FIELD.width / 2 ? 'left' : 'right';
  const inward = side === 'left' ? 1 : -1;
  const goalLine = side === 'left' ? 0 : FIELD.width;
  const depth = (position.x - goalLine) * inward;
  if (depth >= radius) return impacts;

  const fromCenter = position.y - FIELD.height / 2;
  const inMouth = Math.abs(fromCenter) < GOAL_HALF_HEIGHT;

  if (!inMouth || isGuarded(side)) {
    position.x = goalLine + inward * radius;
    impacts.push({
      point: { x: goalLine, y: position.y },
      speed: bounce(puck, { x: inward, y: 0 }, WALL_BOUNCE),
      ...(inMouth && { shield: side }),
    });
  } else {
    const postSide = fromCenter < 0 ? -1 : 1; // nie Math.sign, bo dla środka bramki daje 0
    const post = { x: goalLine, y: FIELD.height / 2 + postSide * GOAL_HALF_HEIGHT };
    const dx = position.x - post.x;
    const dy = position.y - post.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 0 && distance < radius) {
      const normal = { x: dx / distance, y: dy / distance };
      position.x = post.x + normal.x * radius;
      position.y = post.y + normal.y * radius;
      impacts.push({ point: post, speed: bounce(puck, normal, WALL_BOUNCE) });
    }
  }
  return impacts;
}

/** Gol pada, gdy środek krążka minie linię. Zwraca stronę, której bramka padła, albo null. */
export function goalConcededBy(puck: Body): Side | null {
  if (puck.position.x < 0) return 'left';
  if (puck.position.x > FIELD.width) return 'right';
  return null;
}
