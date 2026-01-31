import * as THREE from 'three';

export class Particle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  maxLife: number;

  private static geometry: THREE.BoxGeometry | null = null;

  constructor(position: THREE.Vector3, color: number) {
    if (!Particle.geometry) {
      Particle.geometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
    }

    const material = new THREE.MeshBasicMaterial({ color, transparent: true });
    this.mesh = new THREE.Mesh(Particle.geometry, material);
    this.mesh.position.copy(position);

    const angle = Math.random() * Math.PI * 2;
    const upAngle = Math.random() * Math.PI / 3;
    const speed = 5 + Math.random() * 10;
    this.velocity = new THREE.Vector3(
      Math.cos(angle) * Math.cos(upAngle) * speed,
      Math.sin(upAngle) * speed,
      Math.sin(angle) * Math.cos(upAngle) * speed
    );

    this.life = 0.5 + Math.random() * 0.5;
    this.maxLife = this.life;
  }

  update(deltaTime: number): boolean {
    this.velocity.y -= 15 * deltaTime; // Gravity
    this.mesh.position.add(this.velocity.clone().multiplyScalar(deltaTime));
    this.life -= deltaTime;

    // Fade out
    const material = this.mesh.material as THREE.MeshBasicMaterial;
    material.opacity = this.life / this.maxLife;

    // Scale down
    const scale = this.life / this.maxLife;
    this.mesh.scale.setScalar(scale);

    return this.life > 0;
  }
}

export class ParticleSystem {
  private particles: Particle[] = [];
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  createExplosion(position: THREE.Vector3, count: number, colors: number[]): void {
    for (let i = 0; i < count; i++) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      const particle = new Particle(position.clone(), color);
      this.particles.push(particle);
      this.scene.add(particle.mesh);
    }
  }

  update(deltaTime: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      if (!particle.update(deltaTime)) {
        this.scene.remove(particle.mesh);
        this.particles.splice(i, 1);
      }
    }
  }

  clear(): void {
    for (const particle of this.particles) {
      this.scene.remove(particle.mesh);
    }
    this.particles = [];
  }
}
