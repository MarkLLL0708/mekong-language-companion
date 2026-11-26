import { describe, expect, it } from "vitest";
import { dramaHeadline } from "./drama-headlines";

describe("tabloid headlines", () => {
  it("names the leaked proof when the user begs", () => {
    const h = dramaHeadline({ seat: "me", cast: ["Linh", "Vy"], scenarioTitle: "Going to sleep", ending: "beg", proofKind: "grab", seed: 0, lang: "en" });
    expect(h.headline).toContain("MIDNIGHT GRAB RECEIPT");
  });
  it("writes Vietnamese copy in Vietnamese mode", () => {
    const h = dramaHeadline({ seat: "me", cast: ["Linh", "Vy"], scenarioTitle: "Ngủ rồi", ending: "Block cả nhóm và biến mất", seed: 0, lang: "vi" });
    expect(h.headline).toContain("BLOCK CẢ NHÓM");
  });
});
