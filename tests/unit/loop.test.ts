import { describe, expect, it } from 'vitest';
import { Emitter } from '../../src/core/events';
import { FixedTimestep } from '../../src/core/loop';
import { ObjectPool } from '../../src/core/pool';
import { QualityGovernor } from '../../src/core/quality';
import type { SimEvents } from '../../src/sim/types';
import { stepWorld } from '../../src/sim/world';
import { idle, worldWithPuck } from './helpers';

function simulateSecond(fps: number) {
  const world = worldWithPuck(800, 500, 1500, 1100);
  const events = new Emitter<SimEvents>();
  const timestep = new FixedTimestep((dt) => stepWorld(world, idle, dt, events));
  for (let i = 0; i < fps; i += 1) timestep.advance(1 / fps);
  return world.puck;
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

describe('Emitter', () => {
  it('powiadamia do czasu wypisania', () => {
    const emitter = new Emitter<{ ping: number }>();
    const seen: number[] = [];
    const off = emitter.on('ping', (value) => seen.push(value));
    emitter.emit('ping', 1);
    off();
    emitter.emit('ping', 2);
    expect(seen).toEqual([1]);
  });
});

describe('ObjectPool', () => {
  it('oddaje zwolniony obiekt i pilnuje limitu', () => {
    const pool = new ObjectPool(() => ({}), 1);
    const first = pool.acquire();
    expect(pool.acquire()).toBeUndefined();
    if (first) pool.release(first);
    expect(pool.acquire()).toBe(first);
  });
});

describe('QualityGovernor', () => {
  const sample = (governor: QualityGovernor, fps: number, seconds: number) => {
    const changes: number[] = [];
    for (let i = 0; i < fps * seconds; i += 1) {
      const change = governor.sample(1 / fps);
      if (change !== null) changes.push(change);
    }
    return changes;
  };

  it('nie zmienia nic przy 60 FPS', () => {
    expect(sample(new QualityGovernor(), 60, 20)).toEqual([]);
  });

  it('przy 30 FPS schodzi stopniowo i zatrzymuje się na 0,5', () => {
    expect(sample(new QualityGovernor(), 30, 30)).toEqual([0.8, 0.65, 0.5]);
  });

  it('ignoruje pojedyncze zacięcie', () => {
    const governor = new QualityGovernor();
    sample(governor, 60, 3);
    expect(governor.sample(5)).toBeNull();
    expect(sample(governor, 60, 6)).toEqual([]);
  });
});
