// The board's two sounds. The shared player (`@sped-tools/shared/sounds.ts`) makes
// them in code; the board state module decides when to ask for each.
import {
  createWebAudioPlayer as createPlayer,
  type Note,
  type SoundPlayer as Player,
} from "@sped-tools/shared/sounds.ts";

/** A sound the board can ask for. */
export type Sound = "tokenEarned" | "completed";

/** Plays a sound on request. Given to the board state module; tests pass a recorder. */
export type SoundPlayer = Player<Sound>;

const NOTES: Record<Sound, Note[]> = {
  // A soft single chime (A5).
  tokenEarned: [{ frequency: 880, start: 0, length: 0.5 }],
  // A short rising chime: C5, E5, G5. Ends after about 0.85 s.
  completed: [
    { frequency: 523.25, start: 0, length: 0.4 },
    { frequency: 659.25, start: 0.13, length: 0.4 },
    { frequency: 783.99, start: 0.26, length: 0.6 },
  ],
};

/** The board's real sound player (see the shared module for how it starts). */
export function createWebAudioPlayer(): SoundPlayer {
  return createPlayer(NOTES);
}
