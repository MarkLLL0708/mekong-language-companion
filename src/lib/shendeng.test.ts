import { describe, expect, it } from "vitest";
import { firstSecondHint, listenModePrompt } from "./shendeng";

describe("shendeng", () => {
  it("just-listen mode forbids advice", () => {
    expect(listenModePrompt("listen")).toContain("Không khuyên");
  });
  it("unknown listen mode adds nothing", () => {
    expect(listenModePrompt("hack")).toBe("");
  });
  it("Sunday night gets a new-week check-in", () => {
    expect(firstSecondHint(0, 22)).toContain("Chủ nhật");
  });
  it("Monday morning gets encouragement", () => {
    expect(firstSecondHint(1, 8)).toContain("thứ Hai");
  });
  it("an ordinary afternoon adds no hint", () => {
    expect(firstSecondHint(3, 15)).toBe("");
  });
});
