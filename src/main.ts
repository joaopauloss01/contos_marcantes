import './style.css';
import { GameEngine } from './game/gameEngine';
import { HudController } from './ui/hudController';
import { enableTouchSkills } from './ui/touchControls';
import { setupPwaAndMobileUi } from './ui/pwa';

const container = document.getElementById('scene-container');
if (!container) {
  throw new Error('Container #scene-container não encontrado.');
}

const engine = new GameEngine(container);
new HudController(engine);
enableTouchSkills();
setupPwaAndMobileUi(() => engine.applyGraphicsMode());
