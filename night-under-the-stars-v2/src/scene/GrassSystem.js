import * as THREE from 'three';
import { getTerrainHeight, mulberry32 } from '../utils/noise.js';

const GRASS_VERTEX = /* glsl */ `
  attribute vec3 aOffset;
  attribute float aScale;
  attribute float aRotation;
  attribute float aLean;
  attribute float aColorMix;
  attribute float aStiffness;

  uniform float uTime;
  uniform float uWindStrength;
  uniform float uWindGust;
  uniform vec2 uWindDir;
  uniform vec3 uFireflyLights[8];
  uniform float uFireflyIntensities[8];

  varying float vHeightFrac;
  varying float vColorMix;
  varying float vFireflyGlow;
  varying float vFogDepth;
  varying vec2 vWorldXZ;

  void main() {
    vHeightFrac = clamp(position.y / 0.30, 0.0, 1.0);
    vColorMix = aColorMix;

    // Rotate blade around Y
    float c = cos(aRotation);
    float s = sin(aRotation);
    vec3 localPos = position;
    localPos.y *= aScale;
    localPos.x *= (0.85 + 0.25 * aScale);

    vec3 rotated = vec3(
      localPos.x * c - localPos.z * s,
      localPos.y,
      localPos.x * s + localPos.z * c
    );

    // Natural resting curve + non-repetitive multi-directional wind gusts from WindSystem
    float bend = vHeightFrac * vHeightFrac;
    float waveSpeed = 1.10 + (1.0 - aStiffness) * 0.65;
    float phase = aRotation * 2.3 + aColorMix * 4.1;
    float gust1 = sin(uTime * waveSpeed + aOffset.x * 0.36 + aOffset.z * 0.29 + phase * 0.35);
    float gust2 = cos(uTime * (waveSpeed * 1.58) - aOffset.x * 0.58 + aOffset.z * 0.51 + phase) * 0.45;
    float microFlutter = sin(uTime * 3.7 + phase * 1.7) * 0.16;

    float windAmp = (0.55 + uWindStrength * 0.55 + uWindGust * 0.50) * (0.72 + (1.0 - aStiffness) * 0.48);
    float sway = (gust1 + gust2 + microFlutter + 0.22) * 0.115 * windAmp * bend;
    float crossSway = (cos(uTime * 1.15 + aOffset.z * 0.36 - aOffset.x * 0.22) * 0.055 + aLean * 0.045) * bend;

    float windX = sway * uWindDir.x - crossSway * uWindDir.y;
    float windZ = sway * uWindDir.y + crossSway * uWindDir.x;

    vec3 worldPos = aOffset + rotated + vec3(windX, -abs(sway) * 0.14 * bend, windZ);

    // Compute subtle warm yellow-green illumination from nearby fireflies
    float ffGlow = 0.0;
    for (int i = 0; i < 8; i++) {
      vec3 diff = worldPos - uFireflyLights[i];
      float distSq = dot(diff, diff);
      ffGlow += uFireflyIntensities[i] / (1.0 + distSq * 0.55);
    }
    vFireflyGlow = clamp(ffGlow, 0.0, 1.2);

    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    vFogDepth = -mvPos.z;
    vWorldXZ = worldPos.xz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GRASS_FRAGMENT = /* glsl */ `
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uTime;
  uniform float uMoonlightBoost;

  varying float vHeightFrac;
  varying float vColorMix;
  varying float vFireflyGlow;
  varying float vFogDepth;
  varying vec2 vWorldXZ;

  void main() {
    // Deep moonlit night grass palette (avoiding crushed pitch-black roots)
    vec3 rootColor = vec3(0.032, 0.068, 0.098);
    vec3 tipA = vec3(0.095, 0.23, 0.23);
    vec3 tipB = vec3(0.13, 0.27, 0.29);
    vec3 tipColor = mix(tipA, tipB, vColorMix);

    // Subtle moving cloud shadows drifting across the moonlit hill
    float cloudWave = sin(vWorldXZ.x * 0.14 + uTime * 0.12) * cos(vWorldXZ.y * 0.11 - uTime * 0.08);
    float cloudShadow = 0.85 + 0.15 * smoothstep(-0.6, 0.7, cloudWave);

    // Moonlight rim highlight & soft tip glint
    vec3 moonRim = vec3(0.36, 0.48, 0.68) * pow(vHeightFrac, 2.0) * (0.40 + 0.48 * uMoonlightBoost) * cloudShadow;
    vec3 baseCol = mix(rootColor, tipColor, smoothstep(0.04, 0.94, vHeightFrac)) * (0.94 + 0.26 * uMoonlightBoost) * cloudShadow + moonRim;

    // Warm yellow-green firefly bounce light on nearby grass
    vec3 fireflyTint = vec3(0.68, 0.92, 0.28) * vFireflyGlow * (0.35 + 0.65 * vHeightFrac) * 0.45;
    vec3 col = baseCol + fireflyTint;

    // Exponential fog matching scene FogExp2
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
    col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class GrassSystem {
  constructor(scene, windSystem, fogColor = '#060c1f', fogDensity = 0.0085) {
    this.scene = scene;
    this.windSystem = windSystem;
    this.maxBlades = 48000;

    this.fireflyLights = Array.from({ length: 8 }, () => new THREE.Vector3(0, -100, 0));
    this.fireflyIntensities = new Float32Array(8);

    this.uniforms = {
      uTime: this.windSystem.uniforms.uTime,
      uWindStrength: this.windSystem.uniforms.uWindStrength,
      uWindGust: this.windSystem.uniforms.uWindGust,
      uWindDir: this.windSystem.uniforms.uWindDir,
      uFogColor: { value: new THREE.Color(fogColor) },
      uFogDensity: { value: fogDensity },
      uMoonlightBoost: { value: 0.0 },
      uFireflyLights: { value: this.fireflyLights },
      uFireflyIntensities: { value: this.fireflyIntensities },
    };

    this._initGrass();
  }

  _initGrass() {
    // Slender, natural meadow grass blade geometry (~0.30m base height)
    const bladeGeo = new THREE.BufferGeometry();
    const positions = new Float32Array([
      // Segment 1
      -0.017, 0.0, 0.0,
       0.017, 0.0, 0.0,
      -0.013, 0.10, 0.005,
       0.013, 0.10, 0.005,
      // Segment 2
      -0.007, 0.21, 0.015,
       0.007, 0.21, 0.015,
      // Tip
       0.0,   0.30, 0.03,
    ]);
    const indices = [
      0, 1, 2,
      1, 3, 2,
      2, 3, 4,
      3, 5, 4,
      4, 5, 6,
    ];
    bladeGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    bladeGeo.setIndex(indices);

    const instancedGeo = new THREE.InstancedBufferGeometry();
    instancedGeo.index = bladeGeo.index;
    instancedGeo.attributes.position = bladeGeo.attributes.position;
    instancedGeo.instanceCount = this.maxBlades;

    const offsets = new Float32Array(this.maxBlades * 3);
    const scales = new Float32Array(this.maxBlades);
    const rotations = new Float32Array(this.maxBlades);
    const leans = new Float32Array(this.maxBlades);
    const colorMix = new Float32Array(this.maxBlades);
    const stiffness = new Float32Array(this.maxBlades);

    const rand = mulberry32(13379);
    let placed = 0;

    while (placed < this.maxBlades) {
      // Concentrate grass on the foreground hill & visible midground
      const r = Math.pow(rand(), 0.72) * 34;
      const theta = rand() * Math.PI * 2;
      const x = Math.cos(theta) * r * 1.15;
      const z = Math.sin(theta) * r - 4.0;

      // Keep a small soft cleared patch right under the sitting characters
      const distToCouple = Math.hypot(x, z - 2.15);
      if (distToCouple < 0.65 && rand() < 0.78) continue;

      const y = getTerrainHeight(x, z);
      offsets[placed * 3] = x;
      offsets[placed * 3 + 1] = y - 0.02;
      offsets[placed * 3 + 2] = z;

      // Shorter, softer grass right around the couple; natural patchy meadow height elsewhere
      const patchNoise = Math.sin(x * 0.22 + 1.1) * Math.cos(z * 0.19 - 0.7) * 0.18;
      const nearCoupleFactor = THREE.MathUtils.clamp((distToCouple - 0.6) / 1.8, 0.52, 1.0);
      scales[placed] = (0.52 + rand() * 0.56 + patchNoise * 0.35) * nearCoupleFactor;
      rotations[placed] = rand() * Math.PI * 2;
      leans[placed] = (rand() - 0.5) * 2.0;
      colorMix[placed] = rand();
      stiffness[placed] = rand();
      placed++;
    }

    instancedGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 3));
    instancedGeo.setAttribute('aScale', new THREE.InstancedBufferAttribute(scales, 1));
    instancedGeo.setAttribute('aRotation', new THREE.InstancedBufferAttribute(rotations, 1));
    instancedGeo.setAttribute('aLean', new THREE.InstancedBufferAttribute(leans, 1));
    instancedGeo.setAttribute('aColorMix', new THREE.InstancedBufferAttribute(colorMix, 1));
    instancedGeo.setAttribute('aStiffness', new THREE.InstancedBufferAttribute(stiffness, 1));
    this.instancedGeo = instancedGeo;

    const mat = new THREE.ShaderMaterial({
      vertexShader: GRASS_VERTEX,
      fragmentShader: GRASS_FRAGMENT,
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
    });

    this.mesh = new THREE.Mesh(instancedGeo, mat);
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  setMoonlightBoost(val) {
    this.uniforms.uMoonlightBoost.value = val;
  }

  setQuality(level) {
    const counts = { low: 18000, medium: 30000, high: this.maxBlades };
    this.instancedGeo.instanceCount = counts[level] ?? this.maxBlades;
  }

  update(heroFireflies) {
    if (heroFireflies) {
      for (let i = 0; i < 8; i++) {
        const ff = heroFireflies[i];
        if (ff) {
          this.fireflyLights[i].copy(ff.position);
          this.fireflyIntensities[i] = ff.intensity;
        } else {
          this.fireflyIntensities[i] = 0;
        }
      }
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
