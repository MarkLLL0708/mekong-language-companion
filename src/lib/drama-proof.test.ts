import { describe, expect, it } from "vitest";
import { SCENARIOS, SCENARIO_PROOF, parseRich } from "./drama";

describe("scenario receipts", () => {
  it("every scenario opens with a pinned piece of proof", () => {
    for (const s of [...SCENARIOS.me, ...SCENARIOS.them]) expect(SCENARIO_PROOF[s.id], s.id).toBeDefined();
  });
  it("the 3 AM Grab scenario shows a Grab receipt at 03:40", () => {
    expect(SCENARIO_PROOF["grab-receipt"]).toMatchObject({ kind: "grab", time: "03:40" });
  });
  it("reads restaurant bill and bank alert tags from the characters", () => {
    expect(parseRich({ speaker: "Vy", text: "[bill: Lửa Rooftop 23:48, 2 Negroni] Nhìn đi!" }).evidence).toEqual({ kind: "bill", caption: "Lửa Rooftop 23:48, 2 Negroni" });
    const mid = parseRich({ speaker: "Khôi", text: "Look! [story: User clinking glasses with an unknown person, tagged at Lửa Rooftop at 02:15 AM] I trusted you!" });
    expect(mid.text).not.toContain("[");
    expect(mid.evidence?.kind).toBe("story");
    expect(parseRich({ speaker: "Vy", text: "[bank: Sephora 17:20 -4.550.000đ] Ai đây?" }).evidence?.kind).toBe("bank");
  });
});
