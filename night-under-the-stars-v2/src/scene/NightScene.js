import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { WindSystem } from '../utils/wind.js';
import { SkySystem } from './SkySystem.js';
import { TerrainSystem } from './TerrainSystem.js';
import { GrassSystem } from './GrassSystem.js';
import { CharacterSystem } from './CharacterSystem.js';
import { FireflySystem } from './FireflySystem.js';
import { StorySystem } from './StorySystem.js';

const CINEMATIC_VIGNETTE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.22 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Subtle filmic night color grading: soft navy shadow lift, gentle warm highlights
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      col += vec3(0.012, 0.018, 0.036) * (1.0 - smoothstep(0.0, 0.35, luma));
      col = mix(col, col * vec3(1.02, 1.01, 0.99), smoothstep(0.45, 0.95, luma));

      vec2 centered = vUv - 0.5;
      float dist = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.20, 0.75, dist) * uVignette;
      gl_FragColor = vec4(col * vig, tex.a);
    }
  `,
};

export class NightScene {
  constructor(container, initialQuality = 'high', options = {}) {
    this.container = container;
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.disposed = false;
    this.quality = initialQuality;
    this.onIntroProgress = options.onIntroProgress || null;
    this.onLoadProgress = options.onLoadProgress || null;
    this.onShowMessage = options.onShowMessage || null;
    this.onConstellationChange = options.onConstellationChange || null;
    this.onCharacterProject = options.onCharacterProject || null;
    this.reducedMotion = !!options.reducedMotion;

    // Pre-allocated scratch vectors for zero-GC render loop
    this._savedCamPos = new THREE.Vector3();
    this._desiredCamPos = new THREE.Vector3();
    this._ndcVec = new THREE.Vector2();
    this._projBoy = new THREE.Vector3();
    this._projGirl = new THREE.Vector3();

    this.fogColor = '#060c1f';
    this.fogDensity = 0.0072;

    // Camera modes (Landscape, Couple, Sky)
    this.cameraPresets = {
      landscape: {
        pos: new THREE.Vector3(0.15, 4.9, 6.9),
        target: new THREE.Vector3(0.45, 4.85, -12.0),
        minPolar: Math.PI * 0.22,
        maxPolar: Math.PI * 0.535,
      },
      couple: {
        pos: new THREE.Vector3(0.72, 4.15, 4.35),
        target: new THREE.Vector3(-0.05, 3.85, 2.05),
        minPolar: Math.PI * 0.25,
        maxPolar: Math.PI * 0.535,
      },
      sky: {
        pos: new THREE.Vector3(0.15, 4.35, 5.2),
        target: new THREE.Vector3(1.2, 13.5, -24.0),
        minPolar: Math.PI * 0.15,
        maxPolar: Math.PI * 0.72,
      },
    };
    this.cameraMode = 'landscape';
    this.defaultCamPos = this.cameraPresets.landscape.pos.clone();
    this.defaultTarget = this.cameraPresets.landscape.target.clone();
    this.activePresetPos = this.defaultCamPos.clone();
    this.activePresetTarget = this.defaultTarget.clone();

    this.isTransitioningCamera = false;
    this.cinematicMode = false;
    this.moonlightMode = false;
    this.moonlightBlend = 0;

    this.pointerNorm = new THREE.Vector2(0, 0);
    this.parallaxOffset = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = new THREE.Vector2();

    this._reportProgress(15, 'Initializing renderer & lighting...');
    this._initRenderer();
    this._initScene();
    this._initLighting();
    this._initPostProcessing();
    this._initControls();
    this._bindEvents();

    // Shared wind + scene subsystems
    this._reportProgress(35, 'Creating night sky & Milky Way...');
    this.windSystem = new WindSystem();
    this.skySystem = new SkySystem(this.scene);

    this._reportProgress(58, 'Sculpting hill, trees & meadow grass...');
    this.terrainSystem = new TerrainSystem(this.scene, this.windSystem);
    this.grassSystem = new GrassSystem(this.scene, this.windSystem, this.fogColor, this.fogDensity);

    this._reportProgress(80, 'Preparing characters & fireflies...');
    this.characterSystem = new CharacterSystem(this.scene, this.windSystem);
    this.fireflySystem = new FireflySystem(this.scene);
    this.storySystem = new StorySystem(this.scene, {
      config: options.storyConfig,
      onShowMessage: this.onShowMessage,
      onConstellationChange: this.onConstellationChange,
    });

    this._reportProgress(95, 'Calibrating moonlight...');
    this.setQuality(this.quality);
    this._initIntro();
    this._reportProgress(100, 'Ready');
    this._animate();
  }

  _reportProgress(percent, label) {
    if (this.onLoadProgress) {
      this.onLoadProgress(percent, label);
    }
  }

  _initIntro() {
    this.introDuration = 9.2;
    this.introElapsed = 0;

    this.introPosCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 7.6, -15.5),
      new THREE.Vector3(-1.4, 6.4, -5.0),
      new THREE.Vector3(-0.7, 5.1, 2.8),
      this.cameraPresets.landscape.pos.clone(),
    ]);

    this.introTargetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.5, 22.0, -70.0),
      new THREE.Vector3(0.8, 7.8, -32.0),
      new THREE.Vector3(0.35, 4.7, -11.0),
      this.cameraPresets.landscape.target.clone(),
    ]);

    if (this.reducedMotion) {
      this.introState = 'done';
      this.skySystem.setIntroReveal(1, 1, 1);
      this.fireflySystem.setIntroReveal(1);
      this.controls.enabled = true;
    } else {
      this.introState = 'running';
      this.controls.enabled = false;
      this.skySystem.setIntroReveal(0.04, 0.12, 0.0);
      this.fireflySystem.setIntroReveal(0.0);
      this.moonLight.intensity = 0.08;
      this.hemiLight.intensity = 0.14;
      this.coupleRim.intensity = 0.06;
      this.camera.position.copy(this.introPosCurve.getPoint(0));
      this.camera.lookAt(this.introTargetCurve.getPoint(0));
    }
  }

  skipIntro() {
    if (this.introState === 'done') return;
    this.introState = 'done';
    this.skySystem.setIntroReveal(1, 1, 1);
    this.fireflySystem.setIntroReveal(1);
    this.camera.position.copy(this.activePresetPos);
    this.controls.target.copy(this.activePresetTarget);
    this.controls.enabled = true;
    this.controls.update();
    if (this.onIntroProgress) this.onIntroProgress(this.introDuration, 'done');
  }

  enterExploreMode() {
    this.introState = 'done';
    this.controls.enabled = true;
    this.controls.target.copy(this.activePresetTarget);
    this.controls.update();
    if (this.onIntroProgress) this.onIntroProgress(this.introDuration, 'done');
  }

  _getDprForQuality(level) {
    const raw = window.devicePixelRatio || 1;
    if (level === 'low') return 1.0;
    if (level === 'medium') return Math.min(raw, 1.5);
    return Math.min(raw, 2.0);
  }

  _initRenderer() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const dpr = this._getDprForQuality(this.quality);

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#040814');
    this.scene.fog = new THREE.FogExp2(this.fogColor, this.fogDensity);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const aspect = width / height;
    const fov = aspect < 0.85 ? 62 : 52;

    this.camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 600);
    this.camera.position.copy(this.defaultCamPos);
  }

  _initLighting() {
    this.hemiLight = new THREE.HemisphereLight('#2a4278', '#080e1c', 0.65);
    this.scene.add(this.hemiLight);

    this.moonLight = new THREE.DirectionalLight('#b8ccf5', 1.48);
    this.moonLight.position.set(14, 42, -90);
    this.moonLight.castShadow = true;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 10;
    this.moonLight.shadow.camera.far = 160;
    this.moonLight.shadow.camera.left = -22;
    this.moonLight.shadow.camera.right = 22;
    this.moonLight.shadow.camera.top = 22;
    this.moonLight.shadow.camera.bottom = -22;
    this.moonLight.shadow.bias = -0.0006;
    this.scene.add(this.moonLight);

    const rimFill = new THREE.DirectionalLight('#5c6ba8', 0.36);
    rimFill.position.set(-8, 12, 14);
    this.scene.add(rimFill);

    // Subtle moonlit rim light behind/above the couple for clean silhouette separation
    this.coupleRim = new THREE.PointLight('#9ab6ff', 0.58, 4.2, 1.8);
    this.coupleRim.position.set(0.0, 4.5, 1.1);
    this.scene.add(this.coupleRim);
  }

  _initPostProcessing() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.26, // restrained strength so moon craters stay crisp
      0.50,
      0.86
    );
    this.composer.addPass(this.bloomPass);

    this.vignettePass = new ShaderPass(CINEMATIC_VIGNETTE_SHADER);
    this.composer.addPass(this.vignettePass);

    this.composer.addPass(new OutputPass());
  }

  _initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.45;
    this.controls.zoomSpeed = 0.65;

    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 26.0;
    this.controls.minPolarAngle = Math.PI * 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.535;
    this.controls.minAzimuthAngle = -Math.PI * 0.42;
    this.controls.maxAzimuthAngle = Math.PI * 0.42;
    this.controls.update();
  }

  _bindEvents() {
    this._onResize = () => this.handleResize();
    window.addEventListener('resize', this._onResize);

    this._onPointerMove = (e) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      this.pointerNorm.set(nx, ny);

      if (this.introState === 'done' && this.storySystem) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        this._ndcVec.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        this.raycaster.setFromCamera(this._ndcVec, this.camera);
        const storyHits = this.raycaster.intersectObjects(this.storySystem.getInteractiveMeshes(), false);
        this.renderer.domElement.style.cursor = storyHits.length > 0 ? 'pointer' : '';
      }
    };
    window.addEventListener('pointermove', this._onPointerMove, { passive: true });

    this._onPointerDown = (e) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown, { passive: true });

    this._onPointerUp = (e) => {
      if (this.introState !== 'done') return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 8) return; // Ignore camera orbit drags

      const rect = this.renderer.domElement.getBoundingClientRect();
      this._ndcVec.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      this.raycaster.setFromCamera(this._ndcVec, this.camera);

      // Check interactive story stars & memory points first
      const storyHits = this.raycaster.intersectObjects(this.storySystem.getInteractiveMeshes(), false);
      if (storyHits.length > 0 && this.storySystem.handleHit(storyHits[0].object)) {
        return;
      }

      const hits = this.raycaster.intersectObject(this.terrainSystem.terrainMesh, false);
      if (hits.length > 0) {
        this.fireflySystem.interactAt(hits[0].point);
      }
    };
    this.renderer.domElement.addEventListener('pointerup', this._onPointerUp);
  }

  setQuality(level) {
    this.quality = level;
    const dpr = this._getDprForQuality(level);
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = level !== 'low';
    this.moonLight.castShadow = level !== 'low';

    this.composer.setPixelRatio(dpr);
    this.composer.setSize(width, height);
    this.bloomPass.enabled = level !== 'low';
    this.vignettePass.enabled = level !== 'low';

    this.skySystem.setQuality(level);
    this.skySystem.setPixelRatio(dpr);
    this.grassSystem.setQuality(level);
    this.fireflySystem.setQuality(level);
    this.fireflySystem.setPixelRatio(dpr);
  }

  handleResize() {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const dpr = this._getDprForQuality(this.quality);

    this.camera.aspect = width / height;
    this.camera.fov = this.camera.aspect < 0.85 ? 62 : 52;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);

    this.skySystem.setPixelRatio(dpr);
    this.fireflySystem.setPixelRatio(dpr);
  }

  setCameraMode(mode) {
    const preset = this.cameraPresets[mode];
    if (!preset) return;
    this.cameraMode = mode;
    this.activePresetPos.copy(preset.pos);
    this.activePresetTarget.copy(preset.target);
    this.controls.minPolarAngle = preset.minPolar;
    this.controls.maxPolarAngle = preset.maxPolar;
    this.isTransitioningCamera = true;
  }

  resetCamera() {
    this.setCameraMode('landscape');
  }

  setCinematicMode(enabled) {
    this.cinematicMode = enabled;
    if (enabled) {
      this.isTransitioningCamera = false;
    }
  }

  setWindMode(mode) {
    this.windSystem.setMode(mode);
  }

  setMoonlightMode(enabled) {
    this.moonlightMode = enabled;
    this.skySystem.setMoonlightMode(enabled);
  }

  triggerShootingStar() {
    this.skySystem.triggerShootingStar(true);
  }

  resetConstellation() {
    this.storySystem.resetConstellation();
  }

  setStoryConfig(config) {
    this.storySystem.setConfig(config);
  }

  _animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._animate());

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Update shared wind & all scene subsystems
    this.windSystem.update(elapsed, delta);
    this.skySystem.update(elapsed, delta, this.camera);
    this.terrainSystem.update();
    this.characterSystem.update(elapsed);
    this.fireflySystem.update(elapsed, delta);
    this.grassSystem.update(this.fireflySystem.getHeroFireflies());
    this.storySystem.update(elapsed, delta, this.introState === 'done' ? 1.0 : 0.0);

    // Smooth Moonlight Mode & Intro Lighting Reveal
    let lightReveal = 1.0;
    if (this.introState === 'running') {
      this.introElapsed += delta;
      const tSec = this.introElapsed;
      const rawT = Math.min(1, tSec / this.introDuration);
      // Quintic ease-in-out for silky camera travel
      const easedT = rawT * rawT * rawT * (rawT * (rawT * 6 - 15) + 10);

      const smooth = (a, b, x) => {
        const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return u * u * (3 - 2 * u);
      };

      const skyReveal = 0.04 + 0.96 * smooth(0.0, 2.8, tSec);
      const starReveal = 0.12 + 0.88 * smooth(0.15, 2.2, tSec);
      const moonReveal = smooth(1.8, 4.8, tSec);
      const fireflyReveal = smooth(4.0, 7.4, tSec);
      lightReveal = 0.12 + 0.88 * smooth(1.8, 6.8, tSec);

      this.skySystem.setIntroReveal(skyReveal, starReveal, moonReveal);
      this.fireflySystem.setIntroReveal(fireflyReveal);

      const camPos = this.introPosCurve.getPoint(easedT);
      const camTarget = this.introTargetCurve.getPoint(easedT);
      this.camera.position.copy(camPos);
      this.controls.target.copy(camTarget);
      this.camera.lookAt(camTarget);

      if (this.onIntroProgress) {
        this.onIntroProgress(tSec, rawT >= 1 ? 'awaiting_explore' : 'running');
      }

      if (rawT >= 1) {
        this.introState = 'awaiting_explore';
      }
    }

    const targetMoon = this.moonlightMode ? 1.0 : 0.0;
    this.moonlightBlend += (targetMoon - this.moonlightBlend) * (1 - Math.exp(-delta * 2.0));
    this.moonLight.intensity = (1.48 + this.moonlightBlend * 0.92) * lightReveal;
    this.hemiLight.intensity = (0.65 + this.moonlightBlend * 0.28) * (0.2 + 0.8 * lightReveal);
    this.coupleRim.intensity = (0.58 + this.moonlightBlend * 0.36) * lightReveal;
    this.grassSystem.setMoonlightBoost(this.moonlightBlend);

    if (this.introState === 'done') {
      if (this.isTransitioningCamera) {
        this.camera.position.lerp(this.activePresetPos, 0.06);
        this.controls.target.lerp(this.activePresetTarget, 0.06);
        if (
          this.camera.position.distanceTo(this.activePresetPos) < 0.025 &&
          this.controls.target.distanceTo(this.activePresetTarget) < 0.025
        ) {
          this.camera.position.copy(this.activePresetPos);
          this.controls.target.copy(this.activePresetTarget);
          this.isTransitioningCamera = false;
        }
      } else if (this.cinematicMode) {
        const driftX = Math.sin(elapsed * 0.14) * 1.05;
        const driftY = Math.cos(elapsed * 0.11) * 0.2;
        this._desiredCamPos.set(
          this.activePresetPos.x + driftX,
          this.activePresetPos.y + driftY,
          this.activePresetPos.z + Math.sin(elapsed * 0.09) * 0.42
        );
        this.camera.position.lerp(this._desiredCamPos, 0.02);
        this.controls.target.lerp(this.activePresetTarget, 0.03);
      }

      this.controls.update();
    }

    // Subtle camera breathing + mouse parallax (non-intrusive, zero motion sickness)
    this.parallaxOffset.lerp(this.pointerNorm, 0.04);
    this._savedCamPos.copy(this.camera.position);
    const breathX = Math.sin(elapsed * 0.35) * 0.025;
    const breathY = Math.cos(elapsed * 0.45) * 0.032;

    if (this.introState === 'done' && !this.cinematicMode) {
      this.camera.position.x += this.parallaxOffset.x * 0.18 + breathX;
      this.camera.position.y += -this.parallaxOffset.y * 0.1 + breathY;
    } else if (this.introState === 'done') {
      this.camera.position.x += breathX;
      this.camera.position.y += breathY;
    }

    if (this.quality === 'low') {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }

    // Project character name anchor positions to 2D screen space
    if (this.onCharacterProject && this.introState === 'done') {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const boyRoot = this.characterSystem.boyRefs.root;
      const girlRoot = this.characterSystem.girlRefs.root;
      if (boyRoot && girlRoot) {
        this._projBoy.set(boyRoot.position.x - 0.06, boyRoot.position.y + 0.92, boyRoot.position.z);
        this._projGirl.set(girlRoot.position.x + 0.08, girlRoot.position.y + 0.86, girlRoot.position.z);
        this._projBoy.project(this.camera);
        this._projGirl.project(this.camera);

        this.onCharacterProject(
          {
            x: (this._projBoy.x * 0.5 + 0.5) * w,
            y: (-this._projBoy.y * 0.5 + 0.5) * h,
            visible: this._projBoy.z < 1 && this._projBoy.z > -1,
          },
          {
            x: (this._projGirl.x * 0.5 + 0.5) * w,
            y: (-this._projGirl.y * 0.5 + 0.5) * h,
            visible: this._projGirl.z < 1 && this._projGirl.z > -1,
          }
        );
      }
    }

    this.camera.position.copy(this._savedCamPos);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('pointermove', this._onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);

    this.controls.dispose();
    this.skySystem.dispose();
    this.terrainSystem.dispose();
    this.grassSystem.dispose();
    this.characterSystem.dispose();
    this.fireflySystem.dispose();
    this.storySystem.dispose();
    this.bloomPass.dispose();
    if (this.vignettePass.dispose) this.vignettePass.dispose();
    this.composer.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
