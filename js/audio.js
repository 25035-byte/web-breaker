(function () {
  "use strict";

  const WB = (window.WB = window.WB || {});

  const SCENES = {
    menu: {
      bpm: 72,
      bass: [45, null, null, null, 41, null, null, null, 43, null, null, null, 40, null, null, null],
      lead: [69, null, 72, null, 76, null, 72, null, 69, null, 67, null, 72, null, 76, null],
      pad: [57, 60, 64, 67],
      hatEvery: 4
    },
    game: {
      bpm: 112,
      bass: [45, null, 45, null, 48, null, 45, null, 43, null, 43, null, 41, null, 43, null],
      lead: [69, 72, null, 76, 74, null, 72, 69, 67, null, 69, 72, 76, null, 74, 72],
      pad: [57, 60, 64, 69],
      hatEvery: 2
    },
    boss: {
      bpm: 138,
      bass: [40, null, 40, 41, 40, null, 43, null, 40, null, 40, 43, 41, null, 40, null],
      lead: [76, null, 77, null, 82, null, 77, 76, 74, null, 76, 79, 77, null, 74, null],
      pad: [52, 55, 58, 64],
      hatEvery: 2
    }
  };

  function midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  class AudioEngine {
    constructor() {
      const settings = WB.Storage ? WB.Storage.getSettings() : { music: true, sfx: true };
      this.ctx = null;
      this.master = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.compressor = null;
      this.noiseBuffer = null;
      this.musicOn = settings.music !== false;
      this.sfxOn = settings.sfx !== false;
      this.scene = "menu";
      this.paused = false;
      this.step = 0;
      this.nextNoteTime = 0;
      this.schedulerTimer = 0;
      this.noiseCooldown = 0;
    }

    init() {
      if (this.ctx) return true;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;

      try {
        this.ctx = new AudioContextClass();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.72;

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -18;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 5;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.25;

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicOn ? 0.17 : 0;
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxOn ? 0.46 : 0;

        this.musicGain.connect(this.master);
        this.sfxGain.connect(this.master);
        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        this.noiseBuffer = this.createNoiseBuffer(1);
        return true;
      } catch (error) {
        this.ctx = null;
        return false;
      }
    }

    createNoiseBuffer(seconds) {
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    unlock() {
      if (!this.init()) return;
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (this.musicOn && !this.paused) this.startScheduler();
    }

    setMusicEnabled(enabled) {
      this.musicOn = Boolean(enabled);
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicGain.gain.setTargetAtTime(this.musicOn && !this.paused ? 0.17 : 0, this.ctx.currentTime, 0.05);
      }
      if (this.musicOn && !this.paused) {
        if (this.ctx) {
          this.unlock();
          this.startScheduler();
        }
      } else {
        this.stopScheduler();
      }
    }

    setSfxEnabled(enabled) {
      this.sfxOn = Boolean(enabled);
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.sfxOn ? 0.46 : 0, this.ctx.currentTime, 0.03);
      }
    }

    setScene(scene) {
      this.scene = SCENES[scene] ? scene : "game";
      if (this.ctx && this.musicOn && !this.paused) {
        this.startScheduler(true);
      }
    }

    setPaused(paused) {
      if (this.paused === paused) return;
      this.paused = paused;
      if (this.ctx && this.musicGain) {
        this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
        this.musicGain.gain.setTargetAtTime(paused ? 0.025 : 0.17, this.ctx.currentTime, 0.08);
      }
      if (paused) {
        this.stopScheduler();
      } else if (this.musicOn) {
        this.startScheduler();
      }
    }

    startScheduler(forceRestart) {
      if (!this.ctx || !this.musicOn || this.paused) return;
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      if (this.schedulerTimer && !forceRestart) return;
      if (this.schedulerTimer) window.clearInterval(this.schedulerTimer);
      this.step = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.06;
      this.schedulerTimer = window.setInterval(() => this.scheduleMusic(), 40);
      this.scheduleMusic();
    }

    stopScheduler() {
      if (this.schedulerTimer) {
        window.clearInterval(this.schedulerTimer);
        this.schedulerTimer = 0;
      }
    }

    scheduleMusic() {
      if (!this.ctx || !this.musicOn || this.paused) return;
      const scene = SCENES[this.scene] || SCENES.game;
      const stepDuration = 60 / scene.bpm / 2;
      const lookahead = 0.18;
      let guard = 0;

      while (this.nextNoteTime < this.ctx.currentTime + lookahead && guard < 32) {
        this.scheduleSceneStep(scene, this.step, this.nextNoteTime, stepDuration);
        this.nextNoteTime += stepDuration;
        this.step = (this.step + 1) % 16;
        guard += 1;
      }
    }

    scheduleSceneStep(scene, step, time, stepDuration) {
      const bassNote = scene.bass[step];
      if (bassNote !== null && bassNote !== undefined) {
        this.musicTone(midiToFreq(bassNote), time, stepDuration * 1.75, "sawtooth", 0.052, 340);
      }

      const leadNote = scene.lead[step];
      if (leadNote !== null && leadNote !== undefined) {
        this.musicTone(midiToFreq(leadNote + 12), time, stepDuration * 0.72, "triangle", 0.032, 3400);
      }

      if (step === 0 || step === 8) {
        scene.pad.forEach((note, index) => {
          this.musicTone(midiToFreq(note), time + index * 0.012, stepDuration * 6, "sine", 0.018, 1500);
        });
      }

      if (scene.hatEvery && step % scene.hatEvery === 0) {
        this.noise(time, 0.035, 0.016, "highpass", 7200, this.musicGain);
      }

      if (this.scene === "boss" && (step === 0 || step === 6 || step === 11)) {
        this.musicTone(midiToFreq(28), time, stepDuration * 0.6, "square", 0.04, 180);
      }
    }

    musicTone(freq, time, duration, type, volume, cutoff) {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(volume, time + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + duration + 0.03);
    }

    tone(freq, options) {
      if (!this.ctx || !this.sfxOn) return;
      const opts = options || {};
      const time = this.ctx.currentTime + (opts.delay || 0);
      const duration = opts.duration || 0.1;
      const volume = opts.volume !== undefined ? opts.volume : 0.12;
      const type = opts.type || "sine";
      const destination = opts.destination || this.sfxGain;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), time);
      if (opts.endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), time + duration);
      }

      filter.type = opts.filterType || "lowpass";
      filter.frequency.setValueAtTime(opts.filter || 6000, time);
      filter.Q.value = opts.q || 0.7;

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(volume, time + (opts.attack || 0.005));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(destination);
      osc.start(time);
      osc.stop(time + duration + 0.03);
    }

    noise(delay, duration, volume, filterType, frequency, destination) {
      if (!this.ctx || !this.noiseBuffer) return;
      const target = destination || this.sfxGain;
      if (target === this.sfxGain && !this.sfxOn) return;
      const time = this.ctx.currentTime + (delay || 0);
      const source = this.ctx.createBufferSource();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      source.buffer = this.noiseBuffer;
      filter.type = filterType || "lowpass";
      filter.frequency.setValueAtTime(frequency || 1000, time);
      gain.gain.setValueAtTime(volume || 0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(target);
      source.start(time);
      source.stop(time + duration + 0.02);
    }

    sequence(notes, options) {
      if (!this.ctx || !this.sfxOn) return;
      const opts = options || {};
      notes.forEach((note, index) => {
        this.tone(note, {
          delay: (opts.step || 0.06) * index,
          duration: opts.duration || 0.13,
          type: opts.type || "triangle",
          volume: opts.volume !== undefined ? opts.volume : 0.1
        });
      });
    }

    uiClick() {
      this.tone(580, { endFreq: 760, duration: 0.05, type: "square", volume: 0.045 });
    }

    uiBack() {
      this.tone(420, { endFreq: 250, duration: 0.09, type: "triangle", volume: 0.06 });
    }

    launch() {
      this.tone(150, { endFreq: 620, duration: 0.22, type: "triangle", volume: 0.12 });
      this.noise(0, 0.12, 0.035, "highpass", 2500);
    }

    paddleHit() {
      this.tone(210, { endFreq: 145, duration: 0.07, type: "square", volume: 0.075 });
    }

    wallHit() {
      this.tone(620, { endFreq: 480, duration: 0.035, type: "triangle", volume: 0.035 });
    }

    brickHit() {
      this.tone(300, { endFreq: 210, duration: 0.05, type: "square", volume: 0.045 });
    }

    brickBreak() {
      this.tone(620, { endFreq: 180, duration: 0.11, type: "triangle", volume: 0.08 });
      this.noise(0, 0.07, 0.045, "bandpass", 1600);
    }

    explosion() {
      this.noise(0, 0.34, 0.2, "lowpass", 700);
      this.tone(120, { endFreq: 38, duration: 0.34, type: "sawtooth", volume: 0.14 });
    }

    powerup() {
      this.sequence([523.25, 659.25, 783.99, 1046.5], { step: 0.055, duration: 0.15, volume: 0.08 });
    }

    laser() {
      this.tone(1350, { endFreq: 280, duration: 0.09, type: "sawtooth", volume: 0.065, filter: 4200 });
    }

    lifeLost() {
      this.tone(340, { endFreq: 55, duration: 0.55, type: "sawtooth", volume: 0.12, filter: 1000 });
      this.noise(0, 0.2, 0.06, "lowpass", 700);
    }

    levelClear() {
      this.sequence([523.25, 659.25, 783.99, 1046.5], { step: 0.09, duration: 0.28, volume: 0.1 });
      this.sequence([523.25, 659.25, 783.99], { step: 0.12, duration: 0.45, volume: 0.045 });
    }

    bossHit() {
      this.tone(95, { endFreq: 52, duration: 0.16, type: "square", volume: 0.13, filter: 450 });
      this.noise(0, 0.1, 0.08, "lowpass", 950);
    }

    bossWarning() {
      this.tone(330, { duration: 0.18, type: "square", volume: 0.075 });
      this.tone(262, { delay: 0.22, duration: 0.22, type: "square", volume: 0.075 });
    }

    bossPhase() {
      this.tone(180, { endFreq: 900, duration: 0.3, type: "sawtooth", volume: 0.1 });
      this.noise(0, 0.2, 0.07, "bandpass", 900);
    }

    gameOver() {
      this.sequence([392, 349.23, 293.66, 196], { step: 0.16, duration: 0.38, type: "sawtooth", volume: 0.08 });
      this.tone(65, { endFreq: 32, duration: 0.8, type: "sawtooth", volume: 0.1 });
    }

    victory() {
      this.sequence([523.25, 659.25, 783.99, 1046.5, 1318.5], { step: 0.12, duration: 0.4, volume: 0.09 });
      this.sequence([261.63, 329.63, 392, 523.25], { step: 0.16, duration: 0.65, volume: 0.045 });
    }

    achievement() {
      this.sequence([880, 1174.66, 1567.98], { step: 0.08, duration: 0.22, volume: 0.075 });
    }

    pause() {
      this.tone(500, { endFreq: 300, duration: 0.11, type: "triangle", volume: 0.05 });
    }
  }

  WB.AudioEngine = AudioEngine;
  WB.audio = new AudioEngine();
})();
