import * as THREE from 'three';
import { Ship } from './Ship';
import { EnemyProjectile } from './Projectile';
import { Enemy } from './Enemy';
import { Water } from '../world/Water';

export class Boss {
  mesh: THREE.Group;
  health: number = 2000;
  maxHealth: number = 2000;
  phase: number = 0;
  dead: boolean = false;

  private phaseTimer: number = 0;
  private attackTimer: number = 0;
  private attackPattern: number = 0;
  private spawnTimer: number = 0;
  private invulnerable: boolean = true;
  private invulnerableTimer: number = 2;
  private tentacles: THREE.Mesh[] = [];

  constructor(position: THREE.Vector3) {
    this.mesh = this.createMesh();
    this.mesh.position.copy(position);
    this.mesh.position.y = -5; // Start below water
  }

  private createMesh(): THREE.Group {
    const group = new THREE.Group();

    // Main body
    const bodyGeometry = new THREE.SphereGeometry(5, 16, 16);
    bodyGeometry.scale(1, 0.6, 1);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0x2a4a3a,
      metalness: 0.2,
      roughness: 0.8
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 1;
    group.add(body);

    // Eyes
    const eyeGeometry = new THREE.SphereGeometry(1, 16, 16);
    const eyeMaterial = new THREE.MeshStandardMaterial({
      color: 0xff6600,
      emissive: 0xff4400,
      emissiveIntensity: 0.5
    });
    const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    leftEye.position.set(-2.5, 1.5, 3);
    leftEye.name = 'leftEye';
    group.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    rightEye.position.set(2.5, 1.5, 3);
    rightEye.name = 'rightEye';
    group.add(rightEye);

    // Tentacles
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const tentacle = this.createTentacle();
      tentacle.position.set(Math.cos(angle) * 4, 0, Math.sin(angle) * 4 - 2);
      tentacle.rotation.y = angle;
      this.tentacles.push(tentacle);
      group.add(tentacle);
    }

    // Crown ridges
    for (let i = -2; i <= 2; i++) {
      const ridgeGeometry = new THREE.ConeGeometry(0.8, 2, 4);
      const ridgeMaterial = new THREE.MeshStandardMaterial({ color: 0x3a5a4a });
      const ridge = new THREE.Mesh(ridgeGeometry, ridgeMaterial);
      ridge.position.set(i * 1.5, 3.5, 0);
      group.add(ridge);
    }

