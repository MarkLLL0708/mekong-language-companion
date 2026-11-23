import { test } from "node:test";
import { strict as assert } from "node:assert";
import {
  EVAL_DEFAULT_ENGINE,
  EVAL_DIMENSIONS,
  EVAL_SCENARIOS,
  buildJudgePrompt,
  extractEvalMessages,
  parseJudgeResult,
} from "./evaluation";

test("scenarios have unique ids and exactly 5 nonempty user turns each", () => {
  const ids = EVAL_SCENARIOS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const scenario of EVAL_SCENARIOS) {
    assert.equal(scenario.user_turns.length, 5);
    for (const turn of scenario.user_turns) assert.ok(turn.trim().length > 0);
  }
});

test("rubric has 8 unique dimension keys", () => {
  assert.equal(EVAL_DIMENSIONS.length, 8);
  assert.equal(new Set(EVAL_DIMENSIONS.map((d) => d.key)).size, 8);
});

test("judge prompt includes every dimension, transcript, and persona context", () => {
  const prompt = buildJudgePrompt({
    personaName: "Linh",
    personaRegion: "Miền Bắc (Hà Nội)",
    personaDescription: "25 tuổi, designer, dịu dàng.",
    scenario: EVAL_SCENARIOS[0]!,
    transcript: [
      { role: "user", content: "ê đang làm gì đó" },
      { role: "assistant", content: "đang uống trà nè" },
    ],
  });
  for (const dim of EVAL_DIMENSIONS) assert.ok(prompt.includes(dim.key), dim.key);
  assert.ok(prompt.includes("ê đang làm gì đó"));
  assert.ok(prompt.includes("đang uống trà nè"));
  assert.ok(prompt.includes("Linh"));
  assert.ok(prompt.includes("Miền Bắc"));
  assert.ok(prompt.includes('"scores"'));
  assert.ok(prompt.includes('"overall_comment"'));
});

const validRaw = JSON.stringify({
  scores: Object.fromEntries(EVAL_DIMENSIONS.map((d) => [d.key, 4])),
  notes: { language_naturalness: "tự nhiên, đúng giọng" },
  overall_comment: "Hội thoại ổn.",
});

test("parseJudgeResult parses a valid judge response", () => {
  const result = parseJudgeResult(validRaw);
  assert.ok(result);
  assert.equal(result.scores["language_naturalness"], 4);
  assert.equal(result.notes["language_naturalness"], "tự nhiên, đúng giọng");
  assert.equal(result.overall_comment, "Hội thoại ổn.");
});

test("parseJudgeResult parses JSON wrapped in prose", () => {
  assert.ok(parseJudgeResult(`Đây là kết quả:\n${validRaw}\nXong.`));
});

test("parseJudgeResult clamps out-of-range scores to 1-5", () => {
  const raw = JSON.stringify({ scores: Object.fromEntries(EVAL_DIMENSIONS.map((d) => [d.key, 9])) });
  const result = parseJudgeResult(raw);
  assert.ok(result);
  for (const dim of EVAL_DIMENSIONS) assert.equal(result.scores[dim.key], 5);
});

test("parseJudgeResult rejects missing dimensions and non-JSON", () => {
  assert.equal(parseJudgeResult(JSON.stringify({ scores: { language_naturalness: 4 } })), null);
  assert.equal(parseJudgeResult("không có json ở đây"), null);
  assert.equal(parseJudgeResult(""), null);
});

test("extractEvalMessages extracts and cleans engine JSON messages", () => {
  const raw = JSON.stringify({
    messages: [{ text: "chào anh", delay_ms: 800 }, { text: "dạo này sao rồi", delay_ms: 1200 }],
    mood_delta: { energy: 1, affection: 1 },
  });
  assert.deepEqual(extractEvalMessages(raw), ["chào anh", "dạo này sao rồi"]);
  assert.deepEqual(extractEvalMessages(JSON.stringify({ messages: [{ text: "**chào** anh" }, { text: "  " }] })), ["chào anh"]);
});

test("extractEvalMessages returns null for non-engine output", () => {
  assert.equal(extractEvalMessages("chào anh, em đây"), null);
  assert.equal(extractEvalMessages(JSON.stringify({ messages: [] })), null);
});

test("default engine uses stage 2 with no image categories", () => {
  assert.equal(EVAL_DEFAULT_ENGINE.stage, 2);
  assert.deepEqual(EVAL_DEFAULT_ENGINE.imageCategories, []);
});
