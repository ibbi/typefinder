import * as THREE from 'three';
import { Ship, ShipConfig } from './entities/Ship';
import { Projectile, EnemyProjectile } from './entities/Projectile';
import { PowerUp, PowerUpType } from './entities/PowerUp';
import { Enemy, EnemyType } from './entities/Enemy';
import { Boss } from './entities/Boss';
import { ParticleSystem } from './entities/Particles';
import { Water } from './world/Water';
import { InputManager } from './utils/InputManager';
import { soundManager } from './audio/SoundManager';

type GameMode = 'menu' | 'pvp' | 'coop';
type GameState = 'playing' | 'paused' | 'gameover' | 'victory';

interface PlayerState {
  lives: number;
  score: number;
  respawnTimer: number;
}

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera1: THREE.PerspectiveCamera;
  private camera2: THREE.PerspectiveCamera;

  private ship1: Ship | null = null;
  private ship2: Ship | null = null;
  private projectiles: Projectile[] = [];
  private enemyProjectiles: EnemyProjectile[] = [];
  private powerUps: PowerUp[] = [];
  private enemies: Enemy[] = [];
  private boss: Boss | null = null;
  private particleSystem: ParticleSystem;
  private water: Water;

  private inputManager: InputManager;

  private mode: GameMode = 'menu';
  private state: GameState = 'playing';
  private wave: number = 1;
  private waveTimer: number = 0;
  private enemiesRemaining: number = 0;
  private enemiesSpawned: number = 0;
  private spawnTimer: number = 0;

  private player1State: PlayerState = { lives: 5, score: 0, respawnTimer: 0 };
  private player2State: PlayerState = { lives: 5, score: 0, respawnTimer: 0 };

  private bounds = { minX: -50, maxX: 50, minZ: -40, maxZ: 40 };
  private lastTime: number = 0;

  // Smooth camera rotation tracking
  private camera1Rotation: number = 0;
  private camera2Rotation: number = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a3a5c);
    this.scene.fog = new THREE.Fog(0x1a3a5c, 50, 150);

    this.camera1 = new THREE.PerspectiveCamera(60, window.innerWidth / 2 / window.innerHeight, 0.1, 200);
    this.camera2 = new THREE.PerspectiveCamera(60, window.innerWidth / 2 / window.innerHeight, 0.1, 200);

    this.setupLighting();
    this.water = new Water(200);
    this.scene.add(this.water.mesh);
    this.particleSystem = new ParticleSystem(this.scene);
    this.inputManager = new InputManager();

    soundManager.init();
    this.createUI();

    window.addEventListener('resize', () => this.onResize());
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));

    this.showMenu();
  }

  private setupLighting(): void {
    const ambient = new THREE.AmbientLight(0x4488aa, 0.4);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffee, 1);
    sun.position.set(50, 100, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 200;
    sun.shadow.camera.left = -60;
    sun.shadow.camera.right = 60;
    sun.shadow.camera.top = 60;
    sun.shadow.camera.bottom = -60;
    this.scene.add(sun);

    const hemi = new THREE.HemisphereLight(0x88ccff, 0x446688, 0.3);
    this.scene.add(hemi);
  }

  private createUI(): void {
    document.getElementById('pvp-btn')?.addEventListener('click', () => this.startGame('pvp'));
    document.getElementById('coop-btn')?.addEventListener('click', () => this.startGame('coop'));
    document.getElementById('restart-btn')?.addEventListener('click', () => this.showMenu());
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'KeyR') this.showMenu();
    if (e.code === 'Escape') this.showMenu();
  }

  private showMenu(): void {
    this.mode = 'menu';
    this.state = 'playing';
    const menu = document.getElementById('menu');
    const hud = document.getElementById('hud');
    const gameover = document.getElementById('gameover');
    if (menu) menu.style.display = 'flex';
    if (hud) hud.style.display = 'none';
    if (gameover) gameover.style.display = 'none';
    const radar1 = document.getElementById('radar1');
    const radar2 = document.getElementById('radar2');
    if (radar1) radar1.style.display = 'none';
    if (radar2) radar2.style.display = 'none';
    this.clearGame();
  }

  private startGame(mode: GameMode): void {
    this.mode = mode;
    this.state = 'playing';

    const menu = document.getElementById('menu');
    const hud = document.getElementById('hud');
    const gameover = document.getElementById('gameover');
    if (menu) menu.style.display = 'none';
    if (hud) hud.style.display = 'flex';
    if (gameover) gameover.style.display = 'none';
    const radar1 = document.getElementById('radar1');
    const radar2 = document.getElementById('radar2');
    if (radar1) radar1.style.display = 'block';
    if (radar2) radar2.style.display = 'block';

    this.player1State = { lives: mode === 'coop' ? 5 : 1, score: 0, respawnTimer: 0 };
    this.player2State = { lives: mode === 'coop' ? 5 : 1, score: 0, respawnTimer: 0 };
    this.wave = 1;
    this.waveTimer = 0;
    this.enemiesRemaining = 0;
    this.enemiesSpawned = 0;

    this.clearGame();
    this.spawnShips();

    if (mode === 'coop') this.startWave();
    soundManager.startMusic();
  }

  private clearGame(): void {
    if (this.ship1) { this.scene.remove(this.ship1.mesh); this.ship1 = null; }
    if (this.ship2) { this.scene.remove(this.ship2.mesh); this.ship2 = null; }
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles = [];
    for (const p of this.enemyProjectiles) this.scene.remove(p.mesh);
    this.enemyProjectiles = [];
    for (const p of this.powerUps) this.scene.remove(p.mesh);
    this.powerUps = [];
    for (const e of this.enemies) this.scene.remove(e.mesh);
    this.enemies = [];
    if (this.boss) { this.scene.remove(this.boss.mesh); this.boss = null; }
    this.particleSystem.clear();
  }

  private spawnShips(): void {
    const config1: ShipConfig = {
      playerNum: 1,
      position: this.mode === 'pvp' ? new THREE.Vector3(-20, 0, 0) : new THREE.Vector3(-10, 0, 20),
      color: 0xff6644,
      accentColor: 0xaa4422
    };
    this.ship1 = new Ship(config1);
    if (this.mode === 'pvp') this.ship1.mesh.rotation.y = Math.PI / 2;
    this.scene.add(this.ship1.mesh);

    const config2: ShipConfig = {
      playerNum: 2,
      position: this.mode === 'pvp' ? new THREE.Vector3(20, 0, 0) : new THREE.Vector3(10, 0, 20),
      color: 0xccaa22,
      accentColor: 0x887711
    };
    this.ship2 = new Ship(config2);
    if (this.mode === 'pvp') this.ship2.mesh.rotation.y = -Math.PI / 2;
    this.scene.add(this.ship2.mesh);
  }

  private startWave(): void {
    this.waveTimer = 0;
    this.enemiesSpawned = 0;
    if (this.wave === 10) {
      this.boss = new Boss(new THREE.Vector3(0, 0, this.bounds.minZ));
      this.scene.add(this.boss.mesh);
      this.enemiesRemaining = 1;
    } else {
      this.enemiesRemaining = 3 + this.wave * 2;
      this.spawnTimer = 0;
    }
  }

  private spawnEnemy(): void {
    const healthMult = 0.3 + this.wave * 0.15;
    let types: EnemyType[] = ['rusher'];
    if (this.wave >= 3) types.push('mine');
    if (this.wave >= 5) types.push('shooter');
    const type = types[Math.floor(Math.random() * types.length)];

    const side = Math.random();
    let pos: THREE.Vector3;
    if (side < 0.5) {
      pos = new THREE.Vector3(this.bounds.minX + Math.random() * (this.bounds.maxX - this.bounds.minX), 0, this.bounds.minZ - 5);
    } else if (side < 0.75) {
      pos = new THREE.Vector3(this.bounds.minX - 5, 0, this.bounds.minZ + Math.random() * 30);
    } else {
      pos = new THREE.Vector3(this.bounds.maxX + 5, 0, this.bounds.minZ + Math.random() * 30);
    }

    const enemy = new Enemy(pos, type, healthMult);
    this.enemies.push(enemy);
    this.scene.add(enemy.mesh);
    this.enemiesSpawned++;
  }

  private spawnPowerUp(): void {
    const types: PowerUpType[] = ['health', 'speed', 'damage', 'multishot'];
    const type = types[Math.floor(Math.random() * types.length)];
    const pos = new THREE.Vector3(
      this.bounds.minX + 10 + Math.random() * (this.bounds.maxX - this.bounds.minX - 20),
      0,
      this.bounds.minZ + 10 + Math.random() * (this.bounds.maxZ - this.bounds.minZ - 20)
    );
    const powerUp = new PowerUp(pos, type);
    this.powerUps.push(powerUp);
    this.scene.add(powerUp.mesh);
  }

  update(time: number): void {
    const deltaTime = Math.min((time - this.lastTime) / 1000, 0.1);
    this.lastTime = time;

    if (this.mode === 'menu') {
      this.water.update(deltaTime);
      this.renderMenu();
      return;
    }

    if (this.state !== 'playing') {
      this.render();
      return;
    }

    this.water.update(deltaTime);
    this.updateShips(deltaTime);
    this.updateProjectiles(deltaTime);

    if (this.mode === 'coop') {
      this.updateEnemies(deltaTime);
      this.updateBoss(deltaTime);
      this.updateWaveLogic(deltaTime);
    }

    this.updatePowerUps(deltaTime);
    this.particleSystem.update(deltaTime);
    this.checkCollisions();
    this.updateCameras();
    this.updateHUD();
    this.render();
  }

  private updateShips(deltaTime: number): void {
    const waveTime = this.water.getTime();

    if (this.ship1 && !this.ship1.dead) {
      const input1 = this.inputManager.getPlayer1Input();
      const projectiles = this.ship1.update(input1, deltaTime, this.bounds, waveTime);
      for (const p of projectiles) {
        this.projectiles.push(p);
        this.scene.add(p.mesh);
        soundManager.playCannonFire();
      }
    } else if (this.mode === 'coop' && this.player1State.lives > 0) {
      this.player1State.respawnTimer -= deltaTime;
      if (this.player1State.respawnTimer <= 0) this.respawnPlayer(1);
    }

    if (this.ship2 && !this.ship2.dead) {
      const input2 = this.inputManager.getPlayer2Input();
      const projectiles = this.ship2.update(input2, deltaTime, this.bounds, waveTime);
      for (const p of projectiles) {
        this.projectiles.push(p);
        this.scene.add(p.mesh);
        soundManager.playCannonFire();
      }
    } else if (this.mode === 'coop' && this.player2State.lives > 0) {
      this.player2State.respawnTimer -= deltaTime;
      if (this.player2State.respawnTimer <= 0) this.respawnPlayer(2);
    }
  }

  private respawnPlayer(player: number): void {
    const config: ShipConfig = {
      playerNum: player as 1 | 2,
      position: new THREE.Vector3(player === 1 ? -10 : 10, 0, 20),
      color: player === 1 ? 0xff6644 : 0xccaa22,
      accentColor: player === 1 ? 0xaa4422 : 0x887711
    };
    const ship = new Ship(config);
    this.scene.add(ship.mesh);
    if (player === 1) this.ship1 = ship;
    else this.ship2 = ship;
  }

  private updateProjectiles(deltaTime: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (!this.projectiles[i].update(deltaTime, this.bounds)) {
        this.scene.remove(this.projectiles[i].mesh);
        this.projectiles.splice(i, 1);
      }
    }
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      if (!this.enemyProjectiles[i].update(deltaTime, this.bounds)) {
        this.scene.remove(this.enemyProjectiles[i].mesh);
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private updateEnemies(deltaTime: number): void {
    const targets = [this.ship1, this.ship2].filter(s => s && !s.dead) as Ship[];
    const waveTime = this.water.getTime();

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      const projectiles = enemy.update(targets, deltaTime, this.bounds, waveTime);
      for (const p of projectiles) {
        this.enemyProjectiles.push(p);
        this.scene.add(p.mesh);
      }
      if (enemy.dead) {
        this.createExplosion(enemy.getPosition(), [0xff6644, 0xff4422, 0xffaa00]);
        this.scene.remove(enemy.mesh);
        this.enemies.splice(i, 1);
        soundManager.playExplosion();
      }
    }
  }

  private updateBoss(deltaTime: number): void {
    if (!this.boss) return;
    const targets = [this.ship1, this.ship2].filter(s => s && !s.dead) as Ship[];
    const waveTime = this.water.getTime();
    const result = this.boss.update(targets, deltaTime, this.bounds, waveTime);
    for (const p of result.projectiles) {
      this.enemyProjectiles.push(p);
      this.scene.add(p.mesh);
    }
    for (const e of result.enemies) {
      this.enemies.push(e);
      this.scene.add(e.mesh);
    }
    if (this.boss.dead) {
      this.createExplosion(this.boss.getPosition(), [0x44ff44, 0x22ff88, 0xffff00], 100);
      this.scene.remove(this.boss.mesh);
      this.boss = null;
      soundManager.playExplosion();
      this.victory();
    }
  }

  private updateWaveLogic(deltaTime: number): void {
    if (this.boss) return;
    this.waveTimer += deltaTime;
    this.spawnTimer -= deltaTime;

    if (this.enemiesSpawned < this.enemiesRemaining && this.spawnTimer <= 0) {
      this.spawnEnemy();
      this.spawnTimer = Math.max(0.5, 2 - this.wave * 0.1);
    }

    const aliveEnemies = this.enemies.filter(e => !e.dead).length;
    if (aliveEnemies === 0 && this.enemiesSpawned >= this.enemiesRemaining && this.waveTimer > 2) {
      this.wave++;
      if (this.wave <= 10) this.startWave();
    }

    if (Math.random() < 0.002) this.spawnPowerUp();
  }

  private updatePowerUps(deltaTime: number): void {
    const waveTime = this.water.getTime();
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      if (!this.powerUps[i].update(deltaTime, waveTime)) {
        this.scene.remove(this.powerUps[i].mesh);
        this.powerUps.splice(i, 1);
      }
    }
  }

  // Calculate wrapped distance between two positions in toroidal world
  private getWrappedDistance(pos1: THREE.Vector3, pos2: THREE.Vector3): number {
    const worldWidth = this.bounds.maxX - this.bounds.minX;
    const worldHeight = this.bounds.maxZ - this.bounds.minZ;

    let dx = pos1.x - pos2.x;
    let dz = pos1.z - pos2.z;

    // Find shortest path considering wrapping
    if (dx > worldWidth / 2) dx -= worldWidth;
    else if (dx < -worldWidth / 2) dx += worldWidth;
    if (dz > worldHeight / 2) dz -= worldHeight;
    else if (dz < -worldHeight / 2) dz += worldHeight;

    return Math.sqrt(dx * dx + dz * dz);
  }

  private checkCollisions(): void {
    if (this.mode === 'pvp') this.checkProjectileShipCollisions();
    if (this.mode === 'coop') {
      this.checkProjectileEnemyCollisions();
      this.checkProjectileBossCollisions();
      this.checkEnemyProjectileShipCollisions();
      this.checkEnemyShipCollisions();
    }
    this.checkShipShipCollision();
    this.checkPowerUpCollisions();
  }

  private checkProjectileShipCollisions(): void {
    const ships = [this.ship1, this.ship2].filter(s => s && !s.dead) as Ship[];
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      for (const ship of ships) {
        if (p.owner === ship.playerNum) continue;
        const dist = this.getWrappedDistance(p.getPosition(), ship.position);
        if (dist < p.getRadius() + ship.getCollisionRadius()) {
          ship.takeDamage(p.damage);
          soundManager.playHit();
          this.createExplosion(p.getPosition(), [0xff6600, 0xff4400], 10);
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
          if (ship.dead) this.handleShipDeath(ship);
          break;
        }
      }
    }
  }

  private checkProjectileEnemyCollisions(): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      for (const enemy of this.enemies) {
        if (enemy.dead) continue;
        const dist = this.getWrappedDistance(p.getPosition(), enemy.getPosition());
        if (dist < p.getRadius() + enemy.getRadius()) {
          enemy.takeDamage(p.damage);
          soundManager.playHit();
          this.createExplosion(p.getPosition(), [0xff6600, 0xff4400], 5);
          if (enemy.dead) {
            const state = p.owner === 1 ? this.player1State : this.player2State;
            state.score += enemy.scoreValue;
          }
          this.scene.remove(p.mesh);
          this.projectiles.splice(i, 1);
          break;
        }
      }
    }
  }

  private checkProjectileBossCollisions(): void {
    if (!this.boss || this.boss.dead) return;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const dist = this.getWrappedDistance(p.getPosition(), this.boss.getPosition());
      if (dist < p.getRadius() + this.boss.getRadius()) {
        this.boss.takeDamage(p.damage);
        soundManager.playHit();
        this.createExplosion(p.getPosition(), [0x44ff44, 0x22aa44], 5);
        const state = p.owner === 1 ? this.player1State : this.player2State;
        state.score += 10;
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private checkEnemyProjectileShipCollisions(): void {
    const ships = [this.ship1, this.ship2].filter(s => s && !s.dead) as Ship[];
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      for (const ship of ships) {
        const dist = this.getWrappedDistance(p.getPosition(), ship.position);
        if (dist < p.getRadius() + ship.getCollisionRadius()) {
          ship.takeDamage(p.damage);
          soundManager.playHit();
          this.createExplosion(p.getPosition(), [0xff4444, 0xff2222], 10);
          this.scene.remove(p.mesh);
          this.enemyProjectiles.splice(i, 1);
          if (ship.dead) this.handleShipDeath(ship);
          break;
        }
      }
    }
  }

  private checkEnemyShipCollisions(): void {
    const ships = [this.ship1, this.ship2].filter(s => s && !s.dead) as Ship[];
    for (const enemy of this.enemies) {
      if (enemy.dead) continue;
      for (const ship of ships) {
        const dist = this.getWrappedDistance(enemy.getPosition(), ship.position);
        if (dist < enemy.getRadius() + ship.getCollisionRadius()) {
          ship.takeDamage(enemy.damage);
          enemy.takeDamage(50);
          soundManager.playHit();
          this.createExplosion(enemy.getPosition(), [0xff6644, 0xff4422], 15);
          if (ship.dead) this.handleShipDeath(ship);
          if (enemy.dead) {
            const state = ship.playerNum === 1 ? this.player1State : this.player2State;
            state.score += enemy.scoreValue;
          }
        }
      }
    }
  }

  private checkShipShipCollision(): void {
    if (!this.ship1 || !this.ship2 || this.ship1.dead || this.ship2.dead) return;
    const dist = this.getWrappedDistance(this.ship1.position, this.ship2.position);
    if (dist < this.ship1.getCollisionRadius() + this.ship2.getCollisionRadius()) {
      // Calculate wrapped push direction
      const worldWidth = this.bounds.maxX - this.bounds.minX;
      const worldHeight = this.bounds.maxZ - this.bounds.minZ;
      let dx = this.ship1.position.x - this.ship2.position.x;
      let dz = this.ship1.position.z - this.ship2.position.z;
      if (dx > worldWidth / 2) dx -= worldWidth;
      else if (dx < -worldWidth / 2) dx += worldWidth;
      if (dz > worldHeight / 2) dz -= worldHeight;
      else if (dz < -worldHeight / 2) dz += worldHeight;

      const pushDir = new THREE.Vector3(dx, 0, dz).normalize();
      this.ship1.position.add(pushDir.clone().multiplyScalar(0.5));
      this.ship2.position.sub(pushDir.clone().multiplyScalar(0.5));
      if (this.mode === 'pvp') {
        this.ship1.takeDamage(10);
        this.ship2.takeDamage(10);
        soundManager.playHit();
        if (this.ship1.dead) this.handleShipDeath(this.ship1);
        if (this.ship2.dead) this.handleShipDeath(this.ship2);
      }
    }
  }

  private checkPowerUpCollisions(): void {
    const ships = [this.ship1, this.ship2].filter(s => s && !s.dead) as Ship[];
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const powerUp = this.powerUps[i];
      if (powerUp.dead) continue;
      for (const ship of ships) {
        const dist = this.getWrappedDistance(powerUp.getPosition(), ship.position);
        if (dist < powerUp.getRadius() + ship.getCollisionRadius()) {
          ship.applyPowerUp(powerUp.type);
          soundManager.playPowerUp();
          powerUp.destroy();
          this.scene.remove(powerUp.mesh);
          this.powerUps.splice(i, 1);
          break;
        }
      }
    }
  }

  private handleShipDeath(ship: Ship): void {
    this.createExplosion(ship.position, [0xff6644, 0xff4422, 0xffaa00, 0x222222], 50);
    soundManager.playExplosion();
    if (this.mode === 'coop') {
      const state = ship.playerNum === 1 ? this.player1State : this.player2State;
      state.lives--;
      if (state.lives > 0) state.respawnTimer = 2;
      if (this.player1State.lives <= 0 && this.player2State.lives <= 0) this.gameOver();
    } else {
      this.gameOver();
    }
  }

  private createExplosion(position: THREE.Vector3, colors: number[], count: number = 20): void {
    this.particleSystem.createExplosion(position, count, colors);
  }

  private updateCameras(): void {
    const cameraHeight = 12;
    const cameraBack = 18;
    const lookAhead = 20;
    const posLerp = 0.04; // Slower position interpolation
    const rotLerp = 0.03; // Even slower rotation interpolation for smooth turns

    // Camera 1 follows ship 1 from behind, rotating with it
    if (this.ship1 && !this.ship1.dead) {
      const shipRot = this.ship1.rotation;

      // Smoothly interpolate the camera's tracked rotation (handles the sharp turn issue)
      let rotDiff = shipRot - this.camera1Rotation;
      // Normalize angle difference to -PI to PI
      while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
      while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
      this.camera1Rotation += rotDiff * rotLerp;

      // Position camera behind the ship based on smoothed rotation
      const camX = this.ship1.position.x - Math.sin(this.camera1Rotation) * cameraBack;
      const camZ = this.ship1.position.z - Math.cos(this.camera1Rotation) * cameraBack;

      // Smoothly interpolate camera position
      this.camera1.position.x += (camX - this.camera1.position.x) * posLerp;
      this.camera1.position.z += (camZ - this.camera1.position.z) * posLerp;
      this.camera1.position.y += (cameraHeight - this.camera1.position.y) * posLerp;

      // Look ahead of the ship using smoothed rotation
      const lookX = this.ship1.position.x + Math.sin(this.camera1Rotation) * lookAhead;
      const lookZ = this.ship1.position.z + Math.cos(this.camera1Rotation) * lookAhead;
      this.camera1.lookAt(lookX, 2, lookZ);
    } else {
      this.camera1.position.set(0, 20, 30);
      this.camera1.lookAt(0, 0, 0);
    }

    // Camera 2 follows ship 2 from behind, rotating with it
    if (this.ship2 && !this.ship2.dead) {
      const shipRot = this.ship2.rotation;

      let rotDiff = shipRot - this.camera2Rotation;
      while (rotDiff > Math.PI) rotDiff -= Math.PI * 2;
      while (rotDiff < -Math.PI) rotDiff += Math.PI * 2;
      this.camera2Rotation += rotDiff * rotLerp;

      const camX = this.ship2.position.x - Math.sin(this.camera2Rotation) * cameraBack;
      const camZ = this.ship2.position.z - Math.cos(this.camera2Rotation) * cameraBack;

      this.camera2.position.x += (camX - this.camera2.position.x) * posLerp;
      this.camera2.position.z += (camZ - this.camera2.position.z) * posLerp;
      this.camera2.position.y += (cameraHeight - this.camera2.position.y) * posLerp;

      const lookX = this.ship2.position.x + Math.sin(this.camera2Rotation) * lookAhead;
      const lookZ = this.ship2.position.z + Math.cos(this.camera2Rotation) * lookAhead;
      this.camera2.lookAt(lookX, 2, lookZ);
    } else {
      this.camera2.position.set(0, 20, 30);
      this.camera2.lookAt(0, 0, 0);
    }
  }

  private renderMenu(): void {
    this.camera1.position.set(0, 40, 50);
    this.camera1.lookAt(0, 0, 0);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    this.renderer.render(this.scene, this.camera1);
  }

  private render(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setScissorTest(true);
    this.renderer.setViewport(0, 0, width / 2, height);
    this.renderer.setScissor(0, 0, width / 2, height);
    this.renderer.render(this.scene, this.camera1);
    this.renderer.setViewport(width / 2, 0, width / 2, height);
    this.renderer.setScissor(width / 2, 0, width / 2, height);
    this.renderer.render(this.scene, this.camera2);
    this.renderer.setScissorTest(false);
  }

  private updateHUD(): void {
    const p1Health = document.getElementById('p1-health');
    const p2Health = document.getElementById('p2-health');
    const p1Lives = document.getElementById('p1-lives');
    const p2Lives = document.getElementById('p2-lives');
    const p1Score = document.getElementById('p1-score');
    const p2Score = document.getElementById('p2-score');
    const waveDisplay = document.getElementById('wave-display');

    if (p1Health) p1Health.style.width = this.ship1 ? (this.ship1.health / this.ship1.maxHealth * 100) + '%' : '0%';
    if (p2Health) p2Health.style.width = this.ship2 ? (this.ship2.health / this.ship2.maxHealth * 100) + '%' : '0%';

    if (this.mode === 'coop') {
      if (p1Lives) p1Lives.textContent = 'Lives: ' + this.player1State.lives;
      if (p2Lives) p2Lives.textContent = 'Lives: ' + this.player2State.lives;
      if (p1Score) p1Score.textContent = 'Score: ' + this.player1State.score;
      if (p2Score) p2Score.textContent = 'Score: ' + this.player2State.score;
      if (waveDisplay) {
        waveDisplay.textContent = this.wave === 10 ? 'BOSS FIGHT!' : 'Wave ' + this.wave + '/10';
        waveDisplay.style.display = 'block';
      }
    } else {
      if (p1Lives) p1Lives.textContent = '';
      if (p2Lives) p2Lives.textContent = '';
      if (p1Score) p1Score.textContent = '';
      if (p2Score) p2Score.textContent = '';
      if (waveDisplay) waveDisplay.style.display = 'none';
    }

    // Update radars
    this.updateRadar('radar1', this.ship1);
    this.updateRadar('radar2', this.ship2);
  }

  private updateRadar(canvasId: string, ship: Ship | null): void {
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const center = size / 2;
    const radarRange = 60; // World units visible on radar

    // Clear
    ctx.clearRect(0, 0, size, size);

    // Draw radar background
    ctx.fillStyle = 'rgba(0, 20, 0, 0.8)';
    ctx.beginPath();
    ctx.arc(center, center, center - 2, 0, Math.PI * 2);
    ctx.fill();

    // Draw radar rings
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.2)';
    ctx.lineWidth = 1;
    for (let r = 1; r <= 3; r++) {
      ctx.beginPath();
      ctx.arc(center, center, (center - 5) * (r / 3), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw crosshairs
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.15)';
    ctx.beginPath();
    ctx.moveTo(center, 5);
    ctx.lineTo(center, size - 5);
    ctx.moveTo(5, center);
    ctx.lineTo(size - 5, center);
    ctx.stroke();

    // Draw sweep line (rotating)
    const sweepAngle = (Date.now() * 0.002) % (Math.PI * 2);
    const gradient = ctx.createLinearGradient(
      center, center,
      center + Math.cos(sweepAngle) * center,
      center + Math.sin(sweepAngle) * center
    );
    gradient.addColorStop(0, 'rgba(0, 255, 0, 0.5)');
    gradient.addColorStop(1, 'rgba(0, 255, 0, 0)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.lineTo(
      center + Math.cos(sweepAngle) * (center - 5),
      center + Math.sin(sweepAngle) * (center - 5)
    );
    ctx.stroke();

    // Draw pulse rings
    const pulseTime = (Date.now() % 2000) / 2000;
    ctx.strokeStyle = `rgba(0, 255, 0, ${0.5 * (1 - pulseTime)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center, center, (center - 5) * pulseTime, 0, Math.PI * 2);
    ctx.stroke();

    if (!ship || ship.dead) {
      // Draw border
      ctx.strokeStyle = 'rgba(0, 255, 0, 0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(center, center, center - 2, 0, Math.PI * 2);
      ctx.stroke();
      return;
    }

    const shipPos = ship.position;
    const shipRot = ship.rotation;

    // Draw enemies as red dots
    const allTargets: { pos: THREE.Vector3; color: string; size: number }[] = [];

    // Add enemies
    for (const enemy of this.enemies) {
      if (!enemy.dead) {
        allTargets.push({ pos: enemy.getPosition(), color: '#ff4444', size: 3 });
      }
    }

    // Add boss
    if (this.boss && !this.boss.dead) {
      allTargets.push({ pos: this.boss.getPosition(), color: '#ff00ff', size: 6 });
    }

    // Add other player in PvP
    if (this.mode === 'pvp') {
      const otherShip = ship === this.ship1 ? this.ship2 : this.ship1;
      if (otherShip && !otherShip.dead) {
        allTargets.push({ pos: otherShip.position, color: '#ffff00', size: 4 });
      }
    }

    // Add power-ups
    for (const powerUp of this.powerUps) {
      if (!powerUp.dead) {
        allTargets.push({ pos: powerUp.getPosition(), color: '#00ffff', size: 3 });
      }
    }

    // Draw targets with wrapped distance calculation
    const worldWidth = this.bounds.maxX - this.bounds.minX;
    const worldHeight = this.bounds.maxZ - this.bounds.minZ;

    for (const target of allTargets) {
      // Calculate relative position with wrapping
      let dx = target.pos.x - shipPos.x;
      let dz = target.pos.z - shipPos.z;

      // Find shortest path considering wrapping
      if (dx > worldWidth / 2) dx -= worldWidth;
      else if (dx < -worldWidth / 2) dx += worldWidth;
      if (dz > worldHeight / 2) dz -= worldHeight;
      else if (dz < -worldHeight / 2) dz += worldHeight;

      // Rotate relative to ship's facing direction
      const rotatedX = dx * Math.cos(-shipRot) - dz * Math.sin(-shipRot);
      const rotatedZ = dx * Math.sin(-shipRot) + dz * Math.cos(-shipRot);

      // Scale to radar
      const radarX = center + (rotatedX / radarRange) * (center - 10);
      const radarY = center - (rotatedZ / radarRange) * (center - 10); // Invert Z for screen coords

      // Check if within radar range
      const dist = Math.sqrt(rotatedX * rotatedX + rotatedZ * rotatedZ);
      if (dist <= radarRange) {
        // Draw blip with glow
        ctx.shadowColor = target.color;
        ctx.shadowBlur = 5;
        ctx.fillStyle = target.color;
        ctx.beginPath();
        ctx.arc(radarX, radarY, target.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }

    // Draw player ship in center (triangle pointing up)
    ctx.fillStyle = '#00ff00';
    ctx.shadowColor = '#00ff00';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.moveTo(center, center - 6);
    ctx.lineTo(center - 4, center + 4);
    ctx.lineTo(center + 4, center + 4);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    // Draw border
    ctx.strokeStyle = 'rgba(0, 255, 0, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(center, center, center - 2, 0, Math.PI * 2);
    ctx.stroke();
  }

  private gameOver(): void {
    this.state = 'gameover';
    soundManager.playGameOver();
    const gameover = document.getElementById('gameover');
    const message = document.getElementById('gameover-message');
    const radar1 = document.getElementById('radar1');
    const radar2 = document.getElementById('radar2');
    if (radar1) radar1.style.display = 'none';
    if (radar2) radar2.style.display = 'none';
    if (gameover) gameover.style.display = 'flex';
    if (message) {
      if (this.mode === 'pvp') {
        const winner = this.ship1?.dead ? 'Player 2' : 'Player 1';
        message.textContent = winner + ' Wins!';
      } else {
        message.textContent = 'Game Over! Score: ' + (this.player1State.score + this.player2State.score);
      }
    }
  }

  private victory(): void {
    this.state = 'victory';
    const gameover = document.getElementById('gameover');
    const message = document.getElementById('gameover-message');
    const radar1 = document.getElementById('radar1');
    const radar2 = document.getElementById('radar2');
    if (radar1) radar1.style.display = 'none';
    if (radar2) radar2.style.display = 'none';
    if (gameover) gameover.style.display = 'flex';
    if (message) {
      message.textContent = 'Victory! Score: ' + (this.player1State.score + this.player2State.score);
    }
  }

  private onResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setSize(width, height);
    this.camera1.aspect = (width / 2) / height;
    this.camera1.updateProjectionMatrix();
    this.camera2.aspect = (width / 2) / height;
    this.camera2.updateProjectionMatrix();
  }
}
