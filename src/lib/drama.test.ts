import { describe, expect, it } from "vitest";
import { MAX_CAST, nextHeat, parseLines, pickSpeakers, isFinale } from "./drama";

describe("drama engine", () => {
  it("allows up to 5 characters", () => expect(MAX_CAST).toBe(5));
  it("receipts raise heat more than a red flag", () => expect(nextHeat(0, "receipts")).toBeGreaterThan(nextHeat(0, "redflag")));
  it("heat caps at 100", () => expect(nextHeat(95, "twist", true)).toBe(100));
  it("called-out character speaks first", () => expect(pickSpeakers(["Minh", "Khôi"], [], "Khôi")[0]).toBe("Khôi"));
  it("game ends after round 8", () => expect(isFinale(8, 40)).toBe(true));
  it("never admits an unselected speaker even with a dramatic entrance", () => {
    expect(parseLines("Linh: Explain yourself\nMinh: I just crashed in with proof", ["Linh"]).map((line) => line.speaker)).toEqual(["Linh"]);
  });
  it("parses only known speakers", () => expect(parseLines("Minh: hi\nBob: no\nKhôi: shut up", ["Minh", "Khôi"]).map((l) => l.speaker)).toEqual(["Minh", "Khôi"]));
});
