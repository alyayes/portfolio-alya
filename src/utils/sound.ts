let audioCtx: AudioContext | null = null;
let lastHoverChimeMs = 0;

// Ambient soundtrack state (the visitor's last choice is remembered)
const SOUND_KEY = 'alya-sound';
export function getStoredSoundPreference(): boolean {
  try {
    return typeof window === 'undefined' || window.localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}
function storeSoundPreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
  } catch {
    /* storage unavailable */
  }
}
let ambientEnabled = getStoredSoundPreference();
// 16th notes at ~123 BPM, scheduled slightly ahead on the audio clock so the groove stays tight
const STEP_SECONDS = 60 / 123 / 4;
const LOOKAHEAD_SECONDS = 0.15;
let nextStepTime = 0;
let ambientTimerId: number | null = null;
let ambientStep = 0;
let ambientMasterGain: GainNode | null = null;
let ambientFilter: BiquadFilterNode | null = null;
let unlockListenersAttached = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isAudioUnlocked(): boolean {
  return Boolean(audioCtx && audioCtx.state === 'running');
}

let cachedNoiseBuffer: AudioBuffer | null = null;

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

// Cool, nostalgic Y2K R&B / UK-Garage progression in F Minor (~123 BPM, 16 sixteenth-note steps per bar)
// Fm9 -> Dbmaj9 -> Bbm9 -> Cm7 (sleek, dreamy, effortless)
const GROOVE_BARS: {
  bass: number;
  bassAlt: number;
  chord: number[];
  motif: (number | null)[];
  kicks: number[];
}[] = [
  {
    // Fm9
    bass: 87.31, // F2
    bassAlt: 130.81, // C3
    chord: [174.61, 207.65, 261.63, 311.13, 392.0], // F3 Ab3 C4 Eb4 G4
    motif: [
      null, null, null, null, null, null, 523.25, null,
      null, null, 466.16, null, 392.0, null, null, null,
    ],
    kicks: [0, 3, 6, 10, 12],
  },
  {
    // Dbmaj9
    bass: 69.3, // Db2
    bassAlt: 103.83, // Ab2
    chord: [138.59, 174.61, 207.65, 261.63, 311.13], // Db3 F3 Ab3 C4 Eb4
    motif: [
      null, null, 415.3, null, null, null, 392.0, null,
      null, null, 349.23, null, null, null, 311.13, null,
    ],
    kicks: [0, 3, 6, 10, 12],
  },
  {
    // Bbm9
    bass: 58.27, // Bb1
    bassAlt: 116.54, // Bb2
    chord: [116.54, 138.59, 174.61, 207.65, 261.63], // Bb2 Db3 F3 Ab3 C4
    motif: [
      null, null, null, null, 466.16, null, 415.3, null,
      null, null, 349.23, null, null, null, null, null,
    ],
    kicks: [0, 3, 6, 10, 12],
  },
  {
    // Cm7 -> sleek 2-step turnaround
    bass: 65.41, // C2
    bassAlt: 98.0, // G2
    chord: [130.81, 155.56, 196.0, 233.08, 293.66], // C3 Eb3 G3 Bb3 D4
    motif: [
      null, null, 392.0, null, null, null, 466.16, null,
      null, null, 523.25, null, 466.16, null, null, null,
    ],
    kicks: [0, 3, 6, 9, 12],
  },
];

function ensureAmbientBus(ctx: AudioContext): GainNode {
  if (!ambientMasterGain || !ambientFilter) {
    ambientFilter = ctx.createBiquadFilter();
    ambientFilter.type = 'lowpass';
    ambientFilter.frequency.setValueAtTime(2900, ctx.currentTime);
    ambientFilter.Q.setValueAtTime(0.45, ctx.currentTime);

    ambientMasterGain = ctx.createGain();
    ambientMasterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    ambientFilter.connect(ambientMasterGain);
    ambientMasterGain.connect(ctx.destination);
  }
  return ambientFilter;
}

function triggerKick(ctx: AudioContext, bus: AudioNode, time: number, accent = 1): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(112, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.055);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.085 * accent, time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

  osc.connect(gain);
  gain.connect(bus);
  osc.start(time);
  osc.stop(time + 0.15);
}

