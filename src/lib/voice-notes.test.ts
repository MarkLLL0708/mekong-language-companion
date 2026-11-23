import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { pickVoiceNotes, VOICE_NOTE_MAX_CHARS } from "./voice-notes";

const ai = (i: number, text: string) => ({ id: `a${i}`, from: "ai", text });
describe("voice note rhythm", () => {
  it("never voices two replies close together, even if all are intimate", () => {
    const thread = Array.from({ length: 20 }, (_, i) => ai(i, "nhớ nha"));
    const ids = [...pickVoiceNotes(thread)].map((id) => Number(id.slice(1)));
    for (let k = 1; k < ids.length; k += 1) assert.ok(ids[k]! - ids[k - 1]! >= 5);
    assert.ok(!pickVoiceNotes(thread).has("a0"));
  });
  it("speaks after at most 8 plain texts when lines are short", () => {
    const thread = Array.from({ length: 8 }, (_, i) => ai(i, "ok luôn"));
    assert.deepEqual([...pickVoiceNotes(thread)], ["a7"]);
  });
  it("never voices long replies, links, gifts or emoji-only messages", () => {
    const bad = ["nhớ ".repeat(VOICE_NOTE_MAX_CHARS), "nhớ nha https://youtube.com/x", "🎁 nhớ nha", "😘"];
    const thread = Array.from({ length: 40 }, (_, i) => ai(i, bad[i % 4]!));
    assert.equal(pickVoiceNotes(thread).size, 0);
  });
  it("stays stable when new messages arrive", () => {
    const thread = Array.from({ length: 12 }, (_, i) => ai(i, i % 3 ? "ừ" : "ngủ ngon nha"));
    const before = pickVoiceNotes(thread.slice(0, 8));
    const after = pickVoiceNotes(thread);
    for (const id of before) assert.ok(after.has(id));
  });
});
