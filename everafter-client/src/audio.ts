/**
 * A tiny generative ambience engine. It synthesises soft chords in the browser
 * so a card can have music without hosting audio files or making third-party
 * requests. Audio only starts from a user gesture (the reveal/toggle button).
 */

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

type Track = {
  chords: number[][];
  arp?: number[];
  beat: number;
  wave: OscillatorType;
  cutoff: number;
  gain: number;
};

const TRACKS: Record<string, Track> = {
  "music-box": {
    chords: [[72, 76, 79, 84], [69, 72, 76, 81], [65, 69, 72, 77], [67, 71, 74, 79]],
    arp: [84, 79, 76, 72, 76, 79, 81, 76],
    beat: 0.48, wave: "triangle", cutoff: 2600, gain: 0.055,
  },
  twilight: {
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 60], [55, 59, 62, 67]],
    beat: 3.8, wave: "sine", cutoff: 1200, gain: 0.07,
  },
  seaside: {
    chords: [[62, 66, 69, 74], [59, 62, 66, 71], [55, 59, 62, 67], [57, 61, 64, 69]],
    arp: [74, 69, 66, 62, 66, 69, 71, 69],
    beat: 0.62, wave: "sine", cutoff: 1900, gain: 0.065,
  },
  starlight: {
    chords: [[60, 67, 72, 79], [58, 65, 70, 77], [55, 62, 67, 74], [57, 64, 69, 76]],
    arp: [84, 79, 76, 72, 79, 84, 88, 84],
    beat: 0.42, wave: "sine", cutoff: 2400, gain: 0.05,
  },
};

let ctx: AudioContext | null = null;
let timer: number | null = null;
let master: GainNode | null = null;

export const stopAmbient = () => {
  if (timer !== null) { window.clearInterval(timer); timer = null; }
  if (master && ctx) {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0.0001, now, 0.12);
    const old = ctx;
    window.setTimeout(() => old.close().catch(() => undefined), 500);
  }
  ctx = null;
  master = null;
};

export function startAmbient(trackId: string | undefined, volume = 0.5) {
  stopAmbient();
  const track = trackId ? TRACKS[trackId] : undefined;
  if (!track) return;
  const AudioCtor = window.AudioContext ?? (window as any).webkitAudioContext;
  if (!AudioCtor) return;

  ctx = new AudioCtor();
  const context = ctx;
  master = context.createGain();
  master.gain.value = 0.0001;
  const filter = context.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = track.cutoff;
  filter.Q.value = 0.5;

  const delay = context.createDelay(1.2);
  delay.delayTime.value = 0.42;
  const feedback = context.createGain();
  feedback.gain.value = 0.28;
  const wet = context.createGain();
  wet.gain.value = 0.22;

  master.connect(filter);
  filter.connect(context.destination);
  filter.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(context.destination);

  const target = Math.min(0.8, Math.max(0, volume)) * (track.gain / 0.06) * 0.06;
  master.gain.setTargetAtTime(target, context.currentTime, 0.8);

  let step = 0;
  const playNote = (note: number, at: number, length: number, loud = 1) => {
    const osc = context.createOscillator();
    const env = context.createGain();
    osc.type = track.wave;
    osc.frequency.value = midi(note);
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(0.18 * loud, at + 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(env);
    env.connect(master!);
    osc.start(at);
    osc.stop(at + length + 0.05);
  };

  const schedule = () => {
    if (!ctx || !master) return;
    const at = ctx.currentTime + 0.08;
    if (track.arp) {
      const note = track.arp[step % track.arp.length];
      playNote(note, at, 1.9, 0.55);
      if (step % 8 === 0) {
        const chord = track.chords[Math.floor(step / 8) % track.chords.length];
        chord.forEach((n, i) => playNote(n - 12, at + i * 0.03, track.beat * 7, 0.3));
      }
    } else {
      const chord = track.chords[step % track.chords.length];
      chord.forEach((n, i) => playNote(n, at + i * 0.09, track.beat * 1.5, 0.55));
    }
    step++;
  };

  schedule();
  timer = window.setInterval(schedule, track.beat * 1000);
  if (context.state === "suspended") context.resume().catch(() => undefined);
}

export const audioTrackIds = Object.keys(TRACKS);
