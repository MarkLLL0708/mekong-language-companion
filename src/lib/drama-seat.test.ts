import { describe, expect, it } from "vitest";
import { SCENARIOS, SEAT_ENDINGS, castLimits, castPool } from "./drama";

describe("hot seat drama", () => {
  it("has 10 scenarios where the user got caught", () => expect(SCENARIOS.me).toHaveLength(10));
  it("has 10 scenarios where the partner got caught", () => expect(SCENARIOS.them).toHaveLength(10));
  it("partner-caught rooms take 1 partner plus at most 1 friend", () => expect(castLimits("them")).toEqual({ min: 1, max: 2 }));
  it("user-caught rooms need exactly 2 lovers", () => expect(castLimits("me")).toEqual({ min: 2, max: 2 }));
  it("only shows characters of the gender the user dates", () =>
    expect(castPool([{ gender: "male", n: "Hoàng" }, { gender: "female", n: "Linh" }], "female").map((p) => p.n)).toEqual(["Linh"]));
  it("each side has its own endings", () => expect(SEAT_ENDINGS.me[0]!.id).not.toBe(SEAT_ENDINGS.them[0]!.id));
});

import { castLimits as cl, SCENARIOS as SC } from "./drama";
describe("bystander mode", () => {
  it("needs exactly 2 characters fighting each other", () => { expect(cl("watch")).toEqual({ min: 2, max: 2 }); });
  it("has its own scenarios", () => { expect(SC.watch.length).toBe(6); });
});
