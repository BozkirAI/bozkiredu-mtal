export type AmbientSoundId = "off" | "rain" | "white" | "brown" | "cafe";

export interface AmbientSoundMeta {
  id: AmbientSoundId;
  label: string;
  desc: string;
}

export const AMBIENT_SOUNDS: AmbientSoundMeta[] = [
  { id: "off", label: "Kapalı", desc: "Sessiz çalışma" },
  { id: "rain", label: "Yağmur", desc: "Yumuşak yağmur sesi" },
  { id: "brown", label: "Kahverengi", desc: "Derin odak gürültüsü" },
  { id: "white", label: "Beyaz Gürültü", desc: "Dengeli white noise" },
  { id: "cafe", label: "Kütüphane", desc: "Hafif ortam uğultusu" },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSources: AudioScheduledSourceNode[] = [];
  private currentSound: AmbientSoundId = "off";
  private currentVolume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private stopSources(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSources = [];
    this.activeNodes = [];
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    kind: "white" | "pink" | "brown"
  ): AudioBuffer {
    const seconds = 4;
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);

    for (let ch = 0; ch < 2; ch += 1) {
      const data = buffer.getChannelData(ch);
      if (kind === "white") {
        for (let i = 0; i < length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
      } else if (kind === "pink") {
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
          b6 = white * 0.115926;
        }
      } else {
        // Brown noise
        let last = 0;
        for (let i = 0; i < length; i += 1) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = last * 3.2;
        }
      }
    }
    return buffer;
  }

  public play(sound: AmbientSoundId, volume = this.currentVolume): void {
    this.currentVolume = Math.max(0, Math.min(1, volume));
    this.currentSound = sound;

    if (sound === "off") {
      this.stop();
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.stopSources();

    const now = ctx.currentTime;
    const noiseKind =
      sound === "white" ? "white" : sound === "brown" ? "brown" : "pink";
    const buffer = this.createNoiseBuffer(ctx, noiseKind);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    let tail: AudioNode = source;

    if (sound === "rain") {
      // Rain: warm bandpass + gentle wind swell LFO
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 340;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1800;

      const swellGain = ctx.createGain();
      swellGain.gain.value = 0.82;

      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.14;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.16;

      lfo.connect(lfoDepth);
      lfoDepth.connect(swellGain.gain);
      lfo.start(now);

      source.connect(hp);
      hp.connect(lp);
      lp.connect(swellGain);

      this.activeSources.push(lfo);
      this.activeNodes.push(hp, lp, swellGain, lfoDepth);
      tail = swellGain;
    } else if (sound === "white") {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 5200;
      const trim = ctx.createGain();
      trim.gain.value = 0.28;

      source.connect(lp);
      lp.connect(trim);
      this.activeNodes.push(lp, trim);
      tail = trim;
    } else if (sound === "brown") {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 460;
      const trim = ctx.createGain();
      trim.gain.value = 0.72;

      source.connect(lp);
      lp.connect(trim);
      this.activeNodes.push(lp, trim);
      tail = trim;
    } else if (sound === "cafe") {
      // Soft room / library murmur
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 320;
      bp.Q.value = 0.65;

      const trim = ctx.createGain();
      trim.gain.value = 0.95;

      source.connect(bp);
      bp.connect(trim);
      this.activeNodes.push(bp, trim);
      tail = trim;
    }

    tail.connect(this.masterGain);
    source.start(now);
    this.activeSources.push(source);

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.currentVolume * 0.65, now, 0.08);
  }

  public setVolume(volume: number): void {
    this.currentVolume = Math.max(0, Math.min(1, volume));
    if (!this.ctx || !this.masterGain || this.currentSound === "off") return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.currentVolume * 0.65, now, 0.05);
  }

  public stop(): void {
    this.currentSound = "off";
    if (!this.ctx || !this.masterGain) {
      this.stopSources();
      return;
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0, now, 0.05);
    window.setTimeout(() => {
      if (this.currentSound === "off") {
        this.stopSources();
      }
    }, 180);
  }
}

export const ambientAudio = new AmbientAudioEngine();
