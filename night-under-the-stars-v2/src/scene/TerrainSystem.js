import * as THREE from 'three';
import { fbm2D, getTerrainHeight, mulberry32, noise2D } from '../utils/noise.js';

export class TerrainSystem {
  constructor(scene, windSystem) {
    this.scene = scene;
    this.windSystem = windSystem;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this._initTerrain();
    this._initMountains();
    this._initTreesAndBushes();
    this._initRocks();
    this._initWildflowers();
  }

  _initTerrain() {
    const size = 195;
    const segments = 156;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const lowColor = new THREE.Color('#091624');
    const midColor = new THREE.Color('#0f262c');
    const crestColor = new THREE.Color('#163536');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const t = THREE.MathUtils.clamp((y + 1.5) / 5.5, 0, 1);
      const variation = noise2D(x * 0.12, z * 0.12) * 0.16;
      const c = lowColor.clone().lerp(midColor, THREE.MathUtils.clamp(t * 1.15 + variation, 0, 1));
      if (t > 0.55) {
        c.lerp(crestColor, (t - 0.55) * 1.35);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.group.add(this.terrainMesh);
  }

  _initMountains() {
    const layers = [
      { z: -112, width: 360, baseHeight: 16, peakHeight: 24, seed: 1.7, baseCol: '#070f24', ridgeCol: '#122044' },
      { z: -158, width: 440, baseHeight: 24, peakHeight: 34, seed: 5.3, baseCol: '#09142e', ridgeCol: '#162752' },
      { z: -215, width: 540, baseHeight: 32, peakHeight: 46, seed: 9.8, baseCol: '#0d1a3a', ridgeCol: '#1b2e5e' },
    ];

    for (const layer of layers) {
      const segX = 160;
      const segZ = 18;
      const depth = 44;
      const geo = new THREE.PlaneGeometry(layer.width, depth, segX, segZ);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const cBase = new THREE.Color(layer.baseCol);
      const cRidge = new THREE.Color(layer.ridgeCol);

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const zLocal = pos.getZ(i);
        const ridgeEnvelope = 1.0 - Math.abs(zLocal / (depth * 0.5));
        const envelope = Math.pow(Math.max(0, ridgeEnvelope), 0.75);

        const n1 = 1.0 - Math.abs(fbm2D(x * 0.014 + layer.seed, layer.seed * 2.1, 4));
        const n2 = fbm2D(x * 0.045 - layer.seed, zLocal * 0.04, 3) * 0.25 + 0.25;
        const h = (layer.baseHeight * 0.35 + Math.pow(Math.max(0, n1), 1.65) * layer.peakHeight + n2 * 6.0) * envelope;

        pos.setY(i, h - 3.5);

        // Subtle aerial perspective haze along upper ridges
        const hFrac = THREE.MathUtils.clamp(h / (layer.peakHeight * 0.9), 0, 1);
        const col = cBase.clone().lerp(cRidge, hFrac);
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.96,
        metalness: 0.04,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0, 0, layer.z);
      this.group.add(mesh);
    }
  }

