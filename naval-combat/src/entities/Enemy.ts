import * as THREE from 'three';
import { Ship } from './Ship';
import { EnemyProjectile } from './Projectile';
import { Water } from '../world/Water';

export type EnemyType = 'rusher' | 'shooter' | 'mine';

interface EnemyStats {
  health: number;
  damage: number;
  speed: number;
  score: number;
  color: number;
}

const ENEMY_STATS: Record<EnemyType, EnemyStats> = {
  rusher: { health: 15, damage: 15, speed: 15, score: 50, color: 0xff6644 },
  shooter: { health: 30, damage: 10, speed: 8, score: 100, color: 0x884422 },
  mine: { health: 8, damage: 40, speed: 3, score: 25, color: 0x444444 }
};

export class Enemy {
  mesh: THREE.Group;
  type: EnemyType;
  health: number;
  maxHealth: number;
  damage: number;
  speed: number;
  scoreValue: number;
  dead: boolean = false;

  private velocity: THREE.Vector3 = new THREE.Vector3();
  private fireTimer: number = 0;

  constructor(position: THREE.Vector3, type: EnemyType, healthMultiplier: number = 1) {
    this.type = type;
    const stats = ENEMY_STATS[type];
    this.health = Math.floor(stats.health * healthMultiplier);
    this.maxHealth = this.health;
    this.damage = stats.damage;
    this.speed = stats.speed;
    this.scoreValue = stats.score;
    this.mesh = this.createMesh(stats.color);
    this.mesh.position.copy(position);
    this.mesh.position.y = 0.5;
  }

  private createMesh(color: number): THREE.Group {
    const group = new THREE.Group();

    if (this.type === 'mine') {
      // Spiky mine
      const coreGeometry = new THREE.SphereGeometry(0.8, 8, 8);
      const coreMaterial = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.6 });
      const core = new THREE.Mesh(coreGeometry, coreMaterial);
      group.add(core);

      // Spikes
      const spikeGeometry = new THREE.ConeGeometry(0.2, 0.5, 4);
      const spikeMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
      for (let i = 0; i < 8; i++) {
        const spike = new THREE.Mesh(spikeGeometry, spikeMaterial);
        const angle = (i / 8) * Math.PI * 2;
        spike.position.set(Math.cos(angle) * 0.9, 0, Math.sin(angle) * 0.9);
        spike.rotation.z = -Math.PI / 2;
        spike.rotation.y = -angle;
        group.add(spike);
      }

      // Red warning light
      const lightGeometry = new THREE.SphereGeometry(0.3, 8, 8);
      const lightMaterial = new THREE.MeshStandardMaterial({
        color: 0xff0000,
        emissive: 0xff0000,
        emissiveIntensity: 0.5
      });
      const light = new THREE.Mesh(lightGeometry, lightMaterial);
      group.add(light);
    } else {
      // Boat-like enemy
      const hullGeometry = new THREE.BoxGeometry(1.5, 0.6, 2.5);
      const hullMaterial = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.7 });
      const hull = new THREE.Mesh(hullGeometry, hullMaterial);
      hull.position.y = 0.3;
      group.add(hull);

      // Bow
      const bowGeometry = new THREE.ConeGeometry(0.75, 1.2, 4);
      bowGeometry.rotateX(Math.PI / 2);
      const bow = new THREE.Mesh(bowGeometry, hullMaterial);
      bow.position.set(0, 0.3, 1.6);
      group.add(bow);

      if (this.type === 'shooter') {
        // Cannon
        const cannonGeometry = new THREE.CylinderGeometry(0.15, 0.12, 0.8);
        const cannonMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
        const cannon = new THREE.Mesh(cannonGeometry, cannonMaterial);
        cannon.rotation.x = Math.PI / 2;
        cannon.position.set(0, 0.6, 1.5);
        group.add(cannon);
      }
    }

    return group;
  }

  update(targets: Ship[], deltaTime: number, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }, waveTime: number = 0): EnemyProjectile[] {
    if (this.dead) return [];

    const projectiles: EnemyProjectile[] = [];
    const worldWidth = bounds.maxX - bounds.minX;
    const worldHeight = bounds.maxZ - bounds.minZ;

    // Find closest alive target with wrapped distance
    let target: Ship | null = null;
    let minDist = Infinity;
    let wrappedDir = new THREE.Vector3();

    for (const t of targets) {
      if (!t.dead) {
        // Calculate wrapped distance
        let dx = t.position.x - this.mesh.position.x;
        let dz = t.position.z - this.mesh.position.z;

        // Find shortest path considering wrapping
        if (dx > worldWidth / 2) dx -= worldWidth;
        else if (dx < -worldWidth / 2) dx += worldWidth;
        if (dz > worldHeight / 2) dz -= worldHeight;
        else if (dz < -worldHeight / 2) dz += worldHeight;

        const d = Math.sqrt(dx * dx + dz * dz);
        if (d < minDist) {
          minDist = d;
          target = t;
          wrappedDir.set(dx, 0, dz).normalize();
        }
      }
    }

    if (!target) return projectiles;

    const targetAngle = Math.atan2(wrappedDir.x, wrappedDir.z);

    switch (this.type) {
      case 'rusher':
        // Rush at target
        this.velocity.add(wrappedDir.clone().multiplyScalar(0.5));
        this.mesh.rotation.y = targetAngle;
        break;

      case 'shooter':
        // Keep distance and shoot
        if (minDist > 25) {
          this.velocity.add(wrappedDir.clone().multiplyScalar(0.2));
        } else if (minDist < 15) {
          this.velocity.sub(wrappedDir.clone().multiplyScalar(0.2));
        }
        this.mesh.rotation.y = targetAngle;

        this.fireTimer -= deltaTime;
        if (this.fireTimer <= 0 && minDist < 40) {
          projectiles.push(new EnemyProjectile(
            this.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)),
            targetAngle,
            this.damage,
            18
          ));
          this.fireTimer = 1.5;
        }
        break;

      case 'mine':
        // Slowly drift toward target
        this.velocity.add(wrappedDir.clone().multiplyScalar(0.05));
        this.mesh.rotation.y += deltaTime * 2; // Spin
        break;
    }

    // Apply speed limit
    if (this.velocity.length() > this.speed) {
      this.velocity.normalize().multiplyScalar(this.speed);
    }

    // Drag
    this.velocity.multiplyScalar(0.98);

    // Update position
    this.mesh.position.add(this.velocity.clone().multiplyScalar(deltaTime));

    // Wrap around bounds (toroidal world)
    if (this.mesh.position.x < bounds.minX) this.mesh.position.x += worldWidth;
    else if (this.mesh.position.x > bounds.maxX) this.mesh.position.x -= worldWidth;
    if (this.mesh.position.z < bounds.minZ) this.mesh.position.z += worldHeight;
    else if (this.mesh.position.z > bounds.maxZ) this.mesh.position.z -= worldHeight;

    // Wave-based bobbing
    const waveHeight = Water.getWaveHeight(this.mesh.position.x, this.mesh.position.z, waveTime);
    this.mesh.position.y = 0.5 + waveHeight * 0.8; // Enemies bob slightly less than players

    return projectiles;
  }

  takeDamage(amount: number): void {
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
    return this.type === 'mine' ? 1 : 1.5;
  }
}
