/**
 * Built-in Web Audio API focus soundscape engine with:
 * - Zero CORS issues / 100% offline synthesis
 * - MediaStream -> <audio> bridge + Media Session API for mobile background playback & lock-screen controls
 * - Pleasant harmonic completion chime when a study/break block finishes
 */
export type SoundscapeId = 'lofi_chords' | 'rain' | 'brown_noise' | 'alpha_drone';

export interface SoundscapeDef {
  id: SoundscapeId;
  name: string;
  subtitle: string;
  requiresPro?: boolean;
}

export const SOUNDSCAPES: SoundscapeDef[] = [
  { id: 'lofi_chords', name: 'Warm Lo-Fi Chords', subtitle: 'Soft Rhodes harmonic drift' },
  { id: 'rain', name: 'Night Study Rain', subtitle: 'Filtered stereo rainfall ambience' },
  { id: 'brown_noise', name: 'Deep Brown Noise', subtitle: 'Low-frequency focus masking' },
  {
    id: 'alpha_drone',
    name: 'Alpha 10Hz + Rain Pro',
    subtitle: 'Binaural alpha waves & rain layer',
    requiresPro: true,
  },
];

type StateListener = (playing: boolean, id: SoundscapeId) => void;

class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private bridgeAudio: HTMLAudioElement | null = null;
  private activeNodes: AudioNode[] = [];
  private chordTimer: number | null = null;
  private playing = false;
  private volume = 0.4;
  private currentId: SoundscapeId = 'lofi_chords';
  private listeners = new Set<StateListener>();

  public subscribe(fn: StateListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.playing, this.currentId));
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;

      // Route through MediaStream -> HTMLAudioElement when supported so phones recognize active media playback
      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        try {
          this.streamDest = this.ctx.createMediaStreamDestination();
          this.masterGain.connect(this.streamDest);
          const audioEl = document.createElement('audio');
          audioEl.setAttribute('playsinline', 'true');
          audioEl.srcObject = this.streamDest.stream;
          audioEl.volume = 1;
          this.bridgeAudio = audioEl;
        } catch {
          this.masterGain.connect(this.ctx.destination);
        }
      } else {
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private timerMetaLabel: string | null = null;

  public syncTimerMeta(label: string | null, elapsedSec?: number, totalSec?: number, running?: boolean) {
    this.timerMetaLabel = label;
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!this.playing) return;
    try {
      const def = SOUNDSCAPES.find((s) => s.id === this.currentId);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: label || (def ? def.name : 'Focus Soundscape'),
        artist: def ? `Synapse · ${def.name}` : 'Synapse',
        album: 'Deep Study Session',
        artwork: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
      });
      if (
        typeof navigator.mediaSession.setPositionState === 'function' &&
        typeof totalSec === 'number' &&
        totalSec > 0 &&
        typeof elapsedSec === 'number'
      ) {
        navigator.mediaSession.setPositionState({
          duration: totalSec,
          position: Math.max(0, Math.min(totalSec, elapsedSec)),
          playbackRate: running ? 1 : 0,
        });
      }
    } catch {
      // ignore unsupported Media Session platforms
    }
  }

  private updateMediaSession(id: SoundscapeId, isPlaying: boolean) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const def = SOUNDSCAPES.find((s) => s.id === id);
      navigator.mediaSession.metadata = new MediaMetadata({
        title: this.timerMetaLabel || (def ? def.name : 'Focus Soundscape'),
        artist: def ? `Synapse · ${def.name}` : 'Synapse',
        album: 'Deep Study Session',
        artwork: [{ src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        if (!this.playing) this.start(this.currentId);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (this.playing) this.stop();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.stop();
      });
    } catch {
      // ignore unsupported Media Session platforms
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public getCurrentId(): SoundscapeId {
    return this.currentId;
  }

  public start(id: SoundscapeId) {
    this.stop(false);
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    this.currentId = id;
    this.playing = true;

    if (this.bridgeAudio) {
      this.bridgeAudio.play().catch(() => {
        // Fallback directly to speakers if bridge element play is blocked
        if (this.masterGain && this.ctx) {
          try {
            this.masterGain.connect(this.ctx.destination);
          } catch {
            // already connected
          }
        }
      });
    }

    if (id === 'rain') {
      this.startNoiseLayer('pink', 1100, 0.55);
    } else if (id === 'brown_noise') {
      this.startNoiseLayer('brown', 320, 0.8);
    } else if (id === 'lofi_chords') {
      this.startNoiseLayer('pink', 650, 0.12);
      this.startLofiChords();
    } else if (id === 'alpha_drone') {
      this.startNoiseLayer('pink', 950, 0.35);
      this.startAlphaBinaural();
    }

    this.updateMediaSession(id, true);
    this.emit();
  }

  public stop(notifyListeners = true) {
    this.playing = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
    if (this.bridgeAudio) {
      try {
        this.bridgeAudio.pause();
      } catch {
        // ignore
      }
    }
    this.updateMediaSession(this.currentId, false);
    if (notifyListeners) this.emit();
  }

  /**
   * Plays a crisp 3-note harmonic bell chime when a Focus or Break session completes.
   */
  public playCompletionChime() {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = this.ctx || new AudioCtx();
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 triad

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t0 = now + idx * 0.16;
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.95);
      });
    } catch {
      // ignore if audio playback blocked
    }
  }

  private startNoiseLayer(kind: 'pink' | 'brown', cutoffHz: number, gainLevel: number) {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(2, bufferSize, this.ctx.sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const output = buffer.getChannelData(ch);
      let lastOut = 0;
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        if (kind === 'brown') {
          output[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = output[i];
          output[i] *= 3.0;
        } else {
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
          b6 = white * 0.115926;
        }
      }
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoffHz;

    const gain = this.ctx.createGain();
    gain.gain.value = gainLevel;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();

    this.activeNodes.push(src, filter, gain);
  }

  private startLofiChords() {
    if (!this.ctx || !this.masterGain) return;
    const chords = [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 349.23],
      [164.81, 196.0, 246.94, 293.66],
    ];
    let step = 0;

    const playChord = () => {
      if (!this.ctx || !this.masterGain || !this.playing) return;
      const now = this.ctx.currentTime;
      const freqs = chords[step % chords.length];
      step++;

      const chordFilter = this.ctx.createBiquadFilter();
      chordFilter.type = 'lowpass';
      chordFilter.frequency.value = 780;

      const chordGain = this.ctx.createGain();
      chordGain.gain.setValueAtTime(0.001, now);
      chordGain.gain.exponentialRampToValueAtTime(0.09, now + 0.8);
      chordGain.gain.exponentialRampToValueAtTime(0.001, now + 4.3);

      chordFilter.connect(chordGain);
      chordGain.connect(this.masterGain);

      freqs.forEach((f) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (Math.random() - 0.5) * 8;
        osc.connect(chordFilter);
        osc.start(now);
        osc.stop(now + 4.4);
      });
    };

    playChord();
    this.chordTimer = window.setInterval(playChord, 4400);
  }

  private startAlphaBinaural() {
    if (!this.ctx || !this.masterGain) return;
    const oscL = this.ctx.createOscillator();
    const oscR = this.ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.value = 200;
    oscR.frequency.value = 210;

    const panL = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const panR = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.08;

    if (panL && panR) {
      panL.pan.value = -0.8;
      panR.pan.value = 0.8;
      oscL.connect(panL);
      panL.connect(gain);
      oscR.connect(panR);
      panR.connect(gain);
      this.activeNodes.push(panL, panR);
    } else {
      oscL.connect(gain);
      oscR.connect(gain);
    }

    gain.connect(this.masterGain);
    oscL.start();
    oscR.start();
    this.activeNodes.push(oscL, oscR, gain);
  }
}

export const focusAudio = new FocusAudioEngine();
