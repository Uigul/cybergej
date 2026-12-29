import { Container, type Sprite } from 'pixi.js';
import { ObjectPool } from '../../core/pool';
import type { Vec2 } from '../../sim/vec2';
import { createGlow } from './glow';

interface Particle {
  sprite: Sprite;
  velocity: Vec2;
  age: number;
  life: number;
  size: number;
}

const MAX_PARTICLES = 260;

export class Particles {
  readonly view = new Container();
  private active: Particle[] = [];
  private readonly pool = new ObjectPool<Particle>(() => {
    const sprite = createGlow(0xffffff, 10);
    this.view.addChild(sprite);
    return { sprite, velocity: { x: 0, y: 0 }, age: 0, life: 1, size: 1 };
  }, MAX_PARTICLES);

  burst(point: Vec2, color: number, count: number, speed: number): void {
    for (let i = 0; i < count; i += 1) {
      const particle = this.pool.acquire();
      if (!particle) return;
      const angle = Math.random() * Math.PI * 2;
      const pace = speed * (0.25 + Math.random() * 0.75);
      particle.velocity = { x: Math.cos(angle) * pace, y: Math.sin(angle) * pace };
      particle.age = 0;
      particle.life = 0.3 + Math.random() * 0.5;
      particle.size = 14 + Math.random() * 22;
      particle.sprite.position.copyFrom(point);
      particle.sprite.tint = Math.random() < 0.3 ? 0xffffff : color;
      particle.sprite.visible = true;
      this.active.push(particle);
    }
  }

  update(seconds: number): void {
    const drag = Math.exp(-seconds * 3);
    this.active = this.active.filter((particle) => {
      particle.age += seconds;
      const left = 1 - particle.age / particle.life;
      if (left <= 0) {
        particle.sprite.visible = false;
        this.pool.release(particle);
        return false;
      }
      particle.velocity.x *= drag;
      particle.velocity.y *= drag;
      particle.sprite.x += particle.velocity.x * seconds;
      particle.sprite.y += particle.velocity.y * seconds;
      particle.sprite.alpha = left;
      particle.sprite.setSize(particle.size * (0.4 + 0.6 * left));
      return true;
    });
  }
}
