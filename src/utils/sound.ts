import type { AppThemeId } from '../types/theme';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  private theme: AppThemeId = 'obsidian';
  private customIsLight = false;

  setTheme(theme: AppThemeId, customIsLight = false) {
    this.theme = theme;
    this.customIsLight = customIsLight;
  }

  private get effectiveTheme(): Exclude<AppThemeId, 'custom'> {
    if (this.theme === 'custom') {
      return this.customIsLight ? 'light' : 'rainbow';
    }
    return this.theme;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    ctx: AudioContext,
    opts: {
      type: OscillatorType;
      freq: number;
      endFreq?: number;
      startOffset?: number;
      duration: number;
      gainValue: number;
      ramp?: 'exp' | 'linear';
    }
  ) {
    const start = ctx.currentTime + (opts.startOffset ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.freq, start);
    if (opts.endFreq && opts.endFreq !== opts.freq) {
      if (opts.ramp === 'linear') {
        osc.frequency.linearRampToValueAtTime(opts.endFreq, start + opts.duration);
      } else {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, opts.endFreq),
          start + opts.duration
        );
      }
    }
    gain.gain.setValueAtTime(opts.gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + opts.duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + opts.duration + 0.01);
  }

  playThemeSwitch() {
    const ctx = this.getContext();
    if (!ctx) return;
    switch (this.effectiveTheme) {
      case 'mario':
        // Classic 8-bit coin blip
        this.playTone(ctx, { type: 'square', freq: 987.77, duration: 0.06, gainValue: 0.06 });
        this.playTone(ctx, { type: 'square', freq: 1318.51, startOffset: 0.06, duration: 0.16, gainValue: 0.06 });
        break;
      case 'hello-kitty':
        // Cute high music-box sparkle
        [1046.5, 1318.51, 1567.98].forEach((f, i) =>
          this.playTone(ctx, { type: 'sine', freq: f, startOffset: i * 0.06, duration: 0.16, gainValue: 0.08 })
        );
        break;
      case 'airlines':
        // Signature two-tone cabin PA chime
        this.playTone(ctx, { type: 'sine', freq: 1046.5, duration: 0.24, gainValue: 0.09 });
        this.playTone(ctx, { type: 'sine', freq: 830.61, startOffset: 0.14, duration: 0.34, gainValue: 0.09 });
        break;
      case 'street-fighter':
        // Arcade synth power chord stab
        this.playTone(ctx, { type: 'sawtooth', freq: 293.66, duration: 0.14, gainValue: 0.05 });
        this.playTone(ctx, { type: 'sawtooth', freq: 440, startOffset: 0.05, duration: 0.18, gainValue: 0.05 });
        break;
      case 'rainbow':
        [587.33, 739.99, 880, 1174.66].forEach((f, i) =>
          this.playTone(ctx, { type: 'triangle', freq: f, startOffset: i * 0.045, duration: 0.16, gainValue: 0.07 })
        );
        break;
      case 'light':
        this.playTone(ctx, { type: 'sine', freq: 659.25, duration: 0.14, gainValue: 0.08 });
        this.playTone(ctx, { type: 'sine', freq: 880, startOffset: 0.06, duration: 0.18, gainValue: 0.07 });
        break;
      default:
        this.playTone(ctx, { type: 'triangle', freq: 523.25, endFreq: 783.99, duration: 0.14, gainValue: 0.08 });
        break;
    }
  }

  playDaub() {
    const ctx = this.getContext();
    if (!ctx) return;

    switch (this.effectiveTheme) {
      case 'mario':
        // 8-bit coin ding (B5 -> E6)
        this.playTone(ctx, { type: 'square', freq: 987.77, duration: 0.055, gainValue: 0.055 });
        this.playTone(ctx, { type: 'square', freq: 1318.51, startOffset: 0.055, duration: 0.15, gainValue: 0.055 });
        break;
      case 'hello-kitty':
        // Sweet pastel bell pop
        this.playTone(ctx, { type: 'sine', freq: 880, endFreq: 1318.51, duration: 0.09, gainValue: 0.09 });
        this.playTone(ctx, { type: 'sine', freq: 1760, startOffset: 0.03, duration: 0.1, gainValue: 0.04 });
        break;
      case 'airlines':
        // Crisp cabin seat-button chime
        this.playTone(ctx, { type: 'sine', freq: 783.99, duration: 0.11, gainValue: 0.09 });
        this.playTone(ctx, { type: 'triangle', freq: 1174.66, startOffset: 0.04, duration: 0.12, gainValue: 0.05 });
        break;
      case 'street-fighter':
        // Punchy arcade hit impact
        this.playTone(ctx, { type: 'sawtooth', freq: 240, endFreq: 95, duration: 0.09, gainValue: 0.075 });
        this.playTone(ctx, { type: 'square', freq: 520, endFreq: 310, duration: 0.06, gainValue: 0.04 });
        break;
      case 'rainbow':
        // Sparkling prism pluck
        this.playTone(ctx, { type: 'triangle', freq: 659.25, endFreq: 987.77, duration: 0.1, gainValue: 0.09 });
        this.playTone(ctx, { type: 'sine', freq: 1318.51, startOffset: 0.03, duration: 0.11, gainValue: 0.05 });
        break;
      case 'light':
        // Airy glass bell
        this.playTone(ctx, { type: 'sine', freq: 698.46, endFreq: 932.33, duration: 0.09, gainValue: 0.09 });
        break;
      default:
        // Obsidian velvet pop
        this.playTone(ctx, { type: 'sine', freq: 520, endFreq: 780, duration: 0.1, gainValue: 0.11 });
        break;
    }
  }

  playCall() {
    const ctx = this.getContext();
    if (!ctx) return;

    switch (this.effectiveTheme) {
      case 'mario':
        // Retro power-up / item block chirp
        [523.25, 659.25, 783.99].forEach((f, i) =>
          this.playTone(ctx, { type: 'square', freq: f, startOffset: i * 0.045, duration: 0.08, gainValue: 0.05 })
        );
        break;
      case 'hello-kitty':
        // Music-box double chime
        this.playTone(ctx, { type: 'sine', freq: 987.77, duration: 0.14, gainValue: 0.08 });
        this.playTone(ctx, { type: 'sine', freq: 1318.51, startOffset: 0.08, duration: 0.18, gainValue: 0.08 });
        break;
      case 'airlines':
        // Iconic Boeing/Airbus "Ding-Dong" cabin PA chime
        this.playTone(ctx, { type: 'sine', freq: 1046.5, duration: 0.25, gainValue: 0.1 });
        this.playTone(ctx, { type: 'sine', freq: 830.61, startOffset: 0.15, duration: 0.36, gainValue: 0.1 });
        break;
      case 'street-fighter':
        // Hadouken energy surge sweep
        this.playTone(ctx, { type: 'sawtooth', freq: 220, endFreq: 660, duration: 0.16, gainValue: 0.06 });
        this.playTone(ctx, { type: 'triangle', freq: 330, endFreq: 880, startOffset: 0.04, duration: 0.14, gainValue: 0.05 });
        break;
      case 'rainbow':
        // Prism 3-note shimmer
        [523.25, 659.25, 987.77].forEach((f, i) =>
          this.playTone(ctx, { type: 'triangle', freq: f, startOffset: i * 0.05, duration: 0.16, gainValue: 0.075 })
        );
        break;
      case 'light':
        this.playTone(ctx, { type: 'sine', freq: 587.33, duration: 0.13, gainValue: 0.08 });
        this.playTone(ctx, { type: 'sine', freq: 783.99, startOffset: 0.07, duration: 0.17, gainValue: 0.08 });
        break;
      default:
        this.playTone(ctx, { type: 'triangle', freq: 440, duration: 0.1, gainValue: 0.09 });
        this.playTone(ctx, { type: 'triangle', freq: 587.33, startOffset: 0.06, duration: 0.16, gainValue: 0.09 });
        break;
    }
  }

  playTurnCue() {
    const ctx = this.getContext();
    if (!ctx) return;

    switch (this.effectiveTheme) {
      case 'mario':
        // Upbeat 8-bit 1-UP style quick cue
        [659.25, 783.99, 1318.51].forEach((f, i) =>
          this.playTone(ctx, { type: 'square', freq: f, startOffset: i * 0.06, duration: 0.09, gainValue: 0.05 })
        );
        break;
      case 'hello-kitty':
        [1046.5, 1174.66, 1567.98].forEach((f, i) =>
          this.playTone(ctx, { type: 'sine', freq: f, startOffset: i * 0.06, duration: 0.14, gainValue: 0.075 })
        );
        break;
      case 'airlines':
        // 3-tone cabin crew alert chime
        [587.33, 739.99, 880].forEach((f, i) =>
          this.playTone(ctx, { type: 'sine', freq: f, startOffset: i * 0.1, duration: 0.22, gainValue: 0.085 })
        );
        break;
      case 'street-fighter':
        // Arcade "FIGHT!" synth dual stab
        this.playTone(ctx, { type: 'sawtooth', freq: 349.23, duration: 0.09, gainValue: 0.055 });
        this.playTone(ctx, { type: 'sawtooth', freq: 523.25, startOffset: 0.08, duration: 0.15, gainValue: 0.06 });
        break;
      default:
        [523.25, 659.25].forEach((f, i) =>
          this.playTone(ctx, { type: 'sine', freq: f, startOffset: i * 0.07, duration: 0.14, gainValue: 0.09 })
        );
        break;
    }
  }

  playError() {
    const ctx = this.getContext();
    if (!ctx) return;

    switch (this.effectiveTheme) {
      case 'mario':
        // Retro pipe / bump
        this.playTone(ctx, { type: 'square', freq: 220, endFreq: 110, duration: 0.15, gainValue: 0.055, ramp: 'linear' });
        break;
      case 'airlines':
        // Soft double low cabin buzz
        this.playTone(ctx, { type: 'triangle', freq: 260, duration: 0.08, gainValue: 0.07 });
        this.playTone(ctx, { type: 'triangle', freq: 210, startOffset: 0.09, duration: 0.11, gainValue: 0.07 });
        break;
      case 'street-fighter':
        this.playTone(ctx, { type: 'sawtooth', freq: 160, endFreq: 85, duration: 0.16, gainValue: 0.07, ramp: 'linear' });
        break;
      default:
        this.playTone(ctx, { type: 'sawtooth', freq: 190, endFreq: 140, duration: 0.13, gainValue: 0.06, ramp: 'linear' });
        break;
    }
  }

  playWin() {
    const ctx = this.getContext();
    if (!ctx) return;

    switch (this.effectiveTheme) {
      case 'mario': {
        // Joyful 8-bit level-clear fanfare
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
        notes.forEach((f, i) =>
          this.playTone(ctx, {
            type: 'square',
            freq: f,
            startOffset: i * 0.075,
            duration: i === notes.length - 1 ? 0.42 : 0.14,
            gainValue: 0.065,
          })
        );
        break;
      }
      case 'hello-kitty': {
        // Twinkling pastel celesta win melody
        const notes = [880, 1046.5, 1318.51, 1567.98, 2093];
        notes.forEach((f, i) =>
          this.playTone(ctx, {
            type: 'sine',
            freq: f,
            startOffset: i * 0.08,
            duration: 0.32,
            gainValue: 0.1,
          })
        );
        break;
      }
      case 'airlines': {
        // First-class welcoming chime chord
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) =>
          this.playTone(ctx, {
            type: 'sine',
            freq: f,
            startOffset: i * 0.11,
            duration: 0.48,
            gainValue: 0.11,
          })
        );
        break;
      }
      case 'street-fighter': {
        // Arcade "YOU WIN!" brassy fanfare
        const notes = [392, 523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) =>
          this.playTone(ctx, {
            type: i === notes.length - 1 ? 'sawtooth' : 'triangle',
            freq: f,
            startOffset: i * 0.08,
            duration: i === notes.length - 1 ? 0.45 : 0.2,
            gainValue: 0.09,
          })
        );
        break;
      }
      case 'rainbow': {
        // Shimmering major-9th prism cascade
        const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
        notes.forEach((f, i) =>
          this.playTone(ctx, {
            type: 'triangle',
            freq: f,
            startOffset: i * 0.065,
            duration: 0.34,
            gainValue: 0.1,
          })
        );
        break;
      }
      default: {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) =>
          this.playTone(ctx, {
            type: 'triangle',
            freq: f,
            startOffset: i * 0.09,
            duration: 0.35,
            gainValue: 0.13,
          })
        );
        break;
      }
    }
  }

  playDiceRoll() {
    const ctx = this.getContext();
    if (!ctx) return;
    const wave: OscillatorType =
      this.effectiveTheme === 'mario'
        ? 'square'
        : this.effectiveTheme === 'street-fighter'
        ? 'sawtooth'
        : 'triangle';
    [340, 470, 590].forEach((f, i) =>
      this.playTone(ctx, {
        type: wave,
        freq: f,
        startOffset: i * 0.04,
        duration: 0.055,
        gainValue: 0.055,
      })
    );
  }

  playLadderClimb() {
    const ctx = this.getContext();
    if (!ctx) return;
    const wave: OscillatorType =
      this.effectiveTheme === 'mario'
        ? 'square'
        : this.effectiveTheme === 'hello-kitty'
        ? 'sine'
        : 'triangle';
    [440, 554.37, 659.25, 880].forEach((f, i) =>
      this.playTone(ctx, {
        type: wave,
        freq: f,
        startOffset: i * 0.055,
        duration: 0.14,
        gainValue: 0.075,
      })
    );
  }

  playSnakeSlide() {
    const ctx = this.getContext();
    if (!ctx) return;
    const wave: OscillatorType =
      this.effectiveTheme === 'mario' || this.effectiveTheme === 'street-fighter'
        ? 'sawtooth'
        : 'triangle';
    this.playTone(ctx, {
      type: wave,
      freq: 620,
      endFreq: 165,
      duration: 0.34,
      gainValue: 0.08,
      ramp: 'exp',
    });
  }

  playCapture() {
    const ctx = this.getContext();
    if (!ctx) return;
    const wave: OscillatorType =
      this.effectiveTheme === 'street-fighter' ? 'sawtooth' : 'square';
    this.playTone(ctx, {
      type: wave,
      freq: 280,
      endFreq: 560,
      duration: 0.08,
      gainValue: 0.065,
    });
    this.playTone(ctx, {
      type: wave,
      freq: 720,
      startOffset: 0.07,
      duration: 0.14,
      gainValue: 0.07,
    });
  }
}

export const soundEngine = new SoundEngine();
