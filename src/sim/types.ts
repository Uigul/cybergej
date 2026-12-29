import type { Emitter } from '../core/events';
import type { Vec2 } from './vec2';

export type Side = 'left' | 'right';
export const SIDES: readonly Side[] = ['left', 'right'];

export function opponentOf(side: Side): Side {
  return side === 'left' ? 'right' : 'left';
}

export interface Body {
  position: Vec2;
  /** Położenie sprzed ostatniego kroku. Renderer rysuje płynnie pomiędzy nimi. */
  previous: Vec2;
  velocity: Vec2;
  radius: number;
}

export interface PlayerInput {
  /** Miejsce palca na boisku albo null, gdy gracz nie dotyka ekranu. */
  target: Vec2 | null;
  /** Kierunek z klawiatury, każda oś od -1 do 1. */
  direction: Vec2;
}

export type Inputs = Record<Side, PlayerInput>;

export type PowerUpId = 'big' | 'turbo' | 'shield';

export interface Player {
  side: Side;
  paddle: Body;
  score: number;
  /** Aktywne moce i pozostały czas. Infinity oznacza „do zużycia”. */
  effects: Map<PowerUpId, number>;
}

export interface Pickup {
  id: PowerUpId;
  position: Vec2;
}

export interface World {
  players: Record<Side, Player>;
  puck: Body;
  puckInPlay: boolean;
  puckSpeedLimit: number;
  lastTouch: Side | null;
  pickup: Pickup | null;
  nextPickupIn: number;
  /** Od ilu sekund obie paletki naraz dociskają krążek. */
  deadlockFor: number;
  /** Wstrzykiwane, żeby testy były powtarzalne. */
  random: () => number;
}

export interface SimEvents {
  hit: { side: Side; point: Vec2; speed: number; turbo: boolean };
  wall: { point: Vec2; speed: number };
  block: { side: Side; point: Vec2 };
  goal: { scorer: Side; point: Vec2 };
  deadlock: { point: Vec2 };
  spawn: { pickup: Pickup };
  pickup: { side: Side; id: PowerUpId; point: Vec2 };
}

/** Symulacja może tylko ogłaszać zdarzenia, nie nasłuchiwać. */
export type SimEventSink = Pick<Emitter<SimEvents>, 'emit'>;