  _initTreesAndBushes() {
    const rand = mulberry32(99123);

    const treeSpecs = [
      { x: -13.5, z: -4.5, scale: 1.15 },
      { x: -17.2, z: 1.5, scale: 0.92 },
      { x: -21.0, z: -11.0, scale: 1.35 },
      { x: 14.5, z: -5.5, scale: 1.08 },
      { x: 18.8, z: -0.5, scale: 0.88 },
      { x: 22.5, z: -13.5, scale: 1.28 },
      { x: -9.5, z: -16.5, scale: 0.95 },
      { x: 10.5, z: -18.5, scale: 1.02 },
    ];

    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#1b1720',
      roughness: 0.94,
    });

    const leafMat = new THREE.MeshStandardMaterial({
      color: '#112930',
      roughness: 0.84,
      metalness: 0.05,
    });

    const wu = this.windSystem.uniforms;
    leafMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = wu.uTime;
      shader.uniforms.uWindStrength = wu.uWindStrength;
      shader.uniforms.uWindGust = wu.uWindGust;
      shader.uniforms.uWindDir = wu.uWindDir;
      shader.vertexShader = `
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindGust;
        uniform vec2 uWindDir;
      ` + shader.vertexShader;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 wp = modelMatrix * vec4(transformed, 1.0);
        float windFactor = 0.65 + uWindStrength * 0.55 + uWindGust * 0.45;
        float leafWind = (sin(uTime * 1.15 + wp.x * 0.45 + wp.z * 0.35) * 0.08
                       + cos(uTime * 2.15 + wp.y * 0.9) * 0.032) * windFactor;
        float heightMask = smoothstep(-0.3, 1.0, position.y + 0.5);
        transformed.x += leafWind * heightMask * uWindDir.x;
        transformed.z += leafWind * heightMask * uWindDir.y;
        `
      );
    };

    for (const spec of treeSpecs) {
      const tree = new THREE.Group();
      const groundY = getTerrainHeight(spec.x, spec.z);
      tree.position.set(spec.x, groundY - 0.15, spec.z);
      tree.scale.setScalar(spec.scale);
      tree.rotation.y = rand() * Math.PI * 2;

      const trunkHeight = 3.2 + rand() * 0.8;
      const trunkGeo = new THREE.CylinderGeometry(0.11, 0.24, trunkHeight, 8);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = trunkHeight * 0.5;
      trunk.rotation.z = (rand() - 0.5) * 0.08;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      tree.add(trunk);

      const clusterCount = 5;
      for (let c = 0; c < clusterCount; c++) {
        const radius = (0.85 + rand() * 0.55) * (1 - c * 0.08);
        const geo = new THREE.IcosahedronGeometry(radius, 1);
        const leafCluster = new THREE.Mesh(geo, leafMat);
        const angle = (c / clusterCount) * Math.PI * 2 + rand() * 0.5;
        const spread = c === 0 ? 0.1 : 0.65 + rand() * 0.45;
        leafCluster.position.set(
          Math.cos(angle) * spread,
          trunkHeight * 0.72 + c * 0.35 + rand() * 0.25,
          Math.sin(angle) * spread
        );
        leafCluster.scale.set(1.15, 0.78, 1.15);
        leafCluster.castShadow = true;
        leafCluster.receiveShadow = true;
        tree.add(leafCluster);
      }

      this.group.add(tree);
    }

    // Low moonlit bushes framing the hillside flanks
    const bushSpecs = [
      { x: -7.5, z: -2.0, scale: 0.75 },
      { x: -11.2, z: 3.2, scale: 0.9 },
      { x: 8.2, z: -3.5, scale: 0.8 },
      { x: 11.8, z: 2.5, scale: 0.85 },
      { x: -5.4, z: -10.5, scale: 0.72 },
      { x: 6.4, z: -11.8, scale: 0.78 },
    ];

    for (const b of bushSpecs) {
      const bush = new THREE.Group();
      const gy = getTerrainHeight(b.x, b.z);
      bush.position.set(b.x, gy - 0.08, b.z);
      bush.scale.setScalar(b.scale);
      for (let k = 0; k < 3; k++) {
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + rand() * 0.22, 1), leafMat);
        puff.position.set((k - 1) * 0.32, 0.22 + (k === 1 ? 0.12 : 0), (rand() - 0.5) * 0.25);
        puff.scale.set(1.2, 0.8, 1.1);
        puff.castShadow = true;
        puff.receiveShadow = true;
        bush.add(puff);
      }
      this.group.add(bush);
    }
  }

  _initRocks() {
    const rand = mulberry32(31415);
    const rockCount = 42;
    const rockGeo = new THREE.DodecahedronGeometry(0.28, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      color: '#1b2230',
      roughness: 0.9,
      metalness: 0.06,
    });

    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    while (placed < rockCount) {
      const r = 3.2 + rand() * 19;
      const angle = rand() * Math.PI * 2;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r - 3.0;
      if (Math.hypot(x, z - 2.2) < 2.2) continue;

      const y = getTerrainHeight(x, z);
      dummy.position.set(x, y - 0.06, z);
      dummy.rotation.set(rand() * 0.5, rand() * Math.PI * 2, rand() * 0.5);
      const sx = 0.6 + rand() * 1.25;
      const sy = 0.4 + rand() * 0.65;
      const sz = 0.6 + rand() * 1.15;
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      rocks.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    rocks.instanceMatrix.needsUpdate = true;
    this.group.add(rocks);
  }

  _initWildflowers() {
    const rand = mulberry32(88241);
    const flowerCount = 340;
    const flowerGeo = new THREE.ConeGeometry(0.032, 0.035, 5);
    flowerGeo.rotateX(Math.PI);

    const flowerMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.72,
      emissive: '#1e2845',
      emissiveIntensity: 0.35,
    });

    const wu = this.windSystem.uniforms;
    flowerMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = wu.uTime;
      shader.uniforms.uWindStrength = wu.uWindStrength;
      shader.uniforms.uWindDir = wu.uWindDir;
      shader.vertexShader = `
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uWindDir;
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 instPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 1.45 + instPos.x * 0.5 + instPos.z * 0.4) * 0.025 * (0.6 + uWindStrength * 0.6);
        transformed.x += sway * uWindDir.x;
        transformed.z += sway * uWindDir.y;
        `
      );
    };

    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    const palette = [
      new THREE.Color('#c8b6ff'), // soft lavender
      new THREE.Color('#f2e2b8'), // muted cream gold
      new THREE.Color('#9ec5ff'), // pale sky blue
      new THREE.Color('#e6b8d4'), // dusty rose
    ];

    const dummy = new THREE.Object3D();
    let placed = 0;
    while (placed < flowerCount) {
      const r = 1.1 + Math.pow(rand(), 0.75) * 18;
      const angle = rand() * Math.PI * 2;
      const x = Math.cos(angle) * r * 1.1;
      const z = Math.sin(angle) * r - 2.5;
      if (Math.hypot(x, z - 2.15) < 0.8) continue;

      const y = getTerrainHeight(x, z);
      dummy.position.set(x, y + 0.12 + rand() * 0.06, z);
      dummy.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI * 2, (rand() - 0.5) * 0.35);
      dummy.scale.setScalar(0.7 + rand() * 0.75);
      dummy.updateMatrix();
      flowers.setMatrixAt(placed, dummy.matrix);
      flowers.setColorAt(placed, palette[Math.floor(rand() * palette.length)]);
      placed++;
    }
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    this.group.add(flowers);
  }

  update() {
    // Wind uniforms are updated centrally by WindSystem
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}
