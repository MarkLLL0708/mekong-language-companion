import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHAOS_CARDS, SCENARIOS, SEAT_ENDINGS, type HotSeat, type RichLine } from "./drama";
import { WILDCARDS } from "./drama-intensity";
import { storyFacts, storyProof } from "./drama-story";

const { generate, rpc } = vi.hoisted(() => ({ generate: vi.fn(), rpc: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    const chain = { middleware: () => chain, inputValidator: () => chain, handler: (fn: unknown) => fn };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("./gemini.server", () => ({ askGemini: generate }));
import { dramaTurn } from "./drama.functions";

const paths = (Object.keys(SCENARIOS) as HotSeat[]).flatMap((seat) => SCENARIOS[seat].map((scenario) => ({ seat, ...scenario })));
const request = (seat: HotSeat, id: string, lang: "en" | "vi") => ({
  room_id: "11111111-1111-4111-8111-111111111111", scenarioId: id, role: seat, lang,
  cast: ["Linh", "Vy"].map((name) => ({ name, slug: name.toLowerCase(), gender: "female", city: "", personality: "" })),
  speakers: ["Linh", "Vy"], topic: id, rumor: "Old unrelated payment summary must not establish facts", heat: 60,
  history: [] as { speaker: string; text: string }[], userMove: "", chaos: "", finale: "", spectator: "", userGender: "unspecified", accused: "", opening: false, admitted: false, interrupted: false, interruptedSpeaker: "",
});
type Request = ReturnType<typeof request>;
const run = dramaTurn as unknown as (args: { data: Request; context: { supabase: { rpc: typeof rpc } } }) => Promise<{ lines: RichLine[]; blocked: string }>;
const invoke = (data: Request) => run({ data, context: { supabase: { rpc } } });

beforeEach(() => {
  generate.mockReset(); rpc.mockReset();
  rpc.mockResolvedValue({ data: { allowed: true, remaining: 99 } });
  generate.mockResolvedValue("Linh: [bpm=90][bank: New hotel, new lover, midnight payment] Explain this!\nVy: [bpm=85][location: Another apartment] I want an answer.\nMinh: I just joined with proof!");
});

describe("actual Drama turn boundaries across the catalog", () => {
  it.each(paths)("holds $seat / $id through opening, chaos, wildcards, friends and all endings", async ({ seat, id }) => {
    for (const lang of ["en", "vi"] as const) {
      const base = request(seat, id, lang);
      const proof = storyProof(seat, id, ["Linh", "Vy"]);
      if (!proof) throw new Error(`Missing evidence: ${id}`);
      const opening = await invoke({ ...base, opening: true });
      expect(opening.lines.map((l) => l.speaker)).toEqual(["Linh", "Vy"]);
      expect(opening.lines.every((l) => !l.evidence)).toBe(true);
      const prompt = generate.mock.calls.at(-1)?.[2] as string;
      expect(prompt).toContain(storyFacts(seat, id, ["Linh", "Vy"], lang));
      expect(prompt).not.toContain(base.rumor);
      for (const chaos of [...CHAOS_CARDS, ...WILDCARDS]) {
        const response = await invoke({ ...base, chaos: chaos.prompt });
        for (const line of response.lines) {
          if (line.evidence) expect(line.evidence).toEqual({ kind: proof.kind, caption: proof.caption[lang === "en" ? 1 : 0] });
        }
        expect(response.lines.filter((l) => l.evidence).length).toBeLessThanOrEqual(1);
      }
      const friend = await invoke({ ...base, spectator: "Alex", userMove: "A new lover paid for a hotel. Show the receipt!" });
      expect(friend.lines[0]?.evidence).toEqual({ kind: proof.kind, caption: proof.caption[lang === "en" ? 1 : 0] });
      for (const ending of SEAT_ENDINGS[seat]) {
        const response = await invoke({ ...base, finale: ending[lang], userMove: "Show proof!" });
        expect(response.lines.every((l) => !l.evidence)).toBe(true);
        expect(generate.mock.calls.at(-1)?.[2]).toContain("ENDING CONTINUITY:");
      }
    }
  });
  it("retains an earlier confession during later automatic turns", async () => {
    await invoke({ ...request("me", "asleep", "en"), history: [{ speaker: "Người dùng", text: "I lied. I was with Vy." }], chaos: WILDCARDS[0]?.prompt ?? "" });
    expect(generate.mock.calls.at(-1)?.[2]).toContain("ADMISSION ALREADY ESTABLISHED");
  });
  it("does not treat an invited friend's confession as the user's", async () => {
    await invoke({ ...request("me", "asleep", "en"), history: [{ speaker: "Bạn của người dùng (Alex)", text: "I lied." }] });
    expect(generate.mock.calls.at(-1)?.[2]).not.toContain("ADMISSION ALREADY ESTABLISHED");
  });
  it("retains the admission after the short model history has moved past it", async () => {
    await invoke({ ...request("me", "asleep", "en"), admitted: true, history: [{ speaker: "Vy", text: "What will change now?" }] });
    expect(generate.mock.calls.at(-1)?.[2]).toContain("ADMISSION ALREADY ESTABLISHED");
    await invoke({ ...request("watch", "secret-group", "en"), admitted: true });
    expect(generate.mock.calls.at(-1)?.[2]).not.toContain("ADMISSION ALREADY ESTABLISHED");
  });
  it("does not accept a story from the wrong mode", async () => {
    await expect(invoke(request("watch", "asleep", "en"))).rejects.toThrow("invalid_story_setup");
    expect(generate).not.toHaveBeenCalled(); expect(rpc).not.toHaveBeenCalled();
  });
});