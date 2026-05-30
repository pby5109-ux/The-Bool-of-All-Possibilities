/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class ZenAudioEngine {
  private ctx: AudioContext | null = null;
  private isWindPlaying = false;
  
  // Wind synthesis references
  private windSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windOsc: OscillatorNode | null = null;
  private windOscGain: GainNode | null = null;

  constructor() {
    // Audio Context is lazily initialized on user interaction
  }

  private initCtx() {
    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Generate a buffer of pure white noise
  private createNoiseBuffer(durationSeconds: number = 3): AudioBuffer {
    const context = this.initCtx();
    if (!context) throw new Error("AudioContext unsupported");

    const sampleRate = context.sampleRate;
    const bufferSize = sampleRate * durationSeconds;
    const buffer = context.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      // White noise is random between -1 and 1
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Toggle persistent ambient wind sounds
   */
  public toggleWind(enable: boolean) {
    const context = this.initCtx();
    if (!context) return;

    if (enable) {
      if (this.isWindPlaying) return;
      try {
        const buffer = this.createNoiseBuffer(4); // 4s repeating organic loop
        
        this.windSource = context.createBufferSource();
        this.windSource.buffer = buffer;
        this.windSource.loop = true;

        // Bandpass filter to extract wind gust sounds
        this.windFilter = context.createBiquadFilter();
        this.windFilter.type = "bandpass";
        this.windFilter.Q.value = 1.2; // Moderately resonant
        this.windFilter.frequency.value = 350; // Central frequency

        // Extremely slow LFO to oscillate wind frequency (breathing wind waves)
        this.windOsc = context.createOscillator();
        this.windOsc.type = "sine";
        this.windOsc.frequency.value = 0.08; // A full cycle takes 12.5 seconds (relaxation rhythm)

        this.windOscGain = context.createGain();
        this.windOscGain.gain.value = 160; // Modulate frequency by +/- 160Hz

        // Low volume overall gain so it remains a background ripple
        this.windGain = context.createGain();
        this.windGain.gain.setValueAtTime(0, context.currentTime);
        this.windGain.gain.linearRampToValueAtTime(0.05, context.currentTime + 3.0); // Fade in over 3 seconds

        // Connect LFO modulator to filter frequency
        this.windOsc.connect(this.windOscGain);
        this.windOscGain.connect(this.windFilter.frequency);

        // Connect Audio Chain
        this.windSource.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(context.destination);

        // Start Nodes
        this.windSource.start(0);
        this.windOsc.start(0);
        this.isWindPlaying = true;
      } catch (err) {
        console.warn("Failed to activate wind background synth:", err);
      }
    } else {
      if (!this.isWindPlaying) return;
      const currentGain = this.windGain;
      const currentSource = this.windSource;
      const currentOsc = this.windOsc;

      if (context && currentGain) {
        try {
          // Fade out gently over 1.5 seconds
          currentGain.gain.setValueAtTime(currentGain.gain.value, context.currentTime);
          currentGain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 1.5);
          
          setTimeout(() => {
            try {
              currentSource?.stop();
              currentOsc?.stop();
            } catch (e) {}
          }, 1600);
        } catch (e) {
          try {
            currentSource?.stop();
            currentOsc?.stop();
          } catch (ex) {}
        }
      }
      
      this.windSource = null;
      this.windGain = null;
      this.windFilter = null;
      this.windOsc = null;
      this.windOscGain = null;
      this.isWindPlaying = false;
    }
  }

  /**
   * Sound effect: Elegant organic Page Flip papery sliding friction
   */
  public playPageFlip() {
    const context = this.initCtx();
    if (!context) return;

    try {
      const duration = 0.22; // Quick flip time
      const buffer = this.createNoiseBuffer(1);
      
      const source = context.createBufferSource();
      source.buffer = buffer;

      // Bandpass filter to isolate rustle frequency
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.0;
      
      // Sweep frequency downward rapidly to simulate sliding sheets
      filter.frequency.setValueAtTime(1400, context.currentTime);
      filter.frequency.exponentialRampToValueAtTime(320, context.currentTime + duration);

      const gainNode = context.createGain();
      gainNode.gain.setValueAtTime(0.001, context.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.05, context.currentTime + 0.05); // Rapid attack
      gainNode.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration); // Fade out

      source.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(context.destination);

      source.start(0);
      source.stop(context.currentTime + duration + 0.05);
    } catch (err) {
      console.warn("Page flip sound failed:", err);
    }
  }

  /**
   * Sound effect: Beautiful resonant Tibetan Singing Bowl / Chime (Grafted Sine Resonance)
   */
  public playTibetanBowl() {
    const context = this.initCtx();
    if (!context) return;

    try {
      const now = context.currentTime;
      const fundamental = 220; // A3 base (grounded healing frequency)
      
      // Harmonics matching acoustic bell resonance ratios
      const partials = [
        { ratio: 1.0, gain: 0.16 },  // Fundamental
        { ratio: 1.5, gain: 0.12 },  // Musical Perfect Fifth
        { ratio: 2.01, gain: 0.09 }, // Near Octave (creates natural beating)
        { ratio: 2.58, gain: 0.06 }, // Metallic shimmer
        { ratio: 3.15, gain: 0.04 }, // High chime
      ];

      const masterGain = context.createGain();
      // Fast attack to clear bell strike, then long decay
      masterGain.gain.setValueAtTime(0, now);
      masterGain.gain.linearRampToValueAtTime(1.0, now + 0.02); // strike transient
      
      // Extremely long resonance decay (4-5 seconds)
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5);

      const lowpass = context.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.setValueAtTime(800, now);
      // Sweeps down to filter off high shrill overtones over time, keeping warm base sound
      lowpass.frequency.linearRampToValueAtTime(300, now + 3.0);

      partials.forEach(({ ratio, gain }) => {
        const osc = context.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(fundamental * ratio, now);

        // Add ultra-slow frequency modulation to simulate real chime warble (vibrato)
        if (ratio > 1) {
          const lfo = context.createOscillator();
          lfo.frequency.setValueAtTime(1.5 + Math.random() * 2, now);
          const lfoGain = context.createGain();
          lfoGain.gain.setValueAtTime(0.8, now);

          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          lfo.start(now);
          
          setTimeout(() => {
            try { lfo.stop(); } catch (e) {}
          }, 5000);
        }

        const oscGain = context.createGain();
        oscGain.gain.setValueAtTime(gain, now);

        osc.connect(oscGain);
        oscGain.connect(lowpass);
        osc.start(now);

        // Terminate oscillator to prevent leaking memory
        setTimeout(() => {
          try { osc.stop(); } catch (e) {}
        }, 5500);
      });

      lowpass.connect(masterGain);
      masterGain.connect(context.destination);
    } catch (err) {
      console.warn("Singing bowl chime failed:", err);
    }
  }
}

export const ZenAudio = new ZenAudioEngine();
