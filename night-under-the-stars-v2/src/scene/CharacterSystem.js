import * as THREE from 'three';
import { getTerrainHeight, mulberry32 } from '../utils/noise.js';

export class CharacterSystem {
  constructor(scene, windSystem) {
    this.scene = scene;
    this.windSystem = windSystem;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.boyRefs = {};
    this.girlRefs = {};

    this._createBoy();
    this._createGirl();
  }

  /**
   * Fabric shader: WindSystem-driven organic cloth ripples + soft velvet/cotton moonlight rim.
   */
  _applyClothShader(material, amplitude = 0.014, freq = 1.5, rimColor = [0.46, 0.58, 0.86], rimStrength = 0.24) {
    const wu = this.windSystem.uniforms;
    material.onBeforeCompile = (shader) => {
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
        float clothMask = smoothstep(-0.08, 0.36, position.y + 0.18);
        float amp = ${amplitude.toFixed(4)} * (0.65 + uWindStrength * 0.55 + uWindGust * 0.45);
        float ripple = sin(uTime * ${freq.toFixed(2)} + position.y * 7.2 + position.x * 4.5) * amp;
        transformed.x += ripple * clothMask * uWindDir.x;
        transformed.z += cos(uTime * ${(freq * 1.18).toFixed(2)} + position.y * 5.4) * amp * 0.72 * clothMask * uWindDir.y;
        `
      );
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.5);
        gl_FragColor.rgb += vec3(${rimColor[0]}, ${rimColor[1]}, ${rimColor[2]}) * rim * ${rimStrength.toFixed(2)};
        #include <dithering_fragment>
        `
      );
    };
  }

  /**
   * Anisotropic-sheen hair shader with per-lock phase (via vertex color.r) so
   * individual hair sections move with slightly different timing in the wind.
   */
  _applyHairShader(material, amplitude = 0.036, speed = 1.7, rimStrength = 0.24) {
    const wu = this.windSystem.uniforms;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = wu.uTime;
      shader.uniforms.uWindStrength = wu.uWindStrength;
      shader.uniforms.uWindGust = wu.uWindGust;
      shader.uniforms.uWindDir = wu.uWindDir;
      shader.vertexShader = `
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindGust;
        uniform vec2 uWindDir;
        varying float vStrandUvY;
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vStrandUvY = uv.y;
        // uv.y = 0 at root, 1 at feathered tip
        float tipWeight = pow(clamp(uv.y, 0.0, 1.0), 1.65);
        float lockPhase = uv.x * 6.2831;
        float windFactor = 0.60 + uWindStrength * 0.55 + uWindGust * 0.55;
        float wave1 = sin(uTime * ${speed.toFixed(2)} + lockPhase + uv.y * 3.8);
        float wave2 = cos(uTime * ${(speed * 1.43).toFixed(2)} + lockPhase * 1.3 + uv.y * 4.5);
        transformed.x += (wave1 * 0.65 + 0.35) * ${amplitude.toFixed(4)} * windFactor * tipWeight * uWindDir.x;
        transformed.z += (wave2 * 0.55 + 0.25) * ${(amplitude * 0.85).toFixed(4)} * windFactor * tipWeight * uWindDir.y;
        transformed.y += abs(wave1) * 0.008 * windFactor * tipWeight;
        `
      );
      shader.fragmentShader = `
        varying float vStrandUvY;
      ` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPosition);
        float rim = pow(1.0 - abs(dot(n, v)), 2.4);
        // Soft silky anisotropic-like moonlight band across hair curve
        float sheenBand = exp(-pow((vStrandUvY - 0.38) * 3.8, 2.0)) * 0.14;
        float tipSheen = smoothstep(0.5, 1.0, vStrandUvY) * 0.06;
        gl_FragColor.rgb += vec3(0.46, 0.58, 0.86) * (rim * ${rimStrength.toFixed(2)} + sheenBand + tipSheen);
        #include <dithering_fragment>
        `
      );
    };
  }

  /**
   * Builds a 3D sculpted, cross-sectionally curved, tapered hair lock mesh
   * along a CatmullRomCurve3. uv.y = 0 at root, 1 at tip; uv.x encodes lock phase.
   */
  _createTaperedHairLock(curve, baseWidth, tipWidth, thickness, phaseSeed = 0, segments = 12) {
    const crossSegs = 4; // curved 3D ribbon profile (5 verts across width)
    const vertCount = (segments + 1) * (crossSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices = [];

    const upRef = new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3();
    const binormal = new THREE.Vector3();
    const normal = new THREE.Vector3();

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const pt = curve.getPointAt(t);
      curve.getTangentAt(t, tangent).normalize();

      binormal.crossVectors(tangent, upRef);
      if (binormal.lengthSq() < 0.001) {
        binormal.set(1, 0, 0);
      } else {
        binormal.normalize();
      }
      normal.crossVectors(binormal, tangent).normalize();

      // Smooth root-to-tip taper
      const width = THREE.MathUtils.lerp(baseWidth, tipWidth, Math.pow(t, 0.85));
      const thick = thickness * (1.0 - t * 0.78);

      for (let j = 0; j <= crossSegs; j++) {
        const u = j / crossSegs - 0.5; // -0.5 .. +0.5
        const arch = Math.cos(u * Math.PI) * thick;
        const idx = i * (crossSegs + 1) + j;

        positions[idx * 3] = pt.x + binormal.x * (u * width) + normal.x * arch;
        positions[idx * 3 + 1] = pt.y + binormal.y * (u * width) + normal.y * arch;
        positions[idx * 3 + 2] = pt.z + binormal.z * (u * width) + normal.z * arch;

        uvs[idx * 2] = phaseSeed;
        uvs[idx * 2 + 1] = t;
      }
    }

    for (let i = 0; i < segments; i++) {
      for (let j = 0; j < crossSegs; j++) {
        const a = i * (crossSegs + 1) + j;
        const b = a + 1;
        const c = (i + 1) * (crossSegs + 1) + j;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds a sculpted, non-symmetric anatomical torso with shoulder slope,
   * spinal curvature, ribcage, waist taper, and organic diagonal fabric folds.
   */
  _createAnatomicalTorso({ height, widthScale, depthScale, waistPinch, shoulderWidth, foldAmp = 0.008 }) {
    const radialSegs = 32;
    const heightSegs = 20;
    const geo = new THREE.CylinderGeometry(1, 1, height, radialSegs, heightSegs, false);
    geo.translate(0, height * 0.5, 0);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = THREE.MathUtils.clamp(y / height, 0, 1);
      const angle = Math.atan2(z, x);
      const r = Math.hypot(x, z);

      if (r < 0.001) {
        pos.setY(i, y);
        continue;
      }

      // Natural human torso profile (hips -> waist -> ribcage -> broad shoulders -> collar)
      let profile = 1.0;
      if (t < 0.35) {
        profile = THREE.MathUtils.lerp(1.02, waistPinch, t / 0.35);
      } else if (t < 0.78) {
        profile = THREE.MathUtils.lerp(waistPinch, shoulderWidth, (t - 0.35) / 0.43);
      } else {
        profile = THREE.MathUtils.lerp(shoulderWidth, 0.44, Math.pow((t - 0.78) / 0.22, 1.3));
      }

      // Subtle spinal S-curve & scapula/chest shaping
      const spineOffsetZ = Math.sin(t * Math.PI) * -0.018;
      const backCrease = Math.exp(-Math.pow(Math.abs(angle - Math.PI * 0.5), 2) * 3.5) * -0.012 * Math.sin(t * Math.PI);

      // Diagonal natural fabric folds near waist & underarms
      const fold1 = Math.sin(angle * 4.0 + t * 11.0) * foldAmp * (1.0 - Math.abs(t - 0.35) * 1.4);
      const fold2 = Math.cos(angle * 6.0 - t * 8.5) * foldAmp * 0.6;

      const nx = (x / r) * (profile + fold1 + fold2) * widthScale;
      const nz = (z / r) * (profile + fold1 * 0.7 + backCrease) * depthScale + spineOffsetZ;

      pos.setXYZ(i, nx, y, nz);
    }

    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds an anatomical human head with cranium, occipital curve, jawline,
   * cheekbones, subtle brow/nose ridge, and ears.
   */
  _createAnatomicalHead(skinMat, scale = 1.0) {
    const headGroup = new THREE.Group();
    const geo = new THREE.SphereGeometry(0.114 * scale, 32, 24);
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const yn = y / (0.114 * scale); // -1 (chin) .. +1 (crown)
      const zn = z / (0.114 * scale); // -1 (face) .. +1 (occiput/back)

      // Cranium wider at temples, narrower at jaw
      if (yn < 0.05) {
        const jawTaper = THREE.MathUtils.lerp(1.0, 0.72, Math.pow(-Math.min(0, yn), 0.9));
        x *= jawTaper;
      }

      // Occipital curve at back of skull (+Z)
      if (zn > 0.1 && yn < -0.2) {
        z *= 0.84;
      } else if (zn > 0.2 && yn > 0.0) {
        z *= 1.06; // Natural rounded back of skull
      }

      // Subtle chin & nose bridge toward -Z (facing sky/moon)
      if (zn < -0.5 && yn < -0.25) {
        z *= 1.08;
      }
      if (zn < -0.82 && Math.abs(x) < 0.018 * scale && yn > -0.25 && yn < 0.22) {
        z -= 0.012 * scale; // Subtle nose bridge
      }

      pos.setXYZ(i, x * 0.90, y * 1.08, z * 0.98);
    }
    geo.computeVertexNormals();

    const headMesh = new THREE.Mesh(geo, skinMat);
    headMesh.position.y = 0.132 * scale;
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    headGroup.add(headMesh);

    // Sculpted ears
    const earGeo = new THREE.SphereGeometry(0.020 * scale, 12, 10);
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, skinMat);
      ear.scale.set(0.45, 1.25, 0.72);
      ear.position.set(side * 0.102 * scale, 0.122 * scale, 0.008 * scale);
      ear.rotation.z = side * -0.14;
      ear.rotation.y = side * 0.22;
      headGroup.add(ear);
    }

    return headGroup;
  }

  /**
   * Builds a tapered, naturally creased limb along a 3D curve (with fabric folds if clothed).
   */
  _createSculptedLimb(points, rStart, rMid, rEnd, foldAmp = 0.004, tubularSegments = 18) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const radialSegs = 14;
    const geo = new THREE.TubeGeometry(curve, tubularSegments, 1.0, radialSegs, false);
    const pos = geo.attributes.position;
    const ringSize = radialSegs + 1;

    for (let i = 0; i <= tubularSegments; i++) {
      const t = i / tubularSegments;
      const center = curve.getPointAt(t);
      const radius = t < 0.5
        ? THREE.MathUtils.lerp(rStart, rMid, t * 2.0)
        : THREE.MathUtils.lerp(rMid, rEnd, (t - 0.5) * 2.0);

      // Subtle elbow/knee fabric creases near t=0.5
      const crease = Math.sin(t * 24.0) * foldAmp * Math.exp(-Math.pow((t - 0.5) * 3.5, 2.0));

      for (let j = 0; j < ringSize; j++) {
        const idx = i * ringSize + j;
        if (idx >= pos.count) continue;
        const vx = pos.getX(idx) - center.x;
        const vy = pos.getY(idx) - center.y;
        const vz = pos.getZ(idx) - center.z;
        const r = radius + crease;
        pos.setXYZ(idx, center.x + vx * r, center.y + vy * r, center.z + vz * r);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  _createBoy() {
    const rand = mulberry32(2048);
    const boy = new THREE.Group();
    const bx = -0.25;
    const bz = 2.2;
    const by = getTerrainHeight(bx, bz);
    boy.position.set(bx, by + 0.02, bz);
    boy.rotation.y = -0.10;
    this.group.add(boy);

    const skinMat = new THREE.MeshStandardMaterial({
      color: '#cfa082',
      roughness: 0.64,
      metalness: 0.02,
    });
    const jacketMat = new THREE.MeshStandardMaterial({
      color: '#203052', // Deep midnight slate-navy cotton jacket
      roughness: 0.84,
      metalness: 0.03,
    });
    this._applyClothShader(jacketMat, 0.011, 1.45, [0.46, 0.58, 0.88], 0.25);

    const collarMat = new THREE.MeshStandardMaterial({ color: '#141e35', roughness: 0.9 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: '#141b2d', roughness: 0.88 });
    this._applyClothShader(jeansMat, 0.004, 1.2, [0.35, 0.45, 0.72], 0.14);

    const shoeMat = new THREE.MeshStandardMaterial({ color: '#1f2433', roughness: 0.82 });

    // Two subtle hair tones for natural depth
    const hairMatBase = new THREE.MeshStandardMaterial({
      color: '#1b161c',
      roughness: 0.62,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    this._applyHairShader(hairMatBase, 0.018, 2.0, 0.24);

    const hairMatHighlight = new THREE.MeshStandardMaterial({
      color: '#282028',
      roughness: 0.58,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    this._applyHairShader(hairMatHighlight, 0.021, 2.2, 0.28);

    // Seated pelvis & weight grounded on grass
    const hips = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 16), jeansMat);
    hips.scale.set(1.08, 0.62, 0.96);
    hips.position.set(0, 0.082, 0);
    hips.castShadow = true;
    hips.receiveShadow = true;
    boy.add(hips);

    // Sculpted bent jeans with knee creases + sneakers
    const leftLeg = new THREE.Mesh(
      this._createSculptedLimb([[-0.095, 0.09, -0.02], [-0.135, 0.18, -0.21], [-0.155, 0.02, -0.38]], 0.075, 0.062, 0.048, 0.005),
      jeansMat
    );
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;
    boy.add(leftLeg);

    const rightLeg = new THREE.Mesh(
      this._createSculptedLimb([[0.095, 0.09, -0.02], [0.135, 0.16, -0.23], [0.145, 0.01, -0.40]], 0.075, 0.062, 0.048, 0.005),
      jeansMat
    );
    rightLeg.castShadow = true;
    rightLeg.receiveShadow = true;
    boy.add(rightLeg);

    const shoeGeo = new THREE.CapsuleGeometry(0.04, 0.08, 6, 12);
    const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
    shoeL.rotation.x = Math.PI * 0.42;
    shoeL.position.set(-0.16, 0.012, -0.42);
    boy.add(shoeL);
    const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
    shoeR.rotation.x = Math.PI * 0.42;
    shoeR.position.set(0.15, 0.005, -0.44);
    boy.add(shoeR);

    // Upper body pivot for breathing
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.125, 0);
    boy.add(torsoPivot);

    // Anatomical jacket torso with folds
    const torsoGeo = this._createAnatomicalTorso({
      height: 0.46,
      widthScale: 0.162,
      depthScale: 0.118,
      waistPinch: 0.92,
      shoulderWidth: 1.12,
      foldAmp: 0.011,
    });
    const torso = new THREE.Mesh(torsoGeo, jacketMat);
    torso.rotation.x = -0.08;
    torso.castShadow = true;
    torso.receiveShadow = true;
    torsoPivot.add(torso);

    // Layered jacket collar & soft folded hood
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.026, 12, 24), collarMat);
    collar.position.set(0, 0.44, 0.018);
    collar.rotation.x = Math.PI * 0.48;
    torsoPivot.add(collar);

    const hood = new THREE.Mesh(new THREE.TorusGeometry(0.114, 0.042, 14, 24, Math.PI * 1.45), jacketMat);
    hood.position.set(0, 0.40, 0.068);
    hood.rotation.x = Math.PI * 0.44;
    hood.rotation.z = -Math.PI * 0.22;
    hood.castShadow = true;
    torsoPivot.add(hood);

    // Seamless tapered arms (started inside shoulder volume so no ball joints)
    const leftArm = new THREE.Mesh(
      this._createSculptedLimb([[-0.155, 0.37, 0.005], [-0.235, 0.19, 0.06], [-0.30, -0.01, 0.12]], 0.058, 0.047, 0.036, 0.004),
      jacketMat
    );
    leftArm.castShadow = true;
    leftArm.receiveShadow = true;
    torsoPivot.add(leftArm);

    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    leftHand.scale.set(0.95, 0.72, 1.18);
    leftHand.position.set(-0.30, -0.02, 0.12);
    torsoPivot.add(leftHand);

    const rightArm = new THREE.Mesh(
      this._createSculptedLimb([[0.155, 0.37, 0.005], [0.215, 0.21, -0.08], [0.165, 0.10, -0.22]], 0.058, 0.047, 0.036, 0.004),
      jacketMat
    );
    rightArm.castShadow = true;
    rightArm.receiveShadow = true;
    torsoPivot.add(rightArm);

    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), skinMat);
    rightHand.position.set(0.165, 0.095, -0.23);
    torsoPivot.add(rightHand);

    // Head & neck pivot
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.455, 0.012);
    torsoPivot.add(headPivot);

    // Trapezius-blended neck (wider base tapering smoothly into skull)
    const neckGeo = new THREE.CylinderGeometry(0.044, 0.062, 0.11, 16);
    const neck = new THREE.Mesh(neckGeo, skinMat);
    neck.position.y = 0.03;
    neck.castShadow = true;
    headPivot.add(neck);

    headPivot.add(this._createAnatomicalHead(skinMat, 1.02));

    // Boy's natural layered hairstyle (38 sculpted tapered 3D hair locks + subtle inner volume)
    const innerScalp = new THREE.Mesh(
      new THREE.SphereGeometry(0.118, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMatBase
    );
    innerScalp.scale.set(0.92, 1.06, 1.0);
    innerScalp.position.set(0, 0.142, 0.01);
    innerScalp.rotation.x = -0.22;
    headPivot.add(innerScalp);

    // Crown, back & side tapered hair locks
    for (let i = 0; i < 38; i++) {
      const tier = i % 3;
      const frac = (i / 37) - 0.5;
      const azimuth = frac * Math.PI * 1.32; // Wrap naturally from left temple -> back -> right temple
      const rootY = 0.225 - tier * 0.035 + (rand() - 0.5) * 0.015;
      const rootR = 0.072 + tier * 0.024;

      const rx = Math.sin(azimuth) * rootR;
      const rz = Math.cos(azimuth) * rootR + 0.012;

      const len = 0.115 + (1 - Math.abs(frac)) * 0.035 - tier * 0.012;
      const out = 0.022 + (rand() - 0.5) * 0.012;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx * 0.85, rootY + 0.015, rz * 0.85),
        new THREE.Vector3(Math.sin(azimuth) * (rootR + out), rootY - len * 0.45, Math.cos(azimuth) * (rootR + out) + 0.018),
        new THREE.Vector3(Math.sin(azimuth + 0.08) * (rootR + out * 0.65), rootY - len, Math.cos(azimuth + 0.08) * (rootR + out * 0.65) + 0.012),
      ]);

      const lockGeo = this._createTaperedHairLock(
        curve,
        0.044 - tier * 0.005,
        0.006,
        0.016 - tier * 0.003,
        rand(),
        10
      );
      const lock = new THREE.Mesh(lockGeo, tier === 1 ? hairMatHighlight : hairMatBase);
      lock.castShadow = true;
      headPivot.add(lock);
    }

    headPivot.rotation.x = 0.24;
    headPivot.rotation.z = -0.04;

    this.boyRefs = { root: boy, torsoPivot, headPivot };
  }

  _createGirl() {
    const rand = mulberry32(4096);
    const girl = new THREE.Group();
    const gx = 0.16;
    const gz = 2.22;
    const gy = getTerrainHeight(gx, gz);
    girl.position.set(gx, gy + 0.02, gz);
    girl.rotation.y = 0.14;
    girl.rotation.z = 0.11;
    this.group.add(girl);

    const skinMat = new THREE.MeshStandardMaterial({
      color: '#d8ab8e',
      roughness: 0.62,
      metalness: 0.02,
    });
    const dressMat = new THREE.MeshStandardMaterial({
      color: '#43264d', // Rich plum-violet fabric
      roughness: 0.80,
      metalness: 0.04,
    });
    this._applyClothShader(dressMat, 0.015, 1.45, [0.48, 0.58, 0.88], 0.26);

    const dupattaMat = new THREE.MeshStandardMaterial({
      color: '#885484',
      roughness: 0.58,
      metalness: 0.06,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });

    const wu = this.windSystem.uniforms;
    dupattaMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = wu.uTime;
      shader.uniforms.uWindStrength = wu.uWindStrength;
      shader.uniforms.uWindGust = wu.uWindGust;
      shader.uniforms.uWindDir = wu.uWindDir;
      shader.vertexShader = `
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uWindGust;
        uniform vec2 uWindDir;
        varying vec2 vDupattaUv;
      ` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vDupattaUv = uv;
        float trail = smoothstep(0.05, 1.0, uv.x);
        float windAmp = 0.68 + uWindStrength * 0.55 + uWindGust * 0.52;
        float w1 = sin(uTime * 1.65 - uv.x * 5.8 + uv.y * 2.5);
        float w2 = cos(uTime * 2.45 - uv.x * 8.2);
        transformed.y += (w1 * 0.052 + w2 * 0.020) * windAmp * trail;
        transformed.x += (w1 * 0.038 + 0.055) * windAmp * trail * uWindDir.x;
        transformed.z += w2 * 0.032 * windAmp * trail * uWindDir.y;
        `
      );
      shader.fragmentShader = `
        varying vec2 vDupattaUv;
      ` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.3);
        // Subtle woven golden-silver edge border along dupatta edges
        float edgeBorder = smoothstep(0.41, 0.48, abs(vDupattaUv.y - 0.5)) * 0.22;
        gl_FragColor.rgb += vec3(0.50, 0.58, 0.86) * rim * 0.28 + vec3(0.72, 0.62, 0.45) * edgeBorder;
        #include <dithering_fragment>
        `
      );
    };

    // Two hair tones for rich multi-layered hair depth
    const hairMatBase = new THREE.MeshStandardMaterial({
      color: '#140f17',
      roughness: 0.58,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    this._applyHairShader(hairMatBase, 0.040, 1.68, 0.26);

    const hairMatOuter = new THREE.MeshStandardMaterial({
      color: '#211826',
      roughness: 0.54,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    this._applyHairShader(hairMatOuter, 0.048, 1.85, 0.30);

    // Sculpted flowing skirt with natural asymmetric folds resting on grass
    const skirtGeo = this._createAnatomicalTorso({
      height: 0.24,
      widthScale: 0.21,
      depthScale: 0.22,
      waistPinch: 0.68,
      shoulderWidth: 0.64,
      foldAmp: 0.018,
    });
    const skirt = new THREE.Mesh(skirtGeo, dressMat);
    skirt.position.set(0, 0.0, -0.02);
    skirt.castShadow = true;
    skirt.receiveShadow = true;
    girl.add(skirt);

    // Tucked knees under dress
    const kneeL = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), dressMat);
    kneeL.position.set(-0.088, 0.085, -0.21);
    girl.add(kneeL);
    const kneeR = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), dressMat);
    kneeR.position.set(0.088, 0.078, -0.23);
    girl.add(kneeR);

    // Upper body pivot
    const torsoPivot = new THREE.Group();
    torsoPivot.position.set(0, 0.155, 0);
    torsoPivot.rotation.z = 0.08;
    girl.add(torsoPivot);

    // Anatomical feminine bodice with natural waist & soft folds
    const torsoGeo = this._createAnatomicalTorso({
      height: 0.42,
      widthScale: 0.132,
      depthScale: 0.098,
      waistPinch: 0.84,
      shoulderWidth: 1.04,
      foldAmp: 0.008,
    });
    const torso = new THREE.Mesh(torsoGeo, dressMat);
    torso.rotation.x = -0.05;
    torso.castShadow = true;
    torso.receiveShadow = true;
    torsoPivot.add(torso);

    // Seamless tapered arms
    const leftArm = new THREE.Mesh(
      this._createSculptedLimb([[-0.125, 0.34, 0.005], [-0.165, 0.19, -0.06], [-0.115, 0.08, -0.17]], 0.043, 0.034, 0.026, 0.003),
      dressMat
    );
    leftArm.castShadow = true;
    torsoPivot.add(leftArm);

    const rightArm = new THREE.Mesh(
      this._createSculptedLimb([[0.125, 0.34, 0.005], [0.175, 0.18, -0.05], [0.105, 0.07, -0.18]], 0.043, 0.034, 0.026, 0.003),
      dressMat
    );
    rightArm.castShadow = true;
    torsoPivot.add(rightArm);

    // Flowing silk dupatta (40x14) draped over shoulder onto grass
    const dupattaGeo = new THREE.PlaneGeometry(0.98, 0.36, 40, 14);
    const dPos = dupattaGeo.attributes.position;
    for (let i = 0; i < dPos.count; i++) {
      const u = Math.max(0, Math.min(1, (dPos.getX(i) + 0.49) / 0.98));
      const v = dPos.getY(i);
      const curveX = u * 0.44 + Math.sin(u * Math.PI) * 0.06;
      const curveY = 0.36 - Math.pow(u, 1.15) * 0.52;
      const curveZ = 0.085 + u * 0.35 + v * 0.34;
      dPos.setXYZ(i, curveX, curveY, curveZ);
    }
    dupattaGeo.computeVertexNormals();
    const dupatta = new THREE.Mesh(dupattaGeo, dupattaMat);
    dupatta.position.set(0.02, 0.02, 0);
    dupatta.castShadow = true;
    dupatta.receiveShadow = true;
    torsoPivot.add(dupatta);

    // Head & neck pivot (resting softly on boy's right shoulder)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.405, 0.008);
    torsoPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.10, 16), skinMat);
    neck.position.y = 0.025;
    neck.castShadow = true;
    headPivot.add(neck);

    headPivot.add(this._createAnatomicalHead(skinMat, 0.94));

    // Girl's natural long flowing hair (sculpted parted inner volume + 48 tapered 3D cascading wave locks)
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.112, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.64),
      hairMatBase
    );
    hairCrown.scale.set(0.92, 1.07, 1.0);
    hairCrown.position.set(0, 0.135, 0.01);
    hairCrown.rotation.x = -0.20;
    headPivot.add(hairCrown);

    const lockCount = 48;
    for (let i = 0; i < lockCount; i++) {
      const tier = i % 3; // 0: inner dense layer, 1: mid wave layer, 2: outer lighter strands
      const frac = i / (lockCount - 1) - 0.5; // -0.5 .. +0.5
      const azimuth = frac * Math.PI * 1.18;

      const rootY = 0.21 - tier * 0.02 + (rand() - 0.5) * 0.012;
      const rootR = 0.088 + tier * 0.012;
      const len = (0.42 + (1 - Math.abs(frac) * 1.2) * 0.11) * (tier === 2 ? 0.94 : 1.0);

      const rx = Math.sin(azimuth) * rootR;
      const rz = Math.cos(azimuth) * rootR + 0.012;
      const waveAmp = 0.024 + tier * 0.008;
      const waveDir = (rand() - 0.5) * 0.035;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rx * 0.85, rootY, rz * 0.85),
        new THREE.Vector3(rx * 1.12, rootY - len * 0.30, rz * 1.15 + 0.025),
        new THREE.Vector3(rx * 1.18 + waveDir, rootY - len * 0.65, rz * 1.18 + 0.045 + waveAmp),
        new THREE.Vector3(rx * 1.08 + waveDir * 1.4, rootY - len, rz * 1.12 + 0.055),
      ]);

      const lockGeo = this._createTaperedHairLock(
        curve,
        tier === 0 ? 0.052 : tier === 1 ? 0.042 : 0.028,
        0.005,
        tier === 0 ? 0.014 : 0.010,
        rand(),
        14
      );
      const lock = new THREE.Mesh(lockGeo, tier === 2 ? hairMatOuter : hairMatBase);
      lock.castShadow = true;
      headPivot.add(lock);
    }

    headPivot.rotation.x = 0.22;
    headPivot.rotation.z = 0.28;

    this.girlRefs = { root: girl, torsoPivot, headPivot };
  }

  update(elapsed) {
    // Boy subtle breathing & organic non-robotic stargazing movement
    if (this.boyRefs.torsoPivot) {
      const breathB = Math.sin(elapsed * 1.12) * 0.7 + Math.sin(elapsed * 0.53) * 0.3;
      this.boyRefs.torsoPivot.scale.set(1 + breathB * 0.011, 1 + breathB * 0.015, 1 + breathB * 0.014);
      this.boyRefs.headPivot.rotation.x = 0.24 + Math.sin(elapsed * 0.34) * 0.028 + Math.sin(elapsed * 0.13) * 0.016;
      this.boyRefs.headPivot.rotation.y = Math.sin(elapsed * 0.19 + 0.5) * 0.048;
    }

    // Girl subtle breathing & head resting peacefully on his shoulder
    if (this.girlRefs.torsoPivot) {
      const breathG = Math.sin(elapsed * 1.22 + 1.4) * 0.7 + Math.sin(elapsed * 0.57 + 0.9) * 0.3;
      this.girlRefs.torsoPivot.scale.set(1 + breathG * 0.010, 1 + breathG * 0.014, 1 + breathG * 0.013);
      this.girlRefs.headPivot.rotation.x = 0.22 + Math.sin(elapsed * 0.40 + 1.1) * 0.016;
      this.girlRefs.headPivot.rotation.y = Math.sin(elapsed * 0.23 + 2.2) * 0.020;
      this.girlRefs.headPivot.rotation.z = 0.28 + Math.sin(elapsed * 0.55 + 0.8) * 0.010;
    }
  }

  dispose() {
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}
