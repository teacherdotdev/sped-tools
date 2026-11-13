// What a student hears when they choose, so they know they were understood: a bright
// two-note chime, made by the shared Web Audio player. Teachers can turn it off in
// Settings. Without Web Audio the board just lights up.
import { createWebAudioPlayer, type Note } from "@sped-tools/shared/sounds.ts";

const NOTES: Record<"chosen", Note[]> = {
  // A quick, bright rising pair: E5 then A5. Over in about half a second.
  chosen: [
    { frequency: 659.25, start: 0, length: 0.3 },
    { frequency: 880, start: 0.1, length: 0.45 },
  ],
};

const player = createWebAudioPlayer(NOTES);

export function playChime(): void {
  player.play("chosen");
}
