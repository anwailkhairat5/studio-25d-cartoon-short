/**
 * Procedural Web Audio SFX & Urban Ambience Synthesizer for the 11.5s City Story.
 * Zero external MP3 dependencies — plays crisp SFX cues cleanly on browser playback!
 */
export class StorySFXEngine {
  private ctx: AudioContext | null = null;
  private ambienceGain: GainNode | null = null;
  private ambienceNode: AudioBufferSourceNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  startCityAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambienceNode) return;

    // Warm filtered pink-ish noise simulating soft evening city breeze & distant traffic hum
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.025 * white) / 1.025;
      data[i] = last * 2.2;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + 0.6);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.ambienceNode = src;
    this.ambienceGain = gain;
  }

  stopCityAmbience() {
    if (this.ambienceGain && this.ctx) {
      try {
        this.ambienceGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.2);
      } catch {
        // ignore
      }
    }
    if (this.ambienceNode) {
      try {
        this.ambienceNode.stop();
        this.ambienceNode.disconnect();
      } catch {
        // ignore
      }
      this.ambienceNode = null;
    }
  }

  playBeatCue(beatId: string) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (beatId === "beat1_establishing") {
      // Soft car whoosh + rhythmic footsteps
      this.playWhoosh(ctx, now + 0.25, 0.75, 0.08);
      for (let i = 0; i < 4; i++) {
        this.playFootstep(ctx, now + 0.35 + i * 0.42);
      }
    } else if (beatId === "beat2_twoshot") {
      // Bright cheerful sparkle chime arpeggio
      [587.33, 783.99, 1046.5].forEach((freq, idx) => {
        this.playTone(ctx, freq, now + idx * 0.085, 0.28, "triangle", 0.09);
      });
    } else if (beatId === "beat3_raka_shock") {
      // Comic shock thud + pop!
      this.playThud(ctx, now, 0.24);
      this.playPop(ctx, now + 0.06, 520, 920);
    } else if (beatId === "beat4_mila_punchline") {
      // Playful deadpan descending two-note comedy sting ("wah-wah")
      this.playSlideTone(ctx, 392, 349.23, now + 0.08, 0.36, 0.1);
      this.playSlideTone(ctx, 329.63, 277.18, now + 0.48, 0.52, 0.11);
    }
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private playSlideTone(
    ctx: AudioContext,
    fStart: number,
    fEnd: number,
    start: number,
    dur: number,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(fStart, start);
    osc.frequency.exponentialRampToValueAtTime(fEnd, start + dur);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private playThud(ctx: AudioContext, start: number, vol: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(145, start);
    osc.frequency.exponentialRampToValueAtTime(38, start + 0.24);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  }

  private playPop(ctx: AudioContext, start: number, f0: number, f1: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(f1, start + 0.09);
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.12);
  }

  private playFootstep(ctx: AudioContext, start: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(110, start);
    osc.frequency.exponentialRampToValueAtTime(48, start + 0.06);
    gain.gain.setValueAtTime(0.055, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.08);
  }

  private playWhoosh(ctx: AudioContext, start: number, dur: number, vol: number) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(220, start);
    filter.frequency.exponentialRampToValueAtTime(920, start + dur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(180, start + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + dur * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  dispose() {
    this.stopCityAmbience();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
