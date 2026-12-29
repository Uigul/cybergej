import { describe, expect, it, vi } from 'vitest';
import { Emitter } from '../../src/core/events';
import { STEP_SECONDS } from '../../src/core/loop';
import { FIELD } from '../../src/core/viewport';
import {
  PADDLE_BIG_RADIUS,
  PADDLE_MAX_SPEED,
  PADDLE_RADIUS,
  PUCK_GLIDE,
  PUCK_MAX_SPEED,
  PUCK_TURBO_SPEED,
} from '../../src/sim/config';
import { grant } from '../../src/sim/powerups';
import type { SimEvents, World } from '../../src/sim/types';
import { createWorld, servePuck, stepWorld } from '../../src/sim/world';
import { idle, inputs, parkPaddles, run, worldWithPuck } from './helpers';

const speedOf = ({ puck }: World) => Math.hypot(puck.velocity.x, puck.velocity.y);

describe('krążek i bandy', () => {
  it('odbija się od bandy obok bramki', () => {
    const world = worldWithPuck(60, 200, -900, 0);
    run(world, 0.1);
    expect(world.puck.velocity.x).toBeGreaterThan(0);
    expect(world.puck.position.x).toBeGreaterThanOrEqual(world.puck.radius);
  });

  it('zwalnia o tyle samo niezależnie od długości kroku', () => {
    for (const dt of [1 / 60, 1 / 120]) {
      const world = worldWithPuck(400, 100, 300, 0);
      for (let i = 0; i < Math.round(1 / dt); i += 1) stepWorld(world, idle, dt, new Emitter());
      expect(speedOf(world)).toBeCloseTo(300 * PUCK_GLIDE);
    }
  });

  it('wychodzi z rogu po zwykłym pchnięciu paletką', () => {
    const world = worldWithPuck(85, 85);
    world.players.left.paddle.position = { x: 68, y: 300 };
    run(world, 0.6, inputs({ left: { target: { x: 68, y: 170 } } }));
    expect(world.puck.position.x).toBeGreaterThan(200);
  });

  it('odbija się od słupka', () => {
    const world = worldWithPuck(100, 320, -900, 0);
    run(world, 0.2);
    expect(world.players.right.score).toBe(0);
    expect(world.puck.velocity.x).toBeGreaterThan(0);
  });

  it('nigdy nie znika poza boiskiem, nawet w chaosie', () => {
    let seed = 1;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const world = createWorld(random);
    const events = new Emitter<SimEvents>();
    for (let i = 0; i < 60_000; i += 1) {
      const target = (left: boolean) => ({
        x: (left ? 0 : 800) + random() * 800,
        y: random() * 1000,
      });
      const input = i % 10 === 0 ? inputs({ left: { target: target(true) }, right: { target: target(false) } }) : idle;
      stepWorld(world, input, STEP_SECONDS, events);
      if (!world.puckInPlay) servePuck(world, random() < 0.5 ? 'left' : 'right');
      const { x, y } = world.puck.position;
      if (!(y >= 38 && y <= 962 && x >= -40 && x <= FIELD.width + 40)) {
        expect.fail(`krok ${i}: krążek w ${x}, ${y}`);
      }
      expect(speedOf(world)).toBeLessThanOrEqual(PUCK_TURBO_SPEED + 1);
    }
  });
});

describe('gole', () => {
  it.each([
    [1, 'left'],
    [-1, 'right'],
  ] as const)('strzał w kierunku %i daje punkt stronie %s', (direction, scorer) => {
    const world = worldWithPuck(800, 500, direction * 1500, 0);
    parkPaddles(world);
    const goal = vi.fn();
    const events = new Emitter<SimEvents>();
    events.on('goal', goal);
    run(world, 1, idle, events);
    expect(goal).toHaveBeenCalledOnce();
    expect(world.players[scorer].score).toBe(1);
    expect(world.puckInPlay).toBe(false);
  });

  it('krążek dostaje strona, która straciła gola', () => {
    const world = createWorld();
    servePuck(world, 'right');
    expect(world.puck.position.x).toBeGreaterThan(FIELD.width / 2);
    expect(speedOf(world)).toBe(0);
  });
});

