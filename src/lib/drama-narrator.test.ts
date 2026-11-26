import { describe, expect, it } from "vitest";
import { beatNarration, openingNarration, suspicionMood, watchUrl } from "./drama-narrator";

describe("drama narrator", () => {
  it("crasher entrance takes priority over other beats", () => {
    const n = beatNarration({ seat: "them", lines: [{ speaker: "Mai", lying: true }], round: 2, heat: 40, crasher: "Linh", lang: "en", seed: 1 });
    expect(n?.text).toContain("Nobody invited Linh");
  });
  it("names the visual proof that was dropped", () => {
    const n = beatNarration({ seat: "them", lines: [{ speaker: "Linh", evidence: { kind: "grab" } }], round: 1, heat: 30, lang: "en", seed: 0 });
    expect(n?.text).toContain("Linh slams the Grab ride");
  });
  it("captions never contain digits or currency", () => {
    for (let s = 0; s < 6; s++) {
      const n = beatNarration({ seat: "me", lines: [{ speaker: "Mai", lying: true }], round: s, heat: 90, lang: "vi", seed: s })!;
      expect(`${n.text} ${n.nudge}`).not.toMatch(/\d|VND|%/);
    }
  });
  it("lying beats describe body language, not a flat statement", () => {
    const n = beatNarration({ seat: "them", lines: [{ speaker: "Linh", lying: true }], round: 1, heat: 30, lang: "en", seed: 0 })!;
    expect(n.text.split(" ").length).toBeGreaterThan(15);
  });
  it("opening chapter speaks to the user in the chosen language", () => {
    expect(openingNarration("them", "Mai", ["Mai"], "en").title).toBe("Chapter 1 · The excuse");
    expect(openingNarration("them", "Mai", ["Mai"], "vi").title).toBe("Chương 1 · Lời bào chữa");
  });
  it("suspicion moods replace percentages", () => {
    expect(suspicionMood(30)).toBe("calm"); expect(suspicionMood(50)).toBe("sweaty"); expect(suspicionMood(70)).toBe("busted");
  });
  it("invite link opens the public watch page directly", () => {
    expect(watchUrl("https://tangpt.lovable.app", "abc")).toBe("https://tangpt.lovable.app/watch/abc");
  });
});
