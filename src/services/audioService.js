/**
 * Lightweight zero-dependency Web Audio synthesizer for retro hostel SFX & soft ambience.
 * Audio never starts automatically before a user gesture.
 */

class AudioService {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambienceGain = null;
    this.ambienceStarted = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlockAndStartAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceStarted) return;

    this.ambienceStarted = true;
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : 0.022;
    master.connect(ctx.destination);
    this.ambienceGain = master;

    // Gentle warm hostel room ceiling-fan hum (filtered soft pink-ish tone)
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i += 1) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 2.4;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    noise.connect(filter);
    filter.connect(master);
    noise.start();
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.ambienceGain && this.ctx) {
      this.ambienceGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.022,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  tone(freq, duration, { type = 'square', gain = 0.05, delay = 0, slideTo = null } = {}) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(sound) {
    if (this.muted) return;

    switch (sound) {
      case 'button':
        this.tone(520, 0.06, { type: 'square', gain: 0.035, slideTo: 660 });
        break;
      case 'type':
        // Soft mechanical typing burst
        this.tone(680, 0.035, { type: 'triangle', gain: 0.04, delay: 0 });
        this.tone(820, 0.035, { type: 'triangle', gain: 0.04, delay: 0.06 });
        this.tone(740, 0.04, { type: 'triangle', gain: 0.045, delay: 0.12 });
        break;
      case 'eat':
        this.tone(360, 0.08, { type: 'triangle', gain: 0.05, delay: 0, slideTo: 480 });
        this.tone(520, 0.1, { type: 'triangle', gain: 0.05, delay: 0.09, slideTo: 640 });
        break;
      case 'sleep':
        this.tone(392, 0.18, { type: 'sine', gain: 0.055, delay: 0, slideTo: 294 });
        this.tone(262, 0.24, { type: 'sine', gain: 0.05, delay: 0.14, slideTo: 196 });
        break;
      case 'notify':
        this.tone(880, 0.08, { type: 'square', gain: 0.035, delay: 0 });
        this.tone(1174, 0.12, { type: 'square', gain: 0.035, delay: 0.09 });
        break;
      case 'knock':
        this.tone(160, 0.06, { type: 'triangle', gain: 0.08, delay: 0, slideTo: 95 });
        this.tone(155, 0.06, { type: 'triangle', gain: 0.08, delay: 0.14, slideTo: 90 });
        this.tone(165, 0.07, { type: 'triangle', gain: 0.08, delay: 0.28, slideTo: 95 });
        break;
      case 'warn':
        this.tone(240, 0.12, { type: 'sawtooth', gain: 0.035, slideTo: 180 });
        break;
      case 'win':
        this.tone(523, 0.12, { type: 'square', gain: 0.04, delay: 0 });
        this.tone(659, 0.12, { type: 'square', gain: 0.04, delay: 0.11 });
        this.tone(784, 0.16, { type: 'square', gain: 0.045, delay: 0.22 });
        this.tone(1046, 0.28, { type: 'triangle', gain: 0.05, delay: 0.35 });
        break;
      case 'lose':
        this.tone(330, 0.18, { type: 'sawtooth', gain: 0.035, delay: 0, slideTo: 290 });
        this.tone(262, 0.28, { type: 'sawtooth', gain: 0.035, delay: 0.18, slideTo: 190 });
        break;
      default:
        break;
    }
  }
}

export const audioService = new AudioService();
