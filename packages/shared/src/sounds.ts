// Short chimes made in code with the Web Audio API: no audio files to load or license.
//
// Each app names its own sounds and their notes, and its state module decides *which*
// sound to ask for (see `SoundPlayer`); this module only knows how to play them.
// Browsers only let audio start from a user gesture, so the audio context is created
// on the first tap anywhere on the page and resumed on any later tap that finds it
// paused (e.g. after the iPad was locked). A sound asked for while it's paused waits
// for it to run; a context that won't run is replaced on the next tap. Nothing here
// may throw: without Web Audio the app simply stays quiet.

/** Plays one of an app's sounds on request. Tests pass a recorder instead. */
export interface SoundPlayer<Sound extends string> {
  play(sound: Sound): void;
}

/** One note of a chime. */
export interface Note {
  /** Pitch in hertz. */
  frequency: number;
  /** Seconds after the sound starts. */
  start: number;
  /** Seconds from the start of the note until it has faded out. */
  length: number;
}

/** Loudest point of each note (full scale is 1): clearly audible but not startling. */
const PEAK = 0.22;
/** A quiet overtone an octave up makes a plain sine sound like a chime. */
const OVERTONE = 0.12;
/** Fade-in time; long enough to avoid a click, short enough to sound struck. */
const ATTACK = 0.015;
/** Gestures that browsers (including iOS Safari) accept as permission to play audio. */
const GESTURES = ["pointerup", "touchend", "click", "keydown"] as const;
/**
 * Longest a sound waits for paused audio to start again. Any later and it wouldn't
 * seem to belong to the tap, so it's dropped (and the next tap starts fresh audio).
 */
const WAKE_LIMIT_MS = 400;

type AudioContextClass = typeof AudioContext;

/** `AudioContext`, or Safari's prefixed `webkitAudioContext`, if the browser has one. */
function audioContextClass(): AudioContextClass | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as Window & {
    AudioContext?: AudioContextClass;
    webkitAudioContext?: AudioContextClass;
  };
  return w.AudioContext ?? w.webkitAudioContext;
}

function playNote(
  context: AudioContext,
  output: AudioNode,
  at: number,
  { frequency, start, length }: Note,
): void {
  const begin = at + start;
  const end = begin + length;
  const partials: [ratio: number, level: number, fade: number][] = [
    [1, PEAK, end],
    // The overtone fades sooner, so the note mellows as it rings.
    [2, PEAK * OVERTONE, begin + length * 0.6],
  ];
  for (const [ratio, level, fadeEnd] of partials) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency * ratio, begin);
    gain.gain.setValueAtTime(0, begin);
    gain.gain.linearRampToValueAtTime(level, begin + ATTACK);
    // An exponential fade sounds natural; it can't reach 0, so finish near silence.
    gain.gain.exponentialRampToValueAtTime(0.0001, fadeEnd);
    gain.gain.setValueAtTime(0, fadeEnd);
    oscillator.connect(gain);
    gain.connect(output);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(begin);
    oscillator.stop(fadeEnd + 0.02);
  }
}

/**
 * Ask a paused audio context to run again. True once it is running; false if it
 * isn't within `ms` (refused, or stuck the way iOS Safari can leave one after the
 * iPad was locked or a call came in).
 */
function resumed(audio: AudioContext, ms: number): Promise<boolean> {
  return new Promise((done) => {
    const finish = () => {
      clearTimeout(timer);
      done(audio.state === "running");
    };
    const timer = setTimeout(finish, ms);
    try {
      Promise.resolve(audio.resume()).then(finish, finish);
    } catch {
      finish();
    }
  });
}

/**
 * The real sound player for an app's sounds (`notes` gives each sound's notes). Call
 * once: it listens for taps to start (and restart) the audio context. Safe to call
 * where there is no `window` (tests, build).
 */
export function createWebAudioPlayer<Sound extends string>(
  notes: Record<Sound, readonly Note[]>,
): SoundPlayer<Sound> {
  let context: AudioContext | null = null;
  let unavailable = false;
  /** The context being woken up, if it's paused: true once it's running. */
  let waking: Promise<boolean> | null = null;
  /**
   * A wake-up that didn't take. The next tap replaces the context with a new one,
   * which is what reloading the page used to be needed for.
   */
  let stuck = false;

  function replace(): void {
    const old = context;
    context = null;
    waking = null;
    stuck = false;
    try {
      Promise.resolve(old?.close()).catch(() => {});
    } catch {
      // Already closed.
    }
  }

  /**
   * The audio context, created on first use and asked to run if it's paused. Only
   * called during a tap or key press, the only time browsers let audio start.
   */
  function wake(): AudioContext | null {
    if (unavailable) return null;
    if (context && (stuck || context.state === "closed")) replace();
    if (!context) {
      try {
        const Context = audioContextClass();
        if (!Context) {
          unavailable = true;
          return null;
        }
        context = new Context();
      } catch {
        unavailable = true;
        return null;
      }
    }
    // "suspended" before the first tap and after the browser pauses audio (e.g. the
    // iPad was locked); "interrupted" on iOS after a call.
    if (context.state !== "running" && !waking) {
      const audio = context;
      waking = resumed(audio, WAKE_LIMIT_MS).then((running) => {
        if (audio === context) {
          waking = null;
          if (!running) stuck = true;
        }
        return running;
      });
    }
    return context;
  }

  function schedule(audio: AudioContext, sound: Sound): void {
    try {
      // A hair in the future, so the first note's fade-in is never cut short.
      const at = audio.currentTime + 0.01;
      for (const note of notes[sound]) {
        playNote(audio, audio.destination, at, note);
      }
    } catch {
      // A browser quirk must never break the app.
    }
  }

  // Every tap wakes the audio, not just the first: browsers pause it again later.
  if (typeof window !== "undefined") {
    for (const type of GESTURES) {
      window.addEventListener(type, () => void wake(), {
        capture: true,
        passive: true,
      });
    }
  }

  return {
    play(sound) {
      const audio = wake();
      if (!audio) return;
      if (audio.state === "running") {
        schedule(audio, sound);
        return;
      }
      // Paused: play once it's running again, from then. Scheduled now, a short
      // chime would start and fade before the audio woke, and never be heard.
      void waking?.then((running) => {
        if (running && audio === context) schedule(audio, sound);
      });
    },
  };
}
