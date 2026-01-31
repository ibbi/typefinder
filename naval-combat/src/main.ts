import { Game } from './Game';

const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const game = new Game(canvas);

function gameLoop(time: number): void {
  game.update(time);
  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
