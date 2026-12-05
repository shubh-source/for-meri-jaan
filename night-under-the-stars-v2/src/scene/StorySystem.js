import * as THREE from 'three';
import { getTerrainHeight } from '../utils/noise.js';
import { DEFAULT_STORY_CONFIG } from '../config/storyConfig.js';

export class StorySystem {
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.config = callbacks.config || DEFAULT_STORY_CONFIG;
    this.onShowMessage = callbacks.onShowMessage || null;
    this.onConstellationChange = callbacks.onConstellationChange || null;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.interactiveMeshes = [];
    this.memoryOrbs = [];
    this.constellationStars = [];
    this.selectedStars = [];
    this.constellationLine = null;
    this.constellationPulse = 0;

    this.hiddenStarPulse = 0;

    this._initHiddenStar();
    this._initMemoryPoints();
    this._initConstellation();
  }

  _createSoftOrbTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 248, 220, 1)');
    grad.addColorStop(0.28, 'rgba(245, 216, 140, 0.72)');
    grad.addColorStop(0.65, 'rgba(155, 190, 255, 0.2)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    return new THREE.CanvasTexture(canvas);
  }

  _initHiddenStar() {
    const tex = this._createSoftOrbTexture();
    this.orbTexture = tex;

    // Invisible generous hit-sphere for easy clicking + visible glowing star sprite
    const hitGeo = new THREE.SphereGeometry(1.4, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hiddenStarHit = new THREE.Mesh(hitGeo, hitMat);
    this.hiddenStarHit.position.set(-16.5, 21.0, -54);
    this.hiddenStarHit.userData = { storyType: 'hiddenStar' };
    this.group.add(this.hiddenStarHit);
    this.interactiveMeshes.push(this.hiddenStarHit);

    const spriteMat = new THREE.SpriteMaterial({
      map: tex,
      color: '#ffe599',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    this.hiddenStarSprite = new THREE.Sprite(spriteMat);
    this.hiddenStarSprite.scale.set(2.8, 2.8, 1);
    this.hiddenStarHit.add(this.hiddenStarSprite);
  }

  _initMemoryPoints() {
    const specs = [
      {
        key: 'moon',
        pos: new THREE.Vector3(8.5, 20.5, -54),
        hitRadius: 1.5,
        spriteScale: 2.2,
        color: '#cfe2ff',
      },
      {
        key: 'fireflies',
        pos: new THREE.Vector3(2.2, getTerrainHeight(2.2, 0.1) + 0.95, 0.1),
        hitRadius: 0.42,
        spriteScale: 0.58,
        color: '#e9ff9e',
      },
      {
        key: 'hill',
        pos: new THREE.Vector3(-1.85, getTerrainHeight(-1.85, 1.35) + 0.52, 1.35),
        hitRadius: 0.40,
        spriteScale: 0.52,
        color: '#f5d88c',
      },
    ];

    for (const s of specs) {
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(s.hitRadius, 12, 12),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.copy(s.pos);
      hit.userData = { storyType: 'memoryPoint', key: s.key };
      this.group.add(hit);
      this.interactiveMeshes.push(hit);

      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.orbTexture,
          color: s.color,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      sprite.scale.set(s.spriteScale, s.spriteScale, 1);
      hit.add(sprite);

      this.memoryOrbs.push({ hit, sprite, baseY: s.pos.y, baseScale: s.spriteScale, phase: Math.random() * Math.PI * 2 });
    }
  }

  _initConstellation() {
    // 6 gentle arc stars in the upper sky
    const starPositions = [
      [-8.5, 14.5, -56],
      [-5.2, 17.0, -56],
      [-1.5, 18.2, -56],
      [2.2, 17.4, -56],
      [5.4, 15.2, -56],
      [7.8, 13.0, -56],
    ];

    starPositions.forEach((p, idx) => {
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 10, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.position.set(p[0], p[1], p[2]);
      hit.userData = { storyType: 'constellationStar', index: idx };
      this.group.add(hit);
      this.interactiveMeshes.push(hit);

      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.orbTexture,
          color: '#cad8ff',
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        })
      );
      sprite.scale.set(1.45, 1.45, 1);
      hit.add(sprite);

      this.constellationStars.push({ hit, sprite, selected: false, index: idx });
    });

    // Dynamic line connecting selected constellation stars
    const lineGeo = new THREE.BufferGeometry();
    const maxPts = starPositions.length;
    lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(maxPts * 3), 3));
    lineGeo.setDrawRange(0, 0);

    const lineMat = new THREE.LineBasicMaterial({
      color: '#ffe28a',
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });

    this.constellationLine = new THREE.Line(lineGeo, lineMat);
    this.constellationLine.frustumCulled = false;
    this.group.add(this.constellationLine);
  }

  setConfig(config) {
    this.config = config;
  }

  handleHit(mesh) {
    const data = mesh.userData;
    if (!data) return false;

    if (data.storyType === 'hiddenStar') {
      this.hiddenStarPulse = 1.0;
      if (this.onShowMessage) {
        this.onShowMessage(this.config.hiddenStar.label, this.config.hiddenStar.message, { isHiddenStar: true });
      }
      return true;
    }

    if (data.storyType === 'memoryPoint') {
      const item = this.config.memoryPoints[data.key];
      if (item && this.onShowMessage) {
        this.onShowMessage(item.label, item.message);
      }
      return true;
    }

    if (data.storyType === 'constellationStar') {
      const star = this.constellationStars[data.index];
      if (!star) return false;

      if (!star.selected) {
        star.selected = true;
        star.sprite.material.color.set('#ffe7a3');
        star.sprite.material.opacity = 1.0;
        this.selectedStars.push(star);
        this._updateConstellationLine();

        if (this.onConstellationChange) {
          this.onConstellationChange(this.selectedStars.length, this.constellationStars.length);
        }

        if (this.selectedStars.length === this.constellationStars.length) {
          this.constellationPulse = 1.0;
          if (this.onShowMessage) {
            this.onShowMessage('Constellation', this.config.constellation.completedMessage);
          }
        }
      }
      return true;
    }

    return false;
  }

  _updateConstellationLine() {
    const posAttr = this.constellationLine.geometry.attributes.position;
    for (let i = 0; i < this.selectedStars.length; i++) {
      const p = this.selectedStars[i].hit.position;
      posAttr.setXYZ(i, p.x, p.y, p.z);
    }
    posAttr.needsUpdate = true;
    this.constellationLine.geometry.setDrawRange(0, this.selectedStars.length);
    this.constellationLine.geometry.computeBoundingSphere();
  }

  resetConstellation() {
    this.selectedStars = [];
    this.constellationPulse = 0;
    for (const s of this.constellationStars) {
      s.selected = false;
      s.sprite.material.color.set('#cad8ff');
      s.sprite.material.opacity = 0.72;
    }
    this.constellationLine.geometry.setDrawRange(0, 0);
    if (this.onConstellationChange) {
      this.onConstellationChange(0, this.constellationStars.length);
    }
  }

  getInteractiveMeshes() {
    return this.interactiveMeshes;
  }

  update(elapsed, delta, reveal = 1.0) {
    this.group.visible = reveal > 0.05;
    if (!this.group.visible) return;

    this.hiddenStarPulse = Math.max(0, this.hiddenStarPulse - delta * 1.4);
    const hsScale = 2.6 + Math.sin(elapsed * 2.2) * 0.32 + this.hiddenStarPulse * 1.5;
    this.hiddenStarSprite.scale.set(hsScale, hsScale, 1);
    this.hiddenStarSprite.material.opacity = (0.75 + Math.sin(elapsed * 2.2) * 0.15) * reveal;

    for (const orb of this.memoryOrbs) {
      orb.hit.position.y = orb.baseY + Math.sin(elapsed * 1.3 + orb.phase) * 0.08;
      const sc = orb.baseScale * (0.92 + Math.sin(elapsed * 1.8 + orb.phase) * 0.12);
      orb.sprite.scale.set(sc, sc, 1);
      orb.sprite.material.opacity = (0.68 + Math.sin(elapsed * 1.8 + orb.phase) * 0.18) * reveal;
    }

    if (this.constellationPulse > 0) {
      this.constellationPulse = Math.max(0, this.constellationPulse - delta * 0.5);
    }
    for (const s of this.constellationStars) {
      const base = s.selected ? 1.85 + Math.sin(elapsed * 3.0 + s.index) * 0.22 + this.constellationPulse * 0.5 : 1.4 + Math.sin(elapsed * 1.5 + s.index) * 0.12;
      s.sprite.scale.set(base, base, 1);
    }
    this.constellationLine.material.opacity = (0.82 + this.constellationPulse * 0.18) * reveal;
  }

  dispose() {
    if (this.orbTexture) this.orbTexture.dispose();
    this.group.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
  }
}
