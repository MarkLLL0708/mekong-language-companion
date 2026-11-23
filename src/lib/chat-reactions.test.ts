import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { reactionCost, sendBackFor, FREE_REACTIONS_PER_DAY } from "./chat-reactions";

describe("chat reactions", () => {
  it("first 10 reactions per day are free", () => {
    assert.equal(FREE_REACTIONS_PER_DAY, 10);
    assert.equal(reactionCost(0), 0);
    assert.equal(reactionCost(9), 0);
  });
  it("11th reaction onward costs 1 credit", () => {
    assert.equal(reactionCost(10), 1);
    assert.equal(reactionCost(25), 1);
  });
  it("suggests a send-back only for emoji-only character messages", () => {
    assert.equal(sendBackFor("👋"), "👋");
    assert.equal(sendBackFor("😘😘"), "😘");
    assert.equal(sendBackFor("Hi there 👋"), null);
  });
});
