import { describe, expect, it } from "vitest";
import { routineFor, paceDelay } from "./persona-routine";
import { levelFor, progressFor, daysKnown } from "./relationship-progress";

// Times are UTC; Vietnam is UTC+7. 2026-11-23 is a Monday.
describe("daily routine", () => {
  it("is asleep at 2am Vietnam time", () => expect(routineFor("bac", new Date("2026-11-22T19:00:00Z")).key).toBe("sleep"));
  it("is at work at 10am on a weekday, with slow replies", () => {
    const r = routineFor("bac", new Date("2026-11-23T03:00:00Z"));
    expect(r.key).toBe("work"); expect(paceDelay(r.pace)).toBeGreaterThan(0);
  });
  it("has weekend coffee at 10am Saturday instead of work", () => expect(routineFor("nam", new Date("2026-11-28T03:00:00Z")).key).toBe("brunch"));
  it("relaxes near the character's own city in the evening", () => expect(routineFor("tay", new Date("2026-11-23T13:00:00Z")).en).toContain("Ninh Kieu"));
});

describe("relationship levels", () => {
  it("starts as new acquaintance", () => expect(levelFor(0)).toBe(0));
  it("reaches friends at 15 points", () => expect(levelFor(15)).toBe(1));
  it("reaches dating at 250 points", () => expect(levelFor(250)).toBe(5));
  it("shows halfway progress between levels", () => expect(progressFor(60)).toEqual({ level: 2, ratio: 0.5, toNext: 20 }));
  it("counts the first day as day 1", () => expect(daysKnown("2026-11-23T00:00:00Z", new Date("2026-11-23T10:00:00Z"))).toBe(1));
});
