import { Sprite, Texture } from 'pixi.js';

let texture: Texture | undefined;

/** Miękka plama światła. Jedna wspólna tekstura jest dużo tańsza niż filtr rozmycia. */
function glowTexture(): Texture {
  if (texture) return texture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Przeglądarka nie obsługuje Canvas 2D');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.3, 'rgba(255,255,255,0.45)');
  gradient.addColorStop(0.65, 'rgba(255,255,255,0.1)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  texture = Texture.from(canvas);
  return texture;
}

export function createGlow(color: number, diameter: number, alpha = 1): Sprite {
  const sprite = new Sprite(glowTexture());
  sprite.anchor.set(0.5);
  sprite.setSize(diameter);
  sprite.tint = color;
  sprite.alpha = alpha;
  sprite.blendMode = 'add';
  return sprite;
}
