import * as THREE from 'three';

/**
 * Shared WindSystem providing gradually varying wind intensity,
 * direction shifts, smooth preset interpolation (gentle / normal / breezy),
 * and multi-octave gusts across grass, trees, hair, and cloth.
 */
export class WindSystem {
  constructor() {
    this.time = 0;
    this.strength = 0.65;
    this.gust = 0.0;
    this.direction = new THREE.Vector2(0.86, 0.51).normalize();

    this.mode = 'normal';
    this.modeMultipliers = {
      gentle: 0.48,
      normal: 1.0,
      breezy: 1.72,
    };
    this.currentMultiplier = 1.0;
    this.targetMultiplier = 1.0;

    this.uniforms = {
      uTime: { value: 0 },
      uWindStrength: { value: this.strength },
      uWindGust: { value: this.gust },
      uWindDir: { value: this.direction.clone() },
    };
  }

  setMode(mode) {
    if (this.modeMultipliers[mode] !== undefined) {
      this.mode = mode;
      this.targetMultiplier = this.modeMultipliers[mode];
    }
  }

  update(elapsed, delta = 0.016) {
    this.time = elapsed;

    // Smoothly interpolate between Gentle, Normal, and Breezy
    const lerpFactor = 1.0 - Math.exp(-delta * 2.2);
    this.currentMultiplier += (this.targetMultiplier - this.currentMultiplier) * lerpFactor;

    const slowWave = Math.sin(elapsed * 0.17) * 0.5 + 0.5;
    const midWave = Math.sin(elapsed * 0.41 + 1.3) * 0.5 + 0.5;
    const microWave = Math.cos(elapsed * 0.89 + 2.7) * 0.5 + 0.5;

    this.strength = (0.42 + slowWave * 0.45 + midWave * 0.25) * this.currentMultiplier;
    this.gust = Math.pow(slowWave * 0.6 + midWave * 0.4, 1.6) * (0.6 + 0.4 * microWave) * this.currentMultiplier;

    const angle = 0.52 + Math.sin(elapsed * 0.11) * 0.28 + Math.cos(elapsed * 0.067) * 0.14;
    this.direction.set(Math.cos(angle), Math.sin(angle)).normalize();

    this.uniforms.uTime.value = elapsed;
    this.uniforms.uWindStrength.value = this.strength;
    this.uniforms.uWindGust.value = this.gust;
    this.uniforms.uWindDir.value.copy(this.direction);
  }
}
