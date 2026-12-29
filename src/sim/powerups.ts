import {
  PADDLE_BIG_RADIUS,
  PADDLE_RADIUS,
  PUCK_TURBO_SPEED,
} from './config';
import type { Player, PowerUpId, World } from './types';

/**
 * Wspólny kształt każdej mocy (wzorzec Strategy). Świat wywołuje te funkcje
 * i nie zna konkretnych mocy, więc nową dodaje się tylko w tym pliku.
 */
interface PowerUp {
  /** Czas działania. Bez niego moc czeka na zużycie. */
  seconds?: number;
  onStart?: (player: Player) => void;
  onEnd?: (player: Player) => void;
  /** Po uderzeniu krążka przez właściciela. true = moc zużyta. */
  onHit?: (world: World) => boolean;
  /** Czy zamyka bramkę właściciela na jeden strzał. */
  guardsGoal?: boolean;
}

export const POWER_UPS: Record<PowerUpId, PowerUp> = {
  big: {
    seconds: 6,
    onStart: (player) => (player.paddle.radius = PADDLE_BIG_RADIUS),
    onEnd: (player) => (player.paddle.radius = PADDLE_RADIUS),
  },
  turbo: {
    onHit: (world) => {
      const { velocity } = world.puck;
      const speed = Math.hypot(velocity.x, velocity.y);
      if (speed === 0) return false;
      const boost = PUCK_TURBO_SPEED / speed;
      velocity.x *= boost;
      velocity.y *= boost;
      world.puckSpeedLimit = PUCK_TURBO_SPEED;
      return true;
    },
  },
  shield: { guardsGoal: true },
};

export const POWER_UP_IDS = Object.keys(POWER_UPS) as PowerUpId[];

export function grant(player: Player, id: PowerUpId): void {
  player.effects.set(id, POWER_UPS[id].seconds ?? Infinity);
  POWER_UPS[id].onStart?.(player);
}

export function revoke(player: Player, id: PowerUpId): void {
  if (player.effects.delete(id)) POWER_UPS[id].onEnd?.(player);
}

export function tickEffects(player: Player, dt: number): void {
  for (const [id, left] of player.effects) {
    if (left <= dt) revoke(player, id);
    else player.effects.set(id, left - dt);
  }
}

/** Uruchamia moce działające przy uderzeniu. Zwraca true, gdy któraś się zużyła. */
export function applyHitEffects(world: World, player: Player): boolean {
  let used = false;
  for (const id of player.effects.keys()) {
    if (POWER_UPS[id].onHit?.(world)) {
      revoke(player, id);
      used = true;
    }
  }
  return used;
}

export function findGuard(player: Player): PowerUpId | undefined {
  return [...player.effects.keys()].find((id) => POWER_UPS[id].guardsGoal);
}
