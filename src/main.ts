import './style.css';
import { GameEngine } from './game/gameEngine';
import { HudController } from './ui/hudController';
import { TouchControls } from './ui/touchControls';

const container = document.getElementById('scene-container');
if (!container) {
  throw new Error('Container #scene-container não encontrado.');
}

const engine = new GameEngine(container);
new HudController(engine);
new TouchControls(engine);
