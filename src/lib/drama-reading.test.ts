import { describe, expect, it } from "vitest";
import { isReadingLatest } from "./drama-reading";

describe("Drama reading position", () => {
  it("does not follow when reading earlier messages", () => {
    expect(isReadingLatest(100, 1500, 400)).toBe(false);
  });
  it("follows when within eighty pixels of the latest message", () => {
    expect(isReadingLatest(1020, 1500, 400)).toBe(true);
    expect(isReadingLatest(1019, 1500, 400)).toBe(false);
  });
});