import { afterEach, describe, expect, it, vi } from "vitest";
import { DramaTurnControl, dramaSecondsLeft, waitForDramaMessage } from "./drama-turn-control";

afterEach(() => vi.useRealTimers());

describe("priority Drama Room interruptions", () => {
  it("the reply countdown never exceeds 30 seconds before its first tick", () => {
    expect(dramaSecondsLeft(1795687000000, 0, 30)).toBe(30);
    expect(dramaSecondsLeft(1795687000000, 1795687005000, 30)).toBe(25);
    expect(dramaSecondsLeft(1795687000000, 1795687031000, 30)).toBe(0);
  });
  it("a new user turn immediately cancels the typing avatar's old turn", () => {
    const turns = new DramaTurnControl();
    const old = turns.begin();
    const user = turns.begin();
    expect(old.aborted).toBe(true);
    expect(turns.current(old)).toBe(false);
    expect(turns.current(user)).toBe(true);
    expect(turns.running).toBe(true);
  });

  it("stale completion cannot stop the user's newer response", () => {
    const turns = new DramaTurnControl();
    const old = turns.begin();
    const user = turns.begin();
    turns.finish(old);
    expect(turns.running).toBe(true);
    turns.finish(user);
    expect(turns.running).toBe(false);
  });

  it("an interruption drops queued messages before their display delay ends", async () => {
    vi.useFakeTimers();
    const turns = new DramaTurnControl();
    const old = turns.begin();
    const queued = waitForDramaMessage(5000, old);
    turns.begin();
    expect(await queued).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("leaving the room prevents pending replies and deferred twists", () => {
    const turns = new DramaTurnControl();
    const signal = turns.begin();
    turns.cancel();
    expect(signal.aborted).toBe(true);
    expect(turns.current(signal)).toBe(false);
    expect(turns.running).toBe(false);
  });

  it("uninterrupted replies still display after their reading delay", async () => {
    vi.useFakeTimers();
    const turns = new DramaTurnControl();
    const signal = turns.begin();
    const queued = waitForDramaMessage(3200, signal);
    await vi.advanceTimersByTimeAsync(3200);
    expect(await queued).toBe(true);
    expect(turns.current(signal)).toBe(true);
  });
});