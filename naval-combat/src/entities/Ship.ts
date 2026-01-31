import * as THREE from 'three';
import { PlayerInput } from '../utils/InputManager';
import { Projectile } from './Projectile';
import { Water } from '../world/Water';

export interface ShipConfig {
  playerNum: 1 | 2;
  position: THREE.Vector3;
  color: number;
  accentColor: number;
}

export class Ship {
  mesh: THREE.Group;
  playerNum: 1 | 2;

  // Physics
  position: THREE.Vector3;
  velocity: THREE.Vector3 = new THREE.Vector3();
  rotation: number = 0;
  angularVelocity: number = 0;
  throttle: number = 0;

  // Stats
  health: number = 100;
  maxHealth: number = 100;
  baseDamage: number = 15;
  damage: number = 15;
  baseMaxSpeed: number = 14;
  maxSpeed: number = 14;

  // State
  dead: boolean = false;
  fireCooldown: number = 0;
  multishot: boolean = false;
  multishotTime: number = 0;
  speedBoostTime: number = 0;
  damageBoostTime: number = 0;

  private hullMaterial: THREE.MeshStandardMaterial;
  private engineGlow: THREE.PointLight;
  private readonly ACCELERATION = 0.5;
  private readonly DRAG = 0.98;
  private readonly ROTATION_ACCEL = 0.004;
  private readonly ROTATION_DRAG = 0.9;
  private readonly MAX_ROTATION_SPEED = 0.05;

  constructor(config: ShipConfig) {
    this.playerNum = config.playerNum;
    this.position = config.position.clone();
    this.mesh = this.createShipMesh(config.color, config.accentColor);
    this.mesh.position.copy(this.position);
    this.hullMaterial = (this.mesh.getObjectByName('hull') as THREE.Mesh).material as THREE.MeshStandardMaterial;
    this.engineGlow = this.mesh.getObjectByName('engineGlow') as THREE.PointLight;
  }

  private createShipMesh(color: number, accentColor: number): THREE.Group {
    const group = new THREE.Group();

    // Main hull - sleek warship shape
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, -2.5);
    hullShape.lineTo(1.2, -1.5);
    hullShape.lineTo(1.4, 0);
    hullShape.lineTo(1.2, 1.5);
    hullShape.lineTo(0.6, 2.8);
    hullShape.lineTo(0, 3.2);
    hullShape.lineTo(-0.6, 2.8);
    hullShape.lineTo(-1.2, 1.5);
    hullShape.lineTo(-1.4, 0);
    hullShape.lineTo(-1.2, -1.5);
    hullShape.closePath();

    const extrudeSettings = { depth: 1, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.1 };
    const hullGeometry = new THREE.ExtrudeGeometry(hullShape, extrudeSettings);
    hullGeometry.rotateX(Math.PI / 2);
    const hullMaterial = new THREE.MeshStandardMaterial({
      color,
      metalness: 0.7,
      roughness: 0.3
    });
    const hull = new THREE.Mesh(hullGeometry, hullMaterial);
    hull.name = 'hull';
    hull.position.y = 0.3;
    hull.castShadow = true;
    group.add(hull);

    // Deck/cockpit area
    const cockpitGeometry = new THREE.BoxGeometry(1.6, 0.6, 2);
    cockpitGeometry.translate(0, 0.3, -0.3);
    const cockpitMaterial = new THREE.MeshStandardMaterial({
      color: accentColor,
      metalness: 0.5,
      roughness: 0.4
    });
    const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
    cockpit.position.y = 0.8;
    cockpit.castShadow = true;
    group.add(cockpit);

    // Windshield
    const windshieldGeometry = new THREE.BoxGeometry(1.4, 0.4, 0.1);
    const windshieldMaterial = new THREE.MeshStandardMaterial({
      color: 0x88ccff,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.7
    });
    const windshield = new THREE.Mesh(windshieldGeometry, windshieldMaterial);
    windshield.position.set(0, 1.2, 0.5);
    windshield.rotation.x = -0.3;
    group.add(windshield);

