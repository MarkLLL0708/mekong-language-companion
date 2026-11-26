import { describe, expect, it, vi } from "vitest";
import { FREE_LINE_LIMIT, ROOM_UNLOCK_CREDITS, canAct, freeLinesLeft, parseRich } from "./drama";

// These rules cover deployment billing, independently of the temporary test bypass.
vi.mock("./test-mode", () => ({ PAYWALL_OFF: false }));

describe("drama paywall", () => {
  it("free rooms show 10 messages", () => { expect(FREE_LINE_LIMIT).toBe(10); expect(freeLinesLeft(7)).toBe(3); expect(freeLinesLeft(12)).toBe(0); });
  it("one room unlock costs 50 credits (50,000đ)", () => { expect(ROOM_UNLOCK_CREDITS).toBe(50); });
  it("only pass or paid rooms are the main star", () => {
    expect(canAct("free", false)).toBe(false);
    expect(canAct("locked", false)).toBe(false);
    expect(canAct("pass", false)).toBe(true);
    expect(canAct("paid", true)).toBe(true);
  });
  it("reads heartbeat, lie and receipt tags", () => {
    const l = parseRich({ speaker: "Hoàng", text: "[bpm=150][lie][grab: 2:15 sáng tới Q7] Anh đi làm mà" });
    expect(l).toMatchObject({ bpm: 150, lying: true, text: "Anh đi làm mà", evidence: { kind: "grab", caption: "2:15 sáng tới Q7" } });
  });
});