function triggerRimClap(ctx: AudioContext, bus: AudioNode, time: number): void {
  // Tight understated bedroom-pop rimshot
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(280, time);
  osc.frequency.exponentialRampToValueAtTime(145, time + 0.032);

  oscGain.gain.setValueAtTime(0.0001, time);
  oscGain.gain.linearRampToValueAtTime(0.034, time + 0.003);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);

  osc.connect(oscGain);
  oscGain.connect(bus);
  osc.start(time);
  osc.stop(time + 0.06);

  // Crisp filtered snare/clap air
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2400, time);
  bp.Q.setValueAtTime(1.2, time);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, time);
  nGain.gain.linearRampToValueAtTime(0.022, time + 0.004);
  nGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);

  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(bus);
  noise.start(time);
  noise.stop(time + 0.09);
}

function triggerHat(ctx: AudioContext, bus: AudioNode, time: number, open = false): void {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(8200, time);

  const gain = ctx.createGain();
  const peak = open ? 0.013 : 0.007;
  const dur = open ? 0.075 : 0.026;

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(peak, time + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  noise.connect(hp);
  hp.connect(gain);
  gain.connect(bus);
  noise.start(time);
  noise.stop(time + dur + 0.01);
}

function scheduleAmbientStep(ctx: AudioContext, stepTime: number): void {
  const bus = ensureAmbientBus(ctx);
  const barIndex = Math.floor(ambientStep / 16) % GROOVE_BARS.length;
  const stepInBar = ambientStep % 16;
  const currentBar = GROOVE_BARS[barIndex];

  // Smooth UK-garage 16th swing (~12ms)
  const swingDelay = stepInBar % 2 === 1 ? 0.012 : 0;
  const now = stepTime + swingDelay;

  // 1. Syncopated UK-Garage Kick & Warm Sub-Bass
  if (currentBar.kicks.includes(stepInBar)) {
    triggerKick(ctx, bus, now, stepInBar === 0 ? 1 : 0.88);

    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    const freq = stepInBar === 10 ? currentBar.bassAlt : currentBar.bass;
    bassOsc.type = 'sine';
    bassOsc.frequency.setValueAtTime(freq, now);

    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.062, now + 0.015);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    bassOsc.connect(bassGain);
    bassGain.connect(bus);
    bassOsc.start(now);
    bassOsc.stop(now + 0.3);
  }

  // 2. Understated Backbeat Rimshot on beats 2 & 4
  if (stepInBar === 4 || stepInBar === 12) {
    triggerRimClap(ctx, bus, now);
  }

  // 3. Silky 2-Step Hi-Hat Shuffle
  if (stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
    triggerHat(ctx, bus, now, stepInBar === 10);
  } else if (stepInBar === 7 || stepInBar === 15) {
    triggerHat(ctx, bus, now, false);
  }

  // 4. Warm Electric-Piano / Rhodes 9th Chords (syncopated on 0, 6, 10)
  if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
    const chordDur = stepInBar === 0 ? 0.85 : 0.5;
    const chordPeak = stepInBar === 0 ? 0.018 : 0.012;

    currentBar.chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const cGain = ctx.createGain();
      const strum = now + idx * 0.014;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, strum);
      osc.detune.setValueAtTime(idx % 2 === 0 ? -3 : 3, strum);

      cGain.gain.setValueAtTime(0.0001, strum);
      cGain.gain.linearRampToValueAtTime(chordPeak, strum + 0.018);
      cGain.gain.exponentialRampToValueAtTime(0.0001, strum + chordDur);

      osc.connect(cGain);
      cGain.connect(bus);
      osc.start(strum);
      osc.stop(strum + chordDur + 0.02);
    });
  }

  // 5. Minimalist, smooth atmospheric pad-bell motif (low-key, never squeaky)
  const motifFreq = currentBar.motif[stepInBar];
  if (motifFreq) {
    const osc = ctx.createOscillator();
    const mGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(motifFreq, now);

    mGain.gain.setValueAtTime(0.0001, now);
    mGain.gain.linearRampToValueAtTime(0.016, now + 0.04);
    mGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(mGain);
    mGain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.58);
  }

  ambientStep = (ambientStep + 1) % (GROOVE_BARS.length * 16);
}

function runScheduler(): void {
  const ctx = audioCtx;
  if (!ctx || !ambientEnabled || ctx.state !== 'running') return;
  if (typeof document !== 'undefined' && document.hidden) return;
  // after a pause the clock has moved on: restart just ahead of "now" instead of bursting missed notes
  if (nextStepTime < ctx.currentTime) nextStepTime = ctx.currentTime + 0.05;
  while (nextStepTime < ctx.currentTime + LOOKAHEAD_SECONDS) {
    scheduleAmbientStep(ctx, nextStepTime);
    nextStepTime += STEP_SECONDS;
  }
}

