import { Emitter } from '../core/events';
import { GOALS_TO_WIN } from '../sim/config';
import { opponentOf, type Inputs, type Side, type SimEvents, type World } from '../sim/types';
import { createWorld, servePuck, settleWorld, stepPaddles, stepWorld } from '../sim/world';

export type PhaseName = 'menu' | 'countdown' | 'playing' | 'goal' | 'paused' | 'finished';

export interface GameEvents extends SimEvents {
  phase: { from: PhaseName; to: PhaseName };
  countdown: { value: number };
}

/** Zachowanie gry w jednym stanie (wzorzec State). */
interface Phase {
  /** Dokąd wolno przejść z tego stanu. */
  next: readonly PhaseName[];
  enter?: () => void;
  update?: (inputs: Inputs, dt: number) => void;
}

const COUNTDOWN_SECONDS = 3;
const GOAL_SECONDS = 1.6;

export class Game {
  readonly events = new Emitter<GameEvents>();
  world: World = createWorld();
  phase: PhaseName = 'menu';

  private timer = 0;
  private lastScorer: Side = 'left';

  private readonly phases: Record<PhaseName, Phase> = {
    menu: { next: ['countdown'] },
    countdown: {
      next: ['playing', 'paused'],
      enter: () => {
        this.timer = COUNTDOWN_SECONDS;
        this.events.emit('countdown', { value: COUNTDOWN_SECONDS });
      },
      update: (inputs, dt) => {
        stepPaddles(this.world, inputs, dt);
        const before = Math.ceil(this.timer);
        this.timer -= dt;
        const now = Math.ceil(this.timer);
        if (this.timer <= 0) this.enter('playing');
        else if (now < before) this.events.emit('countdown', { value: now });
      },
    },
    playing: {
      next: ['goal', 'paused'],
      update: (inputs, dt) => stepWorld(this.world, inputs, dt, this.events),
    },
    goal: {
      next: ['playing', 'finished', 'paused'],
      enter: () => (this.timer = GOAL_SECONDS),
      update: (inputs, dt) => {
        stepPaddles(this.world, inputs, dt);
        this.timer -= dt;
        if (this.timer <= 0) this.finishGoal();
      },
    },
    paused: { next: ['countdown', 'menu', 'finished'] },
    finished: { next: ['countdown', 'menu'] },
  };

  constructor() {
    this.events.on('goal', ({ scorer }) => {
      this.lastScorer = scorer;
      this.enter('goal');
    });
  }

  get winner(): Side | null {
    return this.world.players[this.lastScorer].score >= GOALS_TO_WIN ? this.lastScorer : null;
  }

  update(inputs: Inputs, dt: number): void {
    const { update } = this.phases[this.phase];
    if (update) update(inputs, dt);
    else settleWorld(this.world);
  }

  /** Nowy mecz z menu, z pauzy albo jako rewanż. */
  start(): void {
    if (!this.phases[this.phase].next.includes('countdown')) return;
    this.world = createWorld();
    this.enter('countdown');
  }

  pause(): void {
    if (this.phases[this.phase].next.includes('paused')) this.enter('paused');
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    // Pauza mogła przerwać świętowanie gola: wtedy krążka nie ma jeszcze na boisku.
    if (!this.world.puckInPlay) {
      if (this.winner) {
        this.enter('finished');
        return;
      }
      servePuck(this.world, opponentOf(this.lastScorer));
    }
    this.enter('countdown');
  }

  quit(): void {
    if (!this.phases[this.phase].next.includes('menu')) return;
    this.world = createWorld();
    this.enter('menu');
  }

  private finishGoal(): void {
    if (this.winner) {
      this.enter('finished');
      return;
    }
    servePuck(this.world, opponentOf(this.lastScorer));
    this.enter('playing');
  }

  private enter(to: PhaseName): void {
    const from = this.phase;
    if (!this.phases[from].next.includes(to)) {
      throw new Error(`Niedozwolone przejście: ${from} → ${to}`);
    }
    this.phase = to;
    this.phases[to].enter?.();
    this.events.emit('phase', { from, to });
  }
}