describe('paletki', () => {
  it('każda idzie za swoim palcem i nie przekracza połowy', () => {
    const world = worldWithPuck(800, 100);
    run(world, 1, inputs({ left: { target: { x: 1500, y: 700 } }, right: { target: { x: 1200, y: 300 } } }));
    expect(world.players.left.paddle.position).toEqual({ x: 800 - PADDLE_RADIUS, y: 700 });
    expect(world.players.right.paddle.position).toEqual({ x: 1200, y: 300 });
  });

  it('nie teleportują się', () => {
    const world = worldWithPuck(800, 100);
    run(world, STEP_SECONDS, inputs({ left: { target: { x: 700, y: 900 } } }));
    const { position, previous } = world.players.left.paddle;
    expect(Math.hypot(position.x - previous.x, position.y - previous.y)).toBeCloseTo(
      PADDLE_MAX_SPEED * STEP_SECONDS,
    );
  });

  it('zamach nadaje krążkowi prędkość', () => {
    const world = worldWithPuck(500, 500);
    run(world, 0.12, inputs({ left: { target: { x: 700, y: 500 } } }));
    expect(world.puck.velocity.x).toBeGreaterThan(1000);
    expect(world.lastTouch).toBe('left');
  });

  it('najszybszy krążek nie przelatuje przez pędzącą paletkę', () => {
    const world = worldWithPuck(700, 500, -PUCK_TURBO_SPEED, 0);
    world.puckSpeedLimit = PUCK_TURBO_SPEED;
    world.players.left.paddle.position = { x: 200, y: 500 };
    run(world, 0.1, inputs({ left: { target: { x: 700, y: 500 } } }));
    expect(world.puck.position.x).toBeGreaterThan(world.players.left.paddle.position.x);
    expect(world.players.right.score).toBe(0);
  });

  it('zakleszczony krążek wraca na środek', () => {
    const world = worldWithPuck(800, 38);
    const deadlock = vi.fn();
    const events = new Emitter<SimEvents>();
    events.on('deadlock', deadlock);
    const press = inputs({ left: { target: { x: 800, y: 60 } }, right: { target: { x: 800, y: 60 } } });
    run(world, 1.5, press, events);
    expect(deadlock).toHaveBeenCalledOnce();
    expect(world.puck.position).toEqual({ x: 800, y: 500 });
  });

  it('nie wgniata krążka w bandę', () => {
    const world = worldWithPuck(400, 38);
    run(world, 0.5, inputs({ left: { target: { x: 400, y: 0 } } }));
    const { paddle } = world.players.left;
    const { position } = world.puck;
    const distance = Math.hypot(position.x - paddle.position.x, position.y - paddle.position.y);
    expect(distance).toBeGreaterThan(PADDLE_RADIUS + 38 - 1);
    expect(speedOf(world)).toBeLessThanOrEqual(PUCK_MAX_SPEED);
  });
});

describe('moce', () => {
  it('pojawia się i trafia do gracza, który ostatni dotknął krążka', () => {
    const world = worldWithPuck(600, 500, 900, 0);
    world.nextPickupIn = 0;
    world.lastTouch = 'right';
    run(world, 0.5);
    expect(world.pickup).toBeNull();
    expect(world.players.right.effects.has('turbo')).toBe(true);
    expect(world.nextPickupIn).toBeGreaterThan(5);
  });

  it('nie trafia do nikogo, gdy nikt nie dotknął krążka', () => {
    const world = worldWithPuck(600, 500, 900, 0);
    world.nextPickupIn = 0;
    run(world, 0.5);
    expect(world.pickup).not.toBeNull();
  });

  it('wielka paletka działa 6 sekund', () => {
    const world = worldWithPuck(800, 100);
    grant(world.players.left, 'big');
    run(world, 5.9);
    expect(world.players.left.paddle.radius).toBe(PADDLE_BIG_RADIUS);
    run(world, 0.2);
    expect(world.players.left.paddle.radius).toBe(PADDLE_RADIUS);
  });

  it('turbo przyspiesza jedno uderzenie, a następne wraca do zwykłego limitu', () => {
    const world = worldWithPuck(400, 500, -500, 0);
    grant(world.players.left, 'turbo');
    run(world, 0.2);
    expect(speedOf(world)).toBeGreaterThan(PUCK_MAX_SPEED);
    expect(world.players.left.effects.has('turbo')).toBe(false);
    run(world, 0.35);
    expect(world.lastTouch).toBe('right');
    expect(speedOf(world)).toBeLessThanOrEqual(PUCK_MAX_SPEED);
  });

  it('tarcza zatrzymuje dokładnie jeden strzał', () => {
    const world = worldWithPuck(800, 500, -1500, 0);
    parkPaddles(world);
    grant(world.players.left, 'shield');
    run(world, 0.7);
    expect(world.players.right.score).toBe(0);
    expect(world.puck.velocity.x).toBeGreaterThan(0);
    world.puck.velocity = { x: -2000, y: 0 };
    run(world, 0.7);
    expect(world.players.right.score).toBe(1);
  });
});
