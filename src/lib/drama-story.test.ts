import { describe, expect, it } from "vitest";
import { CHAOS_CARDS, SCENARIOS, SEAT_ENDINGS, parseRich } from "./drama";
import { constrainStoryEvidence, hasAdmission, proofRequested, storyEndingRule, storyFacts, storyProof, storyTargetRule } from "./drama-story";
import { openingNarration, beatNarration } from "./drama-narrator";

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

const paths = (Object.keys(SCENARIOS) as (keyof typeof SCENARIOS)[]).flatMap((seat) => SCENARIOS[seat].map((scenario) => ({ seat, ...scenario })));

describe("all 16 story paths from setup through ending", () => {
  it.each(paths)("keeps $seat / $id evidence fixed in both languages and every ending", ({ seat, id }) => {
    for (const names of [["Linh", "Vy"], ["Hoàng", "Khôi"]]) {
      const proof = storyProof(seat, id, names);
      if (!proof) throw new Error(`Missing proof for ${id}`);
      for (const lang of ["en", "vi"] as const) {
        const facts = storyFacts(seat, id, names, lang);
        expect(facts).toContain(names[0]); expect(facts).toContain(names[1]);
        expect(openingNarration(seat, "", names, lang, id).text).toBe(facts);
        expect(proof.caption[lang === "en" ? 1 : 0]).not.toMatch(/\{first\}|\{second\}/);
        // Even a plausible-looking model twist must not replace the scenario evidence.
        const model = [parseRich({ speaker: names[0] ?? "", text: "[bank: A new lover paid for a hotel at midnight] Look!" }), parseRich({ speaker: names[1] ?? "", text: "[location: New hotel] Explain!" })];
        expect(constrainStoryEvidence(model, proof, lang, false).every((line) => !line.evidence)).toBe(true);
        const requested = constrainStoryEvidence(model, proof, lang, true);
        expect(requested[0]?.evidence).toEqual({ kind: proof.kind, caption: proof.caption[lang === "en" ? 1 : 0] });
        expect(requested[1]?.evidence).toBeUndefined();
        const confessionBeat = beatNarration({ seat, scenarioId: id, lines: model, userMove: "I admit", round: 3, heat: 80, seed: 1, lang });
        if (seat === "me") expect(confessionBeat?.nudge).toBe(lang === "en" ? "What will you do to repair this?" : "Bạn sẽ làm gì để sửa sai?");
        for (const ending of SEAT_ENDINGS[seat]) {
          expect(storyEndingRule(seat, ending[lang], names)).toContain("Resolve THIS conflict using existing facts");
          expect(constrainStoryEvidence(model, proof, lang, false).some((line) => line.evidence)).toBe(false);
        }
      }
    }
  });
  it("uses the selected other lover's name in the recording, not a hardcoded Vy", () => {
    expect(storyProof("me", "wrong-name", ["Hoàng", "Khôi"])?.caption[1]).toBe("Good night… Khôi 💕");
  });
  it("keeps the wedding guest, debt and exclusion roles explicit", () => {
    expect(storyFacts("watch", "wedding-plus-one", ["Linh", "Vy"], "en")).toContain("Vy brought Linh's ex");
    expect(storyFacts("watch", "money-owed", ["Linh", "Vy"], "en")).toContain("Vy owes Linh");
    expect(storyFacts("watch", "secret-group", ["Linh", "Vy"], "en")).toContain("Vy created a chat group excluding Linh");
    expect(storyFacts("watch", "birthday-snub", ["Linh", "Vy"], "en")).toContain("Vy hosted the birthday party");
  });
  it("does not invent an identified screenshot leaker or bag payment", () => {
    expect(storyFacts("watch", "leaked-screenshot", ["Linh", "Vy"], "en")).toContain("the leaker is unconfirmed");
    expect(storyProof("watch", "money-owed", ["Linh", "Vy"])?.items).toBeUndefined();
  });
  it("rejects a mismatched mode/scenario before a story starts", () => {
    expect(storyProof("watch", "asleep", ["Linh", "Vy"])).toBeUndefined();
    expect(storyProof("me", "asleep", ["Linh"])).toBeUndefined();
  });
  it("shows messages and boarding passes, not invented recordings or bank payments", () => {
    expect(storyProof("me", "second-phone", ["Linh", "Vy"])).toMatchObject({ kind: "story", format: "chat" });
    expect(storyProof("me", "business-trip", ["Linh", "Vy"])).toMatchObject({ kind: "story", format: "ticket" });
    expect(storyProof("me", "camera-roll", ["Linh", "Vy"])?.caption[1]).not.toContain("bed");
  });
  it("rechecks proof instead of leaking a different bank statement", () => {
    const recheck = CHAOS_CARDS.find((card) => card.id === "bank");
    expect(recheck?.en).toBe("Recheck the proof");
    expect(proofRequested("", recheck?.prompt ?? "")).toBe(true);
    expect(proofRequested("Fine… I'll confess", "")).toBe(false);
  });
  it("does not choose a lover on the user's behalf at the ending", () => {
    expect(storyEndingRule("me", "pickone", ["Linh", "Vy"])).toContain("otherwise ask which one");
    expect(storyEndingRule("watch", "leave", ["Linh", "Vy"])).toContain("not to a romantic breakup with the user");
  });
  it("keeps leaked receipt times and venues out of dialogue even when the model omits a tag", () => {
    const proof = storyProof("me", "double-dinner", ["Linh", "Vy"]);
    if (!proof) throw new Error("Missing restaurant proof");
    const lines = constrainStoryEvidence([parseRich({ speaker: "Vy", text: "Explain this! 21:04 Le Jardin Bistro · Quận 3" })], proof, "en", false);
    expect(lines[0]?.text).toBe("Explain this!");
    expect(lines[0]?.evidence).toBeUndefined();
  });
});