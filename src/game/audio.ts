// Procedural 16-bit chiptune soundtrack and RPG sound effects using Web Audio API

export type MusicTrack =
  | 'title'
  | 'crypt'
  | 'catacomb'
  | 'reliquary'
  | 'sanctum'
  | 'battle'
  | 'boss'
  | 'victory'
  | 'none';

export type SfxName =
  | 'step'
  | 'bump'
  | 'ui'
  | 'slash'
  | 'heavy'
  | 'crit'
  | 'fire'
  | 'frost'
  | 'heal'
  | 'shield'
  | 'poison'
  | 'hurt'
  | 'enemyHit'
  | 'chest'
  | 'coin'
  | 'key'
  | 'door'
  | 'crate'
  | 'levelUp'
  | 'skill'
  | 'bossRoar'
  | 'flee'
  | 'victory'
  | 'gameover'
  | 'stairs';

interface TrackSpec {
  bpm: number;
  melody: number[]; // midi notes, 0 = rest
  bass: number[];
  arp: number[];
  wave: OscillatorType;
  bassWave: OscillatorType;
  drums: boolean;
  vol: number;
}

function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackSpec> = {
  title: {
    bpm: 92,
    wave: 'triangle',
    bassWave: 'triangle',
    drums: false,
    vol: 0.085,
    melody: [
      62, 0, 65, 0, 69, 0, 67, 65,
      64, 0, 62, 0, 60, 0, 0, 0,
      62, 0, 65, 0, 72, 0, 70, 69,
      67, 0, 69, 0, 64, 0, 0, 0,
    ],
    bass: [
      38, 0, 38, 0, 41, 0, 41, 0,
      40, 0, 40, 0, 36, 0, 36, 0,
      38, 0, 38, 0, 45, 0, 45, 0,
      43, 0, 43, 0, 40, 0, 40, 0,
    ],
    arp: [
      50, 53, 57, 53, 50, 53, 57, 53,
      52, 55, 59, 55, 48, 52, 55, 52,
      50, 53, 57, 62, 57, 53, 50, 53,
      43, 47, 50, 55, 52, 48, 45, 48,
    ],
  },
  crypt: {
    bpm: 108,
    wave: 'triangle',
    bassWave: 'triangle',
    drums: true,
    vol: 0.075,
    melody: [
      57, 0, 60, 62, 64, 0, 60, 0,
      59, 0, 57, 0, 55, 0, 0, 0,
      57, 0, 60, 64, 67, 0, 64, 62,
      60, 0, 59, 0, 57, 0, 0, 0,
    ],
    bass: [
      45, 0, 45, 0, 45, 0, 43, 0,
      41, 0, 41, 0, 40, 0, 40, 0,
      45, 0, 45, 0, 48, 0, 48, 0,
      43, 0, 43, 0, 45, 0, 45, 0,
    ],
    arp: [
      52, 57, 60, 57, 52, 57, 60, 57,
      50, 55, 59, 55, 48, 52, 55, 52,
      52, 57, 60, 64, 60, 57, 52, 57,
      50, 55, 59, 55, 52, 57, 60, 57,
    ],
  },
  catacomb: {
    bpm: 116,
    wave: 'square',
    bassWave: 'triangle',
    drums: true,
    vol: 0.055,
    melody: [
      62, 0, 62, 65, 64, 0, 62, 0,
      67, 0, 65, 64, 62, 0, 0, 0,
      69, 0, 65, 0, 67, 0, 64, 0,
      62, 0, 61, 0, 62, 0, 0, 0,
    ],
    bass: [
      38, 38, 0, 38, 41, 0, 41, 0,
      43, 0, 43, 0, 38, 0, 36, 0,
      38, 38, 0, 41, 43, 0, 40, 0,
      45, 0, 44, 0, 38, 0, 38, 0,
    ],
    arp: [
      50, 57, 62, 57, 53, 57, 65, 57,
      55, 58, 62, 58, 50, 53, 57, 53,
      50, 57, 62, 65, 55, 58, 64, 58,
      52, 57, 61, 57, 50, 53, 57, 50,
    ],
  },
  reliquary: {
    bpm: 102,
    wave: 'triangle',
    bassWave: 'sine',
    drums: false,
    vol: 0.085,
    melody: [
      72, 0, 69, 0, 67, 0, 64, 67,
      69, 0, 72, 0, 74, 0, 0, 0,
      76, 0, 74, 0, 72, 0, 69, 67,
      64, 0, 67, 0, 64, 0, 0, 0,
    ],
    bass: [
      48, 0, 0, 48, 45, 0, 0, 45,
      41, 0, 0, 41, 43, 0, 0, 43,
      48, 0, 0, 48, 45, 0, 0, 45,
      41, 0, 43, 0, 45, 0, 0, 0,
    ],
    arp: [
      60, 64, 67, 72, 67, 64, 57, 60,
      64, 69, 64, 60, 55, 59, 62, 67,
      60, 64, 67, 72, 67, 64, 57, 60,
      53, 57, 60, 64, 55, 59, 62, 67,
    ],
  },
  sanctum: {
    bpm: 96,
    wave: 'sawtooth',
    bassWave: 'triangle',
    drums: true,
    vol: 0.045,
    melody: [
      55, 0, 56, 0, 59, 0, 55, 0,
      60, 0, 59, 0, 56, 0, 0, 0,
      62, 0, 63, 0, 62, 0, 59, 0,
      56, 0, 55, 0, 52, 0, 0, 0,
    ],
    bass: [
      31, 0, 31, 0, 32, 0, 32, 0,
      36, 0, 35, 0, 32, 0, 31, 0,
      38, 0, 39, 0, 38, 0, 35, 0,
      32, 0, 31, 0, 28, 0, 28, 0,
    ],
    arp: [
      43, 47, 50, 47, 44, 48, 51, 48,
      48, 52, 55, 52, 43, 47, 50, 47,
      50, 53, 56, 53, 47, 50, 55, 50,
      44, 47, 50, 47, 40, 43, 47, 43,
    ],
  },
  battle: {
    bpm: 146,
    wave: 'square',
    bassWave: 'triangle',
    drums: true,
    vol: 0.052,
    melody: [
      64, 64, 67, 64, 71, 0, 69, 67,
      66, 0, 64, 66, 67, 0, 64, 0,
      69, 69, 71, 69, 74, 0, 72, 71,
      69, 0, 67, 66, 64, 0, 0, 0,
    ],
    bass: [
      40, 40, 52, 40, 40, 40, 52, 40,
      43, 43, 55, 43, 45, 45, 57, 45,
      40, 40, 52, 40, 43, 43, 55, 43,
      45, 45, 57, 45, 47, 47, 40, 0,
    ],
    arp: [
      52, 55, 59, 64, 52, 55, 59, 64,
      55, 59, 62, 67, 57, 60, 64, 69,
      52, 55, 59, 64, 55, 59, 62, 67,
      57, 60, 64, 69, 59, 63, 66, 71,
    ],
  },
  boss: {
    bpm: 158,
    wave: 'sawtooth',
    bassWave: 'sawtooth',
    drums: true,
    vol: 0.048,
    melody: [
      62, 65, 69, 68, 69, 0, 72, 69,
      65, 64, 62, 0, 61, 64, 69, 0,
      74, 72, 70, 69, 70, 0, 74, 72,
      70, 69, 67, 65, 64, 0, 69, 0,
    ],
    bass: [
      38, 38, 38, 38, 41, 41, 40, 40,
      38, 38, 38, 38, 37, 37, 45, 45,
      34, 34, 34, 34, 36, 36, 38, 38,
      39, 39, 38, 38, 37, 37, 33, 33,
    ],
    arp: [
      50, 53, 57, 62, 50, 53, 56, 62,
      53, 57, 60, 65, 49, 52, 57, 61,
      46, 50, 53, 58, 48, 52, 55, 60,
      51, 55, 58, 63, 49, 52, 57, 61,
    ],
  },
  victory: {
    bpm: 132,
    wave: 'square',
    bassWave: 'triangle',
    drums: false,
    vol: 0.06,
    melody: [
      60, 64, 67, 72, 0, 67, 72, 76,
      0, 74, 72, 71, 72, 0, 0, 0,
    ],
    bass: [
      48, 0, 48, 0, 45, 0, 45, 0,
      41, 0, 43, 0, 48, 0, 0, 0,
    ],
    arp: [
      60, 64, 67, 64, 60, 64, 69, 64,
      62, 65, 69, 67, 60, 64, 67, 72,
    ],
  },
};

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private muted = false;
  private currentTrack: MusicTrack = 'none';
  private stepIndex = 0;
  private timer: number | null = null;
  private unlocked = false;
  private stepToggle = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.65;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.masterGain);

      this.unlocked = true;
      if (this.currentTrack !== 'none' && !this.timer) {
        this.startLoop();
      }
    } catch {
      // Ignore Web Audio errors in restricted environments
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.03);
    }
    return this.muted;
  }

  public playMusic(track: MusicTrack): void {
    if (this.currentTrack === track && this.timer) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopLoop();
    if (track === 'none') return;
    if (this.unlocked) {
      this.startLoop();
    }
  }

  private stopLoop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private startLoop(): void {
    if (this.currentTrack === 'none' || !this.ctx || !this.musicGain) return;
    const spec = TRACKS[this.currentTrack];
    const stepMs = (60 / spec.bpm / 2) * 1000; // eighth notes
    this.timer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const dur = stepMs / 1000;
      const i = this.stepIndex;
      const mel = spec.melody[i % spec.melody.length];
      const bas = spec.bass[i % spec.bass.length];
      const arp = spec.arp[i % spec.arp.length];

      if (mel > 0) {
        this.tone(midiToFreq(mel), spec.wave, dur * 1.45, spec.vol, this.musicGain, now);
      }
      if (bas > 0) {
        this.tone(midiToFreq(bas), spec.bassWave, dur * 1.25, spec.vol * 1.15, this.musicGain, now);
      }
      if (arp > 0) {
        this.tone(midiToFreq(arp), 'triangle', dur * 0.6, spec.vol * 0.34, this.musicGain, now);
      }
      if (spec.drums) {
        if (i % 4 === 0) {
          this.kick(now, spec.vol * 1.1, this.musicGain);
        } else if (i % 4 === 2) {
          this.noiseBurst(now, 0.045, spec.vol * 0.45, 1800, this.musicGain);
        } else if (i % 2 === 1) {
          this.noiseBurst(now, 0.02, spec.vol * 0.16, 4200, this.musicGain);
        }
      }
      this.stepIndex++;
    }, stepMs);
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    gainVal: number,
    dest: AudioNode,
    startTime: number,
    slideTo?: number
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), startTime + dur);
    }
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainVal, startTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + dur + 0.02);
  }

  private kick(now: number, vol: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private noiseBurst(now: number, dur: number, vol: number, filterFreq: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(now);
  }

  public sfx(name: SfxName): void {
    if (this.muted) return;
    if (!this.unlocked) this.unlock();
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const out = this.sfxGain;

    switch (name) {
      case 'step': {
        this.stepToggle = !this.stepToggle;
        this.noiseBurst(now, 0.035, 0.04, this.stepToggle ? 520 : 620, out);
        break;
      }
      case 'bump':
        this.tone(95, 'triangle', 0.06, 0.08, out, now, 65);
        break;
      case 'ui':
        this.tone(660, 'square', 0.045, 0.055, out, now, 880);
        break;
      case 'slash':
        this.noiseBurst(now, 0.11, 0.14, 1500, out);
        this.tone(360, 'sawtooth', 0.09, 0.07, out, now, 110);
        break;
      case 'heavy':
        this.noiseBurst(now, 0.18, 0.18, 820, out);
        this.tone(180, 'sawtooth', 0.22, 0.12, out, now, 55);
        this.kick(now, 0.2, out);
        break;
      case 'crit':
        this.tone(780, 'square', 0.07, 0.1, out, now, 1200);
        this.tone(240, 'sawtooth', 0.16, 0.12, out, now + 0.03, 70);
        this.noiseBurst(now, 0.15, 0.18, 2200, out);
        break;
      case 'fire':
        this.noiseBurst(now, 0.34, 0.15, 650, out);
        this.tone(280, 'sawtooth', 0.28, 0.09, out, now, 95);
        break;
      case 'frost':
        this.tone(1240, 'triangle', 0.12, 0.08, out, now, 880);
        this.tone(1680, 'sine', 0.18, 0.07, out, now + 0.05, 1120);
        this.noiseBurst(now, 0.16, 0.08, 4200, out);
        break;
      case 'heal':
        [523, 659, 784, 1046].forEach((f, i) => {
          this.tone(f, 'triangle', 0.16, 0.08, out, now + i * 0.06);
        });
        break;
      case 'shield':
        this.tone(330, 'triangle', 0.14, 0.1, out, now, 520);
        this.tone(660, 'square', 0.1, 0.04, out, now + 0.04);
        break;
      case 'poison':
        this.tone(220, 'square', 0.16, 0.06, out, now, 130);
        this.tone(180, 'square', 0.16, 0.05, out, now + 0.09, 110);
        break;
      case 'hurt':
        this.tone(190, 'sawtooth', 0.14, 0.12, out, now, 72);
        this.noiseBurst(now, 0.1, 0.12, 700, out);
        break;
      case 'enemyHit':
        this.tone(260, 'square', 0.08, 0.08, out, now, 90);
        break;
      case 'chest':
        [587, 740, 880, 1175].forEach((f, i) => {
          this.tone(f, 'square', 0.14, 0.065, out, now + i * 0.075);
        });
        break;
      case 'coin':
        this.tone(988, 'square', 0.06, 0.055, out, now);
        this.tone(1319, 'square', 0.12, 0.055, out, now + 0.055);
        break;
      case 'key':
        [784, 1046, 1319].forEach((f, i) => {
          this.tone(f, 'triangle', 0.13, 0.08, out, now + i * 0.055);
        });
        break;
      case 'door':
        this.tone(110, 'triangle', 0.25, 0.14, out, now, 65);
        this.noiseBurst(now, 0.22, 0.1, 480, out);
        break;
      case 'crate':
        this.noiseBurst(now, 0.1, 0.13, 950, out);
        this.tone(150, 'triangle', 0.08, 0.09, out, now, 70);
        break;
      case 'levelUp':
        [523, 659, 784, 1046, 1319].forEach((f, i) => {
          this.tone(f, 'square', 0.16, 0.07, out, now + i * 0.08);
        });
        break;
      case 'skill':
        [440, 554, 659, 880, 1109].forEach((f, i) => {
          this.tone(f, 'triangle', 0.18, 0.085, out, now + i * 0.06);
        });
        break;
      case 'bossRoar':
        this.tone(120, 'sawtooth', 0.55, 0.14, out, now, 48);
        this.tone(92, 'square', 0.55, 0.09, out, now + 0.05, 42);
        this.noiseBurst(now, 0.5, 0.12, 420, out);
        break;
      case 'flee':
        this.tone(520, 'triangle', 0.08, 0.07, out, now, 340);
        this.tone(360, 'triangle', 0.12, 0.07, out, now + 0.07, 210);
        break;
      case 'victory':
        [523, 523, 523, 659, 784, 659, 1046].forEach((f, i) => {
          const d = i === 6 ? 0.42 : 0.12;
          this.tone(f, 'square', d, 0.068, out, now + i * 0.11);
        });
        break;
      case 'gameover':
        [392, 349, 311, 262].forEach((f, i) => {
          this.tone(f, 'triangle', 0.34, 0.09, out, now + i * 0.24);
        });
        break;
      case 'stairs':
        [330, 392, 440, 523].forEach((f, i) => {
          this.tone(f, 'triangle', 0.09, 0.07, out, now + i * 0.055);
        });
        break;
    }
  }
}

export const audio = new RetroAudioEngine();
