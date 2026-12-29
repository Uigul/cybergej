import type { Sfx } from '../audio/sfx';
import type { Game } from '../game/game';
import { POWER_UP_LOOKS } from '../render/palette';
import { opponentOf, SIDES } from '../sim/types';
import { getElement } from './dom';
import { enterFullscreen } from './fullscreen';

/** Menu, pauza i wynik jako zwykły HTML nad canvasem. Pokazują stan gry i wysyłają jej polecenia. */
export function setupScreens(game: Game, sfx: Sfx): void {
  const menu = getElement('#menu', HTMLElement);
  const pause = getElement('#pause', HTMLElement);
  const result = getElement('#result', HTMLElement);
  const pauseButton = getElement('#pause-button', HTMLButtonElement);

  const show = (): void => {
    const { phase } = game;
    menu.hidden = phase !== 'menu';
    pause.hidden = phase !== 'paused';
    result.hidden = phase !== 'finished';
    pauseButton.hidden = !(phase === 'playing' || phase === 'countdown' || phase === 'goal');
    if (phase === 'finished') showResult(game);
  };
  game.events.on('phase', show);
  show();

  const actions: Record<string, () => void> = {
    start: () => game.start(),
    resume: () => game.resume(),
    quit: () => game.quit(),
    pause: () => game.pause(),
    mute: () => {
      sfx.muted = !sfx.muted;
      showMuted(sfx);
    },
  };
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const name = event.target.closest<HTMLElement>('[data-action]')?.dataset.action;
    if (!name) return;
    sfx.unlock();
    if (name === 'start' || name === 'resume') void enterFullscreen();
    actions[name]?.();
  });
  showMuted(sfx);
  fillPowerUps();
  getElement('#play', HTMLButtonElement).disabled = false; // dopiero teraz gra jest wczytana

  // Przerwanie gry z zewnątrz zawsze pauzuje mecz.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause();
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) game.pause();
  });
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && !event.repeat) {
      if (game.phase === 'paused') game.resume();
      else game.pause();
    }
  });
  // Długie przytrzymanie palca otwierałoby menu przeglądarki.
  document.addEventListener('contextmenu', (event) => event.preventDefault());
}

function showResult({ winner, world }: Game): void {
  for (const side of SIDES) {
    const panel = getElement(`#result .for-${side}`, HTMLElement);
    const own = world.players[side].score;
    const other = world.players[opponentOf(side)].score;
    panel.innerHTML = '';
    const title = document.createElement('strong');
    title.textContent = side === winner ? 'Wygrana!' : 'Przegrana';
    const score = document.createElement('span');
    score.textContent = `${own}:${other}`;
    panel.append(title, score);
  }
}

function showMuted(sfx: Sfx): void {
  for (const button of document.querySelectorAll<HTMLElement>('[data-action="mute"]')) {
    button.textContent = sfx.muted ? 'Dźwięk: wyłączony' : 'Dźwięk: włączony';
  }
}

function fillPowerUps(): void {
  const list = getElement('#power-ups', HTMLUListElement);
  for (const { name, description, color, icon } of Object.values(POWER_UP_LOOKS)) {
    const item = document.createElement('li');
    item.style.setProperty('--color', `#${color.toString(16).padStart(6, '0')}`);
    item.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}" /></svg>
      <div><strong>${name}</strong><span>${description}</span></div>`;
    list.append(item);
  }
}
