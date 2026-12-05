// Procedural Web Audio API night soundscape with separate Wind, Crickets, and Ambience volume controls.
// Sound is ALWAYS disabled on initial load until the user explicitly enables it.

const SESSION_KEY = 'night_stars_audio_volumes';

export class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.windGain = null;
    this.cricketsGain = null;
    this.padGain = null;

    this.isPlaying = false;
    this.cricketTimer = null;
    this.padNodes = [];
    this.windNode = null;

    this.volumes = this._loadSessionVolumes();
  }

  _loadSessionVolumes() {
    const defaults = { wind: 0.7, crickets: 0.65, music: 0.6 };
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        wind: typeof parsed.wind === 'number' ? parsed.wind : defaults.wind,
        crickets: typeof parsed.crickets === 'number' ? parsed.crickets : defaults.crickets,
        music: typeof parsed.music === 'number' ? parsed.music : defaults.music,
      };
    } catch {
      return defaults;
    }
  }

  _saveSessionVolumes() {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(this.volumes));
    } catch {
      // Ignore storage restrictions
    }
  }

  _initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      throw new Error('Web Audio API is not supported in this browser.');
    }

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.24 * this.volumes.wind;
    this.windGain.connect(this.masterGain);

    this.cricketsGain = this.ctx.createGain();
    this.cricketsGain.gain.value = this.volumes.crickets;
    this.cricketsGain.connect(this.masterGain);

    this.padGain = this.ctx.createGain();
    this.padGain.gain.value = 0.14 * this.volumes.music;
    this.padGain.connect(this.masterGain);

    this._setupWind();
    this._setupAmbientPad();
  }

  _setupWind() {
    const bufferSize = this.ctx.sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 0.85;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    noise.connect(filter);
    filter.connect(this.windGain);

    noise.start();
    lfo.start();
    this.windNode = { noise, lfo };
  }

  _setupAmbientPad() {
    const freqs = [146.83, 220.0, 277.18, 329.63, 440.0];
    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 620;
    padFilter.connect(this.padGain);

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;

      const oscGain = this.ctx.createGain();
      oscGain.gain.value = 0.16 / freqs.length;

      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.07 + idx * 0.023;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 0.8;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.detune);

      osc.connect(oscGain);
      oscGain.connect(padFilter);

      osc.start();
      lfo.start();
      this.padNodes.push(osc, lfo);
    });
  }

  _triggerCricketChirp() {
    if (!this.isPlaying || !this.ctx) return;

    const now = this.ctx.currentTime;
    const baseFreq = 4100 + Math.random() * 500;
    const pulses = 3 + Math.floor(Math.random() * 2);

    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.value = (Math.random() * 2 - 1) * 0.75;
      panner.connect(this.cricketsGain);
    }
    const dest = panner || this.cricketsGain;

    for (let p = 0; p < pulses; p++) {
      const t0 = now + p * 0.055;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, t0);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.018, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.042);

      osc.connect(gain);
      gain.connect(dest);

      osc.start(t0);
      osc.stop(t0 + 0.045);
    }

    const nextDelay = 900 + Math.random() * 2500;
    this.cricketTimer = window.setTimeout(() => this._triggerCricketChirp(), nextDelay);
  }

  setWindVolume(val) {
    this.volumes.wind = Math.max(0, Math.min(1, val));
    this._saveSessionVolumes();
    if (this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0.24 * this.volumes.wind, this.ctx.currentTime, 0.08);
    }
  }

  setCricketsVolume(val) {
    this.volumes.crickets = Math.max(0, Math.min(1, val));
    this._saveSessionVolumes();
    if (this.cricketsGain && this.ctx) {
      this.cricketsGain.gain.setTargetAtTime(this.volumes.crickets, this.ctx.currentTime, 0.08);
    }
  }

  setMusicVolume(val) {
    this.volumes.music = Math.max(0, Math.min(1, val));
    this._saveSessionVolumes();
    if (this.padGain && this.ctx) {
      this.padGain.gain.setTargetAtTime(0.14 * this.volumes.music, this.ctx.currentTime, 0.08);
    }
  }

  getVolumes() {
    return { ...this.volumes };
  }

  async toggle() {
    if (!this.isPlaying) {
      this._initContext();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.75, now + 1.2);

      this.isPlaying = true;
      this._triggerCricketChirp();
    } else {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      this.isPlaying = false;
      if (this.cricketTimer) {
        clearTimeout(this.cricketTimer);
        this.cricketTimer = null;
      }
    }
    return this.isPlaying;
  }

  dispose() {
    if (this.cricketTimer) {
      clearTimeout(this.cricketTimer);
      this.cricketTimer = null;
    }
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}
