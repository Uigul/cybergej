import { describe, expect, it } from 'vitest';
import { FixedTimestep } from '../../src/core/loop';
import { createWorld, stepWorld } from '../../src/sim/world';

const idle = { target: null, direction: { x: 0, y: 0 } };

function simulateSecond(fps: number) {
  const world = createWorld();
  const timestep = new FixedTimestep((dt) => stepWorld(world, idle, dt));
  for (let i = 0; i < fps; i += 1) timestep.advance(1 / fps);
  return world;
}

describe('FixedTimestep', () => {
  it('daje ten sam wynik przy 60 i 120 Hz', () => {
    expect(simulateSecond(60)).toEqual(simulateSecond(120));
  });

  it('nie nadrabia całej przerwy po powrocie z tła', () => {
    let steps = 0;
    new FixedTimestep(() => (steps += 1)).advance(60);
    expect(steps).toBeLessThanOrEqual(12);
  });

  it('zwraca ułamek następnego kroku', () => {
    expect(new FixedTimestep(() => {}).advance(1 / 240)).toBeCloseTo(0.5);
  });
});
