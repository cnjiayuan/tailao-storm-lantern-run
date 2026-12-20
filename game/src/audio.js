// All sound is synthesized in the browser: a puttering propeller engine,
// slipstream wind that rises with speed, soft chimes for gates and
// lanterns — and, new this round, a rain hiss that swells inside the
// storm cells and a low thunder roll that follows each lightning flash
// by a distance-honest delay.

export class NightAudio {
  constructor() {
    this.context = null;
    this.muted = false;
    this.lastThunderAt = -10;
  }

  ensureStarted() {
    if (this.context) {
      this.context.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    const ctx = new AudioCtor();
    this.context = ctx;

    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);

    this.engineLow = ctx.createOscillator();
    this.engineLow.type = 'sawtooth';
    this.engineHigh = ctx.createOscillator();
    this.engineHigh.type = 'square';
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineLow.connect(this.engineFilter);
    this.engineHigh.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.master);
    this.engineLow.start();
    this.engineHigh.start();

    const noiseLength = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i += 1) {
      samples[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = noiseBuffer;

    this.windSource = ctx.createBufferSource();
    this.windSource.buffer = noiseBuffer;
    this.windSource.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windSource.start();

    // Rain: a second noise voice, high-passed so it hisses rather than
    // roars, silent outside the cells.
    this.rainSource = ctx.createBufferSource();
    this.rainSource.buffer = noiseBuffer;
    this.rainSource.loop = true;
    this.rainSource.playbackRate.value = 1.31;
    this.rainFilter = ctx.createBiquadFilter();
    this.rainFilter.type = 'highpass';
    this.rainFilter.frequency.value = 2600;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = 0;
    this.rainSource.connect(this.rainFilter);
    this.rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.master);
    this.rainSource.start();
  }

  followFlight(throttle, speed, flying, stormDepth = 0) {
    if (!this.context) return;
    const now = this.context.currentTime;
    const rpm = 52 + throttle * 68 + (flying ? 14 : 0);
    this.engineLow.frequency.setTargetAtTime(rpm, now, 0.08);
    this.engineHigh.frequency.setTargetAtTime(rpm * 1.5 + 2, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(320 + throttle * 620, now, 0.1);
    const engineLevel = flying && !this.muted ? 0.055 + throttle * 0.05 : 0;
    this.engineGain.gain.setTargetAtTime(engineLevel, now, 0.12);
    const windLevel = flying && !this.muted ? Math.min(0.14, speed / 900) : 0;
    this.windGain.gain.setTargetAtTime(windLevel, now, 0.2);
    this.windFilter.frequency.setTargetAtTime(420 + speed * 7, now, 0.2);
    const rainLevel = flying && !this.muted ? stormDepth * 0.12 : 0;
    this.rainGain.gain.setTargetAtTime(rainLevel, now, 0.3);
  }

  gateChime(finalGate = false) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const start = ctx.currentTime;
    const notes = finalGate ? [784, 988, 1175, 1568] : [988, 1319];
    notes.forEach((frequency, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = start + index * 0.09;
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.16, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.55);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(at);
      osc.stop(at + 0.6);
    });
  }

  // A lantern answers with a single wooden-tick-and-bell note, pitched a
  // little higher for each one collected in a row.
  lanternChime(streak = 0) {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const start = ctx.currentTime;
    const base = 1319 * Math.pow(1.059, Math.min(streak, 8));
    for (const [frequency, at, level] of [[base, 0, 0.12], [base * 1.5, 0.05, 0.06]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start + at);
      gain.gain.exponentialRampToValueAtTime(level, start + at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + at + 0.4);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(start + at);
      osc.stop(start + at + 0.45);
    }
  }

  // Thunder: filtered noise with a slow swell, called a beat after the
  // renderer flashes. Rate-limited so a busy sky does not stack rolls.
  thunder() {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    if (now - this.lastThunderAt < 4) return;
    this.lastThunderAt = now;
    const ctx = this.context;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(70, now + 1.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.9);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(now);
    source.stop(now + 2);
  }

  touchdownThud() {
    if (!this.context || this.muted) return;
    const ctx = this.context;
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, start);
    osc.frequency.exponentialRampToValueAtTime(38, start + 0.4);
    gain.gain.setValueAtTime(0.3, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(start);
    osc.stop(start + 0.5);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
