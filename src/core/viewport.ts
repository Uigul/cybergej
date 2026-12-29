/** Logiczny rozmiar boiska. Cała gra liczy w tych jednostkach, nie w pikselach. */
export const FIELD = { width: 1600, height: 1000 } as const;

export interface Viewport {
  /** Ile pikseli ekranu przypada na jedną jednostkę boiska. */
  scale: number;
  /** Położenie lewego górnego rogu boiska na ekranie. */
  offsetX: number;
  offsetY: number;
}

/** Mieści całe boisko na ekranie, zachowuje proporcje i je wyśrodkowuje. */
export function fitField(screenWidth: number, screenHeight: number): Viewport {
  const scale = Math.min(screenWidth / FIELD.width, screenHeight / FIELD.height);
  return {
    scale,
    offsetX: (screenWidth - FIELD.width * scale) / 2,
    offsetY: (screenHeight - FIELD.height * scale) / 2,
  };
}

/** Zamienia punkt na ekranie (np. dotyk) na punkt boiska. */
export function screenToField(view: Viewport, x: number, y: number): { x: number; y: number } {
  return {
    x: (x - view.offsetX) / view.scale,
    y: (y - view.offsetY) / view.scale,
  };
}
