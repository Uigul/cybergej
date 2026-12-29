import { FIELD } from '../core/viewport';
import { clamp, moveTowards, type Vec2 } from './vec2';

// Prędkości podajemy w jednostkach boiska na sekundę.
export const PADDLE_MAX_SPEED = 4000;
export const PADDLE_KEYBOARD_SPEED = 1100;

export interface Body {
  position: Vec2;
  /** Położenie sprzed ostatniego kroku. Renderer rysuje płynnie pomiędzy nimi. */
  previous: Vec2;
  velocity: Vec2;
  radius: number;
}

export interface PlayerInput {
  /** Miejsce palca na boisku albo null, gdy nikt nie dotyka ekranu. */
  target: Vec2 | null;
  /** Kierunek z klawiatury, każda oś od -1 do 1. */
  direction: Vec2;
}

export interface World {
  puck: Body;
  paddle: Body;
}

function createBody(position: Vec2, radius: number, velocity: Vec2 = { x: 0, y: 0 }): Body {
  return { position, previous: { ...position }, velocity, radius };
}

export function createWorld(): World {
  return {
    puck: createBody({ x: FIELD.width / 2, y: FIELD.height / 2 }, 38, { x: 760, y: 470 }),
    paddle: createBody({ x: 250, y: FIELD.height / 2 }, 68),
  };
}

/** Przesuwa cały świat o dt sekund. */
export function stepWorld(world: World, input: PlayerInput, dt: number): void {
  stepPaddle(world.paddle, input, dt);
  stepPuck(world.puck, dt);
}

function stepPaddle(paddle: Body, input: PlayerInput, dt: number): void {
  const { position, radius } = paddle;
  paddle.previous = { ...position };

  const wanted = input.target
    ? moveTowards(position, input.target, PADDLE_MAX_SPEED * dt)
    : moveByKeyboard(position, input.direction, dt);

  // Paletka zostaje na boisku i na własnej, lewej połowie.
  paddle.position = {
    x: clamp(wanted.x, radius, FIELD.width / 2 - radius),
    y: clamp(wanted.y, radius, FIELD.height - radius),
  };

  // Rzeczywista prędkość przyda się w etapie 2, przy uderzaniu krążka.
  paddle.velocity = {
    x: (paddle.position.x - paddle.previous.x) / dt,
    y: (paddle.position.y - paddle.previous.y) / dt,
  };
}

function moveByKeyboard(position: Vec2, direction: Vec2, dt: number): Vec2 {
  // Bez dzielenia przez długość ruch po skosie byłby szybszy o 41%.
  const length = Math.hypot(direction.x, direction.y) || 1;
  const distance = (PADDLE_KEYBOARD_SPEED * dt) / length;
  return {
    x: position.x + direction.x * distance,
    y: position.y + direction.y * distance,
  };
}

function stepPuck(puck: Body, dt: number): void {
  puck.previous = { ...puck.position };
  puck.position.x += puck.velocity.x * dt;
  puck.position.y += puck.velocity.y * dt;
  bounceOffWalls(puck);
}

function bounceOffWalls(puck: Body): void {
  const { position, velocity, radius } = puck;

  // Math.abs zamiast zmiany znaku: krążek zawsze odbija się do środka
  // i nie utknie w ścianie, nawet jeśli dotyka jej przez dwa kroki.
  if (position.x < radius) {
    position.x = radius;
    velocity.x = Math.abs(velocity.x);
  } else if (position.x > FIELD.width - radius) {
    position.x = FIELD.width - radius;
    velocity.x = -Math.abs(velocity.x);
  }

  if (position.y < radius) {
    position.y = radius;
    velocity.y = Math.abs(velocity.y);
  } else if (position.y > FIELD.height - radius) {
    position.y = FIELD.height - radius;
    velocity.y = -Math.abs(velocity.y);
  }
}
