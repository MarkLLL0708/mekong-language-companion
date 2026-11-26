import { describe, expect, it } from "vitest";
import { beatNarration, reactionFor, suspicionMood, watchUrl } from "./drama-narrator";

describe("Drama narrator context", () => {
  it("high heat alone does not imply crying", () => {
    expect(reactionFor({ speaker: "Linh", text: "Where were you?" })).toBe("question");
  });
  it("uses explicit tears in the current reply", () => {
    expect(reactionFor({ speaker: "Linh", text: "I'm crying. I trusted you." })).toBe("tears");
  });
  it("detects apologies before treating a reply as a lie", () => {
    expect(reactionFor({ speaker: "Mai", text: "Please forgive me", lying: true })).toBe("pleading");
  });
  it("does not insert a beat without a character exchange", () => {
    expect(beatNarration({ seat: "them", lines: [], round: 1, heat: 90, lang: "en", seed: 0 })).toBeNull();
  });
  it("suspicion moods replace percentages", () => {
    expect(suspicionMood(30)).toBe("calm"); expect(suspicionMood(50)).toBe("sweaty"); expect(suspicionMood(70)).toBe("busted");
  });
  it("invite link opens the public watch page directly", () => {
    expect(watchUrl("https://tangpt.lovable.app", "abc")).toBe("https://tangpt.lovable.app/watch/abc");
  });
});
