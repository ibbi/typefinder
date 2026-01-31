import * as THREE from 'three';

// Wave parameters - shared between shader and JS for consistency
export const WAVE_CONFIG = {
  // Primary swell - long, gentle ocean swell
  wave1: { freqX: 0.08, freqZ: 0.06, speed: 0.4, amplitude: 0.6 },
  // Secondary wave - medium crosswave
  wave2: { freqX: 0.12, freqZ: 0.1, speed: 0.6, amplitude: 0.3 },
  // Ripples - small surface detail
  wave3: { freqX: 0.25, freqZ: 0.2, speed: 0.8, amplitude: 0.15 },
};

export class Water {
  mesh: THREE.Mesh;
  private material: THREE.ShaderMaterial;
  private time: number = 0;

  constructor(size: number = 400) {
    const geometry = new THREE.PlaneGeometry(size, size, 200, 200);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeepColor: { value: new THREE.Color(0x0a3d62) },
        uShallowColor: { value: new THREE.Color(0x1e6f9f) },
        uFoamColor: { value: new THREE.Color(0x88ccff) },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vElevation;
        varying vec3 vWorldPos;

        void main() {
          vUv = uv;
          vec3 pos = position;

          // Primary swell - long, gentle ocean waves
          float wave1 = sin(pos.x * ${WAVE_CONFIG.wave1.freqX} + uTime * ${WAVE_CONFIG.wave1.speed})
                      * cos(pos.y * ${WAVE_CONFIG.wave1.freqZ} + uTime * ${WAVE_CONFIG.wave1.speed * 0.7})
                      * ${WAVE_CONFIG.wave1.amplitude};

          // Secondary crosswave
          float wave2 = sin(pos.x * ${WAVE_CONFIG.wave2.freqX} + uTime * ${WAVE_CONFIG.wave2.speed})
                      * sin(pos.y * ${WAVE_CONFIG.wave2.freqZ} + uTime * ${WAVE_CONFIG.wave2.speed * 0.8})
                      * ${WAVE_CONFIG.wave2.amplitude};

          // Small ripples for detail
          float wave3 = sin(pos.x * ${WAVE_CONFIG.wave3.freqX} + pos.y * ${WAVE_CONFIG.wave3.freqZ} + uTime * ${WAVE_CONFIG.wave3.speed})
                      * ${WAVE_CONFIG.wave3.amplitude};

          pos.z = wave1 + wave2 + wave3;
          vElevation = pos.z;
          vWorldPos = pos;

          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFoamColor;
        uniform float uTime;
        varying vec2 vUv;
        varying float vElevation;
        varying vec3 vWorldPos;

        void main() {
          // Mix colors based on wave height - adjusted for new amplitude range
          float mixFactor = smoothstep(-0.5, 0.8, vElevation);
          vec3 color = mix(uDeepColor, uShallowColor, mixFactor);

          // Add subtle foam on wave peaks
          float foam = smoothstep(0.5, 0.9, vElevation);
          color = mix(color, uFoamColor, foam * 0.3);

          // Subtle shimmer - less intense
          float shimmer = sin(vWorldPos.x * 30.0 + uTime * 1.5) * sin(vWorldPos.y * 30.0 + uTime * 1.2);
          color += shimmer * 0.015;

          gl_FragColor = vec4(color, 0.92);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = 0;
  }

  update(deltaTime: number): void {
    this.time += deltaTime;
    this.material.uniforms.uTime.value = this.time;
  }

  getTime(): number {
    return this.time;
  }

  // Static method to calculate wave height at any world position
  // This must match the shader calculation exactly
  static getWaveHeight(x: number, z: number, time: number): number {
    const w1 = WAVE_CONFIG.wave1;
    const w2 = WAVE_CONFIG.wave2;
    const w3 = WAVE_CONFIG.wave3;

    // Note: In the shader, pos.y corresponds to world z due to plane rotation
    const wave1 = Math.sin(x * w1.freqX + time * w1.speed)
                * Math.cos(z * w1.freqZ + time * w1.speed * 0.7)
                * w1.amplitude;

    const wave2 = Math.sin(x * w2.freqX + time * w2.speed)
                * Math.sin(z * w2.freqZ + time * w2.speed * 0.8)
                * w2.amplitude;

    const wave3 = Math.sin(x * w3.freqX + z * w3.freqZ + time * w3.speed)
                * w3.amplitude;

    return wave1 + wave2 + wave3;
  }

  // Get wave normal (slope) at a position for ship tilting
  static getWaveNormal(x: number, z: number, time: number): { pitch: number; roll: number } {
    const sampleDist = 1.0;

    const hCenter = Water.getWaveHeight(x, z, time);
    const hForward = Water.getWaveHeight(x, z + sampleDist, time);
    const hRight = Water.getWaveHeight(x + sampleDist, z, time);

    // Calculate slopes
    const slopeZ = (hForward - hCenter) / sampleDist; // pitch
    const slopeX = (hRight - hCenter) / sampleDist;   // roll

    return {
      pitch: Math.atan(slopeZ) * 0.5, // Dampen the effect
      roll: Math.atan(slopeX) * 0.5
    };
  }
}
