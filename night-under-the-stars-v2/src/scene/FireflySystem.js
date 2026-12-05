import * as THREE from 'three';
import { getTerrainHeight, mulberry32 } from '../utils/noise.js';

const FIREFLY_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;

  uniform float uPixelRatio;

  varying float vAlpha;

  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float distScale = 12.0 / max(-mvPos.z, 1.5);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale, 1.5, 42.0);
  }
`;

const FIREFLY_FRAGMENT = /* glsl */ `
  uniform float uFireflyReveal;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01 || uFireflyReveal <= 0.01) discard;

    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Bright yellow-green core + soft warm halo
    float core = exp(-d * d * 28.0);
    float halo = exp(-d * 5.5) * 0.55;
    float intensity = (core + halo) * smoothstep(0.5, 0.08, d);

    vec3 coreColor = vec3(0.95, 1.0, 0.62);
    vec3 haloColor = vec3(0.58, 0.92, 0.24);
    vec3 col = mix(haloColor, coreColor, core);

    gl_FragColor = vec4(col, intensity * vAlpha * uFireflyReveal);
  }
`;

export class FireflySystem {
  constructor(scene) {
    this.scene = scene;
    this.maxCount = 560;
    this.activeCount = this.maxCount;
    this.trailLength = 6;
    this.totalPoints = this.maxCount * this.trailLength;

    this.fireflies = [];
    this.heroLights = [];
    this.heroData = [];

    // Interactive gather/scatter state
    this.gatherActive = false;
    this.gatherTarget = new THREE.Vector3();
    this.scatterEnergy = 0;

    this._initFireflies();
    this._initAtmosphericMotes();
    this._initPointLights();
  }

  _initFireflies() {
    const rand = mulberry32(77331);

    const positions = new Float32Array(this.totalPoints * 3);
    const sizes = new Float32Array(this.totalPoints);
    const alphas = new Float32Array(this.totalPoints);

    for (let i = 0; i < this.maxCount; i++) {
      // Include ~28 foreground fireflies drifting closer to the camera for depth & soft bokeh
      const isForeground = i >= 8 && i < 36;
      const isCameraVisitor = i >= 36 && i < 52;
      let baseX, baseZ, baseY;
      if (isForeground) {
        baseX = (rand() - 0.5) * 6.5;
        baseZ = 3.2 + rand() * 2.6;
        baseY = getTerrainHeight(baseX, baseZ) + 0.45 + rand() * 1.4;
      } else if (isCameraVisitor) {
        baseX = (rand() - 0.5) * 4.5;
        baseZ = 3.6 + rand() * 1.8;
        baseY = getTerrainHeight(baseX, baseZ) + 0.7 + rand() * 1.2;
      } else {
        const r = Math.pow(rand(), 0.78) * 28;
        const angle = rand() * Math.PI * 2;
        baseX = Math.cos(angle) * r * 1.2;
        baseZ = Math.sin(angle) * r - 4.5;
        baseY = getTerrainHeight(baseX, baseZ) + 0.35 + rand() * 2.4;
      }

      const trail = [];
      for (let t = 0; t < this.trailLength; t++) {
        trail.push(new THREE.Vector3(baseX, baseY, baseZ));
      }

      this.fireflies.push({
        basePos: new THREE.Vector3(baseX, baseY, baseZ),
        position: new THREE.Vector3(baseX, baseY, baseZ),
        currentPos: new THREE.Vector3(baseX, baseY, baseZ),
        trail,
        phase: rand() * Math.PI * 2,
        speedX: 0.25 + rand() * 0.45,
        speedY: 0.3 + rand() * 0.5,
        speedZ: 0.22 + rand() * 0.42,
        radius: 0.6 + rand() * 1.8,
        pulseSpeed: 0.55 + rand() * 1.15,
        pulsePhase: rand() * Math.PI * 2,
        cycleSpeed: 0.12 + rand() * 0.18, // slow appear/disappear lifecycle
        cyclePhase: rand() * Math.PI * 2,
        baseSize: isForeground || isCameraVisitor ? 3.8 + rand() * 2.8 : 2.2 + rand() * 2.6,
        intensity: 0,
        isHero: i < 8,
        isCameraVisitor,
      });
    }

    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    this.geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    this.uniforms = {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uFireflyReveal: { value: 1.0 },
    };

    this.mat = new THREE.ShaderMaterial({
      vertexShader: FIREFLY_VERTEX,
      fragmentShader: FIREFLY_FRAGMENT,
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.scene.add(this.points);
  }

  _initAtmosphericMotes() {
    const rand = mulberry32(55109);
    const moteCount = 160;
    const positions = new Float32Array(moteCount * 3);
    this.moteSeeds = [];

    for (let i = 0; i < moteCount; i++) {
      const x = (rand() - 0.5) * 26;
      const z = (rand() - 0.5) * 26 - 2;
      const y = getTerrainHeight(x, z) + 0.4 + rand() * 4.5;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.moteSeeds.push({ x, y, z, phase: rand() * Math.PI * 2, speed: 0.15 + rand() * 0.25 });
    }

    this.moteGeo = new THREE.BufferGeometry();
    this.moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.moteMat = new THREE.PointsMaterial({
      color: '#9db8ff',
      size: 0.045,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.motes = new THREE.Points(this.moteGeo, this.moteMat);
    this.scene.add(this.motes);
  }

  interactAt(worldPoint) {
    if (!this.gatherActive) {
      this.gatherActive = true;
      this.gatherTarget.copy(worldPoint);
      this.gatherTarget.y = getTerrainHeight(worldPoint.x, worldPoint.z) + 0.55;
      this.scatterEnergy = 0;
    } else {
      // Clicking again scatters them naturally
      this.gatherActive = false;
      this.scatterEnergy = 1.0;
    }
    return this.gatherActive;
  }

  _initPointLights() {
    // 3 subtle dynamic PointLights for real-time bounce illumination on nearby grass & characters
    for (let i = 0; i < 3; i++) {
      const light = new THREE.PointLight('#b6f252', 0.45, 5.2, 2.0);
      this.scene.add(light);
      this.heroLights.push(light);
    }

    // Keep first 8 fireflies near the hill crest for grass shader illumination
    for (let i = 0; i < 8; i++) {
      const ff = this.fireflies[i];
      const angle = (i / 8) * Math.PI * 2;
      const dist = 1.6 + (i % 3) * 1.4;
      ff.basePos.x = Math.cos(angle) * dist * 1.4;
      ff.basePos.z = 2.0 + Math.sin(angle) * dist - 1.2;
      ff.basePos.y = getTerrainHeight(ff.basePos.x, ff.basePos.z) + 0.55 + (i % 2) * 0.45;
      this.heroData.push({ position: ff.position, intensity: 0 });
    }
  }

  update(elapsed, delta = 0.016) {
    const posAttr = this.geo.attributes.position;
    const sizeAttr = this.geo.attributes.aSize;
    const alphaAttr = this.geo.attributes.aAlpha;

    this.scatterEnergy = Math.max(0, this.scatterEnergy - delta * 0.45);
    const followRate = 1.0 - Math.exp(-delta * 2.4);

    for (let i = 0; i < this.activeCount; i++) {
      const ff = this.fireflies[i];

      // Organic 3D wandering motion
      const t = elapsed;
      let targetX = ff.basePos.x + Math.sin(t * ff.speedX + ff.phase) * ff.radius + Math.cos(t * 0.21 + ff.phase) * 0.5;
      let targetZ = ff.basePos.z + Math.cos(t * ff.speedZ + ff.phase * 1.3) * ff.radius;

      // Camera-visiting fireflies gently approach camera and drift back
      if (ff.isCameraVisitor && !this.gatherActive) {
        targetZ += Math.sin(t * 0.24 + ff.phase) * 1.45;
      }

      const minGround = getTerrainHeight(targetX, targetZ) + 0.22;
      let targetY = Math.max(
        minGround,
        ff.basePos.y + Math.sin(t * ff.speedY + ff.phase * 0.7) * 0.55
      );

      // Gentle gather around clicked grass point
      if (this.gatherActive) {
        const distToTarget = ff.basePos.distanceTo(this.gatherTarget);
        if (distToTarget < 11.5) {
          const orbitAngle = t * (0.45 + (i % 5) * 0.08) + ff.phase;
          const orbitRadius = 0.45 + (i % 7) * 0.22;
          targetX = this.gatherTarget.x + Math.cos(orbitAngle) * orbitRadius;
          targetZ = this.gatherTarget.z + Math.sin(orbitAngle) * orbitRadius;
          targetY = this.gatherTarget.y + Math.sin(t * 1.2 + ff.phase) * 0.35 + (i % 4) * 0.12;
        }
      } else if (this.scatterEnergy > 0.01) {
        const dx = ff.currentPos.x - this.gatherTarget.x;
        const dz = ff.currentPos.z - this.gatherTarget.z;
        const len = Math.hypot(dx, dz) || 1;
        targetX += (dx / len) * this.scatterEnergy * 2.4;
        targetZ += (dz / len) * this.scatterEnergy * 2.4;
        targetY += this.scatterEnergy * 0.65;
      }

      ff.currentPos.x += (targetX - ff.currentPos.x) * followRate;
      ff.currentPos.y += (targetY - ff.currentPos.y) * followRate;
      ff.currentPos.z += (targetZ - ff.currentPos.z) * followRate;

      // Shift trail history
      for (let k = this.trailLength - 1; k > 0; k--) {
        ff.trail[k].copy(ff.trail[k - 1]);
      }
      ff.position.copy(ff.currentPos);
      ff.trail[0].copy(ff.position);

      // Individual glow pulse + natural appear/disappear envelope
      const pulse = 0.55 + 0.45 * Math.sin(t * ff.pulseSpeed + ff.pulsePhase);
      const lifecycle = Math.sin(t * ff.cycleSpeed + ff.cyclePhase);
      const visibility = ff.isHero
        ? 0.45 + 0.55 * Math.max(0, lifecycle * 0.5 + 0.5)
        : THREE.MathUtils.smoothstep(lifecycle, -0.25, 0.45);

      const intensity = pulse * visibility;
      ff.intensity = intensity;

      if (i < 8) {
        this.heroData[i].position.copy(ff.position);
        this.heroData[i].intensity = intensity;
      }
      if (i < 3) {
        this.heroLights[i].position.copy(ff.position);
        this.heroLights[i].intensity = intensity * 0.65;
      }

      // Write head + fading trail points
      for (let k = 0; k < this.trailLength; k++) {
        const idx = i * this.trailLength + k;
        const p = ff.trail[k];
        const trailDecay = Math.pow(1.0 - k / this.trailLength, 1.85);

        posAttr.setXYZ(idx, p.x, p.y, p.z);
        sizeAttr.setX(idx, ff.baseSize * (0.45 + 0.55 * trailDecay));
        alphaAttr.setX(idx, intensity * trailDecay * (k === 0 ? 1.0 : 0.42));
      }
    }

    posAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;

    // Gentle drift for atmospheric motes
    if (this.moteGeo) {
      const mAttr = this.moteGeo.attributes.position;
      for (let i = 0; i < this.moteSeeds.length; i++) {
        const s = this.moteSeeds[i];
        mAttr.setXYZ(
          i,
          s.x + Math.sin(elapsed * s.speed + s.phase) * 0.65,
          s.y + Math.cos(elapsed * s.speed * 0.8 + s.phase) * 0.35,
          s.z + Math.cos(elapsed * s.speed * 0.7 + s.phase) * 0.55
        );
      }
      mAttr.needsUpdate = true;
    }
  }

  getHeroFireflies() {
    return this.heroData;
  }

  setIntroReveal(reveal) {
    this.uniforms.uFireflyReveal.value = reveal;
    if (this.moteMat) {
      this.moteMat.opacity = 0.28 * reveal;
    }
  }

  setQuality(level) {
    const counts = { low: 240, medium: 400, high: this.maxCount };
    this.activeCount = counts[level] ?? this.maxCount;
    this.geo.setDrawRange(0, this.activeCount * this.trailLength);
  }

  setPixelRatio(dpr) {
    this.uniforms.uPixelRatio.value = dpr;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
    if (this.moteGeo) this.moteGeo.dispose();
    if (this.moteMat) this.moteMat.dispose();
  }
}
