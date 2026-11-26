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
    expect(beatNarration({ seat: "me", lines: [], round: 1, heat: 90, lang: "en", seed: 0 })).toBeNull();
  });
  it("suspicion moods replace percentages", () => {
    expect(suspicionMood(30)).toBe("calm"); expect(suspicionMood(50)).toBe("sweaty"); expect(suspicionMood(70)).toBe("busted");
  });
  it("invite link opens the public watch page directly", () => {
    expect(watchUrl("https://tangpt.lovable.app", "abc")).toBe("https://tangpt.lovable.app/watch/abc");
  });
  it("treats crying emoji and hurt words as tears", () => {
    expect(reactionFor({ speaker: "Linh", text: "I trusted you 💔" })).toBe("tears");
  });
  it("recognizes shock", () => {
    expect(reactionFor({ speaker: "Mai", text: "Wait, what?! Since when?" })).toBe("shock");
  });
  it("tearful beat describes the character crying, not a generic footer", () => {
    const b = beatNarration({ seat: "me", lines: [{ speaker: "Linh", text: "How could you 😭" }, { speaker: "Mai", text: "Wow." }], round: 2, heat: 50, lang: "en", seed: 0 });
    expect(b?.text).toMatch(/Linh/);
    expect(b?.text).toMatch(/tear|sob|choked|red/);
    expect(b?.text).not.toContain("Neither has accepted your explanation");
    expect(b?.nudge).not.toBe("Explain—or own it.");
  });
  it("uses male pronouns for male characters", () => {
    const b = beatNarration({ seat: "me", lines: [{ speaker: "Khôi", text: "Wait, what?!" }], round: 1, heat: 30, lang: "en", seed: 0, genders: { "Khôi": "male" } });
    expect(b?.text).not.toMatch(/\b(she|her)\b/i);
  });
  it("consecutive chapters do not repeat the same caption", () => {
    const lines = [{ speaker: "Linh", text: "Where were you?" }];
    const a = beatNarration({ seat: "me", lines, round: 5, heat: 60, lang: "en", seed: 0 });
    const b = beatNarration({ seat: "me", lines, round: 6, heat: 60, lang: "en", seed: 0 });
    expect(a?.text).not.toBe(b?.text);
  });
});
