import { enterFullscreen } from './ui/fullscreen';
import { getElement } from './ui/dom';

const startScreen = getElement('#start-screen', HTMLElement);
const playButton = getElement('#play', HTMLButtonElement);

playButton.addEventListener('click', () => {
  void enterFullscreen();
  startScreen.hidden = true;
});
