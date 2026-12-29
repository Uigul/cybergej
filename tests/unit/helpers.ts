import { Emitter } from '../../src/core/events';
import { STEP_SECONDS } from '../../src/core/loop';
import type { Inputs, PlayerInput, SimEvents, World } from '../../src/sim/types';
import { createWorld, stepWorld } from '../../src/sim/world';

const still: PlayerInput = { target: null, direction: { x: 0, y: 0 } };
export const idle: Inputs = { left: still, right: still };

export function inputs(changes: { left?: Partial<PlayerInput>; right?: Partial<PlayerInput> }): Inputs {
  return { left: { ...still, ...changes.left }, right: { ...still, ...changes.right } };
}

/** Świat z krążkiem w ruchu, bez losowości i bez mocy na boisku. */
export function worldWithPuck(x: number, y: number, vx = 0, vy = 0): World {
  const world = createWorld(() => 0.5);
  world.nextPickupIn = Infinity;
  world.puck.position = { x, y };
  world.puck.velocity = { x: vx, y: vy };
  return world;
}

/** Usuwa paletki z drogi krążka. */
export function parkPaddles(world: World): void {
  world.players.left.paddle.position = { x: 100, y: 900 };
  world.players.right.paddle.position = { x: 1500, y: 900 };
}

export function run(world: World, seconds: number, input = idle, events = new Emitter<SimEvents>()): void {
  const steps = Math.round(seconds / STEP_SECONDS);
  for (let i = 0; i < steps; i += 1) stepWorld(world, input, STEP_SECONDS, events);
}
