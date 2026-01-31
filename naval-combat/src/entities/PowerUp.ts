import * as THREE from 'three';
import { Water } from '../world/Water';

export type PowerUpType = 'health' | 'speed' | 'damage' | 'multishot';

export class PowerUp {
  mesh: THREE.Group;
  type: PowerUpType;
  life: number = 10;
  dead: boolean = false;
  private bobOffset: number = Math.random() * Math.PI * 2;

  private static colors: Record<PowerUpType, number> = {
    health: 0xff4444,
    speed: 0xffff00,
    damage: 0xff8800,
    multishot: 0xaa44ff
  };

  constructor(position: THREE.Vector3, type: PowerUpType) {
    this.type = type;
    this.mesh = this.createMesh(position);
  }

  private createMesh(position: THREE.Vector3): THREE.Group {
    const group = new THREE.Group();

    // Crate base
    const crateGeometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
    const crateMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      metalness: 0.1,
      roughness: 0.9
    });
    const crate = new THREE.Mesh(crateGeometry, crateMaterial);
    crate.castShadow = true;
    group.add(crate);

    // Glowing icon
    const iconGeometry = new THREE.SphereGeometry(0.4, 16, 16);
    const iconMaterial = new THREE.MeshStandardMaterial({
      color: PowerUp.colors[this.type],
      emissive: PowerUp.colors[this.type],
      emissiveIntensity: 0.8,
      metalness: 0.5,
      roughness: 0.3
    });
    const icon = new THREE.Mesh(iconGeometry, iconMaterial);
    icon.position.y = 1.2;
    group.add(icon);

    // Point light
    const light = new THREE.PointLight(PowerUp.colors[this.type], 1, 5);
    light.position.y = 1.2;
    group.add(light);

    group.position.copy(position);
    group.position.y = 1;

    return group;
  }

  update(deltaTime: number, waveTime: number = 0): boolean {
    if (this.dead) return false;

    this.life -= deltaTime;
    this.bobOffset += deltaTime * 3;

    // Wave-based bobbing with extra float animation
    const waveHeight = Water.getWaveHeight(this.mesh.position.x, this.mesh.position.z, waveTime);
    this.mesh.position.y = 1 + waveHeight + Math.sin(this.bobOffset) * 0.2;
    this.mesh.rotation.y += deltaTime;

    // Blink when about to expire
    if (this.life < 2) {
      const visible = Math.floor(this.life * 5) % 2 === 0;
      this.mesh.visible = visible;
    }

    return this.life > 0;
  }

  getPosition(): THREE.Vector3 {
    return this.mesh.position;
  }

  getRadius(): number {
    return 1.5;
  }

  destroy(): void {
    this.dead = true;
  }
}
