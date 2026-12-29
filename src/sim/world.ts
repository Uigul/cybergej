import { FIELD } from '../core/viewport';
import {
  DEADLOCK_SECONDS,
  PADDLE_KEYBOARD_SPEED,
  PADDLE_MAX_SPEED,
  PADDLE_RADIUS,
  PICKUP_DELAY,
  PICKUP_RADIUS,
  PUCK_GLIDE,
  PUCK_MAX_SPEED,
  PUCK_RADIUS,
} from './config';
import { collideWithField, collideWithPaddle, goalConcededBy, limitSpeed, resolveCorner, type Impact } from './physics';
import { applyHitEffects, findGuard, grant, POWER_UP_IDS, revoke, tickEffects } from './powerups';
import {
  opponentOf,
  SIDES,
  type Body,
  type Inputs,
  type Player,
  type PlayerInput,
  type Side,
  type SimEventSink,
  type World,
} from './types';
import { clamp, lerp, moveTowards, type Vec2 } from './vec2';

/** Słabsze dotknięcia pomijamy, żeby leżący krążek nie sypał iskrami. */
const MIN_REPORTED_SPEED = 90;

/** Czas wygładzania prędkości paletki. Dotyk przychodzi skokami, rzadziej niż kroki symulacji. */
const PADDLE_VELOCITY_SMOOTHING = 0.02;

function createBody(position: Vec2, radius: number): Body {
  return { position, previous: { ...position }, velocity: { x: 0, y: 0 }, radius };
}

function createPlayer(side: Side): Player {
  const x = side === 'left' ? 250 : FIELD.width - 250;
  return {
    side,
    paddle: createBody({ x, y: FIELD.height / 2 }, PADDLE_RADIUS),
    score: 0,
    effects: new Map(),
  };
}

export function createWorld(random: () => number = Math.random): World {
  return {
    players: { left: createPlayer('left'), right: createPlayer('right') },
    puck: createBody({ x: FIELD.width / 2, y: FIELD.height / 2 }, PUCK_RADIUS),
    puckInPlay: true,
    puckSpeedLimit: PUCK_MAX_SPEED,
    lastTouch: null,
    pickup: null,
    nextPickupIn: PICKUP_DELAY.min,
    deadlockFor: 0,
    random,
  };
}

/** Kładzie nieruchomy krążek po stronie, która straciła gola, albo na środku. */
export function servePuck(world: World, side: Side | 'center'): void {
  const x = FIELD.width / 2 + { left: -200, center: 0, right: 200 }[side];
  world.puck = createBody({ x, y: FIELD.height / 2 }, PUCK_RADIUS);
  world.puckInPlay = true;
  world.puckSpeedLimit = PUCK_MAX_SPEED;
  world.lastTouch = null;
  world.deadlockFor = 0;
}

/** Zatrzymuje interpolację, gdy świat stoi. Bez tego obiekty drgałyby w pauzie. */
export function settleWorld(world: World): void {
  for (const body of [world.puck, world.players.left.paddle, world.players.right.paddle]) {
    body.previous = { ...body.position };
  }
}

/** Sam ruch paletek, używany też podczas odliczania i po golu. */
export function stepPaddles(world: World, inputs: Inputs, dt: number): void {
  world.puck.previous = { ...world.puck.position };
  for (const side of SIDES) {
    movePaddle(world.players[side], inputs[side], dt);
    trackPaddleVelocity(world.players[side].paddle, dt);
  }
}

/** Pełny krok gry: paletki, krążek, moce i gole. */
export function stepWorld(world: World, inputs: Inputs, dt: number, events: SimEventSink): void {
  for (const side of SIDES) {
    tickEffects(world.players[side], dt);
    movePaddle(world.players[side], inputs[side], dt);
  }
  if (world.puckInPlay) {
    stepPuck(world, dt, events);
    stepPickup(world, dt, events);
  }
  for (const side of SIDES) {
    if (world.puckInPlay) yieldToPuck(world.players[side], world.puck);
    trackPaddleVelocity(world.players[side].paddle, dt);
  }
  if (world.puckInPlay) breakDeadlock(world, dt, events);
}

/** Dwie paletki mogą zakleszczyć krążek przy bandzie. Wtedy wznawiamy grę ze środka. */
function breakDeadlock(world: World, dt: number, events: SimEventSink): void {
  const { puck, players } = world;
  const isSqueezed = SIDES.every((side) => {
    const { position, radius } = players[side].paddle;
    const distance = Math.hypot(position.x - puck.position.x, position.y - puck.position.y);
    return distance < radius + puck.radius + 12;
  });
  world.deadlockFor = isSqueezed ? world.deadlockFor + dt : 0;
  if (world.deadlockFor < DEADLOCK_SECONDS) return;
  servePuck(world, 'center');
  events.emit('deadlock', { point: { ...world.puck.position } });
}

