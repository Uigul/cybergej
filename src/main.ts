import { startLoop } from './core/loop';
import { Controls } from './input/controls';
import { CanvasRenderer } from './render/canvas/renderer';
import { createWorld, stepWorld } from './sim/world';
import { DebugOverlay } from './ui/debug';
import { getElement } from './ui/dom';
import { enterFullscreen } from './ui/fullscreen';

const canvas = getElement('#game', HTMLCanvasElement);
const startScreen = getElement('#start-screen', HTMLElement);
const playButton = getElement('#play', HTMLButtonElement);

function startGame(): void {
  const world = createWorld();
  const renderer = new CanvasRenderer(canvas);
  const controls = new Controls(canvas, (x, y) => renderer.toField(x, y));
  const debug = new URLSearchParams(location.search).has('debug') ? new DebugOverlay() : null;

  startLoop({
    update: (dt) => stepWorld(world, controls.read(), dt),
    render: (alpha, frameSeconds) => {
      renderer.render(world, alpha);
      debug?.update(world, frameSeconds);
    },
  });
}

playButton.addEventListener(
  'click',
  () => {
    void enterFullscreen();
    startScreen.hidden = true;
    startGame();
  },
  { once: true },
);
