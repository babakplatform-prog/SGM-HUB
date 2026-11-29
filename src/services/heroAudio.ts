// Clean Web Audio API civic broadcast harmony for Hero Video Spotlight playback
let audioCtx: AudioContext | null = null;
let loopTimer: number | null = null;
let masterGain: GainNode | null = null;

const CIVIC_CHORDS = [
  [261.63, 329.63, 392.0], // C major
  [293.66, 369.99, 440.0], // D major
  [246.94, 329.63, 392.0], // E minor7 feel
  [261.63, 329.63, 392.0, 523.25], // Uplifting resolution
];

function playChord(notes: number[], ctx: AudioContext, gainNode: GainNode) {
  const now = ctx.currentTime;
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();
    osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.055 / notes.length, now + 0.18);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    osc.connect(noteGain);
    noteGain.connect(gainNode);
    osc.start(now);
    osc.stop(now + 1.9);
  });
}

export function startHeroSound(): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!AudioCtx) return;

  stopHeroSound();

  try {
    audioCtx = audioCtx || new AudioCtx();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.65, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);

    let step = 0;
    playChord(CIVIC_CHORDS[step % CIVIC_CHORDS.length], audioCtx, masterGain);
    loopTimer = window.setInterval(() => {
      if (!audioCtx || !masterGain) return;
      step += 1;
      playChord(CIVIC_CHORDS[step % CIVIC_CHORDS.length], audioCtx, masterGain);
    }, 1850);
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

export function stopHeroSound(): void {
  if (loopTimer !== null) {
    window.clearInterval(loopTimer);
    loopTimer = null;
  }
  if (masterGain && audioCtx) {
    try {
      masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.05);
    } catch {
      // Ignore cleanup errors
    }
  }
}
