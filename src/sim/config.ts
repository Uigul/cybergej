// Długości w jednostkach boiska (1600×1000), czas w sekundach.
export const GOALS_TO_WIN = 7;

export const GOAL_HALF_HEIGHT = 170;
/** Zaokrąglone rogi, jak na prawdziwym stole: krążek nie ma gdzie ugrzęznąć. */
export const CORNER_RADIUS = 200;

export const PUCK_RADIUS = 38;
export const PUCK_MAX_SPEED = 2400;
export const PUCK_TURBO_SPEED = 3800;
/** Jaka część prędkości krążka zostaje po sekundzie ślizgu. */
export const PUCK_GLIDE = 0.8;

export const PADDLE_RADIUS = 68;
export const PADDLE_BIG_RADIUS = 104;
export const PADDLE_MAX_SPEED = 4000;
export const PADDLE_KEYBOARD_SPEED = 1500;

/** Po tylu sekundach krążek ściśnięty przez obu graczy wraca na środek. */
export const DEADLOCK_SECONDS = 1;

export const WALL_BOUNCE = 0.9;
export const PADDLE_BOUNCE = 0.8;

export const PICKUP_RADIUS = 48;
export const PICKUP_DELAY = { min: 5, max: 9 };