export function startAmbientMusic(): void {
  if (!ambientEnabled) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  ensureAmbientBus(ctx);
  if (ambientMasterGain) {
    const now = ctx.currentTime;
    ambientMasterGain.gain.cancelScheduledValues(now);
    ambientMasterGain.gain.setValueAtTime(Math.max(0.0001, ambientMasterGain.gain.value), now);
    ambientMasterGain.gain.linearRampToValueAtTime(0.85, now + 0.7);
  }

  if (ambientTimerId !== null) return;

  nextStepTime = ctx.currentTime + 0.05;
  runScheduler();
  ambientTimerId = window.setInterval(runScheduler, 25);
}

export function stopAmbientMusic(): void {
  if (ambientTimerId !== null) {
    window.clearInterval(ambientTimerId);
    ambientTimerId = null;
  }
  if (audioCtx && ambientMasterGain) {
    const now = audioCtx.currentTime;
    ambientMasterGain.gain.cancelScheduledValues(now);
    ambientMasterGain.gain.setValueAtTime(Math.max(0.0001, ambientMasterGain.gain.value), now);
    ambientMasterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  }
}

export function setAmbientMusicEnabled(enabled: boolean): void {
  ambientEnabled = enabled;
  storeSoundPreference(enabled);
  if (enabled) {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            startAmbientMusic();
          })
          .catch(() => {});
      } else {
        startAmbientMusic();
      }
    }
  } else {
    stopAmbientMusic();
  }
}

export function registerAudioUnlock(onStateChange?: (playing: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const tryStart = async () => {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }
    if (ctx.state === 'running') {
      if (ambientEnabled) {
        startAmbientMusic();
      }
      onStateChange?.(ambientEnabled);
      if (unlockListenersAttached) {
        window.removeEventListener('pointerdown', handleGesture);
        window.removeEventListener('keydown', handleGesture);
        unlockListenersAttached = false;
      }
    }
  };

  const handleGesture = () => {
    void tryStart();
  };

  const handleVisibility = () => {
    if (!audioCtx) return;
    if (document.hidden) {
      stopAmbientMusic();
    } else if (ambientEnabled && audioCtx.state === 'running') {
      startAmbientMusic();
    }
  };

  // Attempt immediate start (succeeds if browser autoplay policy allows)
  void tryStart();

  if (!unlockListenersAttached) {
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    unlockListenersAttached = true;
  }
  document.addEventListener('visibilitychange', handleVisibility);

  return () => {
    if (unlockListenersAttached) {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
      unlockListenersAttached = false;
    }
    document.removeEventListener('visibilitychange', handleVisibility);
    stopAmbientMusic();
  };
}

export function playHoverChime(enabled: boolean, step = 0): void {
  if (!enabled) return;
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs - lastHoverChimeMs < 70) return;

  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  lastHoverChimeMs = nowMs;

  // Dreamy G-major pentatonic celesta notes
  const scale = [783.99, 880.0, 987.77, 1174.66, 1318.51, 1567.98];
  const baseFreq = scale[Math.abs(step) % scale.length];
  const shimmerFreq = baseFreq * 1.5;
  const now = ctx.currentTime;

  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(baseFreq, now);
  osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.008, now + 0.18);

  gain1.gain.setValueAtTime(0.0005, now);
  gain1.gain.linearRampToValueAtTime(0.026, now + 0.012);
  gain1.gain.exponentialRampToValueAtTime(0.0005, now + 0.23);

  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc1.start(now);
  osc1.stop(now + 0.25);

  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  const start2 = now + 0.038;
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(shimmerFreq, start2);

  gain2.gain.setValueAtTime(0.0005, start2);
  gain2.gain.linearRampToValueAtTime(0.014, start2 + 0.012);
  gain2.gain.exponentialRampToValueAtTime(0.0005, start2 + 0.24);

  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  osc2.start(start2);
  osc2.stop(start2 + 0.26);
}

export function playSoftPop(enabled: boolean, pitchMultiplier = 1): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(420 * pitchMultiplier, now);
  osc.frequency.exponentialRampToValueAtTime(760 * pitchMultiplier, now + 0.055);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.09, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.095);
}

export function playSparkleChime(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [659.25, 880, 1174.66];
  const now = ctx.currentTime;

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.045;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + 0.24);
  });
}
