import { describe, expect, it } from "vitest";
import { isReadingLatest } from "./drama-reading";

describe("Drama reading position", () => {
  it("does not follow when reading earlier messages", () => {
    expect(isReadingLatest(100, 1500, 400)).toBe(false);
  });
  it("follows when within 24 pixels of the latest message", () => {
    expect(isReadingLatest(1076, 1500, 400)).toBe(true);
    expect(isReadingLatest(1075, 1500, 400)).toBe(false);
  });
});