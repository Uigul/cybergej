import { describe, expect, it } from 'vitest';
import { STEP_SECONDS } from '../../src/core/loop';
import { Game } from '../../src/game/game';
import { GOALS_TO_WIN } from '../../src/sim/config';
import { idle, parkPaddles } from './helpers';

function advance(game: Game, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / STEP_SECONDS); i += 1) game.update(idle, STEP_SECONDS);
}

function startedGame(): Game {
  const game = new Game();
  game.start();
  advance(game, 3.1);
  return game;
}

function scoreForLeft(game: Game): void {
  parkPaddles(game.world);
  game.world.puck.position = { x: 1500, y: 500 };
  game.world.puck.velocity = { x: 2000, y: 0 };
  advance(game, 0.2);
}

describe('Game', () => {
  it('odlicza 3, 2, 1 i zaczyna mecz', () => {
    const game = new Game();
    const values: number[] = [];
    game.events.on('countdown', ({ value }) => values.push(value));
    game.start();
    advance(game, 2.9);
    expect(game.phase).toBe('countdown');
    advance(game, 0.2);
    expect(game.phase).toBe('playing');
    expect(values).toEqual([3, 2, 1]);
  });

  it('kończy mecz po 7 golach i pozwala na rewanż', () => {
    const game = startedGame();
    for (let goal = 1; goal <= GOALS_TO_WIN; goal += 1) {
      scoreForLeft(game);
      expect(game.world.players.left.score).toBe(goal);
      expect(game.phase).toBe('goal');
      advance(game, 1.7);
    }
    expect(game.phase).toBe('finished');
    expect(game.winner).toBe('left');
    game.start();
    expect(game.phase).toBe('countdown');
    expect(game.world.players.left.score).toBe(0);
  });

  it('pauza zatrzymuje świat, a wznowienie zachowuje ruch krążka', () => {
    const game = startedGame();
    game.world.puck.velocity = { x: 100, y: 50 };
    game.pause();
    const before = structuredClone(game.world.puck.position);
    advance(game, 1);
    expect(game.world.puck.position).toEqual(before);
    game.resume();
    advance(game, 2.9);
    expect(game.world.puck.position).toEqual(before);
    advance(game, 0.5);
    expect(game.world.puck.position.x).toBeGreaterThan(before.x);
  });

  it('pauza tuż po golu nie gubi krążka', () => {
    const game = startedGame();
    scoreForLeft(game);
    game.pause();
    game.resume();
    expect(game.world.puckInPlay).toBe(true);
    expect(game.world.puck.position.x).toBeGreaterThan(800);
  });

  it('pauza po zwycięskim golu prowadzi do wyniku', () => {
    const game = startedGame();
    game.world.players.left.score = GOALS_TO_WIN - 1;
    scoreForLeft(game);
    game.pause();
    game.resume();
    expect(game.phase).toBe('finished');
  });

  it('ignoruje polecenia, które nie pasują do stanu', () => {
    const game = new Game();
    game.pause();
    game.resume();
    game.quit();
    expect(game.phase).toBe('menu');
  });
});