function movePaddle(player: Player, input: PlayerInput, dt: number): void {
  const { paddle } = player;
  paddle.previous = { ...paddle.position };
  // Najpierw przycinamy cel. Przycięcie samego ruchu spowalniałoby paletkę, gdy palec jest poza połową.
  paddle.position = input.target
    ? moveTowards(paddle.position, clampToHalf(player, input.target), PADDLE_MAX_SPEED * dt)
    : moveByKeyboard(paddle.position, input.direction, dt);
  keepOnOwnHalf(player);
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

function clampToHalf({ side, paddle }: Player, point: Vec2): Vec2 {
  const start = side === 'left' ? 0 : FIELD.width / 2;
  const { radius } = paddle;
  const inside = {
    x: clamp(point.x, start + radius, start + FIELD.width / 2 - radius),
    y: clamp(point.y, radius, FIELD.height - radius),
  };
  return resolveCorner(inside, radius)?.position ?? inside;
}

function keepOnOwnHalf(player: Player): void {
  player.paddle.position = clampToHalf(player, player.paddle.position);
}

function trackPaddleVelocity(paddle: Body, dt: number): void {
  const blend = 1 - Math.exp(-dt / PADDLE_VELOCITY_SMOOTHING);
  const { position, previous, velocity } = paddle;
  velocity.x += ((position.x - previous.x) / dt - velocity.x) * blend;
  velocity.y += ((position.y - previous.y) / dt - velocity.y) * blend;
}

/** Krążek przyciśnięty do bandy zatrzymuje paletkę, zamiast w nią wejść. */
function yieldToPuck(player: Player, puck: Body): void {
  const { paddle } = player;
  const dx = paddle.position.x - puck.position.x;
  const dy = paddle.position.y - puck.position.y;
  const distance = Math.hypot(dx, dy);
  const minDistance = paddle.radius + puck.radius;
  if (distance === 0 || distance >= minDistance) return;
  paddle.position.x = puck.position.x + (dx / distance) * minDistance;
  paddle.position.y = puck.position.y + (dy / distance) * minDistance;
  keepOnOwnHalf(player);
}

function stepPuck(world: World, dt: number, events: SimEventSink): void {
  const { puck } = world;
  puck.previous = { ...puck.position };

  const glide = PUCK_GLIDE ** dt; // potęga daje ten sam wynik przy każdym dt
  puck.velocity.x *= glide;
  puck.velocity.y *= glide;

  // Dzielimy ruch na kawałki krótsze niż promień, żeby nic przez siebie nie przeleciało.
  const travel = (world.puckSpeedLimit + PADDLE_MAX_SPEED) * dt;
  const parts = Math.ceil(travel / (puck.radius / 2));

  for (let part = 1; part <= parts; part += 1) {
    puck.position.x += (puck.velocity.x * dt) / parts;
    puck.position.y += (puck.velocity.y * dt) / parts;

    for (const side of SIDES) hitWithPaddle(world, world.players[side], part / parts, events);
    for (const impact of collideWithField(puck, (side) => findGuard(world.players[side]) !== undefined)) {
      reportWall(world, impact, events);
    }

    const conceded = goalConcededBy(puck);
    if (conceded) {
      const scorer = opponentOf(conceded);
      world.players[scorer].score += 1;
      world.puckInPlay = false;
      events.emit('goal', { scorer, point: { ...puck.position } });
      return;
    }
  }
}

function hitWithPaddle(world: World, player: Player, progress: number, events: SimEventSink): void {
  const { puck } = world;
  const { paddle, side } = player;
  const impact = collideWithPaddle(puck, paddle, lerp(paddle.previous, paddle.position, progress));
  if (!impact) return;

  world.lastTouch = side;
  if (impact.speed < MIN_REPORTED_SPEED) {
    limitSpeed(puck, world.puckSpeedLimit);
    return;
  }
  world.puckSpeedLimit = PUCK_MAX_SPEED;
  const turbo = applyHitEffects(world, player);
  limitSpeed(puck, world.puckSpeedLimit);
  events.emit('hit', { side, point: impact.point, speed: impact.speed, turbo });
}

function reportWall(world: World, impact: Impact, events: SimEventSink): void {
  if (impact.shield && impact.speed > 0) {
    const player = world.players[impact.shield];
    const guard = findGuard(player);
    if (guard) revoke(player, guard);
    events.emit('block', { side: impact.shield, point: impact.point });
  } else if (impact.speed >= MIN_REPORTED_SPEED) {
    events.emit('wall', { point: impact.point, speed: impact.speed });
  }
}

function stepPickup(world: World, dt: number, events: SimEventSink): void {
  const { pickup, puck, lastTouch, random } = world;
  if (!pickup) {
    world.nextPickupIn -= dt;
    if (world.nextPickupIn > 0) return;
    const id = POWER_UP_IDS[Math.floor(random() * POWER_UP_IDS.length)] ?? 'big';
    world.pickup = { id, position: { x: FIELD.width / 2, y: 180 + random() * (FIELD.height - 360) } };
    events.emit('spawn', { pickup: world.pickup });
    return;
  }

  // Moc dostaje ten, kto ostatni dotknął krążka. Po wznowieniu gry nikt jeszcze nie dotknął.
  if (!lastTouch) return;
  const { position, id } = pickup;
  const distance = Math.hypot(puck.position.x - position.x, puck.position.y - position.y);
  if (distance > puck.radius + PICKUP_RADIUS) return;

  grant(world.players[lastTouch], id);
  world.pickup = null;
  world.nextPickupIn = PICKUP_DELAY.min + random() * (PICKUP_DELAY.max - PICKUP_DELAY.min);
  events.emit('pickup', { side: lastTouch, id, point: { ...position } });
}
