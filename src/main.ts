import './style.css';
import { Sfx } from './audio/sfx';
import { startLoop } from './core/loop';
import { Game } from './game/game';
import { Controls } from './input/controls';
import { PixiRenderer } from './render/pixi/renderer';
import { DebugOverlay } from './ui/debug';
import { getElement } from './ui/dom';
import { setupScreens } from './ui/screens';

async function main(): Promise<void> {
  const canvas = getElement('#game', HTMLCanvasElement);
  const game = new Game();
  const renderer = await PixiRenderer.create(canvas, game);
  const controls = new Controls(canvas, (x, y) => renderer.toField(x, y));
  setupScreens(game, new Sfx(game));

  let debug: DebugOverlay | null = null;
  if (new URLSearchParams(location.search).has('debug')) {
    debug = new DebugOverlay();
    Object.assign(window, { neonHockey: game }); // podgląd stanu w konsoli i w testach
  }

  startLoop({
    update: (dt) => {
      game.update(controls.read(), dt);
      renderer.recordStep();
    },
    render: (alpha, frameSeconds) => {
      renderer.render(alpha, frameSeconds);
      debug?.update(game, renderer.resolutionLabel, frameSeconds);
    },
  });
}

main().catch((error: unknown) => {
  console.error(error);
  getElement('#menu', HTMLElement).hidden = true;
  getElement('#failure', HTMLElement).hidden = false;
});

// Praca offline. W trybie deweloperskim pamięć podręczna tylko by przeszkadzała.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
    console.info('Gra bez trybu offline:', error);
  });
}
