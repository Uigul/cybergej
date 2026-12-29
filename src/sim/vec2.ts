export interface Vec2 {
  x: number;
  y: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Punkt pomiędzy a i b: t = 0 daje a, t = 1 daje b. */
export function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** Przesuwa punkt w stronę celu, ale najwyżej o maxDistance. */
export function moveTowards(from: Vec2, to: Vec2, maxDistance: number): Vec2 {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  if (distance <= maxDistance) return { ...to };
  return lerp(from, to, maxDistance / distance);
}
