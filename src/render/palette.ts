import type { PowerUpId, Side } from '../sim/types';

export const COLORS = {
  background: 0x070a1a,
  line: 0x33407a,
  puck: 0xffffff,
};

export const SIDE_COLORS: Record<Side, number> = { left: 0x29e7ff, right: 0xff3dbb };

/** Zamienia 0xRRGGBB na trzy liczby 0–1, których oczekuje shader. */
export function toRgb(color: number): [number, number, number] {
  return [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255];
}

export interface PowerUpLook {
  name: string;
  description: string;
  color: number;
  /** Ścieżka SVG w polu 24×24, wspólna dla menu i boiska. */
  icon: string;
}

export const POWER_UP_LOOKS: Record<PowerUpId, PowerUpLook> = {
  big: {
    name: 'Wielka paletka',
    description: 'Większa paletka przez 6 sekund',
    color: 0x9dff5a,
    icon: 'M3 9V3h6L7 5l4 4-2 2-4-4z M15 3h6v6l-2-2-4 4-2-2 4-4z M21 15v6h-6l2-2-4-4 2-2 4 4z M9 21H3v-6l2 2 4-4 2 2-4 4z',
  },
  turbo: {
    name: 'Turbo',
    description: 'Następne uderzenie jest dużo szybsze',
    color: 0xffb02e,
    icon: 'M14 2L4 14h7l-1 8 10-12h-7z',
  },
  shield: {
    name: 'Tarcza',
    description: 'Zatrzymuje jeden strzał do Twojej bramki',
    color: 0xa99bff,
    icon: 'M12 2L4 5v6c0 5 3.4 9 8 11c4.6-2 8-6 8-11V5z',
  },
};
