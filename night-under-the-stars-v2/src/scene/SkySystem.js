import * as THREE from 'three';
import {
  SKY_DOME_VERTEX,
  SKY_DOME_FRAGMENT,
  STARFIELD_VERTEX,
  STARFIELD_FRAGMENT,
  MOON_VERTEX,
  MOON_FRAGMENT,
  MOON_HALO_VERTEX,
  MOON_HALO_FRAGMENT,
  MOON_RAYS_FRAGMENT,
  CLOUD_VERTEX,
  CLOUD_FRAGMENT,
} from '../shaders/skyShaders.js';
import { mulberry32 } from '../utils/noise.js';

export class SkySystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.moonPosition = new THREE.Vector3(18, 64, -195);
    this.moonDirection = this.moonPosition.clone().normalize();

    this.maxStars = 9000;
    this.clouds = [];
    this.shootingStars = [];
    this.nextShootingStarTime = 2.5;
    this.haloBoost = 0;
    this.targetHaloBoost = 0;

    this._initSkyDome();
    this._initStars();
    this._initMoon();
    this._initClouds();
    this._initShootingStars();
  }

  _initSkyDome() {
    const geo = new THREE.SphereGeometry(420, 48, 32);
    this.skyUniforms = {
      uTime: { value: 0 },
      uMoonDir: { value: this.moonDirection.clone() },
      uSkyReveal: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: SKY_DOME_VERTEX,
      fragmentShader: SKY_DOME_FRAGMENT,
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
    });

    this.skyDome = new THREE.Mesh(geo, mat);
    this.group.add(this.skyDome);
  }

  _initStars() {
    const rand = mulberry32(42077);
    const totalStars = this.maxStars;

    const positions = new Float32Array(totalStars * 3);
    const sizes = new Float32Array(totalStars);
    const phases = new Float32Array(totalStars);
    const speeds = new Float32Array(totalStars);
    const brightness = new Float32Array(totalStars);
    const colors = new Float32Array(totalStars * 3);

    const palette = [
      new THREE.Color('#cad8ff'),
      new THREE.Color('#eef2ff'),
      new THREE.Color('#fff5e0'),
      new THREE.Color('#ffe0a8'),
      new THREE.Color('#9ec2ff'),
      new THREE.Color('#ffd2b8'),
    ];

    const galacticAxis = new THREE.Vector3(0.82, 0.55, 0.16).normalize();
    const tangentA = new THREE.Vector3(0, 1, 0).cross(galacticAxis).normalize();
    const tangentB = galacticAxis.clone().cross(tangentA).normalize();
    const tmpVec = new THREE.Vector3();

    // Interleave layers so setDrawRange(0, count) preserves balanced sky coverage at all quality levels
    for (let i = 0; i < totalStars; i++) {
      const mod = i % 10;
      const isHero = mod === 0 && rand() < 0.35;
      const isMilkyWayStar = mod >= 5;
      let dir;

      if (isMilkyWayStar) {
        const theta = rand() * Math.PI * 2;
        const spread = (rand() + rand() - 1.0) * 0.24;
        dir = tmpVec
          .set(0, 0, 0)
          .addScaledVector(tangentA, Math.cos(theta))
          .addScaledVector(tangentB, Math.sin(theta))
          .addScaledVector(galacticAxis, spread)
          .normalize();
        if (dir.y < -0.05) dir.y = Math.abs(dir.y);
      } else {
        const u = rand();
        const v = rand();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(1 - v * 0.96);
        dir = tmpVec.set(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
      }

      const radius = 365 + rand() * 35;
      positions[i * 3] = dir.x * radius;
      positions[i * 3 + 1] = dir.y * radius;
      positions[i * 3 + 2] = dir.z * radius;

      if (isHero) {
        sizes[i] = 4.0 + rand() * 2.8;
        brightness[i] = 0.78 + rand() * 0.22;
      } else if (isMilkyWayStar) {
        sizes[i] = 1.05 + rand() * 1.95;
        brightness[i] = 0.36 + rand() * 0.58;
      } else {
        sizes[i] = 1.35 + rand() * 2.35;
        brightness[i] = 0.48 + rand() * 0.50;
      }

      phases[i] = rand() * Math.PI * 2;
      speeds[i] = 0.55 + rand() * 2.25;

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aBrightness', new THREE.BufferAttribute(brightness, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uStarReveal: { value: 1.0 },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: STARFIELD_VERTEX,
      fragmentShader: STARFIELD_FRAGMENT,
      uniforms: this.starUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.starPoints = new THREE.Points(geo, mat);
    this.group.add(this.starPoints);
  }

  _initMoon() {
    const moonGeo = new THREE.SphereGeometry(14.5, 48, 48);
    this.moonUniforms = {
      uMoonReveal: { value: 1.0 },
    };
    const moonMat = new THREE.ShaderMaterial({
      vertexShader: MOON_VERTEX,
      fragmentShader: MOON_FRAGMENT,
      uniforms: this.moonUniforms,
      fog: false,
    });

    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.position.copy(this.moonPosition);
    this.moonMesh.renderOrder = 1;
    this.group.add(this.moonMesh);

    const haloGeo = new THREE.PlaneGeometry(90, 90);
    this.haloUniforms = {
      uHaloBoost: { value: 0 },
      uMoonReveal: { value: 1.0 },
    };
    const haloMat = new THREE.ShaderMaterial({
      vertexShader: MOON_HALO_VERTEX,
      fragmentShader: MOON_HALO_FRAGMENT,
      uniforms: this.haloUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });

    this.moonHalo = new THREE.Mesh(haloGeo, haloMat);
    this.moonHalo.position.copy(this.moonPosition);
    this.moonHalo.renderOrder = 1;
    this.group.add(this.moonHalo);

    // Subtle volumetric light rays filtering past the moon
    const raysGeo = new THREE.PlaneGeometry(135, 135);
    this.raysUniforms = {
      uTime: { value: 0 },
      uMoonReveal: { value: 1.0 },
      uHaloBoost: { value: 0 },
    };
    const raysMat = new THREE.ShaderMaterial({
      vertexShader: MOON_HALO_VERTEX,
      fragmentShader: MOON_RAYS_FRAGMENT,
      uniforms: this.raysUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    this.moonRays = new THREE.Mesh(raysGeo, raysMat);
    this.moonRays.position.copy(this.moonPosition);
    this.moonRays.renderOrder = 1;
    this.group.add(this.moonRays);
  }

  _initClouds() {
    // Positioned slightly in front of the moon (+Z relative to moonPosition) so wisps pass across the moon's face
    const cloudConfigs = [
      { offset: new THREE.Vector3(-14, -2, 22), scale: [78, 22], speed: 0.52, phase: 0.4, seed: 1.2, opacity: 0.34 },
      { offset: new THREE.Vector3(18, 5, 25), scale: [86, 24], speed: -0.38, phase: 2.1, seed: 4.8, opacity: 0.28 },
      { offset: new THREE.Vector3(0, -10, 28), scale: [96, 22], speed: 0.28, phase: 4.3, seed: 8.5, opacity: 0.22 },
      { offset: new THREE.Vector3(-75, -18, 12), scale: [120, 26], speed: 0.18, phase: 1.1, seed: 12.4, opacity: 0.16 },
      { offset: new THREE.Vector3(72, -16, 15), scale: [115, 24], speed: -0.22, phase: 3.6, seed: 16.9, opacity: 0.15 },
    ];

    for (const cfg of cloudConfigs) {
      const geo = new THREE.PlaneGeometry(cfg.scale[0], cfg.scale[1]);
      const uniforms = {
        uTime: { value: 0 },
        uSeed: { value: cfg.seed },
        uOpacity: { value: cfg.opacity },
        uMoonPos: { value: this.moonPosition.clone() },
      };

      const mat = new THREE.ShaderMaterial({
        vertexShader: CLOUD_VERTEX,
        fragmentShader: CLOUD_FRAGMENT,
        uniforms,
        transparent: true,
        depthWrite: false,
        fog: false,
      });

      const mesh = new THREE.Mesh(geo, mat);
      const basePos = this.moonPosition.clone().add(cfg.offset);
      mesh.position.copy(basePos);
      mesh.renderOrder = 2;
      this.group.add(mesh);

      this.clouds.push({ mesh, uniforms, basePos, speed: cfg.speed, phase: cfg.phase });
    }
  }

  _initShootingStars() {
    const poolSize = 4;
    const trailParticles = 40;
    for (let i = 0; i < poolSize; i++) {
      const segments = 24;
      const positions = new Float32Array(segments * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color('#fff4d6'),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const line = new THREE.Line(geo, mat);
      line.visible = false;
      this.group.add(line);

      // Fading particle trail along the meteor's path
      const pPos = new Float32Array(trailParticles * 3);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      const pMat = new THREE.PointsMaterial({
        color: new THREE.Color('#ffe8b3'),
        size: 1.35,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const particles = new THREE.Points(pGeo, pMat);
      particles.visible = false;
      this.group.add(particles);

      this.shootingStars.push({
        line,
        geo,
        mat,
        particles,
        pGeo,
        pMat,
        trailParticles,
        active: false,
        age: 0,
        duration: 1.15,
        start: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        segments,
      });
    }
  }

  triggerShootingStar(manual = false) {
    const slot = this.shootingStars.find((s) => !s.active) || this.shootingStars[0];
    if (!slot) return;

    const startX = manual ? (Math.random() - 0.5) * 90 : (Math.random() - 0.5) * 210;
    const startY = manual ? 72 + Math.random() * 28 : 75 + Math.random() * 65;
    const startZ = manual ? -185 - Math.random() * 35 : -180 - Math.random() * 80;

    slot.start.set(startX, startY, startZ);
    const dirX = (startX > 0 ? -1 : 1) * (62 + Math.random() * 48);
    const dirY = -(24 + Math.random() * 24);
    const dirZ = (Math.random() - 0.5) * 18;
    slot.velocity.set(dirX, dirY, dirZ);

    slot.age = 0;
    slot.duration = manual ? 1.25 : 0.9 + Math.random() * 0.55;
    slot.active = true;
    slot.line.visible = true;
    slot.particles.visible = true;
  }

  setMoonlightMode(enabled) {
    this.targetHaloBoost = enabled ? 1.0 : 0.0;
  }

  setIntroReveal(skyReveal, starReveal, moonReveal) {
    this.skyUniforms.uSkyReveal.value = skyReveal;
    this.starUniforms.uStarReveal.value = starReveal;
    this.moonUniforms.uMoonReveal.value = moonReveal;
    this.haloUniforms.uMoonReveal.value = moonReveal;
    this.raysUniforms.uMoonReveal.value = moonReveal;
  }

  update(elapsed, delta, camera) {
    this.skyUniforms.uTime.value = elapsed;
    this.starUniforms.uTime.value = elapsed;

    this.haloBoost += (this.targetHaloBoost - this.haloBoost) * (1 - Math.exp(-delta * 2.0));
    this.haloUniforms.uHaloBoost.value = this.haloBoost;
    this.raysUniforms.uTime.value = elapsed;
    this.raysUniforms.uHaloBoost.value = this.haloBoost;

    if (camera) {
      this.moonHalo.quaternion.copy(camera.quaternion);
      this.moonRays.quaternion.copy(camera.quaternion);
      this.moonMesh.lookAt(camera.position);
    }

    for (const c of this.clouds) {
      c.uniforms.uTime.value = elapsed;
      const drift = Math.sin(elapsed * 0.045 * c.speed + c.phase) * 24.0;
      c.mesh.position.x = c.basePos.x + drift;
      if (camera) c.mesh.quaternion.copy(camera.quaternion);
    }

    if (elapsed >= this.nextShootingStarTime) {
      this.triggerShootingStar(false);
      this.nextShootingStarTime = elapsed + 5.0 + Math.random() * 7.0;
    }

    for (const s of this.shootingStars) {
      if (!s.active) continue;
      s.age += delta;
      const t = s.age / s.duration;
      if (t >= 1) {
        s.active = false;
        s.line.visible = false;
        s.particles.visible = false;
        continue;
      }

      const posAttr = s.geo.attributes.position;
      const tailSpan = 0.16;
      for (let i = 0; i < s.segments; i++) {
        const frac = i / (s.segments - 1);
        const sampleT = Math.max(0, t - frac * tailSpan);
        posAttr.setXYZ(
          i,
          s.start.x + s.velocity.x * sampleT,
          s.start.y + s.velocity.y * sampleT,
          s.start.z + s.velocity.z * sampleT
        );
      }
      posAttr.needsUpdate = true;

      // Update particle trail along meteor wake
      const pAttr = s.pGeo.attributes.position;
      for (let p = 0; p < s.trailParticles; p++) {
        const pFrac = p / (s.trailParticles - 1);
        const sampleT = Math.max(0, t - pFrac * 0.28);
        const jitter = Math.sin(p * 12.9898 + elapsed * 3.0) * 0.55 * pFrac;
        pAttr.setXYZ(
          p,
          s.start.x + s.velocity.x * sampleT + jitter,
          s.start.y + s.velocity.y * sampleT + jitter * 0.6,
          s.start.z + s.velocity.z * sampleT
        );
      }
      pAttr.needsUpdate = true;

      const fade = Math.sin(t * Math.PI);
      s.mat.opacity = fade * 0.94;
      s.pMat.opacity = fade * 0.58;
    }
  }

  setQuality(level) {
    const counts = { low: 3200, medium: 6000, high: this.maxStars };
    const count = counts[level] ?? this.maxStars;
    this.starPoints.geometry.setDrawRange(0, count);
  }

  setPixelRatio(dpr) {
    this.starUniforms.uPixelRatio.value = dpr;
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}
