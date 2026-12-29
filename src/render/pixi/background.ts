import { Geometry, GlProgram, Mesh, Shader } from 'pixi.js';
import { FIELD } from '../../core/viewport';
import type { Vec2 } from '../../sim/vec2';
import { toRgb } from '../palette';
import fragment from './background.frag.glsl?raw';
import vertex from './background.vert.glsl?raw';

/** Musi zgadzać się ze stałą WAVES w shaderze. */
const WAVES = 6;
const WAVE_SECONDS = 2.5;

/** Zapas poza boiskiem, który wypełnia marginesy na ekranach innych niż 16:10. */
const MARGIN = 2000;

export class Background {
  readonly view: Mesh<Geometry, Shader>;
  private readonly uniforms = {
    uTime: { value: 0, type: 'f32' as const },
    uPuck: { value: new Float32Array(4), type: 'vec4<f32>' as const },
    uPuckColor: { value: new Float32Array([1, 1, 1, 1]), type: 'vec4<f32>' as const },
    uWaves: { value: new Float32Array(WAVES * 4), type: 'vec4<f32>' as const, size: WAVES },
    uWaveColors: { value: new Float32Array(WAVES * 4), type: 'vec4<f32>' as const, size: WAVES },
  };
  private readonly live: {
    uTime: number;
    uPuck: Float32Array;
    uPuckColor: Float32Array;
    uWaves: Float32Array;
    uWaveColors: Float32Array;
  };
  private nextWave = 0;

  constructor() {
    const left = -MARGIN;
    const top = -MARGIN;
    const right = FIELD.width + MARGIN;
    const bottom = FIELD.height + MARGIN;
    const geometry = new Geometry({
      attributes: { aPosition: [left, top, right, top, right, bottom, left, bottom] },
      indexBuffer: [0, 1, 2, 0, 2, 3],
    });
    const shader = new Shader({
      glProgram: GlProgram.from({ vertex, fragment, name: 'background' }),
      resources: { background: this.uniforms },
    });
    this.live = shader.resources.background.uniforms;
    this.view = new Mesh({ geometry, shader });
  }

  addWave(point: Vec2, color: number, strength: number): void {
    const offset = this.nextWave * 4;
    this.live.uWaves.set([point.x, point.y, 0, strength], offset);
    this.live.uWaveColors.set([...toRgb(color), 1], offset);
    this.nextWave = (this.nextWave + 1) % WAVES;
  }

  update(seconds: number, puck: Vec2 | null, puckColor: number): void {
    const { live } = this;
    live.uTime += seconds;
    if (puck) live.uPuck.set([puck.x, puck.y]);
    live.uPuck[2] = puck ? 1 : 0;
    live.uPuckColor.set(toRgb(puckColor));

    for (let i = 0; i < WAVES * 4; i += 4) {
      const age = (live.uWaves[i + 2] ?? 0) + seconds;
      live.uWaves[i + 2] = age;
      if (age > WAVE_SECONDS) live.uWaves[i + 3] = 0;
    }
  }
}
