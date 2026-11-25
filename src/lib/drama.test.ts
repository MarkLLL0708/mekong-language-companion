import { describe, expect, it } from "vitest";
import { CRASH_HEAT, MAX_CAST, nextHeat, parseLines, pickCrasher, pickSpeakers, shouldCrash, isFinale } from "./drama";

describe("drama engine", () => {
  it("allows up to 5 characters", () => expect(MAX_CAST).toBe(5));
  it("crasher joins only once heat reaches the threshold", () => {
    expect(shouldCrash(CRASH_HEAT - 1, false, true, 0)).toBe(false);
    expect(shouldCrash(20, false, true, 1, () => 0)).toBe(false);
    expect(shouldCrash(20, false, true, 2, () => 0.1)).toBe(true);
    expect(shouldCrash(20, false, true, 4, () => 0.99)).toBe(true);
    expect(shouldCrash(CRASH_HEAT, false, true)).toBe(true);
    expect(shouldCrash(90, true, true)).toBe(false);
  });
  it("receipts raise heat more than a red flag", () => expect(nextHeat(0, "receipts")).toBeGreaterThan(nextHeat(0, "redflag")));
  it("heat caps at 100", () => expect(nextHeat(95, "twist", true)).toBe(100));
  it("called-out character speaks first", () => expect(pickSpeakers(["Minh", "Khôi"], [], "Khôi")[0]).toBe("Khôi"));
  it("crasher can be a different gender from the cast", () => {
    const c = pickCrasher([{ slug: "a", name: "Minh", gender: "male", personality: "", city: "" }, { slug: "b", name: "Linh", gender: "female", personality: "", city: "" }, { slug: "c", name: "Khôi", gender: "male", personality: "", city: "" }],
      [{ slug: "a", name: "Minh", gender: "male", personality: "", city: "" }], () => 0);
    expect(c?.name).toBe("Linh");
  });
  it("game ends after round 8", () => expect(isFinale(8, 40)).toBe(true));
  it("parses only known speakers", () => expect(parseLines("Minh: hi\nBob: no\nKhôi: shut up", ["Minh", "Khôi"]).map((l) => l.speaker)).toEqual(["Minh", "Khôi"]));
});
