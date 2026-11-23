import { test } from "node:test";
import assert from "node:assert/strict";
import { GIFTS, giftsFor, callVoiceStyle } from "./call-gifts";

test("female characters get coffee 5, roses 15, kiss 30, lipstick 50, VIP 100", () => {
  assert.deepEqual(giftsFor("female").filter((g) => !/_(hi|fistbump|headpat|pinky|moon|sun|cheers)$/.test(g.id)).map((g) => [g.id, g.credits]),
    [["f_coffee", 5], ["f_roses", 15], ["f_kiss", 30], ["f_lipstick", 50], ["f_vip", 100]]);
});

test("male characters get coffee 5, cocktail 15, kiss 30, hoodie 50, VIP 100", () => {
  assert.deepEqual(giftsFor("male").filter((g) => !/_(hi|fistbump|headpat|pinky|moon|sun|cheers)$/.test(g.id)).map((g) => [g.id, g.credits]),
    [["m_coffee", 5], ["m_cocktail", 15], ["m_kiss", 30], ["m_hoodie", 50], ["m_vip", 100]]);
});

test("no teddy bear or lighter gifts exist", () => {
  assert.equal(GIFTS.some((g) => /bear|gấu|zippo|lighter|bật lửa/i.test(g.name.join(" "))), false);
});

test("each of the six homepage characters has a call voice style", () => {
  for (const slug of ["linh-ha-noi", "vy", "hoang", "khoi", "minh-da-nang", "quan-can-tho"]) assert.notEqual(callVoiceStyle(slug), "");
});

test("new chat gifts cost hi 1, fist bump 5, head pat 10, pinky 15, moon 20, sun 20, cheers 25 for both genders", () => {
  for (const p of ["f", "m"]) {
    const price = (id: string) => GIFTS.find((g) => g.id === `${p}_${id}`)?.credits;
    assert.deepEqual(["hi", "fistbump", "headpat", "pinky", "moon", "sun", "cheers"].map(price), [1, 5, 10, 15, 20, 20, 25]);
  }
});
