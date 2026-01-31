// Centralized input handling

export interface PlayerInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
}

export class InputManager {
  private keys: { [key: string]: boolean } = {};

  constructor() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
  }

  isKeyDown(code: string): boolean {
    return this.keys[code] || false;
  }

  getPlayer1Input(): PlayerInput {
    return {
      forward: this.keys['KeyW'] || false,
      backward: this.keys['KeyS'] || false,
      left: this.keys['KeyA'] || false,
      right: this.keys['KeyD'] || false,
      fire: this.keys['ShiftLeft'] || this.keys['ShiftRight'] || false,
    };
  }

  getPlayer2Input(): PlayerInput {
    return {
      forward: this.keys['ArrowUp'] || false,
      backward: this.keys['ArrowDown'] || false,
      left: this.keys['ArrowLeft'] || false,
      right: this.keys['ArrowRight'] || false,
      fire: this.keys['Space'] || false,
    };
  }

  // Menu controls
  isMenuUp(): boolean {
    return this.keys['KeyW'] || this.keys['ArrowUp'] || false;
  }

  isMenuDown(): boolean {
    return this.keys['KeyS'] || this.keys['ArrowDown'] || false;
  }

  isMenuSelect(): boolean {
    return this.keys['Enter'] || this.keys['Space'] || false;
  }

  isRestart(): boolean {
    return this.keys['KeyR'] || false;
  }

  isEscape(): boolean {
    return this.keys['Escape'] || false;
  }

  // Clear a key (for one-shot inputs)
  clearKey(code: string): void {
    this.keys[code] = false;
  }
}
