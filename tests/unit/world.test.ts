import { describe, expect, it } from 'vitest';
import { STEP_SECONDS } from '../../src/core/loop';
import { FIELD } from '../../src/core/viewport';
import { createWorld, PADDLE_MAX_SPEED, stepWorld, type PlayerInput } from '../../src/sim/world';

const idle: PlayerInput = { target: null, direction: { x: 0, y: 0 } };

function run(input: PlayerInput, seconds: number) {
  const world = createWorld();
  for (let i = 0; i < seconds / STEP_SECONDS; i += 1) stepWorld(world, input, STEP_SECONDS);
  return world;
}

describe('krążek', () => {
  it('odbija się od lewej ściany do środka boiska', () => {
    const world = createWorld();
    world.puck.position = { x: 40, y: 500 };
    world.puck.velocity = { x: -600, y: 0 };
    stepWorld(world, idle, STEP_SECONDS);
    expect(world.puck.position.x).toBe(world.puck.radius);
    expect(world.puck.velocity.x).toBe(600);
  });

  it('nigdy nie opuszcza boiska', () => {
    const world = createWorld();
    const { puck } = world;
    puck.velocity = { x: 3000, y: -2700 };
    for (let i = 0; i < 1200; i += 1) {
      stepWorld(world, idle, STEP_SECONDS);
      expect(puck.position.x).toBeGreaterThanOrEqual(puck.radius);
      expect(puck.position.x).toBeLessThanOrEqual(FIELD.width - puck.radius);
      expect(puck.position.y).toBeGreaterThanOrEqual(puck.radius);
      expect(puck.position.y).toBeLessThanOrEqual(FIELD.height - puck.radius);
    }
  });

  it.todo('zwalnia dzięki tarciu (Twoje zadanie z etapu 1)');
});

describe('paletka', () => {
  it('dogania palec', () => {
    const target = { x: 500, y: 300 };
    expect(run({ ...idle, target }, 1).paddle.position).toEqual(target);
  });

  it('nie teleportuje się', () => {
    const world = createWorld();
    stepWorld(world, { ...idle, target: { x: 700, y: 900 } }, STEP_SECONDS);
    const { x, y } = world.paddle.velocity;
    expect(Math.hypot(x, y)).toBeCloseTo(PADDLE_MAX_SPEED);
  });

  it('nie przekracza połowy boiska', () => {
    const { paddle } = run({ ...idle, target: { x: 1500, y: 500 } }, 1);
    expect(paddle.position.x).toBe(FIELD.width / 2 - paddle.radius);
  });

  it('po skosie porusza się tak samo szybko jak na wprost', () => {
    const straight = run({ target: null, direction: { x: 1, y: 0 } }, 0.1).paddle.velocity;
    const diagonal = run({ target: null, direction: { x: 1, y: 1 } }, 0.1).paddle.velocity;
    expect(Math.hypot(diagonal.x, diagonal.y)).toBeCloseTo(Math.hypot(straight.x, straight.y));
  });
});
