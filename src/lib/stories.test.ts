import { describe, expect, it } from "vitest";
import { dailyMoments, storyReplyText } from "./stories";

const imgs = ["a.jpg", "b.jpg"];
describe("daily stories", () => {
  it("shows nothing before the first morning slot", () => {
    expect(dailyMoments("linh", imgs, new Date(2026, 10, 23, 6))).toEqual([]);
  });
  it("shows at most 3 moments by late night", () => {
    const m = dailyMoments("linh", imgs, new Date(2026, 10, 23, 23));
    expect(m.length).toBe(3);
  });
  it("only shows moments whose hour has passed", () => {
    const m = dailyMoments("linh", imgs, new Date(2026, 10, 23, 13));
    expect(m.every((x) => x.hour <= 13)).toBe(true);
  });
  it("always posts a morning moment once morning has passed", () => {
    for (const slug of ["a", "b", "c", "d", "e", "f"]) expect(dailyMoments(slug, imgs, new Date(2026, 10, 23, 9)).map((m) => m.slot)).toEqual(["morning"]);
  });
  it("has no moments without photos", () => {
    expect(dailyMoments("linh", [], new Date(2026, 10, 23, 23))).toEqual([]);
  });
  it("is stable within the same day", () => {
    const d = new Date(2026, 10, 23, 23);
    expect(dailyMoments("vy", imgs, d)).toEqual(dailyMoments("vy", imgs, new Date(2026, 10, 23, 23, 30)));
  });
  it("formats replies with the story caption", () => {
    expect(storyReplyText("Hoàng hôn", " đẹp quá ")).toBe('📸 "Hoàng hôn" — đẹp quá');
  });
});
