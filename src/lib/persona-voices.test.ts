import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CARTESIA_VI, PERSONA_VOICES, voiceFor } from "./persona-voices";

describe("character voices", () => {
  it("Linh speaks with a northern Hà Nội female voice", () => {
    const voice = voiceFor("linh-ha-noi", "female", "bac");
    assert.equal(voice.accent, "north");
    assert.equal(Object.values(CARTESIA_VI).find((x) => x.id === voice.voice_id)?.gender, "female");
  });
  it("Hoàng speaks with a southern Sài Gòn male voice", () => {
    const voice = voiceFor("hoang", "male", "nam");
    assert.equal(voice.accent, "south");
    assert.equal(Object.values(CARTESIA_VI).find((x) => x.id === voice.voice_id)?.gender, "male");
  });
  it("Linh and Hoàng never share a voice", () => {
    assert.notEqual(voiceFor("linh-ha-noi", "female", "bac").voice_id, voiceFor("hoang", "male", "nam").voice_id);
  });
  it("every named character has its own voice", () => {
    const ids = Object.values(PERSONA_VOICES).map((x) => x.voice_id);
    assert.equal(new Set(ids).size, ids.length);
  });
  it("characters without their own voice get one matching gender and region", () => {
    const voice = voiceFor("unknown", "male", "tay");
    assert.equal(voice.accent, "south");
    assert.equal(Object.values(CARTESIA_VI).find((x) => x.id === voice.voice_id)?.gender, "male");
    assert.equal(voiceFor(null, "female", "bac").accent, "north");
  });
});
