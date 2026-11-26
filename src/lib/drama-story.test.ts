import { describe, expect, it } from "vitest";
import { SCENARIOS, SEAT_ENDINGS } from "./drama";
import { hasAdmission, storyFacts, storyTargetRule } from "./drama-story";

describe("fixed Drama roles", () => {
  it("recognizes a confession without treating a denial as one", () => {
    expect(hasAdmission("Linh, I lied about sleeping. I was at the bar with Vy.")).toBe(true);
    expect(hasAdmission("I didn't lie. Why won't you believe me?")).toBe(false);
  });
  it("does not offer partner-caught scenarios or endings", () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(["me", "watch"]);
    expect(Object.keys(SEAT_ENDINGS).sort()).toEqual(["me", "watch"]);
  });
  it.each(SCENARIOS.me)("anchors both selected characters in $id", ({ id }) => {
    for (const lang of ["en", "vi"] as const) {
      const facts = storyFacts("me", id, ["Linh", "Vy"], lang);
      expect(facts).toContain("Linh");
      expect(facts).toContain("Vy");
    }
  });
  it("places the user with Vy at the bar and Linh as the one who discovers it", () => {
    expect(storyFacts("me", "asleep", ["Linh", "Vy"], "en")).toBe("You told Linh you were going to sleep, then went to the bar with Vy. Linh saw the late-night story of you together. Vy was there with you, not Linh.");
  });
  it("keeps accusation targets on the user without blaming the other avatar", () => {
    expect(storyTargetRule("me")).toContain("Address alibi questions directly to the USER, never to the other avatar.");
    expect(storyTargetRule("me")).toContain("Both selected avatars date the USER.");
  });
  it("keeps a bystander out of the accused role", () => {
    expect(storyFacts("watch", "stolen-crush", ["Linh", "Vy"], "en")).toContain("You are their mutual friend, not the accused.");
  });
});