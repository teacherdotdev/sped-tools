import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWebAudioPlayer } from "./sounds.ts";

const NOTES = { chime: [{ frequency: 880, start: 0, length: 0.5 }] };

/** How a fake context answers `resume()`. */
type Resume = "runs" | "hangs" | "refuses";

/** A stand-in for the browser's AudioContext that records the notes it's given. */
class FakeContext {
  static made: FakeContext[] = [];
  static resume: Resume = "runs";
  state: AudioContextState = "suspended";
  currentTime = 0;
  /** Start times of the oscillators scheduled on this context. */
  started: number[] = [];
  closed = false;

  constructor() {
    FakeContext.made.push(this);
  }

  get destination() {
    return {};
  }

  resume(): Promise<void> {
    if (FakeContext.resume === "hangs") return new Promise(() => {});
    if (FakeContext.resume === "refuses")
      return Promise.reject(new Error("no"));
    // Like a browser, the context starts running a moment later, not during the call.
    return Promise.resolve().then(() => {
      this.state = "running";
    });
  }

  close(): Promise<void> {
    this.closed = true;
    this.state = "closed";
    return Promise.resolve();
  }

  createOscillator() {
    return {
      frequency: { setValueAtTime() {} },
      connect() {},
      disconnect() {},
      start: (at: number) => this.started.push(at),
      stop() {},
    };
  }

  createGain() {
    const param = {
      setValueAtTime() {},
      linearRampToValueAtTime() {},
      exponentialRampToValueAtTime() {},
    };
    return { gain: param, connect() {}, disconnect() {} };
  }
}

/** The window's gesture listeners, so a test can "tap". */
let listeners: Map<string, (() => void)[]>;

function tap() {
  for (const listener of listeners.get("pointerup") ?? []) listener();
}

/** Let promise callbacks run (and fake timers fire). */
async function settle(ms = 0) {
  await vi.advanceTimersByTimeAsync(ms);
}

beforeEach(() => {
  vi.useFakeTimers();
  FakeContext.made = [];
  FakeContext.resume = "runs";
  listeners = new Map();
  vi.stubGlobal("window", {
    AudioContext: FakeContext,
    addEventListener(type: string, listener: () => void) {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("createWebAudioPlayer", () => {
  it("plays straight away once the audio is running", async () => {
    const player = createWebAudioPlayer(NOTES);
    tap();
    await settle();
    const [context] = FakeContext.made;
    context.currentTime = 5;
    player.play("chime");
    // The note and its overtone, both starting just after now.
    expect(context.started).toEqual([5.01, 5.01]);
  });

  it("waits for paused audio to wake, then plays from that moment", async () => {
    const player = createWebAudioPlayer(NOTES);
    tap();
    await settle();
    const [context] = FakeContext.made;
    // The browser pauses audio, e.g. the iPad was locked; time moves on meanwhile.
    context.state = "suspended";
    player.play("chime");
    expect(context.started).toEqual([]);
    context.currentTime = 9;
    await settle();
    expect(context.started).toEqual([9.01, 9.01]);
  });

  it("drops a sound the audio won't wake for, and starts fresh audio on the next tap", async () => {
    const player = createWebAudioPlayer(NOTES);
    tap();
    await settle();
    const [stuck] = FakeContext.made;
    stuck.state = "interrupted" as AudioContextState;
    FakeContext.resume = "hangs";
    player.play("chime");
    await settle(1000);
    expect(stuck.started).toEqual([]);

    FakeContext.resume = "runs";
    tap();
    player.play("chime");
    await settle();
    expect(stuck.closed).toBe(true);
    const fresh = FakeContext.made[1];
    expect(fresh.started).toHaveLength(2);
  });

  it("replaces audio that refused to start", async () => {
    FakeContext.resume = "refuses";
    const player = createWebAudioPlayer(NOTES);
    player.play("chime");
    await settle();
    expect(FakeContext.made).toHaveLength(1);

    FakeContext.resume = "runs";
    player.play("chime");
    await settle();
    expect(FakeContext.made).toHaveLength(2);
    expect(FakeContext.made[1].started).toHaveLength(2);
  });

  it("stays quiet without Web Audio", () => {
    vi.stubGlobal("window", { addEventListener() {} });
    expect(() => createWebAudioPlayer(NOTES).play("chime")).not.toThrow();
  });
});
