import * as THREE from 'three';

export class Projectile {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  owner: number;
  damage: number;
  life: number = 3;
  dead: boolean = false;

  private static geometry: THREE.SphereGeometry | null = null;
  private static materials: Map<number, THREE.MeshStandardMaterial> = new Map();

  constructor(position: THREE.Vector3, angle: number, owner: number, damage: number, speed: number = 25) {
    this.owner = owner;
    this.damage = damage;

    // Reuse geometry
    if (!Projectile.geometry) {
      Projectile.geometry = new THREE.SphereGeometry(0.3, 8, 8);
    }

    // Get or create material for this owner
    let material = Projectile.materials.get(owner);
    if (!material) {
      const color = owner === 1 ? 0xff6600 : owner === 2 ? 0xffcc00 : 0xff0000;
      material = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.5,
        metalness: 0.8,
        roughness: 0.2
      });
      Projectile.materials.set(owner, material);
    }

    this.mesh = new THREE.Mesh(Projectile.geometry, material);
    this.mesh.position.copy(position);
    this.mesh.castShadow = true;

    // Calculate velocity from angle
    this.velocity = new THREE.Vector3(
      Math.sin(angle) * speed,
      0,
      Math.cos(angle) * speed
    );
  }

  update(deltaTime: number, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }): boolean {
    if (this.dead) return false;

    this.mesh.position.add(this.velocity.clone().multiplyScalar(deltaTime));
    this.life -= deltaTime;

    // Wrap around bounds (toroidal world)
    const pos = this.mesh.position;
    const worldWidth = bounds.maxX - bounds.minX;
    const worldHeight = bounds.maxZ - bounds.minZ;

    if (pos.x < bounds.minX) pos.x += worldWidth;
    else if (pos.x > bounds.maxX) pos.x -= worldWidth;
    if (pos.z < bounds.minZ) pos.z += worldHeight;
    else if (pos.z > bounds.maxZ) pos.z -= worldHeight;

    return this.life > 0;
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position;
  }

  getRadius(): number {
    return 0.4;
  }

  destroy(): void {
    this.dead = true;
  }
}

// Enemy projectile with different appearance
export class EnemyProjectile extends Projectile {
  private static enemyMaterial: THREE.MeshStandardMaterial | null = null;

  constructor(position: THREE.Vector3, angle: number, damage: number, speed: number = 20, color: number = 0xff4444) {
    super(position, angle, -1, damage, speed);

    // Override with enemy material
    if (!EnemyProjectile.enemyMaterial) {
      EnemyProjectile.enemyMaterial = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.6,
        metalness: 0.8,
        roughness: 0.2
      });
    }
    this.mesh.material = EnemyProjectile.enemyMaterial;
  }
}