    // Front cannon turret
    const turretBaseGeometry = new THREE.CylinderGeometry(0.4, 0.5, 0.3, 8);
    const turretMaterial = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.8, roughness: 0.3 });
    const turretBase = new THREE.Mesh(turretBaseGeometry, turretMaterial);
    turretBase.position.set(0, 1.0, 1.8);
    group.add(turretBase);

    // Main cannon barrel
    const barrelGeometry = new THREE.CylinderGeometry(0.12, 0.15, 1.5, 8);
    barrelGeometry.rotateX(Math.PI / 2);
    const barrelMaterial = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.9, roughness: 0.2 });
    const barrel = new THREE.Mesh(barrelGeometry, barrelMaterial);
    barrel.position.set(0, 1.1, 2.8);
    group.add(barrel);

    // Side cannons (smaller)
    const sideBarrelGeometry = new THREE.CylinderGeometry(0.08, 0.1, 0.8, 6);
    sideBarrelGeometry.rotateX(Math.PI / 2);

    const leftBarrel = new THREE.Mesh(sideBarrelGeometry, barrelMaterial);
    leftBarrel.position.set(-0.5, 1.0, 2.4);
    group.add(leftBarrel);

    const rightBarrel = new THREE.Mesh(sideBarrelGeometry, barrelMaterial);
    rightBarrel.position.set(0.5, 1.0, 2.4);
    group.add(rightBarrel);

    // Engine housing
    const engineGeometry = new THREE.BoxGeometry(1.8, 0.5, 1.2);
    const engineMaterial = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.6, roughness: 0.4 });
    const engine = new THREE.Mesh(engineGeometry, engineMaterial);
    engine.position.set(0, 0.6, -1.8);
    group.add(engine);

    // Engine exhausts
    const exhaustGeometry = new THREE.CylinderGeometry(0.2, 0.25, 0.4, 8);
    exhaustGeometry.rotateX(Math.PI / 2);
    const exhaustMaterial = new THREE.MeshStandardMaterial({
      color: 0x222222,
      metalness: 0.8,
      emissive: 0xff4400,
      emissiveIntensity: 0.3
    });

    const leftExhaust = new THREE.Mesh(exhaustGeometry, exhaustMaterial);
    leftExhaust.position.set(-0.5, 0.5, -2.4);
    group.add(leftExhaust);

    const rightExhaust = new THREE.Mesh(exhaustGeometry, exhaustMaterial);
    rightExhaust.position.set(0.5, 0.5, -2.4);
    group.add(rightExhaust);

    // Engine glow
    const engineGlow = new THREE.PointLight(this.playerNum === 1 ? 0xff6600 : 0xffaa00, 1, 5);
    engineGlow.name = 'engineGlow';
    engineGlow.position.set(0, 0.5, -2.5);
    group.add(engineGlow);

    // Fins/spoiler
    const finGeometry = new THREE.BoxGeometry(0.1, 0.8, 0.6);
    const finMaterial = new THREE.MeshStandardMaterial({ color: accentColor, metalness: 0.6, roughness: 0.4 });

    const leftFin = new THREE.Mesh(finGeometry, finMaterial);
    leftFin.position.set(-1.0, 0.8, -2.0);
    leftFin.rotation.z = -0.3;
    group.add(leftFin);

    const rightFin = new THREE.Mesh(finGeometry, finMaterial);
    rightFin.position.set(1.0, 0.8, -2.0);
    rightFin.rotation.z = 0.3;
    group.add(rightFin);

    // Antenna/sensor
    const antennaGeometry = new THREE.CylinderGeometry(0.03, 0.03, 1);
    const antennaMaterial = new THREE.MeshStandardMaterial({ color: 0x666666 });
    const antenna = new THREE.Mesh(antennaGeometry, antennaMaterial);
    antenna.position.set(0, 1.7, -0.8);
    group.add(antenna);

    // Player indicator light
    const indicatorGeometry = new THREE.SphereGeometry(0.15, 8, 8);
    const indicatorMaterial = new THREE.MeshStandardMaterial({
      color: this.playerNum === 1 ? 0xff4444 : 0xffcc00,
      emissive: this.playerNum === 1 ? 0xff4444 : 0xffcc00,
      emissiveIntensity: 0.8
    });
    const indicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
    indicator.position.set(0, 2.2, -0.8);
    group.add(indicator);

    // Hull trim lines
    const trimGeometry = new THREE.BoxGeometry(0.05, 0.1, 5);
    const trimMaterial = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.3
    });

    const leftTrim = new THREE.Mesh(trimGeometry, trimMaterial);
    leftTrim.position.set(-1.3, 0.5, 0);
    group.add(leftTrim);

    const rightTrim = new THREE.Mesh(trimGeometry, trimMaterial);
    rightTrim.position.set(1.3, 0.5, 0);
    group.add(rightTrim);

    return group;
  }

  update(input: PlayerInput, deltaTime: number, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }, waveTime: number = 0): Projectile[] {
    if (this.dead) return [];

    const projectiles: Projectile[] = [];

    // Update power-up timers
    if (this.speedBoostTime > 0) {
      this.speedBoostTime -= deltaTime;
      this.maxSpeed = this.baseMaxSpeed * 1.5;
    } else {
      this.maxSpeed = this.baseMaxSpeed;
    }

    if (this.damageBoostTime > 0) {
      this.damageBoostTime -= deltaTime;
      this.damage = this.baseDamage * 2;
    } else {
      this.damage = this.baseDamage;
    }

    if (this.multishotTime > 0) {
      this.multishotTime -= deltaTime;
      this.multishot = true;
    } else if (this.multishotTime !== Infinity) {
      this.multishot = false;
    }

    // Calculate turn rate based on speed
    const speed = this.velocity.length();
    const speedRatio = Math.min(speed / this.maxSpeed, 1);
    const turnMultiplier = 0.4 + speedRatio * 0.6;

    // Rotation
    if (input.left) {
      this.angularVelocity += this.ROTATION_ACCEL * turnMultiplier;
    }
    if (input.right) {
      this.angularVelocity -= this.ROTATION_ACCEL * turnMultiplier;
    }

    this.angularVelocity = Math.max(-this.MAX_ROTATION_SPEED, Math.min(this.MAX_ROTATION_SPEED, this.angularVelocity));
    this.angularVelocity *= this.ROTATION_DRAG;
    this.rotation += this.angularVelocity;

    // Throttle
    if (input.forward) {
      this.throttle = Math.min(this.throttle + 0.06, 1);
    } else if (input.backward) {
      this.throttle = Math.max(this.throttle - 0.04, -0.3);
    } else {
      this.throttle *= 0.95;
    }

    // Apply thrust
    const forward = new THREE.Vector3(Math.sin(this.rotation), 0, Math.cos(this.rotation));
    this.velocity.add(forward.multiplyScalar(this.ACCELERATION * this.throttle));

    // Apply drag
    this.velocity.multiplyScalar(this.DRAG);

    // Clamp speed
    if (this.velocity.length() > this.maxSpeed) {
      this.velocity.normalize().multiplyScalar(this.maxSpeed);
    }

    // Update position
    this.position.add(this.velocity.clone().multiplyScalar(deltaTime));

    // Wrap around bounds (toroidal world)
    const worldWidth = bounds.maxX - bounds.minX;
    const worldHeight = bounds.maxZ - bounds.minZ;

    if (this.position.x < bounds.minX) {
      this.position.x += worldWidth;
    } else if (this.position.x > bounds.maxX) {
      this.position.x -= worldWidth;
    }
    if (this.position.z < bounds.minZ) {
      this.position.z += worldHeight;
    } else if (this.position.z > bounds.maxZ) {
      this.position.z -= worldHeight;
    }

    // Get wave height and slope at ship position
    const waveHeight = Water.getWaveHeight(this.position.x, this.position.z, waveTime);
    const waveNormal = Water.getWaveNormal(this.position.x, this.position.z, waveTime);

    // Update mesh position - ride the waves
    this.mesh.position.copy(this.position);
    this.mesh.position.y = 0.3 + waveHeight;
    this.mesh.rotation.y = this.rotation;

    // Combine wave-based tilt with movement-based tilt
    // Roll: wave roll + turning lean
    const turnLean = -this.angularVelocity * 8;
    const waveRoll = Math.cos(this.rotation) * waveNormal.roll - Math.sin(this.rotation) * waveNormal.pitch;
    this.mesh.rotation.z = turnLean + waveRoll * 0.6;

    // Pitch: wave pitch + acceleration pitch
    const accelPitch = this.throttle * 0.08;
    const wavePitch = Math.sin(this.rotation) * waveNormal.roll + Math.cos(this.rotation) * waveNormal.pitch;
    this.mesh.rotation.x = accelPitch + wavePitch * 0.6;

    // Engine glow intensity based on throttle
    if (this.engineGlow) {
      this.engineGlow.intensity = 0.5 + Math.abs(this.throttle) * 2;
    }

    // Fire cooldown
    if (this.fireCooldown > 0) {
      this.fireCooldown -= deltaTime;
    }

    // Firing - FORWARD
    if (input.fire && this.fireCooldown <= 0) {
      this.fireCooldown = 0.4; // Faster fire rate

      const forwardAngle = this.rotation;

      if (this.multishot) {
        // Spread shot forward
        for (let i = -2; i <= 2; i++) {
          projectiles.push(this.createProjectile(forwardAngle + i * 0.1, 3.5));
        }
      } else {
        // Triple forward shot
        projectiles.push(this.createProjectile(forwardAngle, 3.5)); // Center
        projectiles.push(this.createProjectile(forwardAngle - 0.08, 3.2)); // Left
        projectiles.push(this.createProjectile(forwardAngle + 0.08, 3.2)); // Right
      }
    }

    return projectiles;
  }

  private createProjectile(angle: number, forwardOffset: number): Projectile {
    const offsetX = Math.sin(angle) * forwardOffset;
    const offsetZ = Math.cos(angle) * forwardOffset;
    const pos = new THREE.Vector3(
      this.position.x + offsetX,
      this.position.y + 1,
      this.position.z + offsetZ
    );
    return new Projectile(pos, angle, this.playerNum, this.damage, 35); // Faster projectiles
  }

  takeDamage(amount: number): void {
    if (this.dead) return;
    this.health -= amount;
    this.flashDamage();
    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
    }
  }

  private flashDamage(): void {
    const originalColor = this.hullMaterial.color.clone();
    this.hullMaterial.color.setHex(0xff0000);
    this.hullMaterial.emissive.setHex(0xff0000);
    this.hullMaterial.emissiveIntensity = 0.5;
    setTimeout(() => {
      if (!this.dead) {
        this.hullMaterial.color.copy(originalColor);
        this.hullMaterial.emissive.setHex(0x000000);
        this.hullMaterial.emissiveIntensity = 0;
      }
    }, 100);
  }

  heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  applyPowerUp(type: 'health' | 'speed' | 'damage' | 'multishot'): void {
    switch (type) {
      case 'health':
        this.heal(30);
        break;
      case 'speed':
        this.speedBoostTime = 5;
        break;
      case 'damage':
        this.damageBoostTime = 5;
        break;
      case 'multishot':
        this.multishotTime = 5;
        break;
    }
  }

  reset(position: THREE.Vector3, rotation: number = 0): void {
    this.position.copy(position);
    this.velocity.set(0, 0, 0);
    this.rotation = rotation;
    this.angularVelocity = 0;
    this.throttle = 0;
    this.health = this.maxHealth;
    this.dead = false;
    this.fireCooldown = 0.5;
    this.mesh.position.copy(position);
    this.mesh.rotation.y = rotation;
  }

  getCollisionRadius(): number {
    return 2.5;
  }
}
