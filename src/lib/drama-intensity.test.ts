import { describe, expect, it } from "vitest";
import { needsPanic, rankOutcome, rollWildcard, suspicionAfter, userSuspicionAfter } from "./drama-intensity";

describe("drama intensity", () => {
  it("a lie triggers the panic timer", () => expect(needsPanic([{ lying: true }], 10)).toBe(true));
  it("calm lines at low heat do not", () => expect(needsPanic([{}], 20)).toBe(false));
  it("lying raises suspicion by 18", () => expect(suspicionAfter(20, { lying: true })).toBe(38));
  it("timing out adds 25 suspicion", () => expect(userSuspicionAfter(30, null)).toBe(55));
  it("replying within 10s lowers suspicion", () => expect(userSuspicionAfter(30, 5)).toBe(20));
  it("no wildcards before round 2", () => expect(rollWildcard(1, [], () => 0)).toBeNull());
  it("wildcards never repeat", () => expect(rollWildcard(3, ["leak", "pocket", "location", "ragequit", "deleted"], () => 0)).toBeNull());
  it("guilty user with low suspicion is a Smooth Operator", () => expect(rankOutcome("me", 20, 0, 60).en).toBe("The Smooth Operator"));
  it("heat 95+ is a Total Meltdown", () => expect(rankOutcome("watch", 50, 80, 96).en).toBe("Total Meltdown"));
});