    return group;
  }

  private createTentacle(): THREE.Mesh {
    const geometry = new THREE.CylinderGeometry(0.5, 0.2, 8, 8);
    geometry.translate(0, -4, 0);
    const material = new THREE.MeshStandardMaterial({
      color: 0x2a4a3a,
      metalness: 0.2,
      roughness: 0.8
    });
    return new THREE.Mesh(geometry, material);
  }

  update(targets: Ship[], deltaTime: number, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }, waveTime: number = 0): { projectiles: EnemyProjectile[], enemies: Enemy[] } {
    const result: { projectiles: EnemyProjectile[], enemies: Enemy[] } = { projectiles: [], enemies: [] };

    if (this.dead) return result;

    // Animate tentacles
    const time = Date.now() * 0.001;
    this.tentacles.forEach((tentacle, i) => {
      tentacle.rotation.x = Math.sin(time + i) * 0.3;
      tentacle.rotation.z = Math.cos(time * 0.7 + i) * 0.2;
    });

    // Invulnerability
    if (this.invulnerable) {
      this.invulnerableTimer -= deltaTime;
      if (this.invulnerableTimer <= 0) {
        this.invulnerable = false;
      }
    }

    // Phase behavior
    switch (this.phase) {
      case 0: // Entry
        this.mesh.position.y += deltaTime * 2;
        if (this.mesh.position.y >= 1) {
          this.mesh.position.y = 1;
          this.phase = 1;
          this.invulnerable = false;
        }
        break;

      case 1: // Phase 1 (100-66%)
        this.phaseTimer += deltaTime;
        this.attackTimer -= deltaTime;

        // Slow movement
        const centerX = (bounds.minX + bounds.maxX) / 2;
        this.mesh.position.x = centerX + Math.sin(this.phaseTimer * 0.3) * 20;
        this.mesh.position.z = bounds.minZ + 15 + Math.sin(this.phaseTimer * 0.2) * 5;

        if (this.attackTimer <= 0) {
          this.attackPattern = (this.attackPattern + 1) % 3;
          result.projectiles.push(...this.executeAttack(targets, bounds));
          this.attackTimer = 1.5;
        }

        // Spawn enemies
        this.spawnTimer -= deltaTime;
        if (this.spawnTimer <= 0) {
          result.enemies.push(this.spawnEnemy(bounds));
          this.spawnTimer = 4;
        }

        if (this.health < this.maxHealth * 0.66) {
          this.phase = 2;
          this.invulnerable = true;
          this.invulnerableTimer = 1;
        }
        break;

      case 2: // Phase 2 (66-33%)
        this.phaseTimer += deltaTime;
        this.attackTimer -= deltaTime;

        // Faster movement
        const centerX2 = (bounds.minX + bounds.maxX) / 2;
        this.mesh.position.x = centerX2 + Math.sin(this.phaseTimer * 0.5) * 30;
        this.mesh.position.z = bounds.minZ + 15 + Math.sin(this.phaseTimer * 0.4) * 8;

        if (this.attackTimer <= 0) {
          this.attackPattern = (this.attackPattern + 1) % 4;
          result.projectiles.push(...this.executeAttack(targets, bounds));
          this.attackTimer = 1.0;
        }

        this.spawnTimer -= deltaTime;
        if (this.spawnTimer <= 0) {
          result.enemies.push(this.spawnEnemy(bounds));
          this.spawnTimer = 2.5;
        }

        if (this.health < this.maxHealth * 0.33) {
          this.phase = 3;
          this.invulnerable = true;
          this.invulnerableTimer = 1.5;
        }
        break;

      case 3: // Phase 3 - RAGE
        this.phaseTimer += deltaTime;
        this.attackTimer -= deltaTime;

        // Erratic movement
        const centerX3 = (bounds.minX + bounds.maxX) / 2;
        this.mesh.position.x = centerX3 + Math.sin(this.phaseTimer * 0.8) * 35 + Math.sin(this.phaseTimer * 2) * 5;
        this.mesh.position.z = bounds.minZ + 15 + Math.sin(this.phaseTimer * 0.6) * 10;

        if (this.attackTimer <= 0) {
          this.attackPattern = (this.attackPattern + 1) % 5;
          result.projectiles.push(...this.executeAttack(targets, bounds));
          this.attackTimer = 0.5;
        }

        this.spawnTimer -= deltaTime;
        if (this.spawnTimer <= 0) {
          result.enemies.push(this.spawnEnemy(bounds));
          this.spawnTimer = 1.5;
        }
        break;
    }

    // Wave-based bobbing (boss bobs with larger amplitude due to size)
    const waveHeight = Water.getWaveHeight(this.mesh.position.x, this.mesh.position.z, waveTime);
    this.mesh.position.y = 1 + waveHeight * 1.2;

    return result;
  }

  private executeAttack(targets: Ship[], bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): EnemyProjectile[] {
    const projectiles: EnemyProjectile[] = [];
    const pos = this.mesh.position;

    switch (this.attackPattern) {
      case 0: // Spread shot
        for (let i = -3; i <= 3; i++) {
          const angle = Math.PI / 2 + i * 0.2;
          projectiles.push(new EnemyProjectile(
            new THREE.Vector3(pos.x, 1, pos.z + 4),
            angle,
            12,
            15
          ));
        }
        break;

      case 1: // Aimed shots
        for (const target of targets) {
          if (!target.dead) {
            const dir = new THREE.Vector3().subVectors(target.position, pos).normalize();
            const angle = Math.atan2(dir.x, dir.z);
            projectiles.push(new EnemyProjectile(
              new THREE.Vector3(pos.x, 1, pos.z + 4),
              angle,
              15,
              18
            ));
          }
        }
        break;

      case 2: // Spiral
        for (let i = 0; i < 8; i++) {
          const angle = (i / 8) * Math.PI * 2 + this.phaseTimer;
          projectiles.push(new EnemyProjectile(
            new THREE.Vector3(pos.x, 1, pos.z),
            angle,
            10,
            12,
            0xff44ff
          ));
        }
        break;

      case 3: // Tentacle slam
        for (let i = -2; i <= 2; i++) {
          projectiles.push(new EnemyProjectile(
            new THREE.Vector3(pos.x + i * 6, 1, pos.z + 5),
            Math.PI / 2,
            20,
            20,
            0x44ffff
          ));
        }
        break;

      case 4: // Bullet wall
        for (let i = 0; i < 15; i++) {
          const x = bounds.minX + 5 + i * ((bounds.maxX - bounds.minX - 10) / 14);
          projectiles.push(new EnemyProjectile(
            new THREE.Vector3(x, 1, bounds.minZ),
            Math.PI / 2,
            15,
            12,
            0xff4400
          ));
        }
        break;
    }

    return projectiles;
  }

  private spawnEnemy(bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): Enemy {
    const types: ('rusher' | 'shooter')[] = this.phase >= 2 ? ['rusher', 'shooter'] : ['rusher'];
    const type = types[Math.floor(Math.random() * types.length)];
    const side = Math.random() < 0.5 ? bounds.minX - 5 : bounds.maxX + 5;
    const z = bounds.minZ + 10 + Math.random() * 30;
    return new Enemy(new THREE.Vector3(side, 0, z), type, 0.5 + this.phase * 0.3);
  }

  takeDamage(amount: number): void {
    if (this.invulnerable || this.dead) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
    }
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position;
  }

  getRadius(): number {
    return 5;
  }
}
